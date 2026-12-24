-- Apply once before the guarded Vision client receives traffic.
CREATE TABLE famailink_vision_budget (
  budget_id NUMBER(1) PRIMARY KEY CHECK (budget_id = 1),
  month_utc VARCHAR2(7) NOT NULL,
  operations NUMBER(10) DEFAULT 0 NOT NULL CHECK (operations >= 0)
);
CREATE TABLE famailink_vision_daily (
  person_id VARCHAR2(512) PRIMARY KEY,
  day_utc VARCHAR2(10) NOT NULL,
  attempts NUMBER(10) NOT NULL CHECK (attempts >= 0),
  extra_attempts NUMBER(10) DEFAULT 0 NOT NULL CHECK (extra_attempts >= 0),
  approved_by VARCHAR2(512)
);
INSERT INTO famailink_vision_budget (budget_id, month_utc)
VALUES (1, TO_CHAR(SYS_EXTRACT_UTC(SYSTIMESTAMP),'YYYY-MM'));
COMMIT;
