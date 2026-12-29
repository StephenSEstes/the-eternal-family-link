-- Manual reference for missing objects only. See migrations/README.md.
-- Existing databases should run the separate read-only preflight first.

-- access

CREATE TABLE subscription_default_rules (
  rule_id VARCHAR2(128) PRIMARY KEY,
  viewer_person_id VARCHAR2(128) NOT NULL,
  relationship_category VARCHAR2(64) NOT NULL,
  lineage_side VARCHAR2(24) NOT NULL,
  is_subscribed VARCHAR2(8) NOT NULL,
  is_active VARCHAR2(8) NOT NULL,
  created_at VARCHAR2(64),
  updated_at VARCHAR2(64)
);

CREATE UNIQUE INDEX ux_subscription_default_rules_scope ON subscription_default_rules(viewer_person_id, relationship_category, lineage_side);

CREATE INDEX ix_subscription_default_rules_viewer ON subscription_default_rules(viewer_person_id, is_active);

CREATE TABLE subscription_person_exceptions (
  exception_id VARCHAR2(128) PRIMARY KEY,
  viewer_person_id VARCHAR2(128) NOT NULL,
  target_person_id VARCHAR2(128) NOT NULL,
  effect VARCHAR2(16) NOT NULL,
  created_at VARCHAR2(64),
  updated_at VARCHAR2(64)
);

CREATE UNIQUE INDEX ux_subscription_person_exceptions_scope ON subscription_person_exceptions(viewer_person_id, target_person_id);

CREATE INDEX ix_subscription_person_exceptions_viewer ON subscription_person_exceptions(viewer_person_id);

CREATE TABLE owner_share_default_rules (
  rule_id VARCHAR2(128) PRIMARY KEY,
  owner_person_id VARCHAR2(128) NOT NULL,
  relationship_category VARCHAR2(64) NOT NULL,
  lineage_side VARCHAR2(24) NOT NULL,
  share_vitals VARCHAR2(8) NOT NULL,
  share_stories VARCHAR2(8) NOT NULL,
  share_media VARCHAR2(8) NOT NULL,
  share_conversations VARCHAR2(8) NOT NULL,
  is_active VARCHAR2(8) NOT NULL,
  created_at VARCHAR2(64),
  updated_at VARCHAR2(64)
);

CREATE UNIQUE INDEX ux_owner_share_default_rules_scope ON owner_share_default_rules(owner_person_id, relationship_category, lineage_side);

CREATE INDEX ix_owner_share_default_rules_owner ON owner_share_default_rules(owner_person_id, is_active);

CREATE TABLE owner_share_person_exceptions (
  exception_id VARCHAR2(128) PRIMARY KEY,
  owner_person_id VARCHAR2(128) NOT NULL,
  target_person_id VARCHAR2(128) NOT NULL,
  effect VARCHAR2(16) NOT NULL,
  share_vitals VARCHAR2(8),
  share_stories VARCHAR2(8),
  share_media VARCHAR2(8),
  share_conversations VARCHAR2(8),
  created_at VARCHAR2(64),
  updated_at VARCHAR2(64)
);

CREATE UNIQUE INDEX ux_owner_share_person_exceptions_scope ON owner_share_person_exceptions(owner_person_id, target_person_id);

CREATE INDEX ix_owner_share_person_exceptions_owner ON owner_share_person_exceptions(owner_person_id);

CREATE TABLE profile_visibility_map (
  map_id VARCHAR2(128) PRIMARY KEY,
  viewer_person_id VARCHAR2(128) NOT NULL,
  target_person_id VARCHAR2(128) NOT NULL,
  tree_visible VARCHAR2(8) NOT NULL,
  can_vitals VARCHAR2(8) NOT NULL,
  can_stories VARCHAR2(8) NOT NULL,
  can_media VARCHAR2(8) NOT NULL,
  can_conversations VARCHAR2(8) NOT NULL,
  placeholder_only VARCHAR2(8) NOT NULL,
  reason_code VARCHAR2(4000),
  map_version VARCHAR2(64),
  computed_at VARCHAR2(64)
);

CREATE UNIQUE INDEX ux_profile_visibility_map_scope ON profile_visibility_map(viewer_person_id, target_person_id);

CREATE INDEX ix_profile_visibility_map_viewer ON profile_visibility_map(viewer_person_id, computed_at);

