-- Apply before promoting the application. No changes to existing family or credential rows.
CREATE TABLE famailink_tree_changes (
  change_id VARCHAR2(64 CHAR) PRIMARY KEY,
  author_id VARCHAR2(128 CHAR) NOT NULL,
  anchor_id VARCHAR2(128 CHAR) NOT NULL,
  proposal CLOB NOT NULL,
  state VARCHAR2(12 CHAR) NOT NULL CHECK (state IN ('pending','approved','declined','waiting','disputed','stale')),
  due_at VARCHAR2(32 CHAR),
  objected_by VARCHAR2(128 CHAR),
  objected_at VARCHAR2(32 CHAR),
  objection VARCHAR2(500 CHAR),
  resolution VARCHAR2(500 CHAR),
  created_at VARCHAR2(32 CHAR) NOT NULL,
  decided_by VARCHAR2(128 CHAR),
  decided_at VARCHAR2(32 CHAR),
  result_id VARCHAR2(128 CHAR)
);
CREATE INDEX ix_fl_changes_queue ON famailink_tree_changes(state,due_at);
CREATE INDEX ix_fl_changes_author ON famailink_tree_changes(author_id,created_at);

-- A frozen set of recipients for each review. Session and family membership are rechecked on objection.
CREATE TABLE famailink_family_notices (
  change_id VARCHAR2(64 CHAR) REFERENCES famailink_tree_changes(change_id),
  person_id VARCHAR2(128 CHAR),
  PRIMARY KEY(person_id,change_id)
);
CREATE INDEX ix_fl_notices_change ON famailink_family_notices(change_id);
CREATE TABLE famailink_family_admins (
  unit_key VARCHAR2(64 CHAR),
  person_id VARCHAR2(128 CHAR),
  grant_id VARCHAR2(64 CHAR) NOT NULL,
  PRIMARY KEY(unit_key,person_id)
);
-- Only the sender has access. Never store the post, caption, attachment or recipient list here.
CREATE TABLE famailink_life_prompts (
  prompt_id VARCHAR2(64 CHAR) PRIMARY KEY,
  author_id VARCHAR2(128 CHAR) NOT NULL,
  event_kind VARCHAR2(40 CHAR) NOT NULL,
  origin VARCHAR2(32 CHAR) NOT NULL,
  selected_type VARCHAR2(1 CHAR) NOT NULL,
  suggested_day VARCHAR2(10 CHAR),
  created_at VARCHAR2(32 CHAR) NOT NULL,
  state VARCHAR2(12 CHAR) NOT NULL CHECK (state IN ('new','later','dismiss','confirmed'))
);
CREATE INDEX ix_fl_life_author ON famailink_life_prompts(author_id,state,created_at);
