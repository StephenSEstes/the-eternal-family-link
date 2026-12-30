import "server-only";
import {photoTitle} from "@/lib/media/photo-title";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";
import { mediaObjectUrl } from "@/lib/oci/object-storage";
import { listBlockedPersonIds } from "@/lib/access/blocks";
import {
  buildFamilyGraph,
  computeTreeHitsForViewer,
  listPeopleLite,
  listRelationshipsLite,
} from "@/lib/family/store";
import { validDetails, type MemoryData, type MemoryPerson, type Review } from "./memories";
import { landmarkEnabled } from "./landmarks.server";

const format = { outFormat: oracledb.OUT_FORMAT_OBJECT };
type Row = Record<string, string>;
const source = (references = false) => `FROM share_posts p JOIN media_assets a ON a.file_id=p.file_id
  JOIN share_threads g ON g.thread_id=p.thread_id
  JOIN share_conversations c ON c.conversation_id=p.conversation_id AND c.thread_id=g.thread_id
  JOIN share_thread_members m ON m.thread_id=g.thread_id AND m.person_id=:viewer
  JOIN share_conversation_members cm ON cm.conversation_id=c.conversation_id AND cm.thread_id=g.thread_id AND cm.person_id=m.person_id
  LEFT JOIN famailink_photo_reviews v ON v.file_id=a.file_id
  ${references ? "JOIN famailink_photo_faces f ON f.file_id=a.file_id" : ""}
  WHERE g.family_group_key='famailink-person' AND p.family_group_key='famailink-person'
  AND LOWER(TRIM(NVL(g.audience_type,'person_group'))) IN ('person_group','person_circle')
  AND LOWER(TRIM(NVL(m.is_active,'TRUE')))<>'false' AND LOWER(TRIM(NVL(cm.is_active,'TRUE')))<>'false'
  AND LOWER(TRIM(NVL(g.thread_status,'active')))<>'archived'
  AND LOWER(TRIM(NVL(c.conversation_status,'active')))<>'archived'
  AND LOWER(TRIM(NVL(p.post_status,'active')))<>'deleted'
  AND LOWER(TRIM(a.media_kind))='image' AND a.original_object_key IS NOT NULL`;

// Play only needs confirmed links, not face measurements or the contents of replies.
export async function playPhotoRows(viewer:string){
  const rows=await withConnection(async db=>db.execute(
    `SELECT p.post_id,a.file_id,p.author_person_id,a.photo_date,v.revision,v.date_source,v.date_precision,
      COALESCE(a.thumbnail_object_key,a.original_object_key) AS picture,
      CASE WHEN EXISTS (SELECT 1 FROM share_post_comments r WHERE r.post_id=p.post_id
        AND r.author_person_id=:viewer AND LOWER(TRIM(NVL(r.comment_status,'active')))<>'deleted') THEN 'Y' END AS replied,
      (SELECT COUNT(*) FROM media_links l WHERE l.media_id=a.media_id AND LOWER(l.entity_type)='person'
        AND LOWER(NVL(l.usage_type,'media'))='media') AS tags,
      (SELECT CASE WHEN COUNT(*)=1 THEN MIN(f.person_id) END FROM famailink_photo_faces f
        WHERE f.file_id=a.file_id) AS confirmed
      ${source()}
      ORDER BY p.created_at DESC,p.post_id FETCH FIRST 80 ROWS ONLY`,{viewer},format));
  return (rows.rows as Row[]).map(r=>({
    postId:r.POST_ID,fileId:r.FILE_ID,author:r.AUTHOR_PERSON_ID,person:r.CONFIRMED,
    replied:r.REPLIED==="Y",tags:Number(r.TAGS),reviewed:r.REVISION!=null,
    dated:!!r.PHOTO_DATE,year:r.REVISION!=null&&["year","month","exact"].includes(r.DATE_PRECISION)
      &&/^\d{4}(-\d\d){0,2}$/.test(r.PHOTO_DATE)?Number(r.PHOTO_DATE.slice(0,4)):undefined,
    url:mediaObjectUrl(r.PICTURE)
  }));
}