CREATE TABLE profile_subscription_map (
  map_id VARCHAR2(128) PRIMARY KEY,
  viewer_person_id VARCHAR2(128) NOT NULL,
  target_person_id VARCHAR2(128) NOT NULL,
  is_subscribed VARCHAR2(8) NOT NULL,
  reason_code VARCHAR2(4000),
  map_version VARCHAR2(64),
  computed_at VARCHAR2(64)
);

CREATE UNIQUE INDEX ux_profile_subscription_map_scope ON profile_subscription_map(viewer_person_id, target_person_id);

CREATE INDEX ix_profile_subscription_map_viewer ON profile_subscription_map(viewer_person_id, computed_at);

CREATE TABLE access_recompute_jobs (
  job_id VARCHAR2(128) PRIMARY KEY,
  viewer_person_id VARCHAR2(128) NOT NULL,
  reason VARCHAR2(64) NOT NULL,
  status VARCHAR2(24) NOT NULL,
  dedupe_key VARCHAR2(256),
  requested_at VARCHAR2(64),
  started_at VARCHAR2(64),
  completed_at VARCHAR2(64),
  error_message VARCHAR2(4000)
);

CREATE INDEX ix_access_recompute_jobs_viewer ON access_recompute_jobs(viewer_person_id, status);

CREATE TABLE access_recompute_runs (
  run_id VARCHAR2(128) PRIMARY KEY,
  job_id VARCHAR2(128),
  viewer_person_id VARCHAR2(128) NOT NULL,
  status VARCHAR2(24) NOT NULL,
  started_at VARCHAR2(64),
  completed_at VARCHAR2(64),
  processed_count VARCHAR2(32),
  changed_count VARCHAR2(32),
  error_message VARCHAR2(4000)
);

CREATE INDEX ix_access_recompute_runs_viewer ON access_recompute_runs(viewer_person_id, started_at);

-- conversations

CREATE TABLE share_threads (
  thread_id VARCHAR2(128) PRIMARY KEY,
  family_group_key VARCHAR2(128) NOT NULL,
  group_id VARCHAR2(128),
  audience_type VARCHAR2(64) NOT NULL,
  audience_key VARCHAR2(256) NOT NULL,
  audience_label VARCHAR2(512),
  group_description CLOB,
  owner_person_id VARCHAR2(128),
  created_by_person_id VARCHAR2(128),
  created_by_email VARCHAR2(320),
  created_at VARCHAR2(64),
  updated_at VARCHAR2(64),
  last_post_at VARCHAR2(64),
  thread_status VARCHAR2(32)
);

CREATE TABLE share_thread_members (
  thread_member_id VARCHAR2(128) PRIMARY KEY,
  thread_id VARCHAR2(128) NOT NULL,
  family_group_key VARCHAR2(128) NOT NULL,
  person_id VARCHAR2(128) NOT NULL,
  group_display_name VARCHAR2(512),
  member_role VARCHAR2(64),
  joined_at VARCHAR2(64),
  last_read_at VARCHAR2(64),
  muted_until VARCHAR2(64),
  is_active VARCHAR2(8)
);

CREATE TABLE share_conversations (
  conversation_id VARCHAR2(128) PRIMARY KEY,
  thread_id VARCHAR2(128) NOT NULL,
  family_group_key VARCHAR2(128) NOT NULL,
  title VARCHAR2(512) NOT NULL,
  conversation_kind VARCHAR2(32),
  owner_person_id VARCHAR2(128),
  created_by_person_id VARCHAR2(128),
  created_by_email VARCHAR2(320),
  created_at VARCHAR2(64),
  updated_at VARCHAR2(64),
  last_activity_at VARCHAR2(64),
  conversation_status VARCHAR2(32)
);

CREATE TABLE share_conversation_members (
  conversation_member_id VARCHAR2(128) PRIMARY KEY,
  conversation_id VARCHAR2(128) NOT NULL,
  thread_id VARCHAR2(128) NOT NULL,
  family_group_key VARCHAR2(128) NOT NULL,
  person_id VARCHAR2(128) NOT NULL,
  member_role VARCHAR2(64),
  joined_at VARCHAR2(64),
  last_read_at VARCHAR2(64),
  is_active VARCHAR2(8)
);

CREATE TABLE share_posts (
  post_id VARCHAR2(128) PRIMARY KEY,
  thread_id VARCHAR2(128) NOT NULL,
  conversation_id VARCHAR2(128),
  family_group_key VARCHAR2(128) NOT NULL,
  file_id VARCHAR2(512),
  caption_text CLOB,
  author_person_id VARCHAR2(128),
  author_display_name VARCHAR2(512),
  author_email VARCHAR2(320),
  created_at VARCHAR2(64),
  updated_at VARCHAR2(64),
  post_status VARCHAR2(32)
);

