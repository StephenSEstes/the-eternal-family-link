-- Apply once before promotion. Existing reviews need no backfill.
ALTER TABLE famailink_photo_reviews ADD (
  details_json CLOB CONSTRAINT fm_photo_details_json CHECK (details_json IS JSON)
);

CREATE TABLE famailink_landmark_budget (
  budget_id NUMBER(1) PRIMARY KEY CHECK (budget_id=1),
  month_utc VARCHAR2(7) NOT NULL,
  operations NUMBER(3) DEFAULT 0 NOT NULL CHECK (operations BETWEEN 0 AND 900)
);
INSERT INTO famailink_landmark_budget(budget_id,month_utc,operations)
VALUES (1,TO_CHAR(SYS_EXTRACT_UTC(SYSTIMESTAMP),'YYYY-MM'),0);
COMMIT;
