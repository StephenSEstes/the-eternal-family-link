-- Additive migration. Existing group items and announcements keep their original access checks.
CREATE TABLE famailink_calendar_items (
  item_id VARCHAR2(36) PRIMARY KEY,
  author_id VARCHAR2(512) NOT NULL REFERENCES people(person_id),
  item_kind VARCHAR2(16) NOT NULL CHECK (item_kind IN ('event','announcement')),
  thread_id VARCHAR2(128),
  topic_id VARCHAR2(128),
  title VARCHAR2(80 CHAR) NOT NULL,
  body_text VARCHAR2(500 CHAR),
  event_day VARCHAR2(10),
  event_time VARCHAR2(5),
  location_label VARCHAR2(90 CHAR),
  show_through VARCHAR2(10),
  announced CHAR(1) DEFAULT 'N' NOT NULL,
  invite_rsvp CHAR(1) DEFAULT 'N' NOT NULL,
  photo_id VARCHAR2(36),
  created_at VARCHAR2(24) NOT NULL,
  updated_at VARCHAR2(24) NOT NULL,
  revision NUMBER DEFAULT 1 NOT NULL,
  CHECK (topic_id IS NULL OR thread_id IS NOT NULL),
  CHECK ((item_kind='announcement' AND show_through IS NOT NULL AND event_day IS NULL AND body_text IS NOT NULL)
    OR (item_kind='event' AND event_day IS NOT NULL AND show_through IS NULL))
);
CREATE INDEX fm_calendar_owner ON famailink_calendar_items(author_id,event_day);
CREATE TABLE famailink_calendar_members (
  item_id VARCHAR2(36) REFERENCES famailink_calendar_items(item_id) ON DELETE CASCADE,
  person_id VARCHAR2(512) REFERENCES people(person_id),
  rsvp VARCHAR2(8) CHECK(rsvp IN ('yes','maybe','no')),
  remind_days NUMBER,
  PRIMARY KEY(item_id,person_id)
);
CREATE INDEX fm_calendar_member ON famailink_calendar_members(person_id,item_id);
CREATE TABLE famailink_calendar_replies (
  reply_id VARCHAR2(36) PRIMARY KEY,
  item_id VARCHAR2(36) NOT NULL REFERENCES famailink_calendar_items(item_id) ON DELETE CASCADE,
  author_id VARCHAR2(512) NOT NULL REFERENCES people(person_id),
  body_text VARCHAR2(500 CHAR) NOT NULL,
  created_at VARCHAR2(24) NOT NULL
);
CREATE INDEX fm_calendar_discussion ON famailink_calendar_replies(item_id,created_at);
