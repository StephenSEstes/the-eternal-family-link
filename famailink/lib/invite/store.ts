import "server-only";

import { createHash, randomBytes } from "node:crypto";
import oracledb from "oracledb";
import type { Connection } from "@/lib/family/network.server";
import { checkMember, contactFor, query, readFamily, validEmail } from "@/lib/family/network.server";
import { FamilyError } from "@/lib/family/network";
import { hashPassword, validatePasswordComplexity, verifyPassword } from "@/lib/auth/password";
import { listRelatedFamilyPeople, type RelatedFamilyPerson } from "@/lib/family/store";
import { RELATIONSHIP_LABELS } from "@/lib/model/relationships";
import { withConnection } from "@/lib/oci/client";
import type {
  AppRole,
  CreatedInvitePayload,
  InviteDirectoryPerson,
  InvitePresentation,
  InviteStatus,
} from "@/lib/invite/types";

const OUT_FORMAT = { outFormat: oracledb.OUT_FORMAT_OBJECT };
const APP_SCOPE = "famailink";
const APP_NAME = "Famailink";

type InviteRecord = {
  inviteId: string;
  familyGroupKey: string;
  personId: string;
  inviteEmail: string;
  authMode: "google" | "local" | "either";
  role: AppRole;
  localUsername: string;
  status: "pending" | "accepted" | "revoked";
  tokenHash: string;
  expiresAt: string;
  acceptedAt: string;
  acceptedByEmail: string;
  acceptedAuthMode: "" | "google" | "local";
  createdAt: string;
  createdByEmail: string;
  createdByPersonId: string;
};

type CreateInviteInput = {
  adminPersonId: string;
  personId: string;
  inviteEmail: string;
  role: AppRole;
  localUsername?: string;
  expiresInDays: number;
  createdByEmail: string;
  createdByPersonId: string;
  appBaseUrl: string;
};

type PersonRow = {
  personId: string;
  displayName: string;
  email: string;
};

type LocalUserRow = {
  personId: string;
  username: string;
  userEmail: string;
  role: AppRole;
};

function normalize(value?: unknown) {
  return String(value ?? "").trim();
}

function normalizeLower(value?: unknown) {
  return normalize(value).toLowerCase();
}

function normalizeRole(value?: unknown): AppRole {
  return normalize(value).toUpperCase() === "ADMIN" ? "ADMIN" : "USER";
}

function normalizeUsername(value?: unknown) {
  return normalize(value)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "")
    .slice(0, 80);
}

function normalizeEmail(value?: unknown) {
  return normalize(value).toLowerCase();
}

function getCell(row: Record<string, unknown>, key: string) {
  const value = row[key];
  return value === undefined || value === null ? "" : String(value).trim();
}

function parseIntSafe(value?: unknown, fallback = 0) {
  const out = Number.parseInt(normalize(value), 10);
  return Number.isFinite(out) ? out : fallback;
}

function buildInviteToken() {
  return randomBytes(24).toString("base64url");
}

function hashInviteToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function buildInviteId() {
  return `invite-${randomBytes(8).toString("hex")}`;
}

function isExpired(expiresAt: string) {
  const ms = Date.parse(normalize(expiresAt));
  return !Number.isFinite(ms) || ms <= Date.now();
}

function effectiveStatus(record: InviteRecord): InviteStatus {
  if (record.status === "pending" && isExpired(record.expiresAt)) {
    return "expired";
  }
  return record.status;
}

function suggestLocalUsername(person: PersonRow) {
  const emailLocal = normalizeUsername(person.email.split("@")[0] ?? "");
  if (emailLocal.length >= 3) return emailLocal;

  const displayTokens = normalize(person.displayName)
    .split(/[\s._-]+/)
    .map((token) => normalizeUsername(token))
    .filter(Boolean);
  for (const token of displayTokens) {
    if (token.length >= 3) return token;
  }
  return normalizeUsername(person.personId.replace(/[^a-z0-9]+/g, "")) || "familyuser";
}

function buildOpenAppPath() {
  return "/";
}

function buildInviteMessage(invite: InvitePresentation, inviteUrl: string) {
  return [
    `Hi ${invite.personDisplayName},`,
    "",
    "You have been invited to join Famailink.",
    "To get started:",
    "1. Open the link below.",
    `2. Confirm your username (${invite.localUsername}) or adjust it if needed.`,
    "3. If you already have a local login, enter its current password. Otherwise choose a password and enter it twice.",
    "4. After activation, sign in to Famailink with that username and your chosen password.",
    "5. Famailink will show your family using the relationships already linked to your profile.",
    "",
    inviteUrl,
    "",
    "Install guidance:",
    "- On iPhone or iPad, open the link in Safari, tap Share, then choose Add to Home Screen.",
    "- On other devices, install from the browser menu if the app offers it after sign-in.",
    "",
    "For the easiest setup, open the link on the phone or tablet where you want the app installed.",
  ].join("\n");
}

