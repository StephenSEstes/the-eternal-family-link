-- Editor state only. Missing rows use current relationship rules and system defaults.
CREATE TABLE famailink_rule_inheritance (
  person_id VARCHAR2(128 BYTE) PRIMARY KEY,
  revision VARCHAR2(64 BYTE) NOT NULL,
  choices VARCHAR2(4000 BYTE) NOT NULL CHECK (choices IS JSON)
);
