CREATE TABLE famailink_welcome (
  person_id VARCHAR2(128) PRIMARY KEY,
  revision NUMBER DEFAULT 0 NOT NULL,
  interview CLOB CHECK (interview IS JSON),
  memories CLOB CHECK (memories IS JSON)
)
;