function buildPrimaryFamilyName() {
  return APP_NAME;
}

function mapInviteRecord(row: Record<string, unknown>): InviteRecord {
  return {
    inviteId: getCell(row, "INVITE_ID"),
    familyGroupKey: normalizeLower(getCell(row, "FAMILY_GROUP_KEY")) || APP_SCOPE,
    personId: getCell(row, "PERSON_ID"),
    inviteEmail: normalizeEmail(getCell(row, "INVITE_EMAIL")),
    authMode: (normalizeLower(getCell(row, "AUTH_MODE")) as "google" | "local" | "either") || "local",
    role: normalizeRole(getCell(row, "ROLE")),
    localUsername: getCell(row, "LOCAL_USERNAME"),
    status: normalizeLower(getCell(row, "STATUS")) === "accepted" ? "accepted" : normalizeLower(getCell(row, "STATUS")) === "revoked" ? "revoked" : "pending",
    tokenHash: getCell(row, "TOKEN_HASH"),
    expiresAt: getCell(row, "EXPIRES_AT"),
    acceptedAt: getCell(row, "ACCEPTED_AT"),
    acceptedByEmail: normalizeEmail(getCell(row, "ACCEPTED_BY_EMAIL")),
    acceptedAuthMode:
      normalizeLower(getCell(row, "ACCEPTED_AUTH_MODE")) === "local"
        ? "local"
        : normalizeLower(getCell(row, "ACCEPTED_AUTH_MODE")) === "google"
          ? "google"
          : "",
    createdAt: getCell(row, "CREATED_AT"),
    createdByEmail: normalizeEmail(getCell(row, "CREATED_BY_EMAIL")),
    createdByPersonId: getCell(row, "CREATED_BY_PERSON_ID"),
  };
}

function toPresentation(record: InviteRecord): InvitePresentation {
  return {
    inviteId: record.inviteId,
    personId: record.personId,
    personDisplayName: "",
    inviteEmail: record.inviteEmail,
    authMode: record.authMode,
    role: record.role,
    localUsername: record.localUsername,
    familyGroupKey: record.familyGroupKey || APP_SCOPE,
    familyGroupName: buildPrimaryFamilyName(),
    status: effectiveStatus(record),
    expiresAt: record.expiresAt,
    acceptedAt: record.acceptedAt,
    acceptedByEmail: record.acceptedByEmail,
    acceptedAuthMode: record.acceptedAuthMode,
    createdAt: record.createdAt,
    createdByEmail: record.createdByEmail,
    openAppPath: buildOpenAppPath(),
  };
}

function bindList(prefix: string, values: string[], binds: Record<string, string>) {
  return values
    .map((value, index) => {
      const key = `${prefix}${index}`;
      binds[key] = value;
      return `:${key}`;
    })
    .join(", ");
}

async function getPerson(personId: string): Promise<PersonRow | null> {
  const normalized = normalize(personId);
  if (!normalized) return null;

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT person_id,
              COALESCE(NULLIF(TRIM(display_name), ''), TRIM(COALESCE(first_name, '') || ' ' || COALESCE(last_name, '')), person_id) AS display_name,
              TRIM(NVL(email, '')) AS email
         FROM people
        WHERE TRIM(person_id) = :personId`,
      { personId: normalized },
      OUT_FORMAT,
    );
    const row = ((result.rows ?? []) as Record<string, unknown>[])[0];
    return row
      ? {
          personId: getCell(row, "PERSON_ID"),
          displayName: getCell(row, "DISPLAY_NAME"),
          email: normalizeEmail(getCell(row, "EMAIL")),
        }
      : null;
  });
}

async function getLocalUserByPersonId(personId: string): Promise<LocalUserRow | null> {
  const normalized = normalize(personId);
  if (!normalized) return null;

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT person_id, username, user_email, role
         FROM user_access
        WHERE TRIM(person_id) = :personId
          AND (LOWER(TRIM(NVL(local_access, 'TRUE'))) IN ('y','yes','true','1'))
        ORDER BY person_id`,
      { personId: normalized },
      OUT_FORMAT,
    );
    const row = ((result.rows ?? []) as Record<string, unknown>[])[0];
    return row
      ? {
          personId: getCell(row, "PERSON_ID"),
          username: getCell(row, "USERNAME"),
          userEmail: normalizeEmail(getCell(row, "USER_EMAIL")),
          role: normalizeRole(getCell(row, "ROLE")),
        }
      : null;
  });
}

