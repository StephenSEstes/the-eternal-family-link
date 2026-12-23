import { findUploadPostId, lockUploadPublication } from "@/lib/conversations/upload-publication";
import { albumOf } from "@/lib/media/album";
import { PILOT_ID } from "@/lib/whatsapp/transcript";
import "server-only";

import { listRelatedFamilyPeople } from "@/lib/family/store";
import { createHash, randomUUID } from "node:crypto";
import oracledb from "oracledb";
import { buildMediaLinkId } from "@/lib/media/ids";
import type { SupportedMediaKind } from "@/lib/media/upload";
import { withConnection } from "@/lib/oci/client";
import { getOciDirectObjectUrlFactory } from "@/lib/oci/object-storage";

const OUT_FORMAT = { outFormat: oracledb.OUT_FORMAT_OBJECT };
const FAMAILINK_SHARE_KEY = "famailink-person";

let tablesEnsured = false;

type DbConnection = {
  execute: (
    sql: string,
    binds?: Record<string, unknown>,
    options?: Record<string, unknown>,
  ) => Promise<{ rows?: Record<string, unknown>[]; rowsAffected?: number }>;
  commit: () => Promise<void>;
  rollback: () => Promise<void>;
};

export type ConversationMember = {
  personId: string;
  displayName: string;
  groupDisplayName: string;
  role: string;
};

export type ConversationCircle = {
  circleId: string;
  title: string;
  defaultTitle: string;
  description: string;
  familyGroupKey: string;
  ownerPersonId: string;
  createdByPersonId: string;
  createdAt: string;
  updatedAt: string;
  lastActivityAt: string;
  unreadCount: number;
  memberLastReadAt: string;
  viewerRole: string;
  canDelete: boolean;
  mutedUntil: string;
  members: ConversationMember[];
};

export type CircleConversation = {
  conversationId: string;
  circleId: string;
  title: string;
  ownerPersonId: string;
  createdByPersonId: string;
  createdByEmail: string;
  createdAt: string;
  updatedAt: string;
  lastActivityAt: string;
  unreadCount: number;
  memberLastReadAt: string;
  previewText: string;
  previewCreatedAt: string;
  previewMediaKind: string;
  previewThumbnailObjectKey: string;
  previewOriginalObjectKey: string;
  previewImageUrl: string;
  previewOriginalUrl: string;
};

export type ConversationComment = {
  commentId: string;
  postId: string;
  parentCommentId: string;
  authorPersonId: string;
  authorDisplayName: string;
  authorEmail: string;
  commentText: string;
  createdAt: string;
  updatedAt: string;
};

export type ConversationPost = {
  postId: string;
  circleId: string;
  conversationId: string;
  fileId: string;
  caption: string;
  authorPersonId: string;
  authorDisplayName: string;
  authorEmail: string;
  createdAt: string;
  updatedAt: string;
  media: ConversationPostMedia | null;
  comments: ConversationComment[];
};

export type ConversationPostMedia = {
  mediaId: string;
  fileId: string;
  mediaKind: string;
  label: string;
  description: string;
  photoDate: string;
  sourceProvider: string;
  mimeType: string;
  fileName: string;
  fileSizeBytes: string;
  originalObjectKey: string;
  thumbnailObjectKey: string;
  previewUrl: string;
  originalUrl: string;
  taggedPeople: ConversationTaggedPerson[];
};

export type ConversationTaggedPerson = {
  personId: string;
  displayName: string;
};

export type ConversationPostTagUpdate = {
  taggedPeople: ConversationTaggedPerson[];
  media: Pick<ConversationPostMedia, "label" | "description" | "photoDate">;
};

export type PersonConversationSummary = {
  targetPersonId: string;
  conversationId: string;
  circleId: string;
  circleTitle: string;
  title: string;
  lastActivityAt: string;
  unreadCount: number;
};

type SessionActor = {
  personId: string;
  username: string;
  userEmail: string;
};

type DirectObjectUrlFactory = ((objectKey: string) => string) | null;

function normalize(value?: unknown) {
  return String(value ?? "").trim();
}

function normalizeLower(value?: unknown) {
  return normalize(value).toLowerCase();
}

function getCell(row: Record<string, unknown>, key: string) {
  const value = row[key];
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

function getNumber(row: Record<string, unknown>, key: string) {
  const parsed = Number.parseInt(getCell(row, key), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function nowIso() {
  return new Date().toISOString();
}

function newId(prefix: string) {
  return `${prefix}-${randomUUID().replace(/-/g, "").slice(0, 18)}`;
}

function uniquePersonIds(values: Iterable<string>) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const normalized = normalize(value);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(normalized);
  }
  return out;
}

function memberSignature(personIds: Iterable<string>) {
  return uniquePersonIds(personIds).sort((left, right) => left.localeCompare(right)).join("|");
}

function groupAudienceKey(signature: string) {
  const digest = createHash("sha256").update(signature).digest("hex").slice(0, 40);
  return `members:${digest}`;
}

function bindList(prefix: string, values: string[], binds: Record<string, unknown>) {
  return values
    .map((value, index) => {
      const key = `${prefix}${index}`;
      binds[key] = value;
      return `:${key}`;
    })
    .join(", ");
}

function isCompatibleDdlError(message: string) {
  return /ORA-00955|ORA-01408|ORA-01430|ORA-01442|name is already used|such column list already indexed/i.test(message);
}

async function tryExecuteDdl(connection: DbConnection, sql: string) {
  try {
    await connection.execute(sql);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!isCompatibleDdlError(message)) throw error;
  }
}

async function ensureShareTables(connection: DbConnection) {
  if (tablesEnsured) return;

  await tryExecuteDdl(
    connection,
    `CREATE TABLE share_threads (
       thread_id VARCHAR2(128) PRIMARY KEY,
       family_group_key VARCHAR2(128) NOT NULL,
       group_id VARCHAR2(128),
       audience_type VARCHAR2(64) NOT NULL,
       audience_key VARCHAR2(256) NOT NULL,
       audience_label VARCHAR2(512),
       group_description CLOB,
       owner_person_id VARCHAR2(128),
       created_by_person_id VARCHAR2(128),
       created_by_email VARCHAR2(320),
       created_at VARCHAR2(64),
       updated_at VARCHAR2(64),
       last_post_at VARCHAR2(64),
       thread_status VARCHAR2(32)
     )`,
  );
  await tryExecuteDdl(
    connection,
    "ALTER TABLE share_threads ADD group_description CLOB",
  );
  await tryExecuteDdl(
    connection,
    `CREATE TABLE share_thread_members (
       thread_member_id VARCHAR2(128) PRIMARY KEY,
       thread_id VARCHAR2(128) NOT NULL,
       family_group_key VARCHAR2(128) NOT NULL,
       person_id VARCHAR2(128) NOT NULL,
       group_display_name VARCHAR2(512),
       member_role VARCHAR2(64),
       joined_at VARCHAR2(64),
       last_read_at VARCHAR2(64),
       muted_until VARCHAR2(64),
       is_active VARCHAR2(8)
     )`,
  );
  await tryExecuteDdl(
    connection,
    "ALTER TABLE share_thread_members ADD group_display_name VARCHAR2(512)",
  );
  await tryExecuteDdl(
    connection,
    `CREATE TABLE share_conversations (
       conversation_id VARCHAR2(128) PRIMARY KEY,
       thread_id VARCHAR2(128) NOT NULL,
       family_group_key VARCHAR2(128) NOT NULL,
       title VARCHAR2(512) NOT NULL,
       conversation_kind VARCHAR2(32),
       owner_person_id VARCHAR2(128),
       created_by_person_id VARCHAR2(128),
       created_by_email VARCHAR2(320),
       created_at VARCHAR2(64),
       updated_at VARCHAR2(64),
       last_activity_at VARCHAR2(64),
       conversation_status VARCHAR2(32)
     )`,
  );
  await tryExecuteDdl(
    connection,
    `CREATE TABLE share_conversation_members (
       conversation_member_id VARCHAR2(128) PRIMARY KEY,
       conversation_id VARCHAR2(128) NOT NULL,
       thread_id VARCHAR2(128) NOT NULL,
       family_group_key VARCHAR2(128) NOT NULL,
       person_id VARCHAR2(128) NOT NULL,
       member_role VARCHAR2(64),
       joined_at VARCHAR2(64),
       last_read_at VARCHAR2(64),
       is_active VARCHAR2(8)
     )`,
  );
  await tryExecuteDdl(
    connection,
    `CREATE TABLE share_posts (
       post_id VARCHAR2(128) PRIMARY KEY,
       thread_id VARCHAR2(128) NOT NULL,
       conversation_id VARCHAR2(128),
       family_group_key VARCHAR2(128) NOT NULL,
       file_id VARCHAR2(512),
       caption_text CLOB,
       author_person_id VARCHAR2(128),
       author_display_name VARCHAR2(512),
       author_email VARCHAR2(320),
       created_at VARCHAR2(64),
       updated_at VARCHAR2(64),
       post_status VARCHAR2(32)
     )`,
  );
  await tryExecuteDdl(
    connection,
    `CREATE TABLE share_post_comments (
       comment_id VARCHAR2(128) PRIMARY KEY,
       post_id VARCHAR2(128) NOT NULL,
       thread_id VARCHAR2(128) NOT NULL,
       family_group_key VARCHAR2(128) NOT NULL,
       parent_comment_id VARCHAR2(128),
       author_person_id VARCHAR2(128),
       author_display_name VARCHAR2(512),
       author_email VARCHAR2(320),
       comment_text CLOB,
       comment_status VARCHAR2(32),
       created_at VARCHAR2(64),
       updated_at VARCHAR2(64),
       deleted_at VARCHAR2(64)
     )`,
  );
  await tryExecuteDdl(
    connection,
    `CREATE TABLE media_links (
       family_group_key VARCHAR2(128),
       link_id VARCHAR2(128) PRIMARY KEY,
       media_id VARCHAR2(128),
       entity_type VARCHAR2(64),
       entity_id VARCHAR2(128),
       usage_type VARCHAR2(64),
       label VARCHAR2(512),
       description CLOB,
       photo_date VARCHAR2(64),
       is_primary VARCHAR2(8),
       sort_order NUMBER,
       media_metadata CLOB,
       created_at VARCHAR2(64)
     )`,
  );

  const indexStatements = [
    "CREATE UNIQUE INDEX ux_share_threads_scope ON share_threads(family_group_key, audience_type, audience_key)",
    "CREATE INDEX ix_share_threads_member ON share_thread_members(person_id, is_active, thread_id)",
    "CREATE UNIQUE INDEX ux_share_thread_members_person ON share_thread_members(thread_id, person_id)",
    "CREATE INDEX ix_share_conversations_thread ON share_conversations(thread_id, last_activity_at, created_at)",
    "CREATE UNIQUE INDEX ux_share_conversation_members_person ON share_conversation_members(conversation_id, person_id)",
    "CREATE INDEX ix_share_conversation_members_lookup ON share_conversation_members(thread_id, person_id, is_active)",
    "CREATE INDEX ix_share_posts_conversation ON share_posts(conversation_id, thread_id, created_at)",
    "CREATE INDEX ix_share_post_comments_post ON share_post_comments(post_id, created_at)",
    "CREATE INDEX ix_media_links_entity ON media_links(family_group_key, entity_type, entity_id)",
    "CREATE INDEX ix_media_links_media ON media_links(media_id, family_group_key)",
  ];
  for (const sql of indexStatements) {
    await tryExecuteDdl(connection, sql);
  }

  await connection.commit();
  tablesEnsured = true;
}

