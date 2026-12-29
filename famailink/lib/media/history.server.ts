import "server-only";
import {photoTitle} from "@/lib/media/photo-title";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";
import { mediaObjectUrl } from "@/lib/oci/object-storage";
import type { HistoryPage, MemoryRef, Recollection } from "./history";

// A memory is a reference to one active photo and one exact, attributed reply.
// Never expand access through a tag, a profile, an old URL, or a two-person chat.
function sources(withPhotos=false){return `FROM share_posts p
  JOIN media_assets a ON a.file_id=p.file_id
  JOIN share_threads g ON g.thread_id=p.thread_id
  JOIN ${withPhotos?`(SELECT post_id,thread_id,comment_id,author_person_id,author_display_name,CAST(SUBSTR(comment_text,1,96) AS VARCHAR2(400)) AS comment_text,comment_status,created_at,family_group_key
    FROM share_post_comments WHERE thread_id=(SELECT thread_id FROM share_conversations WHERE conversation_id=:topic)
    UNION ALL
    SELECT post_id,thread_id,NULL,author_person_id,author_display_name,CAST(SUBSTR(caption_text,1,96) AS VARCHAR2(400)),post_status,created_at,family_group_key
    FROM share_posts WHERE conversation_id=:topic AND file_id IS NOT NULL)`:"share_post_comments"} r
    ON r.post_id=p.post_id AND r.thread_id=p.thread_id
  LEFT JOIN share_branch_replies br ON br.comment_id=r.comment_id
  JOIN share_conversations c ON c.thread_id=g.thread_id AND c.conversation_id=NVL(br.conversation_id,p.conversation_id)
  JOIN share_thread_members m ON m.thread_id=g.thread_id AND m.person_id=:viewer
  JOIN share_conversation_members cm ON cm.thread_id=g.thread_id AND cm.conversation_id=c.conversation_id AND cm.person_id=m.person_id
  JOIN share_conversation_members orig ON orig.thread_id=g.thread_id AND orig.conversation_id=p.conversation_id AND orig.person_id=m.person_id
  JOIN share_conversations oc ON oc.thread_id=g.thread_id AND oc.conversation_id=p.conversation_id
  LEFT JOIN famailink_photo_reviews v ON v.file_id=a.file_id
  WHERE g.family_group_key='famailink-person' AND p.family_group_key='famailink-person'
    AND LOWER(NVL(orig.is_active,'true'))<>'false' AND LOWER(NVL(oc.conversation_status,'active'))<>'archived'
    AND LOWER(TRIM(oc.conversation_kind)) IN ('topic','general')
    AND c.family_group_key='famailink-person' AND r.family_group_key='famailink-person'
    AND LOWER(TRIM(NVL(g.audience_type,'person_group'))) IN ('person_group','person_circle')
    AND LOWER(TRIM(c.conversation_kind)) IN ('topic','general') AND p.post_id NOT LIKE 'wa-%'
    AND LOWER(TRIM(NVL(m.is_active,'TRUE')))<>'false' AND LOWER(TRIM(NVL(cm.is_active,'TRUE')))<>'false'
    AND LOWER(TRIM(NVL(g.thread_status,'active')))<>'archived' AND LOWER(TRIM(NVL(c.conversation_status,'active')))<>'archived'
    AND LOWER(TRIM(NVL(p.post_status,'active')))<>'deleted' AND LOWER(TRIM(NVL(r.comment_status,'active')))<>'deleted'
    AND LOWER(TRIM(a.media_kind))='image' AND a.original_object_key IS NOT NULL
    AND r.author_person_id IS NOT NULL AND p.author_person_id IS NOT NULL AND (r.comment_text IS NOT NULL ${withPhotos?"OR r.comment_id IS NULL":""})
    AND NOT EXISTS (SELECT 1 FROM famailink_person_blocks b WHERE
       (b.blocker_person_id=:viewer AND b.blocked_person_id IN (p.author_person_id,r.author_person_id))
       OR (b.blocked_person_id=:viewer AND b.blocker_person_id IN (p.author_person_id,r.author_person_id)))
    AND (SELECT COUNT(DISTINCT tm.person_id) FROM share_thread_members tm JOIN share_conversation_members tc
      ON tc.thread_id=tm.thread_id AND tc.person_id=tm.person_id
      WHERE tm.thread_id=g.thread_id AND tc.conversation_id=c.conversation_id
        AND LOWER(TRIM(NVL(tm.is_active,'TRUE')))<>'false' AND LOWER(TRIM(NVL(tc.is_active,'TRUE')))<>'false')>=3`;}
const eligibleSources=sources();