async function listLocalUsersByUsername(username: string): Promise<LocalUserRow[]> {
  const normalized = normalizeLower(username);
  if (!normalized) return [];

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT person_id, username, user_email, role
         FROM user_access
        WHERE LOWER(TRIM(username)) = :username
          AND (LOWER(TRIM(NVL(local_access, 'TRUE'))) IN ('y','yes','true','1'))
          AND (LOWER(TRIM(NVL(is_enabled, 'TRUE'))) IN ('y','yes','true','1'))
        ORDER BY person_id`,
      { username: normalized },
      OUT_FORMAT,
    );
    const rows = (result.rows ?? []) as Record<string, unknown>[];
    return rows.map((row) => ({
      personId: getCell(row, "PERSON_ID"),
      username: normalizeUsername(getCell(row, "USERNAME")),
      userEmail: normalizeEmail(getCell(row, "USER_EMAIL")),
      role: normalizeRole(getCell(row, "ROLE")),
    }));
  });
}

function summarizeRelationshipHits(person: RelatedFamilyPerson) {
  const labels = person.relationships.map((hit) => RELATIONSHIP_LABELS[hit.category]).filter(Boolean);
  if (!labels.length) return "Family";
  if (labels.length === 1) return labels[0]!;
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels[0]}, ${labels[1]} +${labels.length - 2}`;
}

async function ensureAdminCanManagePerson(adminPersonId: string, targetPersonId: string) {
  const target = normalize(targetPersonId);
  const relatedPeople = await listRelatedFamilyPeople(adminPersonId);
  const canManage = relatedPeople.some((person) => normalize(person.personId) === target);
  if (!canManage) {
    throw new Error("Selected person is not available through your Famailink relationship access.");
  }
}

async function ensureInviteEmailAvailable(inviteEmail: string, personId: string) {
  const email = normalizeEmail(inviteEmail);
  const targetPersonId = normalize(personId);
  if (!email || !targetPersonId) return;

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT invite_id, person_id, invite_email, auth_mode, role, local_username, family_groups_json, status,
              token_hash, expires_at, accepted_at, accepted_by_email, accepted_auth_mode, created_at,
              created_by_email, created_by_person_id
         FROM invites
        WHERE LOWER(TRIM(invite_email)) = :inviteEmail
          AND TRIM(person_id) <> :personId
          AND LOWER(TRIM(NVL(status, 'pending'))) = 'pending'
          AND (NULLIF(TRIM(expires_at), '') IS NULL OR TRIM(expires_at) >= :nowIso)`,
      {
        inviteEmail: email,
        personId: targetPersonId,
        nowIso: new Date().toISOString(),
      },
      OUT_FORMAT,
    );
    const existing = ((result.rows ?? []) as Record<string, unknown>[])[0];
    if (existing) {
      throw new Error("This email already has a pending invite for another person.");
    }
  });
}

async function resolveInviteLocalUsername(person: PersonRow, preferredUsername: string) {
  const existingLocalUser = await getLocalUserByPersonId(person.personId);
  const resolvedUsername = existingLocalUser?.username || normalizeUsername(preferredUsername || suggestLocalUsername(person));
  if (!resolvedUsername || resolvedUsername.length < 3) {
    throw new Error("Local sign-in requires a username with at least 3 characters.");
  }

  const conflictingLocalUser = (await listLocalUsersByUsername(resolvedUsername)).find((user) => user.personId !== person.personId);
  if (conflictingLocalUser) {
    throw new Error(`Username "${resolvedUsername}" is already used by another person.`);
  }

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT person_id
         FROM invites
        WHERE LOWER(TRIM(NVL(status, 'pending'))) = 'pending'
          AND LOWER(TRIM(NVL(local_username, ''))) = :localUsername
          AND TRIM(person_id) <> :personId
          AND (NULLIF(TRIM(expires_at), '') IS NULL OR TRIM(expires_at) >= :nowIso)`,
      {
        localUsername: normalizeLower(resolvedUsername),
        personId: person.personId,
        nowIso: new Date().toISOString(),
      },
      OUT_FORMAT,
    );
    const conflictingInvite = ((result.rows ?? []) as Record<string, unknown>[])[0];
    if (conflictingInvite) {
      throw new Error(`Username "${resolvedUsername}" is already reserved by another pending invite.`);
    }
    return resolvedUsername;
  });
}