function mapCircle(row: Record<string, unknown>): ConversationCircle {
  const lastActivityAt = getCell(row, "LAST_POST_AT") || getCell(row, "UPDATED_AT") || getCell(row, "CREATED_AT");
  const viewerRole = normalizeLower(getCell(row, "VIEWER_ROLE")) || "member";
  const ownerPersonId = getCell(row, "OWNER_PERSON_ID");
  const createdByPersonId = getCell(row, "CREATED_BY_PERSON_ID");
  return {
    circleId: getCell(row, "THREAD_ID"),
    title: getCell(row, "VIEWER_GROUP_DISPLAY_NAME") || getCell(row, "AUDIENCE_LABEL") || "Family Group",
    defaultTitle: getCell(row, "AUDIENCE_LABEL") || "Family Group",
    description: getCell(row, "GROUP_DESCRIPTION"),
    familyGroupKey: getCell(row, "FAMILY_GROUP_KEY"),
    ownerPersonId,
    createdByPersonId,
    createdAt: getCell(row, "CREATED_AT"),
    updatedAt: getCell(row, "UPDATED_AT"),
    lastActivityAt,
    unreadCount: getNumber(row, "UNREAD_COUNT"),
    memberLastReadAt: getCell(row, "MEMBER_LAST_READ_AT"),
    viewerRole,
    canDelete: viewerRole === "owner",
    mutedUntil: getCell(row, "MUTED_UNTIL"),
    members: [],
  };
}

function mapConversation(row: Record<string, unknown>, directObjectUrlFactory?: DirectObjectUrlFactory | null): CircleConversation {
  const previewThumbnailObjectKey = getCell(row, "PREVIEW_THUMBNAIL_OBJECT_KEY");
  const previewOriginalObjectKey = getCell(row, "PREVIEW_ORIGINAL_OBJECT_KEY");
  return {
    conversationId: getCell(row, "CONVERSATION_ID"),
    circleId: getCell(row, "THREAD_ID"),
    title: getCell(row, "TITLE") || "Conversation",
    ownerPersonId: getCell(row, "OWNER_PERSON_ID"),
    createdByPersonId: getCell(row, "CREATED_BY_PERSON_ID"),
    createdByEmail: getCell(row, "CREATED_BY_EMAIL"),
    createdAt: getCell(row, "CREATED_AT"),
    updatedAt: getCell(row, "UPDATED_AT"),
    lastActivityAt: getCell(row, "LAST_ACTIVITY_AT") || getCell(row, "UPDATED_AT") || getCell(row, "CREATED_AT"),
    unreadCount: getNumber(row, "UNREAD_COUNT"),
    memberLastReadAt: getCell(row, "MEMBER_LAST_READ_AT"),
    previewText: getCell(row, "PREVIEW_TEXT"),
    previewCreatedAt: getCell(row, "PREVIEW_CREATED_AT"),
    previewMediaKind: getCell(row, "PREVIEW_MEDIA_KIND"),
    previewThumbnailObjectKey,
    previewOriginalObjectKey,
    previewImageUrl: directObjectUrlFactory && previewThumbnailObjectKey ? directObjectUrlFactory(previewThumbnailObjectKey) : "",
    previewOriginalUrl: directObjectUrlFactory && previewOriginalObjectKey ? directObjectUrlFactory(previewOriginalObjectKey) : "",
  };
}

function buildMediaObject(row: Record<string, unknown>, directObjectUrlFactory: DirectObjectUrlFactory): ConversationPostMedia | null {
  const fileId = getCell(row, "FILE_ID");
  if (!fileId) return null;
  const originalObjectKey = getCell(row, "ORIGINAL_OBJECT_KEY");
  const thumbnailObjectKey = getCell(row, "THUMBNAIL_OBJECT_KEY");
  return {
    mediaId: getCell(row, "MEDIA_ID"),
    fileId,
    mediaKind: getCell(row, "MEDIA_KIND"),
    label: getCell(row, "MEDIA_LABEL") || getCell(row, "FILE_NAME"),
    description: getCell(row, "MEDIA_DESCRIPTION"),
    photoDate: getCell(row, "MEDIA_PHOTO_DATE"),
    sourceProvider: getCell(row, "SOURCE_PROVIDER"),
    mimeType: getCell(row, "MIME_TYPE"),
    fileName: getCell(row, "FILE_NAME"),
    fileSizeBytes: getCell(row, "FILE_SIZE_BYTES"),
    originalObjectKey,
    thumbnailObjectKey,
    previewUrl: directObjectUrlFactory && thumbnailObjectKey ? directObjectUrlFactory(thumbnailObjectKey) : "",
    originalUrl: directObjectUrlFactory && originalObjectKey ? directObjectUrlFactory(originalObjectKey) : "",
    taggedPeople: [],
  };
}

function mapPost(row: Record<string, unknown>, directObjectUrlFactory: DirectObjectUrlFactory): ConversationPost {
  return {
    postId: getCell(row, "POST_ID"),
    circleId: getCell(row, "THREAD_ID"),
    conversationId: getCell(row, "CONVERSATION_ID"),
    fileId: getCell(row, "FILE_ID"),
    caption: getCell(row, "CAPTION_TEXT"),
    authorPersonId: getCell(row, "AUTHOR_PERSON_ID"),
    authorDisplayName: getCell(row, "AUTHOR_DISPLAY_NAME"),
    authorEmail: getCell(row, "AUTHOR_EMAIL"),
    createdAt: getCell(row, "CREATED_AT"),
    updatedAt: getCell(row, "UPDATED_AT"),
    media: buildMediaObject(row, directObjectUrlFactory),
    comments: [],
  };
}

async function listTaggedPeopleByFileId(connection: DbConnection, fileIds: string[]) {
  const normalizedFileIds = uniquePersonIds(fileIds);
  const out = new Map<string, ConversationTaggedPerson[]>();
  if (!normalizedFileIds.length) return out;

  const binds: Record<string, unknown> = { familyGroupKey: FAMAILINK_SHARE_KEY };
  const inList = bindList("file", normalizedFileIds, binds);
  const result = await connection.execute(
    `SELECT
       a.file_id,
       l.entity_id AS person_id,
       COALESCE(NULLIF(TRIM(p.display_name), ''), TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), l.entity_id) AS display_name
     FROM media_links l
     INNER JOIN media_assets a
       ON TRIM(a.media_id) = TRIM(l.media_id)
     LEFT JOIN people p
       ON TRIM(p.person_id) = TRIM(l.entity_id)
     WHERE LOWER(TRIM(l.family_group_key)) = :familyGroupKey
       AND LOWER(TRIM(l.entity_type)) = 'person'
       AND TRIM(a.file_id) IN (${inList})
     ORDER BY display_name, person_id`,
    binds,
    OUT_FORMAT,
  );
  for (const row of result.rows ?? []) {
    const fileId = getCell(row, "FILE_ID");
    const personId = getCell(row, "PERSON_ID");
    if (!fileId || !personId) continue;
    const current = out.get(fileId) ?? [];
    current.push({
      personId,
      displayName: getCell(row, "DISPLAY_NAME") || personId,
    });
    out.set(fileId, current);
  }
  return out;
}

function mapComment(row: Record<string, unknown>): ConversationComment {
  return {
    commentId: getCell(row, "COMMENT_ID"),
    postId: getCell(row, "POST_ID"),
    parentCommentId: getCell(row, "PARENT_COMMENT_ID"),
    authorPersonId: getCell(row, "AUTHOR_PERSON_ID"),
    authorDisplayName: getCell(row, "AUTHOR_DISPLAY_NAME"),
    authorEmail: getCell(row, "AUTHOR_EMAIL"),
    commentText: getCell(row, "COMMENT_TEXT"),
    createdAt: getCell(row, "CREATED_AT"),
    updatedAt: getCell(row, "UPDATED_AT"),
  };
}

async function listMembersForCircles(connection: DbConnection, circleIds: string[]) {
  const ids = uniquePersonIds(circleIds);
  const byCircle = new Map<string, ConversationMember[]>();
  if (!ids.length) return byCircle;
  const binds: Record<string, unknown> = {};
  const inList = bindList("circle", ids, binds);
  const result = await connection.execute(
    `SELECT
       m.thread_id,
       m.person_id,
       TRIM(NVL(m.group_display_name, '')) AS group_display_name,
       LOWER(TRIM(NVL(m.member_role, 'member'))) AS member_role,
       COALESCE(NULLIF(TRIM(p.display_name), ''), TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), m.person_id) AS display_name
     FROM share_thread_members m
     LEFT JOIN people p
       ON TRIM(p.person_id) = TRIM(m.person_id)
     WHERE TRIM(m.thread_id) IN (${inList})
       AND LOWER(TRIM(NVL(m.is_active, 'TRUE'))) <> 'false'
     ORDER BY m.thread_id, display_name`,
    binds,
    OUT_FORMAT,
  );
  for (const row of result.rows ?? []) {
    const circleId = getCell(row, "THREAD_ID");
    const members = byCircle.get(circleId) ?? [];
    members.push({
      personId: getCell(row, "PERSON_ID"),
      displayName: getCell(row, "DISPLAY_NAME"),
      groupDisplayName: getCell(row, "GROUP_DISPLAY_NAME"),
      role: getCell(row, "MEMBER_ROLE") || "member",
    });
    byCircle.set(circleId, members);
  }
  return byCircle;
}

