import "server-only";
import { randomUUID } from "node:crypto";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";
import { PILOT_ID } from "@/lib/whatsapp/transcript";

type Row = Record<string,string>;
type Command = Record<string,unknown>;
function requireValid(ok:unknown): asserts ok {
  if(!ok) throw Error("Refresh the conversation and try again.");
}
function ids(value:unknown){
  requireValid(Array.isArray(value)&&value.every(v=>typeof v==="string"&&v.length<=128));
  return new Set<string>(value);
}
export async function changeTopic(viewer:string, group:string, topic:string, input:Command){
  requireValid(viewer && viewer===input.viewer && group && topic && topic!==PILOT_ID);
  const members=ids(input.recipients);
  return withConnection(async db=>{
    async function run(sql:string,binds:Record<string,unknown>={}):Promise<Row[]>{
      const result=await db.execute(sql,binds,{autoCommit:false,outFormat:oracledb.OUT_FORMAT_OBJECT});
      return result.rows??[];
    }
    const stamp=new Date().toISOString();
    const bump=async(id:string)=>run("UPDATE share_conversations SET updated_at=:stamp WHERE conversation_id=:id",{id,stamp});
    async function check(id:string,editing=false){
      const rows=await run(`SELECT c.conversation_kind, m.person_id, cm.person_id AS participant,
        CASE WHEN EXISTS(SELECT 1 FROM famailink_person_blocks b
          WHERE (b.blocker_person_id=:viewer AND b.blocked_person_id=m.person_id)
             OR (b.blocked_person_id=:viewer AND b.blocker_person_id=m.person_id)) THEN 1 ELSE 0 END AS blocked
        FROM share_conversations c JOIN share_thread_members m ON m.thread_id=c.thread_id
        LEFT JOIN share_conversation_members cm ON cm.thread_id=m.thread_id AND cm.conversation_id=c.conversation_id
          AND cm.person_id=m.person_id AND LOWER(TRIM(NVL(cm.is_active,'true')))<>'false'
        WHERE c.thread_id=:gid AND c.conversation_id=:id AND c.family_group_key='famailink-person'
          AND LOWER(TRIM(NVL(c.conversation_status,'active')))<>'archived'
          AND LOWER(TRIM(NVL(m.is_active,'true')))<>'false'`,{gid:group,id,viewer});
      requireValid(members.has(viewer)&&rows.length===members.size&&rows.every(r=>r.PARTICIPANT&&members.has(r.PERSON_ID)
        && !Number(r.BLOCKED) && (editing||["topic","general"].includes(r.CONVERSATION_KIND))));
    }
    try{
      // Share the membership lock with sends. Confirmations are rechecked after acquiring it.
      const lock=await run(`SELECT thread_id FROM share_threads WHERE thread_id=:gid AND family_group_key='famailink-person'
        AND LOWER(TRIM(NVL(thread_status,'active')))<>'archived'
        AND LOWER(TRIM(NVL(audience_type,'person_group'))) IN ('person_group','person_circle') FOR UPDATE`,{gid:group});
      requireValid(lock.length);
      await check(topic,input.action==="edit");
      const scope={gid:group,topic};
      const postId=String(input.post||""), commentId=String(input.comment||"");
      if(input.action==="edit" || input.action==="branch"){
        requireValid(postId && !postId.startsWith("wa-"));
        const [source]=await run(commentId?
          `SELECT a.author_person_id,a.comment_text AS body FROM share_post_comments a
           JOIN share_posts p ON p.post_id=a.post_id AND p.thread_id=a.thread_id
           LEFT JOIN share_branch_replies br ON br.comment_id=a.comment_id
           WHERE p.thread_id=:gid AND p.post_id=:pid AND a.comment_id=:cid AND NVL(br.conversation_id,p.conversation_id)=:topic
           AND LOWER(NVL(p.post_status,'active'))<>'deleted' AND LOWER(NVL(a.comment_status,'active'))<>'deleted'`:
          `SELECT author_person_id,caption_text AS body FROM share_posts WHERE thread_id=:gid
           AND post_id=:pid AND conversation_id=:topic AND LOWER(NVL(post_status,'active'))<>'deleted'`,
           {...scope,pid:postId,...(commentId?{cid:commentId}:{})});
        requireValid(source && (source.BODY||"").trim()===input.original);
        if(input.action==="edit"){
          const text=String(input.text??"").trim();
          requireValid(source.AUTHOR_PERSON_ID===viewer && text && text.length<=4000);
          if(commentId)await run(`UPDATE share_post_comments SET comment_text=:body,updated_at=:stamp
            WHERE comment_id=:cid AND author_person_id=:viewer`,{body:text,stamp,cid:commentId,viewer});
          else await run(`UPDATE share_posts SET caption_text=:body,updated_at=:stamp
            WHERE post_id=:pid AND author_person_id=:viewer`,{body:text,stamp,pid:postId,viewer});
          // An edited passage may no longer mean the same thing. Keep the message link.
          await run(`UPDATE share_topic_branches SET passage_start=NULL,passage_end=NULL WHERE source_post_id=:pid
            AND ${commentId?"source_comment_id=:cid":"source_comment_id IS NULL"}`,{pid:postId,...(commentId?{cid:commentId}:{})});
          await bump(topic);
          await db.commit();
          return {topic};
        }
      }
      if(input.action==="preview"||input.action==="undo"){
        const [origin]=await run(`SELECT b.parent_id,c.title FROM share_topic_branches b JOIN share_conversations c
          ON c.conversation_id=b.parent_id WHERE b.conversation_id=:topic AND c.thread_id=:gid`,scope);
        requireValid(origin);
        const parent=origin.PARENT_ID;
        await check(parent);
        const [row]=await run(`SELECT
          (SELECT COUNT(*) FROM share_posts p WHERE p.thread_id=:gid AND p.conversation_id=:topic
            AND LOWER(NVL(p.post_status,'active'))<>'deleted')+
          (SELECT COUNT(*) FROM share_post_comments a JOIN share_posts p ON p.post_id=a.post_id AND a.thread_id=p.thread_id
            LEFT JOIN share_branch_replies br ON br.comment_id=a.comment_id WHERE p.thread_id=:gid
            AND NVL(br.conversation_id,p.conversation_id)=:topic AND LOWER(NVL(p.post_status,'active'))<>'deleted'
            AND LOWER(NVL(a.comment_status,'active'))<>'deleted') AS total FROM dual`,scope);
        const total=Number(row.TOTAL);
        if(input.action==="preview") {
          await db.rollback();
          return {total,parent,title:origin.TITLE};
        }
        requireValid(input.total===total&&input.parent===parent&&input.title===origin.TITLE);
        await run(`UPDATE share_posts SET conversation_id=:parent WHERE thread_id=:gid AND conversation_id=:topic`,{...scope,parent});
        await run("UPDATE share_branch_replies SET conversation_id=:parent WHERE conversation_id=:topic",{topic,parent});
        await run(`DELETE FROM share_branch_replies WHERE conversation_id=:parent AND EXISTS(
          SELECT 1 FROM share_post_comments a JOIN share_posts p ON p.post_id=a.post_id
          WHERE a.comment_id=share_branch_replies.comment_id AND p.conversation_id=:parent)`,{parent});
        await run("UPDATE share_topic_branches SET parent_id=:parent WHERE parent_id=:topic",{topic,parent});
        await run("DELETE FROM share_topic_branches WHERE conversation_id=:topic",{topic});
        await run("UPDATE share_conversations SET conversation_status='archived',updated_at=:stamp WHERE conversation_id=:topic",{topic,stamp});
        await bump(parent);
        await db.commit();
        return {topic:parent};
      }
      requireValid(input.action==="branch");
      const title=String(input.title??"").trim();
      const start=input.start??null,end=input.end??null;
      requireValid(title && title.length<=120 && ((start===null&&end===null)||
        (typeof start==="number"&&typeof end==="number"&&Number.isInteger(start)&&Number.isInteger(end)
          &&start>=0&&end>start&&end<=String(input.original).length)));
      const posts=ids(input.posts), replies=ids(input.replies);
      const first=String(input.first??"").trim();
      requireValid(!posts.has(postId)&&!replies.has(commentId)&&first.length<=4000&&(first||posts.size||replies.size));
      const child="branch_"+randomUUID();
      await run(`INSERT INTO share_conversations(conversation_id,thread_id,family_group_key,title,conversation_kind,
        owner_person_id,created_by_person_id,created_at,updated_at,last_activity_at,conversation_status)
        VALUES(:child,:gid,'famailink-person',:title,'topic',:viewer,:viewer,:stamp,:stamp,:stamp,'active')`,
        {gid:group,child,title,viewer,stamp});
      await run(`INSERT INTO share_conversation_members(conversation_member_id,conversation_id,thread_id,
        family_group_key,person_id,member_role,joined_at,last_read_at,is_active)
        SELECT RAWTOHEX(SYS_GUID()),:child,:gid,'famailink-person',cm.person_id,
          CASE WHEN cm.person_id=:viewer THEN 'owner' ELSE 'member' END,:stamp,cm.last_read_at,'TRUE'
        FROM share_conversation_members cm JOIN share_thread_members m ON m.thread_id=cm.thread_id AND m.person_id=cm.person_id
        WHERE cm.thread_id=:gid AND cm.conversation_id=:topic AND LOWER(NVL(m.is_active,'true'))<>'false'
        AND LOWER(NVL(cm.is_active,'true'))<>'false'`,{...scope,child,viewer,stamp});
      await run(`INSERT INTO share_topic_branches(conversation_id,parent_id,source_post_id,source_comment_id,passage_start,passage_end)
        VALUES(:child,:topic,:pid,:cid,:lo,:hi)`,{child,topic,pid:postId,cid:commentId||null,lo:start,hi:end});
      for(const cid of replies){
        const [match]=await run(`SELECT a.post_id FROM share_post_comments a JOIN share_posts p ON p.post_id=a.post_id AND p.thread_id=a.thread_id
          LEFT JOIN share_branch_replies br ON br.comment_id=a.comment_id WHERE a.comment_id=:cid AND p.thread_id=:gid
          AND NVL(br.conversation_id,p.conversation_id)=:topic AND LOWER(NVL(p.post_status,'active'))<>'deleted'
          AND LOWER(NVL(a.comment_status,'active'))<>'deleted'`,{...scope,cid});
        requireValid(match&&!match.POST_ID.startsWith("wa-"));
        await run("DELETE FROM share_branch_replies WHERE comment_id=:cid",{cid});
        await run("INSERT INTO share_branch_replies(comment_id,conversation_id) VALUES(:cid,:child)",{cid,child});
        await run("UPDATE share_topic_branches SET parent_id=:child WHERE parent_id=:topic AND source_comment_id=:cid",{child,topic,cid});
      }
      for(const pid of posts){
        requireValid(!pid.startsWith("wa-"));
        const moved=await db.execute(`UPDATE share_posts SET conversation_id=:child WHERE post_id=:pid AND thread_id=:gid
          AND conversation_id=:topic AND LOWER(NVL(post_status,'active'))<>'deleted'`,{...scope,pid,child},{autoCommit:false});
        requireValid(moved.rowsAffected===1);
        await run(`UPDATE share_topic_branches SET parent_id=:child WHERE parent_id=:topic AND source_post_id=:pid
          AND (source_comment_id IS NULL OR NOT EXISTS(SELECT 1 FROM share_branch_replies br WHERE br.comment_id=source_comment_id))`,
          {child,topic,pid});
      }
      if(first)await run(`INSERT INTO share_posts(post_id,thread_id,conversation_id,family_group_key,author_person_id,
        author_display_name,caption_text,created_at,updated_at,post_status)
        VALUES(:pid,:gid,:child,'famailink-person',:viewer,(SELECT display_name FROM people WHERE person_id=:viewer),:body,:stamp,:stamp,'active')`,
        {pid:"post_"+randomUUID(),gid:group,child,viewer,body:first,stamp});
      await bump(topic);
      await db.commit();
      return {topic:child};
    } catch(error){await db.rollback();throw error;}
  });
}
