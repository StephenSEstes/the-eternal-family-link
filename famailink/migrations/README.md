# Photo Memories places rollout

The [places migration](2026-12-25-memory-places.sql) is additive. Before promotion, use the app connection in `lib/oci/client.ts` to check for the nullable `FAMAILINK_PHOTO_REVIEWS.DETAILS_JSON` column and the `FAMAILINK_LANDMARK_BUDGET` table. Apply only missing statements once. Check the JSON constraint and the single counter row with ID 1. Never reset an existing counter. Original photos and prior review rows require no changes.

Landmark recognition defaults to off. To enable it, use a dedicated server-only `FAMAILINK_GOOGLE_VISION_KEY` restricted to the Cloud Vision API in the intended project. Do not reuse sign-in or Drive credentials. Confirm the project’s [pricing and usage](https://cloud.google.com/vision/pricing) first. Famailink limits its own [landmark requests](https://cloud.google.com/vision/docs/detecting-landmarks) to 900 per UTC month across all instances sharing this database. Other clients and services can still incur charges. Remove the variable and redeploy to disable Google. No external lookup is required for GPS location, camera information or family context.

The server bundles `lib/media/cities.tsv.gz`, derived from [GeoNames cities5000](https://download.geonames.org/export/dump/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). From `famailink`, run `node migrations/prepare-memory-cities.mjs path/to/cities5000.zip` to refresh the filtered names, country and region codes and city centers. The nearest city within 20 km is only an approximation. Verify the file is in the deployed API trace.

On a deployed candidate, use isolated test members and disposable photos. Check no metadata, a known local date near midnight, city suggestion, unchanged bytes, manual corrections, omitted photographer, selective reply use, confirmed save, second-member readback, stale edit and denial outside the conversation. If configured, test a public landmark sample with opt-in. Check that the Google counter moves once and stays unchanged without opt-in or with a face. Clean up only the disposable rows and objects. Leave monthly counters intact. Roll back by restoring the previous app and retaining both schema additions.

# Coming suggestions rollout

[2026-12-23-suggestions.sql](2026-12-23-suggestions.sql) was applied to production on 2026-12-23. Verified five columns, eight validated constraints and three valid indexes including the primary key. No backfill was needed. The app never creates the table at runtime. The steps below cover a new schema.

1. Before promotion, use the application connection in `lib/oci/client.ts` to confirm the target schema, the `people.person_id` key and any existing suggestion objects. Apply the new table and two indexes in order. Oracle commits each DDL statement independently. If partly provisioned, verify definitions first and create only missing objects.
2. Verify the primary key, author foreign key, category and text constraints, both indexes and the five columns against the [schema notes](../../docs/data-schema.md). Confirm the new app can query the table before promotion.
3. On a deployed candidate use disposable members and an administrator. Check sign-in, creation, an identical retry, a second member's empty history, administrator visibility and restricted access after demotion. Confirm no family notifications or posts. Clean up only identified test rows.
4. To roll back, restore the previous app and retain the table and its submissions.

# Home rollout

Applied [2026-12-20-home.sql](2026-12-20-home.sql) to production on 2026-12-20. Verified the table, constraints and index. No backfill was needed. Group posts use current membership. Birthdays, household dates and subscriptions stay in their existing tables. The steps below describe first-time rollout in a new schema.

1. At release, use the Famailink application connection and wallet handling from `lib/oci/client.ts`. Check the application schema, the parent keys on `share_threads` and `people`, and any existing Home objects before running the migration.
2. Apply the table and index statements in order. Each Oracle DDL statement commits independently. If partially provisioned, inspect columns, constraints and index definitions and apply only missing statements. Keep existing records.
3. Confirm the primary key, both foreign keys, kind constraint and group/date index are enabled and valid. Verify Home reads in the deployed candidate before promotion. Use a disposable group to verify event and announcement creation, an identical retry, and rejection for nonmembers and removed members. Check ordinary login, conversation notification login, permitted milestones, subscription changes and mobile layout.
4. For rollback, restore the previous application version and leave Home records intact.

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

Operational runner: `node --conditions=react-server famailink/migrations/release-access.mjs <inspect|migrate|verify|storage|retire-grants> <absolute-evidence-directory>` from the repository root. Pull both verified production environments to their ignored `.vercel/access-release.production.env` files first. The runner uses Next.js environment parsing and the app's wallet/client code; storage uses the existing OCI auth provider. It refuses an unreviewed candidate change or an existing schema rather than dropping/recreating tables. Evidence is stored outside Git. The migration was applied once; do not rerun `migrate` or overwrite the original `inspect` baseline. `verify` checks shared-table fingerprints, reviewed grants, and enabled constraints. `retire-grants` checks the reviewed bucket and retires only recognized application-owned broad read grants; unknown grants require review.

Deployed validator (mutates isolated fixtures and cleans them afterward): `node --conditions=react-server famailink/migrations/validate-deployed-access.mjs <famailink-https-deployment-url> <efl-https-deployment-url> <absolute-evidence-directory>`. Requires Node 24, the authenticated Vercel CLI, correctly linked project directories, and the ignored production environment files above. It uses disposable credentials, sends no invitation email, and saves only nonsecret results/fixture identifiers outside Git. Generated request/cookie files are temporary and removed during successful cleanup. Inspect the cleanup result before releasing; a failed cleanup requires exact fixture remediation using the saved manifest. A deployment must be READY and serve the expected JSON guard; Vercel's building page is not a passing health check.

Completed release: 47 deployed checks passed before promotion; four temporary people, two groups, and one uploaded image asset (original plus thumbnail) were removed. Shared data fingerprints remained unchanged, all 11 access constraints were enabled, and the three approved grants remained. Production builds are Famailink `dpl_5jrdHRysPEeJUkCsfUfxMCgSnih2` and EFL `dpl_BcC4CHRtpAbTpFtXdX8L1r9SZUBm`, from runtime source `84af1cb`. Storage remained private with no active broad links before/after promotion; a real expired object link was denied while its object still existed. See `docs/change-summary.md` for full results and device/video/performance follow-ups. Evidence: `C:/Users/steph/.codex/access-reviews/release-2026-12-12`.
