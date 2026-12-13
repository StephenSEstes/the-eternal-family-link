import "server-only";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";
import { getCurrentViewerAccess } from "@/lib/access/current";
import { conversationMediaAudienceSql } from "@/lib/media/audience";

// A known object key is an identifier, never a permission grant.
export async function canReadMediaObject(viewerPersonId: string, objectKey: string): Promise<boolean> {
  const access = await withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT a.media_id, a.file_id FROM media_assets a
       WHERE (TRIM(a.original_object_key) = :objectKey OR TRIM(a.thumbnail_object_key) = :objectKey)
         AND ${conversationMediaAudienceSql()}`,
      { objectKey, viewerPersonId }, { outFormat: oracledb.OUT_FORMAT_OBJECT },
    );
    const assets = (result.rows ?? []) as { MEDIA_ID: string; FILE_ID: string }[];
    if (assets.length !== 1) return null;
    const asset = assets[0];
    const posts = await connection.execute(
      `SELECT 1 FROM share_posts p
       INNER JOIN share_conversations c ON TRIM(c.conversation_id) = TRIM(p.conversation_id)
       INNER JOIN share_threads t ON TRIM(t.thread_id) = TRIM(c.thread_id)
       INNER JOIN share_thread_members tm ON TRIM(tm.thread_id) = TRIM(t.thread_id)
       INNER JOIN share_conversation_members cm ON TRIM(cm.conversation_id) = TRIM(c.conversation_id)
         AND TRIM(cm.person_id) = TRIM(tm.person_id)
       WHERE TRIM(p.file_id) = :fileId AND TRIM(tm.person_id) = :viewerPersonId
         AND TRIM(t.family_group_key) = 'famailink-person'
         AND LOWER(TRIM(NVL(p.post_status, 'active'))) <> 'deleted'
         AND LOWER(TRIM(NVL(t.thread_status, 'active'))) <> 'archived'
         AND LOWER(TRIM(NVL(c.conversation_status, 'active'))) <> 'archived'
         AND LOWER(TRIM(NVL(tm.is_active, 'TRUE'))) <> 'false'
         AND LOWER(TRIM(NVL(cm.is_active, 'TRUE'))) <> 'false'
       FETCH FIRST 1 ROWS ONLY`,
      { fileId: asset.FILE_ID, viewerPersonId }, { outFormat: oracledb.OUT_FORMAT_OBJECT },
    );
    if (posts.rows?.length) return { member: true, people: [] as string[] };
    const links = await connection.execute(
      `SELECT l.entity_id FROM media_links l WHERE TRIM(l.media_id) = :mediaId
         AND LOWER(TRIM(l.entity_type)) = 'person'
         AND LOWER(TRIM(NVL(l.usage_type, 'media'))) <> 'share'`,
      { mediaId: asset.MEDIA_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT },
    );
    return { member: false, people: ((links.rows ?? []) as { ENTITY_ID: string }[]).map((row) => row.ENTITY_ID.trim()) };
  });
  if (!access) return false;
  if (access.member) return true;
  if (!access.people.length) return false;
  const { visibilityRows } = await getCurrentViewerAccess(viewerPersonId);
  return access.people.some((personId) => personId === viewerPersonId
    || visibilityRows.some((row) => row.targetPersonId === personId && row.canMedia));
}
