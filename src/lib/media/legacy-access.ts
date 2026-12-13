// Trusted SQL aliases only. Person tags and deleted/archived source posts do not
// turn a private conversation asset into a legacy family-archive asset.
export function legacyMediaAudienceSql(asset = "a") {
  return `(INSTR('/' || NVL(${asset}.original_object_key, ' '), '/famailink/share/') = 0
    AND INSTR('/' || NVL(${asset}.thumbnail_object_key, ' '), '/famailink/share/') = 0
    AND NOT EXISTS (SELECT 1 FROM share_posts private_post
      WHERE TRIM(private_post.file_id) = TRIM(${asset}.file_id)
        AND LOWER(TRIM(private_post.family_group_key)) = 'famailink-person'))`;
}
