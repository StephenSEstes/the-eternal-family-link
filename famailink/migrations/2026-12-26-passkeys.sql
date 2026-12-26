-- Apply once before enabling the pilot. No existing credentials are changed.
CREATE TABLE famailink_passkeys (
  person_id VARCHAR2(128 BYTE) PRIMARY KEY,
  credential_id VARCHAR2(1400 BYTE) NOT NULL UNIQUE,
  user_handle VARCHAR2(90 BYTE) NOT NULL UNIQUE,
  public_key_b64 VARCHAR2(4000 BYTE) NOT NULL,
  sign_count NUMBER(10) NOT NULL CHECK (sign_count >= 0),
  account_version VARCHAR2(64 BYTE) NOT NULL,
  created_at VARCHAR2(32 BYTE) NOT NULL
);

-- Store successful challenge receipts only. The PK also protects zero-counter passkeys.
CREATE TABLE famailink_passkey_receipts (
  challenge VARCHAR2(100 BYTE) PRIMARY KEY,
  expires_at VARCHAR2(32 BYTE) NOT NULL
);