export async function listConversationCirclesForPerson(personId: string): Promise<ConversationCircle[]> {
  const viewerPersonId = normalize(personId);
  if (!viewerPersonId) return [];
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const result = await connection.execute(
      `SELECT
         t.thread_id,
         t.family_group_key,
         t.audience_label,
         COALESCE(NULLIF(TRIM(m.group_display_name), ''), NULLIF(TRIM(t.audience_label), ''), 'Family Group') AS viewer_group_display_name,
         DBMS_LOB.SUBSTR(t.group_description, 4000, 1) AS group_description,
         t.owner_person_id,
         t.created_by_person_id,
         t.created_at,
         t.updated_at,
         t.last_post_at,
         LOWER(TRIM(NVL(m.member_role, 'member'))) AS viewer_role,
         m.muted_until,
         m.last_read_at AS member_last_read_at,
         (
           SELECT COUNT(*)
           FROM share_posts p
           INNER JOIN share_conversation_members cm
             ON TRIM(cm.conversation_id) = TRIM(NVL(p.conversation_id, ''))
            AND TRIM(cm.person_id) = :personId
           WHERE TRIM(p.thread_id) = TRIM(t.thread_id)
             AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
             AND (
               NULLIF(TRIM(cm.last_read_at), '') IS NULL
               OR TRIM(p.created_at) > TRIM(cm.last_read_at)
             )
         ) +
         (
           SELECT COUNT(*)
           FROM share_post_comments sc
           INNER JOIN share_posts p
             ON TRIM(p.post_id) = TRIM(sc.post_id)
           INNER JOIN share_conversation_members cm
             ON TRIM(cm.conversation_id) = TRIM(NVL(p.conversation_id, ''))
            AND TRIM(cm.person_id) = :personId
           WHERE TRIM(sc.thread_id) = TRIM(t.thread_id)
             AND LOWER(TRIM(NVL(sc.comment_status, 'active'))) <> 'deleted'
             AND (
               NULLIF(TRIM(cm.last_read_at), '') IS NULL
               OR TRIM(sc.created_at) > TRIM(cm.last_read_at)
             )
         ) AS unread_count
       FROM share_thread_members m
       INNER JOIN share_threads t
         ON TRIM(t.thread_id) = TRIM(m.thread_id)
       WHERE TRIM(m.person_id) = :personId
         AND TRIM(t.family_group_key) = :familyGroupKey
         AND LOWER(TRIM(NVL(t.audience_type, 'person_group'))) IN ('person_group', 'person_circle')
         AND LOWER(TRIM(NVL(m.is_active, 'TRUE'))) <> 'false'
         AND LOWER(TRIM(NVL(t.thread_status, 'active'))) <> 'archived'
       ORDER BY COALESCE(NULLIF(TRIM(t.last_post_at), ''), NULLIF(TRIM(t.updated_at), ''), t.created_at) DESC,
                t.audience_label`,
      { personId: viewerPersonId, familyGroupKey: FAMAILINK_SHARE_KEY },
      OUT_FORMAT,
    );
    const circles = (result.rows ?? []).map(mapCircle);
    const membersByCircle = await listMembersForCircles(
      connection,
      circles.map((circle) => circle.circleId),
    );
    return circles.map((circle) => ({
      ...circle,
      members: membersByCircle.get(circle.circleId) ?? [],
    }));
  });
}

export async function getConversationCircleForPerson(circleId: string, personId: string): Promise<ConversationCircle | null> {
  const normalizedCircleId = normalize(circleId);
  const viewerPersonId = normalize(personId);
  if (!normalizedCircleId || !viewerPersonId) return null;
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const result = await connection.execute(
      `SELECT
         t.thread_id,
         t.family_group_key,
         t.audience_label,
         COALESCE(NULLIF(TRIM(m.group_display_name), ''), NULLIF(TRIM(t.audience_label), ''), 'Family Group') AS viewer_group_display_name,
         DBMS_LOB.SUBSTR(t.group_description, 4000, 1) AS group_description,
         t.owner_person_id,
         t.created_by_person_id,
         t.created_at,
         t.updated_at,
         t.last_post_at,
         LOWER(TRIM(NVL(m.member_role, 'member'))) AS viewer_role,
         m.muted_until,
         m.last_read_at AS member_last_read_at,
         0 AS unread_count
       FROM share_thread_members m
       INNER JOIN share_threads t
         ON TRIM(t.thread_id) = TRIM(m.thread_id)
       WHERE TRIM(t.thread_id) = :circleId
         AND TRIM(t.family_group_key) = :familyGroupKey
         AND LOWER(TRIM(NVL(t.audience_type, 'person_group'))) IN ('person_group', 'person_circle')
         AND TRIM(m.person_id) = :personId
         AND LOWER(TRIM(NVL(m.is_active, 'TRUE'))) <> 'false'
         AND LOWER(TRIM(NVL(t.thread_status, 'active'))) <> 'archived'
       FETCH FIRST 1 ROWS ONLY`,
      { circleId: normalizedCircleId, personId: viewerPersonId, familyGroupKey: FAMAILINK_SHARE_KEY },
      OUT_FORMAT,
    );
    const row = result.rows?.[0] ?? null;
    if (!row) return null;
    const circle = mapCircle(row);
    const members = await listMembersForCircles(connection, [circle.circleId]);
    return { ...circle, members: members.get(circle.circleId) ?? [] };
  });
}

async function findCircleBySignature(connection: DbConnection, signature: string, memberCount: number, viewerPersonId: string) {
  const result = await connection.execute(
    `SELECT *
     FROM (
       SELECT
         t.thread_id,
         t.family_group_key,
         t.audience_label,
         COALESCE(NULLIF(TRIM(viewer_m.group_display_name), ''), NULLIF(TRIM(t.audience_label), ''), 'Family Group') AS viewer_group_display_name,
         DBMS_LOB.SUBSTR(t.group_description, 4000, 1) AS group_description,
         t.owner_person_id,
         t.created_by_person_id,
         t.created_at,
         t.updated_at,
         t.last_post_at,
         LOWER(TRIM(NVL(viewer_m.member_role, 'member'))) AS viewer_role,
         '' AS member_last_read_at,
         0 AS unread_count,
         LISTAGG(TRIM(m.person_id), '|') WITHIN GROUP (ORDER BY TRIM(m.person_id)) AS member_signature
       FROM share_threads t
       INNER JOIN share_thread_members m
         ON TRIM(m.thread_id) = TRIM(t.thread_id)
       INNER JOIN share_thread_members viewer_m
         ON TRIM(viewer_m.thread_id) = TRIM(t.thread_id)
        AND TRIM(viewer_m.person_id) = :viewerPersonId
        AND LOWER(TRIM(NVL(viewer_m.is_active, 'TRUE'))) <> 'false'
       WHERE LOWER(TRIM(NVL(t.thread_status, 'active'))) <> 'archived'
         AND TRIM(t.family_group_key) = :familyGroupKey
         AND LOWER(TRIM(NVL(t.audience_type, 'person_group'))) IN ('person_group', 'person_circle')
         AND LOWER(TRIM(NVL(m.is_active, 'TRUE'))) <> 'false'
       GROUP BY t.thread_id, t.family_group_key, t.audience_label, viewer_m.group_display_name, DBMS_LOB.SUBSTR(t.group_description, 4000, 1), t.owner_person_id,
                t.created_by_person_id, t.created_at, t.updated_at, t.last_post_at, viewer_m.member_role
       HAVING COUNT(*) = :memberCount
     )
     WHERE member_signature = :signature
     FETCH FIRST 1 ROWS ONLY`,
    { signature, memberCount, viewerPersonId, familyGroupKey: FAMAILINK_SHARE_KEY },
    OUT_FORMAT,
  );
  const row = result.rows?.[0] ?? null;
  return row ? mapCircle(row) : null;
}

export async function createConversationCircle(input: {
  actor: SessionActor;
  title: string;
  description?: string;
  memberPersonIds: string[];
  memberGroupNames?: Record<string, string>;
}): Promise<{ circle: ConversationCircle; duplicate: boolean }> {
  const actorPersonId = normalize(input.actor.personId);
  const title = normalize(input.title) || "Family Group";
  const description = normalize(input.description);
  const members = uniquePersonIds([actorPersonId, ...input.memberPersonIds]);
  if (!actorPersonId || members.length < 2) {
    throw new Error("group_requires_at_least_two_people");
  }
  const related = new Set((await listRelatedFamilyPeople(actorPersonId)).map((person) => person.personId));
  if (members.some((id) => id !== actorPersonId && !related.has(id))) throw new Error("group_member_not_in_directory");
  const signature = memberSignature(members);
  const memberGroupNames = input.memberGroupNames ?? {};
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);

    const blockBinds: Record<string, unknown> = {};
    const memberList = bindList("candidate", members, blockBinds);
    const blocked = await connection.execute(`SELECT 1 FROM famailink_person_blocks
      WHERE blocker_person_id IN (${memberList}) AND blocked_person_id IN (${memberList}) FETCH FIRST 1 ROWS ONLY`, blockBinds, OUT_FORMAT);
    if (blocked.rows?.length) throw new Error("group_audience_not_allowed");
    const existing = await findCircleBySignature(connection, signature, members.length, actorPersonId);
    if (existing) {
      const membersByCircle = await listMembersForCircles(connection, [existing.circleId]);
      return { circle: { ...existing, members: membersByCircle.get(existing.circleId) ?? [] }, duplicate: true };
    }

    const createdAt = nowIso();
    const circleId = newId("circle");
    const audienceKey = groupAudienceKey(signature);
    try {
      await connection.execute(
        `INSERT INTO share_threads (
           thread_id,
           family_group_key,
           audience_type,
           audience_key,
           audience_label,
           group_description,
           owner_person_id,
           created_by_person_id,
           created_by_email,
           created_at,
           updated_at,
           last_post_at,
           thread_status
         ) VALUES (
           :circleId,
           :familyGroupKey,
           :audienceType,
           :audienceKey,
           :title,
           :description,
           :ownerPersonId,
           :createdByPersonId,
           :createdByEmail,
           :createdAt,
           :updatedAt,
           :lastPostAt,
           :threadStatus
         )`,
        {
          circleId,
          familyGroupKey: FAMAILINK_SHARE_KEY,
          audienceType: "person_group",
          audienceKey,
          title,
          description,
          ownerPersonId: actorPersonId,
          createdByPersonId: actorPersonId,
          createdByEmail: normalizeLower(input.actor.userEmail),
          createdAt,
          updatedAt: createdAt,
          lastPostAt: "",
          threadStatus: "active",
        },
        { autoCommit: false },
      );
      for (const memberPersonId of members) {
        await connection.execute(
          `INSERT INTO share_thread_members (
             thread_member_id,
             thread_id,
             family_group_key,
             person_id,
             group_display_name,
             member_role,
             joined_at,
             last_read_at,
             muted_until,
             is_active
           ) VALUES (
             :memberId,
             :circleId,
             :familyGroupKey,
             :personId,
             :groupDisplayName,
             :memberRole,
             :joinedAt,
             :lastReadAt,
             :mutedUntil,
             :isActive
           )`,
          {
            memberId: newId("ctm"),
            circleId,
            familyGroupKey: FAMAILINK_SHARE_KEY,
            personId: memberPersonId,
            groupDisplayName: normalize(memberGroupNames[memberPersonId]) || title,
            memberRole: memberPersonId === actorPersonId ? "owner" : "member",
            joinedAt: createdAt,
            lastReadAt: memberPersonId === actorPersonId ? createdAt : "",
            mutedUntil: "",
            isActive: "TRUE",
          },
          { autoCommit: false },
        );
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }

    const created = await getConversationCircleForPerson(circleId, actorPersonId);
    if (!created) throw new Error("created_group_not_found");
    return { circle: created, duplicate: false };
  });
}

