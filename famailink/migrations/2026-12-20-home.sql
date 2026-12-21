-- Apply once in the Famailink application schema before promoting Home.
CREATE TABLE famailink_home_items (
  item_id VARCHAR2(36) PRIMARY KEY,
  thread_id VARCHAR2(128) NOT NULL REFERENCES share_threads(thread_id),
  author_person_id VARCHAR2(512) NOT NULL REFERENCES people(person_id),
  item_kind VARCHAR2(16) NOT NULL,
  title VARCHAR2(80 CHAR) NOT NULL,
  body_text VARCHAR2(500 CHAR),
  event_day VARCHAR2(10),
  event_time VARCHAR2(5),
  location_label VARCHAR2(90 CHAR),
  created_at VARCHAR2(24) NOT NULL,
  CONSTRAINT fm_home_kind CHECK (
    (item_kind = 'event' AND event_day IS NOT NULL) OR
    (item_kind = 'announcement' AND body_text IS NOT NULL AND event_day IS NULL
      AND event_time IS NULL AND location_label IS NULL)
  )
);

CREATE INDEX fm_home_group_dates ON famailink_home_items(thread_id, item_kind, event_day, created_at);
