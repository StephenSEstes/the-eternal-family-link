-- Additive. Older clients leave the source null. Retain the reply if an original is purged.
ALTER TABLE share_posts ADD (
  reply_to_post_id VARCHAR2(128) CONSTRAINT fk_share_media_reply REFERENCES share_posts(post_id) ON DELETE SET NULL
);
CREATE INDEX ix_share_media_reply ON share_posts(reply_to_post_id);