export async function deleteConversationCircle(input: {
  actor: SessionActor;
  circleId: string;
}) {
  const actorPersonId = normalize(input.actor.personId);
  const circleId = normalize(input.circleId);
  if (!actorPersonId || !circleId) throw new Error("group_not_found");

  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    try {
      const check = await connection.execute(
        `SELECT
           t.thread_id,
           t.owner_person_id,
           LOWER(TRIM(NVL(m.member_role, 'member'))) AS viewer_role
         FROM share_threads t
         INNER JOIN share_thread_members m
           ON TRIM(m.thread_id) = TRIM(t.thread_id)
         WHERE TRIM(t.thread_id) = :circleId
           AND TRIM(t.family_group_key) = :familyGroupKey
           AND LOWER(TRIM(NVL(t.audience_type, 'person_group'))) IN ('person_group', 'person_circle')
           AND LOWER(TRIM(NVL(t.thread_status, 'active'))) <> 'archived'
           AND TRIM(m.person_id) = :personId
           AND LOWER(TRIM(NVL(m.is_active, 'TRUE'))) <> 'false'
         FOR UPDATE OF t.owner_person_id`,
        { circleId, familyGroupKey: FAMAILINK_SHARE_KEY, personId: actorPersonId },
        OUT_FORMAT,
      );
      const row = check.rows?.[0] ?? null;
      if (!row) throw new Error("group_not_found_or_not_member");
      const isOwner = getCell(row, "OWNER_PERSON_ID") === actorPersonId;
      if (!isOwner) throw new Error("group_delete_requires_owner");

      const archivedAt = nowIso();
      const archivedAudienceKey = `archived:${circleId}:${Date.now()}`;
      await connection.execute(
        `UPDATE share_threads
         SET thread_status = 'archived',
             audience_key = :archivedAudienceKey,
             updated_at = :updatedAt
         WHERE TRIM(thread_id) = :circleId`,
        { archivedAudienceKey, updatedAt: archivedAt, circleId },
        { autoCommit: false },
      );
      await connection.execute(
        `UPDATE share_conversations
         SET conversation_status = 'archived',
             updated_at = :updatedAt,
             last_activity_at = COALESCE(NULLIF(TRIM(last_activity_at), ''), :updatedAt)
         WHERE TRIM(thread_id) = :circleId
           AND LOWER(TRIM(NVL(conversation_status, 'active'))) <> 'archived'`,
        { updatedAt: archivedAt, circleId },
        { autoCommit: false },
      );
      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  });
}

export async function updateConversationCircleName(input: {
  actor: SessionActor;
  circleId: string;
  title: string;
}): Promise<ConversationCircle> {
  const actorPersonId = normalize(input.actor.personId);
  const circleId = normalize(input.circleId);
  const title = normalize(input.title);
  if (!actorPersonId || !circleId) throw new Error("group_not_found");
  if (!title) throw new Error("group_name_required");

  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const circle = await getConversationCircleForPerson(circleId, actorPersonId);
    if (!circle) throw new Error("group_not_found_or_not_member");

    const updatedAt = nowIso();
    try {
      await connection.execute(
        `UPDATE share_threads
         SET audience_label = :title,
             updated_at = :updatedAt
         WHERE TRIM(thread_id) = :circleId
           AND TRIM(family_group_key) = :familyGroupKey
           AND LOWER(TRIM(NVL(thread_status, 'active'))) <> 'archived'`,
        { title, updatedAt, circleId: circle.circleId, familyGroupKey: FAMAILINK_SHARE_KEY },
        { autoCommit: false },
      );
      await connection.execute(
        `UPDATE share_thread_members
         SET group_display_name = :title
         WHERE TRIM(thread_id) = :circleId
           AND LOWER(TRIM(NVL(is_active, 'TRUE'))) <> 'false'
           AND (
             NULLIF(TRIM(group_display_name), '') IS NULL
             OR TRIM(group_display_name) = :defaultTitle
             OR TRIM(group_display_name) = :currentTitle
           )`,
        {
          title,
          circleId: circle.circleId,
          defaultTitle: circle.defaultTitle,
          currentTitle: circle.title,
        },
        { autoCommit: false },
      );
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }

    const updated = await getConversationCircleForPerson(circle.circleId, actorPersonId);
    if (!updated) throw new Error("updated_group_not_found");
    return updated;
  });
}

export async function listCircleConversations(input: {
  circleId: string;
  personId: string;
}): Promise<CircleConversation[]> {
  const circle = await getConversationCircleForPerson(input.circleId, input.personId);
  if (!circle) return [];
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const directObjectUrlFactory = await getOciDirectObjectUrlFactory().catch(() => null);
    const result = await connection.execute(
      `SELECT
         c.conversation_id,
         c.thread_id,
         c.title,
         c.owner_person_id,
         c.created_by_person_id,
         c.created_by_email,
         c.created_at,
         c.updated_at,
         c.last_activity_at,
         cm.last_read_at AS member_last_read_at,
         (
           SELECT COUNT(*)
           FROM share_posts p
           WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
             AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
             AND (
               NULLIF(TRIM(cm.last_read_at), '') IS NULL
               OR TRIM(p.created_at) > TRIM(cm.last_read_at)
             )
         ) +
         (
           SELECT COUNT(*)
           FROM share_post_comments sc
           INNER JOIN share_posts p
             ON TRIM(p.post_id) = TRIM(sc.post_id)
           WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
             AND LOWER(TRIM(NVL(sc.comment_status, 'active'))) <> 'deleted'
             AND (
               NULLIF(TRIM(cm.last_read_at), '') IS NULL
               OR TRIM(sc.created_at) > TRIM(cm.last_read_at)
             )
         ) AS unread_count
         ,
         COALESCE(
           (
             SELECT activity_text
             FROM (
               SELECT
                 NULLIF(TRIM(DBMS_LOB.SUBSTR(p.caption_text, 220, 1)), '') AS activity_text,
                 p.created_at AS activity_created_at,
                 0 AS activity_order
               FROM share_posts p
               WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
                 AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
               UNION ALL
               SELECT
                 DBMS_LOB.SUBSTR(sc.comment_text, 220, 1) AS activity_text,
                 sc.created_at AS activity_created_at,
                 1 AS activity_order
               FROM share_post_comments sc
               INNER JOIN share_posts p
                 ON TRIM(p.post_id) = TRIM(sc.post_id)
               WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
                 AND LOWER(TRIM(NVL(sc.comment_status, 'active'))) <> 'deleted'
             ) activity
             WHERE NULLIF(TRIM(activity_text), '') IS NOT NULL
               AND (
                 NULLIF(TRIM(cm.last_read_at), '') IS NULL
                 OR TRIM(activity_created_at) > TRIM(cm.last_read_at)
               )
             ORDER BY activity_created_at ASC, activity_order ASC
             FETCH FIRST 1 ROWS ONLY
           ),
           (
             SELECT activity_text
             FROM (
               SELECT
                 NULLIF(TRIM(DBMS_LOB.SUBSTR(p.caption_text, 220, 1)), '') AS activity_text,
                 p.created_at AS activity_created_at,
                 0 AS activity_order
               FROM share_posts p
               WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
                 AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
               UNION ALL
               SELECT
                 DBMS_LOB.SUBSTR(sc.comment_text, 220, 1) AS activity_text,
                 sc.created_at AS activity_created_at,
                 1 AS activity_order
               FROM share_post_comments sc
               INNER JOIN share_posts p
                 ON TRIM(p.post_id) = TRIM(sc.post_id)
               WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
                 AND LOWER(TRIM(NVL(sc.comment_status, 'active'))) <> 'deleted'
             ) activity
             WHERE NULLIF(TRIM(activity_text), '') IS NOT NULL
             ORDER BY activity_created_at DESC, activity_order DESC
             FETCH FIRST 1 ROWS ONLY
           ),
           ''
         ) AS preview_text,
         COALESCE(
           (
             SELECT activity_created_at
             FROM (
               SELECT
                 NULLIF(TRIM(DBMS_LOB.SUBSTR(p.caption_text, 220, 1)), '') AS activity_text,
                 p.created_at AS activity_created_at,
                 0 AS activity_order
               FROM share_posts p
               WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
                 AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
               UNION ALL
               SELECT
                 DBMS_LOB.SUBSTR(sc.comment_text, 220, 1) AS activity_text,
                 sc.created_at AS activity_created_at,
                 1 AS activity_order
               FROM share_post_comments sc
               INNER JOIN share_posts p
                 ON TRIM(p.post_id) = TRIM(sc.post_id)
               WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
                 AND LOWER(TRIM(NVL(sc.comment_status, 'active'))) <> 'deleted'
             ) activity
             WHERE NULLIF(TRIM(activity_text), '') IS NOT NULL
               AND (
                 NULLIF(TRIM(cm.last_read_at), '') IS NULL
                 OR TRIM(activity_created_at) > TRIM(cm.last_read_at)
               )
             ORDER BY activity_created_at ASC, activity_order ASC
             FETCH FIRST 1 ROWS ONLY
           ),
           (
             SELECT activity_created_at
             FROM (
               SELECT
                 NULLIF(TRIM(DBMS_LOB.SUBSTR(p.caption_text, 220, 1)), '') AS activity_text,
                 p.created_at AS activity_created_at,
                 0 AS activity_order
               FROM share_posts p
               WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
                 AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
               UNION ALL
               SELECT
                 DBMS_LOB.SUBSTR(sc.comment_text, 220, 1) AS activity_text,
                 sc.created_at AS activity_created_at,
                 1 AS activity_order
               FROM share_post_comments sc
               INNER JOIN share_posts p
                 ON TRIM(p.post_id) = TRIM(sc.post_id)
               WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
                 AND LOWER(TRIM(NVL(sc.comment_status, 'active'))) <> 'deleted'
             ) activity
             WHERE NULLIF(TRIM(activity_text), '') IS NOT NULL
             ORDER BY activity_created_at DESC, activity_order DESC
             FETCH FIRST 1 ROWS ONLY
           ),
           ''
        ) AS preview_created_at,
        COALESCE(
          (
            SELECT a.media_kind
            FROM share_posts p
            INNER JOIN media_assets a
              ON TRIM(a.file_id) = TRIM(p.file_id)
            WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
              AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
              AND LOWER(TRIM(NVL(a.media_kind, ''))) = 'image'
              AND NULLIF(TRIM(a.thumbnail_object_key), '') IS NOT NULL
              AND (
                NULLIF(TRIM(cm.last_read_at), '') IS NULL
                OR TRIM(p.created_at) > TRIM(cm.last_read_at)
              )
            ORDER BY p.created_at ASC, p.post_id ASC
            FETCH FIRST 1 ROWS ONLY
          ),
          (
            SELECT a.media_kind
            FROM share_posts p
            INNER JOIN media_assets a
              ON TRIM(a.file_id) = TRIM(p.file_id)
            WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
              AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
              AND LOWER(TRIM(NVL(a.media_kind, ''))) = 'image'
              AND NULLIF(TRIM(a.thumbnail_object_key), '') IS NOT NULL
            ORDER BY p.created_at DESC, p.post_id DESC
            FETCH FIRST 1 ROWS ONLY
          ),
          ''
        ) AS preview_media_kind,
        COALESCE(
          (
            SELECT a.thumbnail_object_key
            FROM share_posts p
            INNER JOIN media_assets a
              ON TRIM(a.file_id) = TRIM(p.file_id)
            WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
              AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
              AND LOWER(TRIM(NVL(a.media_kind, ''))) = 'image'
              AND NULLIF(TRIM(a.thumbnail_object_key), '') IS NOT NULL
              AND (
                NULLIF(TRIM(cm.last_read_at), '') IS NULL
                OR TRIM(p.created_at) > TRIM(cm.last_read_at)
              )
            ORDER BY p.created_at ASC, p.post_id ASC
            FETCH FIRST 1 ROWS ONLY
          ),
          (
            SELECT a.thumbnail_object_key
            FROM share_posts p
            INNER JOIN media_assets a
              ON TRIM(a.file_id) = TRIM(p.file_id)
            WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
              AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
              AND LOWER(TRIM(NVL(a.media_kind, ''))) = 'image'
              AND NULLIF(TRIM(a.thumbnail_object_key), '') IS NOT NULL
            ORDER BY p.created_at DESC, p.post_id DESC
            FETCH FIRST 1 ROWS ONLY
          ),
          ''
        ) AS preview_thumbnail_object_key,
        COALESCE(
          (
            SELECT a.original_object_key
            FROM share_posts p
            INNER JOIN media_assets a
              ON TRIM(a.file_id) = TRIM(p.file_id)
            WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
              AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
              AND LOWER(TRIM(NVL(a.media_kind, ''))) = 'image'
              AND NULLIF(TRIM(a.thumbnail_object_key), '') IS NOT NULL
              AND (
                NULLIF(TRIM(cm.last_read_at), '') IS NULL
                OR TRIM(p.created_at) > TRIM(cm.last_read_at)
              )
            ORDER BY p.created_at ASC, p.post_id ASC
            FETCH FIRST 1 ROWS ONLY
          ),
          (
            SELECT a.original_object_key
            FROM share_posts p
            INNER JOIN media_assets a
              ON TRIM(a.file_id) = TRIM(p.file_id)
            WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
              AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
              AND LOWER(TRIM(NVL(a.media_kind, ''))) = 'image'
              AND NULLIF(TRIM(a.thumbnail_object_key), '') IS NOT NULL
            ORDER BY p.created_at DESC, p.post_id DESC
            FETCH FIRST 1 ROWS ONLY
          ),
          ''
        ) AS preview_original_object_key
      FROM share_conversation_members cm
       INNER JOIN share_conversations c
         ON TRIM(c.conversation_id) = TRIM(cm.conversation_id)
       WHERE TRIM(cm.thread_id) = :circleId
         AND TRIM(cm.person_id) = :personId
         AND LOWER(TRIM(NVL(cm.is_active, 'TRUE'))) <> 'false'
         AND LOWER(TRIM(NVL(c.conversation_status, 'active'))) <> 'archived'
       ORDER BY COALESCE(NULLIF(TRIM(c.last_activity_at), ''), NULLIF(TRIM(c.updated_at), ''), c.created_at) DESC,
                c.title`,
      { circleId: circle.circleId, personId: normalize(input.personId) },
      OUT_FORMAT,
    );
    return (result.rows ?? []).map((row) => mapConversation(row, directObjectUrlFactory));
  });
}

