CREATE TABLE famailink_private_photos (
  person_id VARCHAR2(128) NOT NULL REFERENCES famailink_welcome(person_id),
  photo_id VARCHAR2(36) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  caption VARCHAR2(2000),
  picture BLOB NOT NULL,
  thumbnail BLOB NOT NULL,
  PRIMARY KEY (person_id, photo_id)
);
