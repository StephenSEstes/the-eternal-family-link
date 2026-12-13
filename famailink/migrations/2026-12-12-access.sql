-- PREPARED ONLY. Review the candidate SELECT before running any statements.
-- DDL commits in Oracle. Apply once before deploying the dependent application code.
CREATE TABLE famailink_person_blocks (
  blocker_person_id VARCHAR2(128) NOT NULL,
  blocked_person_id VARCHAR2(128) NOT NULL,
  created_at VARCHAR2(64) NOT NULL,
  CONSTRAINT pk_famailink_person_blocks PRIMARY KEY (blocker_person_id, blocked_person_id),
  CONSTRAINT ck_famailink_not_self_block CHECK (blocker_person_id <> blocked_person_id)
);
CREATE INDEX ix_famailink_blocked ON famailink_person_blocks(blocked_person_id);

CREATE TABLE famailink_app_access (
  person_id VARCHAR2(128) PRIMARY KEY,
  app_role VARCHAR2(16) DEFAULT 'USER' NOT NULL,
  is_enabled VARCHAR2(8) DEFAULT 'TRUE' NOT NULL,
  granted_at VARCHAR2(64) NOT NULL,
  granted_by_person_id VARCHAR2(128),
  CONSTRAINT ck_famailink_app_role CHECK (app_role IN ('ADMIN', 'USER')),
  CONSTRAINT ck_famailink_app_enabled CHECK (is_enabled IN ('TRUE', 'FALSE'))
);

-- REVIEW CANDIDATES FIRST. Family membership/tagging alone does not establish app usage.
-- Only enabled local accounts with prior Famailink activity, accepted Famailink invites,
-- Famailink preferences, or existing admin status are proposed for grandfathering.
SELECT u.person_id, u.username, u.role
FROM user_access u
WHERE LOWER(TRIM(NVL(u.local_access, 'TRUE'))) IN ('y','yes','true','1')
  AND LOWER(TRIM(NVL(u.is_enabled, 'TRUE'))) IN ('y','yes','true','1')
  AND TRIM(u.password_hash) IS NOT NULL
  AND (UPPER(TRIM(u.role)) = 'ADMIN'
    OR EXISTS (SELECT 1 FROM invites i WHERE TRIM(i.person_id) = TRIM(u.person_id) AND i.family_group_key = 'famailink' AND i.status = 'accepted')
    OR EXISTS (SELECT 1 FROM share_threads t WHERE t.created_by_person_id = u.person_id AND t.family_group_key = 'famailink-person')
    OR EXISTS (SELECT 1 FROM share_posts p WHERE p.author_person_id = u.person_id AND p.family_group_key = 'famailink-person')
    OR EXISTS (SELECT 1 FROM share_post_comments c WHERE c.author_person_id = u.person_id AND c.family_group_key = 'famailink-person')
    OR EXISTS (SELECT 1 FROM share_conversation_members cm INNER JOIN share_threads t ON t.thread_id = cm.thread_id
      WHERE cm.person_id = u.person_id AND t.family_group_key = 'famailink-person' AND TRIM(cm.last_read_at) IS NOT NULL)
    OR EXISTS (SELECT 1 FROM profile_visibility_map v WHERE v.viewer_person_id = u.person_id)
    OR EXISTS (SELECT 1 FROM owner_share_default_rules r WHERE r.owner_person_id = u.person_id)
    OR EXISTS (SELECT 1 FROM owner_share_person_exceptions e WHERE e.owner_person_id = u.person_id)
    OR EXISTS (SELECT 1 FROM subscription_default_rules r WHERE r.viewer_person_id = u.person_id)
    OR EXISTS (SELECT 1 FROM subscription_person_exceptions e WHERE e.viewer_person_id = u.person_id))
ORDER BY u.person_id;

-- After approving the exact candidate list, provision approved IDs using the app's
-- wallet/connection pattern and bound person IDs. Do not execute an unreviewed broad grant.
-- Example for EACH approved person (bound parameters; role verified against reviewed list):
-- MERGE INTO famailink_app_access a USING (SELECT :personId person_id FROM dual) s
-- ON (a.person_id = s.person_id) WHEN NOT MATCHED THEN
-- INSERT (person_id, app_role, is_enabled, granted_at, granted_by_person_id)
-- VALUES (:personId, :appRole, 'TRUE', :grantedAt, :reviewingAdminPersonId);
-- COMMIT;
-- Verify at least one intended active admin before deploying. Preserve existing rows on reruns.
