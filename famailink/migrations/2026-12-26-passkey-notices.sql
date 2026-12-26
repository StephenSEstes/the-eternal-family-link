-- No addresses or link material. Delivery resolves the pinned recipients again.
CREATE TABLE famailink_passkey_notices (
  invite_id VARCHAR2(128 BYTE) NOT NULL,
  recipient VARCHAR2(12 BYTE) NOT NULL CHECK (recipient IN ('member','coordinator')),
  registered_at VARCHAR2(32 BYTE) NOT NULL,
  delivery_state VARCHAR2(12 BYTE) NOT NULL CHECK (delivery_state IN ('pending','sending','sent','review')),
  attempts NUMBER(2) DEFAULT 0 NOT NULL,
  attempted_at VARCHAR2(32 BYTE),
  PRIMARY KEY (invite_id, recipient)
);
