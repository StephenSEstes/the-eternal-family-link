-- Provision before deploying the private feedback form. No backfill.
CREATE TABLE famailink_suggestions (
  suggestion_id VARCHAR2(36) PRIMARY KEY,
  author_person_id VARCHAR2(512) NOT NULL REFERENCES people(person_id),
  suggestion_kind VARCHAR2(16) NOT NULL,
  message_text VARCHAR2(1000 CHAR) NOT NULL,
  created_at VARCHAR2(24) NOT NULL,
  CONSTRAINT fm_suggestion_kind CHECK (suggestion_kind IN ('idea', 'improvement')),
  CONSTRAINT fm_suggestion_text CHECK (TRIM(message_text) IS NOT NULL)
);

CREATE INDEX fm_suggestions_author ON famailink_suggestions(author_person_id, created_at, suggestion_id);
CREATE INDEX fm_suggestions_recent ON famailink_suggestions(created_at, suggestion_id);
