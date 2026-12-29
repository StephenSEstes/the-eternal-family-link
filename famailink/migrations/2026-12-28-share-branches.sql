-- Prepared only. Run once before publishing code that reads these tables.
-- No backfill. Existing messages keep their original post and topic.
CREATE TABLE share_topic_branches (
  conversation_id VARCHAR2(128) PRIMARY KEY REFERENCES share_conversations(conversation_id),
  parent_id VARCHAR2(128) NOT NULL REFERENCES share_conversations(conversation_id),
  source_post_id VARCHAR2(128) NOT NULL REFERENCES share_posts(post_id),
  source_comment_id VARCHAR2(128) REFERENCES share_post_comments(comment_id),
  passage_start NUMBER(10),
  passage_end NUMBER(10),
  CHECK (parent_id <> conversation_id),
  CHECK ((passage_start IS NULL AND passage_end IS NULL) OR
    (passage_start IS NOT NULL AND passage_end IS NOT NULL AND passage_start >= 0 AND passage_end > passage_start))
);
CREATE INDEX share_branch_parent_ix ON share_topic_branches(parent_id,source_post_id);
CREATE TABLE share_branch_replies (
  comment_id VARCHAR2(128) PRIMARY KEY REFERENCES share_post_comments(comment_id),
  conversation_id VARCHAR2(128) NOT NULL REFERENCES share_conversations(conversation_id)
);
CREATE INDEX share_branch_reply_topic_ix ON share_branch_replies(conversation_id);