export async function topicPhotos(viewer:string,thread="",topic="",post=""){
  const data=await withConnection(async db=>db.execute(`SELECT p.thread_id,p.conversation_id,p.post_id,p.caption_text,c.title,
    a.file_id,a.original_object_key,a.label,a.file_name,a.description,a.photo_date,
    json_value(v.details_json,'$.location') AS place, json_value(v.details_json,'$.occasion') AS activity,
    CASE WHEN EXISTS(SELECT 1 FROM famailink_saved_photos s WHERE s.person_id=:viewer AND s.post_id=p.post_id) THEN 1 ELSE 0 END AS bookmarked
    ${source()} ${thread?"AND p.thread_id=:thread AND p.conversation_id=:topic":""} ${post?"AND p.post_id=:post":""}
    ORDER BY p.created_at DESC,p.post_id`,{viewer,...(thread?{thread,topic}:{}),...(post?{post}:{})},format));
  return (data.rows as Row[]).map(r=>({
    ref:"s:"+r.POST_ID,post:r.POST_ID,file:r.FILE_ID,thread:r.THREAD_ID,topic:r.CONVERSATION_ID,
    source:r.TITLE,src:mediaObjectUrl(r.ORIGINAL_OBJECT_KEY),caption:photoTitle(r.LABEL,r.FILE_NAME)||r.CAPTION_TEXT||"",
    story:r.DESCRIPTION||"",date:r.PHOTO_DATE||"",place:r.PLACE||"",activity:r.ACTIVITY||"",bookmarked:!!Number(r.BOOKMARKED)
  }));
}

// Show current text at its source. Removing a reply or leaving a topic also
// removes access through the collection.
export async function topicText(viewer:string,thread:string,topic:string){
  const data=await withConnection(async db=>db.execute(`SELECT p.post_id,p.author_display_name,p.caption_text,
    r.author_display_name,r.comment_text,r.comment_id
    FROM share_posts p LEFT JOIN share_post_comments r ON r.post_id=p.post_id AND LOWER(TRIM(NVL(r.comment_status,'active')))<>'deleted'
    WHERE p.thread_id=:thread AND p.conversation_id=:topic AND p.family_group_key='famailink-person'
    AND LOWER(TRIM(NVL(p.post_status,'active')))<>'deleted'
    AND EXISTS (SELECT 1 ${source()} AND p.thread_id=:thread AND p.conversation_id=:topic)
    ORDER BY p.created_at,p.post_id,r.created_at`,{viewer,thread,topic}));
  const seen=new Set<string>();
  const text:{post:string;reply:string;author:string;text:string}[]=[];
  for(const [post,by,caption,author,comment,reply] of data.rows){
    if(caption&&!seen.has(post))text.push({post,reply:"",author:by,text:caption});
    seen.add(post);
    if(comment)text.push({post,reply,author,text:comment});
  }
  return text;
}

export async function photoPeople(viewer: string, circleId: string) {
  // Reuse a warm connection for the four reads. Concurrent checkouts here
  // can exhaust the Oracle listener during Share analysis and tag saves.
  const people=await listPeopleLite();
  const edges=await listRelationshipsLite();
  const blocked=await listBlockedPersonIds(viewer);
  const members=await withConnection(
      async (db) =>
        (
          await db.execute(
            `SELECT person_id FROM share_thread_members WHERE thread_id=:circleId
      AND LOWER(TRIM(NVL(is_active,'TRUE')))<>'false' AND EXISTS (SELECT 1 FROM share_thread_members
        WHERE thread_id=:circleId AND person_id=:viewer AND LOWER(TRIM(NVL(is_active,'TRUE')))<>'false')`,
            { viewer, circleId },
            format,
          )
        ).rows as Row[],
    );
  const graph = buildFamilyGraph(people, edges);
  const ids = new Set([
    viewer,
    ...members.map((r) => r.PERSON_ID),
    ...computeTreeHitsForViewer(viewer, graph).keys(),
  ]);
  const allowed: MemoryPerson[] = [];
  for (const personId of ids) {
    const person = graph.peopleById.get(personId);
    if (person && !blocked.includes(personId)) allowed.push({ personId, displayName: person.displayName });
  }
  return allowed;
}

export async function memorySource(viewer: string, fileId: string, postId: string) {
  return withConnection(async (db) => {
    const result = await db.execute(
      `SELECT p.post_id,p.thread_id,p.conversation_id,p.author_display_name,p.caption_text,
        a.file_id,a.media_id,a.label,a.description,v.details_json,
        CASE WHEN EXISTS (SELECT 1 FROM famailink_photo_faces f WHERE f.file_id=a.file_id)
          THEN 1 ELSE 0 END AS has_faces,
        a.file_name,a.photo_date,a.original_object_key,a.file_size_bytes,v.date_precision,v.date_source,v.revision,
        COALESCE(m.group_display_name,g.audience_label,'Family group') AS group_name,c.title AS topic
      ${source()} ${fileId ? "AND p.file_id=:fileId" : "AND v.file_id IS NULL"} ${postId ? "AND p.post_id=:postId" : ""}
      ORDER BY p.created_at DESC,p.post_id FETCH FIRST 1 ROWS ONLY`,
      { viewer, ...(fileId ? { fileId } : {}), ...(postId ? { postId } : {}) },
      format,
    );
    return result.rows[0] as Row | undefined;
  });
}

