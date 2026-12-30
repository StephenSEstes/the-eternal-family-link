# Change History (Alias)

## 2026-12-30 · Home unread messages
- Show permitted message photos on Home and continue to the next unread conversation after returning. See `docs/change-summary.md`.

## 2026-12-30 · Full calendar view
- Open Calendar in place of the Home card and return to that card. See `docs/change-summary.md`.

## 2026-12-30 · Calendar and announcements
- One Add flow, navigable calendar, event announcements, optional responses, Home reminders and discussion. See `docs/change-summary.md`.

## 2026-12-30 · Home briefing and preferences
- Replace calendar advice with verified highlights. Keep the calendar behind its existing actions and move Home personalization to Settings. See `docs/change-summary.md`.

## 2026-12-30 · Home calendar and Play
- Keep calendar highlights in rotation, add an optional full view, and offer short family quizzes with targeted photo invitations. See `docs/change-summary.md`.

## 2026-12-30 · Personalized Home
- Added opt-in, category-only OpenAI recommendations and moved the standing writing prompt into Reflect. See `docs/change-summary.md` and `designchoices.md`.

## 2026-12-30 · Universal photo viewer and editor
- Unified photo details and editing across Share, Memories, Profile and collections. See `docs/change-summary.md` for scope and checks.

## 2026-12-30 · Share matching and photo review
- Separate new measurements from reference lookups, reduce concurrent reads and expose stories while editing. [Checks](docs/change-summary.md).

## 2026-12-29 · Photo sharing, recognition and collections
- Apply photo preferences, reuse encrypted confirmed faces and link collections to their original sources. [Release details and checks](docs/change-summary.md).

## 2026-12-29 · Private photo recognition
- Reuse encrypted face data from confirmed private tags and resolve competing names independently of photo order. [Design and checks](docs/change-summary.md).

## 2026-12-29 · First-load performance
- Limit stalled Oracle connections and retry before application work starts. [Reproduction and verification](docs/change-summary.md).

## 2026-12-29 · Share recipients
- Show who can read each conversation in Share. [Changes and verification](docs/change-summary.md).

## 2026-12-29 · Share performance
- Removed unnecessary waits when reopening conversations and added deployed DM timing checks. [Release details](docs/change-summary.md).

## 2026-12-29 · Share
Unified the Share inbox and recipient picker, including unread review and combinations of family relationships. [Release details](docs/change-summary.md).

## 2026-12-29 • Password-free first invitations
Invite relatives using short-lived email links, verified passkeys and a guide to private messaging. [Details](docs/change-summary.md).

## 2026-12-29 • Built-in face comparison
Oracle detects faces and Famailink compares them against reviewed photos. [Release notes and checks](docs/change-summary.md).