async function requireLivingInvite(db:Connection,personId:string,creator:string){
  const rows=await query(db,`SELECT entity_id FROM attributes WHERE entity_id IN (:personId,:creator)
    AND LOWER(TRIM(entity_type))='person' AND (LOWER(TRIM(attribute_type)) IN ('death','died') OR LOWER(TRIM(attribute_type_category))='death')`,
    {personId,creator});
  if(rows.length)throw new FamilyError("Invitation unavailable for this profile.");
}

async function insertInviteRecord(record: InviteRecord) {
  return withConnection(async (db: Connection) => {
    try {
      await db.execute("LOCK TABLE famailink_tree_changes IN EXCLUSIVE MODE");
      await requireLivingInvite(db,record.personId,record.createdByPersonId);
      const [person] = await query(
        db,
        "SELECT email,(SELECT MAX(user_email) FROM user_access WHERE person_id=:id) AS account_email FROM people WHERE person_id=:id",
        { id: record.personId },
      );
      if (person && contactFor(person) && contactFor(person) !== record.inviteEmail)
        throw new FamilyError("Use the email on file. Correct it in Family Tree first.");
      if (
        (
          await query(
            db,
            "SELECT invite_id FROM invites WHERE family_group_key='famailink' AND person_id=:id AND status='pending' AND expires_at>:stamp",
            { id: record.personId, stamp: record.createdAt },
          )
        ).length
      )
        throw new FamilyError("An invitation is already pending.");
      await writeInvite(db, record);
      await db.commit();
    } catch (error) {
      await db.rollback();
      throw error;
    }
  });
}

export async function writeInvite(connection: Connection, record: InviteRecord) {
  await connection.execute(
    `INSERT INTO invites (
         invite_id, family_group_key, person_id, invite_email, auth_mode, role, local_username, family_groups_json,
         status, token_hash, expires_at, accepted_at, accepted_by_email, accepted_auth_mode, created_at,
         created_by_email, created_by_person_id
       ) VALUES (
         :inviteId, :familyGroupKey, :personId, :inviteEmail, :authMode, :role, :localUsername, :familyGroupsJson,
         :status, :tokenHash, :expiresAt, :acceptedAt, :acceptedByEmail, :acceptedAuthMode, :createdAt,
         :createdByEmail, :createdByPersonId
       )`,
    {
      inviteId: record.inviteId,
      familyGroupKey: record.familyGroupKey,
      personId: record.personId,
      inviteEmail: record.inviteEmail,
      authMode: record.authMode,
      role: record.role,
      localUsername: record.localUsername,
      familyGroupsJson: "[]",
      status: record.status,
      tokenHash: record.tokenHash,
      expiresAt: record.expiresAt,
      acceptedAt: record.acceptedAt,
      acceptedByEmail: record.acceptedByEmail,
      acceptedAuthMode: record.acceptedAuthMode,
      createdAt: record.createdAt,
      createdByEmail: record.createdByEmail,
      createdByPersonId: record.createdByPersonId,
    },
    { autoCommit: false },
  );
}

const memberPrefix = "tree-";

export async function memberTarget(db: Connection, actor: string, id: string) {
  const admin = await checkMember(db, actor, true);
  const family = await readFamily(db, actor);
  const person = family.records.find((r) => r.PERSON_ID === id);
  const denied = new FamilyError("This profile is not available for an invitation.");
  if (!person || actor === id || !family.connected.has(id)||family.deceased.has(actor)||family.deceased.has(id)) throw denied;
  if ((await query(db, "SELECT person_id FROM famailink_app_access WHERE person_id=:id", { id })).length)
    throw denied;
  const existing = await query(
    db,
    "SELECT username,is_enabled,local_access,password_hash FROM user_access WHERE person_id=:id",
    { id },
  );
  if (
    existing.length > 1 ||
    existing.some(
      (r) =>
        !r.PASSWORD_HASH ||
        !r.USERNAME ||
        [r.IS_ENABLED, r.LOCAL_ACCESS].some((v) => v && !/^(true|yes|1|y)$/i.test(v.trim())),
    )
  )
    throw denied;
  return { person, family, admin, existing: existing[0] };
}