CREATE TABLE share_post_comments (
  comment_id VARCHAR2(128) PRIMARY KEY,
  post_id VARCHAR2(128) NOT NULL,
  thread_id VARCHAR2(128) NOT NULL,
  family_group_key VARCHAR2(128) NOT NULL,
  parent_comment_id VARCHAR2(128),
  author_person_id VARCHAR2(128),
  author_display_name VARCHAR2(512),
  author_email VARCHAR2(320),
  comment_text CLOB,
  comment_status VARCHAR2(32),
  created_at VARCHAR2(64),
  updated_at VARCHAR2(64),
  deleted_at VARCHAR2(64)
);

-- Shared with EFL. Follow the existing oci-schema.sql types and constraints.
CREATE TABLE media_links (
  family_group_key VARCHAR2(128) NOT NULL,
  link_id VARCHAR2(128) PRIMARY KEY,
  media_id VARCHAR2(128) NOT NULL,
  entity_type VARCHAR2(64) NOT NULL,
  entity_id VARCHAR2(128) NOT NULL,
  usage_type VARCHAR2(64),
  label VARCHAR2(512),
  description VARCHAR2(4000),
  photo_date VARCHAR2(32),
  is_primary VARCHAR2(8),
  sort_order VARCHAR2(32),
  media_metadata VARCHAR2(4000),
  created_at VARCHAR2(64)
);

CREATE UNIQUE INDEX ux_share_threads_scope ON share_threads(family_group_key, audience_type, audience_key);

CREATE INDEX ix_share_threads_member ON share_thread_members(person_id, is_active, thread_id);

CREATE UNIQUE INDEX ux_share_thread_members_person ON share_thread_members(thread_id, person_id);

CREATE INDEX ix_share_conversations_thread ON share_conversations(thread_id, last_activity_at, created_at);

CREATE UNIQUE INDEX ux_share_conversation_members_person ON share_conversation_members(conversation_id, person_id);

CREATE INDEX ix_share_conversation_members_lookup ON share_conversation_members(family_group_key, thread_id, person_id, is_active);

CREATE INDEX ix_share_posts_conversation ON share_posts(conversation_id, thread_id, created_at);

CREATE INDEX ix_share_post_comments_post ON share_post_comments(post_id, created_at);

CREATE INDEX ix_media_links_family_entity ON media_links(family_group_key, entity_type, entity_id);

CREATE INDEX ix_media_links_media ON media_links(media_id, family_group_key);

-- notifications

CREATE TABLE push_subscriptions (
  subscription_id VARCHAR2(128) PRIMARY KEY,
  family_group_key VARCHAR2(128) NOT NULL,
  person_id VARCHAR2(128) NOT NULL,
  user_email VARCHAR2(320),
  endpoint VARCHAR2(2000) NOT NULL,
  p256dh VARCHAR2(2000),
  auth VARCHAR2(1024),
  device_label VARCHAR2(256),
  user_agent VARCHAR2(2000),
  last_seen_at VARCHAR2(64),
  created_at VARCHAR2(64),
  is_active VARCHAR2(8)
);

CREATE UNIQUE INDEX ux_push_subscriptions_endpoint ON push_subscriptions(endpoint);

CREATE INDEX ix_push_subscriptions_person ON push_subscriptions(family_group_key, person_id, is_active);

CREATE TABLE notification_outbox (
  notification_id VARCHAR2(128) PRIMARY KEY,
  family_group_key VARCHAR2(128) NOT NULL,
  person_id VARCHAR2(128) NOT NULL,
  user_email VARCHAR2(320),
  channel VARCHAR2(32),
  event_type VARCHAR2(64),
  entity_type VARCHAR2(64),
  entity_id VARCHAR2(256),
  payload_json CLOB,
  status VARCHAR2(32),
  attempt_count NUMBER,
  next_attempt_at VARCHAR2(64),
  last_error VARCHAR2(2000),
  created_at VARCHAR2(64),
  sent_at VARCHAR2(64)
);

CREATE INDEX ix_notification_outbox_status ON notification_outbox(status, next_attempt_at, created_at);

CREATE INDEX ix_notification_outbox_person ON notification_outbox(family_group_key, person_id, created_at);
