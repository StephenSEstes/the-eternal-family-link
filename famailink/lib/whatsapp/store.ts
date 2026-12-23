import "server-only";
import { createHash, randomUUID } from "node:crypto";
import oracledb from "oracledb";
import type { FamailinkSession } from "@/lib/auth/session";
import { withConnection } from "@/lib/oci/client";
import { getOciObjectStorageLocation } from "@/lib/oci/object-storage";
import { fileKey, MAX_FILES, parseTranscript, PILOT_ID, type Audience, type Group } from "./transcript";

const format = { outFormat: oracledb.OUT_FORMAT_OBJECT };
const digest = (text: string) => createHash("sha256").update(text).digest("hex");
const invalid = () => new Error("invalid_import");

export function checkAudience(scope: Audience, ids: string[]) {
  if (scope.members.length !== ids.length || new Set(scope.members).size !== ids.length ||
      ids.some(id => !scope.members.includes(id))) throw new Error("audience_changed");
}

// This is a private upload namespace, never an ordinary conversation id.
export function stagingTopic(session: FamailinkSession, scope: Audience) {
  return "wa-stage-" + digest(JSON.stringify([session.personId, session.credentialVersion, scope.circleId,
    [...scope.members].sort(), scope.source]));
}

export async function existingPilot() {
  return withConnection(async db => {
    const result = await db.execute(
      "SELECT thread_id, conversation_status FROM share_conversations WHERE conversation_id=:id",
      { id:PILOT_ID }, format);
    const row = result.rows[0];
    return row ? { circleId:String(row.THREAD_ID), archived:String(row.CONVERSATION_STATUS).toLowerCase() === "archived" } : null;
  });
}

function pairs(value: unknown) {
  if (!Array.isArray(value) || value.some(pair => !Array.isArray(pair) || pair.length !== 2 ||
      pair.some(v => typeof v !== "string"))) throw invalid();
  const map = new Map<string,string>(value);
  if (map.size !== value.length) throw invalid();
  return map;
}

export function prepareHistory(input: Record<string, unknown>, scope: Audience) {
  if (typeof input.text !== "string" || digest(input.text) !== scope.source ||
      (input.order !== "MDY" && input.order !== "DMY") || typeof input.zone !== "string" ||
      typeof input.title !== "string" || !input.title.trim() || input.title.length > 90 ||
      input.confirmed !== true) throw invalid();
  const matches = pairs(input.matches);
  const files = pairs(input.files);
  let transcript;
  try { transcript = parseTranscript(input.text, input.order, input.zone); } catch { throw invalid(); }
  const { messages, senders } = transcript;
  if (messages[messages.length - 1].at > new Date().toISOString()) throw new Error("future_date");
  if (matches.size !== senders.length || senders.some(name => !matches.has(name)) ||
      [...matches.values()].some(id => id && !scope.members.includes(id))) throw invalid();
  const references = new Set(messages.filter(m => m.file).map(m => fileKey(m.file)));
  if (files.size > MAX_FILES || [...files.keys()].some(key => !references.has(key)) ||
      [...files.values()].some(id => !/^mfile-[a-f0-9]{16}$/.test(id)) ||
      new Set(files.values()).size !== files.size) throw invalid();
  return { title:"WhatsApp · " + input.title.trim(), messages, matches, files };
}

type History = ReturnType<typeof prepareHistory>;

