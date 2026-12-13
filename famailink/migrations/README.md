# Access-control rollout

`2026-12-12-access.sql` was applied during the authorized 2026-12-12 release: two tables, one index, and three grants (two admins). The four review rows represented three distinct people; shared legacy duplicates remain unchanged. Do not deploy the dependent code before provisioning the schema and reviewing app grants.

1. Use the same OCI wallet decoding and connection assumptions as `src/lib/oci/tables.ts` for any direct database runner. Do not invent a separate wallet extractor.
2. Back up affected schema metadata and existing access/invite records. Review the candidate SELECT against the current database. It proposes enabled local users with Famailink activity/preferences/accepted invites plus current admins. Review passive readers and any known users without recorded activity; add only explicitly approved person IDs. A tag or group membership by itself is not app consent.
3. Apply the two CREATE TABLE statements and index once. Oracle DDL commits independently. Review existing objects if a rerun reports they exist; do not drop/recreate them.
4. Provision only approved candidate IDs using the parameterized MERGE template. Verify intended admin identity/role and at least one enabled admin before deployment. Do not overwrite disabled grants on reruns. `famailink_app_access` controls Famailink only; shared `user_access` credentials are preserved.
5. Deploy the included EFL isolation change alongside Famailink; inventory existing OCI PARs and public bucket policy. Expire/revoke the affected old grants with explicit release authorization. Do not revoke unrelated grants blindly or assume a code deployment recalls downloaded files.
6. Deploy after Steve's release choice. Validate with disposable deployed accounts/groups: new and existing-account invite acceptance; replay/expired/cross-app tokens; disabling app access with an existing cookie; owner transfer/leave/removal; parent/topic revocation; mute and block delivery; outsider/removed-member/tagged-person photo listings and object URLs; source archive/deletion; and a permitted member viewing thumbnails/originals.
7. Measure deployed auth/image latency and test video range requests after URL expiry. Keep node/database failures fail-closed. Approval state, group membership, and blocking must never be cached across requests.

Local regression tests use Node's built-in SQLite (Node 22.13+; validated on Node 24.12) for row predicates and transaction rollback, adapting Oracle-specific syntax where needed. They do not validate OCI permissions, Oracle lock scheduling, or the real deployed wallet/schema. Lint/type/build checks and the deployed checks above remain required. No localhost/manual UI gate is used.

Rollback should favor a forward fix. Reverting application code restores the reviewed privacy weaknesses. The migration does not delete family data or alter existing passwords; retain access/block records rather than dropping them during rollback.

Regression commands (after installing both apps' development dependencies):

- Famailink: `npm test --prefix famailink -- --no-cache`
- Legacy isolation: `node famailink/node_modules/vitest/vitest.mjs run --config vitest.access.config.mjs`
- Run each app's lint and build; run type checks after the corresponding build (Next regenerates `.next/types`).

The 2026-12-12 read-only review returned four rows for three distinct people. The local review artifact is `C:/Users/steph/.codex/access-reviews/famailink-2026-12-12-candidates.json`; it is deliberately not a checked-in credential/user directory or an executable grant. Re-run the candidate SELECT before a later release and review differences. Read-only OCI media validation found 99 assets, with one Famailink asset excluded by EFL's new predicate. The initial read-only checks did not alter rows; the separately authorized migration subsequently applied successfully. Storage preflight found a private bucket with 290 historical PARs, all expired.

Operational runner: `node --conditions=react-server famailink/migrations/release-access.mjs <inspect|migrate|storage|retire-grants> <absolute-evidence-directory>` from the repository root. Pull both verified production environments to their ignored `.vercel/access-release.production.env` files first. The runner uses Next.js environment parsing and the app's wallet/client code; storage uses the existing OCI auth provider. It refuses an unreviewed candidate change or an existing schema rather than dropping/recreating tables. Evidence is stored outside Git. The migration was applied once; do not rerun `migrate`.