export async function issueMemberInvite(actor: string, actorEmail: string, id: string, email: string) {
  return withConnection(async (db: Connection) => {
    try {
      await db.execute("LOCK TABLE famailink_tree_changes IN EXCLUSIVE MODE");
      const { person, family, existing } = await memberTarget(db, actor, id);
      // Never let a member substitute an address for the contact on record.
      const stored = contactFor(person);
      const address = stored || normalizeEmail(email);
      if (!validEmail(address))
        throw new FamilyError(stored ? "The saved email needs correction." : "Enter one valid email address.");
      const createdAt = new Date().toISOString();
      const other = await query(
        db,
        `SELECT person_id FROM invites WHERE family_group_key='famailink'
        AND status='pending' AND expires_at>:nowIso AND (person_id=:id OR LOWER(invite_email)=:address)`,
        { id, address, nowIso: createdAt },
      );
      if (other.length) throw new FamilyError("An invitation is already pending. Refresh the tree to review it.");
      if (!stored) {
        if (
          family.records.some((r) => normalizeEmail(r.EMAIL) === address) ||
          (
            await query(
              db,
              "SELECT person_id FROM user_access WHERE LOWER(TRIM(user_email))=:address AND person_id<>:id",
              { address, id },
            )
          ).length
        )
          throw new FamilyError("Use an email address belonging to this relative.");
        const saved = await db.execute(
          "UPDATE people SET email=:address WHERE person_id=:id AND TRIM(email) IS NULL",
          { address, id },
        );
        if (saved.rowsAffected !== 1) throw new FamilyError("The contact changed. Refresh the tree.");
      }
      const token = buildInviteToken();
      const inviteId = memberPrefix + randomBytes(16).toString("hex");
      const record: InviteRecord = {
        inviteId,
        personId: id,
        inviteEmail: address,
        role: "USER",
        familyGroupKey: APP_SCOPE,
        authMode: "local",
        localUsername:
          existing?.USERNAME || normalizeUsername([person.FIRST_NAME, person.LAST_NAME].filter(Boolean).join(".")),
        status: "pending",
        tokenHash: hashInviteToken(token),
        expiresAt: new Date(Date.now() + 14 * 86400000).toISOString(),
        createdAt,
        createdByPersonId: actor,
        createdByEmail: actorEmail,
        acceptedAt: "",
        acceptedByEmail: "",
        acceptedAuthMode: "",
      };
      await writeInvite(db, record);
      if (!stored) await recordContact(db, actor, id, inviteId, createdAt);
      await db.commit();
      return {
        token,
        address,
        inviteId,
        sender: family.graph.peopleById.get(actor)!.displayName,
        recipient: family.graph.peopleById.get(id)!.displayName,
      };
    } catch (e) {
      await db.rollback();
      throw e;
    }
  });
}

export async function withdrawInvite(actor: string, inviteId: string, failed = false) {
  return withConnection(async (db: Connection) => {
    try {
      await db.execute("LOCK TABLE famailink_tree_changes IN EXCLUSIVE MODE");
      const admin = failed ? false : await checkMember(db, actor, true);
      const [row] = await query(
        db,
        `SELECT person_id,created_by_person_id,invite_email FROM invites WHERE invite_id=:inviteId
        AND family_group_key='famailink' AND status='pending' FOR UPDATE`,
        { inviteId },
      );
      if (!row || (!admin && row.CREATED_BY_PERSON_ID !== actor)) throw new FamilyError("Invitation unavailable.");
      await db.execute("UPDATE invites SET status='revoked' WHERE invite_id=:inviteId", { inviteId });
      // Only undo a first contact supplied in this failed send. Keep both events in history.
      if (
        failed &&
        (await query(db, "SELECT change_id FROM famailink_tree_changes WHERE change_id=:inviteId", { inviteId }))
          .length
      ) {
        await db.execute("UPDATE people SET email=NULL WHERE person_id=:id AND email=:address", {
          id: row.PERSON_ID,
          address: row.INVITE_EMAIL,
        });
      }
      await db.execute(
        `INSERT INTO famailink_tree_changes(change_id,author_id,anchor_id,proposal,state,created_at,decided_by,decided_at)
        VALUES (:changeId,:actor,:target,:proposal,'approved',:stamp,:actor,:stamp)`,
        {
          changeId: randomBytes(16).toString("hex"),
          actor,
          target: row.PERSON_ID,
          stamp: new Date().toISOString(),
          proposal: JSON.stringify({ action: failed ? "deliveryFailed" : "withdraw", inviteId }),
        },
      );
      await db.commit();
    } catch (e) {
      await db.rollback();
      throw e;
    }
  });
}

