-- Validate the app user can resolve every baseline column. Expect zero rows and no errors.

SELECT rule_id, viewer_person_id, relationship_category, lineage_side, is_subscribed, is_active, created_at, updated_at
  FROM subscription_default_rules WHERE 1 = 0;

SELECT exception_id, viewer_person_id, target_person_id, effect, created_at, updated_at
  FROM subscription_person_exceptions WHERE 1 = 0;

SELECT rule_id, owner_person_id, relationship_category, lineage_side, share_vitals, share_stories, share_media, share_conversations, is_active, created_at, updated_at
  FROM owner_share_default_rules WHERE 1 = 0;

SELECT exception_id, owner_person_id, target_person_id, effect, share_vitals, share_stories, share_media, share_conversations, created_at, updated_at
  FROM owner_share_person_exceptions WHERE 1 = 0;

SELECT map_id, viewer_person_id, target_person_id, tree_visible, can_vitals, can_stories, can_media, can_conversations, placeholder_only, reason_code, map_version, computed_at
  FROM profile_visibility_map WHERE 1 = 0;

SELECT map_id, viewer_person_id, target_person_id, is_subscribed, reason_code, map_version, computed_at
  FROM profile_subscription_map WHERE 1 = 0;

SELECT job_id, viewer_person_id, reason, status, dedupe_key, requested_at, started_at, completed_at, error_message
  FROM access_recompute_jobs WHERE 1 = 0;

SELECT run_id, job_id, viewer_person_id, status, started_at, completed_at, processed_count, changed_count, error_message
  FROM access_recompute_runs WHERE 1 = 0;

SELECT thread_id, family_group_key, group_id, audience_type, audience_key, audience_label, group_description, owner_person_id, created_by_person_id, created_by_email, created_at, updated_at, last_post_at, thread_status
  FROM share_threads WHERE 1 = 0;

SELECT thread_member_id, thread_id, family_group_key, person_id, group_display_name, member_role, joined_at, last_read_at, muted_until, is_active
  FROM share_thread_members WHERE 1 = 0;

SELECT conversation_id, thread_id, family_group_key, title, conversation_kind, owner_person_id, created_by_person_id, created_by_email, created_at, updated_at, last_activity_at, conversation_status
  FROM share_conversations WHERE 1 = 0;

SELECT conversation_member_id, conversation_id, thread_id, family_group_key, person_id, member_role, joined_at, last_read_at, is_active
  FROM share_conversation_members WHERE 1 = 0;

SELECT post_id, thread_id, conversation_id, family_group_key, file_id, caption_text, author_person_id, author_display_name, author_email, created_at, updated_at, post_status
  FROM share_posts WHERE 1 = 0;

SELECT comment_id, post_id, thread_id, family_group_key, parent_comment_id, author_person_id, author_display_name, author_email, comment_text, comment_status, created_at, updated_at, deleted_at
  FROM share_post_comments WHERE 1 = 0;

SELECT family_group_key, link_id, media_id, entity_type, entity_id, usage_type, label, description, photo_date, is_primary, sort_order, media_metadata, created_at
  FROM media_links WHERE 1 = 0;

SELECT subscription_id, family_group_key, person_id, user_email, endpoint, p256dh, auth, device_label, user_agent, last_seen_at, created_at, is_active
  FROM push_subscriptions WHERE 1 = 0;

SELECT notification_id, family_group_key, person_id, user_email, channel, event_type, entity_type, entity_id, payload_json, status, attempt_count, next_attempt_at, last_error, created_at, sent_at
  FROM notification_outbox WHERE 1 = 0;

-- Compare these 28 expected indexes with the deployed definitions, including equivalent indexes with other names.
SELECT table_name, index_name, uniqueness, status,
       (SELECT LISTAGG(c.column_name, ',') WITHIN GROUP (ORDER BY c.column_position)
          FROM user_ind_columns c WHERE c.index_name = i.index_name) AS indexed_columns
  FROM user_indexes i
 WHERE index_name IN (
  'UX_SUBSCRIPTION_DEFAULT_RULES_SCOPE',
  'IX_SUBSCRIPTION_DEFAULT_RULES_VIEWER',
  'UX_SUBSCRIPTION_PERSON_EXCEPTIONS_SCOPE',
  'IX_SUBSCRIPTION_PERSON_EXCEPTIONS_VIEWER',
  'UX_OWNER_SHARE_DEFAULT_RULES_SCOPE',
  'IX_OWNER_SHARE_DEFAULT_RULES_OWNER',
  'UX_OWNER_SHARE_PERSON_EXCEPTIONS_SCOPE',
  'IX_OWNER_SHARE_PERSON_EXCEPTIONS_OWNER',
  'UX_PROFILE_VISIBILITY_MAP_SCOPE',
  'IX_PROFILE_VISIBILITY_MAP_VIEWER',
  'UX_PROFILE_SUBSCRIPTION_MAP_SCOPE',
  'IX_PROFILE_SUBSCRIPTION_MAP_VIEWER',
  'IX_ACCESS_RECOMPUTE_JOBS_VIEWER',
  'IX_ACCESS_RECOMPUTE_RUNS_VIEWER',
  'UX_SHARE_THREADS_SCOPE',
  'IX_SHARE_THREADS_MEMBER',
  'UX_SHARE_THREAD_MEMBERS_PERSON',
  'IX_SHARE_CONVERSATIONS_THREAD',
  'UX_SHARE_CONVERSATION_MEMBERS_PERSON',
  'IX_SHARE_CONVERSATION_MEMBERS_LOOKUP',
  'IX_SHARE_POSTS_CONVERSATION',
  'IX_SHARE_POST_COMMENTS_POST',
  'IX_MEDIA_LINKS_FAMILY_ENTITY',
  'IX_MEDIA_LINKS_MEDIA',
  'UX_PUSH_SUBSCRIPTIONS_ENDPOINT',
  'IX_PUSH_SUBSCRIPTIONS_PERSON',
  'IX_NOTIFICATION_OUTBOX_STATUS',
  'IX_NOTIFICATION_OUTBOX_PERSON'
 ) ORDER BY table_name, index_name;
