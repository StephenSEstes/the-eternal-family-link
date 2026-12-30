ALTER TABLE famailink_private_photos ADD (media_scope VARCHAR2(12) DEFAULT 'owner' NOT NULL CHECK (media_scope IN ('owner','preferences')));
ALTER TABLE famailink_photo_faces ADD (face_record VARCHAR2(1200));
CREATE TABLE famailink_collections (
  collection_id VARCHAR2(36) PRIMARY KEY,
  owner_id VARCHAR2(128) NOT NULL REFERENCES people(person_id),
  topic_id VARCHAR2(512),
  thread_id VARCHAR2(512),
  revision NUMBER DEFAULT 1 NOT NULL,
  updated_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  data_json CLOB NOT NULL CHECK(data_json IS JSON),
  CHECK ((topic_id IS NULL AND thread_id IS NULL) OR (topic_id IS NOT NULL AND thread_id IS NOT NULL))
);
CREATE TABLE famailink_photo_notes (
  note_id VARCHAR2(36) PRIMARY KEY,
  target_id VARCHAR2(512) NOT NULL,
  author_id VARCHAR2(128) NOT NULL REFERENCES people(person_id),
  kind VARCHAR2(12) NOT NULL CHECK(kind IN ('story','comment')),
  body CLOB NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL
);
CREATE INDEX famailink_photo_notes_target ON famailink_photo_notes(target_id,created_at);
CREATE TABLE famailink_saved_photos (
  person_id VARCHAR2(128) NOT NULL REFERENCES people(person_id),
  post_id VARCHAR2(256) NOT NULL,
  PRIMARY KEY(person_id,post_id)
);