async function recordContact(db: Connection, actor: string, id: string, inviteId: string, stamp: string) {
  await db.execute(
    `INSERT INTO famailink_tree_changes(change_id,author_id,anchor_id,proposal,state,created_at,decided_by,decided_at)
    VALUES (:inviteId,:actor,:id,:proposal,'approved',:stamp,:actor,:stamp)`,
    {
      inviteId,
      actor,
      id,
      stamp,
      proposal: JSON.stringify({ action: "contactAdded", inviteId }),
    },
  );
}


async function findInviteByToken(token: string): Promise<InviteRecord | null> {
  const normalizedToken = normalize(token);
  if (!normalizedToken) return null;

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT invite_id, family_group_key, person_id, invite_email, auth_mode, role, local_username, family_groups_json,
              status, token_hash, expires_at, accepted_at, accepted_by_email, accepted_auth_mode, created_at,
              created_by_email, created_by_person_id
         FROM invites
        WHERE token_hash = :tokenHash AND family_group_key = 'famailink'`,
      { tokenHash: hashInviteToken(normalizedToken) },
      OUT_FORMAT,
    );
    const row = ((result.rows ?? []) as Record<string, unknown>[])[0];
    return row ? mapInviteRecord(row) : null;
  });
}

async function listInviteDirectoryMetadata(personIds: string[]) {
  const normalizedIds = personIds.map((personId) => normalize(personId)).filter(Boolean);
  if (!normalizedIds.length) return new Map<string, LocalUserRow & { email: string }>();

  return withConnection(async (connection) => {
    const binds: Record<string, string> = {};
    const inClause = bindList("personId", normalizedIds, binds);
    const result = await connection.execute(
      `SELECT p.person_id,
              TRIM(NVL(p.email, '')) AS email,
              MAX(CASE
                    WHEN LOWER(TRIM(NVL(u.local_access, 'TRUE'))) IN ('y','yes','true','1')
                     AND LOWER(TRIM(NVL(u.is_enabled, 'TRUE'))) IN ('y','yes','true','1')
                    THEN TRIM(NVL(u.username, ''))
                    ELSE ''
                  END) AS local_username,
              MAX(CASE
                    WHEN LOWER(TRIM(NVL(u.local_access, 'TRUE'))) IN ('y','yes','true','1')
                     AND LOWER(TRIM(NVL(u.is_enabled, 'TRUE'))) IN ('y','yes','true','1')
                    THEN UPPER(TRIM(NVL(fa.app_role, 'USER')))
                    ELSE ''
                  END) AS local_role
         FROM people p
         LEFT JOIN user_access u
           ON TRIM(u.person_id) = TRIM(p.person_id)
         LEFT JOIN famailink_app_access fa ON fa.person_id = p.person_id
        WHERE TRIM(p.person_id) IN (${inClause})
        GROUP BY p.person_id, p.email`,
      binds,
      OUT_FORMAT,
    );

    const rows = (result.rows ?? []) as Record<string, unknown>[];
    const out = new Map<string, LocalUserRow & { email: string }>();
    for (const row of rows) {
      const personId = getCell(row, "PERSON_ID");
      out.set(personId, {
        personId,
        username: normalizeUsername(getCell(row, "LOCAL_USERNAME")),
        userEmail: "",
        role: getCell(row, "LOCAL_ROLE") ? normalizeRole(getCell(row, "LOCAL_ROLE")) : "USER",
        email: normalizeEmail(getCell(row, "EMAIL")),
      });
    }
    return out;
  });
}

export async function canAdministerInvites(personId: string) {
  const normalized = normalize(personId);
  if (!normalized) return false;

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT COUNT(*) AS admin_count
         FROM user_access u
         INNER JOIN famailink_app_access fa ON fa.person_id = u.person_id
        WHERE TRIM(u.person_id) = :personId AND fa.app_role = 'ADMIN' AND fa.is_enabled = 'TRUE'
          AND (LOWER(TRIM(NVL(u.is_enabled, 'TRUE'))) IN ('y','yes','true','1'))`,
      { personId: normalized },
      OUT_FORMAT,
    );
    const row = ((result.rows ?? []) as Record<string, unknown>[])[0];
    return parseIntSafe(row?.ADMIN_COUNT, 0) > 0;
  });
}