export async function publishHistory(session: FamailinkSession, group: Group, scope: Audience, history: History) {
  const { circleId } = group;
  const { messages, files, matches } = history;
  const stamp = new Date().toISOString();
  const common = { circleId, topic:PILOT_ID, stamp };
  return withConnection(async db => {
    try {
      // Lock the same row used by group membership edits, then recheck the
      // administrator, complete audience and all attachment ownership.
      const active = await db.execute(`SELECT t.thread_id FROM share_threads t
        WHERE t.thread_id=:circleId AND t.family_group_key='famailink-person'
          AND LOWER(TRIM(NVL(t.audience_type,'person_group'))) IN ('person_group','person_circle')
          AND LOWER(TRIM(NVL(t.thread_status,'active'))) <> 'archived' FOR UPDATE`, { circleId });
      const admin = await db.execute(`SELECT fa.person_id FROM famailink_app_access fa
        JOIN user_access u ON u.person_id=fa.person_id WHERE fa.person_id=:actor
          AND fa.app_role='ADMIN' AND fa.is_enabled='TRUE'
          AND LOWER(TRIM(NVL(u.is_enabled,'TRUE'))) IN ('true','1','y','yes') FOR UPDATE OF fa.app_role`,
        { actor:session.personId });
      if (!active.rows.length || !admin.rows.length) throw new Error("import_forbidden");
      const current = await db.execute(`SELECT person_id FROM share_thread_members WHERE thread_id=:circleId
        AND LOWER(TRIM(NVL(is_active,'TRUE'))) <> 'false'`, { circleId }, format);
      const ids = current.rows.map((r: { PERSON_ID:string }) => r.PERSON_ID.trim()) as string[];
      if (!ids.includes(session.personId)) throw new Error("import_forbidden");
      checkAudience(scope, ids);
      if (files.size) {
        const location = getOciObjectStorageLocation();
        if (!location) throw new Error("storage_not_configured");
        const prefix = location.objectPrefix + "/famailink/share/original/" + encodeURIComponent(circleId) + "/" + stagingTopic(session,scope) + "/";
        const binds = Object.fromEntries([...files.values()].map((id,i) => ["f"+i,id]));
        const assets = await db.execute(`SELECT file_id, original_object_key FROM media_assets
          WHERE file_id IN (${Object.keys(binds).map(k=>":"+k).join(",")}) FOR UPDATE`, binds, format);
        const keys = new Map<string,string>(assets.rows.map((a: {FILE_ID:string; ORIGINAL_OBJECT_KEY:string}) =>
          [a.FILE_ID,a.ORIGINAL_OBJECT_KEY]));
        for (const fileId of files.values()) {
          if (!keys.get(fileId)?.startsWith(prefix + fileId + "/")) throw new Error("invalid_import_media");
        }
      }
      // A single primary key caps this pilot at one group, even across
      // concurrent requests or a lost success response. Never replace a topic.
      await db.execute(`INSERT INTO share_conversations (conversation_id,thread_id,family_group_key,title,
        conversation_kind,owner_person_id,created_by_person_id,created_by_email,created_at,updated_at,last_activity_at,conversation_status)
        VALUES (:topic,:circleId,'famailink-person',:title,'topic',:actor,:actor,:email,:stamp,:stamp,:stamp,'active')`,
        { ...common, actor:session.personId, email:session.userEmail, title:history.title });
      await db.executeMany(`INSERT INTO share_conversation_members (conversation_member_id,conversation_id,thread_id,
        family_group_key,person_id,member_role,joined_at,last_read_at,is_active)
        VALUES (:memberId,:topic,:circleId,'famailink-person',:id,:memberRole,:stamp,:stamp,'TRUE')`,
        ids.map(id => ({ ...common, memberId:"cvm-"+randomUUID(), id, memberRole:id === session.personId ? "owner" : "member" })));
      // Equal timestamps use padded post IDs as the native Share tie breaker.
      // Use historical read receipts and bypass the live-send notification path.
      for (let start=0; start<messages.length; start+=200) {
        const rows = messages.slice(start,start+200).map((m,i) => {
          const fileId = files.get(fileKey(m.file)) || "";
          const unavailable = m.file && !fileId ? "[Attachment unavailable: " + m.file + "]" : "";
          return { circleId, topic:PILOT_ID, postId:"wa-"+scope.source.slice(0,24)+"-"+String(start+i).padStart(6,"0"),
            fileId, caption:[unavailable,m.body].filter(Boolean).join("\n"), actor:matches.get(m.sender) || "",
            sender:m.sender, atTime:m.at };
        });
        await db.executeMany(`INSERT INTO share_posts (post_id,thread_id,conversation_id,family_group_key,
          file_id,caption_text,author_person_id,author_display_name,created_at,updated_at,post_status)
          VALUES (:postId,:circleId,:topic,'famailink-person',:fileId,:caption,:actor,:sender,:atTime,:atTime,'active')`, rows);
      }
      await db.commit();
      return { conversationId:PILOT_ID, count:messages.length, files:files.size };
    } catch (error) {
      await db.rollback();
      if ((error as {errorNum?:number}).errorNum === 1) throw new Error("pilot_exists");
      throw error;
    }
  });
}