## 2026-12-29 • Share message alerts
Request prompt delivery and a fresh alert for each message while respecting phone settings. [Change and verification](docs/change-summary.md#2026-12-29--share-message-alerts).

## 2026-12-29 • Famailink quick photos
Private capture in Memories and Family Tree, optional face review and separate Share copies. [Release and verification](docs/change-summary.md).

## 2026-12-29 • Famailink photos
Added private device photos with optional captions and cleaned up photo labels in Share. [Release details](docs/change-summary.md).

## 2026-12-29 • Famailink AI
Connected the welcome pilot directly to OpenAI with retention notices and separate content choices. [Release details](docs/change-summary.md).

## 2026-12-29 • Famailink
Added a resettable personal welcome and private photo memories for enrolled members. [Release details](docs/change-summary.md).

This file is a quick release-log entry point.

- Canonical release notes: `docs/change-summary.md`
- Keep this file updated in each deploy cycle with a short pointer to the newest entry.

## Latest

- December 29, 2026 · [Famailink Release 1A](docs/change-summary.md#famailink-release-1a) brings Home, private chats, group topics, attachment replies and tutorial settings closer to the prototype. See [verification and assumptions](docs/famailink-release-1a.md).

- December 28, 2026 · [Famailink Release 1](docs/change-summary.md#famailink-release-1) is live. [Production checks and assumptions](docs/famailink-release-1.md) include all 60 repeats and the Home and Tree timing flags.

- 2026-12-28 (live, `ad843b0`) — Connected Home, Share and searchable Memories under existing permissions. Life Stories deferred. All 60 repeat visits were below 500 ms. Home and Tree flagged against the unchanged benchmark. See [release checks and matched control](docs/change-summary.md#famailink-connected-local).

- 2026-12-28 (live, `aaeb7c8`) — Famailink Phase 0B passed all 60 repeat visits under 500 ms. Steve approved the benchmark as the release baseline. Home, Share and Family Tree p95 reached 357, 359 and 354 ms. See [performance changes and regular regression checks](docs/change-summary.md#famailink-navigation-0b).

- 2026-12-28 (live, `f34b9dc`) — Famailink Phase 0A moves database setup out of signed-in requests and reduces navigation reads. Median repeat circuit time fell from 3.34 s to 2.98 s. See [verification and rollback](docs/change-summary.md#famailink-navigation-20261228).

- 2026-12-27 (live, `786b863`) — Famailink Settings, Access & Sharing and optional guided tutorials. Verified the staged and live deployment and removed disposable test records. See [release checks](docs/change-summary.md#famailink-settings-20261227).

- 2026-12-27 (live, `ba2b079`) — Verified the passkey email fix on Oracle, including independent retry and duplicate prevention. See [production checks](docs/change-summary.md#2026-12-27-famailink-passkey-notification-fix-live).

- 2026-12-26 — Recovered both passkey notices once and corrected the Oracle claim parameter. See [incident and verification](docs/change-summary.md#famailink-notice-bind-20261226).

- 2026-12-26 (live, `7f75a66`) — Deployed the single-use first passkey invitation and separate registration notices. Verified 299 tests and production access checks. No email sent. See [verification and rollback](docs/change-summary.md#famailink-first-key-20261226).

- 2026-12-26 (live, `fca2298`) — Preserved spaced usernames during invitation activation and enabled optional passkeys for one pilot member. Verified signed-out production behavior. Invitation held for approval and device trial pending. See [pilot notes](docs/change-summary.md#famailink-passkey-pilot-20261226).

- 2026-12-26 (live, `c8144d6`) — Deployed combined landmark review. Radcliffe Camera ranked first with sample GPS and family context. Verified mobile comparison, access boundaries and confirmed readback. See [Oxford production checks](docs/change-summary.md#famailink-landmark-review-20261225).

- 2026-12-25 (live, `a6dc7c5`) — Verified Photo Memories details, Share context and access controls. Configured Vision-only production key and verified consent and face checks. Landmark recognition awaits Google billing and retest. See [scope and checks](docs/change-summary.md#famailink-photo-places-20261225).

- 2026-12-25 (live, `93c9e49`) — Famailink phone tree, invitations and welcome, family administration, seven-day objections, confirmed deaths, succession and private Share suggestions. Verified the migration, corrected Tree rendering and checked the production alias with disposable accounts. See [scope and verification](docs/change-summary.md#famailink-tree-20261225).

- 2026-12-24 (live) — Famailink Vision limits and Settings approvals deployed in `2250279`. Oracle monthly alerts are active. See [release checks](docs/change-summary.md).

- 2026-12-24 (live) — Released [Photo Memories and subscriber announcements](https://famailink-mvp.vercel.app/) in `fc13291`. Verified manual face tagging and recipient privacy. Oracle Vision rejected automatic analysis at its service limit. See [release checks and follow-up](docs/change-summary.md).

- 2026-12-24 (live) — Released [Famailink Share](https://famailink-mvp.vercel.app/conversations) and Settings under the Home initials. Final build `a8d2fc1` includes local timestamp and Oracle connection corrections. Verified two signed-in sessions and removed the temporary test data. See [checks and remaining phone validation](docs/change-summary.md).

- 2026-12-23 (live) — Applied the Oracle suggestions migration and promoted Famailink `0d56ee7`. Coming lists AI history builder exports and accepts private ideas and improvements. All 17 live checks passed. See [release checks and migration](docs/change-summary.md).

- 2026-12-23 (live) — Promoted Famailink `0f38661` with Home, Share, Family Tree, Coming, settings under initials, Install Famailink and admin-only WhatsApp import. All 35 live checks passed. No family history imported. See [release checks](docs/change-summary.md) and [pilot limits](famailink/README.md).

- 2026-12-22 (live) — Promoted Famailink `48b6815`. Home birthdays show a permitted photo and a named family connection. Verified all three upcoming cards. See [release evidence](docs/change-summary.md).

- 2026-12-22 (live) — Promoted Famailink `0695aed`. Tree navigation follows recorded family connections. Gender remains visible and Vitals default to shared with connected family. All 29 live checks passed. See [release evidence](docs/change-summary.md).

- 2026-12-20 (live) — Applied the Home migration and promoted Famailink `ba292c6`. Sign-in now opens Home. All 28 live checks passed on the final run. See [release evidence](docs/change-summary.md).

- 2026-12-20 (live) — Promoted Famailink `2ef5009` with mixed albums, video capture, progress and retry. Passed 27 candidate and 10 live checks. See [change summary](docs/change-summary.md).

- 2026-12-13 (live): Promoted Famailink runtime `b61a370` to production after 45 candidate checks. Seven production checks passed. Android retest instructions are in Camera and alerts. See [release evidence](docs/change-summary.md) and [storage follow-up](docs/famailink-upload-release.md).

- 2026-12-13 (release authorized): Preparing Famailink camera, direct upload and interaction feedback for production. Regional lifecycle service permission and the one-day staging cleanup rule applied and verified. See the camera and large-photo entry in `docs/change-summary.md`.

- 2026-12-13 (local, not deployed): Repaired photo-only Camera input and large-original transport with scoped direct storage writes, progress, integrity checks and duplicate-safe publication. Live 13.8 MB storage and Oracle concurrent/replay checks passed; staging lifecycle dry-run prepared. Deployed Android validation/release approval pending. See `docs/change-summary.md` and `docs/famailink-upload-release.md`.

- 2026-12-13 (local, not deployed): Added immediate interaction feedback, loading/slow/success/error states, confirmed sends without redundant reads, route-navigation feedback, and truthful reset/push status. Recorded responsiveness as a design requirement. Full Famailink suite (88 tests), lint, standalone type check, and production build pass; deployed Android verification pending release approval. See `docs/change-summary.md`.

- 2026-12-13 (validation in progress): Tested deployed mobile photo/push paths; reproduced oversized-upload rejection, misleading push on/off state, the reset-success error flash, and a POST sign-out redirect error. Android background push/tap-through passed after enabling Chrome notifications in Android settings; mute suppression passed server checks. Separate photo-path confirmation and alerts-off testing continue in the retained test conversation. No application code change. See `docs/change-summary.md`.
- 2026-12-12 (task closeout): Marked the access-control repair TODO complete with Steve's confirmation. Documentation only; see `docs/change-summary.md`.

- 2026-12-12 (deployed): Released Famailink access controls and EFL private-media isolation from `84af1cb`. Applied the approved migration for three distinct people (two admins), preserving shared data. All 47 deployed checks passed and fixtures were removed; the bucket is private, historical broad grants are expired, and image expiry was verified. Both production URLs serve the tested builds. See `docs/change-summary.md` and `famailink/migrations/README.md` for deployment IDs, checks, and remaining device/performance follow-ups.
- 2026-11-22: Fixed Famailink Share idle thread reloads, destructive incomplete photo-detail saves, and invalid thumbnail references. See `docs/change-summary.md`.
- 2026-07-30: Fixed tenant-aware login redirects so Meldrum-Clark users like Ezra land on the `meldrumclark` sign-in context instead of the default `snowestes` context. See `docs/change-summary.md`.
- 2026-07-30: Fixed the Famailink `/tree` self person-details modal so your own profile opens from local always-available settings instead of blocking on a person-settings API request. See `docs/change-summary.md`.
- 2026-07-29: Updated Famailink Share image posts to show tagged people's names below the photo, with an `Add media details` prompt for untagged media. See `docs/change-summary.md`.
- 2026-06-17: Made the Famailink Share `+` composer control mobile-aware with Camera, Photo Library, and Files choices while preserving the existing media upload path. See `docs/change-summary.md`.
- 2026-06-16: Extended Famailink Share image tagging to save title, date, and description on canonical `MediaAssets` so tagged images render with metadata in person media views. See `docs/change-summary.md`.
- 2026-06-16: Added low-distraction people tagging for Famailink Share image posts, saving database-person links through canonical `media_links` rows. See `docs/change-summary.md`.
- 2026-06-15: Confirmed Famailink Share image uploads store full-resolution originals plus generated thumbnails, removed visible file-name/attachment copy from image posts, and added thumbnails to thread-list rows. See `docs/change-summary.md`.
- 2026-06-14: Updated Famailink Share thread bubbles so messages/comments from the signed-in user align right and other people's messages align left. See `docs/change-summary.md`.
- 2026-06-14: Moved the Famailink Share thread composer below previous comments/posts, simplified media attach to a `+` button, and added author-only post/comment delete controls. See `docs/change-summary.md`.
- 2026-06-14: Condensed Famailink Share thread rows to one line with activity preview, timestamp, and right-aligned thread name. See `docs/change-summary.md`.
- 2026-06-14: Updated Famailink Share thread rows so the full row opens the thread and rows show an unread/latest activity preview with topic and last-activity date in fine print. See `docs/change-summary.md`.
- 2026-06-14: Added Famailink Share management controls to rename Groups, rename threads, and delete/archive threads from the active list. See `docs/change-summary.md`.
- 2026-06-07: Added compact member chips beside the selected Famailink Share group name on the conversations screen. See `docs/change-summary.md`.
- 2026-05-18: Added canonical media-backed Famailink Share posts with camera/file attach, archived originals, image thumbnails, attachment cards, and existing post-comment reuse. See `docs/change-summary.md`.
- 2026-04-30: Added colored participant chips to selected Famailink Share conversations and reused those member colors for message/comment bubbles to match the EFL Shares thread identity treatment. See `docs/change-summary.md`.
- 2026-04-29: Changed Famailink Share into a single-level texting-style navigator so it shows only Groups, then conversations, then the selected thread, with back navigation stepping thread -> conversations -> groups. See `docs/change-summary.md`.
- 2026-04-24: Reworked the Famailink communication screen into a Share-first inbox with recent/unread Group ordering, an `Add Group` modal entry point, and conversation open behavior that jumps to the unread boundary. See `docs/change-summary.md`.
- 2026-04-23: Reworked Famailink Group creation into a text-style `New Message` composer with removable recipient chips, side-aware relationship adds, optional advanced fields, and exact-member-set Group reuse on send. See `docs/change-summary.md`.
- 2026-04-22: Made Famailink Group creation easier with relationship preset member selection, optional descriptions, individual member add/remove, and member-specific group display names. See `docs/change-summary.md`.
- 2026-04-22: Updated Famailink Conversations to use user-facing Groups with descriptions, duplicate member-set prevention, member-only visibility, owner soft-delete/archive, and group-access documentation. See `docs/change-summary.md`.
- 2026-04-22: Added the Famailink person-based Conversations MVP using EFL Shares concepts with member-based access, named conversations, text posts, comments, read state, and person-modal conversation summaries. See `docs/change-summary.md`.
- 2026-04-21: Disabled the destructive hard-cutover apply mode; the reset script is now dry-run only and the npm apply shortcut was removed. See `docs/change-summary.md`.
- 2026-04-21: Removed the last legacy media metadata read fallback and expanded the hard-cutover reset dry-run/apply script to cover current Shares group and conversation tables. See `docs/change-summary.md`.
- 2026-04-21: Removed disconnected tree/share declarations so the root build no longer reports unused-variable warnings. See `docs/change-summary.md`.
- 2026-04-21: Fixed the root Vercel build scope so `efl2/` and `famailink/` are checked by their own package builds instead of by the root app's `@/* -> ./src/*` alias. See `docs/change-summary.md`.
- 2026-04-19: Added Famailink person detail tabs for Vitals and Media, server-gated by visibility scope before serialization, with Stories and Conversations left as MVP shells. See `docs/change-summary.md`.
- 2026-04-19: Clarified Famailink person modal sharing readback so it describes what you share with the selected person, not what they share with you. See `docs/change-summary.md`.
- 2026-04-19: Optimized Famailink `/tree` person modal settings so opening and saving a person uses targeted person-settings rows, updates local readback, and avoids a full tree route refresh. See `docs/change-summary.md`.
- 2026-04-19: Clarified Famailink person modal Default/Custom settings with a single segmented control per row and changed modal saves to use one request/recompute when both update and sharing settings change. See `docs/change-summary.md`.
- 2026-04-18: Added a repeatable Famailink production validation command plus runbook coverage for route health, authenticated catalog/preview/recompute checks, and optional reversible exception write/restore validation. See `docs/change-summary.md`.
- 2026-04-18: Fixed Famailink `/tree` focus chips so `Siblings` changes the tree pane to the sibling generation and `Parents` centers the parent household generation instead of only filtering the side list. See `docs/change-summary.md`.
- 2026-04-18: Tightened Famailink `/tree` focused map layout with smaller tiles, adaptive child/sibling spacing, and automatic fit scaling so wider child rows are more likely to fit in the pane. See `docs/change-summary.md`.
- 2026-04-18: Reworked Famailink `/tree` toward EFL-style focused navigation with animated recentering, touching spouse household tiles, SVG parent-child lines, and no selected-person grandchild rendering. See `docs/change-summary.md`.
- 2026-04-18: Removed the Famailink `/tree` In-laws switch so selected-person navigation owns tree context while supported one-hop in-law buckets remain available by default. See `docs/change-summary.md`.
- 2026-04-17: Expanded Famailink sibling-in-law descendant derivation so sibling-in-law views can show children linked through either spouse and child-spouse household links when direct rows exist. See `docs/change-summary.md`.
- 2026-04-17: Expanded Famailink sibling-in-law derivation so selecting a parent-in-law can show sibling-in-law spouses and children when direct relationship rows exist. See `docs/change-summary.md`.
- 2026-04-17: Updated Famailink `/tree` selection behavior so the selected person's generation is centered, parents render above, children/child households render below, and grandchildren stop at one generation. See `docs/change-summary.md`.
- 2026-04-17: Updated Famailink `/tree` to use EFL-style image avatars, smaller person tiles, focus-panel-driven tree contexts, and birth-date child ordering. See `docs/change-summary.md`.
- 2026-04-15: Fixed the Famailink household tree model so duplicate source/synthetic household identities collapse to one visual household and children with their own households nest under parent households instead of rendering as loose duplicate child cards. See `docs/change-summary.md`.
- 2026-04-15: Reworked Famailink `/tree` into a household-first graph prototype with household rows, centered children, household-to-child connector lines, search/focus/zoom navigation, and default-collapsed `/rules-tree` generations. See `docs/change-summary.md`.
- 2026-04-14: Added `Grandparents-In-Law` as a real supported Famailink relationship category across derivation, defaults, the rules tree, and tree grouping, replacing the earlier placeholder-only treatment. See `docs/change-summary.md`.
- 2026-04-14: Reworked Famailink `/rules-tree` into a more EFL-like generational tree, with grandparents above parents, children above grandchildren, your generation centered, cooler tree-style visuals, and modal editing retained for each relationship group. See `docs/change-summary.md`.
- 2026-04-14: Tightened Famailink tree/preferences wording so graph-wide counts are explicit, pending derived states are named clearly, and the MVP reads less like an internal diagnostic surface. See `docs/change-summary.md`.
- 2026-04-13: Fixed Famailink OCI family reads so valid `people` and `relationships` rows load again; tree/catalog no longer drop all relatives because of Oracle empty-string filter semantics. See `docs/change-summary.md`.
- 2026-04-13: Famailink preference saves now run recompute immediately, so `/tree` reflects saved subscription/share changes without a separate manual recompute step. Also clarified the sharing-side labels. See `docs/change-summary.md`.
- 2026-04-13: Tree lab now reads the persisted Famailink recompute state and shows saved subscription/share outcomes directly on tree cards, plus the latest recompute summary. See `docs/change-summary.md`.
- 2026-04-12: Reworked Famailink defaults so each relationship category is edited once, with a single side selection for side-specific relationships instead of overlapping `both` / `maternal` / `paternal` rows. See `docs/change-summary.md`.
- 2026-04-12: Fixed Famailink local login against OCI so populated `user_access.password_hash` rows are recognized correctly under Oracle semantics. See `docs/change-summary.md`.
- 2026-04-12: Added Famailink recompute/status with persisted derived subscription and visibility/share maps, plus `/api/access/recompute` and `/api/access/recompute/status`. See `docs/change-summary.md`.
- 2026-04-12: Extended `famailink/` with a protected preferences page, direct OCI-backed subscription/share default and person-exception APIs, and a live preview panel that keeps tree visibility separate from notifications and content sharing. See `docs/change-summary.md`.
- 2026-04-11: Started the clean `famailink/` app track with local login only, signed-cookie session, OCI-backed people/relationship reads, and a first tree-lab page grouped by relationship buckets. Also fixed `scripts/oci-db-preflight.cjs` so it loads local env files and can verify OCI connectivity directly. See `docs/change-summary.md`.
- 2026-04-08: Rolled production back to pre-Unit-1 deployment and started an isolated Unit 1 greenfield app (`efl2/`) with only login/session + subscription/share preferences + preview/resync APIs. See `docs/change-summary.md`.
- 2026-04-08: Added Unit 1 isolated access-policy lab with `/u1` admin UI, `/api/u1/access/*` endpoints, Unit 1 compatibility tables/indexes, recompute job/run + derived map pipeline, and access preview/status flows. See `docs/change-summary.md`.
- 2026-04-06: Added fullscreen image lightbox behavior across person, household, media-library, and shares image surfaces so click-to-open now supports maximize view, zoom controls, and previous/next navigation where applicable. See `docs/change-summary.md`.
- 2026-04-05: Fixed Shares `New Conversation` modal stacking so it opens above the thread modal (higher z-index). See `docs/change-summary.md`.
- 2026-04-05: Shares now uses separate modals for conversation list vs conversation content (posting/comments move to the conversation modal opened from a selected conversation). See `docs/change-summary.md`.
- 2026-04-05: Opening a share group now shows conversation list only; conversation content loads only after explicit selection (no auto-open default conversation). See `docs/change-summary.md`.
- 2026-04-05: Started people-first Shares Phase 9.1: thread inbox/listing and thread resolution now use membership-first lookup across family groups instead of active-family-group-first gating. See `docs/change-summary.md`.
- 2026-04-05: Fixed header Help button icon rendering so it displays a visible question mark (not a dot). See `docs/change-summary.md`.
- 2026-04-05: Fixed Shares comment posting so the UI stays in the active conversation (no jump back to whole-family/general after comment submit). See `docs/change-summary.md`.
- 2026-04-05: Share groups now contain distinct conversation topics with per-conversation unread/read state, required-title conversation creation, conversation-scoped posts/uploads/comments, and person-modal linked conversation visibility. Header actions were also relocated: Help is a `?` beside user initials, Admin moved into the initials popout, and top-nav duplicate Sign out was removed. See `docs/change-summary.md`.
- 2026-04-04: Share is now thread-first: quick-audience picker removed, default audience threads auto-seeded into the list, unread badges shown on the right, Create New Group uses search chips with audience seeding, and chat bubbles align right for `You` and left for others. See `docs/change-summary.md`.
- 2026-04-04: Share UX now uses modal thread viewing and modal `Create New Group`; nav/home label is `Share`, and thread message bubbles are color-coded by member. See `docs/change-summary.md`.
- 2026-04-04: Shares now stores custom groups as normalized entities (`share_groups`, `share_group_members`) linked from threads by `group_id`, and `household` audience is now presented/resolved as `Immediate Family`. See `docs/change-summary.md`.
- 2026-04-04: Shares thread UX now opens by selection (no `Open Thread` button), shows thread members at the top, and supports custom groups with duplicate-member-set prevention. See `docs/change-summary.md`.
- 2026-04-04: Retired legacy media/share compatibility reads and added hard-cutover reset tooling (`content:reset:hard-cutover`) for test-only data cleanup. See `docs/change-summary.md`.
- 2026-04-04: Shares media upload now uses canonical person attribute/media association writes for tagged people (no migration/backfill needed for current test-only data). See `docs/change-summary.md`.
- 2026-04-04: Started Family Shares hardening (Phase 5): cross-family thread/post/comment/read resolution now checks all accessible family groups, and thread list aggregates across accessible groups. See `docs/change-summary.md`.
- 2026-04-04: Added Family Shares foundation (`/shares`) with audience-based threads, media/text posts, threaded post comments, push-subscription endpoints, and notification outbox dispatch scaffold; Home and header nav now include Shares. See `docs/change-summary.md`.
- 2026-03-30: Added robust threaded media comments in the Media modal (`Comments` tab) with top-level/reply threads, author/admin edit-delete controls, and OCI-backed `media_comments` persistence. See `docs/change-summary.md`.
- 2026-03-30: Media tab now allows unlimited rows on mobile (single-scroll list with desktop paging unchanged). See `docs/change-summary.md`.
- 2026-03-30: Header `Help` now opens in a separate window (with safe fallback to new tab/current route if popups are blocked), including the mobile nav-select path. See `docs/change-summary.md`.
- 2026-03-30: Added deterministic Help playbooks, dynamic Help action links, Help UI action buttons, and profile deep-link launch for add-media/add-attribute flows. See `docs/change-summary.md`.
- 2026-03-29: Fixed Home birthdays range filtering so `Today`, `This week`, and `This Month` include all birthdays in the selected range (not just upcoming). See `docs/change-summary.md`.
- 2026-03-29: Added AI face detection and face-save actions to Person modal photo edit (Detect/Load, per-face crop, link/not-family/label-only, debug). See `docs/change-summary.md`.
- 2026-03-29: Added a `Copy to Clipboard` action in the Person modal attribute import guide to copy headers, field rules, allowed types/categories, and sample CSV in one block. See `docs/change-summary.md`.
- 2026-03-29: Added person-attribute CSV import in Person modal Attributes (`Format & Guide` + `Upload Import File`) with tenant-aware type/category guidance and active-person-only import writes. See `docs/change-summary.md`.
- 2026-03-29: Person modal media detail `Linked To` now supports attribute link/unlink (scoped to active person attributes) in addition to people and households. See `docs/change-summary.md`.
- 2026-03-29: Reworked attributes load path to query by `entity_type/entity_id` in SQL (no full-table read), ensured attributes index compatibility, and removed parallel per-attribute media-link fan-out in `/api/t/[tenantKey]/attributes` to reduce `NJS-040` queue timeouts. See `docs/change-summary.md`.
- 2026-03-29: Reduced media-assets compatibility DDL contention hold time by removing retry-sleep loops on `ORA-14411`/`ORA-00054`, addressing `NJS-040` queue timeout pressure on tenant-attributes reads. See `docs/change-summary.md`.
- 2026-03-29: Fixed `attribute_load_failed` 500s caused by concurrent `media_assets` compatibility DDL (`ORA-14411`) by adding transient DDL contention handling in the media-assets compatibility path. See `docs/change-summary.md`.
- 2026-03-29: Added bounded retry for recoverable OCI Oracle transport drops (`NJS-500`/`NJS-521`) at the shared DB connection boundary to reduce transient `/api/t/[tenantKey]/attributes` 500s. See `docs/change-summary.md`.

- 2026-03-27: Added feature-flagged multi-tenant session guard refresh so family switches don’t require re-auth; see `docs/change-summary.md`.
- 2026-03-27: Fixed partial media-modal person-link failures by correcting the `MediaAssets` numeric bind typing, cleaning up failed link attempts, and repairing the broken Brent media links for `media-bedfb9c3`. See `docs/change-summary.md`.
- 2026-03-26: Added an empty `AI` tab to the media modal so the tab strip now reserves a separate AI surface without changing current modal behavior. See `docs/change-summary.md`.
- 2026-03-26: Extended the media modal Metadata tab to show `Media ID`, `Source Provider`, and `Thumbnail Key` from the asset detail payload. See `docs/change-summary.md`.
- 2026-03-26: Changed media paging to three full visible rows per page and split the media modal into `Details` and read-only `Metadata` tabs while keeping `Linked To` on the first tab. See `docs/change-summary.md`.
- 2026-03-26: Unified the media page’s text search and linked-filter entry into one omnibox that supports a committed text-search chip plus person and household filter chips from the same field. See `docs/change-summary.md`.
- 2026-03-26: Aligned the media page header and controls to the People-tab layout pattern and added icons to the `People` and `Households` buttons on the People page. See `docs/change-summary.md`.
- 2026-03-26: Moved `Add Media` back to the `Media Library` header row, added icons to the media-type filters, and regrouped the search, range, and paging controls into the requested stacked layout. See `docs/change-summary.md`.
- 2026-03-26: Compacted the media filter row, hid paging buttons until they can page, renamed `Last 12` to `Prev 12`, and moved `Add Media` into the linked-filter controls as a smaller button. See `docs/change-summary.md`.
- 2026-03-26: Tightened the media-type filter buttons so they share the available width and fit within the screen in the single-row control layout. See `docs/change-summary.md`.
- 2026-03-26: Reflowed the media library controls so the media-type filters sit above the search row and the paging buttons sit next to the visible-range label. See `docs/change-summary.md`.
- 2026-03-26: Reset the media library back to page 1 after a successful media-tab attach save so new uploads appear immediately instead of being hidden on later paged slices. See `docs/change-summary.md`.
- 2026-03-26: Hardened person media upload cleanup so failed uploads no longer leave ghost `mfile-...` attribute references without `MediaAssets`/`MediaLinks`, and repaired the broken `test2` file row from existing OCI objects. See `docs/change-summary.md`.
- 2026-03-25: Hardened auth-gated photo preview delivery so viewer/photo responses no longer use public caching and repaired media rows are no longer hidden behind sticky null object-key cache entries. See `docs/change-summary.md`.
- 2026-03-25: Reworked the media library to use explicit media-type filters and `Last 12` / `Next 12` paging on the canonical created-at order instead of the hidden newest-10 image behavior. See `docs/change-summary.md`.
- 2026-03-25: Consolidated the repo onto `designchoices.md` as the one design document and moved canonical media-level fields onto `MediaAssets`, so media reads/writes now treat asset rows as the source of truth instead of link rows and metadata JSON. See `docs/change-summary.md`.
- 2026-03-25: Limited the default media library view to the 10 newest image items, ordered newest-first by `createdAt`, while leaving explicit search behavior broad. See `docs/change-summary.md`.
- 2026-03-25: Removed `media_metadata` fallback from the active image-delivery path so preview URLs always request the preview variant and OCI-backed image reads use normalized `MediaAssets` object-key columns only. See `docs/change-summary.md`.
- 2026-03-24: Reset the media modal to stored detail and stored analysis/process snapshots only, removing active intelligence, EXIF/status refresh, and face-association actions from the modal UI. See `docs/change-summary.md`.
- 2026-03-24: Added targeted `/intelligence` metadata-overflow diagnostics so failing requests now log which write step overflowed and the top-level JSON key sizes Oracle was asked to persist. See `docs/change-summary.md`.
- 2026-03-24: Stopped persisting `photoIntelligenceDebug` in stored media metadata, so successful `/intelligence` runs no longer overflow `MEDIA_ASSETS.MEDIA_METADATA` because of debug payload size. See `docs/change-summary.md`.
- 2026-03-24: Normalized asset-level storage fields (source/object keys, checksum, dimensions, duration) onto `MediaAssets`, stopped copying asset metadata into `MediaLinks`, and compacted newly written media JSON so the media routes no longer depend on oversized catch-all metadata blobs. See `docs/change-summary.md`.
- 2026-03-24: Fixed the shared media metadata update helper so `intelligence` and `processing-status` routes no longer fail with Oracle `ORA-00932` when no EXIF numeric values are being written. See `docs/change-summary.md`.
- 2026-03-23: Replaced the runtime OCI Vision `analyzeImage` wrapper with a direct signed REST transport while keeping SDK auth/signing/http transport, so valid images no longer depend on the unreliable generated wrapper path and Vision errors can surface real HTTP/status/body details. See `docs/change-summary.md`.
- 2026-03-23: Made media Analysis status and legacy EXIF loading fully on-demand, so media detail open reuses cached status, `Load/Refresh Processing Status` recomputes only when requested, and `Load EXIF` backfills missing EXIF for older image files. See `docs/change-summary.md`.
- 2026-03-23: Moved EXIF collection to the image upload routes, stopped `Generate Suggestions` from reparsing EXIF, and added an `Analysis` tab on the media modal that shows persisted processing status for upload, EXIF, thumbnail, face coordinates, face vectors, and confirmed identities. See `docs/change-summary.md`.
- 2026-03-23: Added a standalone signed OCI Vision direct-test script and `vision:direct:test` package command so failing images can be sent to OCI Vision without the SDK formatter masking the raw HTTP status, response body, or `opc-request-id`. See `docs/change-summary.md`.
- 2026-03-22: Patched the OCI Vision error formatter path so failing Vision requests now preserve the raw OCI response body, service code, and request ID instead of only showing the SDK `toLowerCase` crash. See `docs/change-summary.md`.
- 2026-03-22: Restored `Generate Suggestions` to the last known-good OCI analyze request for face-box generation, kept cropped-face embedding for manual association, and fixed persisted timing/debug fields so reopened media no longer show zeroed route timings. See `docs/change-summary.md`.
- 2026-03-22: Replaced whole-image OCI face embedding on `Generate Suggestions` with face detection only, and now generate person vectors from cropped face regions during manual face association and headshot profile seeding. See `docs/change-summary.md`.
- 2026-03-22: Switched the recognition path to one OCI `FACE_EMBEDDING` call and added timing breakdowns in Vision Debug so slow photos can be diagnosed by source load, Vision, and persistence steps. See `docs/change-summary.md`.
- 2026-03-22: Switched photo intelligence onto the shared OCI-first photo resolver with Drive fallback, so legacy images without `originalObjectKey` can still load source bytes for Vision and manual face association. See `docs/change-summary.md`.
- 2026-03-22: Removed the redundant photo-detail reload after `Generate Suggestions` and manual face association so the media modal applies returned `mediaMetadata` immediately instead of waiting on a second fetch before clearing its loading state. See `docs/change-summary.md`.

- 2026-03-22: Added a manual reviewed face-to-person association flow so detected face crops can be explicitly linked to a selected person and their embedding can be written onto that person’s face profile without relying on automatic recommendations. See `docs/change-summary.md`.
- 2026-03-22: Added a hard timeout to optional OpenAI photo-caption refinement so slow caption requests cannot leave `Generate Suggestions` hanging for minutes before any suggestion is saved. See `docs/change-summary.md`.
- 2026-03-22: Removed synchronous person-face profile bootstrap from the interactive `Generate Suggestions` route so photo intelligence no longer stalls while trying to backfill missing headshot embeddings inline. See `docs/change-summary.md`.
- 2026-03-22: Normalized unsupported image formats to JPEG before OCI Vision analysis so smaller non-JPG/PNG photos no longer trip the opaque SDK `toLowerCase` crash path during `Generate Suggestions`. See `docs/change-summary.md`.
- 2026-03-22: Fixed the media photo-intelligence modal so eligible first-run images always show the AI section, display an explicit loading state during auto-generation, and avoid redundant overlapping auto-start requests for the same photo. See `docs/change-summary.md`.
- 2026-03-22: Added persisted normalized EXIF fields on `MediaAssets` and changed photo intelligence to reuse those stored EXIF values, skipping repeat EXIF parsing once collection has already been attempted for a file. See `docs/change-summary.md`.
- 2026-03-22: Switched face recognition to one global person/file identity model so canonical face profiles and analyzed face rows are no longer duplicated per family, while candidate visibility stays filtered by accessible people. See `docs/change-summary.md`.
- 2026-03-22: Normalized person primary photos around `People.photo_file_id` as the only canonical headshot field, aligned person/photo read paths to that model, and fixed the person media-attach wizard to show the person's name instead of raw `personId`. See `docs/change-summary.md`.
- 2026-03-22: Fixed person photo primary reconciliation so unchecking `Set as primary` on one photo no longer leaves the person avatar/header pointed at the deselected file. See `docs/change-summary.md`.
- 2026-03-22: Aligned the photo-intelligence debug contract so the media modal now shows fresh face-embedding status fields directly instead of masking them behind an older stored debug shape. See `docs/change-summary.md`.
- 2026-03-22: Added explicit face-embedding debug visibility to photo intelligence and aligned the embedding subrequest to Oracle's documented request shape so `embeddingLength: 0` runs can be diagnosed directly from the media debug block. See `docs/change-summary.md`.
- 2026-03-22: Hardened OCI Vision inline-image handling so oversized originals are reduced before `analyzeImage`, preventing Oracle's masked `toLowerCase` crash on large photos and headshots. See `docs/change-summary.md`.
- 2026-03-22: Hardened OCI Vision face embedding so a buggy embedding request can no longer fail the whole photo-intelligence run; the app now keeps the stable label/object/face-detection path primary and treats embeddings as best-effort. See `docs/change-summary.md`.
- 2026-03-22: Added the first persisted face-suggestion MVP for media: OCI Vision now stores detected faces, suggest-only candidate matches, and cached person face profiles, and the media editor shows those face suggestions read-only from media metadata. See `docs/change-summary.md`.
- 2026-03-22: Photo intelligence Phase 1 now adds EXIF-backed date extraction and optional OpenAI caption refinement from OCI Vision signals while keeping deterministic fallback and the existing media-editor apply workflow. See `docs/change-summary.md`.
- 2026-03-21: Hardened OCI object-storage runtime reads so production can consume cross-realm web `ReadableStream` bodies and nested streamed chunks from OCI instead of falling through to `Buffer.from(...)` with `ERR_INVALID_ARG_TYPE`. See `docs/change-summary.md`.
- 2026-03-21: Switched OCI Vision/Object Storage runtime auth to a deploy-safe shared helper that prefers API-key env credentials and only falls back to config-file auth when a real OCI config file exists. See `docs/change-summary.md`.
- 2026-03-21: Updated the Media Library photo-intelligence request to send session credentials explicitly so the protected intelligence endpoint no longer fails immediately with plain `unauthorized` before OCI Vision runs. See `docs/change-summary.md`.
- 2026-03-21: Fixed the Vercel build blocker caused by `lib/ociTest.ts` importing git-ignored `lib/ociConfig.ts`, so production redeploys can pick up the current OCI environment variables. See `docs/change-summary.md`.
- 2026-03-20: Executed OCI media migration for existing assets (original + thumbnail metadata) and added safe OCI-first photo resolution with Drive fallback during transition. See `docs/change-summary.md`.
- 2026-03-20: Added OCI object-media migration tooling and TODO execution plan to backfill existing media as OCI originals plus generated thumbnails (`media:oci:migrate:dryrun` / `media:oci:migrate:apply`). See `docs/change-summary.md`.
- 2026-03-20: AI story extraction now follows an expert-documentarian workflow (single-story vs multi-vignette support), extraction modes were removed, and draft regeneration now follows iterative AI/user guidance. Also added the AGENTS rule requiring agreed multi-step plans to be captured in `TODO.md` before implementation. See `docs/change-summary.md`.
- 2026-03-20: Attribute definitions now support `No Date`, `Date`, and `Range` modes across admin/editor/runtime, and Story Workspace Step 1 guidance is consolidated into a single `Ask AI` input + response area. See `docs/change-summary.md`.
- 2026-03-20: Story workspace now uses a guided right-side Step 1/Step 2 flow (identify/consolidate + draft-entry/save), moves `Close` to the bottom action area, and strips `Top-level ...` metadata from default story text seed. See `docs/change-summary.md`.
- 2026-03-20: Story workspace now keeps extraction mode chips on one row, opens taller, and shows generated potential attributes/stories inline before entering draft review. See `docs/change-summary.md`.
- 2026-03-20: `Import Story with AI` now opens in a desktop-first full-screen Story Workspace layout with side-by-side narrative/chat/suggestion panels, extraction-mode selector UI, and duplicate-review placeholder area for extraction tuning. See `docs/change-summary.md`.
- 2026-03-20: Story import now includes a passthrough AI chat panel in the import modal, with applyable title/date/type suggestions that can be used as hints for draft generation. See `docs/change-summary.md`.
- 2026-03-20: AI story import title normalization now blocks repeated/truncated opening fragments and prefers clean descriptive title phrases for story `attributeDetail`. See `docs/change-summary.md`.
- 2026-03-20: AI story import now strips leading metadata-preface lines like `Top-level matriarch ...` so those descriptors do not appear in imported story notes/titles. See `docs/change-summary.md`.
- 2026-03-20: AI story import now treats `attributeDetail` as a descriptive title phrase (not first-sentence body text) for primary story drafts. See `docs/change-summary.md`.
- 2026-03-19: AI story import review now supports `Skip` to advance without saving, and story date/title normalization now prefers operation ranges and stronger summary titles over article-date-driven labels. See `docs/change-summary.md`.
- 2026-03-19: AI story import no longer hard-fails on malformed/truncated model JSON (`Unterminated string...`); it now falls back safely and continues with a primary story draft. See `docs/change-summary.md`.
- 2026-03-19: Attribute add/edit forms now include `Add Photo`; new attributes auto-save first, then open photo attach in-place so media can be added without leaving the form. See `docs/change-summary.md`.
- 2026-03-19: AI story import now stores full original narrative text in Notes for primary story drafts, keeps Description concise, and applies explicit-date extraction when present. See `docs/change-summary.md`.
- 2026-03-19: Backdrop clicks no longer close key edit/import/manage modals; those screens now require explicit `Cancel`, `Close`, `X`, or save actions to dismiss. See `docs/change-summary.md`.
- 2026-03-19: Hardened AI story import parsing so minor model payload drift no longer hard-fails with `invalid proposal payload`; import now falls back to a valid primary story draft when needed. See `docs/change-summary.md`.
- 2026-03-19: AI story import is now story-first: it creates one primary narrative `life_event/story` draft and limits supporting drafts to high-signal facts, reducing sentence-level fragment proposals. See `docs/change-summary.md`.
- 2026-03-19: Added thumbnail variants for new image uploads, stored thumbnail pointers in media metadata, and switched compact preview surfaces to prefer thumbnail assets while keeping originals for detail views. See `docs/change-summary.md`.
- 2026-03-17: Expanded AI Help guidance, added first-class audit username logging/filtering for attempted logins, and added document support as a media type across upload/link/display flows. See `docs/change-summary.md`.
- 2026-03-17: Fixed password reset for users with both Google and local family access by deduping tenant local-user lookup, and repaired the missing live `PASSWORD_RESETS` table in OCI. See `docs/change-summary.md`.
- 2026-03-17: Fixed the deploy-blocking password-reset build break by removing the server-only tenant-context import from the client reset screen and replacing it with a client-safe callback-path helper. See `docs/change-summary.md`.
- 2026-03-17: The person `Profile` tab is now summary-first, with compact label/value cards by default and section-level editing for `Identity`, `Name`, `Contact`, `Family`, and `Notes`. See `docs/change-summary.md`.
- 2026-03-16: Added a self-service `Forgot Password?` email-reset flow for local users, with single-use reset links, password re-entry, and automatic sign-in after a successful reset. See `docs/change-summary.md`.
- 2026-03-16: User-facing invite and login flows are now local-only, invite creation no longer generates temporary passwords, and invite/login screens now include explicit sign-in plus iPhone/iPad install guidance. See `docs/change-summary.md`.
- 2026-03-16: Anchored the shared modal close control to a fixed top-right slot and switched it to a consistent inline-SVG icon so it no longer shifts with header layout across devices. See `docs/change-summary.md`.
- 2026-03-16: Added a documented modal/button interaction standard, created shared async/modal UI primitives, and migrated the main admin/person/household/invite flows onto that pattern. See `docs/change-summary.md`.
- 2026-03-16: Fixed `/login` so local username/password sign-in uses the active family-group cookie instead of hardcoding `snowestes`, which restores valid local sign-in for users like Ezra in `meldrumclark`. See `docs/change-summary.md`.
- 2026-03-16: Manage User now gives immediate inline pending/success/error feedback for `Update User` and `Update Password`, including button state changes while the save is running. See `docs/change-summary.md`.
- 2026-03-16: Reworked Manage User local-account updates into one atomic server-side action so username/password changes no longer split across partial PATCH requests, and fixed the handler to use `localRole` for existing local users. See `docs/change-summary.md`.
- 2026-03-16: De-emphasized Google in invites, made Manage User feedback visible inside the active modal, and fixed local username/password update routes to fail loudly when no local user row is actually updated. See `docs/change-summary.md`.
- 2026-03-14: The person photo-detail editor now uses `Save and Close` and closes after a successful save instead of leaving the photo editor open. See `docs/change-summary.md`.
- 2026-03-14: Adding a photo from a person’s own `Pictures` tab now makes it the current profile photo instead of leaving it as a non-primary gallery-only media link. See `docs/change-summary.md`.
- 2026-03-14: `Add User` now validates missing local-user fields like `Temporary Password` before submit and shows validation/API errors directly inside the modal instead of only in the hidden page-level status area. See `docs/change-summary.md`.
- 2026-03-13: Household `Add Child` now defaults last name from the household father, shows missing-field/API errors directly inside the child form, and the inline spouse add dialog no longer crowds the `First Name` field under the heading. See `docs/change-summary.md`.
- 2026-03-13: Compacted the app header by moving the family selector into the main top row, removing the extra `Family Group` label row, and added compact `Call`/`Text`/`Email` actions to the person modal header. See `docs/change-summary.md`.
- 2026-03-13: Fixed invite/local family-access provisioning so people who already have both Google and local access no longer hit `ORA-00001` on `USER_FAMILY_GROUPS` when sending an invite. See `docs/change-summary.md`.
- 2026-03-13: Home `Birthdays` now defaults to `This Month`, and birthday chips say `Turning X` instead of `Age X` for people under 30. See `docs/change-summary.md`.
- 2026-03-13: Fixed Family Tree so opening the focus panel no longer prevents top-level navigation from committing; Home and other header routes should open immediately without first closing the tree panel. See `docs/change-summary.md`.
- 2026-03-13: Calendar now has family-group filters at the top so users can view one accessible family at a time or `All Families`, while birthday links still prefer the selected family-group route when valid. See `docs/change-summary.md`.
- 2026-03-13: Home birthdays now aggregate across all accessible family groups, birthday chips prefer the selected family-group route when possible, and profiles opened from Home now close back to Home instead of People. See `docs/change-summary.md`.
- 2026-03-13: AI Help now includes the local-sign-in `missing tenant access` recovery guidance, including full sign-out/sign-in refresh and `/api/debug/tenant-access` as a session check. See `docs/change-summary.md`.
- 2026-03-13: Local username/password sign-in now expands the session to all enabled family groups for that person instead of only the family group used on the login form, fixing `missing_tenant_access` on valid secondary family routes. See `docs/change-summary.md`.
- 2026-03-13: Family Tree mobile layout now uses a taller responsive viewport, docks the focus navigator at the bottom on mobile, repositions the mobile search/controls, and reserves that overlay space when centering the selected branch. See `docs/change-summary.md`.
- 2026-03-13: Home now greets the logged-in person by nickname/first name, Calendar day cells show clickable birthday chips with age when under 30, and the tree/header layering is hardened so top navigation remains clickable while tree focus navigation is open. See `docs/change-summary.md`.
- 2026-03-13: Home now shows Birthday range chips instead of the horoscope card, `Today` is relabeled `Calendar`, `/today` now renders an in-progress month calendar shell, and the tree focus panel now removes `Current` while making full household clusters clickable. See `docs/change-summary.md`.
- 2026-03-13: Fixed Family Tree pointer capture so the top app navigation stays usable, added selection-aware child spacing under selected households/children, and animated the internal tree layout changes instead of snapping them. See `docs/change-summary.md`.
- 2026-03-13: Family Tree focus now anchors scaling on the selected person/household so it stays centered and large, and the compact focus panel now stretches responsively across mobile widths with scrollable chips. See `docs/change-summary.md`.
- 2026-03-13: Redesigned the Family Tree focus navigator into a compact chip panel, made `Parents`/`Siblings` drive graph navigation directly, added an in-graph search card at the lower left, and shifted focused branches left so the navigator stops covering them. See `docs/change-summary.md`.
- 2026-03-13: Fixed Household Add Child server-side 500s by stopping child creation from writing invalid blank-email `UserFamilyGroups` rows, and repaired the 4 partially created SnowEstes children that were left `undeclared` after the old failure path. See `docs/change-summary.md`.
- 2026-03-12: Household Add Child now shows maiden name only for female children older than 19, closes and refreshes the child list after a successful save, and reports missing required child fields clearly. See `docs/change-summary.md`.
- 2026-03-12: Family Tree now opens in a focused branch view, collapses unrelated branches instead of merely dimming them, and adds side-panel navigation for parents, spouse, siblings, and children. See `docs/change-summary.md`.
- 2026-03-12: Invite creation now allows re-sending a local-capable invite for someone who already has local sign-in by reusing the current username, and invite errors/status now show inside the active Invite panel instead of behind it. See `docs/change-summary.md`.
- 2026-03-12: Fixed the Oracle local-user username predicate so rename/reset flows can actually find local users again, and stopped treating `@local` family-link aliases as Google access emails in Manage User. See `docs/change-summary.md`.
- 2026-03-12: Decoded local-user route usernames before lookup/update so Manage User can rename or reset local accounts whose current usernames contain spaces, including Catherine Peterson. See `docs/change-summary.md`.
- 2026-03-12: Centered parent households over their child block in Family Tree, repaired Brent Estes's duplicate SnowEstes `UserFamilyGroups` link, taught integrity repair to dedupe duplicate family-access links, and made Manage User -> Update User apply entered local passwords for existing local users. See `docs/change-summary.md`.

- 2026-03-12: Fixed Manage User -> Invite defaults so local-only users no longer open on `Google only`, and invite email/local username are recalculated from the selected person’s current access/profile data instead of stale modal state. See `docs/change-summary.md`.
- 2026-03-12: Fixed local-only Add User so it now creates the missing family-scoped access row, repaired the hidden Catherine Peterson and Lydia Lundquist `UserFamilyGroups` links in `snowestes`, and made Invite default to `People.email` when no Google access email exists. See `docs/change-summary.md`.
- 2026-03-12: Added optional direct Gmail invite sending so Admin -> Invite can either create a copyable invite or create and send the same generated message by email, with separate delivery status/audit results. See `docs/change-summary.md`.
- 2026-03-12: Added soft focus mode to Family Tree so clicking a household/person fades unrelated branches, auto-centers and magnifies the selected family block, and uses a second click to open the existing edit panel. See `docs/change-summary.md`.
- 2026-03-12: Added direct-family `Div` spouse handling, broadened `Households` to valid one-parent/two-parent runtime behavior without a schema migration, preserved direct-member households on divorce, and renamed the Notes action to `Import Story with AI (testing)`. See `docs/change-summary.md`.


- 2026-03-11: Family Tree now keeps each household’s children as a contiguous sibling block, preventing adjacent sibling groups from interleaving in the same generation. See `docs/change-summary.md`.
- 2026-03-11: Fixed spouse-save household creation for the current family group and repaired 6 missing household rows, restoring household labels and edit clicks in the tree. See `docs/change-summary.md`.
- 2026-03-11: Family Tree household branches now order by the direct parent’s age, and married children stay grouped beneath their parent household while household children remain in birth order. See `docs/change-summary.md`.
- 2026-03-11: Enabled household edit dots in Family Tree (pointer events fixed) and added a maiden-name field to the Add Spouse dialog that only appears for female spouses. See `docs/change-summary.md`.
- 2026-03-11: Household saves no longer fail with `ORA-14411` when background DDL contention occurs; household schema compatibility checks now skip transient contention. See `docs/change-summary.md`.
- 2026-03-11: Household modal button now says “Save and Close,” dismisses after save, and refreshes the parent view so tree labels reflect updates. See `docs/change-summary.md`.
- 2026-03-11: Disabled Family Tree caching so person/household name edits from the tree reflect immediately after saving. See `docs/change-summary.md`.
- 2026-03-11: Disabled People page caching so People tab and Family Tree stay in sync on display-name edits. See `docs/change-summary.md`.
- 2026-03-11: Family Tree now opens the person modal with the canonical stored `display_name` instead of rebuilding it from `first_name + last_name`, fixing Brent/Brenton-style mismatches. See `docs/change-summary.md`.
- 2026-03-11: Family Tree sibling order now prefers birthdate so older siblings render on the left, with name ordering only as fallback. See `docs/change-summary.md`.
- 2026-03-11: Fixed the production Tree crash from the sibling-order change by hoisting the new tree-order helpers so they are initialized before first use. See `docs/change-summary.md`.
- 2026-03-11: Family-section family-group switching now follows the viewed person’s linked family memberships, so in-laws cannot switch unless they are actually linked to another family group. See `docs/change-summary.md`.
- 2026-03-11: Tightened spouse eligibility so spouse links require both people to be at least 19 and parents cannot be selected as spouse. See `docs/change-summary.md`.
- 2026-03-11: Fixed the household child -> person modal handoff so a newly added child opens with the current family relationship instead of stale `undeclared` state. See `docs/change-summary.md`.
- 2026-03-11: Fixed person-save family inheritance for direct + in-law parents and changed the standalone Add Person birthday field to a native date picker. See `docs/change-summary.md`.
- 2026-03-10: Added `Import Story with AI` on person Notes so story text can become reviewed canonical attribute drafts, saved one at a time through the existing attribute modal. See `docs/change-summary.md`.
- 2026-03-10: Fixed the person modal Family switch so it navigates to the selected family group's route, keeping the app header in sync with the newly selected family. See `docs/change-summary.md`.
- 2026-03-10: Fixed the Media Library selected-file attribute lookup so Oracle no longer compares `Attributes.attribute_detail` as a CLOB comparison key when matching by file ID. See `docs/change-summary.md`.
- 2026-03-10: Fixed the Media Library selected-file detail query so Oracle no longer throws `ORA-22848` when media metadata falls back across CLOB columns. See `docs/change-summary.md`.
- 2026-03-10: Fixed the Media Library metadata save SQL path so editing a media item's `Name` no longer fails on the OCI update helper. See `docs/change-summary.md`.
- 2026-03-10: Moved Family relationship guidance into a hover chip in the person form and fixed Media Library so saving media details closes the editor modal as expected. See `docs/change-summary.md`.
- 2026-03-10: Replaced the oversized Timeline sort arrow with a compact `Oldest first` / `Newest first` toggle plus inline icon. See `docs/change-summary.md`.
- 2026-03-10: Fixed person Timeline editing/sort behavior, kept Timeline to dated events only, moved story items into the Stories card, and routed spouse creation through the spouse picker with a `+ Add Person` option. See `docs/change-summary.md`.
- 2026-03-10: Polished the family/admin UI so Attribute Definition categories use a clearer 3-row editor layout, the person Family section shows relationship + founder control inline next to `Family Group`, and the `Add User` modal close button aligns correctly. See `docs/change-summary.md`.
- 2026-03-10: Cleaned the Attribute Definitions admin/editor layout, moved `Add User` into a modal with a stricter non-user-only picker, normalized Google/Local directory status labels to `Enabled`/`Disabled`, and compacted the Audit filters into two rows. See `docs/change-summary.md`.
- 2026-03-10: Reworked Media Library to use a direct per-file media detail API, enabled editing `Name`/`Description`/`Date` in the media modal, and replaced the old generic full-table media search path with tenant-scoped OCI media queries. See `docs/change-summary.md`.
- 2026-03-10: Added canonical `Attributes.attribute_kind` storage and unified family-group Attribute Definitions so both descriptor and event types are admin-managed from one source of truth, with the Add Attribute modal now using those shared definitions for both kinds. See `docs/change-summary.md`.
- 2026-03-10: Replaced the old in-law flag with canonical `PersonFamilyGroups.family_group_relationship_type` values (`founder`, `direct`, `in_law`, `undeclared`), added admin founder controls and integrity repair, and moved undeclared people into a `Needs Placement` flow outside the main tree. See `docs/change-summary.md`.
- 2026-03-10: Local/either invites now generate a real local username and temporary password at invite creation time and include those credentials in the copied invite message, while keeping the invite accept flow backward-compatible for older pending invites. See `docs/change-summary.md`.
- 2026-03-10: Broadened `USER` role behavior so signed-in family-group users can edit shared family data (people, households, relationships, attributes, media), while admin remains limited to invites, access/security, audit, integrity, and family-group administration. See `docs/change-summary.md`.
- 2026-03-10: Fixed person photo detail association labels so linked people show display names from the local person list instead of falling back to raw person IDs. See `docs/change-summary.md`.
- 2026-03-20: Story Import Workspace Step 2 now uses Add Attribute-style type/category picklists, removed legacy draft-review buttons, and keeps draft queue navigation/review in one panel flow. See `docs/change-summary.md`.
- 2026-03-10: Removed the obsolete household-gallery compatibility path and retired legacy-local cleanup reporting so household media now aligns cleanly to `MediaLinks` + `wedding_photo_file_id`. See `docs/change-summary.md`.
- 2026-03-10: Added deterministic role-aware AI Help guardrails so non-admin users get fixed admin-only guidance for invite, audit, and related admin topics instead of relying only on model prompt behavior. See `docs/change-summary.md`.
- 2026-03-10: Added a grounded server-side AI Help assistant with Help pages/navigation, tenant-scoped OpenAI help API, and optional OpenAI env/deploy documentation. See `docs/change-summary.md`.
- 2026-03-10: Added a full tenant audit surface with Settings audit viewer, expanded login/change audit coverage, and persisted `last_login_at` on user access records for quicker user-login visibility. See `docs/change-summary.md`.
- 2026-03-10: Added an `Install App` action to the account modal behind the user-avatar icon so signed-in users can install the PWA later without going back through the invite flow. See `docs/change-summary.md`.
- 2026-03-10: Refined the shared media attach wizard with direct icon-based source selection, explicit picker buttons, and shared photo/video/audio support instead of the old image-only flow. See `docs/change-summary.md`.
- 2026-03-10: Moved invite creation into a person-level `Manage User` modal with `Manage User` and `Invite` tabs, replacing the inline directory expansion and removing the standalone invite subtab. See `docs/change-summary.md`.
- 2026-03-10: Added a person-bound invite flow with admin-generated shareable links, a public `/invite/[token]` onboarding page, Google/local acceptance paths, and install guidance. See `docs/change-summary.md`.
- 2026-03-10: Removed the remaining deleted-backend files, scripts, doc references, and sheet-shaped `tab` naming from the OCI runtime seam so the repo is cleanly OCI-only. See `docs/change-summary.md`.
- 2026-03-10: Finished the OCI person attribute/media cleanup by deleting the obsolete `person-legacy` adapter and dead legacy person-attribute compatibility exports after moving the last active routes onto canonical OCI attribute/media reads. See `docs/change-summary.md`.
- 2026-04-30: Added an installable Famailink Share PWA shell plus real per-device web-push notifications for new Group conversations, posts, and comments, using best-effort outbox delivery after the write commits. See `docs/change-summary.md`.
- 2026-03-10: Cleaned the active app onto an OCI-only runtime boundary by moving routes/pages/libs off direct legacy-adapter imports, removing runtime backend branches, and making `legacy runtime env var` optional outside historical tooling. See `docs/change-summary.md`.
- 2026-03-10: Fixed the deploy-blocking lint error in the new OCI tenant-access helper (`prefer-const`) so production build can proceed. See `docs/change-summary.md`.
- 2026-03-10: Cleaned up OCI runtime helper cutover by removing active legacy-backend scaffold/access paths from `legacy OCI transition adapter` and writing those flows directly to OCI tables. See `docs/change-summary.md`.
- 2026-03-09: Fixed Media Library selected-image add-link persistence by writing direct person OCI media links, added person-photo unlink API for delete parity, and forced uncached refresh after media-link mutations. See `docs/change-summary.md`.
- 2026-03-09: Fixed Media Library selected-image link refresh to bypass stale media-search cache after add/remove link actions, so `Linked To` updates immediately. See `docs/change-summary.md`.
- 2026-03-09: Added selected-photo delete in Media Library editor, per-file wizard save progress bars/statuses, and household-target permission pre-check to prevent late unauthorized upload failures. See `docs/change-summary.md`.
- 2026-03-09: Expanded duplicate wizard decisions (skip/import/overwrite existing), removed redundant duplicate preview, and added shared metadata link targeting that applies people/households to all selected items. See `docs/change-summary.md`.
- 2026-03-09: Cleaned duplicate wizard UX by removing redundant Skip action for duplicate-flagged items and adding direct Save on final per-item step. See `docs/change-summary.md`.
- 2026-03-09: Fixed Media Attach duplicate detection gaps by adding legacy metadata fingerprint fallback and writing checksum SHA-256 for new person/household uploads, restoring side-by-side duplicate decision prompts. See `docs/change-summary.md`.
- 2026-03-09: Fixed media wizard ORA-01400 person-upload failures by adding required `entity_type/entity_id` on person photo attribute inserts, and defaulted Media tab wizard link targets from current linked-filter selection. See `docs/change-summary.md`.
- 2026-03-08: Added Media Attach Wizard per-item validation guardrails (duplicate decision + required link target checks before next/review/save) and marked TODO multi-photo upload item complete. See `docs/change-summary.md`.
- 2026-03-07: Fixed deploy-blocking wizard summary callback typing by standardizing on `MediaAttachExecutionSummary` in Person/Household/Attributes modal handlers. See `docs/change-summary.md`.
- 2026-03-07: Completed wizard parity cleanup (Person/Household/Attributes now shared wizard-only) and optimized media attach performance with cached duplicate checksum catalog/file hashes plus reduced unnecessary association lookups on save. See `docs/change-summary.md`.
- 2026-03-07: Rolled out the shared image-only Media Attach Wizard into Person, Household, and Attributes launch points using the central attach orchestrator/context contract while preserving existing backend/media-link contracts. See `docs/change-summary.md`.
- 2026-03-07: Media tab uploads now default person links to active family-group scope (`one_family`), and Media Attach Wizard now supports skip-import plus explicit duplicate decisions with side-by-side comparison and improved per-item layout/labels. See `docs/change-summary.md`.
- 2026-03-07: Improved Media Library existing-item open speed (instant prefill + lighter background link refresh) and fixed Media Attach Wizard step-state/preview issues (Yes/No selection clarity, stale status clearing, stable item previews). See `docs/change-summary.md`.
- 2026-03-07: Fixed Media Wizard save failures by setting `entity_type/entity_id` on person attribute inserts (resolving OCI `ORA-01400`) and blocking save when any selected image has no person/household target. See `docs/change-summary.md`.
- 2026-03-07: Media Attach Wizard now performs checksum duplicate detection for image uploads, shows side-by-side duplicate confirmation (selected vs existing library image), and adds clearer per-item navigation across all selected images. See `docs/change-summary.md`.
- 2026-03-07: Added shared image-only Media Attach Wizard + centralized attach orchestrator/contracts, and migrated Media Library upload flow to use the wizard with post-save summary (`createdLinks`, `createdAttributes`, `skipped`, `failures`). See `docs/change-summary.md`.
- 2026-03-07: Person fixed panel Life Events text updated (`Schools Attended`/`Major Accomplishments and Events` => `coming`) and Married summary now includes spouse name, date, and years married when available. See `docs/change-summary.md`.
- 2026-03-07: Family views now prefer real headshots from primary photo attributes, and attribute event category colors are admin-defined and shown on attribute chips. See `docs/change-summary.md`.
- 2026-03-07: Household profile values are now treated as global by `household_id` (not family-group row scoped), with read-time duplicate merge and active-family visibility filtered by spouse membership. See `docs/change-summary.md`.
- 2026-03-07: Improved household modal load speed by lazy-loading picture link options and hardened OCI household compatibility DDL against transient `ORA-14411` concurrency errors during save. See `docs/change-summary.md`.
- 2026-03-07: Fixed household address save/reload in OCI mode (`married_date/address/city/state/zip` mapping + compatibility columns) and switched household upper-right Attributes section to person-style chips + add/view modal flow. See `docs/change-summary.md`.
- 2026-03-11: Fixed household Add Child so newly added children are immediately reclassified out of `undeclared` after parent edges are created. See `docs/change-summary.md`.
- 2026-03-07: Household Edit Info tab now uses a 4-panel layout (Marriage/Attributes/Address/Household Notes), with Married Date persisted and synced to spouse marriage attributes. See `docs/change-summary.md`.
- 2026-03-07: Person About tab now defaults Stories add flow to `Story` and Timeline now shows sortable attribute chips (ascending/descending). See `docs/change-summary.md`.
- 2026-03-07: Compacted selected category editor row so Category Label, Sort, and Description display on one line. See `docs/change-summary.md`.
- 2026-03-07: Refined Attribute Types action placement (`Add Category` moved under category search; `Add Type` moved next to `Delete Type Category`). See `docs/change-summary.md`.
- 2026-03-07: Updated Attribute Types admin to type-category master/detail editing (list box + focused editor fields) for selected attribute type. See `docs/change-summary.md`.
- 2026-03-07: Polished Attribute Types admin UX into a two-pane editor and moved Next `themeColor` to `viewport` export to remove unsupported metadata warnings. See `docs/change-summary.md`.
- 2026-03-07: Added Admin-managed Attribute Event Definitions (categories/types/detail labels/date behavior) with Add Attribute modal now reading family-specific config from `FamilyConfig.attribute_event_definitions_json`. See `docs/change-summary.md`.
- 2026-03-07: Suppressed dependency-only `DEP0169` (`url.parse`) runtime warning via server instrumentation filter, without changing app business logic. See `docs/change-summary.md`.
- 2026-03-06: Added family-save safety guard (change-gated relationship updates + no spouse auto-clear) and in-law Family section rule that hides parent selectors with guidance text. See `docs/change-summary.md`.
- 2026-03-06: Fixed Things About chip `[object Object]` labels and restored chip click to open Things About add form. See `docs/change-summary.md`.
- 2026-03-06: Removed About-tab chip click path into nested attribute detail/list modals and restyled Things About chips as non-clickable pills with icon and light background. See `docs/change-summary.md`.
- 2026-03-06: Fixed person birthdate off-by-one display (date-only local parsing) and added inline Contact actions (`Call/Text` on phone row, `Email` on email row). See `docs/change-summary.md`.
- 2026-03-06: Replaced Things About placeholder text with clickable descriptor chips and enabled chip click to open attribute detail with existing media/edit/delete actions. See `docs/change-summary.md`.
- 2026-03-06: Adjusted Add Attribute modal row layout (`Date Related` separate; `Type` + `Type of ...` together) and updated About tab labels/data binding so Things About reflects saved descriptor values. See `docs/change-summary.md`.
- 2026-03-06: Reset Attributes schema/data to canonical event/descriptor fields, added dynamic type-category flow, and executed one-time attribute data wipe + legacy column cleanup. See `docs/change-summary.md`.
- 2026-03-06: Removed `Attributes.media_metadata` usage from runtime attribute flows so media is managed via media tables, with no DB drop needed because the column was already absent. See `docs/change-summary.md`.
- 2026-03-06: Removed legacy OCI `person_attributes` table and remaining runtime references; attributes now run on unified `Attributes` only. See `docs/change-summary.md`.
- 2026-03-06: Consolidated legacy person attributes into unified Attributes table with migration and compatibility updates across import/integrity/API paths. See `docs/change-summary.md`.
- 2026-03-06: Increased fixed person modal height by about 15% to show more content while preserving fixed-frame tab behavior. See `docs/change-summary.md`.
- 2026-03-06: Fixed person modal to a constant panel height with internal tab scrolling so Contact/About/Pictures no longer resize the frame. See `docs/change-summary.md`.
- 2026-03-06: Replaced Person About tab with fixed 4-section scaffold plus full-width "What we don't yet know about you" section and section-level "Add (coming soon)" actions. See `docs/change-summary.md`.
- 2026-03-05: Updated Media Library selected-link labels and ordering so selected chips appear above search inputs across upload/filter/edit flows. See `docs/change-summary.md`.

- 2026-03-05: Redesigned Attributes UX into list + detail drawer + add modal and changed Media Library cards to open edit on thumbnail click. See `docs/change-summary.md`.
- 2026-03-20: Cut new media uploads over to OCI object storage (original + thumbnail), and updated viewer/photo resolution so preview surfaces can use OCI thumbnail variants while full views keep originals. See `docs/change-summary.md`.
- 2026-03-20: Fixed AI Story Chat no-answer failures and improved multi-vignette story splitting guidance (including safer proposal dedupe so distinct stories are less likely to merge). See `docs/change-summary.md`.
- 2026-03-20: Improved preview-media performance by routing avatar/list images to preview variants, optimized OCI media resolver lookup-by-file-id (no full-table scan), and reduced first-story bias in AI story post-processing for multi-vignette imports. See `docs/change-summary.md`.
- 2026-03-21: Added Story Workspace visibility for the exact prompt sent to AI directly below Generate Drafts to support prompt diagnosis and refinement. See `docs/change-summary.md`.
- 2026-03-21: Tightened AI story-import prompt to be person-centered with stricter scope/relevance filtering so extraction yields fewer, richer, subject-focused proposals. See `docs/change-summary.md`.
- 2026-03-21: Improved story-import vignette segmentation with section/theme splitting and anti-merging prompt rules so distinct narrative blocks are proposed separately more reliably. See `docs/change-summary.md`.
- 2026-03-21: Added stronger story extraction split/date-inference controls, aligned Story Workspace Step 2 dates on one row, and added `lib/ociConfig.ts` + `lib/ociTest.ts` for local OCI object-storage connectivity diagnostics. See `docs/change-summary.md`.
- 2026-03-21: Added photo-intelligence phase-1 foundation with a new image suggestion endpoint, persisted suggestion metadata, and media-editor controls to generate and apply suggested title/description/date before save. See `docs/change-summary.md`.
- 2026-03-21: Switched photo-intelligence generation to OCI Vision-first analysis (labels/objects/faces) with heuristic fallback, and surfaced Vision signals in the Media editor suggestion panel. See `docs/change-summary.md`.
- 2026-03-21: Added Vision troubleshooting visibility in photo suggestions: debug flags, error/status/service/request IDs, and raw Vision response payload exposed in API and Media editor. See `docs/change-summary.md`.
- 2026-03-14: Added parent-based family-group access inheritance for new user creation and new-family provisioning while keeping `UserFamilyGroups` as the persisted access model. See `docs/change-summary.md`.
- 2026-03-16: De-emphasized Google in the invite flow, made local the default path when available, and moved Manage User save/password feedback into the active modal. See `docs/change-summary.md`.
- 2026-03-13: Added death as a canonical person event with `To Date` sync in person edit, `In Mem` birthday chips, calendar death anniversaries, and tree lifespan display. See `docs/change-summary.md`.
- 2026-03-13: Corrected death-entry UX so death stays event-only; person edit now shows `From / To` only after a death event already exists, instead of exposing a default editable `To Date` field. See `docs/change-summary.md`.
- 2026-03-13: Fixed the Death event form so it uses a single date only and no longer shows or saves an `End Date`. See `docs/change-summary.md`.
- 2026-03-05: Removed legacy inline controls from Person Attributes tab; unified on Manage Attributes flow only. See `docs/change-summary.md`.
- 2026-03-05: Removed duplicate Add Attribute CTA and enabled add-modal Add Photo/Video/Audio save+attach flow in Manage Attributes. See `docs/change-summary.md`.
- 2026-03-05: Refined attribute saved-detail card, fixed object-title rendering, and added Add Media chooser (device/camera/library/audio) in Manage Attributes. See `docs/change-summary.md`.
- 2026-03-05: Polished attributes modal UX (no add-modal X, side-by-side type/category, title-cased options, simplified media sources, steadier tab layout). See `docs/change-summary.md`.
- 2026-03-06: Person Attributes labels now read About [FirstName], and person modal tab switching keeps a stable frame height. See `docs/change-summary.md`.
- 2026-03-06: Contact tab updated with Name section, conditional Maiden Name field, and dedicated full-width Notes section. See `docs/change-summary.md`.
- 2026-03-06: Fixed spouse field initialization in Person Family section by falling back to relationship edges when household rows are missing; also included active Attributes modal regression fixes (chip text safety/delete visibility/tab return). See `docs/change-summary.md`.
- 2026-03-06: Fixed attribute edit/load binding to coerce object-like values into text, preventing `[object Object]` in Describe fields and chips. See `docs/change-summary.md`.
- 2026-03-06: Added object-value primitive fallback for attribute display/edit binding so saved details no longer show blank when payload shape is non-standard. See `docs/change-summary.md`.
- 2026-03-06: Added temporary raw JSON debug output under Attribute Save actions to diagnose payload-to-form mapping issues. See `docs/change-summary.md`.
- 2026-03-06: Fixed OCI CLOB fetching to return strings (not Lob objects), addressing `[object Object]` in attribute payload fields. See `docs/change-summary.md`.
- 2026-03-06: Added person-flow in-law reconciliation and polished person/attributes UI (chip sizing, dynamic add-modal, contact action alignment/shading, Save/Close order) with Admin Debug Mode gating for attribute payload debug output. See `docs/change-summary.md`.
- 2026-03-07: Added spouse tiles to Household Info and a family-group switcher row in Person modal header for direct context switching. See `docs/change-summary.md`.
- 2026-03-07: Person modal family-group switch now updates in place without closing the panel. See `docs/change-summary.md`.
- 2026-03-07: Fixed OCI relationship bind mismatch causing family-switch errors and added household header fallback to spouse headshots when wedding photo is missing. See `docs/change-summary.md`.
- 2026-03-07: Fixed person family-switch trim crash and added household->person return flow with clickable child avatar rows. See `docs/change-summary.md`.
- 2026-03-27: Added a hidden Google sign-in easter egg (username `Stephen Estes` reveals it) and styled the Forgot Password CTA as a button. See `docs/change-summary.md`.
- 2026-03-27: Added the app logo to the login screen header. See `docs/change-summary.md`.
- 2026-03-27: Kept media modal tabs on one row and expanded description to a 2-row textarea. See `docs/change-summary.md`.
- 2026-03-27: Added opt-in AI tab face detection/linking with OCI Vision, bounding boxes, and debug output. See `docs/change-summary.md`.
- 2026-03-28: Improved AI face detect error/debug reporting in API and UI. See `docs/change-summary.md`.
- 2026-03-28: Stopped auto-loading faces on AI tab; detection/loading happens only on button click with improved empty state. See `docs/change-summary.md`.
- 2026-03-28: Fixed AI tab duplicate-photo render, surfaced Vision error details in face detect API, and excluded backups from type-check; relaxed ESLint to silence build-only warnings. See `docs/change-summary.md`.
- 2026-03-28: Removed AI-tab full-image panel, showed isolated face crops under each face heading, kept actions on one narrow row, and cleared face/detect state when switching photos. See `docs/change-summary.md`.
- 2026-03-28: Fixed AI face-crop mapping to use pixel-based bbox math so detected face crops no longer repeat wrong image regions. See `docs/change-summary.md`.
- 2026-03-28: Disabled viewer PIN gate on photo proxy routes; signed-in users with tenant access can fetch photos without the unlock cookie. See `docs/change-summary.md`.
- 2026-03-28: Fixed multi-face detect insert failures (`ORA-00001`) by switching face ID generation to SHA-256 hash-based IDs. See `docs/change-summary.md`.
- 2026-03-28: Reduced per-request auth DB refresh in JWT callback by caching tenant access in token for 5 minutes to improve media proxy load performance. See `docs/change-summary.md`.
- 2026-03-29: Switched media list/detail to OCI direct preview/original URL delivery with proxy fallback, and added runtime thumbnail-key backfill for legacy image assets missing thumbnails. See `docs/change-summary.md`.
- 2026-03-29: Fixed person modal media-tab loading by hardening OCI `sort_order` parsing and loading person-linked media across all accessible family groups (active family no longer limits media visibility there). See `docs/change-summary.md`.
- 2026-03-29: Switched person modal media tiles/detail to direct OCI preview/original URL loading with per-file proxy fallback (matching media-tab delivery principles). See `docs/change-summary.md`.
- 2026-03-29: Fixed person modal missing/duplicate media tiles by expanding all attribute media links, deduping by `file_id`, and keying selection by `file_id` with direct preview->direct original->proxy fallback order. See `docs/change-summary.md`.
- 2026-03-29: Updated person modal media load to show all images linked to the person across family groups (temporarily bypassing tenant-family gating for this query path, while keeping authenticated session requirement). See `docs/change-summary.md`.
- 2026-03-29: Hardened NextAuth JWT refresh to preserve cached session on transient DB lookup failures, reducing broad `401` auth drops across API routes. See `docs/change-summary.md`.
- 2026-03-29: Fixed media modal AI face-associate flow so successful person association immediately refreshes Details-tab Linked-to chips (no modal reopen needed). See `docs/change-summary.md`.
- 2026-03-29: Fixed person modal Media tab parity to include direct person-linked media (not just attribute-linked media), deduped by file ID. See `docs/change-summary.md`.
- 2026-03-27: Added feature-flagged multi-tenant session refresh in middleware and the family switch API, plus session typing for `accessibleTenants`, to reduce 401/403 on tenant change. See `docs/change-summary.md`.
- 2026-03-25: Fixed media recency so uploads sort by database add time instead of old file timestamps, and backfilled 26 OCI `MediaAssets.created_at` rows from upload audit evidence. See `docs/change-summary.md`.
- 2026-04-04: Share thread composer now uses the shared Add Media wizard behind a single `Choose File` button (legacy upload controls removed), and Create Group `Start From Share Group` now seeds members from selected thread membership. See `docs/change-summary.md`.
- 2026-04-05: Added Shares delete/archive lifecycle support for threads, conversations, and comments with creator-only permissions, plus archived-conversation gating across Shares read/post/upload/read-state routes. See `docs/change-summary.md`.
- 2026-04-05: Added comment-level ellipsis (`...`) actions in Shares threads with inline `Edit` and `Delete`, including new PATCH support for share post comments on the comment-id route. See `docs/change-summary.md`.
- 2026-04-05: Added conversation-level ellipsis (`...`) actions in Shares with inline `Edit` and `Delete`, plus creator-only `PATCH` title updates and creator-only delete enforcement on the conversation-id route. See `docs/change-summary.md`.
- 2026-04-06: Improved Shares thread/conversation loading by adding a lightweight thread-members endpoint, removing redundant conversation-read loops, and replacing hot correlated subquery list queries with CTE/window aggregation; also added a person-first thread-member index for any-family inbox lookup performance. See `docs/change-summary.md`.
- 2026-04-06: Fixed image cropping across key non-avatar surfaces (Shares post media, media library previews, person/household photo tile/detail previews, and media attach compact previews) by switching those surfaces to contain-fit rendering while keeping avatar-style crops unchanged. See `docs/change-summary.md`.
- 2026-04-13: Expanded Famailink to include explicit one-hop in-law categories across derivation, preferences, preview, and tree rendering, including a dedicated `In-Laws` tree section. See `docs/change-summary.md`.
- 2026-04-13: Switched Famailink to broad inclusive synthesized defaults for subscription and sharing, with person exceptions positioned as the primary narrowing tool and defaulting to `Exclude` in the preferences UI. See `docs/change-summary.md`.
- 2026-04-13: Added the canonical Famailink deployment split runbook for project `famailink-mvp`, including deploy root, env requirements, post-deploy checks, and rollback guidance. See `docs/change-summary.md`.
- 2026-04-13: Added Famailink login show/hide password plus a local password reset flow with reset email delivery, reset-token routes/pages, and automatic sign-in after successful reset. See `docs/change-summary.md`.
- 2026-04-13: Made Famailink tree cards directly actionable with a person-first preference modal for relationship-default context plus person-only subscription/sharing overrides. See `docs/change-summary.md`.
- 2026-04-14: Added `/rules-tree` as a generic relationship-first defaults surface for Famailink so broad subscription/sharing rules can be managed in a graphical relationship tree instead of only in tables. See `docs/change-summary.md`.
- 2026-04-14: Narrowed Famailink broad-default in-law support by removing aunt/uncle-in-law and cousin-in-law categories, and compacted `/rules-tree` so nodes summarize `Subs` and `Share` with shorthand codes instead of verbose orb-based cards. See `docs/change-summary.md`.
- 2026-04-14: Added a Famailink Administration tab/landing page, app header with user-circle build details, login branding, collapsible compact Rules Tree generations, and an EFL-inspired person tree with a person detail modal containing an Inclusion Rules tab. See `docs/change-summary.md`.
- 2026-04-16: Updated Famailink `/tree` to use EFL colors, typography, logo/favicon assets, and cloud-backed tree styling, and added an `In-laws` switch that filters existing in-law relatives without changing data. See `docs/change-summary.md`.
- 2026-04-18: Simplified the Famailink `/tree` person modal so individual tiles edit only person-specific subscription/sharing exceptions, while broad relationship defaults remain in Administration/Rules Tree. See `docs/change-summary.md`.
- 2026-04-18: Replaced Famailink person modal dropdowns with checkbox-first update/sharing controls and made scoped person sharing exceptions evaluate as exact per-scope outcomes. See `docs/change-summary.md`.
- 2026-04-18: Tightened the Famailink person modal into a stable fixed-height blue-white dialog with compact Customize/Reset setting rows so tab changes no longer resize or move the window. See `docs/change-summary.md`.
- 2026-05-05: Added a Famailink admin invite flow with optional email sending, Famailink-domain invite acceptance, and direct local sign-in after acceptance. See `docs/change-summary.md`.
- 2026-05-06: Tightened Famailink invites to use relationship-derived person onboarding instead of family-group grant propagation, and synced the `GMAIL_*` vars into `famailink-mvp` so invite email can work after redeploy. See `docs/change-summary.md`.
- 2026-05-18: Refined Famailink Share so empty Add Group member search stays hidden until typed, `Files` and `Camera` are distinct actions, videos preview/play inline, and `famailink-mvp` now has the OCI object-storage env/auth config required for Share uploads. See `docs/change-summary.md`.