export async function listInviteDirectoryPeople(adminPersonId: string): Promise<InviteDirectoryPerson[]> {
  const relatedPeople = await listRelatedFamilyPeople(adminPersonId);
  if (!relatedPeople.length) return [];

  const metadataByPersonId = await listInviteDirectoryMetadata(relatedPeople.map((person) => person.personId));
  return relatedPeople.map((person) => {
    const metadata = metadataByPersonId.get(person.personId);
    return {
      personId: person.personId,
      displayName: person.displayName,
      email: metadata?.email ?? "",
      localUsername: metadata?.username ?? "",
      localRole: metadata?.username ? metadata.role : "",
      relationshipSummary: summarizeRelationshipHits(person),
    };
  });
}

export async function getInvitePresentationByToken(token: string): Promise<InvitePresentation | null> {
  const record = await findInviteByToken(token);
  if (!record) return null;

  const person = await getPerson(record.personId);
  const presentation = toPresentation(record);
  const existingLogin = await getLocalUserByPersonId(record.personId);
  // Keep account names private on member invites. Only restore a matching admin hint.
  const matchingHint = existingLogin && record.status === "pending" && !isExpired(record.expiresAt)
    && normalizeUsername(existingLogin.username) === normalizeUsername(record.localUsername);
  return {
    ...presentation,
    localUsername: existingLogin && record.inviteId.startsWith(memberPrefix)
      ? "" : matchingHint ? existingLogin.username : presentation.localUsername,
    requiresExistingLogin: Boolean(existingLogin),
    personDisplayName: person?.displayName || record.personId,
  };
}

export async function createInvite(input: CreateInviteInput): Promise<CreatedInvitePayload> {
  const adminCanInvite = await canAdministerInvites(input.adminPersonId);
  if (!adminCanInvite) {
    throw new Error("Only admins can create invites.");
  }

  await ensureAdminCanManagePerson(input.adminPersonId, input.personId);

  const person = await getPerson(input.personId);
  if (!person) {
    throw new Error("Person not found.");
  }

  const inviteEmail = normalizeEmail(input.inviteEmail);
  if (!validEmail(inviteEmail)) {
    throw new Error("Invite email is required.");
  }

  await ensureInviteEmailAvailable(inviteEmail, input.personId);

  const localUsername = await resolveInviteLocalUsername(person, input.localUsername ?? "");
  const token = buildInviteToken();
  const inviteRecord: InviteRecord = {
    inviteId: buildInviteId(),
    familyGroupKey: APP_SCOPE,
    personId: person.personId,
    inviteEmail,
    authMode: "local",
    role: input.role,
    localUsername,
    status: "pending",
    tokenHash: hashInviteToken(token),
    expiresAt: new Date(Date.now() + Math.max(1, Math.min(60, Math.trunc(input.expiresInDays))) * 24 * 60 * 60 * 1000).toISOString(),
    acceptedAt: "",
    acceptedByEmail: "",
    acceptedAuthMode: "",
    createdAt: new Date().toISOString(),
    createdByEmail: normalizeEmail(input.createdByEmail),
    createdByPersonId: normalize(input.createdByPersonId),
  };

  await insertInviteRecord(inviteRecord);

  const invite = await getInvitePresentationByToken(token);
  if (!invite) {
    throw new Error("Invite could not be loaded after creation.");
  }

  const inviteUrl = `${input.appBaseUrl.replace(/\/$/, "")}/invite/${encodeURIComponent(token)}`;
  return {
    invite,
    inviteUrl,
    inviteMessage: buildInviteMessage(invite, inviteUrl),
  };
}

