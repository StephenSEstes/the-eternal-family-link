import "server-only";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";
import type { HomeInbox } from "./calendar";

// Reuse the same membership projection for the first render and live badge refresh.
// Limit activity to posts and replies after each topic's own read position.
export const memberGroups = `member_groups AS (
  SELECT t.thread_id, COALESCE(TRIM(m.group_display_name), TRIM(t.audience_label), 'Family group') AS group_name,
    m.muted_until, (SELECT COUNT(*) FROM share_thread_members g WHERE g.thread_id=t.thread_id
      AND LOWER(TRIM(NVL(g.is_active,'TRUE'))) <> 'false') AS member_count
  FROM share_threads t JOIN share_thread_members m ON m.thread_id=t.thread_id
  WHERE m.person_id=:viewer AND t.family_group_key='famailink-person'
    AND LOWER(TRIM(NVL(t.audience_type,'person_group'))) IN ('person_group','person_circle')
    AND LOWER(TRIM(NVL(t.thread_status,'active'))) <> 'archived'
    AND LOWER(TRIM(NVL(m.is_active,'TRUE'))) <> 'false'
)`;

export const inboxSql = `topics AS (
  SELECT g.thread_id, c.conversation_id, c.title, c.conversation_kind, cm.last_read_at
  FROM member_groups g JOIN share_conversations c ON c.thread_id=g.thread_id
  JOIN share_conversation_members cm ON cm.thread_id=g.thread_id AND cm.conversation_id=c.conversation_id
  WHERE cm.person_id=:viewer AND LOWER(TRIM(NVL(cm.is_active,'TRUE')))<>'false'
    AND LOWER(TRIM(NVL(c.conversation_status,'active')))<>'archived'
), incoming AS (
  SELECT c.conversation_id, p.created_at, p.author_person_id AS author_id, p.author_display_name AS sender
  FROM topics c JOIN share_posts p ON p.thread_id=c.thread_id AND p.conversation_id=c.conversation_id
  WHERE LOWER(TRIM(NVL(p.post_status,'active')))<>'deleted' AND NVL(p.author_person_id,'-')<>:viewer
    AND (TRIM(c.last_read_at) IS NULL OR TRIM(c.last_read_at)='' OR p.created_at>c.last_read_at)
  UNION ALL
  SELECT c.conversation_id, a.created_at, a.author_person_id, a.author_display_name
  FROM share_posts p JOIN share_post_comments a ON a.post_id=p.post_id AND a.thread_id=p.thread_id
  LEFT JOIN share_branch_replies br ON br.comment_id=a.comment_id
  JOIN topics c ON p.thread_id=c.thread_id AND NVL(br.conversation_id,p.conversation_id)=c.conversation_id
  WHERE LOWER(TRIM(NVL(p.post_status,'active')))<>'deleted' AND LOWER(TRIM(NVL(a.comment_status,'active')))<>'deleted'
    AND NVL(a.author_person_id,'-')<>:viewer
    AND (TRIM(c.last_read_at) IS NULL OR TRIM(c.last_read_at)='' OR a.created_at>c.last_read_at)
), unread_topics AS (
  SELECT c.thread_id, c.conversation_id, c.title, c.conversation_kind, a.sender, a.created_at, a.unread_count,
    CASE WHEN EXISTS (SELECT 1 FROM famailink_person_blocks b WHERE
      (b.blocker_person_id=:viewer AND b.blocked_person_id=a.author_id)
      OR (b.blocked_person_id=:viewer AND b.blocker_person_id=a.author_id)) THEN 1 ELSE 0 END AS blocked
  FROM topics c JOIN (SELECT incoming.*, COUNT(*) OVER(PARTITION BY conversation_id) AS unread_count,
    ROW_NUMBER() OVER(PARTITION BY conversation_id ORDER BY created_at DESC, author_id) AS seq FROM incoming) a
    ON a.conversation_id=c.conversation_id AND a.seq=1
)`;

export function homeInbox(rows: Record<string, unknown>[], now=new Date().toISOString()): HomeInbox {
  const inbox: HomeInbox = { unread: 0, chats: [] };
  for (const r of rows) {
    if (!r.CONVERSATION_ID) continue;
    const count=Number(r.UNREAD_COUNT);
    inbox.unread+=count;
    // Muting affects reminders, not the existing Share receipt or aggregate badge.
    if (String(r.MUTED_UNTIL || "")>now || Number(r.BLOCKED)) continue;
    const direct=r.CONVERSATION_KIND==="direct";
    if(direct && Number(r.MEMBER_COUNT)!==2) continue;
    inbox.chats.push({
      group:String(r.GROUP_ID), topic:String(r.CONVERSATION_ID), direct, count,
      label:String((direct?r.SENDER:r.GROUP_NAME)||"Family member"),
      title:String(r.TOPIC_TITLE||"Conversation"), time:String(r.ACTIVITY_AT||""),
    });
  }
  inbox.chats.sort((a,b)=>Number(b.direct)-Number(a.direct)||b.time.localeCompare(a.time)||a.topic.localeCompare(b.topic));
  return inbox;
}

export async function refreshInbox(viewer:string) {
  return withConnection(async db=>{
    const result=await db.execute(`WITH ${memberGroups}, ${inboxSql}
      SELECT g.thread_id AS group_id,g.group_name,g.member_count,g.muted_until,u.conversation_id,
        u.title AS topic_title,u.conversation_kind,u.sender,u.created_at AS activity_at,u.unread_count,u.blocked
      FROM member_groups g JOIN unread_topics u ON u.thread_id=g.thread_id`,
      {viewer},{outFormat:oracledb.OUT_FORMAT_OBJECT,fetchArraySize:100});
    return homeInbox(result.rows as Record<string,unknown>[]);
  });
}
