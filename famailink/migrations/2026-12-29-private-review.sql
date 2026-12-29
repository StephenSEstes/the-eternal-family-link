ALTER TABLE famailink_private_photos ADD (
  collection_person_id VARCHAR2(128),
  review_revision NUMBER DEFAULT 0 NOT NULL,
  details_json CLOB CHECK (details_json IS JSON)
);