export async function acceptInviteWithLocal(token: string, username: string, password: string) {
  const normalizedUsername = normalizeUsername(username);
  if (normalizedUsername.length < 3) throw new Error("Username must be at least 3 characters.");
  const account = await withConnection(async (connection) => {
    try {
      await connection.execute("LOCK TABLE famailink_tree_changes IN EXCLUSIVE MODE");
      const found = await connection.execute(`SELECT * FROM invites WHERE token_hash = :tokenHash
        AND family_group_key = 'famailink' FOR UPDATE`, { tokenHash: hashInviteToken(normalize(token)) }, OUT_FORMAT);
      const row = found.rows?.[0];
      if (!row) throw new Error("Invite not found.");
      const invite = mapInviteRecord(row);
      if (invite.status !== "pending" || isExpired(invite.expiresAt)) throw new Error("This invite is no longer active.");
      if (invite.inviteId.startsWith(memberPrefix)) {
        const { person } = await memberTarget(connection, invite.createdByPersonId, invite.personId);
        if (invite.role !== "USER" || contactFor(person) !== invite.inviteEmail)
          throw new FamilyError("Invitation no longer valid.");
      } else {
        await requireLivingInvite(connection,invite.personId,invite.createdByPersonId);
        const admin = await connection.execute(
          `SELECT 1 FROM famailink_app_access fa INNER JOIN user_access u ON u.person_id = fa.person_id
          WHERE fa.person_id = :personId AND fa.app_role = 'ADMIN' AND fa.is_enabled = 'TRUE'
            AND LOWER(TRIM(NVL(u.is_enabled, 'TRUE'))) IN ('y','yes','true','1')`,
          { personId: invite.createdByPersonId },
          OUT_FORMAT,
        );
        if (!admin.rows?.length) throw new Error("The inviting administrator no longer has access.");
      }
      // The legacy table has no unique username constraint. Serialize rare onboarding writes
      // with all writers rather than adding a constraint over unreviewed historical data.
      await connection.execute("LOCK TABLE user_access IN SHARE ROW EXCLUSIVE MODE");
      const existing = await connection.execute("SELECT * FROM user_access WHERE TRIM(person_id) = :personId", { personId: invite.personId }, OUT_FORMAT);
      const users = existing.rows ?? [];
      let userEmail = `${normalizedUsername}@local`;
      let accountUsername = normalizedUsername;
      if (users.length) {
        const user = users[0];
        const truthy = (value: string) => ['y','yes','true','1'].includes(value.toLowerCase());
        if (users.length !== 1 || !truthy(getCell(user, "IS_ENABLED") || "TRUE")
          || !truthy(getCell(user, "LOCAL_ACCESS") || "TRUE")
          || normalizeUsername(getCell(user, "USERNAME")) !== normalizedUsername
          || !verifyPassword(password, getCell(user, "PASSWORD_HASH"))) {
          throw new Error("Use your existing active local username and password. This invite cannot reset or enable an existing account.");
        }
        userEmail = getCell(user, "USER_EMAIL");
        // Older invitations removed spaces. The session must use the verified account's actual login.
        accountUsername = getCell(user, "USERNAME");
      } else {
        const error = validatePasswordComplexity(password);
        if (error) throw new Error(error);
        const duplicate = await connection.execute("SELECT 1 FROM user_access WHERE LOWER(TRIM(username)) = :username", { username: normalizedUsername });
        if (duplicate.rows?.length) throw new Error("Username is already in use.");
        await connection.execute(`INSERT INTO user_access (person_id, role, user_email, username, google_access, local_access, is_enabled, password_hash,
          failed_attempts, locked_until, must_change_password, last_login_at)
          VALUES (:personId, 'USER', :userEmail, :username, '', 'TRUE', 'TRUE', :passwordHash, '0', '', 'FALSE', '')`,
        { personId: invite.personId, userEmail, username: normalizedUsername, passwordHash: hashPassword(password) }, { autoCommit: false });
      }
      const timestamp = new Date().toISOString();
      await connection.execute(`MERGE INTO famailink_app_access a USING (SELECT :personId AS person_id FROM dual) s
        ON (a.person_id = s.person_id)
        WHEN MATCHED THEN UPDATE SET a.is_enabled = 'TRUE', a.app_role = CASE WHEN a.app_role = 'ADMIN' THEN 'ADMIN' ELSE :appRole END, a.granted_at = :grantedAt, a.granted_by_person_id = :grantedBy
        WHEN NOT MATCHED THEN INSERT (person_id, app_role, is_enabled, granted_at, granted_by_person_id)
          VALUES (:personId, :appRole, 'TRUE', :grantedAt, :grantedBy)`,
      { personId: invite.personId, appRole: invite.role, grantedAt: timestamp, grantedBy: invite.createdByPersonId }, { autoCommit: false });
      await connection.execute(`UPDATE invites SET status = 'accepted', local_username = :username,
        accepted_at = :acceptedAt, accepted_by_email = :email, accepted_auth_mode = 'local'
        WHERE invite_id = :inviteId AND family_group_key = 'famailink'`,
      { username: accountUsername, acceptedAt: timestamp, email: invite.inviteEmail, inviteId: invite.inviteId }, { autoCommit: false });
      await connection.commit();
      return { userEmail, username: accountUsername, personId: invite.personId };
    } catch (error) { await connection.rollback(); throw error; }
  });
  const invite = await getInvitePresentationByToken(token);
  if (!invite) throw new Error("Invite was accepted. Please sign in to continue.");
  return { invite, username: account.username, userEmail: account.userEmail, redirectPath: "/tree?welcome=1" };
}
