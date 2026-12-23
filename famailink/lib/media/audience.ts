// Static SQL fragments only: callers supply trusted aliases and bind names, never request text.
export function nonConversationMediaSql(asset = "a") {
  return `(INSTR(NVL(${asset}.original_object_key, ' '), '/famailink/share/') = 0
      AND NOT EXISTS (SELECT 1 FROM share_posts source_post
        WHERE TRIM(source_post.file_id) = TRIM(${asset}.file_id)
          AND TRIM(source_post.family_group_key) = 'famailink-person'))`;
}

export function conversationMediaAudienceSql(asset = "a", viewerBind = "viewerPersonId") {
  return `(
    ${nonConversationMediaSql(asset)}
    OR EXISTS (
      SELECT 1 FROM share_posts source_post
      INNER JOIN share_conversations source_topic ON TRIM(source_topic.conversation_id) = TRIM(source_post.conversation_id)
        AND TRIM(source_topic.thread_id) = TRIM(source_post.thread_id)
      INNER JOIN share_threads source_group ON TRIM(source_group.thread_id) = TRIM(source_topic.thread_id)
      INNER JOIN share_thread_members source_member ON TRIM(source_member.thread_id) = TRIM(source_group.thread_id)
      INNER JOIN share_conversation_members topic_member ON TRIM(topic_member.conversation_id) = TRIM(source_topic.conversation_id)
        AND TRIM(topic_member.person_id) = TRIM(source_member.person_id)
      WHERE TRIM(source_post.file_id) = TRIM(${asset}.file_id)
        AND TRIM(source_group.family_group_key) = 'famailink-person'
        AND TRIM(source_member.person_id) = :${viewerBind}
        AND LOWER(TRIM(NVL(source_member.is_active, 'TRUE'))) <> 'false'
        AND LOWER(TRIM(NVL(topic_member.is_active, 'TRUE'))) <> 'false'
        AND LOWER(TRIM(NVL(source_post.post_status, 'active'))) <> 'deleted'
        AND LOWER(TRIM(NVL(source_topic.conversation_status, 'active'))) <> 'archived'
        AND LOWER(TRIM(NVL(source_group.thread_status, 'active'))) <> 'archived'
    )
  )`;
}
