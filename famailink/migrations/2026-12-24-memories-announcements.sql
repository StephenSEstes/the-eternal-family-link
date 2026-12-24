-- Apply once before promoting the new Home and Photo Memories routes.
ALTER TABLE famailink_home_items MODIFY (thread_id NULL);
ALTER TABLE famailink_home_items ADD (audience_type VARCHAR2(16) DEFAULT 'group' NOT NULL);
ALTER TABLE famailink_home_items ADD CONSTRAINT fm_home_audience_ck CHECK (
  (audience_type='group' AND thread_id IS NOT NULL) OR
  (audience_type IN ('family','subscribers') AND item_kind='announcement' AND thread_id IS NULL)
);
CREATE TABLE famailink_announcement_recipients (
  item_id VARCHAR2(36) REFERENCES famailink_home_items(item_id) ON DELETE CASCADE,
  person_id VARCHAR2(512) REFERENCES people(person_id),
  PRIMARY KEY (item_id,person_id)
);
CREATE INDEX fm_announcement_person ON famailink_announcement_recipients(person_id,item_id);

CREATE TABLE famailink_photo_reviews (
  file_id VARCHAR2(512) PRIMARY KEY,
  date_precision VARCHAR2(16) NOT NULL,
  date_source VARCHAR2(32) NOT NULL,
  revision NUMBER DEFAULT 1 NOT NULL
);
CREATE TABLE famailink_photo_faces (
  file_id VARCHAR2(512) REFERENCES famailink_photo_reviews(file_id) ON DELETE CASCADE,
  person_id VARCHAR2(512) REFERENCES people(person_id),
  center_x NUMBER NOT NULL CHECK (center_x BETWEEN 0 AND 1),
  center_y NUMBER NOT NULL CHECK (center_y BETWEEN 0 AND 1),
  face_width NUMBER NOT NULL CHECK (face_width > 0 AND face_width <= 1),
  face_height NUMBER NOT NULL CHECK (face_height > 0 AND face_height <= 1),
  PRIMARY KEY (file_id,person_id)
);