async function insertPost(
  connection: DbConnection,
  input: {
    circleId: string;
    conversationId: string;
    familyGroupKey: string;
    actor: SessionActor;
    caption: string;
    fileId?: string;
    createdAt: string;
  },
) {
  const postId = newId("post");
  await connection.execute(
    `INSERT INTO share_posts (
       post_id,
       thread_id,
       conversation_id,
       family_group_key,
       file_id,
       caption_text,
       author_person_id,
       author_display_name,
       author_email,
       created_at,
       updated_at,
       post_status
     ) VALUES (
       :postId,
       :circleId,
       :conversationId,
       :familyGroupKey,
       :fileId,
       :captionText,
       :authorPersonId,
       :authorDisplayName,
       :authorEmail,
       :createdAt,
       :updatedAt,
       :postStatus
     )`,
    {
      postId,
      circleId: input.circleId,
      conversationId: input.conversationId,
      familyGroupKey: input.familyGroupKey,
      fileId: normalize(input.fileId),
      captionText: input.caption,
      authorPersonId: input.actor.personId,
      authorDisplayName: input.actor.username,
      authorEmail: normalizeLower(input.actor.userEmail),
      createdAt: input.createdAt,
      updatedAt: input.createdAt,
      postStatus: "active",
    },
    { autoCommit: false },
  );
  return postId;
}

export async function upsertConversationMediaAsset(input: {
  insertOnly?: boolean;
  mediaId: string;
  fileId: string;
  mediaKind: SupportedMediaKind;
  label: string;
  description: string;
  photoDate?: string;
  sourceProvider: string;
  sourceFileId?: string;
  originalObjectKey: string;
  thumbnailObjectKey?: string;
  checksumSha256?: string;
  mimeType: string;
  fileName: string;
  fileSizeBytes: string;
  mediaWidth?: string;
  mediaHeight?: string;
  mediaDurationSec?: string;
  createdAt: string;
}) {
  const mediaId = normalize(input.mediaId);
  const fileId = normalize(input.fileId);
  if (!mediaId || !fileId) {
    throw new Error("media_asset_requires_ids");
  }
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    await connection.execute(
      `MERGE INTO media_assets target
       USING (
         SELECT
           :mediaId AS media_id,
           :fileId AS file_id,
           :mediaKind AS media_kind,
           :label AS label,
           :description AS description,
           :photoDate AS photo_date,
           :sourceProvider AS source_provider,
           :sourceFileId AS source_file_id,
           :originalObjectKey AS original_object_key,
           :thumbnailObjectKey AS thumbnail_object_key,
           :checksumSha256 AS checksum_sha256,
           :mimeType AS mime_type,
           :fileName AS file_name,
           :fileSizeBytes AS file_size_bytes,
           :mediaWidth AS media_width,
           :mediaHeight AS media_height,
           :mediaDurationSec AS media_duration_sec,
           :createdAt AS created_at
         FROM dual
       ) src
       ON (TRIM(target.file_id) = TRIM(src.file_id))
       WHEN MATCHED THEN UPDATE SET
         target.media_id = src.media_id,
         target.media_kind = src.media_kind,
         target.label = src.label,
         target.description = src.description,
         target.photo_date = src.photo_date,
         target.source_provider = src.source_provider,
         target.source_file_id = src.source_file_id,
         target.original_object_key = src.original_object_key,
         target.thumbnail_object_key = src.thumbnail_object_key,
         target.checksum_sha256 = src.checksum_sha256,
         target.mime_type = src.mime_type,
         target.file_name = src.file_name,
         target.file_size_bytes = src.file_size_bytes,
         target.media_width = src.media_width,
         target.media_height = src.media_height,
         target.media_duration_sec = src.media_duration_sec
       WHERE :insertOnly = 0
       WHEN NOT MATCHED THEN INSERT (
         media_id,
         file_id,
         media_kind,
         label,
         description,
         photo_date,
         source_provider,
         source_file_id,
         original_object_key,
         thumbnail_object_key,
         checksum_sha256,
         mime_type,
         file_name,
         file_size_bytes,
         media_width,
         media_height,
         media_duration_sec,
         created_at
       ) VALUES (
         src.media_id,
         src.file_id,
         src.media_kind,
         src.label,
         src.description,
         src.photo_date,
         src.source_provider,
         src.source_file_id,
         src.original_object_key,
         src.thumbnail_object_key,
         src.checksum_sha256,
         src.mime_type,
         src.file_name,
         src.file_size_bytes,
         src.media_width,
         src.media_height,
         src.media_duration_sec,
         src.created_at
       )`,
      {
        mediaId,
        fileId,
        insertOnly: input.insertOnly ? 1 : 0,
        mediaKind: normalize(input.mediaKind),
        label: normalize(input.label),
        description: normalize(input.description),
        photoDate: normalize(input.photoDate),
        sourceProvider: normalize(input.sourceProvider),
        sourceFileId: normalize(input.sourceFileId) || fileId,
        originalObjectKey: normalize(input.originalObjectKey),
        thumbnailObjectKey: normalize(input.thumbnailObjectKey),
        checksumSha256: normalize(input.checksumSha256),
        mimeType: normalize(input.mimeType),
        fileName: normalize(input.fileName),
        fileSizeBytes: normalize(input.fileSizeBytes),
        mediaWidth: normalize(input.mediaWidth),
        mediaHeight: normalize(input.mediaHeight),
        mediaDurationSec: normalize(input.mediaDurationSec),
        createdAt: normalize(input.createdAt),
      },
      { autoCommit: true },
    );
    return true;
  });
}

export async function createCircleConversation(input: {
  actor: SessionActor;
  circleId: string;
  title: string;
  initialMessage?: string;
}): Promise<CircleConversation> {
  const actorPersonId = normalize(input.actor.personId);
  const circle = await getConversationCircleForPerson(input.circleId, actorPersonId);
  if (!circle) throw new Error("group_not_found_or_not_member");
  const title = normalize(input.title) || "General";
  const memberIds = circle.members.map((member) => member.personId);
  const createdAt = nowIso();
  const conversationId = newId("conv");
  const initialMessage = normalize(input.initialMessage);

  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    try {
      await connection.execute(
        `INSERT INTO share_conversations (
           conversation_id,
           thread_id,
           family_group_key,
           title,
           conversation_kind,
           owner_person_id,
           created_by_person_id,
           created_by_email,
           created_at,
           updated_at,
           last_activity_at,
           conversation_status
         ) VALUES (
           :conversationId,
           :circleId,
           :familyGroupKey,
           :title,
           :conversationKind,
           :ownerPersonId,
           :createdByPersonId,
           :createdByEmail,
           :createdAt,
           :updatedAt,
           :lastActivityAt,
           :conversationStatus
         )`,
        {
          conversationId,
          circleId: circle.circleId,
          familyGroupKey: circle.familyGroupKey || FAMAILINK_SHARE_KEY,
          title,
          conversationKind: "topic",
          ownerPersonId: actorPersonId,
          createdByPersonId: actorPersonId,
          createdByEmail: normalizeLower(input.actor.userEmail),
          createdAt,
          updatedAt: createdAt,
          lastActivityAt: createdAt,
          conversationStatus: "active",
        },
        { autoCommit: false },
      );
      for (const memberPersonId of memberIds) {
        await connection.execute(
          `INSERT INTO share_conversation_members (
             conversation_member_id,
             conversation_id,
             thread_id,
             family_group_key,
             person_id,
             member_role,
             joined_at,
             last_read_at,
             is_active
           ) VALUES (
             :memberId,
             :conversationId,
             :circleId,
             :familyGroupKey,
             :personId,
             :memberRole,
             :joinedAt,
             :lastReadAt,
             :isActive
           )`,
          {
            memberId: newId("cvm"),
            conversationId,
            circleId: circle.circleId,
            familyGroupKey: circle.familyGroupKey || FAMAILINK_SHARE_KEY,
            personId: memberPersonId,
            memberRole: memberPersonId === actorPersonId ? "owner" : "member",
            joinedAt: createdAt,
            lastReadAt: memberPersonId === actorPersonId ? createdAt : "",
            isActive: "TRUE",
          },
          { autoCommit: false },
        );
      }
      if (initialMessage) {
        await insertPost(connection, {
          circleId: circle.circleId,
          conversationId,
          familyGroupKey: circle.familyGroupKey || FAMAILINK_SHARE_KEY,
          actor: input.actor,
          caption: initialMessage,
          createdAt,
        });
      }
      await connection.execute(
        `UPDATE share_threads
         SET updated_at = :updatedAt,
             last_post_at = :lastPostAt
         WHERE TRIM(thread_id) = :circleId`,
        { updatedAt: createdAt, lastPostAt: initialMessage ? createdAt : "", circleId: circle.circleId },
        { autoCommit: false },
      );
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }

    const conversations = await listCircleConversations({ circleId: circle.circleId, personId: actorPersonId });
    const created = conversations.find((conversation) => conversation.conversationId === conversationId);
    if (!created) throw new Error("created_conversation_not_found");
    return created;
  });
}