const replyQuery = `SELECT author_display_name,comment_text FROM share_post_comments
      WHERE post_id=:postId AND LOWER(TRIM(NVL(comment_status,'active')))<>'deleted'
      ORDER BY created_at DESC FETCH FIRST 5 ROWS ONLY`;

// Called with the post returned by memorySource. Use exactly the same replies as the editor.
export async function landmarkReplies(row: Row) {
  return withConnection(async (db) => {
    const result = await db.execute(replyQuery, { postId: row.POST_ID }, format);
    return (result.rows as Row[]).map((r) => r.COMMENT_TEXT || "");
  });
}

export async function loadMemory(viewer: string, row: Row): Promise<MemoryData> {
  const people = await photoPeople(viewer, row.THREAD_ID);
  return withConnection(async (db) => {
    const links = await db.execute(
      `SELECT l.entity_id,COALESCE(p.display_name,TRIM(p.first_name||' '||p.last_name),l.entity_id) AS name,
      f.center_x,f.center_y,f.face_width,f.face_height FROM media_links l
      LEFT JOIN people p ON p.person_id=l.entity_id LEFT JOIN famailink_photo_faces f ON f.person_id=l.entity_id AND f.file_id=:fileId
      WHERE l.media_id=:mediaId AND l.family_group_key='famailink-person' AND LOWER(l.entity_type)='person'
      AND LOWER(NVL(l.usage_type,'media'))='media'`,
      { fileId: row.FILE_ID, mediaId: row.MEDIA_ID },
      format,
    );
    const comments = await db.execute(replyQuery, { postId: row.POST_ID }, format);
    const date = row.PHOTO_DATE || "";
    const review: Review = {
      revision: Number(row.REVISION || 0),
      source: (row.DATE_SOURCE || (date ? "manual" : "unknown")) as Review["source"],
      precision: (row.DATE_PRECISION ||
        (!date
          ? "unknown"
          : date.length === 4
            ? "year"
            : date.length === 7
              ? "month"
              : "exact")) as Review["precision"],
      faces: [],
    };
    if (row.DETAILS_JSON) {
      const details: unknown = JSON.parse(row.DETAILS_JSON);
      if (!validDetails(details)) throw Error("invalid_photo_details");
      review.details = details;
    }
    const taggedPeople: MemoryPerson[] = [];
    for (const r of links.rows as Row[]) {
      taggedPeople.push({ personId: r.ENTITY_ID, displayName: r.NAME });
      if (r.CENTER_X != null)
        review.faces.push({
          personId: r.ENTITY_ID,
          x: Number(r.CENTER_X),
          y: Number(r.CENTER_Y),
          width: Number(r.FACE_WIDTH),
          height: Number(r.FACE_HEIGHT),
        });
    }
    return {
      review,
      viewer,taggedPeople,
      people,
      contributor: row.AUTHOR_DISPLAY_NAME || "",
      caption: (row.CAPTION_TEXT || "").slice(0, 1200),
      landmarkEnabled: landmarkEnabled() && Number(row.HAS_FACES) === 0,
      group: row.GROUP_NAME,
      topic: row.TOPIC,
      postId: row.POST_ID,
      circleId: row.THREAD_ID,
      conversationId: row.CONVERSATION_ID,
      fileId: row.FILE_ID,
      url: mediaObjectUrl(row.ORIGINAL_OBJECT_KEY),
      label: photoTitle(row.LABEL,row.FILE_NAME),
      description: row.DESCRIPTION || "",
      photoDate: date,
      replies: (comments.rows as Row[]).map((r) => ({ author: r.AUTHOR_DISPLAY_NAME, text: r.COMMENT_TEXT })),
    };
  });
}

// Read confirmed placements and sealed records only in this same
// conversation. No face vectors or original bytes are returned to the caller.
export async function referencePhotos(viewer: string, row: Row) {
  return withConnection(
    async (db) =>
      (
        await db.execute(
          `SELECT a.file_id,a.original_object_key,a.file_size_bytes,
    f.person_id,f.center_x,f.center_y,f.face_width,f.face_height,f.face_record,v.revision
    ${source(true)}
    AND p.conversation_id=:topic AND p.thread_id=:circle AND p.file_id<>:currentFile
    AND EXISTS (SELECT 1 FROM media_links l WHERE l.media_id=a.media_id AND l.entity_type='person'
      AND l.entity_id=f.person_id AND l.family_group_key='famailink-person' AND l.usage_type='media')
    ORDER BY p.created_at DESC`,
          { viewer, topic: row.CONVERSATION_ID, circle: row.THREAD_ID, currentFile: row.FILE_ID },
          format,
        )
      ).rows as Row[],
  );
}
