import {faceKey,topicLibrary} from "@/lib/media/private-face-library.server";
import { findUploadPostId, lockUploadPublication } from "@/lib/conversations/upload-publication";
import type { Review } from "@/lib/media/memories";
import { photoDateLabel } from "@/lib/media/memories";
import { photoPeople } from "@/lib/media/memories.server";
import { albumOf } from "@/lib/media/album";
import { PILOT_ID } from "@/lib/whatsapp/transcript";
import "server-only";

import { listRelatedFamilyPeople } from "@/lib/family/store";
import { createHash, randomUUID } from "node:crypto";
import oracledb from "oracledb";
import { buildMediaLinkId } from "@/lib/media/ids";
import type { SupportedMediaKind } from "@/lib/media/upload";
import { withConnection } from "@/lib/oci/client";
import { nonConversationMediaSql } from "@/lib/media/audience";
import { mediaObjectUrl, getOciDirectObjectUrlFactory } from "@/lib/oci/object-storage";

const OUT_FORMAT = { outFormat: oracledb.OUT_FORMAT_OBJECT };
const FAMAILINK_SHARE_KEY = "famailink-person";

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
  portrait?:string;
  personId: string;
  displayName: string;
  groupDisplayName: string;
  role: string;
};

export type ConversationCircle = {
  directTopic?: string;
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
  readerIds?:string[];
  kind?:string;
  origin?:{parent:string;post:string;comment:string;start:number|null;end:number|null};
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
  previewAuthorId: string;
  previewAuthorName: string;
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
  replyToPostId?: string;
  referenceOnly?:boolean;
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

function mapCircle(row: Record<string, unknown>): ConversationCircle {
  const lastActivityAt = getCell(row, "LAST_POST_AT") || getCell(row, "UPDATED_AT") || getCell(row, "CREATED_AT");
  const viewerRole = normalizeLower(getCell(row, "VIEWER_ROLE")) || "member";
  const ownerPersonId = getCell(row, "OWNER_PERSON_ID");
  const createdByPersonId = getCell(row, "CREATED_BY_PERSON_ID");
  return {
    circleId: getCell(row, "THREAD_ID"),
    directTopic: getCell(row,"DIRECT_TOPIC") || undefined,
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

// Match the intersection used by reviewed sends. Both outer queries already
// verify the signed-in reader's access to this circle and topic.
function audienceSql(alias:"r"|"c"){
  return `(SELECT JSON_ARRAYAGG(reader.person_id RETURNING CLOB)
    FROM share_conversation_members reader JOIN share_thread_members participant
      ON participant.thread_id=reader.thread_id AND participant.person_id=reader.person_id
    WHERE reader.thread_id=${alias}.thread_id AND reader.conversation_id=${alias}.conversation_id
      AND LOWER(TRIM(NVL(reader.is_active,'TRUE')))<>'false'
      AND LOWER(TRIM(NVL(participant.is_active,'TRUE')))<>'false') AS reader_ids`;
}

function readerIds(row:Record<string,unknown>):string[]|undefined {
  const json=getCell(row,"READER_IDS");
  return json ? uniquePersonIds(JSON.parse(json)) : undefined;
}

function mapConversation(row: Record<string, unknown>, directObjectUrlFactory?: DirectObjectUrlFactory | null): CircleConversation {
  const previewThumbnailObjectKey = getCell(row, "PREVIEW_THUMBNAIL_OBJECT_KEY");
  const previewOriginalObjectKey = getCell(row, "PREVIEW_ORIGINAL_OBJECT_KEY");
  return {
    readerIds:readerIds(row),
    kind:getCell(row,"CONVERSATION_KIND"),
    origin:row.PARENT_ID?{parent:getCell(row,"PARENT_ID"),post:getCell(row,"SOURCE_POST_ID"),
      comment:getCell(row,"SOURCE_COMMENT_ID"),start:row.PASSAGE_START==null?null:Number(row.PASSAGE_START),
      end:row.PASSAGE_END==null?null:Number(row.PASSAGE_END)}:undefined,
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
    previewAuthorId: getCell(row, "PREVIEW_AUTHOR_ID"),
    previewAuthorName: getCell(row, "PREVIEW_AUTHOR_NAME"),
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
    photoDate: photoDateLabel(getCell(row, "MEDIA_PHOTO_DATE"),getCell(row,"DATE_PRECISION")),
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
    replyToPostId: getCell(row,"REPLY_TO_POST_ID") || undefined,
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
       (SELECT MAX(COALESCE(TRIM(a.thumbnail_object_key),TRIM(a.original_object_key)))
          FROM media_assets a JOIN media_links l ON l.media_id=a.media_id
         WHERE a.file_id=p.photo_file_id AND l.entity_id=p.person_id
           AND LOWER(TRIM(l.entity_type))='person' AND LOWER(TRIM(NVL(l.usage_type,'media')))<>'share'
           AND LOWER(TRIM(a.media_kind))='image' AND ${nonConversationMediaSql()}) AS portrait_key,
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
    { ...OUT_FORMAT, prefetchRows: 128, fetchArraySize: 128 },
  );
  for (const row of result.rows ?? []) {
    const circleId = getCell(row, "THREAD_ID");
    const members = byCircle.get(circleId) ?? [];
    members.push({
      portrait: getCell(row,"PORTRAIT_KEY") ? mediaObjectUrl(getCell(row,"PORTRAIT_KEY")) : undefined,
      personId: getCell(row, "PERSON_ID"),
      displayName: getCell(row, "DISPLAY_NAME"),
      groupDisplayName: getCell(row, "GROUP_DISPLAY_NAME"),
      role: getCell(row, "MEMBER_ROLE") || "member",
    });
    byCircle.set(circleId, members);
  }
  return byCircle;
}

// The badge and the inbox must use identical membership and read-position rules.
const unreadForCircleSql = `(
  SELECT COUNT(*)
  FROM share_posts p
  INNER JOIN share_conversation_members cm
    ON TRIM(cm.conversation_id) = TRIM(NVL(p.conversation_id, ''))
   AND TRIM(cm.person_id) = :personId
  INNER JOIN share_conversations c ON c.conversation_id=cm.conversation_id AND c.thread_id=p.thread_id
   WHERE TRIM(p.thread_id) = TRIM(t.thread_id)
     AND LOWER(TRIM(NVL(cm.is_active,'TRUE'))) <> 'false'
     AND LOWER(TRIM(NVL(c.conversation_status,'active'))) <> 'archived'
     AND NVL(p.author_person_id,'-') <> :personId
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
  LEFT JOIN share_branch_replies br ON br.comment_id=sc.comment_id
  INNER JOIN share_conversation_members cm
    ON TRIM(cm.conversation_id) = TRIM(NVL(br.conversation_id,p.conversation_id))
   AND TRIM(cm.person_id) = :personId
  INNER JOIN share_conversations c ON c.conversation_id=cm.conversation_id AND c.thread_id=p.thread_id
   WHERE TRIM(sc.thread_id) = TRIM(t.thread_id)
     AND LOWER(TRIM(NVL(cm.is_active,'TRUE'))) <> 'false'
     AND LOWER(TRIM(NVL(c.conversation_status,'active'))) <> 'archived'
     AND NVL(sc.author_person_id,'-') <> :personId
     AND LOWER(TRIM(NVL(p.post_status,'active'))) <> 'deleted'
     AND LOWER(TRIM(NVL(sc.comment_status, 'active'))) <> 'deleted'
    AND (
      NULLIF(TRIM(cm.last_read_at), '') IS NULL
      OR TRIM(sc.created_at) > TRIM(cm.last_read_at)
    )
)`;
const activeViewerCirclesSql = `FROM share_thread_members m
INNER JOIN share_threads t
  ON TRIM(t.thread_id) = TRIM(m.thread_id)
WHERE TRIM(m.person_id) = :personId
  AND TRIM(t.family_group_key) = :familyGroupKey
  AND LOWER(TRIM(NVL(t.audience_type, 'person_group'))) IN ('person_group', 'person_circle')
  AND LOWER(TRIM(NVL(m.is_active, 'TRUE'))) <> 'false'
  AND LOWER(TRIM(NVL(t.thread_status, 'active'))) <> 'archived'`;

export async function countUnreadForPerson(personId: string): Promise<number> {
  const viewerPersonId = normalize(personId);
  if (!viewerPersonId) return 0;
  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT NVL(SUM(q.unread_count), 0) AS unread_count
         FROM (SELECT ${unreadForCircleSql} AS unread_count ${activeViewerCirclesSql}) q`,
      { personId: viewerPersonId, familyGroupKey: FAMAILINK_SHARE_KEY },
      OUT_FORMAT,
    );
    return getNumber(result.rows?.[0] ?? {}, "UNREAD_COUNT");
  });
}

// Only a marked, unbranched chat with exactly the current two people is resumable.
const latestDirectSql = `SELECT d.conversation_id FROM share_conversations d
  WHERE d.thread_id=t.thread_id AND d.conversation_kind='direct' AND d.family_group_key=t.family_group_key
    AND LOWER(TRIM(NVL(d.conversation_status,'active')))<>'archived'
    AND NOT EXISTS (SELECT 1 FROM share_topic_branches b WHERE b.conversation_id=d.conversation_id)
    AND (SELECT COUNT(*) FROM share_thread_members tm WHERE tm.thread_id=d.thread_id
      AND LOWER(TRIM(NVL(tm.is_active,'true')))<>'false')=2
    AND (SELECT COUNT(*) FROM share_conversation_members cm WHERE cm.conversation_id=d.conversation_id
      AND LOWER(TRIM(NVL(cm.is_active,'true')))<>'false')=2
    AND (SELECT COUNT(DISTINCT tm.person_id) FROM share_thread_members tm JOIN share_conversation_members cm
      ON cm.thread_id=tm.thread_id AND cm.person_id=tm.person_id
      WHERE tm.thread_id=d.thread_id AND cm.conversation_id=d.conversation_id
        AND LOWER(TRIM(NVL(tm.is_active,'true')))<>'false' AND LOWER(TRIM(NVL(cm.is_active,'true')))<>'false')=2
  ORDER BY d.last_activity_at DESC NULLS LAST,d.created_at DESC,d.conversation_id DESC FETCH FIRST 1 ROWS ONLY`;

// The list, full-text lookup and unread reader share exactly the same membership scope.
export async function inboxActivity(personId:string,search:string,unread:boolean){
  return withConnection(async raw=>{
    const db=raw as DbConnection;
    const result=await db.execute(`WITH available AS (
      SELECT c.thread_id,c.conversation_id,c.title,cm.last_read_at
      FROM share_conversations c
      JOIN share_conversation_members cm ON cm.conversation_id=c.conversation_id AND cm.thread_id=c.thread_id
      WHERE cm.person_id=:personId AND LOWER(TRIM(NVL(cm.is_active,'true')))<>'false'
        AND c.family_group_key=:familyGroupKey AND LOWER(TRIM(NVL(c.conversation_status,'active')))<>'archived'
        AND c.thread_id IN (SELECT t.thread_id ${activeViewerCirclesSql})
    ), stream AS (
      SELECT a.*,p.post_id AS item_id,p.author_person_id AS sender,p.author_display_name AS author,p.created_at AS stamp,
        DBMS_LOB.SUBSTR(p.caption_text,500,1) AS body,p.file_id AS attachment
      FROM available a JOIN share_posts p ON p.thread_id=a.thread_id AND p.conversation_id=a.conversation_id
      WHERE LOWER(TRIM(NVL(p.post_status,'active')))<>'deleted'
      ${search?"AND (INSTR(LOWER(p.caption_text),LOWER(:term))>0 OR INSTR(LOWER(a.title),LOWER(:term))>0 OR INSTR(LOWER(p.author_display_name),LOWER(:term))>0)":""}
      UNION ALL
      SELECT a.*,sc.comment_id,sc.author_person_id,sc.author_display_name,sc.created_at,
        DBMS_LOB.SUBSTR(sc.comment_text,500,1),NULL
      FROM share_post_comments sc JOIN share_posts p ON p.thread_id=sc.thread_id AND p.post_id=sc.post_id
      LEFT JOIN share_branch_replies br ON br.comment_id=sc.comment_id
      JOIN available a ON a.thread_id=p.thread_id AND a.conversation_id=NVL(br.conversation_id,p.conversation_id)
      WHERE LOWER(TRIM(NVL(p.post_status,'active')))<>'deleted' AND LOWER(TRIM(NVL(sc.comment_status,'active')))<>'deleted'
      ${search?"AND (INSTR(LOWER(sc.comment_text),LOWER(:term))>0 OR INSTR(LOWER(a.title),LOWER(:term))>0 OR INSTR(LOWER(sc.author_display_name),LOWER(:term))>0)":""}
    ), ranked AS (
      SELECT s.*,ROW_NUMBER() OVER(PARTITION BY conversation_id ORDER BY stamp DESC,item_id DESC) AS rn,
        CASE WHEN NVL(sender,'-')<>:personId AND (last_read_at IS NULL OR stamp>last_read_at) THEN 1 ELSE 0 END AS incoming
      FROM stream s
    )
    SELECT r.*,${audienceSql("r")},CASE WHEN sender=:personId AND NOT EXISTS(
      SELECT 1 FROM share_conversation_members peer WHERE peer.conversation_id=r.conversation_id
      AND peer.thread_id=r.thread_id AND peer.person_id<>:personId AND LOWER(TRIM(NVL(peer.is_active,'true')))<>'false'
      AND (peer.last_read_at IS NULL OR peer.last_read_at<r.stamp))
      AND EXISTS(SELECT 1 FROM share_conversation_members peer WHERE peer.conversation_id=r.conversation_id
        AND peer.thread_id=r.thread_id AND peer.person_id<>:personId AND LOWER(TRIM(NVL(peer.is_active,'true')))<>'false')
      THEN 1 ELSE 0 END AS seen
    FROM ranked r WHERE ${unread?"incoming=1":"rn=1"} ORDER BY stamp DESC,item_id DESC`,
      {personId,familyGroupKey:FAMAILINK_SHARE_KEY,...(search?{term:search}:{})},OUT_FORMAT);
    return (result.rows??[]).map(r=>({
      readerIds:readerIds(r),group:getCell(r,"THREAD_ID"),topic:getCell(r,"CONVERSATION_ID"),title:getCell(r,"TITLE"),
      id:getCell(r,"ITEM_ID"),time:getCell(r,"STAMP"),author:getCell(r,"AUTHOR"),mine:getCell(r,"SENDER")===personId,
      text:getCell(r,"BODY"),attachment:!!getCell(r,"ATTACHMENT"),unread:!!getNumber(r,"INCOMING"),seen:!!getNumber(r,"SEEN")
    }));
  });
}

export async function listConversationCirclesForPerson(personId: string): Promise<ConversationCircle[]> {
  const viewerPersonId = normalize(personId);
  if (!viewerPersonId) return [];
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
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
         (${latestDirectSql}) AS direct_topic,
         m.last_read_at AS member_last_read_at,
         ${unreadForCircleSql} AS unread_count
       ${activeViewerCirclesSql}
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
    const directObjectUrlFactory = await getOciDirectObjectUrlFactory().catch(() => null);
    const result = await connection.execute(
      `WITH activity AS (
         SELECT p.conversation_id, p.post_id AS activity_id, p.author_person_id, p.author_display_name,
                p.created_at, p.file_id, DBMS_LOB.SUBSTR(p.caption_text,220,1) AS preview_text
         FROM share_posts p
         WHERE p.thread_id=:circleId AND LOWER(TRIM(NVL(p.post_status,'active'))) <> 'deleted'
         UNION ALL
         SELECT NVL(br.conversation_id,p.conversation_id), sc.comment_id, sc.author_person_id, sc.author_display_name,
                sc.created_at, NULL, DBMS_LOB.SUBSTR(sc.comment_text,220,1)
         FROM share_post_comments sc JOIN share_posts p ON p.post_id=sc.post_id AND p.thread_id=sc.thread_id
         LEFT JOIN share_branch_replies br ON br.comment_id=sc.comment_id
         WHERE p.thread_id=:circleId AND LOWER(TRIM(NVL(p.post_status,'active'))) <> 'deleted'
           AND LOWER(TRIM(NVL(sc.comment_status,'active'))) <> 'deleted'
       ), ranked AS (
         SELECT a.*, ROW_NUMBER() OVER (PARTITION BY a.conversation_id ORDER BY a.created_at DESC,a.activity_id DESC) AS rn,
           SUM(CASE WHEN NVL(a.author_person_id,'-')<>:personId AND (m.last_read_at IS NULL OR a.created_at>m.last_read_at)
             THEN 1 ELSE 0 END) OVER (PARTITION BY a.conversation_id) AS unread_count
         FROM activity a JOIN share_conversation_members m ON m.conversation_id=a.conversation_id
         WHERE m.person_id=:personId AND m.thread_id=:circleId AND LOWER(TRIM(NVL(m.is_active,'TRUE'))) <> 'false'
       )
       SELECT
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
         NVL(r.unread_count,0) AS unread_count,
         ${audienceSql("c")},
         c.conversation_kind,b.parent_id,b.source_post_id,b.source_comment_id,b.passage_start,b.passage_end,
         r.preview_text, r.created_at AS preview_created_at,
         r.author_person_id AS preview_author_id, r.author_display_name AS preview_author_name,
         a.media_kind AS preview_media_kind, a.thumbnail_object_key AS preview_thumbnail_object_key,
         a.original_object_key AS preview_original_object_key
       FROM share_conversation_members cm
       INNER JOIN share_conversations c ON c.conversation_id=cm.conversation_id AND c.thread_id=cm.thread_id
       INNER JOIN share_thread_members tm ON tm.thread_id=c.thread_id AND tm.person_id=cm.person_id
         AND LOWER(TRIM(NVL(tm.is_active,'TRUE'))) <> 'false'
       LEFT JOIN ranked r ON r.conversation_id=c.conversation_id AND r.rn=1
       LEFT JOIN share_topic_branches b ON b.conversation_id=c.conversation_id AND EXISTS(
         SELECT 1 FROM share_conversation_members pm JOIN share_conversations pc ON pc.conversation_id=pm.conversation_id
         WHERE pm.person_id=:personId AND pm.thread_id=c.thread_id AND pc.thread_id=c.thread_id AND pm.conversation_id=b.parent_id
           AND LOWER(NVL(pm.is_active,'true'))<>'false' AND LOWER(NVL(pc.conversation_status,'active'))<>'archived')
       LEFT JOIN media_assets a ON a.file_id=r.file_id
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
    requestPostId?:string;
    replyToPostId?:string;
    fileId?: string;
    createdAt: string;
  },
) {
  const postId = input.requestPostId || newId("post");
  await connection.execute(
    `INSERT INTO share_posts (
       reply_to_post_id,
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
       :replyToPostId,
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
      replyToPostId: input.replyToPostId || null,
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
  review?: { requestId:string; recipients:string[]; direct:string };
}): Promise<CircleConversation & {replayed?:boolean; appendedPost?:string}> {
  const actorPersonId = normalize(input.actor.personId);
  const circle = await getConversationCircleForPerson(input.circleId, actorPersonId);
  if (!circle) throw new Error("group_not_found_or_not_member");
  const title = normalize(input.title) || "General";
  const memberIds = circle.members.map((member) => member.personId);
  const createdAt = nowIso();
  const review=input.review;
  const conversationId = review ? "conv_"+createHash("sha256").update(JSON.stringify([actorPersonId,review.requestId])).digest("hex").slice(0,32) : newId("conv");
  const initialMessage = normalize(input.initialMessage);

  const replay = await withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    try {
      if(review){
        // Use the membership writer's lock. Never send to a different set after review.
        const locked=await connection.execute(`SELECT thread_id FROM share_threads WHERE thread_id=:circleId
          AND family_group_key='famailink-person' AND LOWER(TRIM(NVL(thread_status,'active')))<>'archived' FOR UPDATE`,
          {circleId:circle.circleId}, OUT_FORMAT);
        const fresh=(await listMembersForCircles(connection,[circle.circleId])).get(circle.circleId)??[];
        const expected=new Set(review.recipients);
        if(!locked.rows?.length||!expected.has(actorPersonId)||expected.size<2||expected.size!==memberIds.length||
          fresh.length!==expected.size||fresh.some(m=>!expected.has(m.personId))||memberIds.some(id=>!expected.has(id))||
          (review.direct&&(expected.size!==2||review.direct===actorPersonId||!expected.has(review.direct)))){
          throw Error("review_recipients_again");
        }
        const blocked=await connection.execute(`SELECT 1 FROM famailink_person_blocks b JOIN share_thread_members m
          ON m.thread_id=:circleId AND LOWER(TRIM(NVL(m.is_active,'TRUE')))<>'false'
          WHERE (b.blocker_person_id=:viewer AND b.blocked_person_id=m.person_id)
            OR (b.blocked_person_id=:viewer AND b.blocker_person_id=m.person_id) FETCH FIRST 1 ROWS ONLY`,
          {circleId:circle.circleId, viewer:actorPersonId},OUT_FORMAT);
        if(blocked.rows?.length)throw Error("review_recipients_again");
        const prior=await connection.execute(`SELECT c.conversation_id FROM share_conversations c
          JOIN share_posts p ON p.conversation_id=c.conversation_id AND p.thread_id=c.thread_id
          WHERE c.conversation_id=:conversationId AND c.thread_id=:circleId AND c.created_by_person_id=:viewer
            AND p.author_person_id=:viewer AND c.title=:title AND c.conversation_kind=:kind
            AND p.created_at=c.created_at AND LOWER(TRIM(NVL(p.post_status,'active')))<>'deleted'
            AND DBMS_LOB.COMPARE(p.caption_text,TO_CLOB(:message))=0`,
          {conversationId,circleId:circle.circleId,viewer:actorPersonId,title,kind:review.direct?"direct":"topic",message:initialMessage},OUT_FORMAT);
        if(prior.rows?.length){
          const previous=await getConversationForPerson(connection,{conversationId,circleId:circle.circleId,personId:actorPersonId});
          if(!previous)throw Error("conversation_unavailable");
          await connection.rollback();
          return {...previous,replayed:true};
        }
        if(review.direct){
          const postId=reviewedId("post",actorPersonId,circle.circleId,review.requestId);
          const target=await connection.execute(`SELECT (${latestDirectSql}) AS direct_topic,
            (SELECT p.conversation_id FROM share_posts p WHERE p.post_id=:postId AND p.thread_id=t.thread_id
              AND p.author_person_id=:viewer AND LOWER(TRIM(NVL(p.post_status,'active')))<>'deleted'
              AND DBMS_LOB.COMPARE(p.caption_text,TO_CLOB(:message))=0) AS retry_topic
            FROM share_threads t WHERE t.thread_id=:circleId`,
            {postId,viewer:actorPersonId,message:initialMessage,circleId:circle.circleId},OUT_FORMAT);
          const row=target.rows?.[0]??{};
          const id=getCell(row,"DIRECT_TOPIC"), retry=getCell(row,"RETRY_TOPIC");
          if(retry&&id!==retry)throw Error("review_recipients_again");
          if(id){
            const current=await getConversationForPerson(connection,{conversationId:id,circleId:circle.circleId,personId:actorPersonId});
            if(current?.kind!=="direct")throw Error("conversation_unavailable");
            if(retry||!initialMessage){await connection.rollback();return {...current,replayed:true};}
            const stamp=nowIso();
            await insertPost(connection,{requestPostId:postId,circleId:circle.circleId,conversationId:id,
              familyGroupKey:circle.familyGroupKey,actor:input.actor,caption:initialMessage,createdAt:stamp});
            await connection.execute(`UPDATE share_conversations SET updated_at=:stamp,last_activity_at=:stamp WHERE conversation_id=:id`,{stamp,id});
            await connection.execute(`UPDATE share_threads SET updated_at=:stamp,last_post_at=:stamp WHERE thread_id=:id`,{stamp,id:circle.circleId});
            await connection.commit();
            return {...current,updatedAt:stamp,lastActivityAt:stamp,appendedPost:postId};
          }
        }
      }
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
          conversationKind: review?.direct?"direct":"topic",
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

    return null;
  });
  if(replay)return replay;
  // Release the write connection before reading back. The pool is shared with live activity.
  if(review){
    const created=await withConnection(db=>getConversationForPerson(db,{circleId:circle.circleId,conversationId,personId:actorPersonId}));
    if(!created)throw Error("created_conversation_not_found");
    return created;
  }
  const conversations = await listCircleConversations({ circleId: circle.circleId, personId: actorPersonId });
  const created = conversations.find((conversation) => conversation.conversationId === conversationId);
  if (!created) throw new Error("created_conversation_not_found");
  return created;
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
    const conversation = await getConversationForPerson(connection, {
      circleId: input.circleId,
      conversationId: input.conversationId,
      personId: actorPersonId,
    });
    if (!conversation) throw new Error("conversation_not_found_or_not_member");

    const archivedAt = nowIso();
    // A linked topic must be merged explicitly so a normal archive cannot strand replies.
    await connection.execute("SELECT thread_id FROM share_threads WHERE thread_id=:gid FOR UPDATE",{gid:conversation.circleId},OUT_FORMAT);
    const linked=await connection.execute("SELECT parent_id FROM share_topic_branches WHERE parent_id=:id OR conversation_id=:id FETCH FIRST 1 ROWS ONLY",
      {id:conversation.conversationId},OUT_FORMAT);
    if(linked.rows?.length)throw Error("Undo the branch before deleting the conversation.");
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
       c.conversation_kind,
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

export async function getNotificationConversation(input: {circleId:string; conversationId:string; personId:string}) {
  return withConnection(connection=>getConversationForPerson(connection as DbConnection,input));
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
  since?: string;
  albumPath?: string;
  albumAuthor?: string;
}): Promise<ConversationPost[]> {
  const viewerPersonId = normalize(input.personId);
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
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
    } else if (input.albumPath && input.albumAuthor) {
      filter = "AND p.author_person_id=:albumAuthor AND INSTR(a.original_object_key,:albumPath)=1";
      filterBinds.albumPath=input.albumPath;
      filterBinds.albumAuthor=input.albumAuthor;
    } else if (input.since) {
      // Include replies to older messages, including imported messages outside the last history page.
      filter = `AND (p.created_at >= :since OR EXISTS (
        SELECT 1 FROM share_post_comments sc WHERE sc.post_id=p.post_id AND sc.created_at>=:since))`;
      filterBinds.since = input.since;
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
         (SELECT src.post_id FROM share_posts src WHERE src.post_id=p.reply_to_post_id
            AND src.thread_id=p.thread_id AND src.conversation_id=p.conversation_id
            AND LOWER(TRIM(NVL(src.post_status,'active')))<>'deleted') AS reply_to_post_id,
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
         (SELECT v.date_precision FROM famailink_photo_reviews v WHERE v.file_id=a.file_id) AS date_precision,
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
    if (!postIds.length&&!conversation.conversationId.startsWith("branch_")) return posts;
    const binds: Record<string, unknown> = {topic:conversation.conversationId,gid:conversation.circleId,viewer:viewerPersonId};
    const inList = postIds.length?bindList("post", postIds, binds):"NULL";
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
       FROM share_post_comments sc
       WHERE sc.thread_id=:gid AND (
         (TRIM(sc.post_id) IN (${inList}) AND NOT EXISTS(
           SELECT 1 FROM share_branch_replies br WHERE br.comment_id=sc.comment_id))
         OR EXISTS (SELECT 1 FROM share_branch_replies br
           JOIN share_posts source ON source.post_id=sc.post_id AND source.thread_id=sc.thread_id
           JOIN share_conversation_members cm ON cm.conversation_id=source.conversation_id AND cm.thread_id=:gid
           JOIN share_conversations oc ON oc.conversation_id=source.conversation_id AND oc.thread_id=:gid
           WHERE br.comment_id=sc.comment_id AND br.conversation_id=:topic AND cm.person_id=:viewer
             AND LOWER(NVL(cm.is_active,'true'))<>'false' AND LOWER(NVL(oc.conversation_status,'active'))<>'archived'
             AND LOWER(NVL(source.post_status,'active'))<>'deleted'))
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
    // A reply can be displayed apart from its original photo. Never copy the source body.
    const present=new Set(postIds);
    if(!input.onlyPost&&!input.albumPath)for(const id of commentsByPost.keys()){
      if(!present.has(id))posts.push({...mapPost({POST_ID:id,THREAD_ID:input.circleId,
        CONVERSATION_ID:input.conversationId},directObjectUrlFactory),referenceOnly:true});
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
  review?: Review;
}): Promise<ConversationPostTagUpdate> {
  const actorPersonId = normalize(input.actor.personId);
  const postId = normalize(input.postId);
  const requestedPersonIds = uniquePersonIds(input.personIds);
  const label = normalize(input.label);
  const description = normalize(input.description);
  const photoDate = normalize(input.photoDate);
  if (!actorPersonId || !postId) throw new Error("post_not_found");
  const allowed=new Set((await photoPeople(actorPersonId,input.circleId)).map(person=>person.personId));

  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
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

    // Serialize reviews with the original asset. Never let an older whole-form
    // replacement silently discard another family member's face placements.
    await connection.execute("SELECT media_id FROM media_assets WHERE media_id=:mediaId FOR UPDATE",{mediaId});
    const current=await connection.execute("SELECT revision FROM famailink_photo_reviews WHERE file_id=:fileId",{fileId},OUT_FORMAT);
    const revision=Number(current.rows?.[0]?.REVISION??0);
    if(revision!==(input.review?.revision??0))throw new Error("stale_photo");
    const existing=await listTaggedPeopleByFileId(connection,[fileId]);
    const retained=new Set((existing.get(fileId)??[]).map(p=>p.personId));
    if(requestedPersonIds.some(id=>!allowed.has(id)&&!retained.has(id))||
       input.review?.faces.some(f=>!allowed.has(f.personId)&&!retained.has(f.personId)))throw new Error("tagged_person_not_found");
    if(input.review){
      const {precision,source,faces}=input.review;
      const fields={fileId,precisionValue:precision,dateSource:source};
      if(revision)await connection.execute(`UPDATE famailink_photo_reviews SET date_precision=:precisionValue,
        date_source=:dateSource,revision=revision+1 WHERE file_id=:fileId`,fields);
      else await connection.execute(`INSERT INTO famailink_photo_reviews(file_id,date_precision,date_source)
        VALUES (:fileId,:precisionValue,:dateSource)`,fields);
      // Older clients can update other fields without erasing reviewed place details.
      if(input.review.details!==undefined)await connection.execute(
        "UPDATE famailink_photo_reviews SET details_json=:details WHERE file_id=:fileId",
        {fileId,details:JSON.stringify(input.review.details)});
      const key=faceKey();
      const lib=key&&topicLibrary(key,conversation.circleId,conversation.conversationId,fileId,revision);
      const old=revision&&faces.length?(await connection.execute(
        "SELECT person_id,center_x,center_y,face_width,face_height,face_record FROM famailink_photo_faces WHERE file_id=:fileId AND face_record IS NOT NULL",
        {fileId},OUT_FORMAT)).rows??[]:[];
      await connection.execute("DELETE FROM famailink_photo_faces WHERE file_id=:fileId",{fileId});
      for(const f of faces)await connection.execute(`INSERT INTO famailink_photo_faces
        (file_id,person_id,center_x,center_y,face_width,face_height) VALUES (:fileId,:personId,:x,:y,:w,:h)`,
        {fileId,personId:f.personId,x:f.x,y:f.y,w:f.width,h:f.height});
      for(const f of faces){
        let record=old.find(r=>r.PERSON_ID===f.personId&&Number(r.CENTER_X)===f.x&&Number(r.CENTER_Y)===f.y&&
          Number(r.FACE_WIDTH)===f.width&&Number(r.FACE_HEIGHT)===f.height)?.FACE_RECORD;
        if(f.receipt){
          const saved=lib?.confirm(f,f.receipt);
          if(!saved)throw Error("stale_photo");
          record=JSON.stringify({checked:saved.checked,measurement:saved.measurement});
        }
        if(record)await connection.execute("UPDATE famailink_photo_faces SET face_record=:record WHERE file_id=:fileId AND person_id=:personId",
          {record,fileId,personId:f.personId});
      }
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

    await connection.execute("UPDATE share_conversations SET updated_at=:stamp WHERE conversation_id=:id AND thread_id=:groupId",
      {stamp:nowIso(),id:input.conversationId,groupId:input.circleId});
    await connection.commit();
    return {
      taggedPeople: savedPeople,
      media: {
        label,
        description,
        photoDate:photoDateLabel(photoDate,input.review?.precision),
      },
    };
  });
}

export async function findConversationUploadPost(input: { fileId: string; circleId: string; conversationId: string; personId: string }) {
  const postId = await withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    return findUploadPostId(connection, input, OUT_FORMAT);
  });
  if (!postId) return null;
  const posts = await listConversationPosts({...input, onlyPost:postId});
  const post = posts.find((item) => item.postId === postId);
  if (!post) throw new Error("conversation_not_found_or_not_member");
  return post;
}

type ReviewedSend={requestId:string;recipients:string[]};
async function verifySend(db:DbConnection,scope:{actor:SessionActor;circleId:string;conversationId:string;review?:ReviewedSend;audience?:string}){
  const lock=await db.execute(`SELECT thread_id FROM share_threads WHERE thread_id=:circleId
    AND family_group_key='famailink-person' AND LOWER(TRIM(NVL(thread_status,'active')))<>'archived' FOR UPDATE`,
    {circleId:scope.circleId},OUT_FORMAT);
  if(!scope.review&&!scope.audience)return;
  const rows=await db.execute(`SELECT tm.person_id,CASE WHEN EXISTS(SELECT 1 FROM famailink_person_blocks b
      WHERE (b.blocker_person_id=:viewer AND b.blocked_person_id=tm.person_id)
        OR (b.blocked_person_id=:viewer AND b.blocker_person_id=tm.person_id)) THEN 1 ELSE 0 END AS blocked
    FROM share_thread_members tm JOIN share_conversation_members cm ON cm.thread_id=tm.thread_id AND cm.person_id=tm.person_id
    WHERE tm.thread_id=:circleId AND cm.conversation_id=:conversationId
      AND LOWER(TRIM(NVL(tm.is_active,'TRUE')))<>'false' AND LOWER(TRIM(NVL(cm.is_active,'TRUE')))<>'false'`,
    {circleId:scope.circleId,conversationId:scope.conversationId,viewer:scope.actor.personId},OUT_FORMAT);
  if(scope.audience){
    const ids=(rows.rows??[]).map(row=>getCell(row,"PERSON_ID")).sort();
    if(!lock.rows?.length||!ids.includes(scope.actor.personId)||rows.rows?.some(r=>Number(r.BLOCKED))||
      createHash("sha256").update(JSON.stringify(ids)).digest("hex")!==scope.audience)throw Error("audience_changed");
    return;
  }
  const expected=new Set(scope.review!.recipients);
  if(!lock.rows?.length||!expected.has(scope.actor.personId)||!rows.rows?.length||rows.rows.length!==expected.size||
    rows.rows.some(r=>Number(r.BLOCKED)||!expected.has(getCell(r,"PERSON_ID"))))throw Error("refresh_recipients");
}
function reviewedId(kind:string,person:string,topic:string,token:string){
  return kind+"_"+createHash("sha256").update(JSON.stringify([person,topic,token])).digest("hex").slice(0,32);
}

export async function createConversationPost(input: {
  audience?:string;
  review?:ReviewedSend;
  actor: SessionActor;
  circleId: string;
  conversationId: string;
  caption?: string;
  fileId?: string;
  deduplicateFile?: boolean;
  replyToPostId?: string;
}): Promise<ConversationPost & { replayed?: boolean; albumContinuation?: boolean }> {
  const caption = normalize(input.caption);
  const fileId = normalize(input.fileId);
  if (!caption && !fileId) throw new Error("post_text_or_media_required");
  const published = await withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await verifySend(connection,input);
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
      if(input.review){
        postId=reviewedId("post",input.actor.personId,input.conversationId,input.review.requestId);
        const prior=await connection.execute(`SELECT caption_text FROM share_posts WHERE post_id=:postId
          AND author_person_id=:viewer AND conversation_id=:topic AND thread_id=:circleId
          AND LOWER(TRIM(NVL(post_status,'active')))<>'deleted'`,
          {postId,viewer:input.actor.personId,topic:input.conversationId,circleId:input.circleId},OUT_FORMAT);
        if(prior.rows?.length){
          if(prior.rows[0].CAPTION_TEXT!==caption)throw Error("send_conflict");
          replayed=true;
        }
      }
      if (input.deduplicateFile && fileId) {
        postId = await lockUploadPublication(connection, { fileId, circleId: input.circleId, conversationId: input.conversationId, personId: input.actor.personId }, OUT_FORMAT);
        if (!await getConversationForPerson(connection, { circleId: input.circleId, conversationId: input.conversationId, personId: input.actor.personId })) {
          throw new Error("conversation_not_found_or_not_member");
        }
        replayed = Boolean(postId);
      }
      if (!replayed) {
        if(input.replyToPostId){
          const source=await connection.execute(`SELECT post_id FROM share_posts
            WHERE post_id=:source AND conversation_id=:topic AND thread_id=:circleId
              AND family_group_key='famailink-person' AND LOWER(TRIM(NVL(post_status,'active')))<>'deleted'
            FOR UPDATE`,{source:input.replyToPostId,topic:input.conversationId,circleId:input.circleId},OUT_FORMAT);
          if(!source.rows?.length||!fileId)throw Error("reply_unavailable");
        }
        postId = await insertPost(connection, {
          requestPostId:postId,
          replyToPostId:input.replyToPostId,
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
  const scope = {circleId:input.circleId, conversationId:input.conversationId, personId:input.actor.personId};
  const [created] = await listConversationPosts({...scope, onlyPost:published.postId});
  if (!created) throw new Error("created_post_not_found");
  if (published.replayed) return { ...created, replayed: true };
  const album = albumOf(created);
  if (album) {
    // Compare only this album's publication order. A retry can have a lower selection index.
    const items=await listConversationPosts({...scope,albumPath:created.media!.originalObjectKey.split("/").slice(0,-3).join("/")+"/",
      albumAuthor:input.actor.personId});
    if (items.find(post=>albumOf(post)?.key===album.key)?.postId!==created.postId) {
      return { ...created, albumContinuation: true };
    }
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
      { autoCommit: false },
    );
    await connection.execute("UPDATE share_conversations SET updated_at=:stamp WHERE conversation_id=:id AND thread_id=:groupId",
      {stamp:deletedAt,id:conversation.conversationId,groupId:conversation.circleId},{autoCommit:true});
    return true;
  });
}

export async function createConversationComment(input: {
  review?:ReviewedSend;
  actor: SessionActor;
  circleId: string;
  conversationId: string;
  postId: string;
  commentText: string;
}): Promise<ConversationComment & {replayed?:boolean}> {
  const commentText = normalize(input.commentText);
  if (!commentText) throw new Error("comment_text_required");
  const {commentId,replayed}=await withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await verifySend(connection,input);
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
    const commentId = input.review?reviewedId("comment",input.actor.personId,input.conversationId,input.review.requestId):newId("comment");
    let replayed=false;
    if(input.review){
      const prior=await connection.execute(`SELECT comment_text FROM share_post_comments WHERE comment_id=:commentId
        AND post_id=:postId AND thread_id=:circleId AND author_person_id=:viewer
        AND LOWER(TRIM(NVL(comment_status,'active')))<>'deleted'`,
        {commentId,postId:input.postId,circleId:input.circleId,viewer:input.actor.personId},OUT_FORMAT);
      if(prior.rows?.length){
        if(prior.rows[0].COMMENT_TEXT!==commentText)throw Error("send_conflict");
        replayed=true;
      }
    }
    try {
      if(!replayed){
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
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }
    return {commentId,replayed};
  });
  const posts = await listConversationPosts({
    circleId:input.circleId,conversationId:input.conversationId,personId:input.actor.personId,onlyPost:normalize(input.postId)
  });
  const created = posts.flatMap((post) => post.comments).find((comment) => comment.commentId === commentId);
  if (!created) throw new Error("created_comment_not_found");
  return replayed?{...created,replayed:true}:created;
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
      { autoCommit: false },
    );
    await connection.execute("UPDATE share_conversations SET updated_at=:stamp WHERE conversation_id=:id AND thread_id=:groupId",
      {stamp:deletedAt,id:conversation.conversationId,groupId:conversation.circleId},{autoCommit:true});
    return true;
  });
}

export async function markConversationRead(input: {
  circleId: string;
  conversationId: string;
  personId: string;
  through?: string;
}) {
  const viewerPersonId = normalize(input.personId);
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    const conversation = await getConversationForPerson(connection, {
      circleId: input.circleId,
      conversationId: input.conversationId,
      personId: viewerPersonId,
    });
    if (!conversation) return false;
    const now = nowIso();
    const readAt = input.through && input.through < now ? input.through : now;
    const result = await connection.execute(
      `UPDATE share_conversation_members
       SET last_read_at = CASE WHEN last_read_at IS NULL OR last_read_at < :readAt THEN :readAt ELSE last_read_at END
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
             LEFT JOIN share_branch_replies br ON br.comment_id=sc.comment_id
             WHERE TRIM(NVL(br.conversation_id,p.conversation_id)) = TRIM(c.conversation_id)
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