export async function updateCircleConversation(input: {
  actor: SessionActor;
  circleId: string;
  conversationId: string;
  title: string;
}): Promise<CircleConversation> {
  const actorPersonId = normalize(input.actor.personId);
  const title = normalize(input.title);
  if (!actorPersonId || !normalize(input.circleId) || !normalize(input.conversationId)) {
    throw new Error("conversation_not_found");
  }
  if (!title) throw new Error("conversation_title_required");

  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const conversation = await getConversationForPerson(connection, {
      circleId: input.circleId,
      conversationId: input.conversationId,
      personId: actorPersonId,
    });
    if (!conversation) throw new Error("conversation_not_found_or_not_member");

    const updatedAt = nowIso();
    await connection.execute(
      `UPDATE share_conversations
       SET title = :title,
           updated_at = :updatedAt
       WHERE TRIM(conversation_id) = :conversationId
         AND TRIM(thread_id) = :circleId
         AND LOWER(TRIM(NVL(conversation_status, 'active'))) <> 'archived'`,
      {
        title,
        updatedAt,
        conversationId: conversation.conversationId,
        circleId: conversation.circleId,
      },
      { autoCommit: true },
    );

    const conversations = await listCircleConversations({ circleId: conversation.circleId, personId: actorPersonId });
    const updated = conversations.find((entry) => entry.conversationId === conversation.conversationId);
    if (!updated) throw new Error("updated_conversation_not_found");
    return updated;
  });
}

export async function deleteCircleConversation(input: {
  actor: SessionActor;
  circleId: string;
  conversationId: string;
}) {
  const actorPersonId = normalize(input.actor.personId);
  if (!actorPersonId || !normalize(input.circleId) || !normalize(input.conversationId)) {
    throw new Error("conversation_not_found");
  }

  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const conversation = await getConversationForPerson(connection, {
      circleId: input.circleId,
      conversationId: input.conversationId,
      personId: actorPersonId,
    });
    if (!conversation) throw new Error("conversation_not_found_or_not_member");

    const archivedAt = nowIso();
    await connection.execute(
      `UPDATE share_conversations
       SET conversation_status = 'archived',
           updated_at = :updatedAt,
           last_activity_at = COALESCE(NULLIF(TRIM(last_activity_at), ''), :updatedAt)
       WHERE TRIM(conversation_id) = :conversationId
         AND TRIM(thread_id) = :circleId
         AND LOWER(TRIM(NVL(conversation_status, 'active'))) <> 'archived'`,
      {
        updatedAt: archivedAt,
        conversationId: conversation.conversationId,
        circleId: conversation.circleId,
      },
      { autoCommit: true },
    );
    return true;
  });
}

async function getConversationForPerson(connection: DbConnection, input: { circleId: string; conversationId: string; personId: string }) {
  const result = await connection.execute(
    `SELECT
       c.conversation_id,
       c.thread_id,
       c.family_group_key,
       c.title,
       c.owner_person_id,
       c.created_by_person_id,
       c.created_by_email,
       c.created_at,
       c.updated_at,
       c.last_activity_at,
       cm.last_read_at AS member_last_read_at,
       0 AS unread_count
     FROM share_conversation_members cm
     INNER JOIN share_conversations c
       ON TRIM(c.conversation_id) = TRIM(cm.conversation_id)
     INNER JOIN share_threads t
       ON TRIM(t.thread_id) = TRIM(c.thread_id)
     WHERE TRIM(c.thread_id) = :circleId
       AND TRIM(c.conversation_id) = :conversationId
       AND TRIM(t.family_group_key) = :familyGroupKey
       AND LOWER(TRIM(NVL(t.audience_type, 'person_group'))) IN ('person_group', 'person_circle')
       AND TRIM(cm.person_id) = :personId
       AND EXISTS (
         SELECT 1 FROM share_thread_members tm
         WHERE TRIM(tm.thread_id) = TRIM(c.thread_id)
           AND TRIM(tm.person_id) = :personId
           AND LOWER(TRIM(NVL(tm.is_active, 'TRUE'))) <> 'false'
       )
       AND LOWER(TRIM(NVL(cm.is_active, 'TRUE'))) <> 'false'
       AND LOWER(TRIM(NVL(c.conversation_status, 'active'))) <> 'archived'
       AND LOWER(TRIM(NVL(t.thread_status, 'active'))) <> 'archived'
     FETCH FIRST 1 ROWS ONLY`,
    {
      circleId: normalize(input.circleId),
      conversationId: normalize(input.conversationId),
      personId: normalize(input.personId),
      familyGroupKey: FAMAILINK_SHARE_KEY,
    },
    OUT_FORMAT,
  );
  const row = result.rows?.[0] ?? null;
  return row
    ? {
        ...mapConversation(row),
        familyGroupKey: getCell(row, "FAMILY_GROUP_KEY"),
      }
    : null;
}

export async function canAccessConversation(input: { circleId: string; conversationId: string; personId: string }) {
  return withConnection(async (connection) => Boolean(await getConversationForPerson(connection as DbConnection, input)));
}