// The newest permitted reply represents a photo. Leave unread activity in Share.
export async function reviewPhotos(viewer:string){
  return withConnection(async db=>{
    const result=await db.execute(`SELECT p.post_id,MAX(r.created_at) AS version_at
      ${eligibleSources} AND r.author_person_id<>:viewer AND (m.muted_until IS NULL OR m.muted_until<=:stamp)
      GROUP BY p.post_id
      HAVING MAX(CASE WHEN cm.last_read_at IS NULL OR cm.last_read_at<r.created_at THEN 1 ELSE 0 END)=0
      ORDER BY version_at DESC,p.post_id FETCH FIRST 200 ROWS ONLY`,
      {viewer,stamp:new Date().toISOString()},{outFormat:oracledb.OUT_FORMAT_OBJECT});
    return (result.rows as Record<string,string>[]).map(row=>({id:row.POST_ID,time:row.VERSION_AT}));
  });
}

const place=`JSON_VALUE(v.details_json,'$.location' NULL ON ERROR)`;

// Use the same permissions as Memories, including both contributors and the source topic.
export async function latestPhotoReply(viewer:string,topic="",activity=""){
  return withConnection(async db=>{
    const result=await db.execute(`SELECT p.post_id,r.comment_id,r.author_display_name,
      COALESCE(a.thumbnail_object_key,a.original_object_key) AS picture,SUBSTR(r.comment_text,1,96) AS excerpt
      ${topic?sources(true):eligibleSources} AND r.author_person_id<>:viewer AND (m.muted_until IS NULL OR m.muted_until<=:stamp)
      ${topic?"AND c.conversation_id=:topic AND r.created_at<=:activity":""}
      ORDER BY r.created_at DESC,r.comment_id DESC FETCH FIRST 1 ROWS ONLY`,
      {viewer,stamp:new Date().toISOString(),...(topic?{topic,activity}:{})},{outFormat:oracledb.OUT_FORMAT_OBJECT});
    const row=result.rows[0];
    return row?{post:row.POST_ID,reply:row.COMMENT_ID,by:row.AUTHOR_DISPLAY_NAME||"A relative",
      photo:mediaObjectUrl(row.PICTURE),excerpt:row.EXCERPT||""}:null;
  });
}
const landmark=`JSON_VALUE(v.details_json,'$.landmark' NULL ON ERROR)`;
const search=`AND (INSTR(LOWER(r.comment_text),:needle)>0 OR INSTR(LOWER(r.author_display_name),:needle)>0
  OR INSTR(LOWER(p.author_display_name),:needle)>0 OR INSTR(LOWER(p.caption_text),:needle)>0
  OR INSTR(LOWER(a.label),:needle)>0 OR INSTR(LOWER(c.title),:needle)>0
  OR INSTR(LOWER(a.photo_date),:needle)>0 OR INSTR(LOWER(${place}),:needle)>0 OR INSTR(LOWER(${landmark}),:needle)>0)`;

export async function memories(viewer:string,needle:string,offset:number,exact?:MemoryRef):Promise<HistoryPage>{
  return withConnection(async db=>{
    const result=await db.execute(`SELECT p.post_id,r.comment_id,p.file_id,g.thread_id,c.conversation_id,c.title,
      COALESCE(m.group_display_name,g.audience_label,'Family group') AS group_name,
      COALESCE(a.thumbnail_object_key,a.original_object_key) AS picture,a.label,p.caption_text,
      p.author_display_name AS contributor,r.author_display_name AS respondent,r.comment_text,r.created_at,
      a.photo_date,v.date_precision,${place} AS place_name,${landmark} AS landmark_name
      ${eligibleSources}
      ${exact?"AND p.post_id=:sourcePost AND r.comment_id=:sourceReply":""}
      ${needle?search:""}
      ORDER BY r.created_at DESC,r.comment_id DESC OFFSET :skip ROWS FETCH NEXT 13 ROWS ONLY`,
      {viewer,skip:offset,...(exact?{sourcePost:exact.post,sourceReply:exact.reply}:{}),...(needle?{needle:needle.toLowerCase()}:{})},
      {outFormat:oracledb.OUT_FORMAT_OBJECT,fetchArraySize:13});
    const rows=result.rows as Record<string,string>[];
    const items=rows.slice(0,12).map((r):Recollection=>({
      post:r.POST_ID,reply:r.COMMENT_ID,file:r.FILE_ID,circle:r.THREAD_ID,topic:r.CONVERSATION_ID,
      group:r.GROUP_NAME,subject:r.TITLE,photo:mediaObjectUrl(r.PICTURE),title:photoTitle(r.LABEL)||r.TITLE,
      caption:r.CAPTION_TEXT||"",photographer:r.CONTRIBUTOR||"Family member",date:r.PHOTO_DATE||"",
      precision:r.DATE_PRECISION||"",place:[r.LANDMARK_NAME,r.PLACE_NAME].filter(Boolean).join(" · "),
      contributor:r.RESPONDENT||"Family member",words:r.COMMENT_TEXT,time:r.CREATED_AT
    }));
    return {more:rows.length>12,items};
  });
}
