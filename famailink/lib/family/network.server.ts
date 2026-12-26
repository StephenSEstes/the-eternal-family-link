import "server-only";
import { createHash } from "node:crypto";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";
import { buildFamilyGraph } from "./store";
import { FamilyError, type Network } from "./network";

export const rows = { outFormat: oracledb.OUT_FORMAT_OBJECT };
type Row = Record<string, string>;
export type Connection = {
  execute(
    sql: string,
    binds?: Record<string, unknown>,
    options?: Record<string, unknown>,
  ): Promise<{ rows?: Row[]; rowsAffected?: number }>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
};
export async function query(db: Connection, sql: string, binds: Record<string, string> = {}) {
  const result = await db.execute(sql, binds, rows);
  return result.rows ?? [];
}

export async function checkMember(db: Connection, id: string, lock = false) {
  const [account] = await query(
    db,
    `SELECT a.app_role FROM famailink_app_access a JOIN user_access u ON u.person_id=a.person_id
    WHERE a.person_id=:id AND a.is_enabled='TRUE' AND LOWER(TRIM(NVL(u.is_enabled,'TRUE'))) IN ('true','yes','1','y')
    AND LOWER(TRIM(NVL(u.local_access,'TRUE'))) IN ('true','yes','1','y')${lock ? " FOR UPDATE" : ""}`,
    { id },
  );
  if (!account) throw new FamilyError("Active membership required.");
  return account.APP_ROLE === "ADMIN";
}

// Read within the caller's transaction. Only the permission-filtered projection goes to the browser.
export async function readFamily(db: Connection, actor: string) {
  const records = await query(
    db,
    `SELECT p.person_id, p.first_name, p.middle_name, p.last_name, p.display_name, p.gender, p.birth_date, p.email,
    (SELECT MAX(u.user_email) FROM user_access u WHERE u.person_id=p.person_id) AS account_email FROM people p`,
  );
  const people = records.map((r) => ({
    personId: r.PERSON_ID,
    displayName: r.DISPLAY_NAME || [r.FIRST_NAME, r.LAST_NAME].filter(Boolean).join(" ") || r.PERSON_ID,
    gender: r.GENDER || "",
    birthDate: r.BIRTH_DATE || "",
  }));
  const graph = buildFamilyGraph(
    people,
    (await query(db, "SELECT from_person_id,to_person_id,rel_type FROM relationships")).map((r) => ({
      fromPersonId: r.FROM_PERSON_ID,
      toPersonId: r.TO_PERSON_ID,
      relType: r.REL_TYPE,
    })),
  );
  const blocked = await query(
    db,
    `SELECT blocker_person_id,blocked_person_id FROM famailink_person_blocks
    WHERE blocker_person_id=:actor OR blocked_person_id=:actor`,
    { actor },
  );
  const hidden = new Set(
    blocked.map((r) => (r.BLOCKER_PERSON_ID === actor ? r.BLOCKED_PERSON_ID : r.BLOCKER_PERSON_ID)),
  );
  const connected = new Set<string>();
  if (graph.peopleById.has(actor)) connected.add(actor);
  for (const id of connected)
    for (const map of [graph.parentsByChild, graph.childrenByParent, graph.spousesByPerson]) {
      for (const next of map.get(id) ?? []) if (!hidden.has(next)) connected.add(next);
    }
  const deceased = new Set(
    (
      await query(
        db,
        `SELECT DISTINCT TRIM(entity_id) AS person_id FROM attributes
    WHERE LOWER(TRIM(entity_type))='person' AND (LOWER(TRIM(attribute_type)) IN ('death','died') OR LOWER(TRIM(attribute_type_category))='death')`,
      )
    ).map((r) => r.PERSON_ID),
  );
  // Parents are permanent identifiers. A death changes authority, never the family key.
  const units = new Map<string, { key: string; parents: string[]; children: string[]; appointed: string[] }>();
  const byChild = new Map<string, string>();
  for (const [child, links] of graph.parentsByChild) {
    if (!links.size || !graph.peopleById.has(child)) continue;
    const parents = Array.from(links).sort();
    const key = createHash("sha256").update(JSON.stringify(parents)).digest("hex");
    const unit = units.get(key) ?? { key, parents, children: [], appointed: [] };
    unit.children.push(child);
    units.set(key, unit);
    byChild.set(child, key);
  }
  for (const grant of await query(db, "SELECT unit_key,person_id FROM famailink_family_admins")) {
    const unit = units.get(grant.UNIT_KEY);
    if (unit?.children.includes(grant.PERSON_ID) && !deceased.has(grant.PERSON_ID))
      unit.appointed.push(grant.PERSON_ID);
  }
  return { graph, connected, records, hidden, deceased, units, byChild };
}

export function validEmail(value: string) {
  return value.length <= 254 && /^[a-z0-9_+.'%-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(value);
}
export function contactFor(row: Row) {
  const address = (row.EMAIL || "").trim().toLowerCase();
  const account = (row.ACCOUNT_EMAIL || "").trim().toLowerCase();
  return address || (validEmail(account) ? account : "");
}

export async function loadNetwork(actor: string): Promise<Network> {
  return withConnection(async (db: Connection) => {
    const admin = await checkMember(db, actor);
    const { connected, records, deceased, units } = await readFamily(db, actor);
    const accounts = await query(
      db,
      `SELECT u.person_id, u.is_enabled, u.local_access, a.is_enabled AS app_enabled
      FROM user_access u LEFT JOIN famailink_app_access a ON u.person_id=a.person_id`,
    );
    const grants = await query(db, "SELECT person_id, is_enabled FROM famailink_app_access");
    const active = new Map(grants.map((r) => [r.PERSON_ID, r.IS_ENABLED]));
    const disabled = new Set(
      accounts
        .filter((r) => [r.IS_ENABLED, r.LOCAL_ACCESS].some((v) => v && !/^(true|yes|y|1)$/i.test(v.trim())))
        .map((r) => r.PERSON_ID),
    );
    const invites = await query(
      db,
      `SELECT invite_id,person_id,created_by_person_id FROM invites WHERE family_group_key='famailink'
      AND status='pending' AND expires_at>:nowIso ORDER BY created_at`,
      { nowIso: new Date().toISOString() },
    );
    const pending = new Map(invites.map((r) => [r.PERSON_ID, r]));
    const members: Network["members"] = Object.create(null);
    for (const row of records) {
      const id = row.PERSON_ID;
      if (!connected.has(id) || disabled.has(id) || deceased.has(id)) continue;
      if (active.has(id)) {
        if (active.get(id) === "TRUE") members[id] = { state: "joined" };
        continue;
      }
      const invite = pending.get(id);
      members[id] = invite
        ? {
            state: "invited",
            withdrawId: admin || invite.CREATED_BY_PERSON_ID === actor ? invite.INVITE_ID : undefined,
          }
        : { state: "eligible", emailOnFile: Boolean(contactFor(row)) };
    }
    return {
      // Keep the internal dictionary safe for arbitrary IDs and send React a plain record.
      members: { ...members },
      admin,
      managed: [...units.values()]
        .filter((u) => u.appointed.includes(actor))
        .flatMap((u) => u.children.filter((id) => connected.has(id))),
    };
  });
}