export async function listConversationNotificationRecipients(input: { circleId: string; conversationId: string; actorPersonId?: string }): Promise<string[]> {
  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT DISTINCT tm.person_id, tm.muted_until
       FROM share_threads t
       INNER JOIN share_conversations c ON TRIM(c.thread_id) = TRIM(t.thread_id)
       INNER JOIN share_thread_members tm ON TRIM(tm.thread_id) = TRIM(t.thread_id)
       INNER JOIN share_conversation_members cm ON TRIM(cm.conversation_id) = TRIM(c.conversation_id)
         AND TRIM(cm.person_id) = TRIM(tm.person_id)
       WHERE TRIM(t.thread_id) = :circleId AND TRIM(c.conversation_id) = :conversationId
         AND TRIM(t.family_group_key) = :familyGroupKey
         AND LOWER(TRIM(NVL(t.thread_status, 'active'))) <> 'archived'
         AND LOWER(TRIM(NVL(c.conversation_status, 'active'))) <> 'archived'
         AND LOWER(TRIM(NVL(tm.is_active, 'TRUE'))) <> 'false'
         AND LOWER(TRIM(NVL(cm.is_active, 'TRUE'))) <> 'false'
         AND NOT EXISTS (SELECT 1 FROM famailink_person_blocks b
           WHERE (b.blocker_person_id = :actorPersonId AND b.blocked_person_id = tm.person_id)
              OR (b.blocker_person_id = tm.person_id AND b.blocked_person_id = :actorPersonId))
         AND EXISTS (SELECT 1 FROM user_access u
           INNER JOIN famailink_app_access fa ON fa.person_id = u.person_id AND fa.is_enabled = 'TRUE'
           WHERE TRIM(u.person_id) = TRIM(tm.person_id)
           AND LOWER(TRIM(NVL(u.is_enabled, 'TRUE'))) IN ('y','yes','true','1')
           AND LOWER(TRIM(NVL(u.local_access, 'TRUE'))) IN ('y','yes','true','1'))`,
      { circleId: input.circleId, conversationId: input.conversationId, familyGroupKey: FAMAILINK_SHARE_KEY, actorPersonId: input.actorPersonId ?? null }, OUT_FORMAT,
    );
    return ((result.rows ?? []) as Record<string, unknown>[])
      .filter((row) => !getCell(row, "MUTED_UNTIL") || Date.parse(getCell(row, "MUTED_UNTIL")) <= Date.now())
      .map((row) => getCell(row, "PERSON_ID"));
  });
}

export async function listConversationPosts(input: {
  circleId: string;
  conversationId: string;
  personId: string;
  beforeImport?: string;
  onlyPost?: string;
}): Promise<ConversationPost[]> {
  const viewerPersonId = normalize(input.personId);
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const conversation = await getConversationForPerson(connection, {
      circleId: input.circleId,
      conversationId: input.conversationId,
      personId: viewerPersonId,
    });
    if (!conversation) return [];
    const directObjectUrlFactory = await getOciDirectObjectUrlFactory().catch(() => null);
    // Bound historical rows before reading CLOBs or expanding tag/comment binds.
    // Live messages retain normal album and unread behavior.
    const filterBinds: Record<string,string> = {};
    let filter = "";
    if (input.onlyPost) {
      filter = "AND p.post_id = :onlyPost";
      filterBinds.onlyPost = input.onlyPost;
    } else if (conversation.conversationId === PILOT_ID) {
      if (input.beforeImport) filterBinds.beforeImport = input.beforeImport;
      filter = `AND (${input.beforeImport ? "" : "p.post_id NOT LIKE 'wa-%' OR "}p.post_id IN (
        SELECT h.post_id FROM share_posts h WHERE h.conversation_id=:conversationId AND h.thread_id=:circleId
          AND h.post_id LIKE 'wa-%' AND LOWER(TRIM(NVL(h.post_status,'active'))) <> 'deleted'
          ${input.beforeImport ? "AND h.post_id < :beforeImport" : ""}
        ORDER BY h.post_id DESC FETCH FIRST 101 ROWS ONLY))`;
    }
    const result = await connection.execute(
      `SELECT
         p.post_id,
         p.thread_id,
         p.conversation_id,
         p.family_group_key,
         p.file_id,
         p.caption_text,
         p.author_person_id,
         p.author_display_name,
         p.author_email,
         p.created_at,
         p.updated_at,
         a.media_id,
         a.media_kind,
         a.label AS media_label,
         a.description AS media_description,
         a.photo_date AS media_photo_date,
         a.source_provider,
         a.mime_type,
         a.file_name,
         a.file_size_bytes,
         a.original_object_key,
         a.thumbnail_object_key
       FROM share_posts p
       LEFT JOIN media_assets a
         ON TRIM(a.file_id) = TRIM(p.file_id)
       WHERE TRIM(p.thread_id) = :circleId
         AND TRIM(p.conversation_id) = :conversationId
         AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
         ${filter}
       ORDER BY p.created_at, p.post_id`,
      { circleId: conversation.circleId, conversationId: conversation.conversationId, ...filterBinds },
      OUT_FORMAT,
    );
    const posts = (result.rows ?? []).map((row) => mapPost(row, directObjectUrlFactory));
    const taggedPeopleByFileId = await listTaggedPeopleByFileId(
      connection,
      posts.map((post) => post.media?.fileId ?? "").filter(Boolean),
    );
    for (const post of posts) {
      if (post.media) {
        post.media.taggedPeople = taggedPeopleByFileId.get(post.media.fileId) ?? [];
      }
    }
    const postIds = posts.map((post) => post.postId);
    if (!postIds.length) return posts;
    const binds: Record<string, unknown> = {};
    const inList = bindList("post", postIds, binds);
    const commentsResult = await connection.execute(
      `SELECT
         comment_id,
         post_id,
         parent_comment_id,
         author_person_id,
         author_display_name,
         author_email,
         comment_text,
         created_at,
         updated_at
       FROM share_post_comments
       WHERE TRIM(post_id) IN (${inList})
         AND LOWER(TRIM(NVL(comment_status, 'active'))) <> 'deleted'
       ORDER BY created_at, comment_id`,
      binds,
      OUT_FORMAT,
    );
    const commentsByPost = new Map<string, ConversationComment[]>();
    for (const row of commentsResult.rows ?? []) {
      const comment = mapComment(row);
      const comments = commentsByPost.get(comment.postId) ?? [];
      comments.push(comment);
      commentsByPost.set(comment.postId, comments);
    }
    return posts.map((post) => ({
      ...post,
      comments: commentsByPost.get(post.postId) ?? [],
    }));
  });
}

export async function replaceConversationPostTags(input: {
  actor: SessionActor;
  circleId: string;
  conversationId: string;
  postId: string;
  personIds: string[];
  label?: string;
  description?: string;
  photoDate?: string;
}): Promise<ConversationPostTagUpdate> {
  const actorPersonId = normalize(input.actor.personId);
  const postId = normalize(input.postId);
  const requestedPersonIds = uniquePersonIds(input.personIds);
  const label = normalize(input.label);
  const description = normalize(input.description);
  const photoDate = normalize(input.photoDate);
  if (!actorPersonId || !postId) throw new Error("post_not_found");

  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const conversation = await getConversationForPerson(connection, {
      circleId: input.circleId,
      conversationId: input.conversationId,
      personId: actorPersonId,
    });
    if (!conversation) throw new Error("conversation_not_found_or_not_member");

    const postResult = await connection.execute(
      `SELECT
         p.post_id,
         p.file_id,
         a.media_id,
         a.media_kind,
         a.label AS media_label,
         a.description AS media_description,
         a.photo_date AS media_photo_date
       FROM share_posts p
       INNER JOIN media_assets a
         ON TRIM(a.file_id) = TRIM(p.file_id)
       WHERE TRIM(p.post_id) = :postId
         AND TRIM(p.thread_id) = :circleId
         AND TRIM(p.conversation_id) = :conversationId
         AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
       FETCH FIRST 1 ROWS ONLY`,
      { postId, circleId: conversation.circleId, conversationId: conversation.conversationId },
      OUT_FORMAT,
    );
    const postRow = postResult.rows?.[0] ?? null;
    if (!postRow) throw new Error("post_not_found");
    const mediaId = getCell(postRow, "MEDIA_ID");
    const fileId = getCell(postRow, "FILE_ID");
    if (!mediaId || !fileId || normalizeLower(getCell(postRow, "MEDIA_KIND")) !== "image") {
      throw new Error("image_post_required");
    }

    const savedPeople: ConversationTaggedPerson[] = [];
    if (requestedPersonIds.length) {
      const peopleBinds: Record<string, unknown> = {};
      const peopleInList = bindList("person", requestedPersonIds, peopleBinds);
      const peopleResult = await connection.execute(
        `SELECT
           person_id,
           COALESCE(NULLIF(TRIM(display_name), ''), TRIM(COALESCE(first_name, '') || ' ' || COALESCE(last_name, '')), person_id) AS display_name
         FROM people
         WHERE TRIM(person_id) IN (${peopleInList})
         ORDER BY display_name, person_id`,
        peopleBinds,
        OUT_FORMAT,
      );
      for (const row of peopleResult.rows ?? []) {
        savedPeople.push({
          personId: getCell(row, "PERSON_ID"),
          displayName: getCell(row, "DISPLAY_NAME") || getCell(row, "PERSON_ID"),
        });
      }
      const validPersonIds = new Set(savedPeople.map((person) => person.personId));
      const missingPersonIds = requestedPersonIds.filter((personId) => !validPersonIds.has(personId));
      if (missingPersonIds.length) throw new Error("tagged_person_not_found");
    }

    const createdAt = nowIso();
    await connection.execute(
      `UPDATE media_assets
       SET label = :label,
           description = :description,
           photo_date = :photoDate
       WHERE TRIM(file_id) = :fileId`,
      {
        label: label || null,
        description: description || null,
        photoDate: photoDate || null,
        fileId,
      },
    );

    await connection.execute(
      `DELETE FROM media_links
       WHERE LOWER(TRIM(family_group_key)) = :familyGroupKey
         AND TRIM(media_id) = :mediaId
         AND LOWER(TRIM(entity_type)) = 'person'
         AND LOWER(TRIM(NVL(usage_type, 'media'))) = 'media'
         AND EXISTS (
           SELECT 1
           FROM media_assets a
           WHERE TRIM(a.media_id) = TRIM(media_links.media_id)
             AND TRIM(a.file_id) = :fileId
         )`,
      { familyGroupKey: FAMAILINK_SHARE_KEY, mediaId, fileId },
    );

    for (const person of savedPeople) {
      await connection.execute(
        `MERGE INTO media_links target
         USING (
           SELECT
             :familyGroupKey AS family_group_key,
             :linkId AS link_id,
             :mediaId AS media_id,
             'person' AS entity_type,
             :personId AS entity_id,
             'media' AS usage_type,
             'false' AS is_primary,
             0 AS sort_order,
             :createdAt AS created_at
           FROM dual
         ) source
         ON (TRIM(target.link_id) = TRIM(source.link_id))
         WHEN MATCHED THEN UPDATE SET
           target.family_group_key = source.family_group_key,
           target.media_id = source.media_id,
           target.entity_type = source.entity_type,
           target.entity_id = source.entity_id,
           target.usage_type = source.usage_type,
           target.is_primary = source.is_primary,
           target.sort_order = source.sort_order,
           target.created_at = source.created_at
         WHEN NOT MATCHED THEN INSERT (
           family_group_key,
           link_id,
           media_id,
           entity_type,
           entity_id,
           usage_type,
           is_primary,
           sort_order,
           created_at
         ) VALUES (
           source.family_group_key,
           source.link_id,
           source.media_id,
           source.entity_type,
           source.entity_id,
           source.usage_type,
           source.is_primary,
           source.sort_order,
           source.created_at
         )`,
        {
          familyGroupKey: FAMAILINK_SHARE_KEY,
          linkId: buildMediaLinkId(FAMAILINK_SHARE_KEY, "person", person.personId, fileId, "media"),
          mediaId,
          personId: person.personId,
          createdAt,
        },
      );
    }

    await connection.commit();
    return {
      taggedPeople: savedPeople,
      media: {
        label,
        description,
        photoDate,
      },
    };
  });
}

export async function findConversationUploadPost(input: { fileId: string; circleId: string; conversationId: string; personId: string }) {
  const postId = await withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    return findUploadPostId(connection, input, OUT_FORMAT);
  });
  if (!postId) return null;
  const posts = await listConversationPosts(input);
  const post = posts.find((item) => item.postId === postId);
  if (!post) throw new Error("conversation_not_found_or_not_member");
  return post;
}

export async function createConversationPost(input: {
  actor: SessionActor;
  circleId: string;
  conversationId: string;
  caption?: string;
  fileId?: string;
  deduplicateFile?: boolean;
}): Promise<ConversationPost & { replayed?: boolean; albumContinuation?: boolean }> {
  const caption = normalize(input.caption);
  const fileId = normalize(input.fileId);
  if (!caption && !fileId) throw new Error("post_text_or_media_required");
  const published = await withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const conversation = await getConversationForPerson(connection, {
      circleId: input.circleId,
      conversationId: input.conversationId,
      personId: input.actor.personId,
    });
    if (!conversation) throw new Error("conversation_not_found_or_not_member");
    const createdAt = nowIso();
    let postId = "";
    let replayed = false;
    try {
      if (input.deduplicateFile && fileId) {
        postId = await lockUploadPublication(connection, { fileId, circleId: input.circleId, conversationId: input.conversationId, personId: input.actor.personId }, OUT_FORMAT);
        if (!await getConversationForPerson(connection, { circleId: input.circleId, conversationId: input.conversationId, personId: input.actor.personId })) {
          throw new Error("conversation_not_found_or_not_member");
        }
        replayed = Boolean(postId);
      }
      if (!replayed) {
        postId = await insertPost(connection, {
          circleId: conversation.circleId,
          conversationId: conversation.conversationId,
          familyGroupKey: conversation.familyGroupKey || FAMAILINK_SHARE_KEY,
          actor: input.actor,
          caption,
          fileId,
          createdAt,
        });
        await connection.execute(
          `UPDATE share_conversations
           SET updated_at = :updatedAt,
               last_activity_at = :lastActivityAt
           WHERE TRIM(conversation_id) = :conversationId`,
          { updatedAt: createdAt, lastActivityAt: createdAt, conversationId: conversation.conversationId },
          { autoCommit: false },
        );
        await connection.execute(
          `UPDATE share_threads
           SET updated_at = :updatedAt,
               last_post_at = :lastPostAt
           WHERE TRIM(thread_id) = :circleId`,
          { updatedAt: createdAt, lastPostAt: createdAt, circleId: conversation.circleId },
          { autoCommit: false },
        );
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }
    return { postId, replayed };
  });
  const posts = await listConversationPosts({ circleId: input.circleId, conversationId: input.conversationId, personId: input.actor.personId });
  const created = posts.find((post) => post.postId === published.postId);
  if (!created) throw new Error("created_post_not_found");
  if (published.replayed) return { ...created, replayed: true };
  const album = albumOf(created);
  // The authorized list is in publication order, even if an earlier selection was retried later.
  if (album && posts.find((post) => albumOf(post)?.key === album.key)?.postId !== created.postId) {
    return { ...created, albumContinuation: true };
  }
  return created;
}

export async function deleteConversationPost(input: {
  actor: SessionActor;
  circleId: string;
  conversationId: string;
  postId: string;
}) {
  const actorPersonId = normalize(input.actor.personId);
  const postId = normalize(input.postId);
  if (!actorPersonId || !postId) throw new Error("post_not_found");

  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const conversation = await getConversationForPerson(connection, {
      circleId: input.circleId,
      conversationId: input.conversationId,
      personId: actorPersonId,
    });
    if (!conversation) throw new Error("conversation_not_found_or_not_member");

    const check = await connection.execute(
      `SELECT post_id, author_person_id
       FROM share_posts
       WHERE TRIM(post_id) = :postId
         AND TRIM(thread_id) = :circleId
         AND TRIM(conversation_id) = :conversationId
         AND LOWER(TRIM(NVL(post_status, 'active'))) <> 'deleted'
       FETCH FIRST 1 ROWS ONLY`,
      { postId, circleId: conversation.circleId, conversationId: conversation.conversationId },
      OUT_FORMAT,
    );
    const row = check.rows?.[0] ?? null;
    if (!row) throw new Error("post_not_found");
    if (normalize(getCell(row, "AUTHOR_PERSON_ID")) !== actorPersonId) {
      throw new Error("post_delete_requires_author");
    }

    const deletedAt = nowIso();
    await connection.execute(
      `UPDATE share_posts
       SET post_status = 'deleted',
           updated_at = :updatedAt
       WHERE TRIM(post_id) = :postId
         AND TRIM(thread_id) = :circleId
         AND TRIM(conversation_id) = :conversationId`,
      { updatedAt: deletedAt, postId, circleId: conversation.circleId, conversationId: conversation.conversationId },
      { autoCommit: true },
    );
    return true;
  });
}

export async function createConversationComment(input: {
  actor: SessionActor;
  circleId: string;
  conversationId: string;
  postId: string;
  commentText: string;
}): Promise<ConversationComment> {
  const commentText = normalize(input.commentText);
  if (!commentText) throw new Error("comment_text_required");
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const conversation = await getConversationForPerson(connection, {
      circleId: input.circleId,
      conversationId: input.conversationId,
      personId: input.actor.personId,
    });
    if (!conversation) throw new Error("conversation_not_found_or_not_member");
    const postCheck = await connection.execute(
      `SELECT post_id
       FROM share_posts
       WHERE TRIM(post_id) = :postId
         AND TRIM(thread_id) = :circleId
         AND TRIM(conversation_id) = :conversationId
         AND LOWER(TRIM(NVL(post_status, 'active'))) <> 'deleted'
       FETCH FIRST 1 ROWS ONLY`,
      { postId: normalize(input.postId), circleId: conversation.circleId, conversationId: conversation.conversationId },
      OUT_FORMAT,
    );
    if (!postCheck.rows?.[0]) throw new Error("post_not_found");

    const createdAt = nowIso();
    const commentId = newId("comment");
    try {
      await connection.execute(
        `INSERT INTO share_post_comments (
           comment_id,
           post_id,
           thread_id,
           family_group_key,
           parent_comment_id,
           author_person_id,
           author_display_name,
           author_email,
           comment_text,
           comment_status,
           created_at,
           updated_at,
           deleted_at
         ) VALUES (
           :commentId,
           :postId,
           :circleId,
           :familyGroupKey,
           :parentCommentId,
           :authorPersonId,
           :authorDisplayName,
           :authorEmail,
           :commentText,
           :commentStatus,
           :createdAt,
           :updatedAt,
           :deletedAt
         )`,
        {
          commentId,
          postId: normalize(input.postId),
          circleId: conversation.circleId,
          familyGroupKey: conversation.familyGroupKey || FAMAILINK_SHARE_KEY,
          parentCommentId: "",
          authorPersonId: input.actor.personId,
          authorDisplayName: input.actor.username,
          authorEmail: normalizeLower(input.actor.userEmail),
          commentText,
          commentStatus: "active",
          createdAt,
          updatedAt: createdAt,
          deletedAt: "",
        },
        { autoCommit: false },
      );
      await connection.execute(
        `UPDATE share_conversations
         SET updated_at = :updatedAt,
             last_activity_at = :lastActivityAt
         WHERE TRIM(conversation_id) = :conversationId`,
        { updatedAt: createdAt, lastActivityAt: createdAt, conversationId: conversation.conversationId },
        { autoCommit: false },
      );
      await connection.execute(
        `UPDATE share_threads
         SET updated_at = :updatedAt,
             last_post_at = :lastPostAt
         WHERE TRIM(thread_id) = :circleId`,
        { updatedAt: createdAt, lastPostAt: createdAt, circleId: conversation.circleId },
        { autoCommit: false },
      );
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }
    const posts = await listConversationPosts({
      circleId: conversation.circleId,
      conversationId: conversation.conversationId,
      personId: input.actor.personId,
      onlyPost: normalize(input.postId),
    });
    const created = posts.flatMap((post) => post.comments).find((comment) => comment.commentId === commentId);
    if (!created) throw new Error("created_comment_not_found");
    return created;
  });
}

export async function deleteConversationComment(input: {
  actor: SessionActor;
  circleId: string;
  conversationId: string;
  postId: string;
  commentId: string;
}) {
  const actorPersonId = normalize(input.actor.personId);
  const postId = normalize(input.postId);
  const commentId = normalize(input.commentId);
  if (!actorPersonId || !postId || !commentId) throw new Error("comment_not_found");

  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const conversation = await getConversationForPerson(connection, {
      circleId: input.circleId,
      conversationId: input.conversationId,
      personId: actorPersonId,
    });
    if (!conversation) throw new Error("conversation_not_found_or_not_member");

    const check = await connection.execute(
      `SELECT comment_id, author_person_id
       FROM share_post_comments
       WHERE TRIM(comment_id) = :commentId
         AND TRIM(post_id) = :postId
         AND TRIM(thread_id) = :circleId
         AND LOWER(TRIM(NVL(comment_status, 'active'))) <> 'deleted'
       FETCH FIRST 1 ROWS ONLY`,
      { commentId, postId, circleId: conversation.circleId },
      OUT_FORMAT,
    );
    const row = check.rows?.[0] ?? null;
    if (!row) throw new Error("comment_not_found");
    if (normalize(getCell(row, "AUTHOR_PERSON_ID")) !== actorPersonId) {
      throw new Error("comment_delete_requires_author");
    }

    const deletedAt = nowIso();
    await connection.execute(
      `UPDATE share_post_comments
       SET comment_status = 'deleted',
           updated_at = :updatedAt,
           deleted_at = :deletedAt
       WHERE TRIM(comment_id) = :commentId
         AND TRIM(post_id) = :postId
         AND TRIM(thread_id) = :circleId`,
      { updatedAt: deletedAt, deletedAt, commentId, postId, circleId: conversation.circleId },
      { autoCommit: true },
    );
    return true;
  });
}

export async function markConversationRead(input: {
  circleId: string;
  conversationId: string;
  personId: string;
}) {
  const viewerPersonId = normalize(input.personId);
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const conversation = await getConversationForPerson(connection, {
      circleId: input.circleId,
      conversationId: input.conversationId,
      personId: viewerPersonId,
    });
    if (!conversation) return false;
    const readAt = nowIso();
    const result = await connection.execute(
      `UPDATE share_conversation_members
       SET last_read_at = :readAt
       WHERE TRIM(conversation_id) = :conversationId
         AND TRIM(person_id) = :personId`,
      { readAt, conversationId: conversation.conversationId, personId: viewerPersonId },
      { autoCommit: true },
    );
    return Boolean(result.rowsAffected);
  });
}

export async function listPersonConversationSummaries(input: {
  viewerPersonId: string;
  targetPersonIds: string[];
}): Promise<Record<string, PersonConversationSummary[]>> {
  const viewerPersonId = normalize(input.viewerPersonId);
  const targetIds = uniquePersonIds(input.targetPersonIds);
  if (!viewerPersonId || !targetIds.length) return {};
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureShareTables(connection);
    const binds: Record<string, unknown> = { viewerPersonId, familyGroupKey: FAMAILINK_SHARE_KEY };
    const targetList = bindList("target", targetIds, binds);
    const result = await connection.execute(
      `SELECT *
       FROM (
         SELECT
           target_cm.person_id AS target_person_id,
           c.conversation_id,
           c.thread_id,
           c.title,
           c.last_activity_at,
           t.audience_label AS circle_title,
           (
             SELECT COUNT(*)
             FROM share_posts p
             WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
               AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
               AND (
                 NULLIF(TRIM(viewer_cm.last_read_at), '') IS NULL
                 OR TRIM(p.created_at) > TRIM(viewer_cm.last_read_at)
               )
           ) +
           (
             SELECT COUNT(*)
             FROM share_post_comments sc
             INNER JOIN share_posts p
               ON TRIM(p.post_id) = TRIM(sc.post_id)
             WHERE TRIM(p.conversation_id) = TRIM(c.conversation_id)
               AND LOWER(TRIM(NVL(sc.comment_status, 'active'))) <> 'deleted'
               AND (
                 NULLIF(TRIM(viewer_cm.last_read_at), '') IS NULL
                 OR TRIM(sc.created_at) > TRIM(viewer_cm.last_read_at)
               )
           ) AS unread_count,
           ROW_NUMBER() OVER (
             PARTITION BY target_cm.person_id, c.conversation_id
             ORDER BY COALESCE(NULLIF(TRIM(c.last_activity_at), ''), NULLIF(TRIM(c.updated_at), ''), c.created_at) DESC
           ) AS rn
         FROM share_conversation_members target_cm
         INNER JOIN share_conversation_members viewer_cm
           ON TRIM(viewer_cm.conversation_id) = TRIM(target_cm.conversation_id)
          AND TRIM(viewer_cm.person_id) = :viewerPersonId
          AND LOWER(TRIM(NVL(viewer_cm.is_active, 'TRUE'))) <> 'false'
         INNER JOIN share_conversations c
           ON TRIM(c.conversation_id) = TRIM(target_cm.conversation_id)
         INNER JOIN share_threads t
           ON TRIM(t.thread_id) = TRIM(c.thread_id)
         WHERE TRIM(target_cm.person_id) IN (${targetList})
           AND EXISTS (SELECT 1 FROM share_thread_members tm
             WHERE TRIM(tm.thread_id) = TRIM(c.thread_id)
               AND TRIM(tm.person_id) = :viewerPersonId
               AND LOWER(TRIM(NVL(tm.is_active, 'TRUE'))) <> 'false')
           AND EXISTS (SELECT 1 FROM share_thread_members tm
             WHERE TRIM(tm.thread_id) = TRIM(c.thread_id)
               AND TRIM(tm.person_id) = TRIM(target_cm.person_id)
               AND LOWER(TRIM(NVL(tm.is_active, 'TRUE'))) <> 'false')
           AND LOWER(TRIM(NVL(target_cm.is_active, 'TRUE'))) <> 'false'
           AND LOWER(TRIM(NVL(c.conversation_status, 'active'))) <> 'archived'
           AND LOWER(TRIM(NVL(t.thread_status, 'active'))) <> 'archived'
           AND TRIM(t.family_group_key) = :familyGroupKey
           AND LOWER(TRIM(NVL(t.audience_type, 'person_group'))) IN ('person_group', 'person_circle')
       )
       WHERE rn = 1
       ORDER BY target_person_id, last_activity_at DESC, title`,
      binds,
      OUT_FORMAT,
    );
    const out: Record<string, PersonConversationSummary[]> = {};
    for (const row of result.rows ?? []) {
      const targetPersonId = getCell(row, "TARGET_PERSON_ID");
      const current = out[targetPersonId] ?? [];
      current.push({
        targetPersonId,
        conversationId: getCell(row, "CONVERSATION_ID"),
        circleId: getCell(row, "THREAD_ID"),
        circleTitle: getCell(row, "CIRCLE_TITLE") || "Family Group",
        title: getCell(row, "TITLE") || "Conversation",
        lastActivityAt: getCell(row, "LAST_ACTIVITY_AT"),
        unreadCount: getNumber(row, "UNREAD_COUNT"),
      });
      out[targetPersonId] = current.slice(0, 12);
    }
    return out;
  });
}
