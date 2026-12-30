# Change Summary

## 2026-12-30 · Home unread photo cards and return
- The Home card used Memories search, excluding direct conversations and allowing unrelated older photos. It also inserted read topics again on return. Initial Home and live refresh now select a protected unread attachment per eligible topic and return to the next unread card.
- Verify direct and group images, hide/show, read and reply, last unread, changes to membership, blocks, mute and deleted posts. Check that Home never issues a read receipt. No Share UI or schema changes.

## 2026-12-30 · Full calendar view
- Plan → View full calendar rendered Home and Calendar together and scrolled the document between them. Keep the Home card mounted but hidden during calendar use, restore its focus on return and keep long content within the calendar. Selecting a day replaces the month grid with that day's details.
- No design decision change. Verify card return, dates, event and announcement details and forms on phone and desktop. Keep the 30-day Agenda, gestures, portraits and permissions unchanged.

## 2026-12-30 · Calendar, events and announcements
- The banner pencil launched a message. The board repeated a narrow rolling grid and agenda, retained expired news, and capped planning at 30 days. Add now opens the same event and news forms from Home, Calendar and a Share topic. Separate month, agenda, current news and history. Move installation to Settings and leave targeted photo help in Play.
- Add calendar records, recipients with optional responses and reminders, and discussion replies without modifying existing records. Recheck audience and photo permissions. Verify cross-month scheduling, audience review, editing a single announced event, expiry, RSVP, replies, reminders, authorization and deployed navigation.

## 2026-12-30 · Factual Home briefings and Settings
- Plan displayed a generic instruction because the model was asked for one. Limit its calendar output to an eligible priority and assemble highlights from permitted dates. Check shared birthdays, age visibility, conflicts, fallback and the actual calendar.
- Remove the duplicate Home disclosures. Keep the calendar drill-down, put ongoing AI choices under Settings, and give Home activities a relevant reason and action. Verify opt-in, opt-out, reset, return navigation and mobile layout.

## 2026-12-30 · Home calendar, briefing and family quiz
- Reproduce by advancing from Connect through Plan. The calendar replaced the card, closing it reset the section and an empty short-term queue hid upcoming dates. Keep Plan in the regular rotation with an opt-in AI priority and locally assembled facts. Open the full calendar only on request and return to the same card. Extend the banner without inflating unread counts.
- Play now offers short rounds with hints, verified answers and local question history. After participation, restrict optional contributions to relevant authorized Share photos with a real gap and evidence of involvement. Use the existing photo review workflow.
- Staged checks found that a partial AI response could omit the briefing for an hour. Require a valid calendar category in the response format and skip caching incomplete briefings.
- Check rotation, calendar return, fallback, question correctness, audience checks, invitation frequency, and deployed navigation.

## 2026-12-30 · Personalized Home
- A completed welcome left a permanent writing suggestion above Home. For You appended a generic memory prompt because only the interview and individual reflections called OpenAI.
- Move writing to Reflect. Keep messages and timely dates first. Use authorized calendar entries, connections, photos, memory availability and broad interests to offer varied activities. Add a separate versioned Home opt-in and withdrawal. OpenAI selects from broad categories and suggests a reflection question. Family facts stay local.
- Verify permission, fallback and consent tests, deployed mobile and desktop, real account recommendations, and navigation against the reviewed baseline.

## 2026-12-30 · Universal photo viewer and editor
- Opening the same kind of photo from Share, Memories, Profile or collections previously took people through different previews and forms. Separate attachment, review and history components caused the inconsistency.
- Route those entries through one photo viewer. Show known details and Edit for existing photos, open the editor after upload, and return to the saved summary after confirmation. Keep topic messages, collection context, audience checks and encrypted recognition in their existing scopes.
- Verify mobile and desktop uploads, edits, story and comment drafts, read-only recipients, recognition reuse and topic collections. Check deployed navigation against the reviewed baseline.
- No design decision change.

## 2026-12-30 · Share matching under connection pressure
- Repeated analysis of the same Share image occasionally detected the face with no confirmation receipt. Oracle also refused connections during deployed checks. The matcher coupled the new measurement to five concurrent database reads. Process the current face first, then look up history and eligibility sequentially, keeping the original access checks. Skip eligibility lookups when there are no references. Retain the new receipt on manual placement review.
- Make stories and comments available while editing a new library photo and position the name near the bottom of the face. Verify a failed reference lookup yields no name and still permits confirmation. Repeat matching, sharing, revocation and navigation checks on deployed builds. No design decision change.

## 2026-12-29 · Photo sharing, recognition and collections
- Adding a photo in Memories or Profile previously saved it only for its owner. The upload and image routes had no audience mode. New uploads use live Photos and videos preferences. Owners can share older uploads explicitly.
- Share reloaded reference images at each comparison. Reuse encrypted confirmed tags in the same topic and retain the separate owner library. Support saved views, context, stories, comments, bookmarks and typed collections with source access checks.
- Apply [the additive migration](../famailink/migrations/2026-12-30-photo-sharing.sql) before deployment. Verify allowed and denied reads, revocation, matching across distinct photos, no match, tag removal, collections and topic access. Run deployed navigation checks. See [design choices](../designchoices.md).

## 2026-12-29 · Reuse confirmed faces in private photos
- With four tagged photos the oldest disappeared from consideration. Reversing two examples of one person changed a match to a miss. Private review selected three photos and kept only the first example and first qualifying detection.
- With a dedicated key and explicit consent, retain encrypted SFace measurements alongside confirmed private tags. Compare all eligible examples per person. Require a clear winner across identities and competing faces. Convert at most three older tagged photos per analysis. Tag removal clears its stored reference. No schema migration, shared matching change or automated scan.
- See the [private matching design](../designchoices.md) and [configuration and verification](../famailink/README.md#remembering-faces-in-private-photos). Test both reference orders, a nonmatch, multiple owners, revoked access, removal, stale edits, consent and Vision operation counts. Run deployed navigation and recognition checks before release.

## 2026-12-29 · Database connection delays
- On a fresh Vercel pool, a dropped TCP connection stalled for 15.3 seconds, then the wallet waited another 3 seconds before retrying. Connection creation was serialized, delaying unrelated readers even though the query took about 20 ms.
- Apply a one-second transport timeout, suppress the wallet's internal retry loop for the app's single-line TNS service, and bound timeout retries to checkout before work begins. Grow on demand instead of redialing in the background. TLS, authorization, wallet contents and SQL execution are unchanged.
- Verify cold/warm checkouts, failed connection recovery and no replay, then first visits and repeat navigation on candidate and production with disposable members. No design decision change.
- A timeout-only trial allowed three concurrent callers to exhaust separate retry budgets. Share pending connection setup, allow brief reads 65 ms to release a lease before expansion, and preserve separate connections for parallel work.

## 2026-12-29 · Who can read a conversation
- Bring the approved Share preview to inbox rows, headers, the member list and the composer. Previously the group icon and initials obscured the audience, and topics used the whole circle for display. Use active conversation readers, protected portraits and on-demand family relationships. Keep server validation in place.
- Verify DM and group headers, restricted topics, audience reminders, initials and the member dialog. Run the deployed Share and navigation benchmarks. No design decision change.

## 2026-12-29 · Existing conversation speed
- Opening an existing DM from New conversation waited for a full directory lookup (observed over 25 seconds), then reloaded all groups and repeated topic reads. Show existing matches while relatives load and reuse known selections. Read posts and topics concurrently with independent access checks. Existing group selection reuses the topic response.
- Verify with the blocked-directory regression, standard suite and deployed navigation checks. Time visible messages from both inbox and Continue, plus picker readiness, in a separate two-person fixture. No design decision change.
- A staged message read also stalled beyond 25 seconds. Retry unanswered topic and message GET requests once after 1.8 seconds and show a refresh error if the second attempt exceeds 6.5 seconds. No write retries.

## 2026-12-29 · Share inbox and New conversation
The old split picker required a group decision before choosing recipients. The separate lists also hid unread activity. Share now combines personal and group conversations, offers message search, an unread reader, row actions, and a single recipient picker backed by the family directory. Add relationships with independent side filters, remove individuals and reuse an exact membership match. Branching stays in group topics.
Verify with one-to-one and group threads, unread order, interruption and retry, mixed relationships and exact matches. Check sender-only edits and deletion, membership checks, and deployed Home, Share and Family Tree navigation. Archive and manual unread reminders are device-local. No schema migration.

## 2026-12-29 • First invitation by passkey
- Tree and admin invitations to existing accounts required old passwords. The first-passkey flow and notice dispatch assumed a single member. Resolve each recipient from an authorized invitation, check unique matching contact records and sign in by stored credential ID and device handle.
- Send a one-use link valid for 30 minutes with the inviter’s personal note. Require fresh sender authentication and device verification for acceptance. Keep existing passwords, authorization, expiry and notices. Prompt the member to message the inviter in Share. No automatic sharing or personalized interview enrollment.
- Verify virtual device registration and return sign-in for multiple accounts, cancellation, replay, address change, new accounts, separate notices and navigation. Test fixtures never send email. The prototype remains deferred at Steve’s request.

## 2026-12-29 • Built-in face comparison
- Reproduce with a confirmed private tag and another photo, or with a reviewed photo in the same Share conversation. Oracle recognized three face locations on the sample but rejected the separate FACE_EMBEDDING call with HTTP 400. Both paths therefore lost name suggestions.
- Use Oracle face detection with five landmarks, align each eligible face and compare locally on the Famailink server with bundled OpenCV SFace. Keep existing limits, reference permissions, ambiguity checks, explicit confirmation and manual fallback. No saved vectors or new database fields.
- Verify three faces, one confirmed reference, a recompressed copy from another entry point, no automatic save, no cross-conversation lookup, no suggestions for ties or unrelated vectors, and full deployed navigation checks.

## 2026-12-29 • Share message alerts
- Reproduce by sending a message and a reply while the first alert stays visible. The worker reused one conversation tag without requesting another alert. The sender used normal urgency. Phone latency is still unmeasured.
- Request high urgency for Share and device tests. Ask for another alert when replacing a notification, or use each message’s notification ID where that option is unavailable. Keep device sound and vibration preferences, preview privacy, access and retry checks. [Design rationale](../designchoices.md#2026-12-29--share-message-alerts).
- Four of six new checks reproduced the old behavior. All six now pass, along with twelve access, retry and Share checks. At release, compare deployed navigation timing with the reviewed baseline. Measure consecutive alerts and tap-through on locked and backgrounded phones with sound, silent mode, Focus, hidden previews and muted groups.
- Lint, types and production build passed. All 384 tests passed across the main run and a separate Chromium passkey run. Compare candidate and production with the reviewed median/p95 in ms over 20 repeats per screen. Home 351.5/357, Share 353.5/359 and Family Tree 348/354.

## 2026-12-29 • Quick photos and optional face suggestions
- Reproduce by adding a private photo. Home and welcome offered capture, Tree lacked it, and the private store had no confirmed face regions. Reviewed direct messages required text.
- Save on selection in Memories and personal Media. Use owner-scoped revisions, optional details, confirmed tags and on-demand Vision. Prepare a reviewed direct conversation for a photo without posting placeholder text. Apply famailink/migrations/2026-12-29-private-review.sql before rollout.
- Verify immediate save, owner isolation, optional face matching across both entry points, later edits, separate recipient review and deployed navigation with disposable accounts.
- Oracle returned HTTP 400 for the existing FACE_EMBEDDING request on a group and a single crop. Independent detection returned three regions. Keep those markers available for manual confirmation. Matching logic is covered with simulated vectors. Recheck live comparison before calling automatic names verified.

## 2026-12-29 • Photo entry and Share viewer

Camera attachments used filenames as display labels in previews, replies and the viewer. Hide photo filenames and retain human captions and titles. Home previously required text and could only reference existing media. Add a private device picker and library on Home and Memories, plus photo-only private memories. Apply famailink/migrations/2026-12-29-private-photos.sql first. Verify upload without text, optional caption, reload, owner isolation, Share attachments and deployed navigation.

## 2026-12-29 • OpenAI pilot

Opting into the AI suggestion or requesting a reflection fell back to scripted prompts because both handlers called a gateway that returned 403 for billing verification. Use direct OpenAI with the existing sensitive production key, disabled completion storage, retention notices and per-request selection. Verify with synthetic category and reflection requests, blocked older consent, photo permissions and navigation comparisons on candidate and production.

## 2026-12-29 • Personal welcome pilot

Signing into Home after clearing device tutorials still showed no interview. Home had no server-side member welcome state. Added an enrolled-only Home flow with interests, occupation, goals, current focus, optional AI and private photo memories. See designchoices.md. Apply famailink/migrations/2026-12-29-welcome.sql before release. Verify with a disposable member, denied cross-member access, save and reload, explicit recipient choice and a stale write after clearing interview and incrementing revision. Run navigation on candidate and production.

Concise release notes for what changed, why it changed, and what to verify.

## Entry Template

- `Date`:
- `Change`:
- `Type`: UI | API | Data | Schema | Infra
- `Why`:
- `Files`:
- `Data Changes`:
- `Verify`:
- `Rollback Notes`:

<a id="famailink-release-1a"></a>
## December 29, 2026 · Famailink Release 1A

- **Home and Share.** Restore authorized photo teasers, hide controls and direct calendar access. Separate verified private chats from group topics. Continue active pairs, place branch links with passages and enable media replies. Keep previous audiences intact on expansion. Remove ordinary owner expulsion. Unify tutorial settings and show authorized counts.
- **Schema and performance.** The existing upload path had no source reference. A nullable indexed post reference now ties attachments to a current topic without copying text. Delay the background stream on short visits and retry interrupted Oracle handshakes only before application work starts.
- **Verification and recovery.** See the [release report](famailink-release-1a.md) for reproduction paths, permissions, assumptions, performance comparisons and rollback. Keep the column on rollback.

<a id="famailink-release-1"></a>
## December 28, 2026 · Famailink Release 1

- **Production.** Promoted the tested application tree from `0ab385a` to [Famailink](https://famailink-mvp.vercel.app/). All 356 tests passed. Production median / p95 in ms over 20 repeats each were Home 354 / 366, Share 349 / 356 and Family Tree 342 / 355. Home and Tree p95 rose 9 and 1 ms against Phase 0B. Earlier staging timeouts and cold connection delays are documented separately. Production access and interaction checks passed and all disposable rows were removed. No design decision change in the verification follow-up.

- **Code and schema.** Group text sends previously opened a second confirmation every time. Topic creation had no source reference. Show the current audience, validate it on send, and preserve original messages with indexed branch and reply references. The additive migration ran outside the request path.
- **Experience.** Five swipeable Home sections, a birthday-first banner and calendar, photo reply teasers, independent tutorial progress, manual branching and confirmed chronological Undo, author edits, emoji and a local meme composer. No AI processing, new tutorial copy or alerts.
- **Verify.** Exercise source navigation, changed recipients, branch permissions, stale counts, later replies, age visibility and per-feature reset. Compare the deployed build with Phase 0B. See the [release report](famailink-release-1.md) for measurements, assumptions and limitations.
- **Recovery.** Retain the prior deployment dpl_CkpGd9msLzdxSxEpLfmZ3UNhczS4 and both link tables. A previous build ignores reply placements. Before reverting after real branch activity, reconcile the active placements and topic references with the current code. Do not drop the tables.

<a id="famailink-connected-local"></a>
## December 28, 2026 · Connected Home, Share and Memories

- **Code and UX gap.** Home ranked calendar activity without conversation context. Finding a photo reply after later messages required scrolling. A separate story editor would introduce a second access model for a deferred feature.
- **Decision.** Prioritize direct and group unread conversations ahead of family dates. Reuse the calendar request, check recipients before sending, confirm group replies and deduplicate retries. Add Memories between Share and Tree. Search live Share sources and return to the exact attributed answer. No Life Stories code, migration, AI or copied history.
- **Release.** Promoted `ad843b0` on [Famailink](https://famailink-mvp.vercel.app/) as `dpl_CkpGd9msLzdxSxEpLfmZ3UNhczS4` in sfo1. The first staging upload was empty because git archive was scoped to the app subdirectory twice. Rebuilt from the root with repository line endings, verified all 309 archive entries and matched all 308 uploaded source hashes. The CLI omitted .gitignore. Verified the alias before testing production.
- **Checks.** Lint, types, production build and 352 tests passed. Synthetic fixtures covered multiple replies, deleted sources, current membership, blocks, direct messages, recipient review and retries. Oracle accepted the search and inbox reads. Staging and production each passed 16 access checks including five signed-out denials, account mismatch rejection and private response checks. Confirmed five tabs and an empty Memories view for an isolated member. The live check did not send messages or read real family conversations. Each of the three disposable fixtures had eight rows removed and zero remaining.
- **Performance.** [20 repeats per screen and separate first visits](../famailink/IMPLEMENTATION-PLAN.md#connected-release-results). All 60 live repeats finished in 388 ms or less. Home median and p95 increased and Tree p95 rose 1 ms. No timing thresholds were changed. Retain physical phone and large family checks.
- **Design review.** An example with a single reply had been treated as a storage constraint. Future walkthroughs compare realistic alternatives and show limitations. Grouped replies are a separate prototype decision.
- **Rollback.** Restore the Phase 0B deployment without undoing Share activity.

<a id="famailink-navigation-0b"></a>
## 2026-12-28 (Famailink Phase 0B, live)

- **Code and configuration.** Repeating the deployed Home → Share → Tree → Home circuit measured Home p95 of 1,117 ms and Tree p95 of 1,535 ms. Home made a second authenticated request. Tree waited for sequential membership and administration queries. Virginia compute also made repeated trips to Phoenix.
- **Mitigation.** Run the app in San Francisco (sfo1). Tune fetch sizes for graph and group member reads. Batch calendar metadata and use the authenticated Home render for tab visits. Stream the authorized membership projection after the Tree map. Keep the existing fallback, access checks and live refreshes. No new fields or lasting production data changes.
- **Evidence.** Five paired read-only checks after warmup from the development machine measured median people, relationship and household reads of 138, 223 and 86 ms with the original options and 48, 46 and 47 ms with larger buffers. All three row counts matched. The combined calendar SELECT ran on Oracle. These are query timings, not deployed navigation measurements.
- **Deployment.** Promoted `aaeb7c8` as `dpl_H3SSTZmifceBariTL6xhcN4QsVfh` after lint, type checking, 327 tests, production build and staged access checks passed. The separate Home messaging draft stayed out of the release.
- **Verification.** All 60 repeat visits finished within 366 ms. Home, Share and Tree p95 fell to 357, 359 and 354 ms. The first Tree visit took 644 ms. See the [paired results](../famailink/IMPLEMENTATION-PLAN.md#0b--keep-repeat-navigation-under-500-ms). Four signed-out reads returned 401. Authenticated directory and unread responses used `private, no-store`. Both disposable fixtures were removed and verified empty.
- **Baseline approval.** Steve accepted Phase 0B and closed implementation and benchmarking. The Phase 0A reference missed simulated 1 ms increases on all three screens. Replaying the 63 production measurements against the new baseline passes and adding 1 ms to any screen triggers its warning. The regression tests check median and p95 separately. No runtime or data changes.
- **Follow-up.** Run the [regular navigation checks](../famailink/README.md#navigation-performance) on each release and report slowdowns. Check physical phones, larger families, account changes, revocation, blocking, retry, local dates and live delivery before final sign-off.
- **Rollback.** Restore Phase 0A deployment `dpl_AncUKLrbfzw8FSPB4N4aJwSkb5YK`, retaining current data and permissions.

<a id="famailink-navigation-20261228"></a>
## 2026-12-28 (Famailink Phase 0A, live)

- **Code issue.** On a fresh instance, opening Home, Share and Tree could repeat database setup before parallel reads completed. Warm visits still requested complete group rosters for a count, the group picker for inbox browsing and every relative’s profile for the map.
- **Change.** Move existing access, Share and notification definitions into an offline baseline. Let a later checkout recover after failed pool creation. Load the selected profile and group directory on demand, reuse live rules, overlap independent Home reads and request just the unread total. [Design rationale](../designchoices.md) and [measurement plan](../famailink/IMPLEMENTATION-PLAN.md).
- **Data.** No schema change or new fields. Repeat [read-only preflight](../famailink/migrations/README.md) before deploying. The baseline does not replace later migrations.
- **Evidence.** The controlled first-use check dropped from 88 access setup attempts for Home, 176 for Tree and 19 for Share to zero in each path. Repeat checks stayed at zero. On December 28 the configured Oracle connection resolved all 17 baseline tables and required columns, verified 28 valid indexes with expected keys and parsed the new unread statement. The existing media link definitions and family-scoped indexes agree with the repository Oracle schema. No migration was applied. Physical phone timings remain unverified.
- **Release.** Isolated `f34b9dc` from pending Home messaging changes. The release passed lint, type checking, the production build and 312 automated tests with two skipped. Promoted `dpl_AncUKLrbfzw8FSPB4N4aJwSkb5YK` to [Famailink](https://famailink-mvp.vercel.app/). Staging and production checks covered ordinary login, Home, Share, Tree, relative profile, directory, unread total and signed-out denials. Both sets of eight disposable test rows were removed and checked. No invitations or messages sent.
- **Performance.** Across 20 repeat circuits after the first visit, median combined waiting fell from 3.336 to 2.983 seconds. Share reached the one-second p95 goal. Home and Tree remain above it. No browser exceptions or API errors were observed during timed runs. See [test conditions and per-screen results](../famailink/IMPLEMENTATION-PLAN.md#phase-0a-measurement-procedure).
- **Follow-up.** Check physical devices, larger families, two-device unread reconciliation and expiry before closing this phase.
- **Rollback.** Restore the prior deployment `dpl_HVrMT8GdiMa44riWvnAWNEGckNio`. Optional server timing logs were left off. Retain existing database objects.

<a id="famailink-settings-20261227"></a>
## 2026-12-27 (Famailink Settings and guided tours, live)

- **Code change.** After activation the app opened the invitation panel. Settings mixed administrative tools and personal rules, and blocking used a native list. The reviewed experience existed only in the offline prototype.
- **Release.** Offer the introduction, optional lessons and replay from the initials. Group personal choices in Access & Sharing with searchable individual controls, family defaults and exceptions, blocked people, muted groups and advanced rules. Keep authorization, Share membership, sign-in and the unpublished Home messaging work outside the change.
- **Storage.** Applied the additive family settings migration using Famailink’s Oracle connection. The inheritance table started empty with four validated constraints. No member backfill. The editor stores field exceptions and preserves conversation sides separately. See [schema notes](data-schema.md#famailink-sharing-preferences-2026-12-27).
- **Checks.** The isolated release passed 304 tests, including virtual passkey enrollment, plus lint and type checks. A local production build completed with an existing CSS compatibility warning in memories.css. The final Vercel production build passed. All 285 uploaded files matched the release archive from `786b863`.
- **Deployment.** Promoted `dpl_HVrMT8GdiMa44riWvnAWNEGckNio` to [Famailink](https://famailink-mvp.vercel.app/administration). Signed-out routes required login and the new API returned 401. A disposable member signed in normally on staging and production. Verified Settings, tutorials, sharing pages, advanced tools, Home, Share, Tree, 15 defaults and family search data. Member access to the admin section redirected to Settings. Staging also verified a family switch, recomputation, stale-write rejection, an individual exception inheriting the media default, and block and unblock. Removed both sets of test records. No invitations or messages sent.
- **Coverage.** Tutorial interaction and keyboard search were checked in component tests. The deployed checks used HTTP and did not exercise a real invitation, device notifications or group alert changes. No design decision change during verification.
- **Rollback.** Before rollback check for diverging profile and conversation sides as described in the migration notes. Keep existing member choices.

## 2026-12-27 (Famailink passkey notification fix, live)

- **Release.** Promoted `ba2b079` as `dpl_FzW6v7FUeVRrwnPJvUuZGoKK1SRw` after matching all 274 uploaded files to the tested source. All 299 tests, lint, type checks and production builds passed. No design decision change.
- **Verified.** Reproduced ORA-01745 with the old claim. Ran the release dispatcher against Oracle with temporary jobs, simulated email and rollback. One failed notice retried independently and a third run made no sends. Repeated after promotion. Both real notices stayed sent at one attempt each. Gmail showed no duplicates and no matching bounce. No live mail or shared push job was triggered.
- **Live checks.** Confirmed the production alias, login, password recovery, welcome page and passkey options. Anonymous requests to private pages required sign-in and the retry endpoint returned 401. See the [incident below](#famailink-notice-bind-20261226).

<a id="famailink-notice-bind-20261226"></a>
## 2026-12-26 (Famailink passkey email recovery)

- **Code issue.** After first enrollment both notices remained pending at zero attempts. The claim in `lib/auth/pilot-delivery.ts` used `:prior`, a reserved Oracle name. Running the exact statement with a nonmatching ID and rollback reproduced ORA-01745 before any Gmail call. SQLite accepted the bind, so the earlier simulation missed it.
- **Fix.** Rename the parameter to `:expectedAttempts` in the statement and bind object, retaining the pending-state and attempt-count checks. The regression fixture now rejects the old name. No design decision change. No schema or authentication changes.
- **Verification and recovery.** The same Oracle probe succeeded after the fix. Confirmed no previous messages and matched both recipients against the invitation and their existing accounts. Used the corrected claim and final update with the existing templates and connected Gmail account for just the two queued notices. Both rows showed sent with one attempt each. Verified two separate Gmail messages and the coordinator inbox copy. The recipient’s inbox is outside the connected mailbox.

<a id="famailink-first-key-20261226"></a>
## 2026-12-26 (Famailink single-use invitation, live)

- **Code and design change.** The existing invitation required a password and sent a returning user through recovery before setup. The new administrator-reviewed, 30-minute link authorizes one first enrollment for the pinned pilot account. Older links keep their password checks. Require device verification, recheck eligibility and atomically commit membership, passkey, acceptance and two private registration notices.
- **Verified.** Release `7f75a66` passed lint, type checking, production builds and 299 tests in 52 files. Verified virtual device registration and sign-in, single-use enforcement, stale credentials, rollback, one-link MIME rendering and independent mocked email retries. All 274 deployed files matched the release archive. Applied the additive notices table with eight enabled, validated constraints. See [migration and rollback](../famailink/migrations/README.md#single-use-enrollment--december-26-2026).
- **Production.** Promoted `dpl_HRddx8JA738nWcVj2nL1KB8BunQX` and verified its live alias. At 390 and 1120 pixels an invented fragment was stripped from the URL and denied, and password and passkey login choices remained available. The private review page redirected to sign-in, private APIs and cron denied anonymous requests and incorrect origins were refused. Used direct checks because the legacy validation script synthesizes a cookie without the required credential version. No design decision change in this verification update.
- **Hold.** One original invitation remained pending. Zero new links, passkeys, grants for the pilot or queued notices. No password changes or sends. Real delivery, acceptance and physical device verification require Steve’s approval of the final invitation.

<a id="famailink-passkey-pilot-20261226"></a>
## 2026-12-26 (Famailink spaced usernames and optional passkeys, live one-person pilot)

- **Code issue.** A compacted invitation for an existing spaced username passed password verification and committed access before session creation failed with the shortened name. The regression fixture failed at the acceptance API. Preserve the verified local login through invitation acceptance and session readback. Keep shared credentials unchanged.
- **Design change.** Steve selected passkeys with password fallback and a one-person rollout. Require current password proof before enrollment, device user verification, a pinned HTTPS origin and a current app grant. Use SimpleWebAuthn, single-use challenges and a revocable public key. Add setup, sign-in, Settings and recovery paths. The local sample demonstrates the one-button invitation. No invitation is authorized by this entry.
- **Local evidence.** All 284 tests across 51 files passed, including user-verified enrollment and sign-in with a Chromium virtual authenticator, revocation, wrong account, password changes and the spaced username regression. Lint, type checking and the production build passed. Checked the simulated invitation at 320, 390, 736 and 1120 pixels. These results do not establish deployed Oracle or physical device behavior.
- **Release.** All 279 tests in 51 files passed on the clean release, excluding unrelated local changes. Verified all 266 uploaded source files against `fca2298` and promoted `dpl_EA6e1wD5Z7owMEb7MFYiWcqr9mhA` to [production](https://famailink-mvp.vercel.app). Applied the Oracle migration and verified both new tables and 12 validated constraints.
- **Production checks.** Checked password fallback, the passkey button and password recovery at 390 and 1120 pixels. Protected pages redirected to login and private APIs returned 401. Sign-in options required user verification on the production domain. Signed-out enrollment and wrong-origin requests returned 403. Both passkey tables remained empty and the existing invitation stayed pending. No invitation was sent or password changed.
- **Remaining trial and rollback.** Hold the invitation for Steve’s explicit approval. Verify activation, enrollment, sign-out and sign-in on the pilot member’s own device. See [passkey rollout](../famailink/migrations/README.md#famailink-passkey-pilot--staged-for-review) to disable the pilot with the two server settings while retaining the username fix. No design decision change in this verification update.

<a id="famailink-landmark-review-20261225"></a>
## 2026-12-26 (Famailink nearby landmark review, live)

- **Code and design change.** Reproduce with a Radcliffe Camera photo, a Sheldonian Theatre prediction and a family caption. Analysis previously requested a single match, used GPS for the city and used family text for the story. One opted-in request can now return five visual matches. Combine them with an offline site lookup and name matches in this authorized photo’s Share context. Show evidence, reference images where available and source filters. Keep manual correction, Ask family, skip and explicit review.
- **Data.** No migration. Only the approved name and evidence go into the existing review. Landmark evidence now also accepts nearby and share. No coordinates, rejected options or distances are added to reviews. See the [offline index and photo credits](../famailink/README.md#landmark-comparison).
- **Release.** Pushed `c8144d6` and deployed its Famailink archive to [production](https://famailink-mvp.vercel.app) as `dpl_69WVB36VvuwxtTN6bMfQPJ8TCDvA`. All 275 tests, lint, typecheck and build passed. Both indexes were present in the route trace.
- **Oxford retest.** Google returned no confident match for the night view or the small daytime and theatre copies. The full daytime frames also had no clear match. On the [daytime Radcliffe Camera crop](https://commons.wikimedia.org/wiki/File:Radcliffe_Camera_on_Radcliffe_Square.jpg), Google consistently guessed The Sheldonian Theatre. Without GPS or a family name clue, Radcliffe Camera was seventh under More places. With synthetic GPS and the library caption it ranked first. With a competing theatre reply it ranked second. The night copy with synthetic GPS and a sample family caption ranked Radcliffe Camera first in the production phone view. A reply mentioning Sheldonian Theatre supplied a separate clue. The sample caption used the supported round library in Radcliffe Square alias.
- **Live checks.** At 390 pixels the photo and reference fit side by side. Verified no autosave, explicit confirmation, readback by another member, stale edit rejection, outside and anonymous denial, and identical original bytes. The no-consent control and a photo with three faces used no Google reservations. The test consumed 9 reservations. Removed 71 disposable rows and 10 test objects. No design decision change in this verification update.
- **Rollback.** Disable the external integration if necessary. Keep the expanded evidence validator when reverting the picker so reviews using the two additional evidence values remain readable.

<a id="famailink-photo-places-20261225"></a>
## 2026-12-25 (Famailink places and family stories, production release)

- **Code and schema change.** Analyze a photo without faces. The old editor suggested a generic scene and prompted for people. The analyzer read only the capture date and the review schema lacked place and photographer details. Add a checked JSON field to the existing locked review, keep its original date evidence, and use the existing description for the approved family story.
- **Design change.** Steve approved offline city hints from original GPS, explicit photographer credit and family review of the current photo’s Share context. Optional Google landmark detection requires a dedicated key, explicit consent, a successful face-free Oracle check and a separate 900/month budget. The Phoenix Oxford sample returned null faces with model version 2.0.13 and no errors. Reject missing detection signals and partial failures. No family metadata is sent to Google.
- **Verification.** Applied the [additive migration](../famailink/migrations/README.md#photo-memories-places-rollout). The original review remained, all six constraints validated and the counter started at zero. Lint, typecheck, 269 tests and production build passed. Restore the preceding app if needed, retaining the new data.
- **Live checks.** Deployed `a6dc7c5` from the committed Famailink directory. The production alias resolved the Oxford sample’s synthetic GPS, device and camera date. A copy without metadata returned unknown values. Two isolated members verified the caption, no autosave, optional credit, saved readback, stale edit rejection, no new person links and unchanged bytes. Anonymous and outside accounts were denied. Both objects and all 24 temporary rows were removed. Google usage remained zero during this first check.

- **Landmark rollout.** Enabled Cloud Vision on Eternal Family Link, created a Vision-only key and saved it as a production-only Vercel secret. Redeployed the unchanged release and verified the live alias picked it up. A request without consent and an opted-in photo with three faces used zero landmark reservations. An opted-in Radcliffe Camera image without EXIF reserved one request and returned “Landmark search unavailable.” Google confirmed no billing account was linked to the project. [Vision setup](https://cloud.google.com/vision/docs/setup) requires billing. No billing changes were made. After billing is linked, retest the metadata-free sample, confirm the actual suggestion and check second-member readback. All 26 temporary records and three test images were removed. No design decision change.

<a id="famailink-tree-20261225"></a>
## 2026-12-25 (Famailink family tree, live)

- **Release verification.** Promoted `93c9e49` (`dpl_Do1DKwXWSAr88YkE7GW8pz1d4vp7`) to [Famailink](https://famailink-mvp.vercel.app/family). All 257 tests, lint, type checks and the production build passed. Confirmed the deployed membership source matched the corrected file. Normal disposable logins rendered the four Tree controls on both Tree and welcome, Home notices, Family, Preferences and Share. The signed-out screens directed visitors to login. All four new API paths rejected anonymous requests. The post-fix runtime check found no family or Tree errors. Removed the disposable accounts, relationships and profiles. No design decision change during promotion.
- **Limits.** The older production validator reported 23 failures. It lacks the required credential version and expects an HTTP redirect where the app streams a login redirect. With normal sign-in, catalog, preview, recompute status, defaults and exceptions all returned 200. Historical recompute results and administrator-only screens were not revalidated. The cron secret is configured. The next scheduled execution, physical phone gestures and actual invitation mail delivery remain unobserved.

- **Production checks.** Applied the four-table migration and verified all eight named objects. On release `a108897`, isolated disposable accounts confirmed regular login, the full 168-hour deadline, sibling objections, private suggestions, rejection of an unconfirmed death and immediate succession after confirmation. Removed the test records from all nine affected tables. No real invitations or messages were sent.
- **Tree rendering correction.** After sign-in, opening Tree returned HTTP 200 but the React stream failed. Vercel logged a server component serialization error. The membership dictionary returned from `loadNetwork` had a null prototype. Keep the internal lookup and return a plain record to React. The new assertion reproduced the failure. Check the signed-in page content and runtime errors as well as HTTP status. No design decision change for this correction.

- **Why.** On phones the detail panel followed a tall map, dragging from a card failed and Parents disappeared at zero. Both ends of invitation processing relied on admin status. The tree lacked a way to record a new person, approve an edit or inspect its author.
- **Tree and welcome.** Test search, card drag, pinch, Fit, Back, Me, path steps and zero, one and two recorded parents on a phone and desktop. Try a failed load and retry. Activation opens the new member’s tree with invitation suggestions. Regular sign-in keeps its existing destination.
- **Invitations.** Active members can invite eligible connected relatives as regular members. Keep administrator grants separate. Prefer the saved contact, allow entry if missing and require a parent or administrator to replace it. Only the recipient receives the link. Confirm expiration, withdrawal, changed eligibility, existing credentials, replay prevention and failed delivery with controlled accounts.
- **Family authority.** The first draft could make someone an approver simply by linking an existing child. Every change to an existing person’s parent links now enters the same 168-hour review, including changes from the parent side, missing parents, sibling links and duplicate matches. A new child added to one's own family can be recorded immediately. Confirm that parents retain authority for life, multiple appointed admins can serve simultaneously and removal targets only appointments in the selected immediate family. Check corrections, family scope, blocks, stale decisions and transaction rollback.
- **Review and notices.** Check in-app Home notices and Requests from two controlled accounts. Confirm that no approval is possible before expiry, that an objection prevents automatic processing and that only an independent app administrator can resolve a dispute with a recorded reason. Verify sender, requester, objector, decision maker, deadlines and outcome in Activity. Verify the scheduled route rejects missing credentials and retries safely. The daily job and Home or family page catch-up apply due changes after the seven-day cutoff. Disputes remain paused. No external mail or push is generated by a family notice.
- **Share and succession.** Previously a successful send cleared the draft with no event follow-up. Check a typed announcement, an untyped message, a reply and a photo caption. Text recognition runs on the author’s device. Test neutral text, retry, dismissal, deferral and confirmation as two viewers. No post text is copied into a prompt or activity. Review explicit confirmation of a death with disposable profiles only, then verify remaining living parent authority, succession, invitation withdrawal and the existing Home and profile death displays.
- **Additional checks.** Blocking a sibling previously dropped them from the notice list. Verify the request cannot start if a block prevents full review, and becomes stale if the block persists at expiry. An unrelated app administrator could see routine activity and the older invitation flow skipped recorded deaths. Test both invitation paths against a deceased profile and verify app administrator access to disputes and email requests only. The birth review previously fixed the sender as a parent. Check that a relative can select the actual parent and see both parents before submission.
- **Release.** Apply `famailink/migrations/2026-12-25-tree-changes.sql` before enabling the new routes. No backfill. Verify `FAMAILINK_APP_ORIGIN`, outbound mail and the existing `CRON_SECRET` for `/api/tree/process`. Exercise deployed Oracle transactions, permissions and phone controls with disposable profiles. Revert the app if needed, suspend the new scheduled route and retain audit rows. Withdraw outstanding member links before reverting to an admin-only release and review committed changes individually.

## 2026-12-24 (Famailink Vision spending safeguards, live)

- **Production.** Promoted `2250279` (`dpl_PZixxjs3L4B9azGXJ345X9iP3tJa`) to [Famailink](https://famailink-mvp.vercel.app/administration) after lint, type checks, build and all 219 tests passed. Verified the production alias. No design decision change during deployment.

- **Cause.** Repeated Analyze photo requests and optional comparisons previously went directly to Vision after photo authorization. No shared limit prevented concurrent sessions from incurring charges. This is an application safeguard. The Phoenix service-limit rejection is an independent OCI issue.
- **Changes.** [Design decisions](../designchoices.md) cover a shared monthly ceiling, daily allowances, manual fallback and Settings approvals through the administrator-only usage route. The Oracle tenancy has monthly actual-spend alerts at $1, $5 and $10. These alerts cannot stop spending.
- **Release.** Applied [the counter migration](../famailink/migrations/2026-12-24-vision-budget.sql) before promotion. Set FAMAILINK_VISION_MONTHLY_LIMIT to an integer from 0 to 4500 to lower the cap, including zero to pause. The cap counts Famailink feature attempts from migration onward. Review other tenancy usage separately.
- **Checks.** Verified the Always Free instance, two valid tables and both limits with rolled-back SQL checks. Staged and live tests rejected anonymous usage reads, non-admin reads and approvals. At 25 attempts the test member retained manual review without sending a Vision request. An allowed sample request reserved three operations and received the manual fallback. The direct Phoenix probe still reported the synchronous transaction limit before account upgrade. Removed all 18 fixture rows and the sample object. Preserved the three monthly operations. Logs showed a Node URL deprecation warning. The admin approval flow passed simulated tests at phone and desktop sizes. A live admin grant remains untested. Reverting to the prior build would remove enforcement.

## 2026-12-24 (Photo Memories and Home announcement audiences, live)

- **Production.** Promoted the staged Next.js build of `fc13291` (`dpl_EYSdFjkiG3XX8MjWvymAy9h65DvT`) and verified the [Famailink production alias](https://famailink-mvp.vercel.app/). The previous build was `a8d2fc1`. All 212 tests, lint, type checks and the production build passed. No design decision change during deployment.

- **Cause and reproduction.** Open a Share album and link people. The original form could save only photo-wide names and a full date. Home required a Share group even for an announcement to siblings. The old form, validator, mandatory thread ID and membership join all assumed a group. These are code and schema changes. No family record repair is required.
- **Decisions.** Steve approved the separate face review and subscriber-only audiences in [design choices](../designchoices.md). Photo Memories retains confirmed regions, date precision and evidence, supports manual taps and optional OCI suggestions, and links confirmed names without changing access. Family questions use the existing reply action. Home freezes the reviewed recipients, rechecks access and subscriptions, and keeps old group announcements and events separate.
- **Migration.** Applied [the migration](../famailink/migrations/2026-12-24-memories-announcements.sql) once before promotion. Verified three valid tables, an enabled and validated audience constraint, and the existing announcement’s original group and item IDs.
- **Checks.** Two isolated accounts verified signed-out rejection, a manual face tap at 390 pixels, estimated year, stale save rejection, unchanged original bytes, topic and group access loss, author-only recipient details, exclusions, an identical retry with one recipient row and subscription revocation. On the live alias at 360 pixels, opened the saved tag from Share, opened the question editor and excluded a subscriber. Sent no family messages. Removed all 26 test rows, both image objects and temporary credentials. Verified zero remaining test rows and both objects absent.
- **Service limit.** Analyze photo returned the manual fallback on the staged and live URLs. The same signed Vision request in Phoenix returned HTTP 400 for `sync-transactions-per-second-count`. Isolated face detection, classification and embedding requests returned the same limit. Check the tenancy limit before retesting automatic suggestions with disposable photos. No quota or region changes. Name comparison uses up to three reviewed photos from the same topic. No face vectors are saved.
- **Monitoring.** One Share navigation timed out with an Oracle connection failure (NJS-500/NJS-521). A separate database checkout timed out, then a fresh check and the live Share browser retry passed. Runtime logs also showed Node URL deprecation warnings. No log drains configured. Monitor connection failures. Physical phone rotation and a real family question and reply remain unverified.
- **Rollback.** Restore the previous app release while retaining migrated rows and tables. Earlier Home reads ignore threadless announcements. Preserve new data and reconcile any edits made by the older tag editor before resuming.

## 2026-12-24 (Famailink Share and Settings, live)

- **Production.** Promoted `a8d2fc1` (`dpl_FqaWfaXeF8HdUFHwRe2HdPmMArky`) to [Famailink Share](https://famailink-mvp.vercel.app/conversations). The immediately preceding build was `2858784`. All 194 tests, lint, TypeScript and production build passed. Vercel assigned the production alias to the same build that passed repeated staged sign-in, Share, Settings and topic checks. No design decision change.
- **Validation.** Tested local account sign-in, member dialog, groups, notification options, attributed messages, reply links and compact photo details in Chromium at 320, 390 and 1240 pixels. Confirmed the correct local time in UTC and Denver without rendering errors. Live messages arrived in roughly 3–6 seconds in two trials. One reply test timed out before a saved reply was confirmed. A fresh repeat verified a successful save and live arrival. The final deployment’s logs showed Node URL deprecation warnings on media requests and no repeat of the Oracle checkout error in the validation window. On a small phone viewport the reader kept their position when scrolled up. The new message remained unread until jumping to the latest. Muting kept the unread count and prevented a queued alert. Checked the daily job schedule and rejection of unauthenticated calls. Used simulated worker events for hidden previews and tap-through. Physical background alert delivery and the next scheduled run remain unverified.
- **Validation limits.** The older `famailink:validate:prod` script still creates a synthetic session with no credential version, expects a server redirect where Next also redirects in the browser, and assumes past recompute history. Verified with regular disposable logins and browser navigation. Fresh test accounts have no old recompute jobs or maps. Production auth was unchanged.
- **Cleanup.** Confirmed a removed member lost access to the messages and original photo. Removed the test group, messages, accounts, temporary login files, notifications and photo assets. Verified zero remaining test records and missing original and thumbnail objects.

- **Cause.** Open Share, a group and a topic with photos. The old thread repeated reply forms and management actions, and it placed replies under individual posts. Activity from another member could require a refresh. The client had no live change listener, and failed notifications could wait for another send. These were UI and delivery code issues. No data repair or schema change.
- **Changes.** Added compact unread rows, member dialogs and group options. The thread shows senders and replies in time order with one composer, smaller albums and people links in photo details. Home initials open Settings, including device alerts, previews, a test alert and muted groups. See [design choices](../designchoices.md).
- **Delivery.** Signed-in views refresh on change or reconnect. Chat follows new arrivals at the bottom and preserves the reader's position higher up. Sending reads back the saved item. Background delivery reserves pending work, checks eligibility, sends concurrently within limits and retries transient failures. A protected daily job checks for remaining eligible work.
- **First release.** Passed all 190 tests, lint, TypeScript, the service worker syntax check and the production build. Configured `CRON_SECRET` for production. Promoted `4c97436` (`dpl_9N8KkFtMTPgojyRdQeLaGj8jAF4d`) after two regular test accounts verified sign-in, sender and unread queries, a partial receipt, the update stream, photo links and original bytes. The prior deployment was `dpl_6f6a8Jt5TP818UUJYwhY4tgwJ5vT`.
- **Time zone correction.** Loading Share with a group in Denver reproduced React error 418 because the server rendered Dec 24 at 3:34 AM and the phone rendered Dec 23 at 8:34 PM for the same instant. UTC reproduced no error. Keep the machine-readable timestamp and format the visible label only after the browser mounts. Added a regression test for the initial markup and localized display. Verify both time zones on the deployed build. No design decision change.
- **Deployed follow-up.** Promoted `2858784` (`dpl_DvtWRiHb2C5DDk1dxJVjSRZiRSQT`). Verified consistent initial markup and correct phone times in Denver and UTC. The two-browser test showed a delivered message, correct alignment and a linked reply.
- **Oracle checkout.** Reopening Share and Settings across browser sessions exposed four failed page requests. The Oracle driver reported recoverable NJS-500/NJS-521 disconnects while establishing a connection. The Famailink client propagated the first checkout failure immediately. Two targeted tests reproduced the missing retry. Retry a recoverable disconnect once after 200 ms, strictly before the database callback. Verify the retry limit, unrelated error propagation and absence of repeated writes. No data repair, authentication or pooling policy change. No design decision change.

## 2026-12-23 (Coming suggestions, live)

- **UI and API.** The signed-in Coming page was a fixed list of four ideas with no way to collect responses. Added AI history builder exports as a planned feature and a private form for ideas and improvements. Members can open their own submissions. Enabled administrators can review all submissions, newest first. No suggestions are emailed, posted to groups or added to the roadmap automatically. See [design choices](../designchoices.md).
- **Migration.** Applied the [suggestions migration](../famailink/migrations/README.md) to the Famailink production schema before promotion. Confirmed the People key, five columns, eight enabled and validated constraints and three valid indexes including the primary key. No backfill or changes to member permissions.
- **Release.** Promoted `0d56ee7` to [Coming](https://famailink-mvp.vercel.app/coming) on Vercel (`dpl_6f6a8Jt5TP818UUJYwhY4tgwJ5vT`). Confirmed the public alias and build label. To roll back restore `dpl_EkjeykUbsdeZMwzwXg9pti7hyU12` and retain the records. No design decision change during promotion.
- **Validation.** All 182 tests, lint, type checks and the production build passed. Staged checks covered page access, creation, identical retry and privacy. All 17 live checks passed in Chromium and the API, including layouts at 320, 390 and 1240 pixels, own history, second-member isolation and anonymous denial. Verified administrator visibility and paging using the app's Oracle queries. Demotion was tested with simulated grants. No live administrator account changes or administrator browser sign-in. Removed all temporary QA submissions and verified their absence.

## 2026-12-23 (Famailink release, live)

- **Production.** Promoted `0f38661` to [Famailink](https://famailink-mvp.vercel.app/) on Vercel (`dpl_EkjeykUbsdeZMwzwXg9pti7hyU12`). Verified both the live alias and the build label. Restore `dpl_FhVJK4F9pyizpu9PTFiD7Z1aXjNA` to roll back. No migration or family import. No design decision change during promotion.
- **Deployed checks.** Confirmed staged sign-in, the signed-out Coming redirect and anonymous import denial. All 24 live navigation and access checks passed after waiting for Home to finish loading. Covered a dedicated member login, 320, 390 and 1240 pixel widths, the four ideas, both settings menu paths, Tree, Preferences, Share, and denial of the importer page and API. Eleven additional checks passed for icon sizes, worker registration, phone instructions, clean links and dismissal in Chromium with Pixel 5 and iPhone 13 emulation.
- **Remaining checks.** Physical phone installation and an administrator import on isolated data and storage remain unverified. No live pilot slot was used. The pilot supports one conversation with no automatic topic sorting.

### Famailink account navigation

- **UI change.** The shared header duplicated Privacy & Notifications in the tabs and initials menu. The first revision removed the duplicate but placed Share third and had no Coming page. The final order is Home, Share, Family Tree and Coming, with four columns on phones. The initials menu retains settings and sign-out. The signed-in page at `/coming` lists ideas for recipes, games, calendars and phone help. See [design choices](../designchoices.md). No changes to roles, data or APIs.
- **Verification.** All 175 tests, lint, type checking and the production build passed. Verified tab order, active state, login redirect, page content and the initials menu. The compiled app includes the new route and the four-column phone layout.

### Famailink WhatsApp import pilot

- **Code change.** Share accepted individual files but had no way to read exported histories. Posting them as new messages would misattribute senders and trigger alerts. Administrators can now preview a ZIP or text with media, match senders and confirm one existing group's audience. A transaction publishes one marked conversation with historical dates and read state. Older posts load in pages. See [design choices](../designchoices.md) and [pilot notes](../famailink/README.md).
- **Data and rollback.** No migration or live import. A confirmed import writes private media and Share records. Reverting the build removes the importer but leaves saved data intact. Review unposted finalized media separately if a transfer is abandoned.
- **Verification.** All 173 tests, lint, TypeScript and the production build passed. Both import routes appeared in the build. A synthetic export preserved 10,000 equal-time messages in order and rejected an extra message. Before using a real export, test on an isolated deployment and database. Verify admin and audience checks, unavailable media, chronological paging, protected files, retry, duplicate prevention, no historical notifications and normal new replies. Keep production validation to preview until the family history and audience are confirmed.

### Install Famailink

- **Code change.** Opening a link on a phone gave no in-app installation action. Share alone registered the worker and checked for push APIs before checking Apple installation requirements. Sign-in and Home now offer Install Famailink. Share offers the same help on iPhone and iPad before testing push support.
- **Behavior.** Use a captured browser prompt once per offer. Provide manual platform instructions, clean link copying and separate alert setup. A dismissal or unavailable browser feature leaves sign-in usable. No authentication, notification permission, API or database changes. See [design choices](../designchoices.md). Prototype review deferred.
- **Verification.** The compiled sign-in, Home and Share pages include the prompt listener and install button. The live manifest, service worker and three icons were reachable and icon dimensions matched. On physical phones verify a fresh Android Chrome install, iOS Safari Home Screen installation, standalone launch and opt-in alerts.

## 2026-12-22 (Famailink birthday details, live)

- **Code change.** Selecting a birthday on Home showed a date, summary and profile link. The calendar response had no portrait or named relationship path. Home now derives a shortest path through visible relatives and batches eligible image metadata for upcoming birthdays. The dialog loads the protected image on selection and keeps the path and profile link available if the photo fails.
- **Privacy.** Keep subscription, Vitals, block and media checks separate. Exclude conversation media and label a linked fallback as a family photo. No migration or data edits. See [design choices](../designchoices.md).
- **Verification.** All 152 tests, lint, types and production build passed. A read-only Oracle check matched all 19,184 directed paths to recorded edges. Before viewer permissions, the query found 20 designated headshots and 22 other linked family images.
- **Released.** Promoted `48b6815` to [Famailink](https://famailink-mvp.vercel.app/) on Vercel (`dpl_FhVJK4F9pyizpu9PTFiD7Z1aXjNA`). Restore `dpl_Db2Mmq2XQDoEsqoNXzQfVf1YdcqV` to roll back.
- **Deployed checks.** Staged and live tests used isolated accounts, real calendar and permission checks and simulated image responses at 390 and 1220 pixels. Verified portrait selection, family photo, withheld and failed images, family path and both anniversary links. Removed the test records and verified 143 people, 340 relationships and five grants. Signed-in production Home showed paths on all three upcoming birthdays, one real protected headshot and two initials. Physical phone testing remains separate. The log scan found a Node DEP0169 deprecation warning on the successful image request.

## 2026-12-22 (Famailink family tree and personal details, live)

- **Code issue.** Select a child-in-law or a niece or nephew with children in Family Tree. The server limited the graph to named categories, dropping both recorded parents for one visible relative and 52 children across 36 parents in Steve's view. Missing reverse categories hid 42 sets of Vitals. Tree identity depended on Vitals, and the male fallback produced 19 incorrect avatars.
- **Changes.** Traverse recorded parent and spouse links in both directions, retain named categories and mark additional relatives as Extended family. The focus panel lists available relationships and centers the recorded parents when selected. The map uses direct links even in a household with one recorded parent. Name, gender and relationships remain visible. Missing gender uses a neutral avatar.
- **Access.** Personal details default to shared within the connected tree. Saved restrictions and profile blocks still apply. The per-person editor initializes custom choices from the owner's outgoing defaults. Group and invite eligibility remain separate. Additional relatives receive no automatic subscription or default access to media, stories or conversations. See [design choices](../designchoices.md). No migration or record edits. Steve deferred prototype review.
- **Verification.** All 149 tests, lint, TypeScript and the production build passed. Read-only checks using Oracle data found 139 connected people and no avatar mismatches. All 332 applicable map checks passed across 102 parent, 70 spouse, 99 sibling and 61 child views. Comparing the previous and new access calculations for 19,327 viewer/profile pairs found no changes in media, story or conversation grants and no explicit Vitals restrictions lost.
- **Released.** Promoted `0695aed` to [Famailink](https://famailink-mvp.vercel.app/tree) on Vercel (`dpl_Db2Mmq2XQDoEsqoNXzQfVf1YdcqV`). Restore `dpl_3banipCpKSGo4wUqkh9ayyVM4QtE` to roll back.
- **Deployed verification.** Before promotion, verified restricted Vitals, blocking and access boundaries with an isolated family. All 29 production checks passed, including navigation across four generations, avatars and sharing defaults in desktop and mobile browser layouts. In the signed-in Clark branch, Children listed all four children and Parents showed both parents for a selected child. No physical phone test. The post-release log scan found no errors.
- **Cleanup.** Removed temporary test records and confirmed the original totals of 143 people, 340 relationships and five access grants.

## 2026-12-20 (Famailink Home, live)

- **Feature gap.** Signing in or opening the app went straight to Family Tree. The app had no combined view of upcoming family dates and no storage for group events or announcements.
- **Changes.** Home is the default for ordinary sign-in, app launch, invite acceptance and password reset. A conversation link with both identifiers keeps its target across login. Home shows today and the following 29 local dates, links to Tree profiles, saves changed subscriptions together, and shows the latest 20 announcements across current groups. Failed saves keep drafts available for retry.
- **Design and data.** See [design choices](../designchoices.md). Personal dates follow current subscriptions, blocks and Vitals visibility. Both spouses must share Vitals for an anniversary. The calendar skips missing dates. Only 2 of 41 households had a wedding date in the read-only check. Applied the [Home migration](../famailink/migrations/2026-12-20-home.sql) once. Verified 10 columns, nine enabled and validated constraints including both foreign keys, and the valid four-column index.
- **Release.** Pushed `ba292c6` to famailink-mvp. Staged the committed Famailink application with production settings, then promoted the same build `dpl_3banipCpKSGo4wUqkh9ayyVM4QtE` to [Famailink](https://famailink-mvp.vercel.app). Rollback target `dpl_3GuMLQYxoJvVjgdgcM2nwELhKXLf` can run with the additive schema intact.
- **Verification.** All 144 tests, lint, type checking and the production build passed. The staged build passed 22 API and 30 browser and access checks. The live domain passed 28 checks including mobile and desktop sign-in, milestone links, group membership and removal. The initial desktop probe waited for a media control and timed out. A rerun verified the conversation URL and rendered title and observed successful posts and read requests. Chromium simulated a 390-pixel phone. Physical Android review remains separate. No error or fatal entries appeared in the deployment's 30-minute log scan.
- **Cleanup.** Removed both temporary Home items, their group, conversation and two disposable accounts. Oracle returned to 143 people and five Famailink grants. Rechecked constraints and index after cleanup.

## 2026-12-20 (Famailink photo and video albums, live)

- **Code issue.** Open Share and try to select a photo and a video together. Both library and file inputs lacked multiple selection, the change handler used only the first file, and one draft slot and retry ticket replaced each previous pick. The old picker test found zero multi-select inputs. Video capture lacked its own action and all files shared a 40 MiB default.
- **Changes.** The composer accepts up to 20 items across picks. Review and remove files, add a shared caption, then send once. Camera still takes photos and Record video requests video capture. The queue sends one original at a time, reports per-file progress and keeps failed items for individual or collective retry. Retry checks the existing publication before re-upload. A missing transfer with an expired write link can obtain a new link while its ticket remains valid.
- **Design and data.** See [design choices](../designchoices.md). Direct videos allow up to 100 MiB and other files 40 MiB subject to stricter server limits. Larger videos use incremental SHA-256 via `@noble/hashes`. The server bounds the read buffer to the verified size. Each file retains its own private original, post, replies, deletion and applicable tagging controls. Server-validated album positions in signed object paths group matching posts by sender, conversation and caption in selection order. No migration or access changes.
- **Verification.** All 122 tests in 28 files passed. The composer tests now find two multi-select inputs, append a capture, display the shared caption once and retry a failed item in order. Tests cover bounded video hashing, a 100 MiB synthetic upload with simulated storage, truncated streams, scoped album grouping, duplicate taps, retry tickets and notification suppression. Lint, TypeScript and the production build passed.
- **Released.** Pushed `2ef5009` on famailink-mvp. Staged the committed app without changing the live domain and promoted the same deployment `dpl_3GuMLQYxoJvVjgdgcM2nwELhKXLf` to [Famailink](https://famailink-mvp.vercel.app). The previous release `dpl_AptK6rwjt3wbKgSq9NPo1kkYZKho` remains the rollback target. No EFL deployment or database migration.
- **Deployed verification.** All 27 candidate checks passed. Mobile Chromium sent a photo and a 42,995,499-byte synthetic WebM, with a simulated interruption on the first transfer. Retry reused the photo ticket and the recipient saw the original order, working playback and a 206 range response. Oversize video, anonymous uploads and nonmember reads were denied. Deleting one item left the other readable. The two posts produced one notification record. Zero test assets were visible through legacy access.
- **Production.** All 10 checks passed including account access, mobile camera and recorder inputs, mixed selection support and a two-photo tray without sending to a family group. Removed the temporary group, test media and both disposable users. Storage returned to the original 212 objects with no active grants. The prior 12-byte lifecycle probe remains pending. Private evidence is in the mobile review directory under `candidate-2ef5009-{validation,live}.json`. No design decision change during promotion.
- **Remaining device checks.** Confirm physical Android recording, mixed selection and notification arrival. An early recipient may need to reopen the thread to see later items. Refreshing or leaving the page clears unsent files and in-memory retry tickets.
- **Rollback.** Restore the previous deployment. Published items remain readable as separate posts. Finish pending large transfers before rollback because the previous server has a lower video limit.

## 2026-12-13 (Camera and large-photo repairs — authorized release)

- **Live** on [Famailink](https://famailink-mvp.vercel.app). Pushed runtime commit `b61a370cfc5ca87bb74c5f2ad04075c8cb3da3ac` on famailink-mvp. Promoted the unchanged staged production build `dpl_AptK6rwjt3wbKgSq9NPo1kkYZKho` and verified the public alias. Previous deployment `dpl_5jrdHRysPEeJUkCsfUfxMCgSnih2` remains the rollback target. No EFL deployment or database migration.
- All 45 candidate checks passed across the main and integrity runs with fresh disposable accounts. Mobile Chromium selected separate Camera and Photo Library inputs with test JPEGs, showed transfer/saving progress, and rendered both posts. App upload requests were at most 1,575 bytes. The previously failing 13,768,976-byte original matched its checksum, the preview measured 480 × 320 and the orientation fixture rendered at 270 × 480. Concurrent retries returned one saved post and one replay. Missing transfer, rejected altered/cross-account tickets, denied anonymous/nonmember access, oversized metadata, mismatched size/hash, grant revocation, edited title, member removal, tag-only denial and deleted-post replay all behaved as expected. The legacy audience query returned zero test assets, and the muted recipient had zero post notifications.
- Seven checks passed against the live domain covering login, current-account alert registration lookup, access/metadata rejection and the existing mobile thread. Removed the disposable pair, temporary group, three assets, posts and grants. Verified the retained mobile group and original phone photo, private bucket, zero active broad grants and empty staging before placing a 12-byte lifecycle marker. Evidence is in the private mobile review directory under `candidate-b61a370-{validation,integrity,live}.json`. The deployment record introduces no further design decision change.
- Remaining observations: physical Android camera launch and separate sends, alerts-off behavior and scheduled cleanup. Posted and verified one set of instructions in Camera and alerts. The original mobile fixture was manually expanded to include Steve after setup and still has a two-person audience key. Recreating that original pair hit the unique scope index during setup. This is a fixture data issue. Used a fresh isolated pair without changing the retained group. When testing ends, remove the original disposable fixture only after confirming what to retain.

- Release preparation (2026-12-13): Steve authorized deployment after signing in. The private unversioned bucket had no prior lifecycle policy, zero staged objects and zero active broad grants. Created and verified the regional service policy FamailinkStagingLifecyclePhoenix, limited to bucket inspection/read and object inspection/deletion for EFL-Media. Backed up the previous policy state and applied/read back the one-day rule for the staging prefix only. Scheduled expiry remains a later observation. No migration required.
- Type: UI/API/storage integration. These are code issues, not bad family data. Steve requested finishing these repairs before deployment and deferred prototype review; its README records drift.
- Camera reproduction/root cause: on Android, `+ -> Camera` opened the library. The capture input combined `image/*,video/*`; Chromium's capture branch requires a single accepted media category. Use `accept="image/*" capture="environment"` for Camera; Library/Files keep broader selection. Input/menu regression passes; actual Android capture remains a deployed check. [Chromium source](https://chromium.googlesource.com/chromium/src/+/HEAD/ui/android/java/src/org/chromium/ui/base/SelectFileDialog.java).
- Large-photo reproduction/root cause: the 13,768,976-byte JPEG returned 413 before application code because multipart bytes crossed Vercel's request limit despite the app's 40 MiB default. New `/posts/upload/direct` preparation/finalization requests carry JSON only; the browser PUTs original bytes directly to one private staging object with percentage feedback. This removes the failing transport boundary without reducing quality. Existing multipart route remains for old clients; a page refresh loads the repaired composer.
- Access/integrity: prepare/finalize require current login and conversation membership. A signed one-hour ticket binds credential version, group/topic, file/type/size/SHA-256 and server-selected keys. The ten-minute write-only grant cannot read or write siblings. Finalization bounds reads, verifies size/hash, revokes the grant, creates an immutable original/thumbnail, then publishes using existing tables. Member-only tagged-photo reads remain unchanged; no schema migration or family-data remediation.
- Retry root causes/fixes: concurrent finalizers could repeat insertion or overwrite edited metadata. Asset-row locking serializes publication; insert-only MERGE preserves metadata; retries return the original authorized post without repeated processing/notification scheduling. Deleted posts cannot be resurrected. Live review found the insert-only argument initially lacked its SQL predicate and OCI SDK metadata is keyed `opc-meta-sha256`, not `sha256`; both were corrected and failing checks repeated successfully. Post creation releases its DB connection before the follow-up read to avoid nested pool checkout under concurrency. Failed sends retain the in-memory draft/ticket; reload does not provide durable draft recovery.
- Verification: real OCI transfer of the same 13.8 MB JPEG passed byte/hash integrity, private bucket, CORS PUT, object-only grant, denied read/sibling write, revocation and immutable-write checks. Simultaneous finalizers against Oracle returned one post/one replay; exactly one row, thumbnail, unchanged original, edited-label preservation and deleted-post rejection passed. New bounded-stream/SDK-metadata, camera, ticket, route-guard and client progress/retry regressions pass. Evidence: `direct-storage-check.json` and `direct-publication-check.json` in the private mobile-validation evidence directory. Exact probe cleanup independently audited; test group and Steve's photo retained.
- Before authorization: see `docs/famailink-upload-release.md`. The live bucket has no lifecycle policy. `famailink/scripts/staging-lifecycle.mjs` dry-run verified a proposed one-day delete rule only for staging; apply/readback and lifecycle service IAM checks are required before promotion. No storage policy changed here. Canonical objects are excluded; interrupted publication can leave an inaccessible canonical orphan requiring later audit. OCI cannot enforce the app size cap during staging PUT; short-lived one-object grants constrain access and finalization enforces size before publication.
- Pre-release status: local implementation only; no commit/push/deployment. Deployed endpoint/browser/Android camera, separate library upload, large-file send and retry checks remain required. Prior responsiveness changes remain included. Design decision updated for direct upload and staging retention; auth defaults/family-data policies unchanged.
- Final code checks: all 109 tests across 26 files passed, lint passed, and the final Next.js production build (including type validation) passed. Diff whitespace and lifecycle script syntax checks passed. Local UI testing was not used as a release gate.

## 2026-12-13 (Immediate interaction feedback — local, not deployed)

- Type: UI. Steve requested immediate results or acknowledgement for app interactions. Added the responsiveness requirement to `designchoices.md` and the execution plan to `TODO.md`. No schema, family-data, storage-policy, or access-control changes.
- Root cause (code): delayed Share reads had no loading state and rendered empty content; write handlers only disabled controls, while feedback could be off-screen/behind a dialog. Sending awaited group/topic reloads and another posts read after the server had already returned the committed post. Reproduction: hold the posts response or send response; observe no progress and premature `No messages yet`, then hold the list refresh and observe a saved message still absent. The new delayed-response tests failed before the fix.
- Change: accessible immediate operation labels, slow-response explanation after eight seconds, visible success/error feedback, separate loading/empty states, manual Share refresh, route loading and navigation feedback, synchronous duplicate-write guards, and retained failed message drafts. Show returned authorized posts/comments and update activity previews directly, eliminating three redundant follow-up reads per send. Group/privacy actions acknowledge pending work; failed follow-up reads after a deletion distinguish the saved operation from the refresh failure.
- Truthful status fixes: a completed password reset now shows success/sign-in progress instead of an invalid-link error, including a sign-in link if automatic login fails. Existing browser push subscriptions are checked against the current account before reporting enabled; disable checks server/browser results and keeps retrying disable available after failure. Root causes and original failure probes are recorded in the mobile-validation entry below. Login/session authorization and notification delivery rules are unchanged.
- Validation: four initial Share/reset feedback regressions reproduced, then passed; seven push-feedback cases cover failed persistence, current-account lookup, and failed disable/retry; delayed-feedback accessibility tests cover slow progress and error persistence. Full Famailink suite: 88 tests passed; lint, standalone TypeScript checking, production build, and diff whitespace checks passed. Final cases also verify saved deletion with failed refresh and progress/error announcements inside the active modal. No local UI is being used as a release gate. Deployed Android checks remain required after release approval.
- Remaining at this phase: Camera and large uploads were separate defects, now addressed locally in the repair entry above; deployed Android confirmation is pending. Incoming messages still require refresh. No commit, push, migration, or deployment in this change yet.

## 2026-12-13 (Mobile photo and push validation — in progress)

- Scope: deployed testing with disposable accounts/group and Steve's Android. No application code or design decision change. Existing family conversations, account credentials, and canonical family records are preserved. Steve chose his own account for the phone checks; only temporary test-group membership was added. The phone's notification opt-in is an intentional user preference.
- Photo evidence: the deployed composer supports selecting/removing a pending photo and sending it with a caption; a second member can load its thumbnail. A JPEG with EXIF orientation 6 produced a correctly rotated 270x480 thumbnail. The production manifest, service worker, push configuration endpoint, and camera/library input attributes are available.
- Upload defect (code/platform mismatch): a valid 13,768,976-byte JPEG returns HTTP 413 `FUNCTION_PAYLOAD_TOO_LARGE` before reaching the route; the browser displays `Upload failed (413).` and retains the draft. `ConversationsClient.uploadMediaPost` sends the whole file through a Vercel function while `lib/media/upload.ts` allows 40 MiB by default. The default platform request limit is 4.5 MB. This is not a database issue. Recommended repair: preserve originals via authorized object-scoped direct uploads and server-side finalization/validation, with usable client size/error feedback; do not silently downsize archival originals. Vercel also offers a 20 MiB request beta requiring Performance memory, but that still does not cover the current 40 MiB contract. References: https://vercel.com/docs/errors/function_payload_too_large and https://vercel.com/changelog/vercel-functions-now-support-request-bodies-up-to-20mib . No configuration change was made.
- Push-control defects (code): component failure probes reproduce (1) a failed subscription save followed by reload incorrectly showing alerts on, (2) failed server removal plus failed browser unsubscribe incorrectly showing alerts off, and (3) an existing browser subscription never being checked against the current account. Root cause: refresh trusts only `pushManager.getSubscription()`, and disable discards both errors before reporting success. Repair should reconcile browser/server ownership and acknowledge actual disable results, retaining an actionable error when either side is incomplete.
- Reset-display defect (code): Steve reported an error followed by successful login. The reset row was successfully consumed and the account remains enabled. A component probe reproduces `Reset Link Not Available` while automatic login is pending: `PasswordResetClient` stores the returned `used` token state before login completes, and its render guard treats every non-pending state as invalid. Repair should render reset success/login progress separately from an initially invalid link. No credential or data repair is needed.
- Sign-out redirect defect (code): signing out the temporary desktop test account reaches an HTTP error. The header submits POST `/api/auth/logout`; the route clears the cookie but uses the default 307 redirect, preserving POST to `/login`, which returns 405. Deployed anonymous probes confirmed POST logout = 307 with cookie clearing, POST login = 405, and GET login = 200. Use a 303 redirect after the logout POST so navigation becomes GET. No application fix was made; evidence is in `logout-probe.json` beside the other private validation artifacts.
- In-app handoff: posted self-guided Camera/Library retest steps and retained the private test conversation/photos at Steve's request. Two live checking windows ended without further replies after the instructions were acknowledged. The final group message explicitly explains that this is not an always-on Famailink assistant and asks Steve to resume testing in Codex for results review and the paired alerts-off check. No watcher remains running; validation is still incomplete.
- Android camera retest: Steve's 2026-12-13 09:33 MST group reply reports that Camera opens only the photo library, not the camera. Retrieved and acknowledged this reply in the group when Steve returned to Codex. Camera selection therefore fails device validation, superseding the earlier ambiguous report that both pickers worked. The Camera action calls its dedicated input with `accept="image/*,video/*"` and `capture="environment"`; the precise browser/device cause remains unconfirmed. Asked whether he used a Chrome tab or a Home-screen app icon. No application change or data repair was made.
- Verification so far: all 31 existing media/thread/notification-boundary tests pass. Additional diagnostic probes reproduce three push-control failures and one reset-display failure. Private probe artifacts are under `C:/Users/steph/.codex/access-reviews/mobile-2026-12-13`; they contain no committed credentials. Google FCM accepted the background-message send; the app deactivated an old expired Android endpoint. The initial absence of alerts was a device-configuration issue: Chrome notifications were disabled in Android settings. After Steve enabled them, he confirmed background notification display and tap-through to the correct conversation. The deployed mute test produced no outbox entry for Steve while another recipient was processed. Steve reported both phone photo paths working, but the database initially showed one completed phone upload (1,613,560-byte JPEG, 3840x5120, checksum/size verified, 360x480 thumbnail); separately labeled Camera/Library retests are underway. Device alerts-off verification remains pending. At Steve's request, instructions and replies now continue inside the test conversation; test data is retained until this dialogue finishes. Incoming posts currently need a page refresh to appear in an already-open conversation. No application changes were made.

## 2026-12-12 (Famailink access controls and legacy isolation — deployed)

- Task closeout: Steve approved marking the access-control enforcement repair item complete in `TODO.md` on 2026-12-12 after the verified release. Documentation-only update; device/video/performance follow-ups remain open. No design decision change.

- Type: authorization code fixes plus two approved schema additions. Steve authorized migration and deployment on 2026-12-12. Migration applied: two tables, one index, three distinct app grants (two admins, one user). Shared account, family, and media fingerprints are unchanged. Design decisions are updated in `designchoices.md`; inclusive sharing defaults and member topic rename/archive permissions remain unchanged by Steve's choice.
- Privacy denial reproduction: Alice denies Bob while Bob's persisted `profile_visibility_map` still allows Alice's media/vitals. The save recomputed Alice's incoming permissions and Bob's read trusted the old grant. Fix: evaluate current rules at profile/tree/person-settings reads, deduplicate only within a server render, and invalidate rows with `target_person_id = Alice` in the sharing-rule transaction. Recomputed maps are diagnostic, not an authorization boundary.
- Tree reproduction: unsupported people and denied birth dates/gender appeared in the serialized snapshot despite detail-panel gating. Fix: filter supported people, internal edges/households, and protected vitals before serialization. Names and structural discovery retain the existing policy.
- Session reproduction: a valid eight-hour cookie survived account disablement or password reset. Fix: validate current enabled local credentials and app approval on every authenticated request; compare a keyed credential fingerprint. Legacy cookies, malformed expiry, and changed credentials fail closed. All guards await validation. Rollout requires one fresh login.
- Membership/upload reproduction: active topic membership bypassed an inactive parent membership; an unauthorized upload wrote storage before post creation rejected it. Fix: require both memberships for reads/writes/summaries, and check before reading/uploading the file. Post creation rechecks. An in-flight upload can still leave an unposted asset after concurrent revocation or storage failure; the private prefix prevents access, and orphan cleanup remains separate.
- Member-only tagging reproduction: a conversation photo tagged to a person inherited that profile's wider audience. Fix: use the source-conversation audience for both media listings and object authorization; tags never grant access. Deleted/archived sources, orphan uploads, and stale topic-only memberships cannot use person links as a bypass. Canonical assets and tags remain intact.
- Image-link reproduction: a bucket-wide bearer URL could be reused for another known key for hours. Fix: Famailink returns an authenticated app URL, checks current canonical-asset access at opening, and issues an `ObjectRead` URL for exactly one object for 60 seconds. Responses are private/no-store. Famailink ignores public-base/bucket-wide delivery settings.
- Legacy bypass reproduction: EFL shared the bucket, still minted broad/public links, and delivered a private asset through its photo-key cache/Drive fallback. Three delivery fixtures failed before the fix. Approved fix: disable EFL direct grants; filter private Famailink assets from metadata and share joins; check file/object exclusion before bytes, cached lookups, and Drive fallback. Deleted source posts still identify private media. Normal EFL images continue through its existing authenticated proxy. Root invite/reset readers also reject Famailink-scoped tokens.
- Group controls: missing lifecycle controls prevented members from revoking their own access or owners from removing others. Added self leave/mute/unmute, owner-only removal, and explicit ownership transfer. A transaction locks the group and changes parent/topic memberships together; history stays with remaining members. A stale owner-role fixture also reproduced unauthorized group archiving; archive now checks the canonical owner and locks against transfer/removal. Distinct groups retain their histories if removal makes their member sets equal.
- Blocking: separate directed block records now hide profile content both ways, prevent new groups containing the pair (including third-party creation), and suppress notifications between them. As approved, blocks do not remove members or hide existing shared-group history. Only the blocker can remove their block. Directories and server-side group creation use supported relatives.
- App approval/onboarding reproduction: any enabled legacy local account could sign into Famailink; onboarding could overwrite shared credentials and consume an invite separately from provisioning. Fix: require enabled `famailink_app_access`, use app-specific admin roles, and provide admin enable/disable controls without self-revocation. Invite acceptance locks the scoped token, rechecks the issuer, requires an existing user's current password, and atomically creates any new account, grants app access, and consumes the token. New shared credentials retain legacy `USER` role. Existing credentials and app admin status are preserved. Password resets are app-scoped, approval-gated, and atomically consumed. UI distinguishes personal privacy controls from administration.
- Notification reproduction: queued previews outlived membership, mute, block, or app-access changes. Fix: check active parent/topic membership, mute, enabled local credentials, app approval, and both block directions at queue and delivery. Derive the actor from the original active event, suppress deleted/archived events, and discard ineligible queued previews.
- Schema/data review: `famailink/migrations/2026-12-12-access.sql` prepares `famailink_app_access`, `famailink_person_blocks`, and the candidate review/provisioning template. `docs/data-schema.md` documents the exact columns. A read-only OCI review using the app's wallet/connection code returned four account rows for three distinct people, including an existing duplicate legacy row; it granted nothing at review time. Read-only execution validated both media predicates and the legacy exclusion query against OCI: 99 assets total, 98 eligible for EFL, with the private Famailink asset excluded. The authorized migration subsequently applied successfully; it preserved legacy duplicates and shared credentials. The operational runner is `famailink/migrations/release-access.mjs`.
- Verification: 73 Famailink regression tests and 10 legacy-isolation tests cover current denies, payload filtering, revocation, membership/ownership/rollback, source-only photo audiences, block/mute/app gates, scoped single-use tokens, existing-account preservation, and object grant scope. Both apps pass lint, standalone type checks, production builds, and diff whitespace checks. Fixtures do not validate Oracle lock scheduling or deployed IAM. No localhost/manual UI release gate is used.
- Deployed verification: all 47 checks passed against the staged production builds before promotion, including actual login, legacy-only login rejection, existing/new account invitations and replay/cross-app rejection, member original/thumbnail delivery, tagged-nonmember denial, EFL private-file/metadata denial, mute persistence, blocking with retained history, member removal/read/upload denial, app disablement revoking an existing cookie, owner transfer/leave, and password-reset session revocation/replay. Authenticated tree, conversations, and administration pages returned 200. Four disposable people, two groups, and the uploaded original/thumbnail plus metadata were cleaned up; the six shared-table fingerprints still match the pre-migration baseline. Eleven access-table constraints are enabled and the three reviewed grants remain present.
- Storage verification: the shared bucket is `NoPublicAccess`; all 290 historical PARs were already expired. Inventories immediately before and after promotion found zero active read grants, so no historical grant needed deletion. The real test original and thumbnail were confirmed in this bucket; a public object request returned 404. An issued object link served the image, then returned 404 after expiry while the object still existed. Scope and 60-second TTL are also covered by regression tests. New authorized links remain bearer capabilities for up to 60 seconds; downloaded content cannot be recalled.
- Production release: runtime source `84af1cb86a20f95a857f0505df94c376804aad34`, pushed on `famailink-mvp`. Promoted the exact validated builds without rebuilding: Famailink `dpl_5jrdHRysPEeJUkCsfUfxMCgSnih2` at https://famailink-mvp.vercel.app (Next.js 15.5.15, build 1m56s); EFL `dpl_BcC4CHRtpAbTpFtXdX8L1r9SZUBm` at https://the-eternal-family-link.vercel.app (Next.js 15.5.12, build 2m32s). Both production aliases and team aliases point to these builds. Public login/session/unauthenticated-guard checks passed; the obsolete EFL main-branch alias returned 404.
- Observability: a 20-minute error/fatal scan found no EFL entries and one Famailink Node `url.parse()` deprecation warning during the successful upload, with no application failure. Neither project has a configured log drain. Private evidence is under `C:/Users/steph/.codex/access-reviews/release-2026-12-12`; the repeatable deployed validator is `famailink/migrations/validate-deployed-access.mjs`. No credentials or bearer URLs are committed. Operations-tooling follow-up: No design decision change.
- Follow-up limits: physical-device push delivery, mobile camera selection, video range/expiry behavior, sustained load/latency, and concurrent Oracle lock scheduling were not exercised by this image/access release validation. Notification authorization and source archive/deletion rules have regression coverage. Existing users must sign in again after the session format change.
- Rollback: prefer a forward fix; reverting restores the reviewed weaknesses. Retain access/block records and preserve shared family records/assets. Pre-existing tree self-profile work and November release-note edits remain included.

## 2026-11-22 (Famailink Share reliability)

- Type: UI and API code fixes. No schema or stored-data changes. No design decision change.
- Idle threads: updating unread counts retriggered the effect that fetched posts and sent read receipts. In a mounted fixture this issued five loads before the test stopped it. Load on selection or explicit post/comment refresh; update badges only on an acknowledged receipt.
- Photo detail replacement: malformed, missing, or ill-typed fields reached the replacement store as blank metadata or links. Reject incomplete forms before calling the store; explicit empty values still clear the corresponding details.
- Image previews: a failed thumbnail PUT left a nonempty object key pointing to an absent object. Retry the same thumbnail once and record its key only after success. If decoding or both storage attempts fail, retain the original, show a warning to the sender, and display the original in the thread; the inbox continues to request thumbnails only.
- Verification: 10 of 15 original fixture cases failed before the fixes; the final 19 tests pass (`npm test --prefix famailink`), including real image resizing, failed storage writes, invalid forms, mutation refresh, and read badges. Famailink lint, type check, and production build pass. Existing production read-only validation passed. OCI had one image under the Famailink Share upload prefix, with nonempty original and thumbnail confirmed via metadata only.
- Deployment follow-up: validate idle request counts, explicit tag edits, and camera/library uploads in a disposable deployed thread. No historical records, objects, or tags were repaired.

## 2026-07-30 (Tenant-aware local login redirect)

- `Date`: 2026-07-30
- `Change`: Fixed unauthenticated tenant routes so `/t/[tenantKey]` redirects to `/login` with the requested tenant key and callback URL. The login and forgot-password pages now accept the tenant key from the URL before falling back to cookies or the default family group.
- `Type`: UI | Infra
- `Why`: Root cause was a code/UX context mismatch. Ezra Thompson Clark's local user row was enabled for `meldrumclark`, but failed login attempts were posted under the default `snowestes` context when the login page was opened without a Meldrum-Clark active-family cookie.
- `Files`: `src/middleware.ts`, `src/app/login/page.tsx`, `src/components/LoginPageClient.tsx`, `src/app/forgot-password/page.tsx`, `docs/change-summary.md`, `changeHistory.md`
- `Data Changes`: None. Ezra's access data was already valid.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Requesting `/t/meldrumclark` while unauthenticated redirects to `/login?tenantKey=meldrumclark&callbackUrl=%2Ft%2Fmeldrumclark`.
- `Rollback Notes`: Revert the tenant query handling in login/forgot-password and the middleware login redirect.
- `Design Decision Change`: No design decision change.

## 2026-07-30 (Famailink self person details modal)

- `Date`: 2026-07-30
- `Change`: Fixed the Famailink `/tree` person details modal for the signed-in user's own profile so it no longer calls the targeted person-settings API before rendering self details. Self profile details now use local always-available settings and continue showing the existing tabs/content.
- `Type`: UI
- `Why`: Root cause was a code/UX mismatch. The server-rendered tree already loads the signed-in user's own profile content, and self access is unconditional, but opening the self modal still made a client-side `/api/access/person-settings` request intended for other people's update/sharing rules. If that request returned `unauthorized`, the modal body was blocked and displayed only the error.
- `Files`: `docs/change-summary.md`, `changeHistory.md`, `famailink/components/TreeClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert the self-profile bypass in `TreeClient.tsx`.
- `Design Decision Change`: No design decision change.

## 2026-07-29 (Famailink Share media tag names and details prompt)

- `Date`: 2026-07-29
- `Change`: Updated Famailink Share image posts so the media card shows tagged people's names below the photo instead of only a small count badge. Untagged images now show an `Add media details` prompt that opens the existing tag/details modal for people tags, title, date, and description.
- `Type`: UI
- `Why`: Root cause was a presentation gap. The Share post API already returned `taggedPeople` for image media, but the thread UI only rendered the number of tags in a small overlay button. That hid the value of tagging and gave untagged media no clear prompt for adding context.
- `Files`: `docs/change-summary.md`, `changeHistory.md`, `famailink/app/globals.css`, `famailink/components/ConversationsClient.tsx`
- `Data Changes`: None. Existing `MediaAssets` and `media_links` behavior is unchanged.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert the media details button rendering and related CSS to restore the previous count/plus overlay.
- `Design Decision Change`: No design decision change.

## 2026-06-17 (Famailink Share mobile camera/library picker)

- `Date`: 2026-06-17
- `Change`: Made the Famailink Share composer `+` control mobile-aware. On mobile/touch devices it now opens a compact source menu with Camera, Photo Library, and Files choices; desktop keeps direct file-picker behavior. Camera uses device capture, while library/files pickers avoid capture so users can choose existing photos and media.
- `Type`: UI
- `Why`: Root cause was a client-side picker gap. The upload API already accepts supported media and stores originals/thumbnails, but the composer had only one hidden file input and the `+` button always opened that same picker. There was no mobile-device detection and no separate capture versus library picker path.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/app/globals.css`, `famailink/components/ConversationsClient.tsx`
- `Data Changes`: None. Uploads continue through the existing Famailink Share media upload route and canonical `MediaAssets` storage.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Remove the mobile source menu, mobile detector, extra hidden camera/library inputs, and restore the `+` button to opening the single file picker.
- `Design Decision Change`: No design decision change.

## 2026-06-16 (Famailink Share tag metadata and person media visibility)

- `Date`: 2026-06-16
- `Change`: Extended the Famailink Share image tag editor so it saves image title, date, and description while tagging people. The metadata is saved on canonical `MediaAssets`, so existing person media views, including the root nonmodal person profile media tab, can render the tagged image thumbnail and display metadata through their existing `MediaLinks -> MediaAssets` joins.
- `Type`: UI | API | Data
- `Why`: Root cause was a mixed UI/API metadata gap, not a new schema need. Share tagging created person `MediaLinks`, and person media views already read media through person links joined to `MediaAssets`; however the tag dialog did not collect asset metadata and the tag save route was still treating link rows as the metadata write surface.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/app/api/conversations/circles/[circleId]/conversations/[conversationId]/posts/[postId]/tags/route.ts`, `famailink/app/globals.css`, `famailink/components/ConversationsClient.tsx`, `famailink/lib/conversations/store.ts`
- `Data Changes`: No schema migration and no data repair. Saving Share image tags now updates `media_assets.label`, `media_assets.photo_date`, and `media_assets.description` for the image `file_id`; `media_links` remains the person association map.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Remove the tag metadata fields from the modal and route payload, stop updating `media_assets` in `replaceConversationPostTags`, and keep the person-link tagging behavior intact if only metadata editing needs rollback.
- `Design Decision Change`: No design decision change.

## 2026-06-16 (Famailink Share image people tags)

- `Date`: 2026-06-16
- `Change`: Added low-distraction people tagging for Famailink Share image posts. Image posts now show a small tag badge/action, signed-in conversation members can search and save tagged database people in a compact modal, and saved tags are returned with post media.
- `Type`: UI | API | Data
- `Why`: Root cause was a UI/API gap over the existing canonical media model, not a schema gap. Share image uploads already create `MediaAssets` rows, and the app already uses `MediaLinks` for person-linked media, but Famailink Share had no member-gated way to create or read person links for images uploaded inside a conversation.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/app/api/conversations/circles/[circleId]/conversations/[conversationId]/posts/[postId]/tags/route.ts`, `famailink/app/globals.css`, `famailink/components/ConversationsClient.tsx`, `famailink/lib/conversations/store.ts`, `famailink/lib/media/ids.ts`
- `Data Changes`: No schema migration and no data repair. Saving tags replaces `media_links` rows for the selected image `media_id` scoped to `family_group_key = 'famailink-person'`, `entity_type = 'person'`, and `usage_type = 'media'`; the compatibility table creation path now includes `media_links` for fresh environments.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Remove the post tags route and `replaceConversationPostTags`, stop reading media-link tags in `listConversationPosts`, remove the tag modal/badge UI, and leave existing `media_links` rows intact unless a data cleanup is explicitly requested.
- `Design Decision Change`: No design decision change.

## 2026-06-15 (Famailink Share image thumbnails)

- `Date`: 2026-06-15
- `Change`: Confirmed Famailink Share image uploads store both full-resolution original OCI objects and generated thumbnail OCI objects, removed visible image file-name/attachment copy from image posts, and added image thumbnails to the Share thread list row.
- `Type`: UI | API
- `Why`: Root cause was a read/display gap, not a storage gap. The upload route already writes the original object, generates an image thumbnail, stores both object keys on `MediaAssets`, and links the `share_posts.file_id`. The thread list query only returned text/date preview fields and used an `Attachment` text fallback, while the thread UI displayed media labels/file names below images.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/app/globals.css`, `famailink/components/ConversationsClient.tsx`, `famailink/lib/conversations/store.ts`
- `Data Changes`: No schema change and no data repair. Existing image uploads already persist `MediaAssets.original_object_key` and `MediaAssets.thumbnail_object_key`; the conversation list now reads those existing fields for image thumbnails.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Remove the preview media fields from `CircleConversation`/`listCircleConversations`, restore the `Attachment` fallback in list previews, and restore media copy blocks below image posts.
- `Design Decision Change`: No design decision change.

## 2026-06-14 (Famailink Share message side alignment)

- `Date`: 2026-06-14
- `Change`: Updated Famailink Share thread alignment so each message/comment uses its own author: signed-in user's messages align right and other people's messages align left.
- `Type`: UI
- `Why`: Root cause was a CSS layout issue. Comment groups were positioned by the parent post side, so replies could inherit the original post's side instead of aligning by the reply author.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Restore `.conversation-comments` to a narrow side-aligned container and re-add the `.conversation-post.is-mine .conversation-comments` rule.
- `Design Decision Change`: No design decision change.

## 2026-06-14 (Famailink Share bottom composer and delete controls)

- `Date`: 2026-06-14
- `Change`: Moved the Famailink Share thread composer below the existing comments/posts, replaced separate media actions with a single `+` media button, and added author-only delete controls for posts and comments.
- `Type`: UI | API
- `Why`: Root cause was a mixed UI/API gap. The composer rendered above the message history, media attachment was split across separate file/camera actions, and the existing soft-delete status columns were not exposed through member-gated post/comment delete mutations or client controls.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/app/api/conversations/circles/[circleId]/conversations/[conversationId]/posts/[postId]/route.ts`, `famailink/app/api/conversations/circles/[circleId]/conversations/[conversationId]/posts/[postId]/comments/[commentId]/route.ts`, `famailink/app/globals.css`, `famailink/components/ConversationsClient.tsx`, `famailink/lib/conversations/store.ts`
- `Data Changes`: No schema change and no data repair. New delete actions soft-delete existing rows by setting `share_posts.post_status = 'deleted'` or `share_post_comments.comment_status = 'deleted'`.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Remove the post/comment DELETE routes and store mutations, restore the split media buttons, and remove the bottom-composer/delete-control styling.
- `Design Decision Change`: No design decision change.

## 2026-06-14 (Famailink Share one-line thread rows)

- `Date`: 2026-06-14
- `Change`: Condensed Famailink Share thread rows into one line: activity preview, timestamp without a label, and the thread name aligned to the right before the row actions.
- `Type`: UI
- `Why`: Root cause was a UI layout mismatch. The previous row rendered the preview, topic name, and date as stacked text, but the desired thread list is a single scannable row.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/app/globals.css`, `famailink/components/ConversationsClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Restore the stacked preview/topic/date row rendering and remove `.conversation-thread-summary` / `.conversation-thread-name` styles.
- `Design Decision Change`: No design decision change.

## 2026-06-14 (Famailink Share thread row previews)

- `Date`: 2026-06-14
- `Change`: Updated Famailink Share thread rows so clicking anywhere in the row opens the thread except for Edit/Delete actions, and each row previews the oldest unread activity or latest activity when read. The topic name and last comment/activity date now display in fine print under the preview.
- `Type`: UI | API
- `Why`: Root cause was a code/API/UI gap. The list row click target was limited to the inner text control after management actions were added, and `listCircleConversations` did not return enough activity context for the client to show an unread or latest-message preview. The fix keeps existing read-state semantics and adds server-selected preview fields to the conversation list payload.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/app/globals.css`, `famailink/components/ConversationsClient.tsx`, `famailink/lib/conversations/store.ts`
- `Data Changes`: No schema change and no data repair. The conversation list query now reads existing `share_posts.caption_text` and `share_post_comments.comment_text` rows to compute preview fields.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Remove the preview fields from `CircleConversation`/`listCircleConversations`, restore the conversation list row to title/date-only rendering, and return row opening to the inner text control.
- `Design Decision Change`: No design decision change.

## 2026-06-14 (Famailink Share group/thread management)

- `Date`: 2026-06-14
- `Change`: Added Famailink Share controls to rename Groups, rename threads, and delete/archive threads from the active thread list.
- `Type`: UI | API
- `Why`: Root cause was a code/API/UI gap. The existing Share data model already stored mutable Group labels on `share_threads` and thread titles/status on `share_conversations`, and active reads already filtered archived conversations. However, the client exposed no management controls, the Group PATCH path only updated the current member display name, and there was no individual thread PATCH/DELETE route. The fix updates the canonical Group label plus default member display names, adds member-gated conversation rename/archive mutations, and exposes those actions in the existing single-level Share UI.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/app/api/conversations/circles/[circleId]/route.ts`, `famailink/app/api/conversations/circles/[circleId]/conversations/[conversationId]/route.ts`, `famailink/app/globals.css`, `famailink/components/ConversationsClient.tsx`, `famailink/lib/conversations/store.ts`
- `Data Changes`: No schema change and no data repair. New writes update existing `share_threads.audience_label`, default `share_thread_members.group_display_name` values, `share_conversations.title`, and archive deleted threads by setting `share_conversations.conversation_status = 'archived'`.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Remove the conversation item route, restore Group PATCH to its previous member-display-name-only behavior, and remove the Share management dialogs/actions from `ConversationsClient`.
- `Design Decision Change`: No design decision change.

## 2026-06-07 (Famailink group member chips on conversations screen)

- `Date`: 2026-06-07
- `Change`: Added compact group member chips to the Famailink Share group conversations screen, positioned beside the selected group name in the header instead of as large tiles above the topic list.
- `Type`: UI
- `Why`: Root cause was a code/UI issue. The selected group payload already included `selectedCircle.members`, but the conversations-list view rendered only the count while compact member identity chips were limited to the thread view. Reusing the same chip treatment in the group header addresses the missing display without changing data access or auth behavior.
- `Files`: `docs/change-summary.md`, `changeHistory.md`, `famailink/components/ConversationsClient.tsx`, `famailink/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes in `famailink/`.
  - `npm run build` passes in `famailink/`.
- `Rollback Notes`: Remove the group-header member chip rendering from the conversations view and delete the `.conversation-title-row` / `.conversation-header-member-list` styles.
- `Design Decision Change`: No design decision change.

## 2026-05-18 (Famailink Share media attach/upload)

- `Date`: 2026-05-18
- `Change`: Added canonical media-backed Share posts to Famailink. Share threads can now attach one image, video, or document per send from either device files or camera-capable pickers, add an optional caption, render image thumbnails inline in the thread, render video/document attachments as cards, and continue using the existing per-post comment flow for discussion.
- `Type`: UI | API | Data | Infra
- `Why`: Root cause was a code gap in the remaining Famailink Share MVP slice. Conversations already had durable groups, named topics, posts, comments, read state, and push plumbing, but the post path always hardcoded `share_posts.file_id` to blank and had no canonical upload/archive path. The fix reuses `MediaAssets` plus `share_posts.file_id` instead of inventing a separate Famailink media model.
- `Files`: `TODO.md`, `designchoices.md`, `docs/change-summary.md`, `docs/project-definition.md`, `changeHistory.md`, `famailink/package.json`, `famailink/package-lock.json`, `famailink/app/globals.css`, `famailink/components/ConversationsClient.tsx`, `famailink/lib/conversations/store.ts`, `famailink/lib/media/ids.ts`, `famailink/lib/media/thumbnail.server.ts`, `famailink/lib/media/upload.ts`, `famailink/lib/oci/auth.ts`, `famailink/lib/oci/object-storage.ts`, `famailink/app/api/conversations/circles/[circleId]/conversations/[conversationId]/posts/upload/route.ts`
- `Data Changes`: No schema change. Famailink now writes canonical `MediaAssets` rows for uploaded Share attachments and stores the resulting `file_id` on `share_posts`. This slice intentionally does not create `MediaLinks` or people-tag rows yet; tagging/linking remains the follow-up feature.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `git diff --check` passes aside from CRLF warnings only.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert the Famailink media/object-storage helpers, remove the Share upload route and thread attachment UI, and restore text-only `share_posts` behavior.
- `Design Decision Change`: Yes. Added the Famailink Share media-post decision to `designchoices.md`.

## 2026-04-30 (Famailink mobile install and Share push notifications)

- `Date`: 2026-04-30
- `Change`: Added Famailink mobile-install and push-notification support for Share. The app now exposes a PWA manifest and service worker, a device-level notification control in Share, push-subscription register/delete APIs, and best-effort web-push delivery for new Group conversations, posts, and comments.
- `Type`: UI | API | Data | Infra
- `Why`: Root cause was a code gap. Famailink could be opened on a phone, but it had no installable app shell, no service worker, no notification permission/subscription flow, no Famailink push APIs, and no actual delivery path for Share activity.
- `Files`: `TODO.md`, `changeHistory.md`, `designchoices.md`, `docs/change-summary.md`, `docs/deploy-runbook.md`, `docs/project-definition.md`, `famailink/README.md`, `famailink/package.json`, `famailink/package-lock.json`, `famailink/web-push.d.ts`, `famailink/app/layout.tsx`, `famailink/app/manifest.ts`, `famailink/app/globals.css`, `famailink/public/sw.js`, `famailink/public/android-chrome-192x192.png`, `famailink/public/android-chrome-512x512.png`, `famailink/components/ConversationsClient.tsx`, `famailink/components/PushNotificationsControl.tsx`, `famailink/lib/notifications/webpush.ts`, `famailink/lib/notifications/store.ts`, `famailink/app/api/push/public-key/route.ts`, `famailink/app/api/push/subscriptions/route.ts`, `famailink/app/api/conversations/circles/[circleId]/conversations/route.ts`, `famailink/app/api/conversations/circles/[circleId]/conversations/[conversationId]/posts/route.ts`, `famailink/app/api/conversations/circles/[circleId]/conversations/[conversationId]/posts/[postId]/comments/route.ts`
- `Data Changes`: Additive OCI compatibility only. Famailink now ensures and uses `push_subscriptions` and `notification_outbox` when missing, stores per-device push endpoints for signed-in people, and writes outbox rows for Share conversation activity. No destructive migration or reset.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `git diff --check` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert the PWA metadata/service-worker files, remove the Famailink push APIs and Share notification control, and remove the background notification writes from the conversation/post/comment routes.
- `Design Decision Change`: Yes. Added the Famailink mobile install and Share push-notification decision to `designchoices.md`.

## 2026-04-30 (Famailink Share participant chips and color-coded thread identity)

- `Date`: 2026-04-30
- `Change`: Added colored Group-member chips at the top of selected Famailink conversations and reused the same stable per-member colors for message and comment bubbles, following the existing EFL Shares participant styling pattern.
- `Type`: UI
- `Why`: Root cause was a UI/code issue. After Share moved to single-level navigation, participant identity inside the open thread became harder to scan. The existing EFL Shares UI already had a proven solution: stable participant chips and repeated author colors across the thread.
- `Files`: `TODO.md`, `designchoices.md`, `famailink/components/ConversationsClient.tsx`, `famailink/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `git diff --check` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Remove the member color palette/mapping, restore neutral thread/comment styling, and remove the participant chips from the selected conversation header.
- `Design Decision Change`: Yes. Added the Famailink Share participant identity styling decision to `designchoices.md`.

## 2026-04-29 (Famailink Share single-level navigation)

- `Date`: 2026-04-29
- `Change`: Changed the Famailink Share screen from a simultaneous multi-pane layout into a single-level text-style navigator. The screen now shows only one level at a time: Groups list, then a selected Group's conversations, then the selected thread. Added explicit Back controls and browser-history state so navigation steps thread -> conversations -> groups.
- `Type`: UI
- `Why`: Root cause was a code/UX mismatch. The Share screen still behaved like a dashboard with multiple panes visible at once and auto-opened deeper levels, which did not match the requested text-app interaction model. The chosen fix changed the client navigation state itself instead of only hiding panes.
- `Files`: `TODO.md`, `designchoices.md`, `famailink/components/ConversationsClient.tsx`, `famailink/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `git diff --check` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Restore the previous multi-pane Share layout and remove the single-level selection/history behavior.
- `Design Decision Change`: Yes. Added the Famailink Share navigation model decision to `designchoices.md`.

## 2026-04-24 (Famailink Share-first inbox UX)

- `Date`: 2026-04-24
- `Change`: Renamed the user-facing Famailink Groups section to `Share`, kept the left column as a compact Group inbox with unread bubbles ordered by recent activity, changed the primary action to `Add Group`, moved group creation behind a modal, and added conversation-open behavior that jumps to the unread boundary.
- `Type`: UI
- `Why`: Root cause was a UX/code mismatch. The previous screen still emphasized Group creation and Group naming more than the actual sharing inbox flow. The chosen fix makes the screen behave more like a text/share inbox: pick a Group, pick a conversation, and land where unread content begins.
- `Files`: `TODO.md`, `designchoices.md`, `docs/project-definition.md`, `famailink/components/FamailinkChrome.tsx`, `famailink/components/ConversationsClient.tsx`, `famailink/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `git diff --check` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert the Share-label changes, restore the prior `New Message` modal semantics, and remove the unread-jump scroll behavior.
- `Design Decision Change`: Yes. Added the Famailink Share surface behavior decision to `designchoices.md`.

## 2026-04-23 (Famailink text-style Group composer)

- `Date`: 2026-04-23
- `Change`: Replaced the Famailink Group create form with a text-style `New Message` composer. The new flow uses recipient chips, relationship-preset adds, manual add/remove, side-aware preset resolution (`Both`, `Maternal`, `Paternal` where supported), optional advanced fields for Group name/description and named conversation title, and exact-member-set Group reuse when sending.
- `Type`: UI | API
- `Why`: Root cause was a UX/code issue. Group creation required users to fill out a form before they could send a message, which did not match the product goal that Groups should feel like natural texting-driven sharing containers. The chosen fix keeps the existing Groups/conversations APIs but changes the client flow so recipient selection and the first message are the primary action.
- `Files`: `TODO.md`, `designchoices.md`, `docs/project-definition.md`, `famailink/app/conversations/page.tsx`, `famailink/components/ConversationsClient.tsx`, `famailink/lib/conversations/store.ts`, `famailink/app/globals.css`
- `Data Changes`: None. No schema change. Existing `share_thread_members.group_display_name` and Group/conversation tables are reused as-is.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `git diff --check` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert the new composer client/UI and restore the prior form-first Group creation flow.
- `Design Decision Change`: Yes. Added the Famailink text-style Group messaging UX decision to `designchoices.md`.

## 2026-04-22 (Famailink relationship-based Group creation)

- `Date`: 2026-04-22
- `Change`: Added relationship preset member selection to the Famailink Groups creation flow, kept individual member add/remove, made descriptions explicitly optional, and added member-specific group display names with a per-member rename route.
- `Type`: UI | API | Data | Schema
- `Why`: Root cause was that the first Groups creation flow exposed only a flat person search, even though Famailink already computes relationship categories like siblings, parents, cousins, parents-in-law, and nieces/nephews. The chosen fix reuses those existing relationship buckets and stores each member's own group name on the membership row.
- `Files`: `famailink/app/conversations/page.tsx`, `famailink/components/ConversationsClient.tsx`, `famailink/lib/conversations/store.ts`, `famailink/lib/conversations/route-helpers.ts`, `famailink/app/api/conversations/circles/**`, `famailink/app/globals.css`, `docs/project-definition.md`, `docs/data-schema.md`, `designchoices.md`, `TODO.md`, `changeHistory.md`
- `Data Changes`: Adds runtime compatibility for `share_thread_members.group_display_name`. No destructive data changes.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `git diff --check` passes.
  - `npm run build --prefix famailink` passes outside the local sandbox.
- `Rollback Notes`: Revert the relationship preset UI, member display-name column usage, member-name PATCH route, and docs.
- `Design Decision Change`: Yes. Added the Famailink group creation decision to `designchoices.md`.

## 2026-04-22 (Famailink Groups access layer)

- `Date`: 2026-04-22
- `Change`: Renamed the user-facing Famailink circle concept to `Groups`, added group descriptions, blocked duplicate active groups with the same exact member set, added owner soft-delete/archive for groups, and scoped Famailink group reads to the Famailink group namespace.
- `Type`: UI | API | Data | Schema
- `Why`: Root cause was that the first conversation MVP exposed the temporary `circle` language and only stored a member set/title. The product direction is now that Groups are the member-based sharing/access container for conversations and future media/story sharing, while subscription and profile-sharing rules remain separate access tools.
- `Files`: `famailink/lib/conversations/store.ts`, `famailink/app/api/conversations/circles/**`, `famailink/components/ConversationsClient.tsx`, `famailink/components/FamailinkChrome.tsx`, `famailink/app/globals.css`, `docs/project-definition.md`, `docs/data-schema.md`, `designchoices.md`, `TODO.md`, `changeHistory.md`
- `Data Changes`: Adds runtime compatibility for `share_threads.group_description`. Delete is soft archive only: group/thread rows and conversations are hidden by status, not hard-deleted, and media/story registry rows are not touched.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `git diff --check` passes.
  - `npm run build --prefix famailink` timed out inside the local sandbox; rerunning outside the sandbox passed.
- `Rollback Notes`: Revert the group description column usage, group delete route, UI terminology changes, and namespace filtering.
- `Design Decision Change`: Yes. Added the Famailink Groups decision to `designchoices.md`.

## 2026-04-22 (Famailink person-based Conversations MVP)

- `Date`: 2026-04-22
- `Change`: Added a Famailink `Conversations` surface modeled on root EFL Family Shares, with person-based circles, named retained conversations, text posts, comments, conversation read state, and conversation summaries in the person detail modal. The implementation reuses the normalized EFL share-table concepts while resolving access through active `person_id` membership instead of active family-group context.
- `Type`: UI | API | Data | Schema
- `Why`: The project definition now treats root EFL Shares as the feature reference, but Famailink must keep person/member-based access. The root cause of the missing product behavior was that Famailink only had a `conversations` visibility scope and a placeholder tab, not a conversation creation/read/posting surface.
- `Files`:
  - `TODO.md`
  - `designchoices.md`
  - `famailink/app/conversations/page.tsx`
  - `famailink/app/api/conversations/**`
  - `famailink/components/ConversationsClient.tsx`
  - `famailink/components/FamailinkChrome.tsx`
  - `famailink/components/TreeClient.tsx`
  - `famailink/lib/conversations/**`
  - `famailink/lib/family/store.ts`
  - `famailink/app/globals.css`
- `Data Changes`: No destructive data changes. Runtime compatibility creates/uses the existing normalized share tables if needed. Famailink-created circles write `family_group_key` only as required table metadata; read/write authorization is by membership rows.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `npm run build --prefix famailink` initially failed inside the local sandbox with `[Error: spawn EPERM]`; rerunning outside the sandbox passed.
- `Rollback Notes`: Revert the Famailink conversation routes, store, client page, navigation tab, person-modal conversation summary wiring, and associated docs.
- `Design Decision Change`: Yes. Added the Famailink conversations decision to `designchoices.md`.

## 2026-04-21 (Disable hard-cutover apply mode)

- `Date`: 2026-04-21
- `Change`: Disabled the destructive hard-cutover reset apply path. The `content:reset:hard-cutover:apply` npm command was removed, and `scripts/reset-content-hard-cutover.cjs --apply` now exits before loading OCI environment or opening a database connection. The script remains available for dry-run count reporting only.
- `Type`: Data Tooling
- `Why`: Root cause was a tooling safety issue. The apply mode could delete canonical `MediaAssets` and `MediaLinks` rows even though the active media model uses those tables as the file registry and person/household/attribute association map. That made the reset apply path broader than the intended "test-only" cleanup.
- `Files`: `package.json`, `scripts/reset-content-hard-cutover.cjs`, `TODO.md`, `docs/change-summary.md`, `changeHistory.md`
- `Data Changes`: None. No OCI writes were run.
- `Verify`:
  - `npm run content:reset:hard-cutover` still reports dry-run counts.
  - `node scripts/reset-content-hard-cutover.cjs --apply` fails before connecting to OCI.
  - `npm run content:reset:hard-cutover:apply` is no longer a package script.
- `Rollback Notes`: Reintroduce an apply command only after implementing a targeted reset plan that preserves canonical media registry/link data by default.
- `Design Decision Change`: No design decision change.

## 2026-04-21 (Legacy media/share hard-cutover dry-run coverage)

- `Date`: 2026-04-21
- `Change`: Removed the remaining OCI media read fallback that inferred media kind from legacy `MediaAssets.media_metadata`, and expanded the hard-cutover reset script to count/delete the current normalized Shares tables (`share_groups`, `share_group_members`, `share_conversations`, `share_conversation_members`) in addition to the older share/media/face/comment content tables.
- `Type`: API | Data Tooling
- `Why`: Root cause was a mixed code/data cleanup issue. Runtime media reads had already stopped returning `usage_type='share'` links, but `getOciMediaAssetByFileId` and shared media-link mapping still derived `mediaKind` from legacy metadata JSON when the normalized `media_kind` column was missing. The existing reset script also predated the normalized Shares group/conversation tables, so a dry-run could underreport rows and an apply run could leave test share content behind.
- `Files`: `src/lib/oci/tables.ts`, `scripts/reset-content-hard-cutover.cjs`, `TODO.md`, `docs/change-summary.md`, `changeHistory.md`
- `Data Changes`: None applied. Read-only dry-run reported current cleanup candidates: `share_groups=1`, `share_group_members=9`, `share_threads=11`, `share_thread_members=341`, `share_conversations=6`, `share_conversation_members=228`, `share_posts=4`, `share_post_comments=2`, `notification_outbox=107`, `media_assets=98`, `media_links=303`, `face_instances=71`, `face_matches=32`, `attributes(media/photo/video/audio)=70`; `media_comments=0`, `person_face_profiles=0`, and no profile-photo pointers were set.
- `Verify`:
  - `node scripts/reset-content-hard-cutover.cjs` runs in dry-run mode and reports the full current share/media/face/comment reset surface without deleting data.
  - Media-link read SQL still excludes `usage_type='share'` rows.
  - Media asset/link read mapping now uses normalized `media_kind` only and returns no legacy `media_metadata` payload from `getOciMediaAssetByFileId`.
- `Rollback Notes`: Revert this change to restore legacy metadata-based media-kind inference and the narrower reset dry-run/apply scope.
- `Design Decision Change`: No design decision change.

## 2026-04-21 (Unused variable cleanup)

- `Date`: 2026-04-21
- `Change`: Removed disconnected unused declarations from the main tree graph and Shares client so the production build no longer reports unused-variable warnings.
- `Type`: Code Quality
- `Why`: Root cause was leftover code after UI wiring changed. `TreeGraph` still declared a default focus-group callback that `FocusPanel` no longer accepts, and `SharesClient` still kept selected-thread delete state/permission/handler code even though no rendered control calls it. The chosen fix removes only those unreachable declarations while preserving the active spouse/sibling/children focus controls and conversation/comment delete flows.
- `Files`: `src/components/TreeGraph.tsx`, `src/components/shares/SharesClient.tsx`, `docs/change-summary.md`, `changeHistory.md`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit --pretty false` passes.
  - `npm run build` passes without unused-variable warnings.
- `Rollback Notes`: Revert this change to restore the disconnected declarations; build warnings would return unless the UI is wired back to use them.
- `Design Decision Change`: No design decision change.

## 2026-04-21 (Root build excludes nested standalone apps)

- `Date`: 2026-04-21
- `Change`: Updated the root TypeScript build scope so the root Next.js app does not type-check the nested standalone `efl2/` and `famailink/` apps.
- `Type`: Infra
- `Why`: Root cause was a code/config issue. The root `tsconfig.json` included every `*.ts` and `*.tsx` file in the repo, so the Vercel root build type-checked `efl2/app/api/auth/login/route.ts` with the root alias mapping `@/* -> ./src/*`. The nested app expects its own alias mapping `@/* -> ./*`, so `@/lib/auth/password` could not resolve during the root build. Excluding the nested app roots keeps each standalone app checked by its own package build and prevents the root app from applying the wrong alias.
- `Files`: `tsconfig.json`, `docs/change-summary.md`, `changeHistory.md`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` from the root no longer fails on `efl2/app/api/auth/login/route.ts` resolving `@/lib/auth/password`.
  - `npm run build --prefix famailink` remains the validation path for the nested Famailink app.
  - `npm run build --prefix efl2` remains the validation path for the nested Unit 1 lab app.
- `Rollback Notes`: Revert this change to restore root TypeScript checking of nested standalone apps, which will reintroduce the alias mismatch unless the nested apps are otherwise removed or converted into root-app code.
- `Design Decision Change`: No design decision change.

## 2026-04-19 (Famailink person detail Vitals and Media tabs)

- `Date`: 2026-04-19
- `Change`: Extended the Famailink `/tree` person detail modal with Overview, Vitals, Media, Stories, Conversations, and Updates & Sharing tabs. Vitals now displays contact fields, age, occupation, birth date, death date when present, and gender. Media now displays person-linked `MediaLinks`/`MediaAssets` cards with previews when a public/object-storage or Drive thumbnail URL can be derived. Stories and Conversations are present as MVP tab shells only.
- `Type`: UI | Data Read
- `Why`: Root cause was that the fuller modal object structure had been planned, but the active `/tree` code still loaded only lightweight person rows and rendered only Overview plus Updates & Sharing. The chosen fix loads Vitals and Media on the server after reading the derived visibility map, so denied Vitals/Media scopes are omitted from the serialized page payload instead of merely hidden in the browser.
- `Files`: `TODO.md`, `designchoices.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/app/tree/page.tsx`, `famailink/components/TreeClient.tsx`, `famailink/lib/family/store.ts`, `famailink/app/globals.css`
- `Data Changes`: None. No schema changes. Existing `People`, `Attributes`, `MediaLinks`, `MediaAssets`, and `profile_visibility_map` rows are read only.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Source check: `buildPersonContentForAccess()` queries Vitals only for targets with `canVitals` and Media only for targets with `canMedia`, with self always available to the signed-in viewer.
- `Rollback Notes`: Revert this change to return the person modal to Overview plus Updates & Sharing and remove the server-side content map.
- `Design Decision Change`: Yes. Added the Famailink person detail content-tabs decision.

## 2026-04-19 (Famailink outbound sharing copy)

- `Date`: 2026-04-19
- `Change`: Updated the Famailink `/tree` person modal sharing readback so the person detail cards say `You Share With Them` and summarize `You share: ...` scopes. The edit row now says it follows `your default sharing` or uses `Custom sharing to this person`.
- `Type`: UI
- `Why`: Root cause was a UX wording issue. The person modal edits the signed-in viewer's outbound sharing settings for the selected person, but the overview label said `Shared With You`, which implied inbound access and could reveal that another person was not sharing content. The chosen fix keeps the readback scoped to what the signed-in viewer shares outward.
- `Files`: `.gitignore`, `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/.gitignore`, `famailink/components/TreeClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Source no longer renders `Shared With You` in the Famailink person modal.
- `Rollback Notes`: Revert this change to restore the previous sharing readback wording.
- `Design Decision Change`: No design decision change. This aligns with the existing person-specific sharing decision that the modal controls what the signed-in user shares with that person.

## 2026-04-19 (Famailink targeted person modal settings)

- `Date`: 2026-04-19
- `Change`: Changed the Famailink `/tree` person modal to load and save only the selected target person's subscription/sharing exception rows. The modal now calls targeted `GET /api/access/person-settings?targetPersonId=...`, sends targeted save payloads, updates the selected target's derived subscription/sharing readback locally, and no longer refreshes the full tree route after save.
- `Type`: UI | API
- `Why`: Root cause was a code/performance issue. The modal edits one person, but the previous load path fetched all subscription and sharing person exceptions for the viewer, filtered them client-side, then the save path built full replacement lists and refreshed the whole route after recompute. That made modal open and save slower as exception data grows.
- `Files`: `TODO.md`, `designchoices.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/app/api/access/person-settings/route.ts`, `famailink/components/TreeClient.tsx`, `famailink/lib/access/store.ts`
- `Data Changes`: None. No schema changes. Existing exception rows remain in the same tables; the new path deletes/inserts only the selected target person's row when a person-specific setting changes.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Source no longer fetches `/api/access/subscription/exceptions/people` or `/api/access/sharing/exceptions/people` when opening the person modal.
  - Source no longer calls `router.refresh()` after person modal save.
- `Rollback Notes`: Revert this change to restore full-list exception loading/saving and full route refresh behavior in the modal.
- `Design Decision Change`: Yes. Added the targeted person-modal persistence/readback decision.

## 2026-04-19 (Famailink person modal mode control and save path)

- `Date`: 2026-04-19
- `Change`: Replaced the person modal's separate `Default`/`Custom` status chip plus `Customize`/`Reset` actions with one compact `Default` / `Custom` segmented control per setting. Added a modal-specific `/api/access/person-settings` PUT route so saving both update and sharing changes uses one request and one recompute instead of two exception routes and two recomputes.
- `Type`: UI | API
- `Why`: Root cause was a mixed UX/code issue. The old `Reset` action returned to default but was visually disconnected from the `Default` state, making the action unclear. Save latency came from the modal reusing separate exception-table PUT routes; each route synchronously waited for `runViewerRecompute()`, so changing both settings could duplicate the full derived-map recompute.
- `Files`: `TODO.md`, `designchoices.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/app/api/access/person-settings/route.ts`, `famailink/app/globals.css`, `famailink/components/TreeClient.tsx`
- `Data Changes`: None. No schema changes. The new API writes the same subscription and sharing person-exception rows as the existing routes and then runs one viewer recompute.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Source no longer renders the person-modal `Reset` action for update/sharing settings.
  - Existing dedicated exception APIs remain unchanged for production validation.
- `Rollback Notes`: Revert this change to restore the previous chip plus `Customize`/`Reset` UI and the separate modal save calls.
- `Design Decision Change`: Yes. Added decisions for segmented person-modal mode controls and one-request modal save behavior.

## 2026-04-18 (Famailink production validation script)

- `Date`: 2026-04-18
- `Change`: Added a repeatable Famailink production validation command that checks deployed route health, authenticated access APIs, catalog/preview/recompute readback, defaults/exceptions API shape, and optional reversible person-exception write/restore behavior.
- `Type`: Infra
- `Why`: Root cause was release-process drift. Famailink's core MVP flow now crosses auth, tree pages, access catalog, preview, recompute, defaults, and exceptions, but validation after deploy was still manual and ad hoc.
- `Files`: `TODO.md`, `package.json`, `docs/deploy-runbook.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/README.md`, `scripts/validate-famailink-production.cjs`
- `Data Changes`: None by default. The optional `--write-restore` validation mode temporarily writes person exception rows and restores the original rows; it still creates normal production recompute job/run history.
- `Verify`:
  - `npm run famailink:validate:prod` passes against `https://famailink-mvp.vercel.app`.
  - `npm run famailink:validate:prod -- --write-restore` passes and restores original exception rows.
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert this change to remove the Famailink production validation command and runbook documentation.
- `Design Decision Change`: No design decision change.

## 2026-04-18 (Famailink focus-chip tree generation behavior)

- `Date`: 2026-04-18
- `Change`: Updated the Famailink `/tree` focus navigation so the `Siblings` and `Parents` chips affect the tree pane, not only the right-side person list. `Siblings` now renders the selected person's sibling generation in the tree, and `Parents` centers the selected person's parent household generation with their children below.
- `Type`: UI
- `Why`: Root cause was a code/UI mismatch. `TreeClient` computed parents and siblings correctly for the focus panel, but `buildFocusedTreeLayout()` gave the selected person's own household priority over the active focus group, so married/household-selected people could stay in household view after choosing `Siblings` or `Parents`.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/components/TreeClient.tsx`
- `Data Changes`: None. No schema, OCI data, relationship derivation, defaults, exceptions, or API behavior changed.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - With the signed-in viewer selected, `Siblings` shows the sibling generation in the tree pane.
  - With the signed-in viewer selected, `Parents` shifts the tree focus to the parents' generation.
- `Rollback Notes`: Revert this change to restore the previous behavior where focus chips could update the side list without changing the active tree generation.
- `Design Decision Change`: No design decision change. This implements the existing selected-person/focus-navigation tree decision.

## 2026-04-18 (Famailink compact focused tree fit)

- `Date`: 2026-04-18
- `Change`: Tightened the Famailink `/tree` focused map layout so child and sibling rows use smaller tiles, closer adaptive gaps, and an automatic fit scale that attempts to keep the full focused family context visible in the tree pane while toolbar zoom remains a multiplier.
- `Type`: UI
- `Why`: Root cause was fixed layout density. The focused map used fixed card, gap, row, and padding constants and centered at toolbar zoom only, so wider child rows could clip outside the pane.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/components/TreeClient.tsx`, `famailink/app/globals.css`
- `Data Changes`: None. No schema, OCI data, relationship derivation, connector semantics, or family-group/tenant behavior changed.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Child and sibling rows tighten as row count grows.
  - Default focus view scales down when needed to fit the selected context inside the pane where possible.
- `Rollback Notes`: Revert this change to restore the previous fixed-density focused map sizing.
- `Design Decision Change`: No design decision change.

## 2026-04-18 (Famailink EFL-style focused tree motion)

- `Date`: 2026-04-18
- `Change`: Reworked the Famailink `/tree` pane into an EFL-inspired focused map using Famailink's own graph data. The tree now uses absolute-positioned person tiles, smooth viewport recentering when focus changes, touching spouse household pairs, first-name tree tiles, and SVG parent-to-child connector lines. The selected-person view stops at children/child households and no longer renders grandchildren.
- `Type`: UI
- `Why`: Root cause was a code/UI mismatch. Famailink had direct relationship and household data, but the active renderer was a static flex-row selected-person tree with CSS connector bars and grandchild branches. EFL's behavior comes from a client-side graph layout that positions tiles, computes focus bounds, and animates the viewport transform when focus changes.
- `Files`: `TODO.md`, `designchoices.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/components/TreeClient.tsx`, `famailink/app/globals.css`
- `Data Changes`: None. No schema, OCI data, defaults, exceptions, or family-group/tenant behavior changed. The implementation uses the existing Famailink snapshot only.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Selecting people in `/tree` animates the map layer to center the selected tile in the tree pane.
  - Spouse household tiles are adjacent/touching and wide enough for first names.
  - Children and child households render below their parents in birth order without grandchild gaps.
  - Famailink does not import or support EFL family-group routing.
- `Rollback Notes`: Revert this change to restore the previous static selected-person flex tree with grandchild branches.
- `Design Decision Change`: Yes. Updated the Famailink tree behavior decision for selected-person focus, EFL-style motion, and no grandchild rendering in the focused tree.

## 2026-04-18 (Famailink tree in-law switch removal)

- `Date`: 2026-04-18
- `Change`: Removed the visible Famailink `/tree` In-laws switch and made the client tree graph always include the existing supported one-hop in-law relationship buckets. The tree toolbar now contains search and navigation controls only, so the selected person/focus panel is the single visible control for tree context.
- `Type`: UI
- `Why`: Root cause was a code/UI mismatch. `TreeClient` still kept `showInLaws` state and passed `{ includeInLaws }` into `buildTreeGraphModel()`, which skipped `_in_law` buckets when false. That old optional display mode conflicts with the selected-person-centered tree, because focusing a spouse, parent-in-law, or sibling-in-law can require those supported in-law people to remain in the graph.
- `Files`: `TODO.md`, `designchoices.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/components/TreeClient.tsx`, `famailink/app/globals.css`
- `Data Changes`: None. No schema, OCI data, defaults, exceptions, or relationship derivation changed.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - `/tree` no longer shows an In-laws switch.
  - Selecting in-law relatives still has access to supported tree context through the existing relationship buckets.
- `Rollback Notes`: Revert this change to restore the visible In-laws switch and optional client-side filtering of `_in_law` relationship buckets.
- `Design Decision Change`: Yes. Added the 2026-04-18 Famailink selected-person tree navigation decision to `designchoices.md`.

## 2026-04-17 (Famailink sibling-in-law descendant links)

- `Date`: 2026-04-17
- `Change`: Expanded Famailink sibling-in-law household derivation so selecting a brother-in-law/sibling-in-law can show children linked through either spouse in that household, and can show spouses of those children in child household tiles when direct spouse rows exist.
- `Type`: UI | API
- `Why`: Root cause was a remaining derivation gap. The previous sibling-in-law fix added spouse-side sibling-in-law spouses and children, but child derivation only checked children directly attached to the original sibling-in-law ID. It also did not add spouses of those children, so `TreeClient` could not build complete child household links even though the renderer supports them.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/lib/family/store.ts`
- `Data Changes`: No schema or data repair. Existing direct spouse and parent-child `relationships` rows are used; missing direct rows still require data remediation.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Selecting a sibling-in-law can show children linked through either parent in that sibling-in-law household.
  - Those children can show spouse tiles when direct spouse rows exist.
- `Rollback Notes`: Revert this change to restore the prior derivation that only considered children directly attached to the original sibling-in-law and omitted child spouses.
- `Design Decision Change`: No design decision change.

## 2026-04-17 (Famailink sibling-in-law household visibility)

- `Date`: 2026-04-17
- `Change`: Expanded the Famailink relationship derivation so spouse-side siblings-in-law bring their spouse and children into the visible tree graph. Selecting a parent-in-law can now show sibling-in-law child households with spouse tiles and their children below, when the underlying direct spouse and parent/child rows exist.
- `Type`: UI | API
- `Why`: Root cause was a derivation gap. `computeRelativeHitsForViewer()` added a spouse's siblings as `siblings_in_law`, but did not add those siblings' spouses or children to the relationship hit map. `TreeClient` correctly filters graph edges to visible people, so the spouse/child edges for those sibling-in-law households were dropped before rendering.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/lib/family/store.ts`
- `Data Changes`: No schema or data repair. Existing direct `relationships` rows are used; the change only expands derived Famailink visibility within existing supported categories.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Selecting a parent-in-law can render visible sibling-in-law spouses and children when direct rows exist.
  - No deeper recursive in-law expansion is introduced.
- `Rollback Notes`: Revert this change to restore the previous derivation where spouse-side siblings-in-law appeared without their spouse/child household context.
- `Design Decision Change`: No design decision change.

## 2026-04-17 (Famailink selected-person-centered tree)

- `Date`: 2026-04-17
- `Change`: Updated Famailink `/tree` so selecting a person recenters the tree around that person's generation instead of rendering a generic recursive subtree. The tree now renders the selected person's parents above, the selected person's generation in the center, children and child households below, and grandchildren below children with no deeper descendants. Siblings are omitted unless the selected person has no visible spouse/household context.
- `Type`: UI
- `Why`: Root cause was a renderer mismatch. The previous pass made the right navigation choose a subtree, but it still reused the generic recursive `HouseholdTreeUnit` renderer. That code path could not enforce the requested fixed generation contract: selected person central, parents above, children below, grandchildren only, and no sibling/in-law clutter except for single selected people.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/components/TreeClient.tsx`, `famailink/app/globals.css`
- `Data Changes`: None. Existing person, parent/child, spouse, and household rows are interpreted in a selected-person view model only.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Selecting a person from the focus panel recenters the tree around that person.
  - Parents render above the selected person when available, including spouse-as-selected parent/in-law context when visible.
  - Children and their households render below the selected generation, grandchildren render below children, and deeper descendants do not render.
  - Siblings are omitted unless the selected person is single.
- `Rollback Notes`: Revert this change to restore the previous focus-group subtree rendering.
- `Design Decision Change`: No design decision change.

## 2026-04-17 (Famailink compact image-based tree context)

- `Date`: 2026-04-17
- `Change`: Updated Famailink `/tree` so person tiles use EFL-style image avatars instead of initials, tree tiles omit relationship/status text, and the tree card/houshold spacing is much more compact. The right focus panel now determines which household context is rendered, and child rows render from one birth-date-sorted list so all children stay below parents in birth order.
- `Type`: UI | API
- `Why`: Root cause was a code/UI mismatch. Famailink's tree component still rendered MVP rule/status tiles with initials, relationship labels, and `Sub`/`Share` pills. It also rendered all root households regardless of the selected focus group, and the tree snapshot did not include `birth_date`, so child ordering could only fall back to names. Married-child household slots were rendered separately from loose child tiles, which could also break the requested child order.
- `Files`: `TODO.md`, `docs/change-summary.md`, `changeHistory.md`, `famailink/lib/family/store.ts`, `famailink/components/TreeClient.tsx`, `famailink/app/globals.css`, `famailink/public/placeholders/avatar-female.png`, `famailink/public/placeholders/avatar-male.png`
- `Data Changes`: No schema or data repair. The Famailink snapshot now reads the existing `people.birth_date` column for UI sorting only.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - `/tree` shows image avatars instead of initials on tree cards and focus chips.
  - Tree tiles are compact and do not show relationship labels or `Sub`/`Share` pills.
  - Focus-panel groups change the displayed tree context.
  - Children render below parents in birth order, with name fallback when no birth date exists.
- `Rollback Notes`: Revert this change to restore initials-based larger tree tiles, full-root tree rendering, and name-only child ordering.
- `Design Decision Change`: No design decision change.

## 2026-04-16 (Famailink EFL visual alignment and in-law tree switch)

- `Date`: 2026-04-16
- `Change`: Updated the isolated Famailink app to use EFL visual branding on the main tree experience, including EFL colors, Inter-based typography, EFL logo/favicon assets, the cloud-backed tree viewport, tighter EFL-style person cards, and a more compact toolbar-first `/tree` layout. Added an `In-laws` switch that includes or hides existing `*_in_law` relatives by rebuilding the client graph from the current derived relationship categories.
- `Type`: UI
- `Why`: Root cause was a code/design mismatch. The Famailink household graph behavior existed, but the tree still carried Famailink lab chrome, serif headings, extra stats/header panels, a CSS-drawn logo, and no by-marriage view control. That made `/tree` look and behave differently from the EFL reference even though the structural graph model was close.
- `Files`: `docs/change-summary.md`, `changeHistory.md`, `famailink/app/globals.css`, `famailink/app/layout.tsx`, `famailink/components/FamailinkChrome.tsx`, `famailink/components/TreeClient.tsx`, `famailink/public/apple-touch-icon.png`, `famailink/public/favicon-16x16.png`, `famailink/public/favicon-32x32.png`, `famailink/public/favicon.ico`, `famailink/public/brand/clouds-bg.png`, `famailink/public/brand/logo-arch-tree.png`
- `Data Changes`: None. The in-law switch filters the already-derived client tree categories and does not alter OCI data, schema, defaults, exceptions, or recompute maps.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - `/tree` shows the EFL logo treatment, EFL color/font styling, cloud tree viewport, compact search/zoom controls, and the right-side focused person panel.
  - Turning `In-laws` off hides existing in-law-category relatives from the tree graph without changing saved data.
- `Rollback Notes`: Revert this change to restore the previous Famailink visual styling and always-included in-law tree view.
- `Design Decision Change`: No design decision change.

## 2026-04-15 (Famailink household tree parity pass)

- `Date`: 2026-04-15
- `Change`: Reworked Famailink `/tree` from a derived relationship-generation list into a household-first graph prototype. The tree snapshot now includes direct people, relationship rows, and household rows; the client builds household units, centers children beneath parent households, draws household-to-child connector lines, and adds compact search, zoom/reset, return-to-me, and focus navigation controls. `/rules-tree` now starts with all generation sections collapsed.
- `Type`: UI | API
- `Why`: Root cause was a code/design mismatch. Famailink had been rendering relationship buckets from derived rule categories, while EFL behavior depends on direct parent/spouse/household structure. Because `buildTreeLabSnapshot()` did not expose households or direct graph rows to the client, `/tree` could not display households, centered child rows, household connectors, or relationship navigation even though the underlying data existed.
- `Files`: `TODO.md`, `designchoices.md`, `changeHistory.md`, `docs/change-summary.md`, `famailink/lib/family/store.ts`, `famailink/components/TreeClient.tsx`, `famailink/components/RulesTreeClient.tsx`, `famailink/app/globals.css`
- `Data Changes`: No schema or data migration. The new household query reads existing `households` rows and falls back to synthesized household units from direct spouse/parent relationships when needed.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - `/rules-tree` first load starts collapsed by generation.
  - `/tree` renders household units with parent cards, centered child cards, and connector lines from household to children.
  - Person search, zoom/reset, return-to-me, and focus chips for parents/spouse/siblings/children are available.
  - Opening a selected person still uses the existing person detail modal and Inclusion Rules save/recompute routes.
- `Rollback Notes`: Revert this change to restore the previous relationship-generation tree and expanded-by-default rules tree.
- `Design Decision Change`: Yes. Added the 2026-04-15 Famailink household tree behavior decision to `designchoices.md`.

## 2026-04-15 (Famailink household tree duplicate fix)

- `Date`: 2026-04-15
- `Change`: Corrected the Famailink household graph so the same couple/person household is canonicalized once and child households nest under parent households instead of rendering as duplicate peer household cards plus loose child person cards.
- `Type`: UI
- `Why`: Root cause was in the client tree model. `TreeClient` deduped household units by `household_id` only, so multiple source rows or synthesized units for the same couple could render repeatedly. It also rendered `childIds` as person cards beneath a household even when that child already had their own household unit, which made the output diverge from EFL's parent-household-to-child-household graph.
- `Files`: `docs/change-summary.md`, `changeHistory.md`, `famailink/components/TreeClient.tsx`, `famailink/app/globals.css`
- `Data Changes`: No schema or data change. Existing household/person/relationship rows are interpreted more strictly in the UI model.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Repeated source/synthetic household identities collapse to one visual household unit.
  - Children with their own household render as child household units under their parents, not as duplicated loose child cards.
- `Rollback Notes`: Revert this change to restore the previous flat household row rendering.
- `Design Decision Change`: No design decision change.

## 2026-04-14 (Famailink EFL-style generational rules tree)

- `Date`: 2026-04-14
- `Change`: Reworked `/rules-tree` into a generational relationship tree that more closely follows the structure and visual language of the main EFL family tree. Relationship groups now render by generation instead of bucket sections, including `Grandparents` above `Parents`, your generation in the middle, `Children` below, and `Grandchildren` below children. The route also moved to a cooler EFL-style visual treatment while keeping click-to-edit modal behavior.
- `Type`: UI
- `Why`: Root cause was that the prior `/rules-tree` was still category-bucket driven and visually disconnected from the main EFL tree. Even after moving editing into modals, the surface still did not read as a true family-tree structure because grandchildren were not clearly below children, peer generation layout still felt artificial, and the warm parchment styling drifted away from the established EFL tree language.
- `Files`: `TODO.md`, `changeHistory.md`, `docs/change-summary.md`, `famailink/components/RulesTreeClient.tsx`, `famailink/app/globals.css`
- `Data Changes`: No schema or data change. Existing Famailink defaults APIs and one-row-per-relationship storage are reused unchanged.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - `/rules-tree` now renders relationship defaults in generational rows rather than stacked relationship buckets.
  - `Grandchildren` render below `Children`, and the center generation keeps `You`, `Spouse`, and peer relationships together.
  - Clicking a supported relationship opens a modal editor, and saving defaults still persists changes that survive reload.
- `Rollback Notes`: Revert this change to restore the earlier compact bucket-style rules-tree layout.
- `Design Decision Change`: No design decision change.

## 2026-04-14 (Famailink grandparents-in-law support)

- `Date`: 2026-04-14
- `Change`: Added `grandparents_in_law` as a real supported Famailink relationship category instead of leaving `Grandparents-In-Law` as a visual placeholder. The new category now participates in family-graph derivation, defaults, preview/readback, the generational rules tree, and the tree grouping surfaces.
- `Type`: UI | API
- `Why`: Root cause was a model/UI mismatch. The rules tree showed `Grandparents-In-Law` only for symmetry, but the supported category list and derivation logic stopped at `parents_in_law`, so users could see the concept without actually configuring or deriving it.
- `Files`: `TODO.md`, `designchoices.md`, `changeHistory.md`, `docs/change-summary.md`, `famailink/lib/model/relationships.ts`, `famailink/lib/access/defaults.ts`, `famailink/lib/family/store.ts`, `famailink/components/RulesTreeClient.tsx`, `famailink/components/TreeClient.tsx`
- `Data Changes`: No schema or data change. Existing defaults/exceptions tables are reused with the expanded relationship category set.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - `Grandparents-In-Law` now appears as an editable default category instead of a placeholder.
  - Derivation includes `grandparents_in_law` when the viewer has a spouse-grandparent path.
  - Saving and reloading defaults preserves the `grandparents_in_law` rule.
- `Rollback Notes`: Revert this change to restore `Grandparents-In-Law` as an unsupported placeholder.
- `Design Decision Change`: Yes. Expanded the approved explicit in-law category set in `designchoices.md` to include `grandparents_in_law`.

## 2026-04-14 (Famailink UX clarity pass for tree and preferences)

- `Date`: 2026-04-14
- `Change`: Tightened the Famailink tree and preferences wording so the MVP reads more like a working product surface and less like internal diagnostics. Tree counters now make graph-wide scope explicit, pending badges distinguish subscription vs sharing, and the surrounding copy explains saved readback behavior more clearly.
- `Type`: UI
- `Why`: Root cause was misleading and overly internal copy. `Relationship Rows` read like a viewer-specific count, generic `Pending Recompute` badges did not say which derived state was missing, and repeated `Lab` / `slice proves` language added noise while the app was already functioning as the active concept-validation surface.
- `Files`: `TODO.md`, `changeHistory.md`, `docs/change-summary.md`, `famailink/app/tree/page.tsx`, `famailink/components/AccessPreferencesClient.tsx`
- `Data Changes`: No schema or data change.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Tree stats now distinguish graph-wide counts from viewer-specific counts.
  - Missing derived rows show `Subscription Pending` and `Sharing Pending` instead of a generic repeated pending label.
  - Preferences and tree copy remain aligned with the current model: family-tree visibility, subscriptions, and sharing are separate.
- `Rollback Notes`: Revert this change to restore the previous tree/preferences wording.
- `Design Decision Change`: No design decision change.

## 2026-04-13 (Famailink family graph OCI filter fix)

- `Date`: 2026-04-13
- `Change`: Fixed the Famailink people and relationship reads so the tree and preferences catalog can load family members from OCI again. The OCI filters now use `TRIM(...) IS NOT NULL` instead of Oracle-invalid empty-string comparisons.
- `Type`: API
- `Why`: Root cause was Oracle empty-string semantics in `listPeopleLite()` and `listRelationshipsLite()`. The prior filters used `NVL(TRIM(...), '') <> ''`, which Oracle can evaluate as null-comparisons and exclude valid rows. That caused the family graph input to collapse to zero people/relationship rows even though the database contained valid data.
- `Files`: `changeHistory.md`, `docs/change-summary.md`, `famailink/lib/family/store.ts`
- `Data Changes`: No schema or data change. Existing `people` and `relationships` rows are now read correctly.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Direct OCI counts confirm the underlying data exists (`people`: 139, `relationships`: 339).
  - `/preferences` and `/tree` show supported relatives again for users with relationship rows.
- `Rollback Notes`: Revert this change to restore the broken Oracle-empty-string filters on Famailink family reads.
- `Design Decision Change`: No design decision change.

## 2026-04-13 (Famailink preference saves now apply immediately)

- `Date`: 2026-04-13
- `Change`: Updated Famailink preference save routes so saving subscription or sharing defaults/exceptions immediately runs recompute and applies the new derived map state that `/tree` reads back. Also replaced the unclear sharing-side label `Applies` with `Not Side-Specific` and renamed the sharing column header to `Family Side`.
- `Type`: UI | API
- `Why`: Root cause was a mismatch between the save path and the readback path. `/preferences` saved source rule tables only, while `/tree` read `profile_subscription_map` and `profile_visibility_map`, which changed only after recompute. That made successful saves appear to do nothing. Separately, the `Applies` label was unclear and did not explain the non-side-specific case.
- `Files`: `changeHistory.md`, `docs/change-summary.md`, `famailink/app/api/access/sharing/defaults/route.ts`, `famailink/app/api/access/sharing/exceptions/people/route.ts`, `famailink/app/api/access/subscription/defaults/route.ts`, `famailink/app/api/access/subscription/exceptions/people/route.ts`, `famailink/components/AccessPreferencesClient.tsx`, `famailink/lib/access/types.ts`
- `Data Changes`: No schema change. Saving preferences now also refreshes the existing derived rows in `profile_subscription_map` and `profile_visibility_map`.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Saving a preference on `/preferences` returns success and the new state is immediately reflected on `/tree` without a separate manual recompute step.
  - Sharing defaults now show `Family Side` / `Not Side-Specific` wording instead of `Applies`.
- `Rollback Notes`: Revert this change to restore manual recompute as a separate step after editing preferences.
- `Design Decision Change`: No design decision change.

## 2026-04-13 (Famailink tree reads persisted recompute state)

- `Date`: 2026-04-13
- `Change`: Updated the Famailink tree page to read back persisted recompute output. Tree cards now show saved subscription/share outcomes from `profile_subscription_map` and `profile_visibility_map`, and the page header shows the latest recompute summary and last computed timestamp.
- `Type`: UI | API
- `Why`: Root cause was that `/tree` still rendered only the raw relationship graph from OCI people/relationship reads. That meant Famailink had a persisted recompute pipeline, but the main tree proof surface still did not show the stored derived results.
- `Files`: `TODO.md`, `changeHistory.md`, `docs/change-summary.md`, `famailink/app/tree/page.tsx`, `famailink/app/globals.css`
- `Data Changes`: No schema change. The tree now reads existing persisted rows from `profile_visibility_map` and `profile_subscription_map`.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - `/tree` shows recompute summary metadata when persisted rows exist.
  - `/tree` falls back to a clear “run recompute first” message when no persisted rows exist yet.
  - Tree cards show the saved subscription/share state rather than only raw relationship grouping.
- `Rollback Notes`: Revert this change to restore the tree to raw relationship-bucket rendering with no persisted recompute readback.
- `Design Decision Change`: No design decision change.

## 2026-04-12 (Famailink preferences one-row-per-relationship defaults)

- `Date`: 2026-04-12
- `Change`: Reworked Famailink preference defaults so each relationship category is edited as one row instead of separate overlapping `both` / `maternal` / `paternal` rows. Subscription defaults now use one lineage selection per relationship, and sharing defaults now use one relationship row with one side selection plus the existing content-scope toggles.
- `Type`: UI | API
- `Why`: Root cause was that the original preferences screen exposed storage granularity directly. That produced duplicate relationship rows, contradictory states, and ambiguous evaluation because one person could match multiple side rows for the same relationship category at once.
- `Files`: `TODO.md`, `designchoices.md`, `changeHistory.md`, `docs/change-summary.md`, `famailink/components/AccessPreferencesClient.tsx`, `famailink/lib/access/types.ts`, `famailink/lib/access/store.ts`, `famailink/lib/access/preview.ts`, `famailink/lib/access/validation.ts`
- `Data Changes`: No schema migration. Existing default rows are folded into the new one-row-per-relationship model on read, and future saves persist one logical default row per relationship category.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - `/preferences` shows each relationship category once in `Subscription Defaults`.
  - `/preferences` shows each relationship category once in `Sharing Defaults`.
  - Saving and reloading defaults preserves the selected side choice without recreating duplicate side rows.
- `Rollback Notes`: Revert this change to restore the prior side-row editor model and overlapping-rule evaluation behavior.
- `Design Decision Change`: Yes. Recorded in `designchoices.md` that Famailink defaults are one logical row per relationship category with a single lineage selection for side-specific relationships.

## 2026-04-12 (Famailink local login Oracle password-hash filter fix)

- `Date`: 2026-04-12
- `Change`: Fixed the Famailink local-login user lookup so Oracle-backed password hashes are treated as present when populated, using `TRIM(password_hash) IS NOT NULL` instead of `NVL(password_hash, '') <> ''`.
- `Type`: API
- `Why`: Root cause was Oracle empty-string semantics in the local-login query. The prior predicate compared against `''`, which Oracle treats as `NULL`, so the password-hash filter evaluated false even when `password_hash` was populated and valid. This blocked all Famailink local sign-in attempts.
- `Files`: `changeHistory.md`, `docs/change-summary.md`, `famailink/lib/family/store.ts`
- `Data Changes`: No schema change. Existing local-login users still require a populated `user_access.password_hash` row to sign in.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - OCI query for the live username now matches rows with populated password hashes.
- `Rollback Notes`: Revert this change to restore the previous Oracle-invalid password-hash presence check.
- `Design Decision Change`: No design decision change.

## 2026-04-12 (Famailink recompute + persisted derived maps)

- `Date`: 2026-04-12
- `Change`: Added Famailink recompute/status with persisted `profile_visibility_map` and `profile_subscription_map` rows, plus `/api/access/recompute` and `/api/access/recompute/status` and a status panel on the preferences page.
- `Type`: UI | API | Schema
- `Why`: Root cause was that Famailink could edit and preview rules but still had no persisted recompute lifecycle. That meant there was no durable “save rules -> recompute -> inspect latest derived state” path, and no separation between live preview and stored derived results. This fix adds that missing persisted lifecycle while keeping subscription results separate from visibility/share results.
- `Files`: `TODO.md`, `changeHistory.md`, `docs/change-summary.md`, `docs/data-schema.md`, `famailink/README.md`, `famailink/app/globals.css`, `famailink/app/api/access/recompute/route.ts`, `famailink/app/api/access/recompute/status/route.ts`, `famailink/components/AccessPreferencesClient.tsx`, `famailink/lib/access/types.ts`, `famailink/lib/access/store.ts`, `famailink/lib/access/preview.ts`, `famailink/lib/access/recompute.ts`
- `Data Changes`: Add-only schema compatibility in `famailink/` for `profile_visibility_map`, `profile_subscription_map`, `access_recompute_jobs`, and `access_recompute_runs`.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - `/preferences` can run recompute and reload latest persisted status.
  - `/api/access/recompute/status` returns latest job/run plus derived-map summary.
- `Rollback Notes`: Revert this change to remove the Famailink recompute routes, persisted derived-map writes, and recompute status UI.
- `Design Decision Change`: No design decision change.

## 2026-04-12 (Famailink preferences + live preview)

- `Date`: 2026-04-12
- `Change`: Extended `famailink/` with a protected preferences page, direct OCI-backed APIs for subscription defaults, subscription person exceptions, sharing defaults, and sharing person exceptions, plus a live preview panel that shows relationship-driven tree visibility, subscription status, and sharing scope separately for a selected family member.
- `Type`: UI | API | Schema
- `Why`: Root cause was that the clean Famailink track could derive the family tree but still had no way to persist or preview the clarified product model. The prior Unit 1 implementation path also treated subscription as an access gate, which blurred the separation between tree visibility, notification preferences, and content sharing. This change addresses that root cause by adding a clean Famailink-only CRUD and preview surface on top of the relationship graph instead of reusing the older combined model.
- `Files`: `TODO.md`, `changeHistory.md`, `docs/change-summary.md`, `docs/data-schema.md`, `famailink/README.md`, `famailink/app/globals.css`, `famailink/app/tree/page.tsx`, `famailink/app/preferences/page.tsx`, `famailink/app/api/access/catalog/route.ts`, `famailink/app/api/access/preview/route.ts`, `famailink/app/api/access/subscription/defaults/route.ts`, `famailink/app/api/access/subscription/exceptions/people/route.ts`, `famailink/app/api/access/sharing/defaults/route.ts`, `famailink/app/api/access/sharing/exceptions/people/route.ts`, `famailink/components/AccessPreferencesClient.tsx`, `famailink/lib/model/relationships.ts`, `famailink/lib/family/store.ts`, `famailink/lib/access/types.ts`, `famailink/lib/access/store.ts`, `famailink/lib/access/preview.ts`, `famailink/lib/access/validation.ts`
- `Data Changes`: Add-only schema compatibility in `famailink/` for `subscription_default_rules`, `subscription_person_exceptions`, `owner_share_default_rules`, and `owner_share_person_exceptions`.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - `famailink/` exposes `/preferences` plus `/api/access/catalog`, `/api/access/subscription/defaults`, `/api/access/subscription/exceptions/people`, `/api/access/sharing/defaults`, `/api/access/sharing/exceptions/people`, and `/api/access/preview`.
  - Tree lab still loads and links to the preferences page.
  - Preferences page saves/reloads subscription and sharing edits and preview reports tree visibility separately from notification and sharing outcomes.
- `Rollback Notes`: Revert this change to remove the Famailink preferences/API slice and the add-only access preference tables.
- `Design Decision Change`: No design decision change.

## 2026-04-11 (Famailink clean app shell + OCI preflight fix)

- `Date`: 2026-04-11
- `Change`: Started a clean `famailink/` app track with local login only, signed-cookie session, OCI-backed people/relationship reads, and a first tree-lab page that groups visible relatives by relationship bucket around the signed-in person. Also fixed `scripts/oci-db-preflight.cjs` so it loads `.env.local` / `.env` before checking OCI connectivity.
- `Type`: UI | API | Infra
- `Why`: Root cause was scope drift and model confusion in the prior `efl2` path. Famailink needed a cleaner starting point that proves local auth and relationship derivation first, without carrying mixed-auth behavior or older Unit 1 assumptions. Separately, the OCI preflight script was giving false failures because it did not load the same local env files as the other OCI scripts.
- `Files`: `TODO.md`, `designchoices.md`, `changeHistory.md`, `docs/change-summary.md`, `scripts/oci-db-preflight.cjs`, `famailink/package.json`, `famailink/tsconfig.json`, `famailink/next.config.ts`, `famailink/.eslintrc.json`, `famailink/README.md`, `famailink/oracledb.d.ts`, `famailink/app/layout.tsx`, `famailink/app/page.tsx`, `famailink/app/login/page.tsx`, `famailink/app/tree/page.tsx`, `famailink/app/api/auth/login/route.ts`, `famailink/app/api/auth/logout/route.ts`, `famailink/lib/auth/password.ts`, `famailink/lib/auth/session.ts`, `famailink/lib/auth/guards.ts`, `famailink/lib/oci/client.ts`, `famailink/lib/family/store.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run db:preflight` passes and connects as the configured OCI app user.
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - `famailink/` exposes only `/`, `/login`, `/tree`, `/api/auth/login`, and `/api/auth/logout`.
- `Rollback Notes`: Revert this change to remove the new `famailink/` app shell and the local-env preflight behavior.
- `Design Decision Change`: Yes. The repository now records the clarified Famailink model where tree visibility, subscriptions, and sharing are separate concerns.

## 2026-04-08 (Unit 1 greenfield isolation reset: rollback + `efl2/` scaffold)

- `Date`: 2026-04-08
- `Change`: Rolled production back to pre-Unit-1 deployment, then started a true isolated Unit 1 greenfield track on branch `unit1-greenfield` with a standalone app in `efl2/` (login/session + Unit 1 preferences/resync/preview only).
- `Type`: Infra | UI | API | Schema
- `Why`: Root cause was release-scope mismatch. Unit 1 had been shipped as an additive feature set on `main`, which violated the agreed requirement to rebuild in an isolated track and migrate functionality in controlled units.
- `Files`: `TODO.md`, `designchoices.md`, `efl2/package.json`, `efl2/tsconfig.json`, `efl2/next.config.ts`, `efl2/.eslintrc.json`, `efl2/README.md`, `efl2/app/layout.tsx`, `efl2/app/page.tsx`, `efl2/app/login/page.tsx`, `efl2/app/u1/page.tsx`, `efl2/components/U1PreferencesClient.tsx`, `efl2/app/api/auth/login/route.ts`, `efl2/app/api/auth/logout/route.ts`, `efl2/app/api/u1/access/catalog/route.ts`, `efl2/app/api/u1/access/subscription/defaults/route.ts`, `efl2/app/api/u1/access/subscription/exceptions/people/route.ts`, `efl2/app/api/u1/access/sharing/defaults/route.ts`, `efl2/app/api/u1/access/sharing/exceptions/people/route.ts`, `efl2/app/api/u1/access/resync/route.ts`, `efl2/app/api/u1/access/resync/status/route.ts`, `efl2/app/api/u1/access/preview/route.ts`, `efl2/lib/auth/password.ts`, `efl2/lib/auth/session.ts`, `efl2/lib/auth/guards.ts`, `efl2/lib/oci/client.ts`, `efl2/lib/u1/types.ts`, `efl2/lib/u1/store.ts`, `efl2/lib/u1/resolver.ts`, `efl2/types/oracledb.d.ts`
- `Data Changes`: No destructive DB changes. `efl2` includes add-only compatibility ensures for Unit 1 tables/indexes (`subscription_default_rules`, `subscription_person_exceptions`, `owner_share_default_rules`, `owner_share_person_exceptions`, `profile_access_map`, `access_recompute_jobs`, `access_recompute_runs`).
- `Verify`:
  - Production rollback completed: `vercel rollback https://the-eternal-family-link-c4wglyatu-steve-estes-projects.vercel.app --yes`.
  - `npm run lint --prefix efl2` passes.
  - `npm run build --prefix efl2` passes.
  - Build output contains only Unit 1 lab routes (`/login`, `/u1`, `/api/u1/access/*`, `/api/auth/login`, `/api/auth/logout`).
- `Rollback Notes`: To undo greenfield scaffold, remove `efl2/` and revert this commit on `unit1-greenfield`. Existing production app remains on the rolled-back deployment lineage.
- `Design Decision Change`: Yes. Added a new decision in `designchoices.md` (2026-04-08) that Unit 1 must be built/deployed as an isolated greenfield track.

## 2026-04-08 (Unit 1 isolated access-policy lab: `/u1` + `/api/u1/access/*`)

- `Date`: 2026-04-08
- `Change`: Implemented Unit 1 isolated access-policy lab with new Unit 1 OCI-compatible tables, resolver/recompute pipeline, authenticated API surface under `/api/u1/access/*`, and a minimal `/u1` admin UI for editing subscription/sharing rules, triggering resync/audit, and previewing effective access outcomes.
- `Type`: UI | API | Data | Schema
- `Why`: Root cause was missing dedicated infrastructure for the new relationship-driven subscription/share model. There was no isolated surface to define rules/exceptions, no derived access-map recompute path, and no deterministic preview/status path for validating behavior before broader feature integration.
- `Files`: `src/lib/oci/tables.ts`, `src/lib/u1/types.ts`, `src/lib/u1/access-store.ts`, `src/lib/u1/access-resolver.ts`, `src/lib/u1/api.ts`, `src/app/api/u1/access/catalog/route.ts`, `src/app/api/u1/access/subscription/defaults/route.ts`, `src/app/api/u1/access/subscription/exceptions/people/route.ts`, `src/app/api/u1/access/subscription/exceptions/households/route.ts`, `src/app/api/u1/access/sharing/defaults/route.ts`, `src/app/api/u1/access/sharing/exceptions/people/route.ts`, `src/app/api/u1/access/sharing/exceptions/households/route.ts`, `src/app/api/u1/access/resync/route.ts`, `src/app/api/u1/access/resync/status/route.ts`, `src/app/api/u1/access/preview/route.ts`, `src/app/u1/page.tsx`, `src/components/u1/U1AccessLabClient.tsx`, `TODO.md`
- `Data Changes`: Added compatibility-managed tables and indexes for Unit 1 (`subscription_default_rules`, `subscription_person_exceptions`, `subscription_household_exceptions`, `owner_share_default_rules`, `owner_share_person_exceptions`, `owner_share_household_exceptions`, `profile_access_map`, `access_recompute_jobs`, `access_recompute_runs`). No destructive migration applied.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes from canonical Windows path `C:\Users\steph\the-eternal-family-link`.
  - `/u1` loads for authenticated users and can save each JSON rule/exception payload.
  - `Resync Access` and `Resync + Audit` return status and update latest recompute job/run state.
  - `Preview Access` returns effective visibility/placeholder/scope outcome for selected target person.
- `Rollback Notes`: Revert this commit to remove Unit 1 routes/libs/UI and table-compatibility additions.
- `Design Decision Change`: No design decision change.

## 2026-04-06 (fullscreen image lightbox with zoom + navigation)

- `Date`: 2026-04-06
- `Change`: Added a reusable fullscreen image lightbox and wired it into person, household, media-library, and shares image views so clicking an image opens a maximized preview with zoom controls and previous/next navigation where applicable.
- `Type`: UI
- `Why`: Root cause was static large-image previews across multiple surfaces with no shared zoom state or gallery navigation path. Users could open larger previews but could not zoom or move through adjacent images from the same context.
- `Files`: `src/components/media/ImageLightboxModal.tsx`, `src/components/PersonEditModal.tsx`, `src/components/HouseholdEditModal.tsx`, `src/components/MediaLibraryClient.tsx`, `src/components/shares/SharesClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` still fails in this workspace due to existing mixed path-casing warnings and pre-existing `/404` prerender `useContext` null failure, not introduced by this change.
  - Clicking images in person/household/media-library/shares opens fullscreen viewer with zoom controls and keyboard navigation (`Esc`, arrow keys, `+`, `-`, `0`).
- `Rollback Notes`: Revert this commit to restore prior static large-preview behavior.
- `Design Decision Change`: No design decision change.

## 2026-04-05 (New Conversation modal stacking fix)

- `Date`: 2026-04-05
- `Change`: Fixed Shares `New Conversation` modal layering so it opens above the thread modal instead of behind it.
- `Type`: UI
- `Why`: Root cause was modal stacking order. The `createConversationModalOpen` block rendered before the thread modal while both used the same backdrop z-index class (`person-modal-backdrop`), so the thread modal overlaid it. The fix sets an explicit higher z-index on the New Conversation backdrop.
- `Files`: `src/components/shares/SharesClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes from `C:\Users\steph\the-eternal-family-link`.
  - In Shares, clicking `New Conversation` from an open thread shows the modal on top and fully interactive.
- `Rollback Notes`: Revert this commit to restore prior shared-z-index behavior.
- `Design Decision Change`: No design decision change.

## 2026-04-05 (Shares uses separate modals for conversation list vs conversation content)

- `Date`: 2026-04-05
- `Change`: Finalized Shares modal flow so opening a share group shows only the conversation list modal, and selecting a conversation opens a separate conversation-content modal for posting and comments.
- `Type`: UI
- `Why`: Root cause was mixed responsibilities in one modal. Conversation-list and message-composer/post stream were rendered together, making the flow harder to scan and navigate.
- `Files`: `src/components/shares/SharesClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes from `C:\Users\steph\the-eternal-family-link`.
  - Opening a share group shows only the conversation list and member chips.
  - Selecting a conversation opens the separate conversation modal with posts/comments/composer.
  - Closing the conversation modal returns to the conversation list modal.
- `Rollback Notes`: Revert this commit to restore single-modal thread rendering.
- `Design Decision Change`: No design decision change.

## 2026-04-05 (Shares group open is conversation-list first)

- `Date`: 2026-04-05
- `Change`: Updated Shares group-open behavior to stop auto-selecting a default/first conversation. Opening a share group now shows only the conversation list until a conversation is explicitly selected. Posts/comments/composer remain conversation-scoped and load only after selection.
- `Type`: UI
- `Why`: Root cause was auto-selection fallback in `SharesClient` conversation-load effect (`defaultConversationId`/first-row fallback), which opened content immediately and made the flow harder to understand.
- `Files`: `src/components/shares/SharesClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (existing unrelated TreeGraph warning remains).
  - Opening a share group shows conversation list only.
  - Conversation content loads only after selecting a conversation row.
  - Deep-link open (`threadId + conversationId`) still opens the targeted conversation.
- `Rollback Notes`: Revert this commit to restore auto-open default conversation behavior.
- `Design Decision Change`: No design decision change.

## 2026-04-05 (People-first Shares phase 9.1: membership-based thread access/listing)

- `Date`: 2026-04-05
- `Change`: Started people-first Shares Phase 9.1 by moving thread inbox/listing and thread resolution to membership-first lookup. Shares thread GET now lists all threads where the actor is an active member across families, and thread route resolution now validates by (`thread_id`, `person_id`) membership instead of active-family-group key lookup.
- `Type`: API | Data
- `Why`: Root cause was family-group-scoped resolution in the share read path. Reproduction: users switching active family group could lose expected conversation visibility/context despite being valid thread members, because thread lookup depended on active-family-group key iteration first.
- `Files`: `src/lib/oci/tables.ts`, `src/lib/shares/thread-access.ts`, `src/app/api/t/[tenantKey]/shares/threads/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/conversations/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/conversations/[conversationId]/read/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/upload/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/[postId]/comments/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/read/route.ts`, `TODO.md`, `designchoices.md`, `docs/data-schema.md`, `docs/design-decisions.md`
- `Data Changes`: No schema migration in this phase. Added new OCI helper query paths only (`getOciShareThreadForPerson`, `listOciShareThreadsForPersonAnyFamily`).
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (existing unrelated TreeGraph warning remains).
  - `/api/t/[tenantKey]/shares/threads` returns actor-member threads across family groups.
  - `/api/t/[tenantKey]/shares/threads/[threadId]/...` resolves valid member access even when active family group differs from thread family context.
- `Rollback Notes`: Revert this commit to restore family-group-first thread listing and resolution behavior.
- `Design Decision Change`: Yes. Added people-first membership-first Shares access kickoff decision in `designchoices.md`.

## 2026-04-05 (Header Help icon rendered as question mark)

- `Date`: 2026-04-05
- `Change`: Fixed the header Help action icon so it renders as a visible question mark glyph instead of appearing as a dot.
- `Type`: UI
- `Why`: Root cause was icon rendering configuration in `HelpIcon`: the SVG lacked explicit sizing/stroke presentation, so it displayed as a small filled mark in the help button.
- `Files`: `src/components/UserMenu.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - Header Help control shows a visible `?` icon next to user initials.
- `Rollback Notes`: Revert this commit to restore prior Help icon rendering.
- `Design Decision Change`: No design decision change.

## 2026-04-05 (Shares comment post now preserves active conversation context)

- `Date`: 2026-04-05
- `Change`: Updated Shares comment-post behavior so posting a comment no longer forces full thread/conversation refresh keys. Instead, it updates local conversation/thread state in place (`lastActivityAt`, unread totals, and comment list) and preserves the currently open conversation.
- `Type`: UI
- `Why`: Root cause was a state-reset bug in [`createComment`](src/components/shares/SharesClient.tsx): after successful comment post, it bumped both `threadsRefreshKey` and `conversationsRefreshKey`, which re-ran selection logic and could jump the UI back to a default/general conversation.
- `Files`: `src/components/shares/SharesClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (existing unrelated TreeGraph warning remains).
  - In Shares, posting a comment keeps the user in the same conversation instead of jumping to whole-family/general.
- `Rollback Notes`: Revert this commit to restore refresh-key behavior after comment post.
- `Design Decision Change`: No design decision change.

## 2026-04-05 (Share groups now contain conversation topics + header action relocation)

- `Date`: 2026-04-05
- `Change`: Added conversation-topic modeling inside each share group (`thread`) with required-title creation, per-conversation unread/read tracking, conversation-scoped posting, and deep-link open support (`threadId` + `conversationId`). Also moved Help/Admin/Sign out actions into the user-initials area (Help as `?` icon beside initials; Admin + Sign out in popout) and removed those actions from top nav.
- `Type`: UI | API | Schema
- `Why`: Root cause was a model mismatch: share groups had only one flat post stream, so distinct topics and topic-level read state were not possible. Header actions were also duplicated across top nav and user menu, creating navigation clutter.
- `Files`: `src/components/shares/SharesClient.tsx`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/conversations/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/conversations/[conversationId]/read/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/upload/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/[postId]/comments/route.ts`, `src/lib/oci/tables.ts`, `src/app/api/t/[tenantKey]/people/[personId]/share-conversations/route.ts`, `src/components/PersonEditModal.tsx`, `src/components/HeaderNav.tsx`, `src/components/UserMenu.tsx`, `src/components/AppHeader.tsx`, `src/app/globals.css`, `oci-schema.sql`, `docs/data-schema.md`, `designchoices.md`, `docs/design-decisions.md`, `TODO.md`
- `Data Changes`: Added `share_conversations` and `share_conversation_members` compatibility/bootstrap paths and added `conversation_id` on `share_posts` with index support.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` still fails in this workspace on the pre-existing Windows path-casing + `/404` prerender issue (not introduced by this change).
  - In Shares UI, opening a share group shows conversation topics ordered by activity with unread badges.
  - Creating a conversation requires a title and can include initial text/media.
  - Selecting a conversation loads only that conversation’s posts/comments and marks it read.
  - Person modal `Media` tab now shows linked share conversations with open links to the conversation context.
  - Header no longer shows top-level Help/Admin/Sign out pills; those actions are available from the user-initials area.
- `Rollback Notes`: Revert this commit to return to flat thread-only shares and prior header action placement.
- `Design Decision Change`: Yes. Added decisions for conversation-topic modeling and header action placement in `designchoices.md`.

## 2026-04-04 (Share thread-first UX + seeded defaults + chat alignment)

- `Date`: 2026-04-04
- `Change`: Removed the quick-audience selector from Share, auto-seeded default audience threads (siblings/immediate-family/entire-family plus family-group scope), added unread-count badges on thread rows, upgraded Create New Group to chip-search member editing with audience seeding, and aligned conversation bubbles as chat-style (`You` on right, others on left) while keeping member color coding.
- `Type`: UI
- `Why`: Root cause was a workflow mismatch: default audience threads were hidden behind quick-open controls, group member editing used a low-clarity multi-select, and conversations rendered as full-width cards instead of left/right message flow.
- `Files`: `src/components/shares/SharesClient.tsx`, `TODO.md`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - Share page shows thread list directly (no quick-audience picker).
  - Default audience threads appear in thread list without manual quick-open.
  - Thread row shows unread count badge on the right.
  - Create New Group supports search/add/remove member chips and optional audience-seed loading.
  - In thread modal, signed-in user posts/comments render on the right; other members render on the left.
- `Rollback Notes`: Revert this commit to restore quick-audience controls, multi-select member editor, and full-width non-chat bubble layout.
- `Design Decision Change`: No design decision change.

## 2026-04-04 (Share UI modal workflow + member color bubbles)

- `Date`: 2026-04-04
- `Change`: Renamed the left-nav/home label from `Shares` to `Share`, moved custom-group creation into a modal titled `Create New Group`, moved its trigger to the bottom of the left panel, and changed thread viewing to open in a modal with member-color-coded message/comment bubbles.
- `Type`: UI
- `Why`: Root cause was a workflow/UX mismatch in the Shares surface: group creation and thread content were always inline, which did not match requested modal interaction and made member identity context less clear inside conversations.
- `Files`: `src/components/shares/SharesClient.tsx`, `src/components/HeaderNav.tsx`, `src/app/page.tsx`, `src/app/t/[tenantKey]/page.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - Header/Home label shows `Share`.
  - `Create New Group` opens as a modal from the bottom button in the left panel.
  - Clicking a thread opens thread content in a modal and message/comment bubbles are member-color-coded.
- `Rollback Notes`: Revert this commit to restore inline thread panel and inline group creation flow.
- `Design Decision Change`: No design decision change.

## 2026-04-04 (Shares normalized custom groups + Immediate Family audience rule)

- `Date`: 2026-04-04
- `Change`: Added normalized custom-group storage (`share_groups`, `share_group_members`) and linked custom share threads via `share_threads.group_id`; updated Shares audience label/logic from household wording to `Immediate Family` semantics while keeping API key compatibility (`household`).
- `Type`: UI | API | Schema | Data
- `Why`: Root cause was a model/design gap: custom groups were encoded only as thread audience signatures, which coupled group identity to thread rows and limited lifecycle flexibility; household audience behavior did not match requested immediate-family sharing behavior.
- `Files`: `src/lib/oci/tables.ts`, `src/app/api/t/[tenantKey]/shares/threads/route.ts`, `src/lib/shares/audience.ts`, `src/components/shares/SharesClient.tsx`, `oci-schema.sql`, `docs/data-schema.md`, `designchoices.md`, `TODO.md`
- `Data Changes`: New normalized tables (`share_groups`, `share_group_members`), new `share_threads.group_id` column/index, and compatibility bootstrap for all additions. No mandatory migration/backfill required for active behavior.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - Creating custom group with the same exact member set reuses existing normalized group/thread.
  - Custom-group threads now persist `group_id` link.
  - Shares quick-audience selector shows `Immediate Family`.
  - Immediate-family recipient resolution follows rule:
    - actor + spouse + user-children when user-children exist;
    - else actor + parents + siblings + spouse.
- `Rollback Notes`: Revert this commit to restore signature-only custom-group thread behavior and previous household audience semantics.
- `Design Decision Change`: Yes. Added decisions for normalized custom-group model and Immediate Family audience semantics in `designchoices.md`.

## 2026-04-04 (Family Shares custom groups + member header + selection-open UX)

- `Date`: 2026-04-04
- `Change`: Updated Shares so audience selection opens threads directly (no `Open Thread` button), selected thread view shows member chips at the top, and custom member-based groups can be created with duplicate-member-set prevention.
- `Type`: UI | API
- `Why`: Root cause was a workflow/design gap: opening threads required an extra button click, selected-thread membership wasn’t visible in-context, and users could create redundant groups with identical members.
- `Files`: `src/components/shares/SharesClient.tsx`, `src/app/api/t/[tenantKey]/shares/threads/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/route.ts`, `TODO.md`, `designchoices.md`
- `Data Changes`: No schema or data migration changes.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - Selecting quick audience/group opens or reuses the thread immediately.
  - Creating a custom group with the same exact member set reuses the existing thread and returns duplicate notice.
  - Selected thread shows current member chips at the top.
- `Rollback Notes`: Revert this commit to restore prior open-button flow and remove custom-group dedupe/member header behavior.
- `Design Decision Change`: Yes. Added `Family Shares group creation + thread-open UX` decision in `designchoices.md`.

## 2026-04-04 (Legacy media/share compatibility retirement + reset tooling)

- `Date`: 2026-04-04
- `Change`: Removed legacy media compatibility fallbacks from core OCI media reads and added a hard-cutover reset script for test-only share/media content.
- `Type`: API | Data | Tooling
- `Why`: Root cause was mixed compatibility behavior: old test rows still appeared because read paths still accepted legacy fallback values (`MediaLinks` descriptions/metadata and `usage_type='share'` links). In a test-only dataset, this added ambiguity without value.
- `Files`: `src/lib/oci/tables.ts`, `src/lib/google/photo-resolver.ts`, `scripts/reset-content-hard-cutover.cjs`, `package.json`, `TODO.md`, `designchoices.md`
- `Data Changes`: No schema migration. Added reset utility (`content:reset:hard-cutover` dry run, `content:reset:hard-cutover:apply` apply) to delete share/media/face/comment test content and media-type attributes, then clear stale profile-photo pointers.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - `npm run content:reset:hard-cutover` reports before counts without mutation.
  - `npm run content:reset:hard-cutover:apply` clears target tables/rows in approved environment.
- `Rollback Notes`: Revert this commit to restore previous compatibility behavior; data reset operations are destructive and should be treated as non-rollbackable unless DB backup exists.
- `Design Decision Change`: Yes. Added legacy-support retirement decision in `designchoices.md`.

## 2026-04-04 (Family Shares upload canonicalized to person history path; no migration)

- `Date`: 2026-04-04
- `Change`: Updated Shares media upload (`/shares/threads/[threadId]/posts/upload`) to write tagged-person associations through the canonical person attribute + media association path (`createAttribute` + `syncPersonMediaAssociations`) instead of bespoke `media_links` share-only writes.
- `Type`: API | Data
- `Why`: Root cause was split write behavior. Shares upload stored media assets and share posts, but person-history linkage used a parallel link-only path (`usage_type=share`) that bypassed canonical person attribute/media association logic. This caused integration drift versus the existing media/person history model.
- `Files`: `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/upload/route.ts`, `TODO.md`
- `Data Changes`: No schema change. No migration/backfill required for current environment (test-only data per product direction).
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Share upload creates a share post and writes tagged-person media associations via canonical person attribute flow.
  - Tagged media appears in person history surfaces driven by canonical media links/attributes.
- `Rollback Notes`: Revert this commit to restore prior share-only person-link write path.
- `Design Decision Change`: No design decision change.

## 2026-04-04 (Family Shares hardening phase start: cross-family thread resolution)

- `Date`: 2026-04-04
- `Change`: Hardened Family Shares thread/post/comment/read paths to resolve thread access across all family groups in the signed-in user’s access list (not only active family group), and updated Shares thread listing to aggregate threads across accessible family groups.
- `Type`: API | UI
- `Why`: Root cause was over-scoped route resolution: endpoints used the active `tenantKey` as the only `family_group_key`, which caused valid threads created for another accessible family group to disappear or return `thread_not_found/forbidden` after refresh.
- `Files`: `src/lib/shares/thread-access.ts`, `src/app/api/t/[tenantKey]/shares/threads/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/upload/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/[postId]/comments/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/read/route.ts`, `src/components/shares/SharesClient.tsx`, `TODO.md`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - Threads created for another accessible family group remain loadable in Shares and can be read/posted/commented from the current session.
- `Rollback Notes`: Revert this commit to restore active-family-only thread resolution behavior.
- `Design Decision Change`: No design decision change.

## 2026-04-04 (Family Shares foundation: threads, posts, comments, push-ready outbox)

- `Date`: 2026-04-04
- `Change`: Added Family Shares foundation with audience-based thread APIs, post/media upload APIs, post-comment APIs, thread read-state API, push-subscription register/unregister API, notification-dispatch scaffold API, and a new `Shares` UI surface linked from Home and top navigation.
- `Type`: UI | API | Schema
- `Why`: Root cause was a capability gap: the app had media and comments but no persistent audience-thread model for WhatsApp-style sharing, no dedicated thread/post/comment API contract, and no asynchronous notification queue model to keep user writes fast.
- `Files`: `src/lib/oci/tables.ts`, `oci-schema.sql`, `src/lib/shares/audience.ts`, `src/app/api/t/[tenantKey]/shares/audience/resolve/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/upload/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/[postId]/comments/route.ts`, `src/app/api/t/[tenantKey]/shares/threads/[threadId]/read/route.ts`, `src/app/api/t/[tenantKey]/shares/push-subscriptions/route.ts`, `src/app/api/t/[tenantKey]/shares/notifications/dispatch/route.ts`, `src/components/shares/SharesClient.tsx`, `src/app/shares/page.tsx`, `src/app/t/[tenantKey]/shares/page.tsx`, `src/components/HeaderNav.tsx`, `src/app/page.tsx`, `src/app/t/[tenantKey]/page.tsx`, `docs/data-schema.md`, `designchoices.md`, `TODO.md`
- `Data Changes`: Added normalized share/notification tables (`share_threads`, `share_thread_members`, `share_posts`, `share_post_comments`, `push_subscriptions`, `notification_outbox`) with compatibility bootstrap and lookup indexes.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - User can open/create an audience thread, post text, upload media post, and add comments from `/shares`.
  - New `Shares` destination appears in Home tiles and header nav in current UX style.
- `Rollback Notes`: Revert this commit to remove Shares API/UI and new schema compatibility paths.
- `Design Decision Change`: Yes. Added `Family Shares threads + notification pipeline` decision in `designchoices.md`.

## 2026-03-30 (threaded media comments in media modal)

- `Date`: 2026-03-30
- `Change`: Added robust media comments with conversational threads (top-level comments + replies), author/admin edit-delete controls, and a new `Comments` tab in the media modal.
- `Type`: UI | API | Schema
- `Why`: Root cause was a capability gap: media had no structured conversation model, so family discussion had no durable thread storage, reply hierarchy, or mutation permissions.
- `Files`: `src/components/MediaLibraryClient.tsx`, `src/app/api/t/[tenantKey]/photos/[fileId]/comments/route.ts`, `src/app/api/t/[tenantKey]/photos/[fileId]/comments/[commentId]/route.ts`, `src/lib/oci/tables.ts`, `oci-schema.sql`, `docs/data-schema.md`, `designchoices.md`, `TODO.md`
- `Data Changes`: New `media_comments` table contract with threaded `parent_comment_id`, author fields, status lifecycle, and lookup indexes (`file`, `parent`, `author`).
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` compiles/type-checks, but local build still fails at existing `/404` prerender path-casing issue (`C:\\Users` vs `C:\\users`) unrelated to this feature.
  - Media modal `Comments` tab supports add/reply/edit/delete thread actions.
  - Delete is soft-delete and preserves reply/thread continuity.
- `Rollback Notes`: Revert this commit to remove media comments routes/UI and media-comments schema compatibility/bootstrap paths.
- `Design Decision Change`: Yes. Added `Media conversation threads` decision in `designchoices.md`.

## 2026-03-30 (mobile media tab shows unlimited rows)

- `Date`: 2026-03-30
- `Change`: Updated media library paging so mobile viewports (`max-width: 720px`) no longer cap visible media to a fixed row/page count; mobile now shows all filtered results in a single scroll list while desktop keeps paged rows.
- `Type`: UI
- `Why`: Root cause was a code-side pagination cap (`columns * 3`) applied to all screen sizes, which limited mobile browsing to a small fixed slice per page.
- `Files`: `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - On mobile width, media tab renders all filtered items without `Prev`/`Next` paging.
  - On desktop width, existing page behavior remains.
- `Rollback Notes`: Revert this commit to restore fixed page-size behavior on mobile.
- `Design Decision Change`: No design decision change.

## 2026-03-30 (Header Help opens in separate window)

- `Date`: 2026-03-30
- `Change`: Updated header navigation Help behavior to open in a separate window (`efl_help`) with fallback to new tab/current route if popup opening is blocked, including the mobile nav-select Help option.
- `Type`: UI
- `Why`: Root cause was a workflow gap: Help could only open in the current route context, which made side-by-side use difficult while editing in other app screens.
- `Files`: `src/components/HeaderNav.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - Clicking `Help` in header opens Help in a separate window when allowed.
  - If popup is blocked, Help still opens via fallback.
- `Rollback Notes`: Revert this commit to restore prior in-tab header Help navigation behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-30 (Help AI deterministic playbooks + dynamic action links)

- `Date`: 2026-03-30
- `Change`: Added deterministic Help playbooks with dynamic action links, extended Help API responses to include structured `actions`, rendered those action links in the Help UI, and added person-profile deep-link handling so Help actions can open profile context (`tab=photos`, `action=add-media`) directly.
- `Type`: UI | API
- `Why`: Root cause was a capability gap in Help behavior: it depended on free-text AI responses with no reliable task playbooks, no actionable link payloads, and no deep-link execution path for direct workflow launch.
- `Files`: `src/lib/ai/help.ts`, `src/lib/ai/help-guide.ts`, `src/app/api/t/[tenantKey]/ai/help/route.ts`, `src/components/help/HelpAssistantClient.tsx`, `src/components/PersonProfileRouteClient.tsx`, `src/components/PersonEditModal.tsx`, `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - Asking Help "How do I add a photo to my profile?" returns deterministic guidance plus action buttons.
  - Clicking `Add Media To My Profile` opens the current user profile in `Photos` context and launches add-media flow.
  - Non-playbook questions still return AI fallback answers.
- `Rollback Notes`: Revert this commit to restore prior free-text-only Help behavior without structured action links/deep-link launch.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (home birthdays range filter corrected to true range bounds)

- `Date`: 2026-03-29
- `Change`: Updated Home birthdays filtering so `Today`, `This week`, and `This Month` use real range bounds and include birthdays anywhere in that selected range (not only future birthdays).
- `Type`: UI
- `Why`: Root cause was a code issue in `BirthdaysSection`: it computed only the next future birthday occurrence and then compared it to range end, which excluded birthdays earlier in the current week/month.
- `Files`: `src/components/home/BirthdaysSection.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - On Home birthdays card, `This week` includes birthdays from the full current week window and `This Month` includes birthdays from the full current month window.
- `Rollback Notes`: Revert this commit to restore prior upcoming-only behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (person photo editor AI face detection + save actions)

- `Date`: 2026-03-29
- `Change`: Added AI face detection and face-save actions to the photo edit form launched from the Person modal Media tab, including Detect/Load controls, per-face crop previews, person/label inputs, and link/not-family/label-only save actions with debug output.
- `Type`: UI | API
- `Why`: Root cause was a code integration gap: person photo edit used a separate detail form that never implemented the existing `/photos/{fileId}/faces` and `/faces/{faceId}/associate` workflow already present in the main Media modal.
- `Files`: `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - In Person modal -> Media -> open photo detail, AI Face Detection section appears with `Detect faces (OCI Vision)` and `Load saved faces`.
  - Face link actions persist and linked chips refresh after successful person association.
- `Rollback Notes`: Revert this commit to remove AI face detection controls from the person photo editor.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (attribute import guide copy-to-clipboard action)

- `Date`: 2026-03-29
- `Change`: Added a `Copy to Clipboard` button in the Person modal attribute import guide panel that copies headers, field rules, allowed attribute types/categories, and sample CSV in one paste-ready text block.
- `Type`: UI
- `Why`: Root cause was a usability gap in the new import guide flow: users could view format details but had no one-click way to copy the full guidance payload for spreadsheet prep.
- `Files`: `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - In Person modal `Attributes` -> `Format & Guide`, clicking `Copy to Clipboard` copies headers, field rules, type options, and sample CSV.
- `Rollback Notes`: Revert this commit to remove the copy action and status message from the import guide panel.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (person attribute import guide + upload flow)

- `Date`: 2026-03-29
- `Change`: Added a person-scoped attribute import workflow with two controls in the Person modal Attributes tab: `Format & Guide` (shows CSV format/sample/type/category options/field limits) and `Upload Import File` (imports CSV rows into the active person).
- `Type`: UI | API
- `Why`: Root cause was a capability gap: there was no guided bulk-import path for person attributes, so users had no supported way to import rows with tenant-specific type/category constraints.
- `Files`: `src/app/api/t/[tenantKey]/people/[personId]/attributes/import/route.ts`, `src/components/PersonEditModal.tsx`, `TODO.md`
- `Data Changes`: No schema change. Import writes canonical `Attributes` rows for the active person via existing create path; duplicate rows are skipped by fingerprint.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - In Person modal `Attributes`, `Format & Guide` opens a guide with expected headers, field rules, allowed type/category options, and sample CSV.
  - `Upload Import File` accepts CSV and returns created/skipped/failed status, then refreshes the person attribute state.
- `Rollback Notes`: Revert this commit to remove the person attribute import route and UI controls.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (person modal media linking now supports active-person attributes)

- `Date`: 2026-03-29
- `Change`: Added attribute link/unlink support to the Person modal Media detail `Linked To` control, including an attribute-only candidate list scoped to the active person.
- `Type`: UI | API
- `Why`: Root cause was capability gap in the linking flow: the modal only allowed linking selected media to people/households, even though attribute-level media links are part of the data model.
- `Files`: `src/components/PersonEditModal.tsx`, `src/app/api/t/[tenantKey]/people/[personId]/attributes/[attributeId]/media-link/route.ts`, `TODO.md`
- `Data Changes`: No schema migration. Runtime now creates/removes `media_links` rows for `entity_type='attribute'` via the new route.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - In Person modal Media detail, searching `Linked To` now returns active-person attributes and supports add/remove attribute links.
  - Linked attribute chips refresh after link/unlink and persist after reopening the modal.
- `Rollback Notes`: Revert this commit to restore people/household-only linking in Person modal media detail.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (attributes SQL filter + fan-out reduction for NJS-040 timeouts)

- `Date`: 2026-03-29
- `Change`: Replaced full-table `Attributes` reads with SQL-filtered `entity_type + entity_id` queries, added explicit attributes index compatibility creation, and changed `/api/t/[tenantKey]/attributes` media enrichment from parallel fan-out to sequential loading to avoid OCI pool queue saturation.
- `Type`: API | Infra | Performance
- `Why`: Root cause of repeated `attribute_load_failed` with `NJS-040` was connection pool starvation from full-table attribute scans plus parallel per-attribute media-link DB calls in the same request path.
- `Files`: `src/lib/oci/tables.ts`, `src/lib/attributes/store.ts`, `src/app/api/t/[tenantKey]/attributes/route.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - Attribute reads now use SQL filtering by `entity_type`/`entity_id` instead of loading all rows first.
  - Attributes route no longer issues parallel per-attribute media-link DB calls.
- `Rollback Notes`: Revert this commit to restore prior full-scan + parallel fan-out behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (reduce OCI pool hold time during media-assets DDL contention)

- `Date`: 2026-03-29
- `Change`: Removed retry-sleep loops for `media_assets` compatibility DDL contention handling so `ORA-14411`/`ORA-00054` exits immediately instead of holding pooled request connections through repeated waits.
- `Type`: Infra | API Reliability
- `Why`: Root cause of `NJS-040` (`connection request timeout`, queue timeout 60000) was pooled connections being occupied too long in the read path during compatibility DDL contention loops. Immediate contention exit reduces queue pressure.
- `Files`: `src/lib/oci/tables.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - Under DDL contention, read path no longer waits through multi-attempt sleep loops per column.
- `Rollback Notes`: Revert this commit to restore retry-wait behavior for media-assets compatibility DDL.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (fix ORA-14411 contention in media-assets compatibility DDL)

- `Date`: 2026-03-29
- `Change`: Hardened `ensureMediaAssetsTableCompatibility()` to tolerate concurrent DDL contention (`ORA-14411` / `ORA-00054`) by retrying briefly and then skipping that additive column for the current request instead of throwing a route-level 500.
- `Type`: Infra | API Reliability
- `Why`: Root cause of `attribute_load_failed` 500 was concurrent `ALTER TABLE media_assets ADD (...)` operations in the tenant attributes read path. One worker running compatibility DDL could cause another worker to fail with `ORA-14411`, bubbling to `[tenant-attributes] failed`.
- `Files`: `src/lib/oci/tables.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - During concurrent cold starts, media-assets compatibility DDL contention no longer hard-fails the request path.
- `Rollback Notes`: Revert this commit to restore previous strict DDL behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (OCI recoverable connection retry for tenant attributes 500s)

- `Date`: 2026-03-29
- `Change`: Added bounded retry handling at the shared OCI connection boundary so recoverable Oracle transport disconnects (`NJS-500` / `NJS-521`, EOF channel) retry once after resetting the cached pool.
- `Type`: Infra | API Reliability
- `Why`: Root cause was recoverable Oracle transport failure during `/api/t/[tenantKey]/attributes?entity_type=person...` reads. The request path reached OCI queries, raised `NJS-500/NJS-521`, and the route returned `attribute_load_failed` 500. A single targeted retry at `withConnection(...)` addresses this recoverable failure mode without changing data/schema behavior.
- `Files`: `src/lib/oci/tables.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from `C:\\Users\\steph\\the-eternal-family-link`).
  - For transient OCI channel drops, first failure is retried once instead of immediately returning route 500.
- `Rollback Notes`: Revert this commit to restore previous no-retry connection behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (Direct OCI thumbnail URLs + preview backfill)

- `Date`: 2026-03-29
- `Change`: Added direct OCI object URL delivery for media search/detail payloads (`previewUrl`, `originalUrl`) with UI fallback to existing proxy paths, exposed thumbnail/original object key fields from search/detail, and added runtime thumbnail-key backfill for legacy image assets missing `thumbnail_object_key` when preview is requested.
- `Type`: API | UI | Data
- `Why`: Root cause of tile lag was per-image proxy/session checks and frequent fallback to large originals when thumbnail keys were missing.
- `Files`: `src/lib/oci/object-storage.ts`, `src/app/api/t/[tenantKey]/photos/search/route.ts`, `src/app/api/t/[tenantKey]/photos/[fileId]/route.ts`, `src/components/MediaLibraryClient.tsx`, `src/lib/google/photo-resolver.ts`, `src/lib/oci/tables.ts`, `TODO.md`, `designchoices.md`
- `Data Changes`: `MediaAssets.thumbnail_object_key` can now be backfilled during preview resolution for image assets that have original object keys but missing thumbnail keys.
- `Design Decision`: Updated `designchoices.md` with the media thumbnail delivery decision (2026-03-29).
- `Verify`: Media tiles should request direct preview URLs when present; failed direct loads should automatically fall back to `/viewer/photo/...` proxy. Metadata tab should show thumbnail key from list-prefill when present. Legacy missing-thumbnail rows should self-heal after preview access.
- `Rollback Notes`: Revert this commit to restore proxy-only image loading and disable runtime thumbnail-key backfill.

## 2026-03-28 (AI tab render fix + lint noise suppression)

- `Date`: 2026-03-28
- `Change`: Adjusted the Media modal AI tab so the photo/face boxes render only after a Detect/Load run (no duplicate image before detection), excluded backup snapshots from TypeScript, relaxed ESLint rules to stop build-time noise, and added richer Vision error/debug details to the face-detect API response.
- `Type`: UI | Build
- `Why`: The AI tab JSX broke a Vercel build and showed the photo twice; backups were being type-checked; build output was cluttered by non-blocking lint hints.
- `Files`: `src/components/MediaLibraryClient.tsx`, `src/app/api/t/[tenantKey]/photos/[fileId]/faces/route.ts`, `tsconfig.json`, `.eslintrc.json`, `.eslintignore`
- `Data Changes`: None.
- `Verify`: `npm run lint` passes; Next.js build should compile without the previous JSX syntax error. Faces image only appears after clicking Detect/Load; empty state prompts detection.
- `Rollback Notes`: Revert commit; remove `backups` from tsconfig exclude and restore prior ESLint rules if needed.

## 2026-03-28 (Face crops and unclipped AI preview)

- `Date`: 2026-03-28
- `Change`: Removed the large full-image panel from the AI tab, kept per-face cropped previews directly under each `Face X` heading, tightened action buttons to one narrow row, and reset face/detect state when opening a new photo so old errors don’t linger.
- `Type`: UI
- `Why`: Full-image preview was covering face-link controls and made face numbering unclear; per-face crops with compact actions make assignment faster.
- `Files`: `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`: On the AI tab, no full-image panel is shown; each card shows the isolated face crop under `Face X`, and `Link person` / `Mark not family` / `Save label only` render as narrow one-row buttons.
- `Rollback Notes`: Revert this commit.

## 2026-03-28 (Face crop coordinate mapping fix)

- `Date`: 2026-03-28
- `Change`: Replaced percentage-based face crop positioning/sizing with pixel-based crop math derived from OCI normalized bbox coordinates, with bbox clamping for safety.
- `Type`: UI
- `Why`: Face crops were showing repeated/wrong regions because CSS `background-position` percentage semantics do not map linearly to normalized bbox coordinates.
- `Files`: `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Design Decision`: No design decision change.
- `Verify`: On AI tab detect results, each `Face X` crop should show a distinct isolated face region aligned to OCI bbox coordinates instead of repeated non-face tiles.
- `Rollback Notes`: Revert this commit.

## 2026-03-28 (Disable viewer PIN gate for photos)

- `Date`: 2026-03-28
- `Change`: Removed the PIN cookie check from the photo viewer proxy routes so signed-in users with tenant access can fetch photos without the extra unlock step.
- `Type`: API
- `Why`: Improve responsiveness and reduce 403s from missing viewer cookies; security trade-off accepted for now.
- `Files`: `src/app/viewer/photo/[fileId]/route.ts`, `src/app/t/[tenantKey]/viewer/photo/[fileId]/route.ts`
- `Data Changes`: None.
- `Verify`: Photo URLs load without requiring `viewer_access` cookies; authenticated users with tenant access still allowed; unauthorized users still get 403.
- `Rollback Notes`: Revert this change to re-enable the PIN gate.

## 2026-03-28 (Fix ORA-00001 collisions in face detection IDs)

- `Date`: 2026-03-28
- `Change`: Replaced face ID generation in the detect-faces route with a real SHA-256 hash of `fileId + faceIndex + bbox` so each detected face gets a stable unique ID.
- `Type`: API
- `Why`: Root cause of frequent `vision_failed` with `serviceCode=ORA-00001` was duplicate `face_id` values during multi-face inserts; previous logic truncated the hex-encoded seed prefix instead of hashing it.
- `Files`: `src/app/api/t/[tenantKey]/photos/[fileId]/faces/route.ts`
- `Data Changes`: None.
- `Verify`: Detect faces on a photo with multiple faces; `/faces` POST should no longer fail with `ORA-00001` and should return `faceCount > 1` where applicable.
- `Rollback Notes`: Revert this change.

## 2026-03-28 (Reduce per-request auth DB lookups for media proxy performance)

- `Date`: 2026-03-28
- `Change`: Added short-lived token-side caching for `tenantAccesses` in the NextAuth JWT callback and stopped re-querying access rows on every request when cached data is still fresh.
- `Type`: API | Performance
- `Why`: Image/proxy requests were repeatedly triggering Oracle lookups through JWT callback refresh logic, causing slow tile/original image loads and higher sensitivity to transient DB connectivity.
- `Files`: `src/lib/auth/options.ts`
- `Data Changes`: None.
- `Verify`: Repeated image tile requests should avoid frequent access-list DB calls for up to 5 minutes per session token; media proxy responses should be more stable/faster under load.
- `Rollback Notes`: Revert this change.

## 2026-03-27 (fix partial person-link failures from the media modal)

- `Date`: 2026-03-27
- `Change`: Fixed media-modal person linking so `MediaAssets` upserts no longer fail with Oracle `ORA-00932` on null numeric binds, and the person attribute POST route now cleans up a newly created attribute if the follow-up media sync fails. Repaired the broken `Brent Testing5` media row by creating the missing person and attribute `media_links`.
- `Type`: API | Data
- `Why`: Root cause was a `mixed code/data issue`. For existing media like `media-bedfb9c3`, the person-link route created the person attribute first and then called `syncPersonMediaAssociations(...)`. The asset upsert inside that sync used untyped null numeric binds, which reproduced an `ORA-00932` failure before any `media_links` were written. That left a partial attribute row behind, and the modal later showed the person chip from the attribute fallback even though the link request had failed.
- `Files`:
  - `src/lib/oci/tables.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/route.ts`
- `Data Changes`: Inserted the missing `attribute` and `person` `media_links` rows for `media_id = media-bedfb9c3`, `file_id = 1cZC4cg467s6XWRaZ8piKWtwAYVTpnfDi`, `attribute_id = attr-e48f29be`, and `person_id = p-c0efc168`.
- `Verify`:
  - Linking an existing image to a person from the media modal returns success instead of `Failed to link person`.
  - The modal shows the new person chip immediately after a successful link without requiring `Save` + reopen.
  - Brent’s file now has `household`, `attribute`, and `person` `media_links`.
  - A rollback-only dry run of the `media_assets` upsert for `media-bedfb9c3` succeeds without `ORA-00932`.
- `Rollback Notes`: Revert the route cleanup and typed numeric binds if they cause unintended write behavior, and delete the repaired Brent `media_links` rows if you need to restore the pre-fix partial state.
- `Design Decision Change`: No design decision change.

## 2026-03-27 (multi-tenant session guard refresh)

- `Date`: 2026-03-27
- `Change`: Added a feature-flagged multi-tenant guard refresh so API requests can authorize against all accessible family groups without re-auth when switching tenants. The guard now optionally refreshes tenant accesses on 401/403 scenarios and supports an env flag `ENABLE_MULTI_TENANT_SESSION`.
- `Type`: API
- `Why`: Root cause was a `session/tenant mismatch`. Users switching family groups could hit 401/403 because the session carried a primary tenant while `active_tenant` pointed to another; the guard did not re-evaluate access for the requested tenant.
- `Files`:
  - `src/lib/tenant/guard.ts`
  - `src/lib/tenant/context.ts`
  - `src/lib/env.ts`
- `Data Changes`: None.
- `Verify`:
  - With `ENABLE_MULTI_TENANT_SESSION=true`, a user with multiple family memberships can access `/api/t/{tenant}/...` for each membership without re-auth.
  - Access to a tenant the user is not a member of still returns 403.
- `Rollback Notes`: Set `ENABLE_MULTI_TENANT_SESSION` unset/false to revert to the prior single-tenant guard behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-26 (add empty AI tab to media modal)

- `Date`: 2026-03-26
- `Change`: Added a third `AI` tab to the media modal tab strip and left its body intentionally empty for now.
- `Type`: UI
- `Why`: Root cause was a `UI structure gap`. The modal tab model only supported `Details` and `Metadata`, so there was no reserved place to introduce an `AI` surface later without changing the tab structure again.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - The media modal shows `Details`, `Metadata`, and `AI` tabs.
  - Clicking `AI` switches the active tab without rendering any additional content yet.
  - `Details` and `Metadata` continue to render normally.
- `Rollback Notes`: Revert if the modal should not expose an empty placeholder tab.
- `Design Decision Change`: No design decision change.

## 2026-03-26 (extend metadata tab with asset identifiers)

- `Date`: 2026-03-26
- `Change`: Added `Media ID`, `Source Provider`, and `Thumbnail Key` to the media modal Metadata tab by extending the detail API payload with those asset-level fields.
- `Type`: UI
- `Why`: Root cause was a `code wiring issue`. The Metadata tab could only display fields that the media detail route returned, and the route was not exposing these asset identifiers even though they exist on the `MediaAssets` lookup.
- `Files`:
  - `src/lib/oci/tables.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/route.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Opening the media modal `Metadata` tab shows `Media ID`, `Source Provider`, and `Thumbnail Key` as read-only fields when present.
  - Existing metadata tab fields still render normally.
  - The modal still opens and the metadata detail API returns successfully.
- `Rollback Notes`: Revert if these asset identifiers should remain hidden from the modal.
- `Design Decision Change`: No design decision change.

## 2026-03-26 (switch media paging to full rows and split modal metadata)

- `Date`: 2026-03-26
- `Change`: Replaced the fixed 12-item media page size with a measured three-row page size based on the current grid columns, moved the media date field onto the same row as the name field in the modal, and split the modal into `Details` and `Metadata` tabs while keeping `Linked To` on the first tab.
- `Type`: UI
- `Why`: Root cause was a `UI code issue`. The media library was still paging by a hard-coded 12 even though the grid is responsive, so pages could not represent three full rows consistently, and the modal was forcing editable fields and stored metadata into one uninterrupted layout.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Media paging now advances by three full visible rows instead of a fixed 12 items.
  - The modal `Name` and `Date` fields render on the same row when there is enough width.
  - The modal shows `Details` and `Metadata` tabs.
  - `Linked To` remains on the `Details` tab.
  - The `Metadata` tab shows read-only labeled stored metadata values.
- `Rollback Notes`: Revert if the media grid should return to fixed-size paging and single-pane modal metadata display.
- `Design Decision Change`: No design decision change.

## 2026-03-26 (unify media search and linked-filter entry)

- `Date`: 2026-03-26
- `Change`: Replaced the separate media-text search bar and linked-filter search bar on the media page with one omnibox that can either commit a media text query or add person/household filter chips from the same input.
- `Type`: UI
- `Why`: Root cause was a `UI consistency and interaction issue`. The media tab exposed two different search boxes that looked redundant but actually drove different query paths, which made combining a text term like `wedding` with a linked person like `Dale Estes` harder to understand than it should be.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Typing a term and pressing `Enter` adds a removable text-search chip and refreshes the media results.
  - Typing a person or household name shows suggestion rows under the same input and selecting one adds the corresponding filter chip.
  - Combined filtering works for a text query plus one or more linked people/households.
  - `Include unlinked Drive files` remains beside the unified search control.
- `Rollback Notes`: Revert if separate dedicated search inputs are preferred over the combined omnibox model.
- `Design Decision Change`: No design decision change.

## 2026-03-26 (align media page with people-tab layout)

- `Date`: 2026-03-26
- `Change`: Restyled the top of the media page to follow the People tab pattern with an unboxed `Media Library` hero, a black `Add Media` button with a plus icon, unboxed filter/search controls, and added icons to the `People` and `Households` buttons on the People page.
- `Type`: UI
- `Why`: Root cause was a `UI consistency issue`. The top-level tabs were using different header and control treatments, which made the media page feel like a separate design system instead of following the established People-page pattern.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
  - `src/components/PeopleDirectory.tsx`
- `Data Changes`: None.
- `Verify`:
  - Build not run in this pass.
  - The media page header is no longer wrapped in a card.
  - `Add Media` uses the same compact black plus-button treatment as `Add Person`.
  - The media filter/search rows are unboxed and visually aligned with the People page.
  - The `People` and `Households` buttons on the People page show left-side icons.
- `Rollback Notes`: Revert if the media page should keep its separate card-style header treatment.
- `Design Decision Change`: No design decision change.

## 2026-03-26 (restructure media header and search controls)

- `Date`: 2026-03-26
- `Change`: Moved `Add Media` back into the top `Media Library` header row, added left-side icons to the media-type filters, changed the filter/search stack so the search row sits below the buttons with a magnifying-glass input and right-aligned range/paging block, and kept the people/household filter controls below that row.
- `Type`: UI
- `Why`: Root cause was a `UI layout issue`. The control hierarchy still did not match the intended visual order, `Add Media` was competing with the linked-filter controls, the filter buttons had no visual icon anchor, and the search/status/paging information was not grouped the way you specified.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Build not run in this pass.
  - `Add Media` sits on the top header row at the far right.
  - Media-type filters render with left-side icons.
  - The search row sits directly below the filter buttons with a search icon in the input.
  - `Showing x-y of z` is right-aligned with narrow side-by-side paging buttons.
  - People/household linked filters remain below the search row.
- `Rollback Notes`: Revert only if the previous header/control placement is preferred.
- `Design Decision Change`: No design decision change.

## 2026-03-26 (compact media filter row and linked-filter controls)

- `Date`: 2026-03-26
- `Change`: Tightened the five media-type filter buttons to fit in one row, changed `Last 12` to `Prev 12`, hid paging buttons unless they can actually page, and moved `Add Media` into the linked-filter controls as a smaller button.
- `Type`: UI
- `Why`: Root cause was a `UI layout issue`. The filter row still consumed too much width, the paging controls were visible even when inactive, and the top-card `Add Media` action was taking space away from the more relevant linked-filter controls.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Build not run in this pass per user instruction.
  - `All`, `Images`, `Videos`, `Audio`, and `Documents` fit on one row within the media card.
  - `Prev 12` only appears when there is a previous page.
  - `Next 12` only appears when there is another page.
  - `Add Media` appears as a compact button on the linked-filter row.
- `Rollback Notes`: Revert only if the wider filter buttons, always-visible paging controls, and top-card `Add Media` placement are preferred.
- `Design Decision Change`: No design decision change.

## 2026-03-26 (shrink media type filter buttons to fit the row)

- `Date`: 2026-03-26
- `Change`: Tightened the media-type filter row so the buttons share the available width and fit within the screen instead of sizing only to their content.
- `Type`: UI
- `Why`: Root cause was a `UI layout issue`. The filter buttons were set to fixed content width, which could overflow the available row width on smaller screens even after the controls were moved into a single top row.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - The four media-type buttons fit in one row within the card width.
  - The buttons remain readable and clickable on smaller screens.
- `Rollback Notes`: Revert only if content-width filter buttons are preferred over fixed shared-width buttons.
- `Design Decision Change`: No design decision change.

## 2026-03-26 (reflow media library controls)

- `Date`: 2026-03-26
- `Change`: Reflowed the media library controls so the media-type filter buttons render in a single top row above the `Library` search row, and the `Last 12` / `Next 12` buttons sit next to the visible-range label.
- `Type`: UI
- `Why`: Root cause was a `UI layout issue`. The filter buttons and paging controls were split across separate rows, which made the control hierarchy harder to scan and separated the paging actions from the visible-range status they affect.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Media-type filters render in one row above the search row.
  - `Last 12` and `Next 12` render next to `Showing x-y of z`.
- `Rollback Notes`: Revert only if the older split-row control layout is preferred.
- `Design Decision Change`: No design decision change.

## 2026-03-26 (reset media library paging after media-tab attach save)

- `Date`: 2026-03-26
- `Change`: Reset the media library back to the first 12-item page after a successful media-tab attach save, then reload the library with cache bypass.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The media tab already reloaded after the attach wizard completed, but it preserved the current `pageOffset`. Because the library sorts newest-first and only slices the visible page after sorting, uploads made while viewing page 2 or later landed correctly at the top of page 1 while the UI stayed on the old later slice, making the new uploads look missing.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Upload and save from the media tab while viewing page 2 or later returns the library to page 1.
  - The newly uploaded items are visible immediately after save without manually paging back.
- `Rollback Notes`: Revert only if the media tab should intentionally preserve the current later page even when new uploads are inserted at the top of the sorted library.
- `Design Decision Change`: No design decision change.

## 2026-03-26 (prevent ghost media references when person upload fails mid-route)

- `Date`: 2026-03-26
- `Change`: Hardened the person media upload route so it no longer leaves a new attribute pointing at a generated `mfile-...` when media asset/link sync fails after the attribute row is created. The route now cleans up the just-created attribute and any partial links before surfacing the upload failure.
- `Type`: API
- `Why`: Root cause was a `mixed issue`. The route created the person attribute before writing `MediaAssets` and `MediaLinks`, so a mid-route failure could leave a ghost file reference visible in the media library with no asset row, no link row, no thumbnail data, and blank recency. That exact failure happened for `mfile-aeced75a55a6d530` (`test2`), where OCI objects existed but the DB writes did not complete.
- `Files`:
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
- `Data Changes`: Live OCI repair recreated the missing `MediaAssets` and `MediaLinks` rows for `mfile-aeced75a55a6d530` from the existing attribute row and OCI original/thumbnail objects.
- `Verify`:
  - `npm run build` passes.
  - A failed person-media upload no longer leaves a ghost `attribute_detail = mfile-...` reference with no `MediaAssets` row.
  - Repaired file `mfile-aeced75a55a6d530` now has populated asset/link rows, valid thumbnail object key, and ranks first by recency in the `snowestes` linked image set.
- `Rollback Notes`: Revert commit only if you intentionally want failed person-media uploads to leave orphaned attribute references behind.
- `Design Decision Change`: No design decision change.

## 2026-03-25 (harden auth-gated photo preview delivery against stale cache state)

- `Date`: 2026-03-25
- `Change`: Hardened the viewer photo routes and OCI object-key resolver so media previews no longer rely on public cache headers or sticky null object-key cache entries. Auth-gated photo responses now return private non-stored responses, and the resolver no longer caches null object-key lookups after a missing-row state.
- `Type`: API
- `Why`: Root cause was a `code issue`. The thumbnail routes were auth/cookie-gated but still returned `Cache-Control: public, max-age=3600`, which is not safe for protected media delivery and could preserve stale bad preview responses. Separately, the OCI resolver cached null object-key lookups for five minutes, which let repaired media rows stay invisible on a server instance even after the data was fixed. Removing those two sticky-cache behaviors addresses the actual preview-delivery fault path instead of masking it in the UI.
- `Files`:
  - `src/app/t/[tenantKey]/viewer/photo/[fileId]/route.ts`
  - `src/app/viewer/photo/[fileId]/route.ts`
  - `src/lib/google/photo-resolver.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Auth-gated viewer/photo responses no longer advertise `public` caching.
  - Repaired media rows are visible to the OCI resolver on the next request instead of after a five-minute null-cache TTL.
- `Rollback Notes`: Restore cacheable viewer/photo responses and null object-key caching only if you intentionally want auth-dependent photo bytes to be cache-sticky again.
- `Design Decision Change`: No design decision change.

## 2026-03-25 (replace implicit top-10 media library behavior with explicit filters and 12-item paging)

- `Date`: 2026-03-25
- `Change`: Reworked the media library so it no longer behaves like a hidden newest-10 image view. The library now carries explicit media kind in the search/detail payloads, applies user-visible media-type filters, and pages the canonical created-at-ordered result set in `Last 12` / `Next 12` batches.
- `Type`: UI
- `Why`: Root cause was a `code/display issue`. The media screen was mixing API limiting, client-side image-only filtering, and an extra top-10 slice, which made the default view look arbitrary and hid the real ordering model from the user. Making filtering and paging explicit fixes the actual behavior mismatch instead of only changing the number of items returned.
- `Files`:
  - `TODO.md`
  - `src/app/api/t/[tenantKey]/photos/search/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/route.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - The library shows explicit media-type filter buttons instead of silently forcing images-only.
  - The visible media range is paged in `12`-item batches through `Last 12` / `Next 12`.
  - Default ordering continues to follow canonical `createdAt`.
- `Rollback Notes`: Restore the old default-limit/image-only slice only if the library should intentionally return to an implicit newest-images preview instead of an explicit filtered catalog.
- `Design Decision Change`: No design decision change.

## 2026-03-25 (consolidate design docs and canonicalize media asset fields)

- `Date`: 2026-03-25
- `Change`: Consolidated the repo onto `designchoices.md` as the single canonical design document, updated the schema/docs contract to make `MediaAssets` the canonical home for media-level fields, and cut the active media runtime over to canonical `MediaAssets` fields (`media_kind`, `label`, `description`, `photo_date`, immutable `created_at`) instead of treating link rows and metadata JSON as canonical asset state.
- `Type`: Schema
- `Why`: Root cause was a `mixed design/code issue`. The repo was maintaining two design-document entry points and the media model had canonical photo-level fields split across `MediaAssets`, `MediaLinks`, and `media_metadata`, which caused drift in implementation rules, inconsistent edit behavior, and ordering based on link timestamps instead of stable asset timestamps.
- `Files`:
  - `AGENTS.md`
  - `TODO.md`
  - `designchoices.md`
  - `docs/design-decisions.md`
  - `docs/data-schema.md`
  - `oci-schema.sql`
  - `src/lib/oci/tables.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/link/route.ts`
  - `src/lib/attributes/person-media.ts`
  - `src/lib/google/photo-resolver.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: Active runtime now writes canonical media-level values to `MediaAssets` and stops writing new runtime payloads into `MediaAssets.media_metadata`. Existing rows still rely on temporary fallback reads until a separate backfill normalizes older asset rows.
- `Verify`:
  - `npm run build` passes when run from the canonical Windows repo path (`C:\Users\steph\the-eternal-family-link`).
  - Upload/link/edit flows write canonical media fields to `MediaAssets`.
  - Media detail reads prefer `MediaAssets.label`, `MediaAssets.description`, `MediaAssets.photo_date`, and `MediaAssets.created_at`.
  - Active media resolution no longer branches on `storage_provider`.
- `Rollback Notes`: Revert the `MediaAssets` canonical-field writes, doc consolidation, and asset-first read paths together if the app must temporarily return to link-level canonical media fields and metadata-driven fallback behavior.
- `Design Decision Change`: Yes. `designchoices.md` is now the canonical design document, and the canonical media asset model is now explicitly `MediaAssets`-first.

## 2026-03-25 (limit default media library display to newest 10 images)

- `Date`: 2026-03-25
- `Change`: Changed the default media-library view to show only the most recent 10 image items, sorted newest-first by `createdAt`, while leaving explicit search behavior broad.
- `Type`: UI
- `Why`: Root cause was a `code/performance issue`. The media library was loading up to 100 items by default and ordering them by name, which increased thumbnail pressure on the preview path and did not match the need to focus the screen on the newest image items first.
- `Files`:
  - `src/app/api/t/[tenantKey]/photos/search/route.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Opening the media library with no search term shows at most 10 image items.
  - Those default items are ordered newest-first by stored `createdAt`.
  - Entering a search term still returns the broader matching media set.
- `Rollback Notes`: Restore the old default limit and name-based ordering if the library should again load a larger default catalog.
- `Design Decision Change`: No design decision change.

## 2026-03-25 (remove image-delivery metadata fallback)

- `Date`: 2026-03-25
- `Change`: Removed `media_metadata` dependency from the active image-delivery path so preview URLs always request the preview variant directly and the server-side OCI image resolver now uses normalized `MediaAssets` object-key columns only.
- `Type`: API
- `Why`: Root cause was a `code issue`. The viewer/photo path was still parsing legacy `media_metadata` JSON to recover `originalObjectKey` and `thumbnailObjectKey`, and the preview URL helper also consulted metadata before requesting `?variant=preview`. That contradicted the normalized-media design and kept thumbnail/image delivery dependent on a JSON fallback that should no longer be part of the active path.
- `Files`:
  - `src/lib/google/photo-path.ts`
  - `src/lib/google/photo-resolver.ts`
  - `src/lib/oci/tables.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Preview image URLs always target the preview variant without parsing `media_metadata`.
  - OCI-backed image delivery resolves object keys from normalized `MediaAssets.original_object_key` and `MediaAssets.thumbnail_object_key` only.
- `Rollback Notes`: Restore legacy metadata fallback in the resolver and preview helper if older rows without normalized object keys must be supported again.
- `Design Decision Change`: No design decision change.

## 2026-03-24 (reset media modal to stored-detail and stored-snapshot mode)

- `Date`: 2026-03-24
- `Change`: Removed active intelligence behavior from the media modal so the modal now shows stored media detail, linked entities, and stored analysis/process snapshots only.
- `Type`: UI
- `Why`: Root cause was a `code/design issue`. The media modal had become an unstable catch-all workflow that mixed ordinary media-detail editing with slow and unreliable live intelligence, EXIF loading, processing-status recompute, and face-association actions. Disabling those modal-triggered paths reduces coupling and restores the modal to a predictable stored-data view while the intelligence workflow is redesigned.
- `Files`:
  - `TODO.md`
  - `docs/design-decisions.md`
  - `designchoices.md`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Opening the media modal no longer auto-runs intelligence.
  - The modal header no longer exposes `Generate Suggestions`.
  - The `Analysis` tab shows stored snapshots/status only, and the modal no longer exposes processing-status refresh, EXIF load, title/description/date apply, or face-association actions.
- `Rollback Notes`: Re-enable modal intelligence actions only after a narrower redesigned intelligence workflow is documented and implemented.
- `Design Decision Change`: Yes. The media modal is now explicitly a stored-detail and stored-snapshot surface only until intelligence is redesigned.

## 2026-03-24 (add intelligence metadata overflow diagnostics)

- `Date`: 2026-03-24
- `Change`: Added targeted overflow diagnostics around the two `/intelligence` media-metadata writes so failing requests log the exact attempted payload length and top-level key sizes.
- `Type`: API
- `Why`: Root cause was still unresolved for `Steve's Mission to Guatemala` after the earlier metadata compaction changes. Oracle only reported that `MEDIA_ASSETS.MEDIA_METADATA` exceeded `4000`, which was not enough to identify whether the overflow happened on the first or second write or which top-level key was responsible. Logging the exact write step and per-key sizes is the minimal way to turn the next failure into a decisive root-cause record.
- `Files`:
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - A failing `/api/t/[tenantKey]/photos/[fileId]/intelligence` request now logs `step=initial` or `step=response`, plus total metadata length and per-key lengths for the attempted payload.
- `Rollback Notes`: Remove the temporary `console.error` payload summaries from the intelligence route once the remaining overflow cause is identified and fixed.
- `Design Decision Change`: No design decision change.

## 2026-03-24 (stop persisting photo intelligence debug payload)

- `Date`: 2026-03-24
- `Change`: Stopped persisting `photoIntelligenceDebug` inside `media_metadata` while keeping the full live debug object in the `/intelligence` response.
- `Type`: API
- `Why`: Root cause was a `code issue`. After normalizing asset technical fields out of JSON, some files still overflowed `MEDIA_ASSETS.MEDIA_METADATA` because the successful intelligence path was persisting `photoIntelligenceDebug`, especially the large raw Vision payload, inside the metadata blob. That pushed known files like `Steve's Mission to Guatemala` just over Oracle's `VARCHAR2(4000)` limit even though the Vision call itself succeeded. Removing persisted debug entirely addresses the confirmed remaining overflow while keeping current-run diagnostics available in the immediate route response.
- `Files`:
  - `src/lib/media/photo-intelligence.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - `POST /api/t/[tenantKey]/photos/[fileId]/intelligence` succeeds for previously failing files that were only overflowing on persisted debug size.
  - The live route response still includes the full debug object for immediate troubleshooting, but reopened media reads no longer depend on storing any photo-intelligence debug payload in `media_metadata`.
- `Rollback Notes`: Revert the persisted-debug removal only if debug storage is moved to a more appropriate log table or `media_metadata` is widened beyond the current `VARCHAR2(4000)` constraint.
- `Design Decision Change`: No design decision change.

## 2026-03-24 (normalize asset technical media fields out of JSON)

- `Date`: 2026-03-24
- `Change`: Normalized asset-level storage and duplicate-support fields onto `MediaAssets`, stopped copying asset metadata into `MediaLinks`, and compacted newly written `media_metadata` so the media routes no longer rely on a large catch-all JSON blob for object keys, source pointers, checksum, dimensions, or duration.
- `Type`: Schema | API | Data
- `Why`: Root cause was a `mixed issue`. Critical asset fields were buried in `media_metadata` and mirrored into `MediaLinks`, which made reads depend on JSON parsing, allowed partial link/upsert paths to overwrite asset state incorrectly, and pushed `/intelligence` metadata writes over the `VARCHAR2(4000)` Oracle limit. Moving the approved fields to normalized `MediaAssets` columns and keeping asset JSON lean addresses the actual storage-model problem instead of only enlarging the column.
- `Files`:
  - `AGENTS.md`
  - `TODO.md`
  - `oci-schema.sql`
  - `docs/design-decisions.md`
  - `designchoices.md`
  - `docs/data-schema.md`
  - `src/lib/media/upload.ts`
  - `src/lib/media/upload.test.ts`
  - `src/lib/oci/tables.ts`
  - `src/lib/attributes/person-media.ts`
  - `src/lib/google/photo-resolver.ts`
  - `src/lib/google/photo-path.ts`
  - `src/lib/media/processing-status.ts`
  - `src/lib/media/processing-status.server.ts`
  - `src/lib/media/photo-intelligence.ts`
  - `src/lib/media/attach-orchestrator.ts`
  - `src/components/media/MediaAttachWizard.tsx`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/link/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/route.ts`
  - `src/app/api/t/[tenantKey]/photos/search/route.ts`
- `Data Changes`: `MediaAssets` now has normalized columns for `source_provider`, `source_file_id`, `original_object_key`, `thumbnail_object_key`, `checksum_sha256`, `media_width`, `media_height`, and `media_duration_sec`. New writes stop persisting those fields into `media_metadata`, and `MediaLinks.media_metadata` is no longer used as a copy of asset technical metadata.
- `Verify`:
  - `npm run build` passes.
  - New uploads persist the approved technical fields directly on `MediaAssets`.
  - Resolver, face-recognition source-byte reads, and duplicate checks use normalized asset columns first, with JSON fallback only for legacy rows.
  - The previously failing `/intelligence` metadata writes for known files now fit within the existing `VARCHAR2(4000)` `media_metadata` limit.
- `Rollback Notes`: Revert the `MediaAssets` column additions and the lean-metadata/write-path changes together; do not restore link-level metadata mirroring without also accepting the prior JSON duplication and overflow risk.
- `Design Decision Change`: Updated `docs/design-decisions.md` / `designchoices.md` to record that asset technical metadata belongs on normalized `MediaAssets` columns, not in duplicated link JSON.

## 2026-03-23 (replace Vision analyzeImage wrapper with direct signed REST transport)

- `Date`: 2026-03-23
- `Change`: Replaced the runtime OCI Vision `analyzeImage` wrapper calls with direct signed REST requests that keep the existing SDK auth/signing/http transport but parse the Vision response and HTTP error payloads inside the app.
- `Type`: API | Infra
- `Why`: Root cause was a `code issue`. The same image and request shape succeeded through a direct signed OCI Vision REST call and failed only through `AIServiceVisionClient.analyzeImage(...)`, which made valid images fail unpredictably and obscured the real HTTP status/body when Vision returned a non-OK response. Moving only the `analyzeImage` transport to a direct signed request removes the unreliable generated wrapper while preserving the existing request shapes, image-preparation logic, and app-level Vision output contract.
- `Files`:
  - `TODO.md`
  - `docs/design-decisions.md`
  - `designchoices.md`
  - `src/lib/oci/vision.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - A known failing image like `Steve's Mission to Guatemala` now uses the same direct signed Vision transport that already returned `200 OK` in the diagnostic test.
  - A known working image like `Brent Headshot - Working` still returns normal labels/objects/faces through the app path.
  - Future non-OK Vision responses surface explicit `status`, `serviceCode`, raw body, and `opc-request-id` instead of only a wrapper-level formatter failure.
- `Rollback Notes`: Revert the direct transport helper and restore `AIServiceVisionClient.analyzeImage(...)` only if Oracle fixes the generated wrapper behavior and you want to return to the higher-level SDK method.
- `Design Decision Change`: Updated `docs/design-decisions.md` / `designchoices.md` to record the runtime Vision transport choice.

## 2026-03-24 (fix Oracle media metadata update type mismatch)

- `Date`: 2026-03-24
- `Change`: Fixed the shared media-metadata update helper so routes that only need to write `mediaMetadata` no longer bind null EXIF numeric values into the Oracle `media_assets` update statement.
- `Type`: API
- `Why`: Root cause was a `code issue`. `POST /photos/[fileId]/intelligence` and `POST /photos/[fileId]/processing-status` were both failing with `ORA-00932` because [tables.ts](C:/Users/steph/the-eternal-family-link/src/lib/oci/tables.ts) always sent `COALESCE(:exifOrientation, exif_orientation)` style expressions, even when callers did not provide EXIF values. Oracle treated the null bind for `exif_orientation` as a character expression, which is incompatible with the `NUMBER` column type. The helper now builds the asset update dynamically and only includes EXIF columns when the caller actually provided values.
- `Files`:
  - `src/lib/oci/tables.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - `POST /api/t/[tenantKey]/photos/[fileId]/processing-status` no longer returns `500` with `ORA-00932`.
  - `POST /api/t/[tenantKey]/photos/[fileId]/intelligence` can persist refreshed `photoIntelligence` / `photoIntelligenceDebug` metadata again.
- `Rollback Notes`: Revert the dynamic `media_assets` update clause construction and restore the old `COALESCE` update only if you also change the bind typing approach for nullable numeric EXIF columns.
- `Design Decision Change`: No design decision change.

## 2026-03-23 (make media analysis status and EXIF loading on-demand)

- `Date`: 2026-03-23
- `Change`: Stopped the media-detail route from auto-computing processing status on open, added explicit `Load/Refresh Processing Status` and `Load EXIF` actions in the media modal `Analysis` tab, and expanded the status tiles to show upload/thumbnail filenames while keeping face vector and face identity behavior unchanged.
- `Type`: UI | API
- `Why`: Root cause was a `code issue`. Opening a media item was still triggering processing-status work on the detail read path, so the modal paid for extra queries even when the user did not need that status immediately, and the UI could fall back to `Processing status will appear after the media details finish loading.` Older files that never collected EXIF at upload also had no recovery path. Moving status generation and EXIF extraction behind explicit actions removes unnecessary read-time work and gives legacy files a manual EXIF backfill path.
- `Files`:
  - `TODO.md`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/processing-status/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/exif/route.ts`
  - `src/components/MediaLibraryClient.tsx`
  - `src/lib/media/processing-status.server.ts`
  - `src/lib/media/processing-status.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/faces/[faceId]/associate/route.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Opening a media item no longer needs to auto-compute processing status just to render the Analysis tab.
  - `Load Processing Status` / `Refresh Processing Status` writes a cached status snapshot back into media metadata.
  - `Load EXIF` is available only when EXIF has not been collected for an image and persists EXIF plus refreshed status on demand.
  - The `Upload` and `Thumbnail` tiles show filenames, and the `Face Coordinates` tile continues to show the detected-face count.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Updated `designchoices.md` with a new person-modal media scope decision (cross-accessible-family aggregation).
## 2026-03-25 (fix media recency to use database add time)

- `Change`: Corrected media upload recency so `MediaAssets.created_at` now represents the immutable database add/upload timestamp instead of the browser file's old `lastModified` value, while `photo_date` remains the media-date field.
- `Type`: Media Ordering, Data Semantics, OCI Data Repair
- `Why`: Root cause was the upload write path seeding `created_at` from `fileCreatedAt`, which caused newly uploaded older photos to sort behind much newer uploads even though the library was already ordering by `created_at`.
- `Files`:
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `designchoices.md`
  - `docs/data-schema.md`
  - `TODO.md`
- `Data Changes`: Live OCI backfill updated `MediaAssets.created_at` for 26 assets using authoritative upload timestamps from `AuditLog` where `AuditLog.entity_id = MediaAssets.file_id`.
- `Verify`:
  - `npm run build` passes.
  - New upload `mfile-67ee722e3211e846` now has `created_at = 2026-03-23T19:48:54.947Z` and remains normalized with OCI object keys populated.
  - Post-backfill verification showed `0` remaining mismatches between audit-backed upload timestamps and `MediaAssets.created_at`.
  - In the linked `snowestes` image set, `mfile-67ee722e3211e846` now ranks `1` by recency.
- `Rollback Notes`: Revert commit and restore the previous `created_at` semantics only if you intentionally want file-age ordering back.
- `Design Decision Change`: Yes. `MediaAssets.created_at` is now explicitly defined as the immutable database add/upload timestamp, with `photo_date` and EXIF remaining separate media-date fields.

## 2026-03-23 (move EXIF collection to upload and add media processing status tab)

- `Date`: 2026-03-23
- `Change`: Moved EXIF collection onto the image upload paths, stopped the photo-intelligence route from reparsing EXIF, and added a dedicated `Analysis` tab in the media modal that shows persisted processing status for upload, EXIF, thumbnail generation, stored face coordinates, stored face vectors, and confirmed face identities.
- `Type`: UI | API
- `Why`: Root cause was a `mixed issue`. EXIF extraction was coupled to the `Generate Suggestions` route even though EXIF is file-level metadata that should be collected once when image bytes are first written. The media modal also had no single durable processing-status view, so users could not tell whether a photo had only uploaded, already had EXIF, had a thumbnail, had stored face regions, had any stored vectors, or had confirmed identities. Moving EXIF to upload fixes the file-metadata ownership boundary, and the new processing-status contract reads from persisted media, EXIF, face-instance, profile, and match records instead of transient UI state.
- `Files`:
  - `TODO.md`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/faces/[faceId]/associate/route.ts`
  - `src/components/MediaLibraryClient.tsx`
  - `src/lib/attributes/person-media.ts`
  - `src/lib/media/exif.ts`
  - `src/lib/media/face-recognition.ts`
  - `src/lib/media/processing-status.server.ts`
  - `src/lib/media/processing-status.ts`
  - `src/lib/oci/tables.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - New image uploads persist EXIF fields during upload without waiting for `Generate Suggestions`.
  - Opening a media item now exposes an `Analysis` tab with step-state cards for upload, EXIF, thumbnail, face coordinates, face vectors, and confirmed identities.
  - `Generate Suggestions` reuses only persisted EXIF values and no longer reparses EXIF from source bytes.
- `Rollback Notes`: Re-enable the intelligence-route EXIF fallback if legacy pre-change images need EXIF backfilled without being re-uploaded, and remove the processing-status tab if you decide not to expose the pipeline state in the media modal.
- `Design Decision Change`: No design decision change.

## 2026-03-23 (add direct OCI Vision REST diagnostic script)

- `Date`: 2026-03-23
- `Change`: Added a standalone signed OCI Vision diagnostic script and package command that bypass the Oracle SDK error formatter and print the raw HTTP status, response body, and `opc-request-id` for local test images.
- `Type`: API | Infra
- `Why`: Root cause was a `code issue` in the OCI Vision diagnostics path. Failing Vision requests were still being masked by the Oracle TypeScript SDK before the app could inspect a readable status code, service code, request ID, or raw response body. That left repeated runtime experiments partly guess-driven. A direct signed REST test gives the exact OCI rejection for the same image and request shape without depending on the broken SDK formatter.
- `Files`:
  - `TODO.md`
  - `package.json`
  - `scripts/oci-vision-direct-test.cjs`
- `Data Changes`: None.
- `Verify`:
  - `node scripts/oci-vision-direct-test.cjs --help` prints usage.
  - `npm run build` passes.
  - `npm run vision:direct:test -- --image <path> --feature mixed|detect|embed` prints the raw HTTP status, `opc-request-id`, and response body from OCI Vision.
- `Rollback Notes`: Revert the script and package command if you decide to keep all OCI Vision diagnostics inside the application runtime only.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (preserve raw OCI Vision error bodies when SDK formatting fails)

- `Date`: 2026-03-22
- `Change`: Patched the OCI helper error formatter at runtime so Vision failures now preserve raw OCI response bodies, service codes, status codes, and request IDs even when the Oracle TypeScript SDK crashes while constructing `OciError`.
- `Type`: API
- `Why`: Root cause was a `code issue` in the Oracle TypeScript SDK integration path. OCI Vision was returning an actual service error, but `oci-common` attempted to call `serviceCode.toLowerCase()` while formatting the error and masked the real rejection with an internal SDK crash. That left photo-intelligence debugging stuck on a generic `toLowerCase` message and forced repeated hypothesis-driven request-shape changes without the real OCI response body.
- `Files`:
  - `TODO.md`
  - `src/lib/oci/vision.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - A failing Vision request now reports the raw OCI error body/service code/request ID in Vision Debug instead of only the SDK formatter crash.
  - Existing successful Vision calls still use the normal SDK response path.
- `Rollback Notes`: Revert the runtime OCI helper patch if the upstream SDK is upgraded to a version that no longer masks Vision service errors, or if you decide to replace the SDK call path entirely.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (restore stable OCI analyze request for suggestion-time face detection)

- `Date`: 2026-03-22
- `Change`: Restored `Generate Suggestions` to the last known-good OCI analyze request (`IMAGE_CLASSIFICATION` + `OBJECT_DETECTION` + `FACE_DETECTION`) for suggestion-time face detection, while keeping cropped-face embedding for manual association/headshot profile seeding and fixing persisted timing/debug fields so reopened media no longer show zeroed route timings.
- `Type`: API | UI
- `Why`: Root cause was a `mixed issue`. Production debug proved the detect-first experiment build was live (`embeddingAttempted=false`), but `FACE_DETECTION` by itself was still failing on some images before the Oracle TypeScript SDK could surface a readable OCI error. The older mixed analyze request was the last confirmed working Vision shape for those same photos. Separately, the route was building `photoIntelligenceDebug` into media metadata before `metadataUpdateMs` and `routeTotalMs` were populated, so reopened media could show stale zero timing values even after a real run completed.
- `Files`:
  - `TODO.md`
  - `src/lib/oci/vision.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - `Generate Suggestions` on the previously failing image no longer fails on the standalone `FACE_DETECTION` request shape.
  - Manual `Associate Face` still uses cropped-face embedding rather than whole-image embedding.
  - Reopening the same media item shows non-zero persisted timing fields for `metadataUpdateMs` and `routeTotalMs`.
- `Rollback Notes`: Revert this entry if you want to resume experimenting with standalone `FACE_DETECTION`; keep the cropped-face embedding path unless you are also intentionally reverting the manual-association/headshot-profile improvements.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (detect-first face recognition and crop-time embedding)

- `Date`: 2026-03-22
- `Change`: Replaced whole-image OCI `FACE_EMBEDDING` requests on `Generate Suggestions` with `FACE_DETECTION` only, then moved face-vector generation to cropped-face embedding during manual face association and canonical headshot profile seeding.
- `Type`: API | UI
- `Why`: Root cause was a `mixed issue`. Production debug showed source-byte load and EXIF were fast, but whole-image `FACE_EMBEDDING` requests were failing before the Oracle TypeScript SDK could surface a readable OCI error. That left `Generate Suggestions` unable to persist detected faces on some photos even though the app only needed face boxes at that stage. Detecting faces first and embedding only the selected face crop removes the unstable whole-image embedding path from the suggestion flow while still letting confirmed associations store vectors against `person_id`.
- `Files`:
  - `TODO.md`
  - `src/lib/oci/vision.ts`
  - `src/lib/media/face-recognition.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/faces/[faceId]/associate/route.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - `Generate Suggestions` on previously failing photos now completes with detected face boxes and without the whole-image `FACE_EMBEDDING` crash.
  - `Associate Face` still stores a reviewed embedding on the selected `person_id` by embedding the cropped face region from the source image.
  - Vision debug still shows timing fields for source load, EXIF, Vision request, face persistence, metadata update, and total route time.
- `Rollback Notes`: Revert this entry's code changes together if you want to restore the whole-image embedding experiment and stop generating vectors from cropped face association/headshot flows.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (single-call OCI face recognition experiment + latency debug)

- `Date`: 2026-03-22
- `Change`: Switched the photo-intelligence recognition path to a single OCI `FACE_EMBEDDING` request, removed the generic OCI label/object analysis pass from that route, and added step-level latency metrics to the persisted Vision debug payload.
- `Type`: API | UI
- `Why`: Root cause was a `code issue`. The recognition flow was paying for two sequential OCI Vision requests on every face-analysis photo: a first generic label/object/face-detection call and then a second `FACE_EMBEDDING` call before any face suggestions could be produced. OCI's generic labels were low-value for the current recognition goal, and the route had no timing breakdown to show whether source loading, image preparation, Vision, or persistence was the bottleneck on slow photos.
- `Files`:
  - `TODO.md`
  - `src/lib/oci/vision.ts`
  - `src/lib/media/photo-intelligence.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - `Vision Debug` now shows `sourceLoadMs`, `visionPrepareMs`, `visionRequestMs`, `visionTotalMs`, `facePersistMs`, `metadataUpdateMs`, and `routeTotalMs`.
  - Photos with detected faces can still produce face suggestions from a single `FACE_EMBEDDING` OCI call.
  - Generic OCI label/object text no longer appears unless another captioning path supplies it.
- `Rollback Notes`: Revert the single-call embedding experiment and latency debug additions together if the app needs the prior OCI label/object analysis path restored.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (use shared photo resolver for intelligence source bytes)

- `Date`: 2026-03-22
- `Change`: Switched the photo-intelligence route from OCI-object-only byte loading to the shared photo resolver so it now uses the same OCI-first with Drive-fallback source path as the photo viewer.
- `Type`: API
- `Why`: Root cause was a `code issue`. Some legacy images still lack `objectStorage.originalObjectKey` in `media_metadata`, but the rest of the app can display them because normal photo reads already use `resolvePhotoContentAcrossFamilies()` with Drive fallback. The intelligence route bypassed that shared resolver and tried OCI object bytes only, so Vision never got image bytes for those legacy photos. That left `attempted=false` with `Missing originalObjectKey in media metadata`, which also prevented detected faces and the manual association selector from appearing.
- `Files`:
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Running `Generate Suggestions` on a legacy image without `originalObjectKey` now attempts Vision instead of stopping at the missing-object-key debug message.
  - The same images continue to work for already-migrated OCI-backed rows.
- `Rollback Notes`: Revert the resolver switch in the intelligence route if you intentionally want photo intelligence limited to OCI-migrated media only.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (remove redundant photo-detail reload after intelligence and face association)

- `Date`: 2026-03-22
- `Change`: Reused updated `mediaMetadata` returned by the `Generate Suggestions` and manual face-association POST routes so the media modal no longer waits on a second full photo-detail reload before clearing the busy state.
- `Type`: UI | API
- `Why`: Root cause was a `code issue`. Both `runPhotoIntelligence()` and `associateFaceToPerson()` already waited on an expensive POST that performed Vision analysis or face-profile writes and then persisted updated media metadata. After that POST completed, the client still made a second `loadSelectedPhotoDetail()` request and kept the modal in its loading state until that extra fetch returned. That redundant round-trip made successful operations feel hung or disproportionately slow, especially on larger images and manual face association.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/faces/[faceId]/associate/route.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - After `Generate Suggestions` finishes, the modal exits `Generating suggestions for this photo...` without waiting on a second detail fetch.
  - After `Associate Face` finishes, the face confirmation appears promptly without a full media-detail refresh.
- `Rollback Notes`: Revert the route response `mediaMetadata` additions and the client-side metadata-apply path together so the modal does not expect inline metadata snapshots from POST responses.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (media photo-intelligence first-run AI card)

- `Date`: 2026-03-22
- `Change`: Kept the photo-intelligence panel visible for eligible images even before the first suggestion exists, added explicit loading/empty states for first-run photos, and prevented duplicate auto-start requests for the same open photo.
- `Type`: UI
- `Why`: Root cause was a `code issue`. In `MediaLibraryClient`, the modal auto-started photo intelligence for eligible images with no saved suggestion, but the AI card only rendered when `selectedPhotoIntelligenceSuggestion` already existed. That hid the entire AI section while the request was running, making the `Generate Suggestions` button look stuck on `Generating...`. The same modal could also issue redundant auto-start calls as detail state refreshed because there was no in-flight guard for the current file.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Opening an eligible photo with no prior AI metadata still shows the `Photo Suggestions` card immediately.
  - While the first request is running, the card shows `Generating suggestions for this photo...` instead of appearing absent.
  - Reopening the same photo does not trigger overlapping auto-start intelligence calls for the same file.
- `Rollback Notes`: Revert the `MediaLibraryClient` photo-intelligence in-flight guard and AI card conditional together so the request flow and modal states stay aligned.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (normalize Vision image formats before OCI analysis)

- `Date`: 2026-03-22
- `Change`: Normalized unsupported image formats to JPEG before OCI Vision analysis and expanded the opaque SDK crash message to include original/prepared image format details when Oracle still rejects the request.
- `Type`: API
- `Why`: Root cause was a `code issue`. The app accepts any `image/*` upload, but OCI Vision pretrained image analysis supports only JPG/PNG inputs. The existing prep path only re-encoded images when they exceeded the inline byte target, so smaller HEIC/WebP-style images could still be sent raw to OCI Vision. When Oracle rejected those inputs, the TypeScript SDK’s error builder crashed on `serviceCode.toLowerCase()`, masking the real rejection as `b.toLowerCase is not a function`.
- `Files`:
  - `src/lib/oci/vision.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Running `Generate Suggestions` on a previously failing non-JPG/PNG image no longer returns the opaque `b.toLowerCase is not a function` error.
  - OCI Vision requests continue to work for previously successful JPG/PNG photos.
- `Rollback Notes`: Revert the Vision image preparation normalization and the related error-context expansion together so format handling and diagnostics stay aligned.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (remove synchronous face-profile bootstrap from Generate Suggestions)

- `Date`: 2026-03-22
- `Change`: Stopped the interactive `Generate Suggestions` request from bootstrapping missing person face profiles inline and skipped candidate-profile loading entirely when the current photo has no matchable face embeddings.
- `Type`: API
- `Why`: Root cause was a `code issue`. The photo-intelligence route called `buildAndPersistFaceSuggestions()` synchronously inside the button request, and that helper could read missing primary headshots and make extra Vision calls for up to 12 people before returning. It did that even when the current photo had no matchable face embeddings, which could leave the modal sitting on `Generating suggestions for this photo...` for an excessive time. The upload flow already seeds primary headshot face profiles asynchronously, so doing the same bootstrap inline on the interactive route was redundant and unbounded.
- `Files`:
  - `src/lib/media/face-recognition.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - `Generate Suggestions` returns promptly on photos that previously sat on the loading state for an excessive time.
  - Photos with existing person face profiles still return candidate matches normally.
- `Rollback Notes`: Revert the interactive face-suggestion candidate loading change together so the request path does not resume synchronous profile bootstrap unexpectedly.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (cap optional OpenAI photo-caption refinement time)

- `Date`: 2026-03-22
- `Change`: Added a hard timeout to the optional OpenAI photo-caption refinement step so slow upstream caption calls cannot block saving the deterministic OCI Vision suggestion.
- `Type`: API
- `Why`: Root cause was a `code issue`. After Vision succeeded, the photo-intelligence route still called `refinePhotoCaptionWithOpenAi()` before persisting metadata. That refinement used the OpenAI SDK default timeout of 10 minutes, so a slow or stalled upstream caption request could leave the UI on `Generating suggestions for this photo...` for minutes and then fail before saving any suggestion, especially on family-group-only photos where no face-matching work remained.
- `Files`:
  - `src/lib/ai/photo-caption.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Family-group-only photos no longer sit in `Generating suggestions for this photo...` for minutes because of the optional caption-refinement step.
  - If OpenAI is slow, the route still saves the deterministic Vision-based suggestion instead of returning with no AI suggestion.
- `Rollback Notes`: Revert the photo-caption request timeout if you intentionally want long-running caption refinement to block the full intelligence response again.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (manual face-to-person association MVP)

- `Date`: 2026-03-22
- `Change`: Added a manual reviewed face-association flow in the media modal: detected faces now show a cropped face preview plus explicit person selection, and the app can confirm one `face_id` to one `person_id` without relying on automatic recommendations.
- `Type`: UI | API
- `Why`: Root cause was a `product/design gap`. The app could detect faces and persist face embeddings, but it did not yet provide a reviewed manual path for saying “this exact face crop belongs to this person” and then using that confirmed embedding to build the person’s face profile. That manual-first training path is the safest way to bootstrap trustworthy person face profiles before broader automatic match loops.
- `Files`:
  - `TODO.md`
  - `docs/design-decisions.md`
  - `designchoices.md`
  - `src/lib/oci/tables.ts`
  - `src/lib/media/face-recognition.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/faces/[faceId]/associate/route.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - In the media modal, each detected face shows a face crop preview derived from the stored bounding box.
  - Selecting a person and clicking `Associate Face` creates a reviewed face association for that `face_id`.
  - The associated face embedding is stored onto that person’s canonical `person_face_profiles` row, and the modal refresh shows the confirmed match.
- `Rollback Notes`: Revert the manual face-association API, UI controls, and reviewed face-match/profile update helpers together so the product does not expose a partial manual-review flow.
- `Design Decision Change`: Updated `docs/design-decisions.md` and `designchoices.md` to record manual reviewed face-to-person association as the primary training workflow for person face profiles.

## 2026-03-22 (person-global primary photo model + person attach name fix)

- `Date`: 2026-03-22
- `Change`: Normalized person primary-photo behavior around `People.photo_file_id` as the only canonical headshot field, stopped persisting authoritative person-primary state on media links, aligned person/photo read paths and integrity expectations to that model, and fixed the person media-attach wizard so the current person shows by display name instead of raw `personId`.
- `Type`: UI | API | Schema
- `Why`: Root cause was a `mixed issue`. The app stored tenant-scoped person-photo primary flags on `MediaLinks.is_primary` while also storing a global `People.photo_file_id`. That split allowed duplicate primaries and stale avatar rows, and it made shared people inconsistent across family groups. Separately, the person media-attach wizard preselected the current person by ID but excluded that person from its `peopleOptions`, so the wizard could only render the raw `personId`.
- `Files`:
  - `TODO.md`
  - `src/lib/person/display-name.ts`
  - `src/lib/attributes/store.ts`
  - `src/lib/attributes/person-media.ts`
  - `src/lib/attributes/media-response.ts`
  - `src/app/api/t/[tenantKey]/attributes/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/[attributeId]/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/[photoId]/route.ts`
  - `src/app/api/t/[tenantKey]/photos/search/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
  - `src/components/PersonEditModal.tsx`
  - `docs/design-decisions.md`
  - `designchoices.md`
  - `docs/data-schema.md`
- `Data Changes`: Applied live OCI remediation to normalize existing person-primary data: updated `People.photo_file_id` for Brent Estes (`1QrWBGGbSW1reWyNhWjvI4uGc8bQuzpLK` -> `17YoxRiKr_EKi2d-fop-aQO9O4Xkl95ns`) and Eliza Estes (blank -> `1f2qhnRu5F_Blq-sysKPnlfKZzqmsLnKj`), converted 29 legacy person `usage_type='profile'` links to normalized `usage_type='photo'` links, and cleared 11 stale person-link `is_primary` flags.
- `Verify`:
  - `npm run build` passes.
  - In person photo edit flows, exactly one linked photo renders as `Primary`, and that state follows `People.photo_file_id`.
  - Uploading/attaching a new photo to a person shows the person's display name in the attach flow instead of the raw `personId`.
  - Integrity audit no longer expects person headshot links to use `usage_type=profile`.
- `Rollback Notes`: Revert the canonical person-photo selection helpers, person media-link write/read changes, wizard people-option fix, and the matching design/schema docs together so runtime behavior and docs stay aligned.
- `Design Decision Change`: Updated `docs/design-decisions.md` and `designchoices.md` to make person primary photos globally person-scoped via `People.photo_file_id`.

## 2026-03-22 (global face-recognition identity model)

- `Date`: 2026-03-22
- `Change`: Switched the persisted face-recognition model from family-scoped duplication to one global person/file identity model. New face-profile rows and analyzed face/match rows now write to a global sentinel scope, face/profile IDs no longer include family-group scope, and read paths prefer canonical global rows while still tolerating older legacy family-scoped rows during transition.
- `Type`: API | Schema
- `Why`: Root cause was a `design/code issue`. The first face-suggestion MVP stored `person_face_profiles`, `face_instances`, and `face_matches` by `family_group_key`, which duplicated the same person identity across families and conflicted with the intended product rule that the person is the same person everywhere. That also risked stale split-brain face state similar to the earlier person-primary-photo issue.
- `Files`:
  - `TODO.md`
  - `src/lib/oci/tables.ts`
  - `src/lib/media/face-recognition.ts`
  - `docs/design-decisions.md`
  - `designchoices.md`
  - `docs/data-schema.md`
- `Data Changes`: No separate data-repair script in this change. New runtime writes store canonical face/profile rows with `family_group_key="__global__"`, replace face analysis globally by `file_id`, and remove legacy per-person face-profile rows when a person profile is refreshed. Read paths prefer those new global rows over any older family-scoped rows.
- `Verify`:
  - `npm run build` passes.
  - Re-running photo intelligence for the same shared file from different family contexts reuses one canonical face-analysis set instead of creating duplicate family-scoped face rows.
  - Refreshing a person headshot seeds or updates one canonical face profile for that `person_id`.
  - Candidate suggestions remain limited to accessible people in the active family context even though profile storage is global.
- `Rollback Notes`: Revert the face-table read/write changes, face-id/profile-id generation changes, and the matching design/schema docs together so runtime behavior and documented storage scope stay aligned.
- `Design Decision Change`: Updated `docs/design-decisions.md` and `designchoices.md` to make face-recognition identity global by `person_id` and `file_id`.

## 2026-03-22 (persisted MediaAssets EXIF fields + skip repeat EXIF parsing)

- `Date`: 2026-03-22
- `Change`: Added normalized EXIF columns to `MediaAssets`, taught the OCI access layer to read/write those fields, and updated the photo-intelligence route to reuse stored EXIF when `exif_extracted_at` is already populated instead of reparsing EXIF on each forced suggestion run.
- `Type`: API | Schema
- `Why`: Root cause was a `schema/code issue`. EXIF extraction only existed as a transient step inside the intelligence route, so every forced `Generate Suggestions` run had to parse EXIF again from image bytes, and the runtime had no durable marker distinguishing `not attempted yet` from `attempted, but no EXIF found`.
- `Files`:
  - `TODO.md`
  - `src/lib/oci/tables.ts`
  - `src/lib/media/exif.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `docs/design-decisions.md`
  - `designchoices.md`
  - `docs/data-schema.md`
- `Data Changes`: `MediaAssets` compatibility now adds `exif_extracted_at`, `exif_source_tag`, `exif_capture_date`, `exif_capture_timestamp_raw`, `exif_make`, `exif_model`, `exif_software`, `exif_width`, `exif_height`, `exif_orientation`, and `exif_fingerprint`. No new indexes are added in this phase.
- `Verify`:
  - `npm run build` passes.
  - The first intelligence run on an image populates EXIF columns on `MediaAssets` even when no capture date is found.
  - A later forced intelligence run on the same image reuses stored EXIF and does not need to parse EXIF again.
  - Photo date suggestion still prefers persisted EXIF capture date over filename/created-at fallback when EXIF date exists.
- `Rollback Notes`: Revert the `MediaAssets` EXIF compatibility/access-layer changes, the EXIF helper rewrite, the intelligence-route reuse logic, and the matching design/schema docs together.
- `Design Decision Change`: Updated `docs/design-decisions.md` and `designchoices.md` to make normalized EXIF a first-class `MediaAssets` concern.

## 2026-03-22 (face embedding request fallback hardening)

- `Date`: 2026-03-22
- `Change`: Split OCI Vision face embeddings into a separate best-effort request while keeping the stable label/object/face-detection request as the primary photo-intelligence path. If the embedding request fails, photo intelligence now continues with normal Vision labels/objects/faces instead of failing the whole suggestion run.
- `Type`: API | Infra
- `Why`: Root cause was a `code/runtime issue`. The new face-suggestion MVP moved the primary Vision request onto `FACE_EMBEDDING`, and production started failing with `b.toLowerCase is not a function` before any Vision result could be returned. That broke photo-intelligence generation on clear headshots. The failure appears in the OCI TypeScript SDK request path for the embedding feature shape, not in the downstream face-match logic.
- `Files`:
  - `src/lib/oci/vision.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - In production, `Generate Suggestions` on a clear headshot no longer fails the whole Vision run with `b.toLowerCase is not a function`.
  - Photo intelligence still returns labels/objects/face detections even if the embedding-specific request is skipped.
  - When the embedding call succeeds, face-suggestion matching still has access to embeddings and can populate candidate people.
- `Rollback Notes`: Revert the split-request logic in `src/lib/oci/vision.ts` and restore the prior single-request face-embedding path.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (OCI Vision inline image size hardening)

- `Date`: 2026-03-22
- `Change`: Bound oversized images before OCI Vision analysis and replace the opaque OCI TypeScript SDK `toLowerCase` crash with a clear Vision-specific error when Oracle still rejects the request. All inline Vision calls now re-encode large images to a smaller JPEG variant before the API request.
- `Type`: API | Infra
- `Why`: Root cause was a `mixed issue`. The photo-intelligence and face-profile paths always sent full original image bytes to OCI Vision, while Oracle's synchronous `analyzeImage` path only accepts single-image inline requests up to 5 MB. High-resolution originals could trigger a service-side rejection, and the Oracle TypeScript SDK then masked that rejection with its own secondary `toLowerCase is not a function` error when formatting the service error code.
- `Files`:
  - `src/lib/oci/vision.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - In production, `Generate Suggestions` on large or high-resolution photos no longer fails with `b.toLowerCase is not a function`.
  - Headshot profile seeding and photo-intelligence runs still reach OCI Vision and return labels/objects/faces for the same image set.
- `Rollback Notes`: Revert the image-preparation and error-normalization additions in `src/lib/oci/vision.ts`.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (face embedding debug visibility)

- `Date`: 2026-03-22
- `Change`: Added explicit face-embedding subrequest status to the persisted Vision debug payload and switched the embedding request to Oracle's documented example shape (`shouldReturnLandmarks: true`) so empty-vector results can be diagnosed directly from the media debug block.
- `Type`: API | Infra
- `Why`: Root cause was a `code/diagnostics gap`. After the inline-size fix, OCI Vision labels/objects/face detection worked again, but candidate people still did not appear because the embedding subrequest was producing `embeddingLength: 0` with no persisted indication of whether the subrequest failed outright or returned faces without vectors.
- `Files`:
  - `src/lib/oci/vision.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Production Vision debug now includes `embeddingAttempted`, `embeddingSucceeded`, `embeddingErrorMessage`, `embeddingFacesReturned`, and `embeddingFacesWithVectors`.
  - A headshot re-run makes it clear whether the remaining no-candidate state is due to missing vectors, a failed embedding subrequest, or lack of cached candidate profiles.
- `Rollback Notes`: Revert the embedding-debug additions in `vision.ts` and the extra raw debug fields in the photo-intelligence route.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (photo-intelligence debug contract alignment)

- `Date`: 2026-03-22
- `Change`: Extended the persisted `PhotoIntelligenceDebug` contract to include face-embedding status fields and updated the media modal to prefer the fresh route response debug over stale parsed metadata. The Vision debug section now surfaces embedding status directly instead of relying only on the raw JSON blob.
- `Type`: UI | API
- `Why`: Root cause was a `code/diagnostics issue`. The backend had started returning face-embedding diagnostics, but the client debug parser only knew the older debug shape and the modal preferred parsed `media_metadata` over the fresh POST response. That let the UI continue showing the older raw payload shape even after a successful redeploy, which blocked diagnosis of why face suggestions still had no candidate people.
- `Files`:
  - `src/lib/media/photo-intelligence.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Running `Generate Suggestions` now shows `embeddingAttempted`, `embeddingSucceeded`, `embeddingFacesReturned`, and `embeddingFacesWithVectors` in the Vision debug panel.
  - The modal reflects the latest POST response debug immediately after generation instead of preferring an older stored debug payload.
- `Rollback Notes`: Revert the debug-type/parser additions, the route debug fields, and the media-modal debug rendering changes together.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (person primary photo deselect reconciliation)

- `Date`: 2026-03-22
- `Change`: Fixed the person photo attribute update path so clearing `Set as primary` on a photo no longer leaves `People.photo_file_id` pointed at the deselected file. The route now only pins the edited file when it remains primary after the save; otherwise it recomputes the current primary from the remaining person photo links.
- `Type`: API
- `Why`: Root cause was a `code issue`. The person photo edit route treated `existingMedia.isPrimary === true` as enough reason to keep the edited file as the person-level headshot even when the user had just unchecked `isPrimary`. That left the media link flags and `People.photo_file_id` out of sync, so the person header/avatar could still show the deselected image.
- `Files`:
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/[attributeId]/route.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - If two person photos were previously primary, unchecking one and saving causes the person header/avatar to switch to the remaining primary photo instead of the deselected one.
  - If no photo remains primary, the person header/avatar falls back to the first remaining photo as defined by `getPrimaryPhotoFileIdForPerson`.
- `Rollback Notes`: Revert the `nextIsPrimary`-based `photo_file_id` reconciliation in the person attribute PATCH route.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (face suggestion MVP: persisted detections + read-only matches)

- `Date`: 2026-03-22
- `Change`: Added the first persisted face-suggestion slice for media. OCI Vision photo intelligence now requests face embeddings, persists detected faces plus ranked candidate matches in OCI tables, seeds cached person face profiles from primary headshots, and writes a compact face-suggestion read model into media metadata for the existing media editor to display read-only.
- `Type`: API | Schema | UI
- `Why`: Root cause was a `code/schema gap`. The project’s next blocked phase required reviewed face suggestions, but the runtime only surfaced a face count inside photo intelligence. There was no persisted face-analysis schema, no reusable person-profile embedding cache, and no UI surface for candidate people on detected faces.
- `Files`:
  - `TODO.md`
  - `docs/data-schema.md`
  - `src/lib/oci/tables.ts`
  - `src/lib/oci/vision.ts`
  - `src/lib/media/face-recognition.ts`
  - `src/lib/media/photo-intelligence.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: New OCI tables auto-create on first use: `face_instances`, `face_matches`, and `person_face_profiles`.
- `Verify`:
  - `npm run build` passes.
  - Running `Generate Suggestions` on an image with faces now persists face detections/matches and shows a `Face Suggestions` section in the media editor.
  - Candidate people are limited to accessible people in the current family group and come from cached primary-headshot profiles.
  - Uploading or replacing a primary person photo can seed or refresh that person’s cached face profile without breaking the upload flow.
- `Rollback Notes`: Revert the face table/bootstrap additions, the face-recognition helper, the Vision face-embedding request change, the intelligence/upload route hooks, and the media editor face-suggestions UI together.
- `Design Decision Change`: No design decision change.

## 2026-03-22 (photo intelligence phase 1: EXIF dates + optional AI caption refinement)

- `Date`: 2026-03-22
- `Change`: Added EXIF-backed photo date extraction and optional OpenAI caption refinement on top of OCI Vision signals for photo-intelligence suggestions. The intelligence route now loads OCI image bytes once, reuses them for EXIF and Vision analysis, and persists richer suggestion metadata while keeping the existing editor apply workflow unchanged.
- `Type`: API | Infra
- `Why`: Root cause was a `code/workflow issue`. Phase 1 photo intelligence still depended only on filename and `createdAt` heuristics for dates, and title/description suggestions were fully deterministic even when OCI Vision signals were available. That left the feature short of the remaining Phase 1 requirements in `TODO.md`.
- `Files`:
  - `package.json`
  - `package-lock.json`
  - `src/lib/media/exif.ts`
  - `src/lib/ai/photo-caption.ts`
  - `src/lib/ai/openai.ts`
  - `src/lib/media/photo-intelligence.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `TODO.md`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - In production, `Generate Suggestions` can now return `dateSource=exif` when EXIF capture metadata exists.
  - When `OPENAI_API_KEY` is configured and OCI Vision returns usable labels/objects/faces, title/description suggestions can be refined by OpenAI; otherwise the deterministic fallback still produces suggestions.
  - Existing editor controls (`Use Title`, `Use Description`, `Use Date`) continue to work with the richer suggestion payload.
- `Rollback Notes`: Revert the EXIF helper, OpenAI caption helper/model getter, and the photo-intelligence route/suggestion-builder changes together.
- `Design Decision Change`: No design decision change.

## 2026-03-21 (deploy-safe OCI Vision/Object Storage auth)

- `Date`: 2026-03-21
- `Change`: Replaced the OCI Vision/Object Storage runtime auth path with a shared deploy-safe auth helper that prefers API-key env configuration in production and only falls back to OCI config-file auth when an actual config file exists.
- `Type`: API | Infra
- `Why`: Root cause was a `mixed issue`. The photo-intelligence route was reaching OCI Vision, but both `vision.ts` and `object-storage.ts` still constructed `ConfigFileAuthenticationDetailsProvider`, which assumes `~/.oci/config`. Vercel does not provide that file, so OCI client initialization failed before any Vision result could be returned. Production also needs the OCI API-signing env values (`OCI_USER_OCID`, `OCI_FINGERPRINT`, `OCI_PRIVATE_KEY_PEM` or `OCI_PRIVATE_KEY_PATH`) for env-based auth.
- `Files`:
  - `src/lib/oci/auth.ts`
  - `src/lib/oci/vision.ts`
  - `src/lib/oci/object-storage.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - In production, after setting `OCI_USER_OCID`, `OCI_FINGERPRINT`, and `OCI_PRIVATE_KEY_PEM` (or `OCI_PRIVATE_KEY_PATH`) with the existing region/tenancy/object-storage vars, `Generate Suggestions` should no longer fail with the missing `~/.oci/config` error.
  - OCI Vision debug should advance past auth initialization and either succeed or return a real OCI service error/status payload.
- `Rollback Notes`: Revert the shared auth helper and restore direct `ConfigFileAuthenticationDetailsProvider` usage in `vision.ts` and `object-storage.ts`.
- `Design Decision Change`: No design decision change.

## 2026-03-21 (OCI object read handles web ReadableStream)

- `Date`: 2026-03-21
- `Change`: Hardened OCI object-storage runtime reads to consume multiple streamed body shapes, including cross-realm web `ReadableStream` objects and nested streamed chunks, in addition to Node `Readable`, `Buffer`, and `arrayBuffer()` response shapes.
- `Type`: API | Infra
- `Why`: Root cause was a `code/runtime issue`. After the deploy-safe OCI auth fix, production advanced into the object read path, but the OCI SDK returned a streamed body shape that did not satisfy the original `instanceof ReadableStream` check in Vercel. `getOciObjectContentByKey()` therefore still fell through to `Buffer.from(...)` and threw `ERR_INVALID_ARG_TYPE` before Vision could analyze the image.
- `Files`:
  - `src/lib/oci/object-storage.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - In production, `Generate Suggestions` no longer fails with `ERR_INVALID_ARG_TYPE ... Received an instance of ReadableStream`.
  - Photo intelligence proceeds to Vision analysis or returns the next real OCI service/runtime error if one remains.
- `Rollback Notes`: Revert the `ReadableStream` handling helper in `src/lib/oci/object-storage.ts`.
- `Design Decision Change`: No design decision change.

## 2026-03-19 (modal backdrop-close disabled for key edit/manage flows)

- `Date`: 2026-03-19
- `Change`: Disabled backdrop click-to-close on core edit/import/manage modals so closing now requires explicit user intent via `Cancel`, `Close`, `X`, or save actions.
- `Type`: UI
- `Why`: Root cause was a `code issue`. Several modal backdrops were still wired to close on outside click, causing accidental dismissal and loss of in-progress context.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/AttributesModal.tsx`
  - `src/components/SettingsClient.tsx`
  - `src/components/MediaLibraryClient.tsx`
  - `src/components/media/MediaAttachWizard.tsx`
- `Data Changes`: None.
- `Verify`:
  - Open each updated modal and click outside the modal panel; confirm it stays open.
  - Confirm `Cancel`, `Close`, and `X` still close when enabled.
  - Confirm save flows still close when configured to do so.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the backdrop onClick handlers in the listed modal components.
- `Design Decision Change`: No design decision change.

## 2026-03-19 (attribute form photo attach support)

- `Date`: 2026-03-19
- `Change`: Added `Add Photo` directly inside the attribute add/edit form so users can attach photos without leaving the form. For new attributes, the form now saves first and then opens photo attach automatically.
- `Type`: UI
- `Why`: Root cause was a `code/UX issue`. The attribute form explicitly blocked media attach and forced users to leave the form and reopen the attribute detail drawer to add photos.
- `Files`:
  - `src/components/AttributesModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Open add attribute form and click `Add Photo`; confirm it saves (if new) and opens media attach wizard.
  - In edit attribute form, click `Add Photo`; confirm wizard opens immediately for that attribute.
  - Complete attach flow and confirm media appears on the attribute detail.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert `src/components/AttributesModal.tsx` add-form media wizard state/actions.
- `Design Decision Change`: No design decision change.

## 2026-03-19 (AI story import malformed JSON fallback hardening)

- `Date`: 2026-03-19
- `Change`: Hardened AI story-import model payload parsing so malformed/truncated JSON responses no longer throw a hard error; the flow now falls back to a primary story draft and continues. Also tightened prompt guidance to keep model notes concise and avoid echoing full source narrative in output JSON.
- `Type`: API
- `Why`: Root cause was a `code/prompt issue`. `JSON.parse` was unguarded, so model output truncation (for long narratives) produced errors like `Unterminated string in JSON`, and prior prompt guidance encouraged oversized output by asking for full narrative text in model notes.
- `Files`:
  - `src/lib/ai/story-import.ts`
- `Data Changes`: None.
- `Verify`:
  - Import long narrative text that previously produced `Unterminated string in JSON` and confirm the API returns proposals instead of 500 parse failure.
  - Confirm primary story draft still preserves full original narrative in notes (applied by server-side normalization) while model output remains compact.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert JSON parse fallback helper and prompt note-size guidance changes in `story-import.ts`.
- `Design Decision Change`: No design decision change.

## 2026-03-19 (AI story import title/date quality + draft skip action)

- `Date`: 2026-03-19
- `Change`: Added `Skip` support during AI draft review so users can move to the next story proposal without saving the current one. Improved primary-story title/date normalization to prefer meaningful story titles and operation-date ranges from narrative text (for example `from ... until ...`) instead of unrelated article/publication dates.
- `Type`: UI | API
- `Why`: Root cause was a `mixed issue`. Review flow lacked a skip path (only save-or-cancel), and story-date normalization defaulted to first-matched date patterns, which could select publication dates rather than the actual event/operation range described in the narrative.
- `Files`:
  - `src/components/AttributesModal.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/lib/ai/story-import.ts`
- `Data Changes`: None.
- `Verify`:
  - Start AI story import review and confirm `Skip` advances to the next proposal without saving the current one.
  - For narratives that include `from ... until ...` operation periods, confirm primary story dates prefer that range over article publication dates.
  - Confirm primary story label is a concise summary title and avoids weak/generic labels when source context supports a stronger title.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the draft-skip callback wiring in `AttributesModal`/`PersonEditModal` and the title/date normalization helpers in `story-import.ts`.
- `Design Decision Change`: No design decision change.

## 2026-03-20 (AI story detail field now title-oriented)

- `Date`: 2026-03-20
- `Change`: Updated AI story-import instructions and normalization so primary-story `attributeDetail` is treated as a descriptive title phrase rather than a sentence summary.
- `Type`: API
- `Why`: Root cause was a `code/prompt issue`. The story importer still normalized detail toward first-sentence text, which produced sentence-like output instead of the intended title-style detail.
- `Files`:
  - `src/lib/ai/story-import.ts`
- `Data Changes`: None.
- `Verify`:
  - Run AI story import and confirm `attributeDetail` is a concise descriptive title phrase (not sentence body text).
  - Confirm primary-story `label` and `attributeDetail` remain aligned and readable when source narratives are long.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert `story-import.ts` detail-title normalization and prompt wording changes together.
- `Design Decision Change`: No design decision change.

## 2026-03-20 (strip top-level descriptor preface from story source)

- `Date`: 2026-03-20
- `Change`: Story import now strips a leading metadata-style descriptor line (for example `Top-level matriarch ...`) before AI parsing and note/title shaping.
- `Type`: API
- `Why`: Root cause was a `code/input-normalization issue`. Some source narratives include graph/profile descriptor prefixes that are not part of the story body, and those prefixes were being preserved into imported notes/titles.
- `Files`:
  - `src/lib/ai/story-import.ts`
- `Data Changes`: None.
- `Verify`:
  - Import a story beginning with `Top-level matriarch ...` and confirm the imported narrative no longer starts with that descriptor text.
  - Confirm regular narratives without that prefix are unchanged.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert leading-descriptor strip helper and source normalization call in `story-import.ts`.
- `Design Decision Change`: No design decision change.

## 2026-03-20 (AI story title-quality guardrails)

- `Date`: 2026-03-20
- `Change`: Tightened primary-story title normalization to reject repeated/truncated sentence fragments and prefer clean descriptive title phrases for `attributeDetail`.
- `Type`: API
- `Why`: Root cause was a `code-normalization issue`. Even with AI output, fallback/post-processing could still pass through repeated lead text (for example duplicated place names + opening sentence fragment), making titles look like raw truncation instead of summaries.
- `Files`:
  - `src/lib/ai/story-import.ts`
- `Data Changes`: None.
- `Verify`:
  - Import a story with repeated lead text and confirm `attributeDetail` no longer duplicates opening phrases.
  - Confirm `attributeDetail` is title-like (short phrase) and avoids sentence-like comma fragments.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert title guardrail helpers in `story-import.ts` (`collapseRepeatedLead`, sentence-like gating, clause-start fallback).
- `Design Decision Change`: No design decision change.

## 2026-03-20 (story import passthrough AI chat + apply-to-draft hints)

- `Date`: 2026-03-20
- `Change`: Added a new in-modal Story AI Chat passthrough experience so users can discuss title/date/type choices against the current story text before generating drafts. Chat now returns structured suggestions and users can apply those suggestions as generation hints for the next story-import run.
- `Type`: UI | API
- `Why`: Root cause was a `workflow gap`. Story import previously had one-shot generation with no conversational refinement loop, so users could not guide AI output quality before draft creation.
- `Files`:
  - `src/lib/ai/story-chat.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/story-chat/route.ts`
  - `src/components/PersonEditModal.tsx`
  - `src/app/api/t/[tenantKey]/people/[personId]/story-import/route.ts`
  - `src/lib/ai/story-import.ts`
- `Data Changes`: None.
- `Verify`:
  - Open `Import Story with AI` and confirm Story AI Chat appears under story text.
  - Ask AI a question and confirm assistant response plus structured suggestion fields return.
  - Click `Apply Suggestion` and confirm hints are shown and included in subsequent `Generate Drafts` request.
  - Confirm existing draft review/save flow remains unchanged after generation.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert story-chat API + UI chat panel + story-import hint plumbing as one unit.
- `Design Decision Change`: No design decision change.

## 2026-03-20 (story workspace desktop-first layout scaffold)

- `Date`: 2026-03-20
- `Change`: Reworked the `Import Story with AI` modal into a desktop-first full-screen Story Workspace scaffold with side-by-side story input and AI review panels, extraction mode selector UI (`Story`, `Balanced`, `Resume`), and a reserved duplicate-review section.
- `Type`: UI
- `Why`: Root cause was a `workflow/UX issue`. The prior compact modal made it hard to evaluate extraction quality, prompts, and refinement controls together while reviewing long narratives.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Open `Import Story with AI` on desktop and confirm full-screen workspace layout with two columns.
  - Confirm story text/editor, chat panel, suggestion panel, and duplicate placeholder are visible together.
  - Confirm mobile widths collapse back to one-column layout.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert `PersonEditModal` story modal structure and the new `.story-workspace-*` styles in `globals.css`.
- `Design Decision Change`: No design decision change.

## 2026-03-20 (story workspace layout refinements: one-row mode + inline proposal preview)

- `Date`: 2026-03-20
- `Change`: Refined the Story Workspace so extraction mode chips stay on one row, increased workspace height, and added inline “Potential Attributes / Stories” preview cards in the same screen after generation.
- `Type`: UI
- `Why`: Root cause was a `workflow/UX issue`. The extraction-mode selector wrapped inconsistently and generated proposals immediately left the workspace, making it hard to evaluate results in-context.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Extraction mode chips (`Story`, `Balanced`, `Resume`) remain on one row in desktop workspace.
  - Story workspace panel opens taller and shows more content without early scrolling.
  - After `Generate Drafts`, proposal cards render in the same screen under “Potential Attributes / Stories”.
  - `Open Draft Review` moves from workspace preview into existing per-draft add/edit flow.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the proposal-preview section and `openStoryDraftReview` behavior in `PersonEditModal`, plus `.story-mode-row` and panel-height changes in `globals.css`.
- `Design Decision Change`: No design decision change.

## 2026-03-20 (guided two-step workspace flow + bottom close + clean story seed)

- `Date`: 2026-03-20
- `Change`: Converted the story workspace right side into a guided two-step flow: Step 1 identifies/consolidates candidate attributes and accepts additional AI guidance/missing facts; Step 2 provides add-attribute-style draft entry forms for review and direct save. Moved workspace `Close` action to the bottom and removed metadata-style `Top-level ...` preface text from default story seed.
- `Type`: UI | API
- `Why`: Root cause was a `workflow issue`. The prior layout mixed controls and did not support staged refinement before final attribute-entry, while default story seed could include non-narrative profile metadata.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/lib/ai/story-import.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/story-import/route.ts`
- `Data Changes`: None.
- `Verify`:
  - Open story workspace and confirm `Close` appears only in bottom action area.
  - Confirm extraction mode appears above `Generate Drafts`.
  - Confirm right panel Step 1/Step 2 navigation (`Next`, `Back`) works.
  - Confirm Step 1 supports candidate selection + consolidate + additional AI guidance.
  - Confirm Step 2 shows editable draft form fields and supports direct save per draft.
  - Confirm default story text no longer starts with `Top-level ...` metadata preface.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert guided step state/functions and story seed strip helper in `PersonEditModal`, and story-import hint extensions in the API/backend.
- `Design Decision Change`: No design decision change.

## 2026-03-19 (AI story import notes-first narrative shaping)

- `Date`: 2026-03-19
- `Change`: Adjusted AI story-import shaping so story proposals now use a concise title/detail and preserve the full original narrative in notes; also strengthened date-extraction instructions and fallback date parsing for explicit date formats in source text.
- `Type`: API
- `Why`: Root cause was a `code/prompt issue`. The importer prompt and fallback logic explicitly encouraged long `attributeDetail` story bodies and only optional notes, which reversed the intended data shape.
- `Files`:
  - `src/lib/ai/story-import.ts`
- `Data Changes`: None.
- `Verify`:
  - Import a story and confirm the primary draft has a short `label`, a brief one-sentence `attributeDetail`, and full narrative text in `attributeNotes`.
  - Confirm explicit dates in source text (for example `YYYY-MM-DD`, `MM/DD/YYYY`, `Month Day, Year`) populate `attributeDate` when available.
  - Confirm primary proposal remains `event / life_event / story`.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert `src/lib/ai/story-import.ts` prompt and primary-story normalization helpers together.
- `Design Decision Change`: No design decision change.

## 2026-03-19 (AI story import: story-first extraction and anti-fragment guardrails)

- `Date`: 2026-03-19
- `Change`: Reworked AI story import so it is story-first instead of sentence-fragment-first: the pipeline now enforces one primary `life_event/story` proposal for the overall narrative and only keeps high-signal supporting proposals.
- `Type`: API
- `Why`: Root cause was a `code/prompt issue`. The prior prompt explicitly asked the model to extract as many distinct proposals as possible, which encouraged sentence-level fragmentation and produced noisy low-value drafts from a single story.
- `Files`:
  - `src/lib/ai/story-import.ts`
- `Data Changes`: None.
- `Verify`:
  - Submit a long narrative story and confirm the first draft is one coherent `life_event/story` proposal.
  - Confirm supporting proposals are limited to material facts (for example concrete relationship, move/location, or major milestone facts) rather than one per sentence.
  - Confirm duplicate/near-duplicate and tiny fragment proposals are reduced.
  - Confirm output is capped at 10 proposals total.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert `src/lib/ai/story-import.ts` prompt + post-processing guardrail changes together.
- `Design Decision Change`: No design decision change.

## 2026-03-19 (AI story import payload hardening + graceful fallback)

- `Date`: 2026-03-19
- `Change`: Hardened AI story-import payload parsing so minor model shape drift no longer fails the import; invalid/partial model payloads now fall back to a valid primary story draft instead of returning `invalid proposal payload`.
- `Type`: API
- `Why`: Root cause was a `code issue`. The response schema was too strict for occasional model output variation, causing hard failures even when narrative text was valid and a primary story draft could still be produced safely.
- `Files`:
  - `src/lib/ai/story-import-types.ts`
  - `src/lib/ai/story-import.ts`
- `Data Changes`: None.
- `Verify`:
  - Run story import with long narrative text and confirm it no longer errors with `AI story import returned an invalid proposal payload`.
  - Confirm output still includes one primary story proposal and supporting proposals when valid.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert `story-import-types` normalization defaults and `story-import` fallback behavior together.
- `Design Decision Change`: No design decision change.

## 2026-03-19 (thumbnail variants for media uploads + preview routing)

- `Date`: 2026-03-19
- `Change`: Added original+thumbnail image handling for media uploads, persisted thumbnail pointers in media metadata, and switched compact preview surfaces to use thumbnail file IDs when available.
- `Type`: UI | API
- `Why`: Root cause was a `code/performance issue`. The app served original-size images in many list/tile previews, which increased payload size and slowed frequent gallery/tree/profile rendering paths.
- `Files`:
  - `src/lib/media/thumbnail.server.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `src/lib/media/upload.ts`
  - `src/lib/google/photo-path.ts`
  - `src/lib/media/attach-orchestrator.ts`
  - `src/components/media/MediaAttachWizard.tsx`
  - `src/components/MediaLibraryClient.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/AttributesModal.tsx`
  - `src/lib/media/upload.test.ts`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: No schema change. New image uploads now include thumbnail metadata fields (`thumbnailFileId`, file info, dimensions, size) in stored `media_metadata`.
- `Verify`:
  - Upload a new image and confirm both original and thumbnail files are created in storage.
  - Confirm `media_metadata` includes `thumbnailFileId` for the new upload.
  - Confirm media list/tile previews (Media Library, Person/Household picture tiles, Attribute media chips, attach wizard previews) load from thumbnail IDs when present.
  - Confirm large/detail image views still load the original file.
  - `npx tsc --noEmit` passes.
  - `npx tsx --test src/lib/media/upload.test.ts` passes.
- `Rollback Notes`: Revert thumbnail generation/upload in both upload routes together with preview-path resolver changes so metadata/UI do not point to non-existent variants.
- `Design Decision Change`: Updated `docs/design-decisions.md` and `designchoices.md` with the original+thumbnail media-delivery rule.

## 2026-03-17 (AI Help expansion + audit username logging + document media support)

- `Date`: 2026-03-17
- `Change`: Expanded grounded AI Help coverage, added first-class audit logging/filtering for attempted login usernames, and added document uploads/rendering across media flows.
- `Type`: UI | API | Schema
- `Why`: Root cause was a `mixed issue`. AI Help coverage in [help-guide.ts](C:/Users/steph/the-eternal-family-link/src/lib/ai/help-guide.ts) lagged current workflows, login attempts were logged but username visibility/filtering was weak because audit only had actor email/person fields, and media upload/display hard-rejected non-image/video/audio files.
- `Files`:
  - `src/lib/ai/help-guide.ts`
  - `src/lib/data/store.ts`
  - `src/lib/auth/options.ts`
  - `src/lib/audit/log.ts`
  - `src/lib/oci/tables.ts`
  - `src/app/api/t/[tenantKey]/audit/route.ts`
  - `src/components/SettingsClient.tsx`
  - `src/lib/media/upload.ts`
  - `src/lib/media/upload.test.ts`
  - `src/lib/media/attach-orchestrator.ts`
  - `src/components/media/MediaAttachWizard.tsx`
  - `src/components/MediaLibraryClient.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `docs/data-schema.md`
- `Data Changes`: AuditLog compatibility now includes `actor_username` (table/add-column/index compatibility in OCI layer). No destructive data migration.
- `Verify`:
  - Request failed local sign-ins and confirm Audit entries include `action=LOGIN`, `status=FAILURE`, and `actor_username`.
  - In Admin Audit filters, filter by Username and confirm matching entries load.
  - Upload/link a document (for example PDF) from media attach flows and confirm it stores/links successfully.
  - Confirm document tiles and detail views render as document cards with `Open Document` action in Person, Household, and Media Library.
  - `npm run build` passes.
- `Rollback Notes`: Revert audit username threading and `audit_log` compatibility updates together with the UI/API filters to avoid partial behavior; revert document media type support in upload/inference/UI as one unit to restore strict image/video/audio-only behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-17 (password reset dedupe + schema repair)

- `Date`: 2026-03-17
- `Change`: Fixed local password-reset matching for users who have both Google and local family-access rows in the same family group by deduping the tenant local-user query at the OCI source, and repaired the missing live `PASSWORD_RESETS` table in OCI.
- `Type`: API | Data | Schema
- `Why`: Root cause was a `mixed issue`. The reset matcher in [password-reset.ts](C:/Users/steph/the-eternal-family-link/src/lib/auth/password-reset.ts) requires exactly one enabled local user, but [getOciLocalUsersForTenant](C:/Users/steph/the-eternal-family-link/src/lib/oci/tables.ts) was joining `user_access` to `user_family_groups` by `person_id` and returning the same local user twice whenever that person had both Google and local access rows in the same family. In production, the `PASSWORD_RESETS` table was also missing, so even a successful match would not have had a reset-token table to write into.
- `Files`:
  - `src/lib/oci/tables.ts`
- `Data Changes`: Created the live OCI `PASSWORD_RESETS` table plus its expected indexes (`UX_PASSWORD_RESETS_TOKEN_HASH`, `IX_PASSWORD_RESETS_EMAIL_STATUS`, `IX_PASSWORD_RESETS_PERSON_STATUS`).
- `Verify`:
  - For a user with both Google and local access rows in the same family, confirm the tenant local-user query now returns one row per family/person instead of duplicates.
  - Confirm `PASSWORD_RESETS` exists in OCI.
  - Request a password reset for a valid active local user and confirm a token row can be created and the email send path can proceed.
  - `npx tsc --noEmit` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert the `DISTINCT` dedupe in `getOciLocalUsersForTenant` only if the local-user query is replaced with a more specific join strategy; dropping the repaired `PASSWORD_RESETS` table would break the public forgot-password flow and should not be done without replacing the feature.
- `Design Decision Change`: No design decision change.

## 2026-03-17 (build fix: password reset client server-only import)

- `Date`: 2026-03-17
- `Change`: Fixed the production build break in the new password-reset flow by removing the server-only tenant-context import from the client-side password reset screen and replacing it with a client-safe callback-path helper.
- `Type`: Infra | UI
- `Why`: Root cause was a `code issue`. [PasswordResetClient.tsx](C:/Users/steph/the-eternal-family-link/src/components/PasswordResetClient.tsx) imported `getFamilyGroupBasePath` from [context.ts](C:/Users/steph/the-eternal-family-link/src/lib/tenant/context.ts), which imports `next/headers`. That server-only dependency is not allowed in a client component, so Vercel failed the build before the person-profile summary deploy could complete.
- `Files`:
  - `src/components/PasswordResetClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Confirm the reset-password flow still computes the post-reset callback URL correctly for the default family and non-default family routes.
  - `npx tsc --noEmit` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert the `PasswordResetClient` callback-path helper change and restore the prior import only if the reset callback logic is moved back onto a server-safe path.
- `Design Decision Change`: No design decision change.

## 2026-03-17 (person profile summary-first editing)

- `Date`: 2026-03-17
- `Change`: Reworked the person `Contact Info` tab into a summary-first `Profile` tab that shows compact label/value cards by default and only reveals fields for the active section being edited (`Identity`, `Name`, `Contact`, `Family`, `Notes`).
- `Type`: UI
- `Why`: Root cause was a `code/design issue`. The person modal rendered its entire profile tab as a full edit form all the time, even though most fields are rarely changed. That consumed too much space, kept too many inputs visible, and made the screen feel heavier than necessary.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/app/globals.css`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: None.
- `Verify`:
  - Open a person and confirm the first tab is now `Profile`.
  - Confirm `Identity`, `Name`, `Contact`, `Family`, and `Notes` open as summary cards instead of always-visible edit fields.
  - Click `Edit` on a section and confirm only that section reveals inputs.
  - Confirm the modal footer only shows `Cancel` + `Save and Close` while a section is actively being edited, and otherwise just shows `Close`.
  - Save a section and confirm it returns to summary mode with the updated values.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the `PersonEditModal` summary/edit refactor, the supporting CSS, and the design-doc updates together so the profile tab does not partially mix summary cards with the old full-form footer behavior.
- `Design Decision Change`: Updated `docs/design-decisions.md` and `designchoices.md` to make summary-first, section-level profile editing the person-screen rule.

## 2026-03-16 (self-service local password reset by email)

- `Date`: 2026-03-16
- `Change`: Added a public `Forgot Password?` flow for local users, including a family-context request form, emailed single-use reset links, a public reset-password page that lets the user choose a new password, and automatic sign-in after a successful reset.
- `Type`: UI | API | Schema
- `Why`: Root cause was a `code/design gap`. The app now uses local username/password as the supported user-facing sign-in path, but there was no self-service recovery flow. Users who forgot their password had no supported path other than asking an admin to reset it manually.
- `Files`:
  - `src/components/LoginPageClient.tsx`
  - `src/app/forgot-password/page.tsx`
  - `src/components/ForgotPasswordPageClient.tsx`
  - `src/app/api/password-reset/request/route.ts`
  - `src/app/reset-password/[token]/page.tsx`
  - `src/components/PasswordResetClient.tsx`
  - `src/app/api/password-reset/[token]/route.ts`
  - `src/lib/auth/password-reset.ts`
  - `src/lib/auth/password-reset-types.ts`
  - `src/lib/oci/tables.ts`
  - `src/lib/ai/help-guide.ts`
  - `docs/design-decisions.md`
  - `designchoices.md`
  - `docs/data-schema.md`
- `Data Changes`: Adds the `PasswordResets` OCI table for single-use reset tokens. Request matching uses existing contact email sources (`UserAccess.user_email`, `People.email`, latest invite email) and does not add new email-based login rows.
- `Verify`:
  - Open `/login` and confirm a `Forgot Password?` link is visible.
  - Request a reset from `/forgot-password` with an email that matches exactly one active local user in the current family group.
  - Confirm the UI always returns the generic success message and, for a valid match, an email is sent with a reset link.
  - Open the reset link, choose a new password twice, and confirm the password updates and the user is signed in automatically.
  - Reuse the same reset link and confirm it is no longer active.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the forgot-password/reset-password routes, remove the `PasswordResets` table compatibility logic, and remove the login/help text updates together so the UI does not advertise a recovery path that no longer exists.
- `Design Decision Change`: Updated `docs/design-decisions.md` and `designchoices.md` to add local self-service password recovery as a supported authentication behavior.

## 2026-03-16 (local-only invite onboarding with explicit install/login guidance)

- `Date`: 2026-03-16
- `Change`: Switched the user-facing invite and login flows to local-only onboarding, removed temporary-password generation from invite creation, updated invite acceptance so the recipient chooses their password on the invite page, and added explicit login plus iPhone/iPad install guidance to the invite UI/message and login screen.
- `Type`: UI | API
- `Why`: Root cause was a `code/design issue`. Invite creation was still pre-generating a temporary password and optional Google path even though the live invite-accept flow already asked the recipient to choose a password twice. That left the onboarding model more complex than necessary and made the generated invite copy misleading.
- `Files`:
  - `src/lib/invite/store.ts`
  - `src/lib/invite/types.ts`
  - `src/app/api/invite/[token]/route.ts`
  - `src/app/invite/[token]/page.tsx`
  - `src/app/api/t/[tenantKey]/invites/route.ts`
  - `src/components/InviteAcceptClient.tsx`
  - `src/components/LoginPageClient.tsx`
  - `src/components/SettingsClient.tsx`
  - `src/lib/ai/help-guide.ts`
  - `docs/design-decisions.md`
  - `designchoices.md`
  - `docs/data-schema.md`
- `Data Changes`: None.
- `Verify`:
  - In `Admin -> Users & Access -> Manage User -> Invite`, confirm there is no `Sign-In Path` selector and the copy explains that the recipient chooses their own password.
  - Create an invite and confirm the suggested message includes the username, local login steps, and iPhone/iPad install guidance but no temporary password.
  - Open a pending invite and confirm the page only offers username/password activation, requires password + confirm password, and no longer offers Google.
  - Open `/login` and confirm it only offers local username/password sign-in plus first-time/install guidance.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the invite-store/local-accept changes, the invite/login UI changes, and the design/doc updates together so the invite model does not partially mix generated passwords with local-only onboarding.
- `Design Decision Change`: Updated the user onboarding and sign-in decision in `docs/design-decisions.md`, aligned `designchoices.md`, and refreshed the invite behavior notes in `docs/data-schema.md`.

## 2026-03-16 (fixed-position modal close control)

- `Date`: 2026-03-16
- `Change`: Refined the shared modal close control so the `X` now uses a consistent inline-SVG icon and anchors to a reserved top-right slot instead of shifting with header wrapping across modal sizes and devices.
- `Type`: UI
- `Why`: Root cause was a `code issue`. Even after standardizing modal actions, the close control was still a normal grid item inside modal headers, so header content and responsive wrapping could move it to different positions on different screens.
- `Files`:
  - `src/components/ui/primitives.tsx`
  - `src/app/globals.css`
  - `src/components/SettingsClient.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `docs/ui-interaction-standards.md`
- `Data Changes`: None.
- `Verify`:
  - Open the migrated admin/person/household modals on desktop and mobile widths.
  - Confirm the close control stays in the same top-right position regardless of header content wrapping.
  - Confirm the control uses the same icon, size, and hover/focus styling in each migrated modal.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the floating close-button styling and the close-button usage updates in the migrated modal headers.
- `Design Decision Change`: No design decision change.

## 2026-03-16 (modal and async interaction standardization)

- `Date`: 2026-03-16
- `Change`: Added a documented modal/button interaction standard, introduced shared UI primitives for async actions and modal feedback (`AsyncActionButton`, `ModalStatusBanner`, `ModalActionBar`, `ModalCloseButton`), and applied that pattern to the main admin/user modals, person edit, household edit, and invite acceptance flows.
- `Type`: UI
- `Why`: Root cause was a `code/design issue`. Async status and button behavior had drifted across screens, so saves could look silent, statuses could appear behind inactive surfaces, close/save semantics varied by modal, and admins could not reliably tell when an action was running or finished.
- `Files`:
  - `docs/ui-interaction-standards.md`
  - `docs/design-decisions.md`
  - `designchoices.md`
  - `src/components/ui/primitives.tsx`
  - `src/app/globals.css`
  - `src/components/SettingsClient.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/InviteAcceptClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - In `Settings -> Add User`, `Manage User`, and `Invite`, confirm the active buttons change immediately to pending labels, duplicate clicks are disabled, and status stays visible in the active modal.
  - In `Person` and `Household` edit modals, confirm the header uses the shared close button, footer actions read `Cancel` + `Save and Close`, and status appears in the shared action bar.
  - In invite acceptance, confirm local/google actions switch to pending labels and status is shown in a clear inline banner.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the shared interaction primitives, the modal/button migrations in the affected components, and the UI interaction design-decision/docs updates.
- `Design Decision Change`: Added the modal and async interaction standard to `docs/design-decisions.md`, aligned `designchoices.md`, and added `docs/ui-interaction-standards.md`.

## 2026-03-16 (login page uses active family for local sign-in)

- `Date`: 2026-03-16
- `Change`: The generic `/login` page now resolves the active family-group key from the request cookies and uses that tenant for local username/password sign-in, instead of hardcoding the default family. Successful sign-in now returns to that family’s home route.
- `Type`: UI | API
- `Why`: Root cause was a `code issue`. [login/page.tsx](/C:/Users/steph/the-eternal-family-link/src/app/login/page.tsx) always posted credentials with `tenantKey = snowestes`, so valid local credentials for users like Ezra in `meldrumclark` were checked against the wrong family and always failed.
- `Files`:
  - `src/app/login/page.tsx`
  - `src/components/LoginPageClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Visit `/t/meldrumclark/...`, sign out, then open `/login`.
  - Sign in locally with `ezra / Welcome1`.
  - Confirm the login succeeds and returns into the `meldrumclark` family context.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the server/client split for `/login` and restore the prior fixed-tenant login page.
- `Design Decision Change`: No design decision change.

## 2026-03-16 (manage user immediate password feedback)

- `Date`: 2026-03-16
- `Change`: The Manage User modal now gives immediate inline feedback for `Update User` and `Update Password` by switching the active button labels to pending states, disabling duplicate clicks while the request runs, and showing the status banner in the modal as a clear success/error indicator instead of quiet subtitle text.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The password update request already wrote status text, but the active button never changed state and the modal banner rendered non-error messages with low-emphasis subtitle styling, so admins could not tell whether the action had started or completed.
- `Files`:
  - `src/components/SettingsClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Open `Admin -> Users & Access -> Manage User`.
  - Enter a password and click `Update Password`.
  - Confirm the button changes to `Updating...`, the button is temporarily disabled, and the modal shows `Updating password...` followed by `Password updated.` or a visible error.
  - Repeat with `Update User` and confirm the button changes to `Saving...` and the modal shows `Saving user changes...` followed by `User updated.` or a visible error.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the pending-action state and button/status-message emphasis changes in `SettingsClient`.
- `Design Decision Change`: No design decision change.

## 2026-03-16 (atomic local-user update for password changes)

- `Date`: 2026-03-16
- `Change`: Reworked the Manage User local-account save path so existing local users are updated through one server-side `update_user` action instead of a chained rename/role/enabled/password sequence, and aligned that path to use the local-role state.
- `Type`: UI | API
- `Why`: Root cause was a `code issue`. The Manage User screen was issuing multiple local-user PATCH requests with admin-data reloads between them, which allowed partial success states where a username rename persisted but the password reset did not. The same handler also pulled the Google `role` state instead of `localRole` for existing local-user updates.
- `Files`:
  - `src/components/SettingsClient.tsx`
  - `src/app/api/t/[tenantKey]/local-users/[username]/route.ts`
- `Data Changes`: None.
- `Verify`:
  - Open `Admin -> Users & Access -> Manage User` for an existing local user.
  - Change the username and password in one save.
  - Confirm the UI reports success once, the local username updates, and the new password works for login in the correct family group.
  - Repeat with only a password change through `Update Password` and confirm the new password works.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the `update_user` action in the local-user route and restore the prior multi-request local-user update flow in `SettingsClient`.
- `Design Decision Change`: No design decision change.

## 2026-03-14 (photo editor save and close)

- `Date`: 2026-03-14
- `Change`: The person photo-detail editor now labels the primary action `Save and Close` and closes the photo editor after a successful save instead of leaving the detail panel open.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The photo-detail save path updated metadata and refreshed the person state, but it never closed the photo detail shell, while the sticky action bar still advertised `Save Changes`, which did not match the actual desired workflow.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Open a person photo from `Pictures`.
  - Edit metadata and click `Save and Close`.
  - The save succeeds and the photo detail editor closes back to the person’s picture list.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the photo-detail save/close behavior and sticky-bar label change in `PersonEditModal`.
- `Design Decision Change`: No design decision change.

## 2026-03-14 (person photo attach sets primary profile photo)

- `Date`: 2026-03-14
- `Change`: Adding a photo from a person’s own `Pictures` tab now marks that photo as the current person’s primary/profile photo so it shows in the person header and people/profile views immediately instead of only existing as a gallery item.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The person media attach flow in `MediaAttachWizard` and `attach-orchestrator` ignored the existing `defaultIsPrimary` concept and hardcoded person uploads/links as non-primary (`isHeadshot: false`, `isPrimary: false`), so adding a photo from a person’s profile often left `People.photo_file_id` unchanged.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/lib/media/attach-orchestrator.ts`
  - `src/lib/media/attach-contracts.ts`
- `Data Changes`: None.
- `Verify`:
  - Open a person, go to `Pictures`, and add a photo from that person’s own profile.
  - After save, the person header/profile image updates to the new photo.
  - Existing cross-person or household media links remain non-primary unless explicitly edited later.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the person `Pictures` wizard primary-photo defaults in `PersonEditModal`, `attach-orchestrator`, and `attach-contracts`.
- `Design Decision Change`: No design decision change.

## 2026-03-14 (add user inline password validation)

- `Date`: 2026-03-14
- `Change`: The `Add User` modal now validates required local-user fields before submit and shows missing-password or API validation errors directly inside the modal instead of only in the page-level status area behind it.
- `Type`: UI
- `Why`: Root cause was a `code issue`. `Add User` always posts to the local-user create API, which requires a password, but the modal did not validate that requirement first and only wrote the resulting `400` status to the shared `localUserStatus` message rendered at the bottom of the underlying Settings page.
- `Files`:
  - `src/components/SettingsClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Open `Admin -> Users & Access -> Add User`.
  - Leave `Temporary Password` blank and click `Create User`.
  - The modal stays open and shows `Temporary Password is required.` inside the modal itself.
  - If the API rejects the create payload, the modal shows a readable inline message instead of a raw hidden `400`.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the `SettingsClient` Add User modal validation and inline-status rendering changes.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (header compact family selector + person quick contact actions)

- `Date`: 2026-03-13
- `Change`: Compacted the app header by moving the family selector into the main top row between the title and user menu, removed the extra visible `Family Group` label row, tightened header spacing, and added compact `Call`, `Text`, and `Email` action chips to the person modal header when contact details exist.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The header height was inflated by a separate desktop-only family-group meta row with an external label, and the person modal already had phone/email data available but forced contact actions to live farther down in the form instead of offering quick access in the header.
- `Files`:
  - `src/components/AppHeader.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - The app header shows the family selector inline between the title and the user menu without a separate `Family Group` label row.
  - On mobile, the inline family selector remains usable without wrapping the header into a tall multi-row block.
  - Opening a person shows compact `Call`, `Text`, and/or `Email` actions in the modal header when those contact methods exist.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the `AppHeader`, `PersonEditModal`, and header/person-header CSS changes.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (household add-child defaults + visible validation + spouse dialog spacing)

- `Date`: 2026-03-13
- `Change`: Household `Add Child` now defaults the child last name from the household father name, shows missing-field and API validation errors directly inside the Add Child card, and the inline Add Spouse dialog now adds top spacing/gap so the `First Name` field is no longer visually crowded under the heading.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The Add Child form reset the last name to blank every time and wrote validation errors into the modal-level status line at the bottom of the household panel, which made missing-field feedback easy to miss. The Add Spouse dialog also used a tight fixed card layout with a pulled-up subtitle, which crowded the first field under the heading.
- `Files`:
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Opening `Add Child` prefills the `Last Name` with the household father last name when available.
  - Saving `Add Child` with missing required fields shows a visible in-card message listing the missing fields.
  - Server-side Add Child validation failures also remain visible in the Add Child card instead of only at the bottom of the household modal.
  - Opening `+ Add Person` in the spouse flow shows the `First Name` field clearly below the heading/subtitle.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the `HouseholdEditModal` and `PersonEditModal` form-layout/status changes.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (invite local membership upsert no longer collides with google row)

- `Date`: 2026-03-13
- `Change`: Fixed invite/local family-access provisioning so it updates only the matching local or Google `UserFamilyGroups` row for a person instead of trying to rewrite both auth rows onto the same `(user_email, family_group_key)` key.
- `Type`: API
- `Why`: Root cause was a `code issue`. The OCI family-access upsert matched `user_family_groups` rows only by `person_id` and `family_group_key`. For people who correctly have both a Google row and a local `@local` row in the same family group, a local invite/save tried to update both rows to the local alias, which triggered Oracle `ORA-00001` on `PK_USER_FAMILY_GROUPS`.
- `Files`:
  - `src/lib/oci/tables.ts`
- `Data Changes`: None.
- `Verify`:
  - Creating or sending an invite for a person who already has both Google and local access no longer fails with `ORA-00001` on `USER_FAMILY_GROUPS`.
  - Rollback-safe OCI checks for `Stephen Estes` in `snowestes` show the local row update affects `1` row and the Google row update affects `1` row, with no uniqueness violation.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the `src/lib/oci/tables.ts` upsert changes to restore the old person-only match behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (home birthday chip age copy + default range)

- `Date`: 2026-03-13
- `Change`: Updated the Home `Birthdays` chip age copy from `Age X` to `Turning X`, and changed the default birthday range from `Today` to `This Month`.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The Home birthdays card reused a generic age label even though the section is explicitly about upcoming birthdays, and the initial range defaulted to `Today`, which hid most upcoming birthdays until the user changed filters manually.
- `Files`:
  - `src/components/home/BirthdaysSection.tsx`
- `Data Changes`: None.
- `Verify`:
  - Home -> `Birthdays` opens with `This Month` selected by default.
  - In Home -> `Birthdays`, people younger than 30 show `Turning X` instead of `Age X`.
  - People 30 and older still omit the age chip.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the `BirthdaysSection.tsx` copy change to restore the old age wording.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (tree focus panel no longer blocks route commit)

- `Date`: 2026-03-13
- `Change`: Stabilized Family Tree focus recentering so top-level navigation can complete immediately even while the tree focus panel is open.
- `Type`: UI
- `Why`: Root cause was a `code issue`. `TreeGraph` rebuilt `focusPanelData` as a new object on every render, `focusToBounds` depended on that unstable object, and the focus-centering effects kept reapplying the same viewport state while the panel was open. Header navigation clicks started the Home route fetch successfully, but the route transition did not commit until closing the focus panel stopped that recenter loop.
- `Files`:
  - `src/components/TreeGraph.tsx`
- `Data Changes`: None.
- `Verify`:
  - Open Family Tree and open the focus panel.
  - Click a top-level navigation item like `Home`.
  - The app should navigate immediately without requiring the focus-panel `X`.
  - Family Tree focus centering should still work when selecting people and households.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the `TreeGraph.tsx` change to restore the prior focus-centering behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (tree mobile bottom navigator + responsive focus spacing)

- `Date`: 2026-03-13
- `Change`: Reworked the Family Tree mobile layout so the focus navigator docks at the bottom instead of covering the upper graph, moved the mobile tree search/control overlays out of the same vertical band, and changed focus centering to reserve space for the mobile overlays while keeping the selected person/household centered and large.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The tree container still used a desktop-shaped viewport (`16 / 9` aspect ratio) on phones, the focus panel still rendered as a top overlay, and mobile focus centering did not reserve any space for that overlay. That made the navigator cover too much of the graph and kept the selected branch framed as if the full card height were still usable.
- `Files`:
  - `src/components/TreeGraph.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - On mobile widths, the Family Tree container is taller and no longer feels landscape-locked.
  - When the tree navigator is visible, it docks at the bottom of the tree instead of the top.
  - Tree search and zoom/fit controls no longer overlap the bottom navigator on mobile.
  - The selected person or household remains centered and relatively large even with the mobile navigator open.
  - Top-level app navigation remains reachable while the tree navigator is open on mobile.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the `TreeGraph.tsx` and `globals.css` changes together so the viewport math and mobile overlay placement stay aligned.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (local login tenant access expansion)

- `Date`: 2026-03-13
- `Change`: Fixed local username/password sign-in so the session token expands to all enabled family-group accesses for that person instead of only the family group used on the login form.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The credentials auth path in `next-auth` returned early with `token.tenantAccesses` seeded only from the submitted login family group. Middleware then checked that incomplete token against routes like `/t/meldrumclark/...` and redirected to `missing_tenant_access`, even though the person's `UserFamilyGroups` rows were correct in OCI.
- `Files`:
  - `src/lib/auth/options.ts`
- `Data Changes`: None.
- `Verify`:
  - A user with local access to more than one family group can sign in with username/password and then open routes in any enabled family group without `missing_tenant_access`.
  - `/api/debug/tenant-access` after local sign-in shows all enabled family groups for that person, not just the login family group.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the `src/lib/auth/options.ts` change to restore the old one-family local-login session behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (AI Help local access troubleshooting note)

- `Date`: 2026-03-13
- `Change`: Added grounded AI Help guidance for the local-sign-in `missing tenant access` recovery path, including full sign-out/sign-in refresh and `/api/debug/tenant-access` as a session-access check.
- `Type`: UI
- `Why`: Root cause was a `code/content issue`. The AI Help guide described local sign-in and family-group switching, but it did not cover the real support case where a stale local session token is missing one of the person's valid family-group accesses. Without that note, Help could not reliably steer users to the correct recovery step.
- `Files`:
  - `src/lib/ai/help-guide.ts`
- `Data Changes`: None.
- `Verify`:
  - AI Help can explain that a local user seeing `missing tenant access` should sign out fully and sign in again to refresh local family-group access.
  - AI Help can mention `/api/debug/tenant-access` as the session-level access check.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the `src/lib/ai/help-guide.ts` change to remove the added troubleshooting guidance.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (home birthdays across accessible families + return-to-home person close)

- `Date`: 2026-03-13
- `Change`: Home birthdays now aggregate people across all family groups the signed-in user can access, while preferring the currently selected family-group route when available, and person profiles opened from Home now close back to the source route instead of always returning to People.
- `Type`: UI
- `Why`: Root cause was a `code issue`. Both Home pages loaded birthdays only from `getPeople(activeTenantKey)`, so the birthday section was limited to one family group. Separately, birthday chips opened the person route without any source context, and `PersonProfileRouteClient` always closed back to `peopleHref`, which forced Home-opened profiles back to the People screen.
- `Files`:
  - `src/lib/home/birthdays.ts`
  - `src/app/page.tsx`
  - `src/app/t/[tenantKey]/page.tsx`
  - `src/components/home/BirthdaysSection.tsx`
  - `src/components/PersonProfileRouteClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Home birthdays include people from all family groups the current user can access, without duplicate chips for the same `person_id`.
  - Clicking a birthday chip prefers the currently selected family-group route when that person exists there.
  - Closing a person profile opened from Home returns to Home instead of the People screen.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the Home birthday loader, birthday-chip link, and person-profile return-path changes together so Home navigation and person close behavior stay aligned.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (calendar family-group filters)

- `Date`: 2026-03-13
- `Change`: Added family-group filters at the top of Calendar so the user can switch between the current family group, any other accessible family group, or `All Families`, while keeping birthday person links on the currently selected family-group route when that person exists there.
- `Type`: UI
- `Why`: Root cause was a `code issue`. Calendar loaded birthday people only from the active family group, so there was nothing to filter. The client also had no family-group metadata for each birthday person, which prevented switching between one family and all accessible families without reworking the load shape.
- `Files`:
  - `src/lib/home/birthdays.ts`
  - `src/components/calendar/CalendarPageClient.tsx`
  - `src/app/today/page.tsx`
  - `src/app/t/[tenantKey]/today/page.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Calendar shows family-group filter chips above the month controls.
  - The filters allow the user to view one accessible family group at a time or `All Families`.
  - Birthday chips in Calendar still open under the selected family-group route when the person belongs to that family, and otherwise fall back to a valid linked family route.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the shared birthday loader, calendar client, and calendar page changes together so filter options and birthday-link routing stay aligned.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (home birthdays + calendar shell + tree navigator polish)

- `Date`: 2026-03-13
- `Change`: Removed the old Home horoscope card, added a Birthday section with `Today` / `This week` / `This Month` selectors and clickable birthday chips, renamed `Today` navigation/tile labels to `Calendar`, replaced the placeholder Today pages with an in-progress month calendar shell (month arrows + year selector), removed the tree navigator `Current` chip, kept `Parents / Spouse / Siblings / Children` on one row, and made the full household cluster area clickable in the tree.
- `Type`: UI
- `Why`: Root cause was a `code issue`. Home and Today were still wired to older placeholder surfaces (`HoroscopeCard` and Today placeholder text) instead of the newer birthday/calendar workflow, while the tree focus panel still exposed an extra `Current` action and only the household rect itself handled clicks. That left the requested Home/Calendar experience missing and made the household interaction feel smaller than the visual household target.
- `Files`:
  - `src/components/home/BirthdaysSection.tsx`
  - `src/components/calendar/CalendarPageClient.tsx`
  - `src/components/familyTree/FocusPanel.tsx`
  - `src/components/TreeGraph.tsx`
  - `src/components/HeaderNav.tsx`
  - `src/app/page.tsx`
  - `src/app/today/page.tsx`
  - `src/app/t/[tenantKey]/page.tsx`
  - `src/app/t/[tenantKey]/today/page.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Home no longer shows the horoscope card.
  - Home shows a `Birthdays` section with range selectors and clickable birthday chips that open the person detail route.
  - Header navigation shows `Calendar` immediately after `Home`.
  - `/today` and `/t/[tenantKey]/today` both show `Calendar`, an `in progress` badge, month arrows, and a year selector.
  - Tree navigator no longer shows `Current`, and the four remaining actions stay on one row.
  - Clicking anywhere on a visible household cluster/label in the tree focuses that household.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the Home/Calendar/tree UI changes together so the navigation labels, home tiles, and shared birthday/calendar components stay aligned.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (calendar birthday chips + welcome title + tree/header hit targets)

- `Date`: 2026-03-13
- `Change`: Personalized the Home title to `Welcome, {nickname/first name}`, added clickable birthday chips inside Calendar day cells with name plus age when under 30, and hardened the Family Tree/header layering so the sticky top navigation stays clickable while tree focus navigation is open.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The Home screen still used a generic title instead of the logged-in person record, the Calendar shell showed empty day cells even when family birthdays were known, and the tree used transformed overlay layers without isolating its stacking context from the sticky header. That made the top nav unreliable while the tree focus overlay was visible on some layouts.
- `Files`:
  - `src/components/calendar/CalendarPageClient.tsx`
  - `src/app/page.tsx`
  - `src/app/t/[tenantKey]/page.tsx`
  - `src/app/today/page.tsx`
  - `src/app/t/[tenantKey]/today/page.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Home title reads `Welcome, {nickname}` when the logged-in person has a nickname, otherwise falls back to first name.
  - Calendar day cells now show clickable birthday chips for matching dates, with age shown only when the person is under 30.
  - Clicking a birthday chip opens that person’s detail route.
  - Tree top navigation remains clickable while the tree focus navigator is visible.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the Calendar/Home/globals changes together so the shared Calendar props, Home greeting, and tree/header layering stay aligned.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (tree focus navigator compact redesign)

- `Date`: 2026-03-13
- `Change`: Reworked the Family Tree focus navigator into a compact chip-based panel, made `Parents` jump directly to the parent branch, made `Siblings` expand the graph to the sibling view with per-sibling chips, added an in-graph person search card at the lower left, and shifted focus centering left to leave room for the navigator.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The existing tree focus panel was a large tabbed side sheet that only changed list filters inside the panel; it did not treat the panel controls as graph navigation, so `Parents`/`Siblings` required extra clicks and the selected branch still centered for the full viewport instead of the usable space beside the panel. The tree also had no in-graph search overlay, so navigation depended too heavily on the oversized panel and repeated panning.
- `Files`:
  - `src/components/TreeGraph.tsx`
  - `src/components/familyTree/FocusPanel.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Clicking `Parents` in the tree navigator recenters directly on the parent branch or parent household.
  - Clicking `Siblings` pans out to show the sibling view and shows sibling chips; clicking a sibling chip focuses that sibling.
  - The focus panel header is compact with avatar, name, and birthday/household label instead of the large summary block.
  - Tree search appears inside the graph at the lower left and focuses the selected person.
  - Focused branches now sit left of center on desktop so the navigator no longer covers the selected branch.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the tree navigator UI/CSS changes together so the focus behavior and overlay styling stay aligned.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (tree selection anchor scaling + mobile focus panel)

- `Date`: 2026-03-13
- `Change`: Updated Family Tree focus scaling so the selected person or household stays centered and visually large even when the surrounding branch is wider, and made the compact focus panel fully responsive on mobile by letting it span the available width and scroll its chip area.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The focus viewport logic still fit and centered on the entire emphasized branch, so the selected person/household shrank whenever siblings, spouses, or children widened the branch bounds. The compact focus panel also still behaved like a fixed-width desktop card on mobile, which made its layout less responsive than intended.
- `Files`:
  - `src/components/TreeGraph.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Selecting a person or household keeps that selected target centered and relatively large even when related branches are also emphasized.
  - Sibling/children context can extend beyond the immediate viewport without shrinking the selected target to tiny cards.
  - On mobile widths, the focus panel stretches across the available width and remains usable with scrolling chips.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the viewport anchor-scaling and responsive CSS changes together so focus behavior stays consistent.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (tree interaction capture fix + selection-aware child spacing)

- `Date`: 2026-03-13
- `Change`: Fixed tree pointer handling so the top app navigation remains usable while the tree navigator is open, added selection-aware child spacing that compacts children under the selected household and expands spacing around a selected child within the sibling row, and animated node/household/connector movement so internal layout changes move together instead of snapping.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The tree surface started pointer capture too broadly, which could leave interaction stuck on the graph instead of allowing normal page navigation. Separately, child-row spacing still used one static layout regardless of selection, so the selected child branch was not visually prioritized and layout changes appeared abrupt.
- `Files`:
  - `src/components/TreeGraph.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Top app navigation remains clickable while the tree navigator is visible.
  - Selecting a parent household keeps that household’s children centered tightly beneath it.
  - Selecting a child expands spacing around that child within the sibling row while keeping that child’s own branch clearer below.
  - Internal child/household layout changes animate instead of snapping abruptly.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the tree interaction/layout/CSS changes together so pointer behavior and animated spacing stay aligned.
- `Design Decision Change`: No design decision change.

## 2026-03-13 (household add-child 500 repair + SnowEstes child membership cleanup)

- `Date`: 2026-03-13
- `Change`: Fixed Household -> Children -> Add Child so it no longer attempts to create `UserFamilyGroups` rows for children who do not yet have login access, and repaired the partially created SnowEstes child memberships that were left `undeclared` after that server-side failure.
- `Type`: API | Data
- `Why`: Root cause was a `mixed issue`. The child-create route correctly inserted the child `People` row, parent `Relationships`, and `PersonFamilyGroups` membership, but then tried to clone parent `UserFamilyGroups` access for the child using `user_email: \"\"`. Oracle treats the blank string as `NULL`, and `USER_FAMILY_GROUPS.USER_EMAIL` is `NOT NULL`, so the route failed with `500` after the earlier writes had already succeeded. That is why the Add Child panel stayed open even though the child row and parent relationship were already present.
- `Files`:
  - `src/app/api/t/[tenantKey]/households/[householdId]/children/route.ts`
- `Data Changes`: Repaired 4 SnowEstes child membership rows (`Annie Pickett`, `Brooke Estes Miller`, `Lindsey Estes`, `Mandy Bird`) from `family_group_relationship_type = undeclared` to `direct` after confirming each had a direct parent in `snowestes`. No schema change.
- `Verify`:
  - Before repair, SnowEstes had 4 enabled child memberships stuck at `undeclared` despite having direct parents; after the targeted repair query, that list is empty.
  - `Annie Pickett` remains present as the created child row and now has `PersonFamilyGroups.family_group_relationship_type = direct` in `snowestes`.
  - New child saves no longer attempt to insert `UserFamilyGroups` rows for non-login children.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the child-create route change. If rolling back the code after deploy, do not revert the corrected SnowEstes membership data.
- `Design Decision Change`: No design decision change.

## 2026-03-12 (household add-child maiden name + clear missing-field validation)

- `Date`: 2026-03-12
- `Change`: Updated Household -> Children -> Add Child so the maiden-name field appears only for female children older than 19, successful child saves close the add-child form and refresh the child list, and missing-field/save failures show clear messages instead of raw JSON payloads.
- `Type`: UI | API
- `Why`: Root cause was a `code issue`. The add-child form in `HouseholdEditModal` had no maiden-name state or UI gating even though the People model already supported `maiden_name`, and the child-create route ignored that field entirely. Separately, the UI only pre-checked birthdate and gender, then fell back to `JSON.stringify(body)` on save failure, which made missing-field errors hard to understand.
- `Files`:
  - `src/components/HouseholdEditModal.tsx`
  - `src/app/api/t/[tenantKey]/households/[householdId]/children/route.ts`
- `Data Changes`: None.
- `Verify`:
  - In Household -> Children -> Add Child, selecting `Female` with a birthdate older than 19 shows `Maiden Name (optional)`; male children and younger female children do not show it.
  - Saving a valid child closes the add-child card and refreshes the visible children list.
  - Missing required fields now show a clear message such as `Cannot save child. Missing: First Name, Last Name, Birthdate, Gender.`
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the child-form UI changes and child-create route update together so the add-child modal and backend schema stay aligned.
- `Design Decision Change`: No design decision change.

## 2026-03-12 (focused branch default + collapsed tree navigation)

- `Date`: 2026-03-12
- `Change`: Changed Family Tree focus mode from dim-only to a true focused-branch view: the tree now opens focused on a default branch, renders only the selected branch instead of the entire faded graph, and adds a side focus panel for parents, spouse, siblings, and children navigation plus collapsed-branch counts.
- `Type`: UI
- `Why`: Root cause was a `code issue`. The existing tree focus model only lowered opacity on unrelated households, lines, and people, but it still rendered the full graph at full layout width. That meant the tree stayed too wide and visually dense even after selecting a person or household. The existing `FocusPanel` component was also present in the repo but not wired into `TreeGraph`, so there was no lightweight way to move through nearby relatives without reopening the full panoramic tree.
- `Files`:
  - `src/components/TreeGraph.tsx`
  - `src/components/familyTree/FocusPanel.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Opening the Family Tree now starts in a focused branch view instead of the full-width panoramic tree.
  - When a person or household is focused, unrelated branches are not rendered; the selected branch fills most of the graph area.
  - The focus panel shows parents, spouse, siblings, and children and recentering on one of those relatives updates the focused branch.
  - `Show Full Tree` is still available through the clear-focus control.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the `TreeGraph`, `FocusPanel`, and focus-panel CSS changes together so the tree returns to the prior dim-only soft-focus behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-12 (allow same-person local re-invites + move invite status into modal)

- `Date`: 2026-03-12
- `Change`: Allowed Admin -> Manage User -> Invite to create/send a fresh invite for a person who already has local sign-in by reusing that existing local username instead of treating it as a conflict, and moved invite status/error messaging into the active invite panel so failures are visible where the action happens.
- `Type`: UI | API
- `Why`: Root cause was a `code issue`. The invite creation path called `ensureLocalUsernameAvailable(...)`, and that helper threw even when the matching local username already belonged to the same person, so admins could not resend local-capable invites to existing local users like Catherine Peterson. Separately, the invite flow wrote status to `inviteStatus`, but that status only rendered on the underlying Settings page, which made handled errors appear behind the active Manage User modal.
- `Files`:
  - `src/lib/invite/store.ts`
  - `src/components/SettingsClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - In `Admin -> Users & Access -> Manage User -> Invite`, creating or sending an invite for Catherine Peterson no longer fails with `This person already has local sign-in...`.
  - The invite reuses Catherine's current local username instead of renaming it from the invite screen.
  - Invite failures/status updates now render inside the active Invite tab instead of only on the page behind the modal.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the invite local-username resolution change and the invite-tab status rendering together; otherwise the server/UI behavior will diverge again.
- `Design Decision Change`: No design decision change.

## 2026-03-12 (fix local-user lookup predicate + ignore local access aliases for Google access)

- `Date`: 2026-03-12
- `Change`: Fixed the OCI tenant-local-user query so usernames are no longer filtered out by an Oracle-empty-string comparison, and stopped surfacing `@local` family-link aliases as Google/user-access emails in the admin access snapshot/runtime list.
- `Type`: API
- `Why`: Root cause was a `code issue`. The tenant-local-user query used `TRIM(NVL(u.username, '')) <> ''`, but Oracle treats `''` as `NULL`, so that predicate filtered out valid local users and caused rename/reset flows to report `Local user not found.` even when the `UserAccess` row existed. Separately, local-only users carried `UserFamilyGroups.user_email = <person_id>@local`, and admin access shaping treated that placeholder as a real Google/user-access email, causing the Manage User flow to post an invalid email to `/user-access`.
- `Files`:
  - `src/lib/oci/tables.ts`
  - `src/app/api/t/[tenantKey]/admin-snapshot/route.ts`
- `Data Changes`: None.
- `Verify`:
  - The corrected SnowEstes local-user SQL returns `6` rows, including `Catherine Peterson (p-44b30ff9)`, where the broken predicate returned `0`.
  - Renaming Catherine's local username no longer fails with `rename_failed: Local user not found.`
  - Manage User no longer treats `p-44b30ff9@local` as a Google access email or posts it to `/user-access`.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the tenant-local-user predicate change and the `@local` email filtering together; otherwise rename/reset flows and admin Google-access behavior will diverge again.
- `Design Decision Change`: No design decision change.

## 2026-03-12 (decode local-user route usernames)

- `Date`: 2026-03-12
- `Change`: Decoded the `[username]` route parameter in local-user PATCH/DELETE handlers before lookup, rename, password reset, role update, enable/disable, and delete operations.
- `Type`: API
- `Why`: Root cause was a `code issue`. Existing local-user API routes used the raw path segment value for usernames, so usernames containing spaces could arrive percent-encoded (for example `catherine%20peterson`) and fail lookup in `getLocalUserByUsername` / `renameLocalUser`, producing `rename_failed: Local user not found.` even though the `UserAccess` row existed and direct OCI updates matched by `person_id`.
- `Files`:
  - `src/app/api/t/[tenantKey]/local-users/[username]/route.ts`
- `Data Changes`: None.
- `Verify`:
  - In Manage User for Catherine Peterson, renaming the local username from `catherine peterson` to `cathy` succeeds instead of returning `rename_failed`.
  - Existing usernames containing spaces can be renamed, password-reset, enabled/disabled, or deleted through the same route path.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the route-username decoding helper and the PATCH/DELETE handler substitutions together so all local-user actions keep using the raw route param behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-12 (tree parent centering + user-family dedupe + local password apply)

- `Date`: 2026-03-12
- `Change`: Centered parent households over their child block in Family Tree, taught integrity repair to remove duplicate `UserFamilyGroups` rows per person/family, repaired the live duplicate SnowEstes Brent link in OCI, and made Manage User -> Update User apply an entered local password for existing local users instead of ignoring it.
- `Type`: UI | API | Data
- `Why`: Root cause was a `mixed issue`. The tree layout only nudged children under parents and never ran the inverse centering pass for parent households. SnowEstes had one real duplicate `UserFamilyGroups` row for Brent Estes (`p-c0efc168`), and the integrity repair path reported that condition but did not remediate it. Separately, the Manage User screen accepted a local password while updating an existing local user, but the `Update User` action only renamed/enabled/updated role and never sent `reset_password`, so password entry in that flow had no effect.
- `Files`:
  - `src/components/TreeGraph.tsx`
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
  - `src/components/SettingsClient.tsx`
- `Data Changes`: Deleted the stale SnowEstes `UserFamilyGroups` row for `Brent Estes (p-c0efc168)` with `user_email = brenton.estes.TEMP@TEMP.org`, leaving the active `brent.estes@gmail.com` link as the single family-scoped access row.
- `Verify`:
  - In Family Tree, parent households sit centered over their final child block instead of children merely centering under the previous parent position.
  - Running integrity check/repair in `snowestes` no longer reports duplicate `UserFamilyGroups` for Brent, and future duplicate-person/family links are repairable by the integrity repair route.
  - In Manage User for an existing local user such as Catherine Peterson, changing the username and entering a new password through `Update User` applies both changes in one pass.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the tree centering pass, the integrity duplicate-link repair addition, and the Manage User password-apply change together; if you also want to restore the previous SnowEstes duplicate warning, reinsert only Brent's deleted stale `UserFamilyGroups` row.
- `Design Decision Change`: No design decision change.

## 2026-03-12 (invite defaults follow current access)

- `Date`: 2026-03-12
- `Change`: Updated the Manage User -> Invite defaults so sign-in path follows the selected person’s enabled access setup (`local`, `google`, or `either`), and local username / invite email are recalculated from the selected person instead of stale modal state.
- `Type`: UI
- `Why`: Root cause was a `code issue` in `SettingsClient`: the invite modal initialized `inviteAuthMode` to `google` once and never re-derived it from the selected person’s current access rows, while invite email/local-username state could remain from a previous person or default. That made local-only users like Catherine Peterson open with `Google only` and the wrong suggested local username.
- `Files`:
  - `src/components/SettingsClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Open Manage User -> Invite for a local-only user with no enabled Google access; `Sign-In Path` defaults to `Local only`.
  - Open Manage User -> Invite for a user with enabled Google and local access; `Sign-In Path` defaults to `Google or Local`.
  - Open Catherine Peterson; `Invite Email` falls back to `People.email` when present and `Suggested Local Username` reflects Catherine’s current local username or a Catherine-based suggestion, not a prior person’s username.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the invite-default helper/state changes in `SettingsClient` together so the modal does not partially keep the new invite-email fallback without the matching auth-mode/local-username reset behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-12 (local-only user family-link repair + invite email fallback)

- `Date`: 2026-03-12
- `Change`: Fixed local-only Add User so it now creates the matching family-scoped `UserFamilyGroups` link, repaired the two affected `snowestes` rows in OCI, and changed the Invite form to fall back to `People.email` when the person has no existing Google access email.
- `Type`: UI | API | Data
- `Why`: Root cause was a `mixed issue`. The Add User local-only path wrote `UserAccess` but skipped `UserFamilyGroups`, while the Users & Access directory is built from family-scoped access rows. That left valid local-only users invisible in the directory. Separately, the invite form only prefilled from existing Google access and ignored a person's profile email when no Google access row existed.
- `Files`:
  - `src/app/api/t/[tenantKey]/local-users/route.ts`
  - `src/app/api/t/[tenantKey]/admin-snapshot/route.ts`
  - `src/app/t/[tenantKey]/settings/page.tsx`
  - `src/components/SettingsClient.tsx`
- `Data Changes`: Repaired missing `UserFamilyGroups` rows for `Catherine Peterson (p-44b30ff9)` and `Lydia Lundquist (p-77e5a587)` in `snowestes`, using stable local-only `user_email` aliases (`<person_id>@local`) and the current family config name.
- `Verify`:
  - In `snowestes`, Catherine Peterson and Lydia Lundquist now appear in Admin -> Users & Access -> User Directory.
  - Creating a local-only user from Add User now produces both `UserAccess` and `UserFamilyGroups` rows for the selected family group.
  - In Manage User -> Invite, if no Google access email exists, the Invite Email field defaults to the person's `People.email` value when present.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert the local-user route, admin snapshot/settings payload changes, and manually remove only the repaired `UserFamilyGroups` rows if you intentionally want to restore the broken state.
- `Design Decision Change`: No design decision change.

## 2026-03-12 (direct Gmail invite sending)

- `Date`: 2026-03-12
- `Change`: Added optional direct invite email sending through Gmail OAuth while preserving the existing copy/share invite flow.
- `Type`: UI | API | Infra
- `Why`: Root cause was a `code gap`: the app already created person-bound invites, URLs, and full invite messages, but the route/UI stopped at manual copy/share and had no outbound mail transport. The minimal safe fix was to reuse the existing invite payload and add an optional send step instead of replacing the invite workflow.
- `Files`:
  - `src/lib/env.ts`
  - `src/lib/google/gmail.ts`
  - `src/lib/invite/types.ts`
  - `src/app/api/t/[tenantKey]/invites/route.ts`
  - `src/components/SettingsClient.tsx`
  - `src/lib/ai/help-guide.ts`
- `Data Changes`: None.
- `Verify`:
  - In Admin -> Users & Access -> User Directory -> Manage User -> Invite, `Create Invite` still returns a copyable link/message without attempting delivery.
  - `Create and Send Email` creates the invite record and sends the same generated invite message to the invited email when Gmail sender env vars are configured.
  - If Gmail delivery fails, the invite is still created, the copyable link/message is shown, and the UI reports that email delivery failed.
  - Audit log includes the invite creation event and a separate `SEND_EMAIL` success/failure event.
- `Rollback Notes`: Revert the Gmail helper, invite route/UI wiring, and help text together so the app returns cleanly to copy/share-only behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-12 (tree soft focus mode)

- `Date`: 2026-03-12
- `Change`: Added a soft-focus mode to Family Tree. Clicking a household or person now fades unrelated branches, keeps close relatives at full opacity, and animates the graph to center/magnify the selected family block with the selected household/person near the top. A focused person/household opens on the second click, and a new clear-focus control restores the full-tree view.
- `Type`: UI
- `Why`: Root cause was a `code gap`: the tree already had pan/zoom/selection primitives, but no focus-state model tying selection to transform, opacity, and neighborhood emphasis. Without that shared focus state, the graph could only show the full tree or open edit modals, not guide attention to one family block.
- `Files`:
  - `src/components/TreeGraph.tsx`
  - `src/components/familyTree/PersonNodeCard.tsx`
  - `src/components/familyTree/GraphControls.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Click a household cluster once: unrelated branches fade, the household and its children become the visual focus, and the graph animates that block into the main viewport.
  - Click a married person once: the graph focuses that person’s household and children rather than only the single node.
  - Click the same person/household again: the existing person or household edit modal opens.
  - Use the new clear-focus control to return to the full tree.
- `Rollback Notes`: Revert the tree focus UI changes together; do not keep the new click-selection contract without the matching opacity/transform behavior.
- `Design Decision Change`: No design decision change.

## 2026-03-12 (divorce flow + one-parent households)

- `Date`: 2026-03-12
- `Change`: Added a direct-family `Div` spouse action, changed divorce/save handling to convert or create a one-parent household for the direct family member, broadened household/tree/child/integrity flows to treat one-parent households as valid, and relabeled the Notes action to `Import Story with AI (testing)`.
- `Type`: UI | API | Data
- `Why`: Root cause was a `design + code` mismatch: the app modeled households as couple-only in core runtime paths, so a divorce flow that needed to preserve the direct family member's household would have deleted or broken household behavior. Leaving integrity and household-linked cleanup couple-only would also have reintroduced drift after a valid divorce.
- `Files`:
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
  - `src/app/api/t/[tenantKey]/households/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/children/route.ts`
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
  - `src/app/api/t/[tenantKey]/import/csv/route.ts`
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/PeopleDirectory.tsx`
  - `src/components/TreeGraph.tsx`
  - `src/lib/google/family.ts`
  - `src/lib/tree/load-tree-page-data.ts`
  - `src/lib/ai/help-guide.ts`
  - `docs/design-decisions.md`
  - `designchoices.md`
  - `docs/data-schema.md`
- `Data Changes`: No DDL/schema migration. Divorce now removes spouse/family edges, disables the removed spouse's family access in affected groups when they become undeclared there, clears household-synced marriage attributes for the former couple household, and preserves or creates the direct member's one-parent household.
- `Verify`:
  - In Person -> Family for a direct/founder member with a spouse, selecting `Div` and saving removes the spouse link, keeps a clickable household for the direct member, and still allows Household -> Children actions.
  - In Tree and People, one-parent households display a label and open the household editor on click.
  - Integrity repair no longer treats valid one-parent households as broken or deletes them during duplicate-merge/spouse-household repair paths.
  - CSV household import can generate a deterministic household ID when only one parent column is populated.
  - The Notes panel button/help text now reads `Import Story with AI (testing)`.
- `Rollback Notes`: Revert the runtime/docs changes together; do not leave the relationship-builder divorce path deployed without the one-parent household readers.
- `Design Decision Change`: Yes. `Households` are now a one-or-two-parent runtime model in the existing schema; see `docs/design-decisions.md`, `designchoices.md`, and `docs/data-schema.md`.

## 2026-03-11 (tree sibling blocks stay contiguous)

- `Date`: 2026-03-11
- `Change`: Family Tree now treats each parent household’s children as an uninterruptible sibling block, ordered by the direct parent household first and by child birth date within that block.
- `Type`: UI
- `Why`: Root cause was a `TreeGraph` layout bug: after computing child target slots, the row-packing pass sorted and placed child units individually. That preserved birth order within each household, but it still allowed adjacent sibling groups to interleave by midpoint, which is why Drake Peterson could land between Amy Estes and Eliza Estes in `snowestes`.
- `Files`:
  - `src/components/TreeGraph.tsx`
- `Data Changes`: None.
- `Verify`:
  - In `snowestes`, the Stephen/Elizabeth children render as one contiguous block and the Catherine/Venn children render as the next block, without interleaving.
  - Within each sibling block, children still render oldest to youngest.
  - Married child households stay attached to the correct sibling block rather than breaking the group apart.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-21 (story extraction controls + date row alignment + OCI local test helper)

- `Change`: Tightened story-extraction prompt controls to cap over-splitting, added date inference guidance for missing exact dates, aligned Step 2 Date/End Date fields onto one row in Story Workspace, and added local OCI config/test helper files under `lib/` for object storage connectivity diagnostics.
- `Type`: AI Prompt Quality, UX Layout Consistency, Developer Tooling
- `Why`: Root cause was inconsistent extraction granularity (too many fragments), missing date inference behavior when context exists, and a Step 2 layout request for date-field compactness; OCI helper files were needed to standardize repeatable local connectivity checks.
- `Files`:
  - `src/lib/ai/story-import.ts`
  - `src/components/PersonEditModal.tsx`
  - `src/components/SettingsClient.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/MediaLibraryClient.tsx`
  - `src/components/media/MediaAttachWizard.tsx`
  - `lib/ociConfig.ts`
  - `lib/ociTest.ts`
  - `TODO.md`
- `Data Changes`: No schema change.
- `Verify`:
  - `npm run build` passes.
  - `npx tsc --noEmit` passes.
  - Story Workspace Step 2 renders `Date` and `End Date` in the same row.
  - Story prompt now includes over-splitting limits and date-inference instructions.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-21 (photo intelligence phase 1 foundation)

- `Change`: Added a first-pass photo-intelligence workflow for image media with deterministic suggestion generation and review controls.
- `Type`: Media Metadata, API, UX
- `Why`: Root cause was no backend/photo-detail contract for generating, persisting, and applying photo caption/date suggestions. Media uploads and edits had no suggestion pipeline to review before save.
- `Files`:
  - `src/lib/media/photo-intelligence.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/route.ts`
  - `src/lib/oci/tables.ts`
  - `src/components/MediaLibraryClient.tsx`
  - `TODO.md`
- `Data Changes`: No schema change.
- `Verify`:
  - `npm run build` passes.
  - `npx tsc --noEmit` passes.
  - Media editor now exposes `Generate Suggestions` for images.
  - Suggestions are persisted to media metadata and surfaced in the media editor with `Use Title`, `Use Description`, and `Use Date` actions.
  - Suggestions never auto-overwrite saved fields; users apply and then save.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-21 (photo intelligence switched to OCI Vision-first analysis)

- `Change`: Updated photo-intelligence generation to call OCI Vision (`analyzeImage`) against OCI-stored originals and feed returned labels/objects/faces into suggestion generation, with heuristic fallback retained when Vision is unavailable or fails.
- `Type`: OCI Integration, AI/Media Suggestions
- `Why`: Root cause was low-quality suggestion output from filename-only heuristics. The pipeline now uses actual image content signals before applying naming/date heuristics.
- `Files`:
  - `src/lib/oci/vision.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `src/lib/media/photo-intelligence.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: No schema change.
- `Verify`:
  - `npm run build` passes.
  - `npx tsc --noEmit` passes.
  - Image suggestion payload now includes Vision-derived labels/object names and face-count metadata when Vision succeeds.
  - UI suggestion panel displays Vision labels and face count.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-21 (vision troubleshooting visibility for photo suggestions)

- `Change`: Exposed OCI Vision troubleshooting details for photo suggestions in both API response and UI, including attempted/succeeded flags, error/status/service/request IDs, and raw Vision result payload.
- `Type`: Diagnostics, UX Debuggability
- `Why`: Root cause was inability to distinguish Vision success from fallback behavior when suggestion quality was weak. Users needed direct visibility into Vision response/error data to troubleshoot configuration/runtime issues.
- `Files`:
  - `src/app/api/t/[tenantKey]/photos/[fileId]/intelligence/route.ts`
  - `src/lib/media/photo-intelligence.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: No schema change.
- `Verify`:
  - `npm run build` passes.
  - `npx tsc --noEmit` passes.
  - Media editor now shows a `Vision Debug` expander with run status and raw Vision output/error metadata.
  - `POST /api/t/[tenantKey]/photos/[fileId]/intelligence` includes `debug` in response.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-14 (parent-based family-group access inheritance)

- `Change`: Added shared parent-based family-group access inheritance for new user provisioning. Local-user creation, Google access creation, and new family-group provisioning now derive additional family-group access from enabled parent access rows intersected with the child's enabled family memberships, while keeping `UserFamilyGroups` as the canonical persisted access model.
- `Type`: Feature, Access Control
- `Why`: Root cause was that the app only granted access for the selected family group or copied already-existing source-family access rows. That left children without the expected family-group access when their parents already had access to the related grandparent family groups.
- `Files`:
  - `src/lib/family-group/access-inheritance.ts`
  - `src/app/api/t/[tenantKey]/local-users/route.ts`
  - `src/app/api/t/[tenantKey]/user-access/route.ts`
  - `src/app/api/family-groups/provision/route.ts`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: No schema change. New access rows are written to existing `UserFamilyGroups`; inherited grants default to `USER` role unless an explicit access-copy flow already writes a more specific role.
- `Verify`:
  - Create a user for a child in one family group and confirm additional enabled `UserFamilyGroups` rows are created only for family groups where the child's parents already have enabled access and the child is already a member.
  - Create a new family group from an existing household and confirm imported child users inherit access to the new family group when their parents now have access there.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Added 2026-03-14 access-inheritance decision documenting create/provision-time parent-based inheritance with persisted `UserFamilyGroups` rows.

## 2026-03-16 (invite login emphasis + visible/failing manage-user status)

- `Change`: De-emphasized Google in invite UX by making local the default invite path when local access exists, reordering `Sign-In Path` options to lead with local, changing invite copy to describe Google as optional, and making the public invite acceptance page lead with username/password when local is available. Also moved Manage User save feedback into the active modal and fixed the local-user PATCH API so username/password/role/enable updates now fail loudly when no local user row was actually updated.
- `Type`: UX, Bugfix
- `Why`: Root cause was split across two UI paths. The admin invite flow and the public invite page both presented Google first when both methods were available, which created confusion about the recommended sign-in path. Separately, `Update User` and `Update Password` wrote their status into shared page-level state that only rendered behind the active modal, and the local-user PATCH route returned success for several actions even when `patchLocalUser(...)` found no matching user and changed nothing.
- `Files`:
  - `src/components/SettingsClient.tsx`
  - `src/components/InviteAcceptClient.tsx`
  - `src/lib/invite/store.ts`
  - `src/app/api/t/[tenantKey]/local-users/[username]/route.ts`
- `Data Changes`: No schema or data change.
- `Verify`:
  - Open `Admin -> Users & Access -> Manage User -> Invite` for a user with both auth methods and confirm local is the default path, local options are listed first, and the explanatory copy leads with local sign-in.
  - Open an invite that allows both auth methods and confirm the local activation form appears before the Google option.
  - In `Manage User`, click `Update User` and `Update Password` and confirm success/failure messages appear inside the active modal instead of behind it.
  - Attempt a password or role update against a missing/stale local username and confirm the route returns a real failure (`Local user not found.`) instead of silent success.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-13 (death as event + memorial display)

- `Change`: Added death as a canonical person event, synchronized the person modal `To Date` field to that event, and updated Home, Calendar, and Tree to display memorial/lifespan cues derived from the death event.
- `Type`: Feature, UX
- `Why`: The app needed to support deceased individuals without making death a prominent profile field. Root cause was that only `birth_date` had a simple edit/save path and the birthday/tree surfaces only understood birth dates, so memorial state had no canonical runtime model.
- `Files`:
  - `src/lib/attributes/store.ts`
  - `src/lib/validation/person.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/route.ts`
  - `src/app/api/people/[personId]/route.ts`
  - `src/lib/attributes/definition-defaults.ts`
  - `src/lib/attributes/event-definitions.ts`
  - `src/lib/person/vital-dates.ts`
  - `src/lib/person/vital-dates-server.ts`
  - `src/lib/home/birthdays.ts`
  - `src/lib/tree/load-tree-page-data.ts`
  - `src/components/PersonEditModal.tsx`
  - `src/components/home/BirthdaysSection.tsx`
  - `src/components/calendar/CalendarPageClient.tsx`
  - `src/components/TreeGraph.tsx`
  - `src/app/tree/page.tsx`
  - `src/app/t/[tenantKey]/tree/page.tsx`
- `Data Changes`: No schema change. Attribute definition defaults now include the `death` event category, and person save can create/update the person’s canonical death event row.
- `Verify`:
  - Edit a person and enter `To Date`; save, reopen, and confirm the date persists without adding a top-level death column to `People`.
  - Home birthday chips show `In Mem` instead of `Turning X` for deceased people.
  - Calendar shows both birth anniversaries and death anniversaries for people with a recorded death event.
  - Tree nodes render lifespan text (`birth year - death year`) for deceased people.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Yes. Death is now modeled as a canonical person event, not a top-level person field.
## 2026-03-13 (death event entry path correction)

- `Change`: Removed the always-visible editable `To Date` field from person contact edit, restored death entry to the Life Event flow only, and kept `From / To` display visible only after a death event already exists.
- `Type`: Bugfix, UX
- `Why`: Root cause was the first pass wiring death through the person save form as a hidden secondary person-field flow, which contradicted the approved design that death should be an event and not a prominent field.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/lib/validation/person.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/route.ts`
  - `src/app/api/people/[personId]/route.ts`
  - `src/lib/attributes/store.ts`
  - `docs/design-decisions.md`
- `Data Changes`: No schema change. Existing death events remain canonical; person save no longer creates or updates death events directly.
- `Verify`:
  - Person contact edit shows only `Birthdate` until a death event exists.
  - Add a `Death` life event, reopen the person, and confirm the screen now displays `From Date` and read-only `To Date`.
  - Saving normal person edits no longer creates/changes a death event.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No new design decision change; this restores the UI to the approved event-only death-entry model.
## 2026-03-13 (death event single-date form)

- `Change`: Updated the generic Attributes event editor so `Death` is always treated as a single-date event with no `End Date` field or saved end date.
- `Type`: Bugfix, UX
- `Why`: Root cause was the death event using the generic event fallback path in `AttributesModal`, which assumes unknown event types may be date ranges and therefore showed `End Date`.
- `Files`:
  - `src/components/AttributesModal.tsx`
- `Data Changes`: No schema change. Existing stale death end dates are suppressed in the UI, and future death saves send no end date.
- `Verify`:
  - Add or edit a `Death` event and confirm only one date field is shown.
  - Saving a death event does not persist an end date.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-11 (repair missing spouse households)

- `Date`: 2026-03-11
- `Change`: Fixed spouse-save household creation so the current family group now gets its `Households` row when a spouse link is created, and repaired the existing missing household rows in OCI.
- `Type`: UI | API | Data
- `Why`: Root cause was a `relationships/builder` bug: after saving `family` relationships, the household-create loop filtered out the current family group and only recreated households for propagated secondary groups. The tree could still draw the spouse cluster from the relationship edge, but with no backing household row it had no label and no household ID to open.
- `Files`:
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
- `Data Changes`: Inserted 6 missing `Households` rows to match existing `family` relationship pairs (`snowestes`: 1, `meldrumclark`: 5) using the canonical household ID and spouse-role/label rules.
- `Verify`:
  - OCI verification query for `family` relationship pairs without matching `Households` rows now returns `0`.
  - In Tree view, the previously broken household cluster opens the household panel on click and shows its household label.
  - Creating a new spouse household produces both the relationship edges and the household row in the current family group.
- `Rollback Notes`: Revert the route change and manually delete the repaired household rows only if you intentionally want to restore the broken state.
- `Design Decision Change`: No design decision change.

## 2026-03-11 (tree household branch ordering by direct parent)

- `Date`: 2026-03-11
- `Change`: Family Tree household branches now sort left-to-right by the direct-line parent’s age, and married children stay grouped under their parent household while children within each household continue to render in birth order.
- `Type`: UI
- `Why`: Root cause was a `TreeGraph` layout bug: each generation row was sorted person-by-person before spouses were paired, and the child-branch centering pass averaged couple positions. That let an in-law spouse skew a household’s branch order and pull a married child household away from the direct parent’s sibling slot.
- `Files`:
  - `src/components/TreeGraph.tsx`
- `Data Changes`: None.
- `Verify`:
  - In Family Tree, confirm sibling households render oldest direct sibling on the left and youngest on the right, even when spouses are older/younger than the direct sibling.
  - Confirm a married child household stays grouped beneath that child’s parents rather than shifting based on spouse placement.
  - Confirm children within the same household still render oldest to youngest.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-11 (tree household edit + spouse maiden capture)

- `Date`: 2026-03-11
- `Change`: Restored household edit access from the Family Tree and added a gender-aware maiden name field when creating a new spouse (shown for female spouses, hidden for male/unspecified).
- `Type`: UI
- `Why`: Root causes were (1) the tree lines layer consumed pointer events so household action dots never fired their click handlers, and (2) the inline Add Spouse dialog had no maiden-name field and didn’t gate it by spouse gender.
- `Files`:
  - `src/app/globals.css`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - In Tree view, click a household cluster dot; Household Edit modal opens.
  - Start “+ Add Person” from the Spouse dropdown: selecting Female shows optional Maiden Name; selecting Male hides/clears it.
  - Create a female spouse with a maiden name and confirm it persists on the new person record.
  - `Rollback Notes`: Revert commit.
  - `Design Decision Change`: No design decision change.

- `Date`: 2026-03-11
- `Change`: Stopped transient household saves from failing with `ORA-14411` by treating concurrent DDL contention as non-fatal in the household compatibility helper.
- `Type`: API
- `Why`: Root cause was the hot-path schema compatibility helper attempting `ALTER TABLE households ADD ...` during household PATCH; concurrent DDL elsewhere could raise `ORA-14411`, returning a 500 even though the schema was already compatible.
- `Files`:
  - `src/lib/oci/tables.ts`
- `Data Changes`: None.
- `Verify`:
  - Save a Household name/notes/address; it should succeed without 500s even under concurrent activity.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

- `Date`: 2026-03-11
- `Change`: Household modal primary action now reads “Save and Close,” and after a successful save it closes the modal and triggers the parent refresh to reflect updates (including in the Family Tree).
- `Type`: UI
- `Why`: The modal kept focus and the tree view didn’t refresh after a household rename, leaving stale labels until a manual refresh.
- `Files`:
  - `src/components/HouseholdEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Edit household label/notes and click “Save and Close”; the modal dismisses and the underlying page/tree shows the updated name.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

- `Date`: 2026-03-11
- `Change`: Family Tree now reloads fresh data on each request (tree cache disabled) so person/household display names and saves reflect immediately after edits.
- `Type`: UI | API
- `Why`: The tree used a 20s cache, so editing a person from the tree showed stale names and saves appeared to “not work” until the cache expired.
- `Files`:
  - `src/lib/tree/load-tree-page-data.ts`
- `Data Changes`: None.
- `Verify`:
  - Change a person display name from the Tree modal; close -> tree shows new name immediately.
  - Change a household name from the Tree modal; tree shows new name immediately.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

- `Date`: 2026-03-11
- `Change`: Disabled people page caching so People tab and Family Tree always read the latest person/household data and stay consistent after edits.
- `Type`: UI | API
- `Why`: People page used a 20s cache, so recent display-name changes in the tree could show differently in the People tab until the cache expired.
- `Files`:
  - `src/app/people/page.tsx`
- `Data Changes`: None.
- `Verify`:
  - Rename a person in the tree or People tab; reopening in either view shows the same updated display name immediately.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

- `Date`: 2026-03-11
- `Change`: Stopped the Family Tree from rewriting canonical `displayName` values before opening the person modal, so Tree and People views now seed the edit form from the same person record.
- `Type`: UI
- `Why`: Root cause was a tree-only client transform in `TreeGraph` that replaced `displayName` with `first_name + last_name`. For people whose canonical `display_name` differs from their legal first name, the tree modal showed the wrong name and made display-name edits appear not to persist.
- `Files`:
  - `src/components/TreeGraph.tsx`
- `Data Changes`: None. OCI data already contained one canonical person row for this record (`display_name = Brent Estes`, `first_name = Brenton`), so no data remediation was needed.
- `Verify`:
  - Open the same person from People and Family Tree and confirm the modal shows the same `Display Name`.
  - Change `Display Name` from the tree modal, save, reopen from tree, and confirm the modal keeps the updated value.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

- `Date`: 2026-03-11
- `Change`: Family Tree sibling ordering now places older siblings to the left when birthdates are available, with the prior name sort used only as a fallback.
- `Type`: UI
- `Why`: Root cause was that `TreeGraph` ordered both row layout and child clusters alphabetically by `displayName`, so siblings appeared by name instead of by age.
- `Files`:
  - `src/components/TreeGraph.tsx`
- `Data Changes`: None.
- `Verify`:
  - In Family Tree, confirm siblings with known birthdates render oldest on the left and youngest on the right.
  - Confirm siblings with equal or missing birthdates still render in a stable order.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

- `Date`: 2026-03-11
- `Change`: Fixed the production Tree page crash introduced by the sibling-order change by converting the new tree-order helpers to hoisted function declarations.
- `Type`: UI
- `Why`: Root cause was a temporal-dead-zone bug in `TreeGraph`: the sibling sort called `comparePeopleForTreeOrder` before that helper was initialized, which produced `ReferenceError: Cannot access ... before initialization` in the deployed bundle.
- `Files`:
  - `src/components/TreeGraph.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` passes.
  - Opening `/tree` no longer throws the client-side initialization exception.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

- `Date`: 2026-03-11
- `Change`: Family-section family-group switching now uses the current person’s enabled `PersonFamilyGroups` memberships, so an in-law cannot switch families unless that person is actually linked to another family group.
- `Type`: UI | API
- `Why`: Root cause was that the modal switcher was gated by the signed-in user’s accessible family groups instead of the viewed person’s linked family memberships. That exposed family switching on in-law records even when the person only belonged to the current family group.
- `Files`:
  - `src/app/api/t/[tenantKey]/people/[personId]/route.ts`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Open an in-law person who belongs only to the current family group; the Family section no longer allows switching families.
  - Open a person with enabled memberships in multiple family groups; the Family section switcher shows only those linked family groups.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (reviewed AI story import from person notes)

- `Date`: 2026-03-11
- `Change`: Tightened spouse eligibility rules so spouse options are hidden for people under 19, parent records cannot be selected as spouse, and the relationship-save API rejects those invalid spouse links.
- `Type`: UI | API
- `Why`: Root cause was incomplete spouse validation. The family UI allowed underage spouse options and could auto-fill a parent’s spouse into the current person’s spouse field, while the backend did not block underage or parent/spouse overlap saves.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
- `Data Changes`: No schema change. New spouse saves now require both people to be at least 19 and not overlap with selected parents.
- `Verify`:
  - Open a person under 19 and confirm the spouse selector is replaced by guidance text.
  - Confirm parent selections no longer make a parent appear as spouse.
  - Confirm saving a spouse link where either person is under 19 returns a 409 if attempted through the API.
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

- `Date`: 2026-03-11
- `Change`: Fixed the household child-to-person handoff so a newly added child opens with fresh family-group relationship data in the person modal instead of showing stale `undeclared` state from the outer page.
- `Type`: UI | API
- `Why`: Root cause was that the household modal refreshed its own child list after add, but the person modal still opened from stale page-level people data. The household detail API also returned only minimal child rows, so the handoff had no fresh relationship-type payload to use immediately.
- `Files`:
  - `src/app/api/t/[tenantKey]/households/[householdId]/route.ts`
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/PeopleDirectory.tsx`
- `Data Changes`: No schema change. The household detail payload now includes a fuller child person summary for immediate modal handoff.
- `Verify`:
  - Add a child from `Household -> Children -> Add Child`.
  - Open that child immediately from the household child list.
  - Confirm the person modal shows the current family relationship instead of stale `undeclared`.
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

- `Date`: 2026-03-11
- `Change`: Fixed person-save relationship building so children can inherit family-group membership from a direct/founder parent plus in-law spouse, and changed the standalone `Add Person` form to use a native birthdate picker instead of a plain text field.
- `Type`: UI | API
- `Why`: Root cause for the save failure was that the relationship builder required every selected parent to already be `founder` or `direct`, and it did not propagate parent family-group memberships to the child on the normal person-save path. Root cause for the birthday issue was a stale UI control in the standalone add-person card; newer spouse/child flows already used native date inputs.
- `Files`:
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
  - `src/components/AddPersonCard.tsx`
- `Data Changes`: No schema change. Person-save relationship updates now inherit parent family groups to the child before reconciliation.
- `Verify`:
  - Save a child from the person panel where one parent is `direct` and the spouse parent is `in_law`; confirm the save succeeds.
  - Confirm the child inherits the relevant family groups and is classified correctly after save.
  - Open the standalone `Add Person` form and confirm `Birthday` uses a native date picker.
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

- `Change`: Added `Import Story with AI` to the person Notes panel, plus a new tenant/person-scoped AI route that turns story text into canonical attribute drafts and opens each draft in the existing attribute modal for user review and save one at a time.
- `Type`: UI | API
- `Why`: The approved design change was to add AI-assisted story import without changing existing attribute save/retrieval flows. Root cause was that the app only had AI Help and no structured, review-first path to turn narrative text into canonical person attributes.
- `Files`:
  - `src/lib/ai/openai.ts`
  - `src/lib/ai/story-import.ts`
  - `src/lib/ai/story-import-types.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/story-import/route.ts`
  - `src/lib/attributes/types.ts`
  - `src/components/AttributesModal.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/lib/ai/help-guide.ts`
  - `docs/design-decisions.md`
  - `designchoices.md`
  - `README.md`
  - `docs/deploy-runbook.md`
- `Data Changes`: None. AI story import only generates drafts; approved saves still use the existing canonical attribute APIs and `Attributes` table.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Person -> Notes shows `Import Story with AI`.
  - Submitting story text produces zero or more proposed drafts without auto-saving data.
  - Each proposed draft opens in the normal attribute modal and saves only after user approval.
  - Closing the review sequence stops the remaining drafts without creating them.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: Updated the AI decision so Help stays read-only while story import is allowed as a separate reviewed workflow.

## 2026-03-10 (person modal family switch route sync)

- `Change`: Fixed the person modal Family switch so selecting a different family group performs a real app navigation instead of only updating modal-local state.
- `Type`: UI
- `Why`: Root cause was the person modal posting the active-family switch and then only mutating its own `activeTenantKey` and loaded people/tree data. The app header is server-rendered from the route tenant, so the header stayed on the old family group until the page navigated or refreshed.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Changing the family group from the person modal updates the app header to the newly selected family group.
  - On person profile routes, if the person is not present in the selected family group, the app falls back to that family group's people page.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (media attribute-detail CLOB comparison fix)

- `Change`: Fixed the Media Library selected-file attribute lookup so it matches `Attributes.attribute_detail` against the target `fileId` with a CLOB-safe Oracle comparison.
- `Type`: API
- `Why`: Root cause was a second Oracle `ORA-22848` on the same media detail path. The attribute lookup helper was using `TRIM(a.attribute_detail) = :fileId`, but `attribute_detail` is a CLOB in the canonical OCI attributes table, so Oracle rejected the comparison.
- `Files`:
  - `src/lib/oci/tables.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Editing media details no longer fails with `ORA-22848` when selected-file detail loading matches person media attributes by `fileId`.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (media metadata CLOB-safe detail query fix)

- `Change`: Fixed the Media Library media-detail read path to use a CLOB-safe fallback for `media_metadata` when loading a selected file after save.
- `Type`: API
- `Why`: Root cause was Oracle rejecting the selected media detail query with `ORA-22848: cannot use CLOB type as comparison key`. The query in the OCI media-link helper was using `NULLIF(TRIM(l.media_metadata), '')` against a CLOB column, which Oracle does not allow.
- `Files`:
  - `src/lib/oci/tables.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Editing media details no longer fails with `ORA-22848` on the selected-file detail reload path.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (media name save SQL fix)

- `Change`: Fixed the Media Library metadata save path so editing a media `Name` uses a safer OCI update query against `media_links`.
- `Type`: API
- `Why`: Root cause was the media-name PATCH route depending on an aliased Oracle `UPDATE media_links l ...` statement in the OCI helper. That was the highest-risk write on the save path and the likely source of the uncaught save failure that surfaced in the client as `Failed to save media details`.
- `Files`:
  - `src/lib/oci/tables.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Editing a media item's `Name` in Media Library now saves successfully instead of returning `Failed to save media details`.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (family relationship hover + media save-close fix)

- `Change`: Removed the large family-relationship guidance banner from the person `Family` section and moved the same guidance onto the family relationship chip as hover text. In Media Library, saving media details now closes the editor modal and returns the success message to the library view.
- `Type`: UI
- `Why`: Root cause was duplicated UI state and an incomplete save flow. The Family section was already showing the relationship chip next to `Family Group`, so the full-width guidance banner was duplicating that context and taking unnecessary vertical space. In Media Library, the save handler updated the selected media state but never closed the editor modal, so Save did not complete the expected user flow.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Person `Family` section no longer shows the large relationship guidance banner.
  - Hovering the family relationship chip shows the relationship guidance text when guidance exists.
  - Saving media details from Media Library closes the editor modal and returns to the library with a success message.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (timeline sort control polish)

- `Change`: Replaced the oversized Timeline sort arrow with a compact pill-style toggle that shows `Oldest first` or `Newest first` with a small inline arrow icon.
- `Type`: UI
- `Why`: Root cause was the Timeline sort control using a large text arrow glyph, which looked oversized next to the section title and also rendered poorly because of encoding. A compact text-plus-icon control better matches the rest of the UI and avoids glyph issues.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Person Timeline shows a compact sort control next to `Timeline` instead of the large standalone arrow.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (person timeline, stories, and spouse picker polish)

- `Change`: Fixed person Timeline chips so dated events open the edit modal when clicked, limited Timeline to dated event rows only, replaced the large Ascending/Descending buttons with a single inline sort arrow, moved story items into the Stories card as editable chips, and routed spouse creation through the spouse dropdown with a `+ Add Person` option that opens the existing add-person modal. The shared attribute add modal now uses launch-aware titles such as `Add Story`, `Add Event`, `Edit Story`, and `Edit Event`.
- `Type`: UI
- `Why`: Root cause was split UI behavior. Timeline chips were rendered as non-clickable spans, Timeline filtering was too broad and still admitted non-date items, spouse creation lived on a separate button path instead of the spouse picker, and story launches still looked like generic attribute creation even when the flow was story-specific.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/AttributesModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - `npm run build -- --no-lint` still fails locally only with the pre-existing Windows `spawn EPERM`.
  - Person Timeline only shows dated events and clicking a Timeline chip opens the edit modal.
  - Timeline sort is controlled by a single inline arrow next to `Timeline`.
  - Stories card shows story chips and `+ Add Story`.
  - Spouse picker includes `+ Add Person` and selecting it opens the add-person modal.
  - Story/event launches show story/event-specific add/edit modal titles.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (family header and admin layout polish)

- `Change`: Adjusted the Attribute Definitions category editor so `Kind` and `Category Label` stay on the first row, `Description` moves to a full second row, and `Sort` / `Color` / `Enabled` move to the third row. In the person Family section, the family relationship now appears next to `Family Group`, `Set as Founder` is a compact checkbox instead of a full button, and the relationship banner text now reflects the current state without duplicating the label. In `Users & Access`, the `Add User` modal header was tightened so the close button aligns correctly.
- `Type`: UI
- `Why`: Root cause was layout mismatch, not business logic. The category editor fields were grouped for data density rather than the admin editing flow, the Family section separated closely related information into different visual blocks, and the Add User modal reused a header grid meant for avatar modals, which left the close button visually off.
- `Files`:
  - `src/components/AttributeDefinitionsAdmin.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/components/SettingsClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - `npm run build -- --no-lint` still fails locally only with the pre-existing Windows `spawn EPERM`.
  - Attribute category editing shows `Kind` and `Category Label` on row 1, `Description` on row 2, and `Sort` / `Color` / `Enabled` on row 3.
  - Person Family section shows the current family relationship next to `Family Group`.
  - Founder control appears as a small checkbox next to `Family Group`.
  - `Users & Access > Add User` modal shows an aligned `Close` button in the header.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (attribute definitions and admin access UI cleanup)

- `Change`: Simplified the Attribute Definitions admin screen so categories are filtered by kind at the top instead of showing `Descriptor`/`Event` badges in every row, hid the internal category key from the editor, reordered the category editor to lead with `Kind`, and tightened the category edit layout so `Sort` is smaller and `Description` is larger. In `Users & Access`, `Add User` is now a modal instead of an inline card, the person picker excludes anyone who already has either Google or local user access, Google/local directory status chips both read `Enabled`/`Disabled`, and the Audit filter controls were compacted into two rows with narrower Actor Person / Action / Result / From fields.
- `Type`: UI
- `Why`: Root cause was admin UX exposing internal implementation details and using layouts optimized for raw editing rather than current admin tasks. Attribute Definitions was surfacing the internal category key and repeating kind labels in every row instead of letting admins filter by kind. `Add User` was an inline form that broke the directory workflow, and its picker only filtered against one user source. The audit filter used three wide rows even though the fields did not need that much space.
- `Files`:
  - `src/components/AttributeDefinitionsAdmin.tsx`
  - `src/components/SettingsClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Attribute Definitions shows a top-level kind filter and no longer shows `Descriptor`/`Event` badges in category rows.
  - Category edit layout shows `Kind` first, no visible `Category Key`, a smaller `Sort`, and a larger `Description`.
  - `Users & Access > Add User` opens as a modal.
  - The Add User person picker excludes people who already have either Google or local user records.
  - User Directory status chips read `Enabled` / `Disabled` for both Google and Local access.
  - Audit filters render in two rows with the narrower field widths.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (media library detail editing and query-path cleanup)

- `Change`: Reworked Media Library so the per-file editor uses a direct `/photos/[fileId]` API instead of reusing `/photos/search`, enabled editing of media `Name`, `Description`, and `Date` from the media detail modal, and replaced the main media search full-table path with tenant-scoped OCI media queries. Household media linking now uses entity-scoped media-link reads instead of scanning all media links.
- `Type`: API | UI | Performance
- `Why`: Root cause was a query-shape problem plus a disabled UI. The media detail modal had its metadata inputs disabled, and both opening a single file and refreshing links after link/unlink were calling the heavy media search route. That search route was loading whole `Attributes`, `Households`, `MediaLinks`, and `MediaAssets` tables through the generic table reader and joining/filtering in memory before slicing to the requested limit. As data grows, load time scaled with total table size instead of the visible result set.
- `Files`:
  - `src/lib/oci/tables.ts`
  - `src/app/api/t/[tenantKey]/photos/search/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/link/route.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: No schema change. Media metadata edits now update the canonical tenant-scoped `MediaLinks` rows for the selected file and, where applicable, matching person media `Attributes` rows for date/description parity.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Opening a media item in Media Library no longer uses `/photos/search?q=<fileId>` as its detail refresh path.
  - Media detail `Name`, `Description`, and `Date` are editable for app-linked media and save through `/api/t/[tenantKey]/photos/[fileId]`.
  - Linking/unlinking a person or household from the media detail modal refreshes the selected file without reloading the entire library.
  - Main Media Library search still returns the same item shape, but no longer loads generic full tables for `Attributes`, `Households`, `MediaLinks`, and `MediaAssets`.
- `Rollback Notes`: Revert this change and redeploy. Existing media rows remain valid because no schema or ID format changed.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (stored attribute kind and unified attribute definitions)

- `Change`: Added canonical `Attributes.attribute_kind` storage (`descriptor` | `event`), backfilled existing rows compatibly, and unified family-group Attribute Definitions so admins now manage both descriptor and event categories/types from one definitions document. The Add Attribute modal now reads those unified definitions for both kinds instead of mixing event definitions with hardcoded descriptor lists.
- `Type`: Schema | Data | API | UI
- `Why`: Root cause was a split model. Event-vs-descriptor behavior was being inferred from `attribute_type`, old rows could be reinterpreted differently over time, admin definitions only controlled event types, and the add/edit UI still kept a separate hardcoded descriptor taxonomy. That made filtering, validation, and long-term consistency weaker than the schema intended.
- `Files`:
  - `oci-schema.sql`
  - `src/lib/oci/tables.ts`
  - `src/lib/attributes/definition-defaults.ts`
  - `src/lib/attributes/event-definitions-types.ts`
  - `src/lib/attributes/event-definitions.ts`
  - `src/lib/attributes/store.ts`
  - `src/lib/validation/attributes.ts`
  - `src/app/api/t/[tenantKey]/attribute-definitions/route.ts`
  - `src/app/api/attributes/route.ts`
  - `src/app/api/attributes/[attributeId]/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/[attributeId]/route.ts`
  - `src/components/AttributeDefinitionsAdmin.tsx`
  - `src/components/AttributesModal.tsx`
  - `src/lib/ai/help-guide.ts`
  - `docs/data-schema.md`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: Added and backfilled `Attributes.attribute_kind` in the OCI compatibility layer. Old family-group event-only definition JSON is upgraded compatibly so existing saved event definitions stay intact while descriptor definitions are added automatically.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Admin `Attribute Definitions` shows both descriptor and event categories/types.
  - A descriptor attribute no longer asks for date fields in Add/Edit.
  - An event attribute still requires/shows date fields in Add/Edit.
  - Existing attribute records still load with the correct descriptor/event behavior after backfill.
- `Rollback Notes`: Revert this change and redeploy. Rows backfilled with `attribute_kind` can be recomputed from `attribute_type` + `attribute_date` if rollback cleanup is needed.
- `Design Decision Change`: Added a design decision for stored `attribute_kind` and unified descriptor/event definition management.

## 2026-03-10 (invite text includes local credentials)

- `Change`: Local-capable invites now generate a local username and temporary password at invite creation time and include those credentials in the copied invite message. The local invite-accept flow still works for older pending invites, but new invites pre-provision the local credential before the recipient opens the link.
- `Type`: API | UX | Access
- `Why`: Root cause was a model mismatch in the invite flow. The copied invite text could not include a real temporary password because local credentials were only created later on invite acceptance. That made the message incomplete and misleading for local/either invites.
- `Files`:
  - `src/lib/invite/store.ts`
  - `src/components/InviteAcceptClient.tsx`
  - `src/components/SettingsClient.tsx`
  - `src/lib/ai/help-guide.ts`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: No schema change. New local/either invites now create local-user and family-access rows at invite creation time instead of waiting until invite acceptance.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Creating a `local` or `either` invite returns a suggested message that includes `Username:` and `Temporary password:`.
  - The generated local credential works on the invite page and can still be replaced during invite activation.
  - Existing pending invites created before this change can still be accepted from the invite page.
- `Rollback Notes`: Revert this change and redeploy. New local credentials created from invites may need manual cleanup if a rollback occurs after invite creation.
- `Design Decision Change`: Updated the person-bound invite onboarding decision to pre-provision local credentials when local sign-in is allowed.

## 2026-03-10 (family-group relationship types)

- `Change`: Replaced the intermediate membership-scoped `in_law` flag with canonical `PersonFamilyGroups.family_group_relationship_type` values: `founder`, `direct`, `in_law`, and `undeclared`. Relationship saves and integrity repair now reconcile family-group relationship type centrally, founder assignment is admin-managed, undeclared people show in a `Needs Placement` flow instead of the main tree, and legacy `Attributes.in_law` rows are cleaned up instead of remaining canonical.
- `Type`: API | Data | Schema | UX
- `Why`: Root cause was model mismatch. A boolean `in_law` flag could not represent founders or unplaced family members, and it still relied on a weak heuristic. The product needed an explicit family-group relationship model rather than a single derived spouse flag.
- `Files`:
  - `oci-schema.sql`
  - `src/lib/oci/tables.ts`
  - `src/lib/data/store.ts`
  - `src/lib/family-group/relationship-type.ts`
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/family-relationship-type/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/route.ts`
  - `src/app/api/family-groups/provision/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/[attributeId]/route.ts`
  - `src/app/api/attributes/route.ts`
  - `src/app/api/attributes/[attributeId]/route.ts`
  - `src/components/PersonEditModal.tsx`
  - `src/components/PeopleDirectory.tsx`
  - `src/components/PersonProfileRouteClient.tsx`
  - `src/components/TreeGraph.tsx`
  - `src/app/people/page.tsx`
  - `src/app/people/[personId]/page.tsx`
  - `src/app/t/[tenantKey]/people/page.tsx`
  - `src/app/t/[tenantKey]/people/[personId]/page.tsx`
  - `src/app/tree/page.tsx`
  - `src/app/t/[tenantKey]/tree/page.tsx`
  - `src/lib/tree/load-tree-page-data.ts`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: Schema change: replaced the runtime membership classification field with `family_group_relationship_type` on `person_family_groups`. Integrity repair now normalizes family-group relationship types and deletes stale legacy `in_law` attribute rows.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Adding/removing family relationships recalculates `direct`, `in_law`, and `undeclared` from founder + parent/spouse structure.
  - Founder assignment/removal is admin-only and founder deletion is blocked except for Steve.
  - Integrity audit now reports family-group relationship type drift, missing founders, founder overflow, and legacy `in_law` attribute rows; integrity repair fixes the repairable parts.
  - Direct `POST`/`PATCH`/`DELETE` attempts against `in_law` attributes return `system_managed_attribute`.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: Replaced the membership-scoped `in_law` flag decision with the broader `family_group_relationship_type` model.

## 2026-03-10 (person photo links show names, not IDs)

- `Change`: Updated the person photo detail panel so linked people display the local person name instead of falling back to the raw `personId` when refreshing photo associations.
- `Type`: UI
- `Why`: Root cause was that the person modal trusted `/photos/search` display text directly, while that API intentionally falls back to `personId` if its tenant-scoped name lookup misses. The modal already had the local person list with the correct names but was not using it to normalize the display.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - In the person photo detail `Linked To` list, the current person now shows their display name instead of their ID after upload/link refresh.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (family-data editing for USER role)

- `Change`: Broadened regular `USER` permissions from self-edit/admin-mixed behavior to full family-data editing within accessible family groups. `USER` can now add people, edit people and households, manage relationships/children/spouse-family creation, and manage person/household media from People, Tree, and Media flows. Admin-only areas remain limited to invites, access/security, audit, integrity, and family-group administration. Also removed the relationship builder's dead dependency on the removed `PersonAttributes` table.
- `Type`: Access Control, UX, Bugfix
- `Why`: Root cause was a split access model: APIs allowed only self-edit in some person routes, while most shared family creation/edit flows stayed admin-only in both UI and route guards. That blocked the intended collaborative family-building workflow. A second root cause was the relationship builder still trying to write in-law markers through a removed legacy attribute table, which would break spouse/family flows once those routes were opened to regular users.
- `Files`:
  - `src/lib/auth/permissions.ts`
  - `src/app/people/page.tsx`
  - `src/app/t/[tenantKey]/people/page.tsx`
  - `src/app/people/[personId]/page.tsx`
  - `src/app/t/[tenantKey]/people/[personId]/page.tsx`
  - `src/app/tree/page.tsx`
  - `src/app/t/[tenantKey]/tree/page.tsx`
  - `src/app/media/page.tsx`
  - `src/app/t/[tenantKey]/media/page.tsx`
  - `src/app/api/t/[tenantKey]/people/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/[attributeId]/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/[photoId]/route.ts`
  - `src/app/api/t/[tenantKey]/households/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/children/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/link/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/[photoId]/route.ts`
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
  - `src/app/api/t/[tenantKey]/attributes/route.ts`
  - `src/app/api/attributes/route.ts`
  - `src/app/api/attributes/[attributeId]/route.ts`
  - `src/app/api/people/[personId]/route.ts`
  - `src/lib/ai/help-guide.ts`
- `Data Changes`: No schema change in this release entry.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Family-data write routes now require tenant access instead of admin role, while admin-only routes remain on `requireTenantAdmin`.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Added 2026-03-10 decision for family-group data editing permissions.

## 2026-03-10 (remove obsolete household media and legacy-local integrity paths)

- `Change`: Removed the obsolete household-gallery compatibility model from active runtime/search/delete/integrity handling, dropped its repo schema/table mapping, removed integrity/UI reporting for retired legacy-local cleanup rows, and cleaned several confirmed unused locals/imports.
- `Type`: API | Data | Schema
- `Why`: Root cause was active runtime and integrity code still encoding retired designs: household media still had a second compatibility model, and integrity/admin UI still surfaced old legacy-local cleanup concepts even though local auth now runs on `UserAccess`. Those paths increased diagnosis noise and kept the repo aligned to models the app no longer uses.
- `Files`:
  - `src/app/api/t/[tenantKey]/photos/search/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/[photoId]/route.ts`
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
  - `src/components/SettingsClient.tsx`
  - `src/lib/oci/tables.ts`
  - `src/lib/data/store.ts`
  - `src/lib/auth/local-users.ts`
  - `src/lib/media/attach-orchestrator.ts`
  - `src/components/PersonEditModal.tsx`
  - `src/app/api/admin/debug/drive-folder/route.ts`
  - `oci-schema.sql`
  - `docs/data-schema.md`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: No data migration. Existing obsolete household-gallery rows are now ignored by runtime and may be discarded; current runtime uses `MediaLinks` plus `Households.wedding_photo_file_id`.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Repo search returns no active runtime/integrity/UI references to the removed household-gallery compatibility model or the retired legacy-local cleanup summary fields.
  - Media Library search and household media delete still operate through canonical `MediaLinks`.
  - Integrity repair no longer reports or repairs the retired legacy-local cleanup rows, and orphan-media integrity no longer depends on the removed household-gallery compatibility model.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: Added 2026-03-10 decision clarifying household media uses only `MediaAssets` + `MediaLinks`, while `wedding_photo_file_id` remains the direct household avatar pointer.

## 2026-03-10 (grounded AI help assistant)

- `Change`: Added a tenant-scoped AI Help assistant backed by the OpenAI API, grounded on a curated local product guide, exposed it on new Help pages and header/home navigation, and documented the optional OpenAI environment configuration.
- `Type`: UI | API | Infra
- `Why`: Root cause was that the app had no user-facing help path and no server-side AI integration, so there was no way to answer "how do I use this app?" questions inside the product. The first implementation also needed to avoid inventing features, keep the API key off the client, and stay within current app behavior only.
- `Files`:
  - `src/lib/ai/openai.ts`
  - `src/lib/ai/help-guide.ts`
  - `src/lib/ai/help.ts`
  - `src/app/api/t/[tenantKey]/ai/help/route.ts`
  - `src/components/help/HelpAssistantClient.tsx`
  - `src/components/HeaderNav.tsx`
  - `src/app/help/page.tsx`
  - `src/app/t/[tenantKey]/help/page.tsx`
  - `src/app/page.tsx`
  - `src/app/t/[tenantKey]/page.tsx`
  - `src/app/globals.css`
  - `src/app/api/health/route.ts`
  - `README.md`
  - `docs/deploy-runbook.md`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Signed-in users can open `Help` from the header or home tiles.
  - `POST /api/t/[tenantKey]/ai/help` returns a grounded answer when `OPENAI_API_KEY` is configured, and returns `503 ai_help_unavailable` when it is not.
  - The Help client no longer sends its static intro text to the model and keeps only the most recent request history within the route limit.
  - `GET /api/health` reports `OPENAI_API_KEY` boolean for deploy verification.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: Added 2026-03-10 decision for grounded server-side AI Help.

## 2026-03-10 (deterministic role-aware AI help guardrails)

- `Change`: Added deterministic non-admin guardrails for admin-only AI Help topics so invite, audit, access-management, integrity/import, and family-group admin questions return fixed "ask your admin" guidance instead of relying only on the model prompt.
- `Type`: API | Reliability
- `Why`: Root cause was that AI Help was only role-aware inside the prompt. That made non-admin responses likely to be correct, but not guaranteed, for admin-only tasks like invites and audit.
- `Files`:
  - `src/lib/ai/help.ts`
  - `src/lib/ai/help-guide.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - A non-admin asking about invites receives deterministic admin-only guidance without depending on model inference.
  - A non-admin asking about audit/access-management topics receives deterministic admin-only guidance.
  - Admin users still receive normal grounded AI answers for the same topics.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (tenant audit capability + login/change coverage)

- `Change`: Added a tenant-scoped audit API and Settings audit viewer, expanded audit coverage across local-user admin actions plus active attribute/media writes, and started persisting `last_login_at` on user-access records so admins can see recent login activity per user.
- `Type`: UI | API | Schema
- `Why`: Root cause was incomplete audit architecture. The app already wrote some audit rows, but coverage was uneven, there was no read API or audit UI, failed local logins were not recorded, and there was no persistent last-login field for quick operational visibility.
- `Files`:
  - `src/app/api/t/[tenantKey]/audit/route.ts`
  - `src/app/api/t/[tenantKey]/admin-snapshot/route.ts`
  - `src/app/api/t/[tenantKey]/local-users/route.ts`
  - `src/app/api/t/[tenantKey]/local-users/[username]/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/[attributeId]/route.ts`
  - `src/app/api/attributes/route.ts`
  - `src/app/api/attributes/[attributeId]/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/[photoId]/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/link/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/[photoId]/route.ts`
  - `src/components/SettingsClient.tsx`
  - `src/lib/audit/log.ts`
  - `src/lib/auth/local-users.ts`
  - `src/lib/auth/options.ts`
  - `src/lib/data/store.ts`
  - `src/lib/data/runtime.ts`
  - `src/lib/google/types.ts`
  - `src/lib/oci/tables.ts`
  - `oci-schema.sql`
  - `docs/data-schema.md`
- `Data Changes`: Adds `user_access.last_login_at` compatibility/bootstrap support and begins writing new values on successful logins. Existing historical audit rows remain unchanged.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Settings -> Users & Access -> Audit loads recent tenant-scoped events and supports user/date/action filters.
  - Successful Google and local logins write audit rows; failed local logins also write failure rows.
  - Attribute/media create/update/delete flows write audit rows.
  - Manage User modal shows `Last Successful Login` when present.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (account modal install app action)

- `Change`: Added an `Install App` action to the account modal opened from the user-avatar icon, reusing PWA install prompt behavior and showing iPhone/iPad Add-to-Home-Screen guidance when native prompt support is unavailable.
- `Type`: UI
- `Why`: Root cause was install-flow discoverability. Install support existed on the invite page only, so signed-in users who skipped install during onboarding had no persistent in-app place to install the PWA later.
- `Files`:
  - `src/components/UserMenu.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Opening the user-avatar modal shows `Install App` when the app is not already installed and the device/browser can use the prompt or needs iOS install guidance.
  - Clicking `Install App` opens the browser install prompt when available, or shows iOS Add-to-Home-Screen instructions.
  - Once installed in supported browsers, the modal no longer shows the install action and instead indicates the app is installed on this device.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (media wizard UX refinement + video/audio support)

- `Change`: Refined the shared media attach wizard so source selection uses direct icon cards, replaced the ambiguous raw file input with explicit picker actions, and extended the shared attach flow from image-only to support video and audio alongside photos.
- `Type`: UI, API
- `Why`: Root cause was that the wizard still reflected an image-only MVP. The first step relied on generic tab buttons plus a separate `Continue`, the select step relied on the browser's default file input chrome (`Choose Files / No file chosen`), and the shared attach pipeline hard-filtered uploads and library results down to images even though the upload routes and media library already understood video/audio.
- `Files`:
  - `src/components/media/MediaAttachWizard.tsx`
  - `src/lib/media/attach-orchestrator.ts`
  - `src/lib/media/attach-contracts.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Wizard source step shows direct icon cards for `Device Files`, `Camera`, and `Media Library`.
  - Device-file selection uses explicit CTA buttons instead of the browser's default `Choose Files` control.
  - Person, household, attribute, and library wizard flows accept photos, videos, and audio where supported by the selected source.
  - Selected-item previews and library labels correctly distinguish image, video, and audio items.
  - Local `npm run build -- --no-lint` still fails only on the pre-existing Windows `spawn EPERM` environment issue.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (manage-user modal invite tab)

- `Change`: Moved person-specific invite creation into the `Manage User` flow by replacing the inline user-directory expansion with a modal that has `Manage User` and `Invite` tabs, and removed the standalone `Invites` subtab from `Users & Access`.
- `Type`: UI
- `Why`: Root cause was UI fragmentation after the initial invite rollout. Invites are person-specific actions, but the settings screen split them into a separate admin subtab while `Manage User` stayed on an inline row expander, forcing admins to switch context to do related work for the same person.
- `Files`:
  - `src/components/SettingsClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - `Users & Access > User Directory > Manage User` opens a modal instead of expanding the table row.
  - The modal has `Manage User` and `Invite` tabs.
  - Invite creation works from the `Invite` tab for the currently selected person without reselecting that person.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (person-bound invite flow with manual-share onboarding)

- `Change`: Added a person-bound invite system with OCI-backed invite records, admin invite generation in Settings, a public `/invite/[token]` onboarding page, Google/local acceptance paths, and install/open-app guidance on the invite page.
- `Type`: UI, API, Schema
- `Why`: Root cause was missing onboarding infrastructure. Existing access setup required admins to hand-create Google/local login rows, which made inviting an existing person into the app manual, inconsistent, and hard to distribute before outbound email was available.
- `Files`:
  - `src/lib/oci/tables.ts`
  - `src/lib/invite/types.ts`
  - `src/lib/invite/store.ts`
  - `src/app/api/t/[tenantKey]/invites/route.ts`
  - `src/app/api/invite/[token]/route.ts`
  - `src/app/invite/[token]/page.tsx`
  - `src/components/InviteAcceptClient.tsx`
  - `src/components/SettingsClient.tsx`
  - `oci-schema.sql`
  - `docs/data-schema.md`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: Adds OCI `invites` table (`invite_id`, `person_id`, `invite_email`, `auth_mode`, `family_groups_json`, `token_hash`, acceptance timestamps/identity fields). Google/either invites provision `UserAccess`/`UserFamilyGroups` for the invited email at invite creation; local setup is completed from the invite page.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Admin > Users & Access > Invites creates a shareable link/message for a person already in the selected family group.
  - Opening the invite link shows Google and/or local setup according to the invite auth mode.
  - Google invite acceptance returns to the same invite page and marks the invite accepted.
  - Local invite acceptance creates credentials, signs the user in, and returns to the invite page with install/open-app actions.
- `Rollback Notes`: Revert this change and redeploy. Existing invite rows can remain unused or be deleted after rollback.
- `Design Decision Change`: Added 2026-03-10 decision for person-bound invite onboarding.

## 2026-03-10 (OCI-only repo cleanup)

- `Change`: Removed the remaining legacy-backend files, routes, scripts, and documentation references from the repo; renamed the OCI data seam from `tab` terminology to `table` terminology; and deleted the last no-op compatibility helper.
- `Type`: Infra, Docs
- `Why`: Root cause was incomplete cleanup after the OCI cutover. Even after runtime traffic was OCI-only, the repo still carried deleted-backend file references, migration tooling names, and sheet-shaped table abstractions that made search, diagnosis, and future development noisier than necessary.
- `Files`:
  - `src/lib/data/store.ts`
  - `src/lib/data/runtime.ts`
  - `src/lib/oci/tables.ts`
  - `src/app/api/tables/route.ts`
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
  - `src/app/api/t/[tenantKey]/people/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/route.ts`
  - `docs/change-summary.md`
  - `changeHistory.md`
  - `docs/deploy-runbook.md`
  - `docs/qa-matrix.md`
  - `docs/runbook-crash-diagnosis.md`
  - `docs/data-schema.md`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: None.
- `Verify`:
  - `rg -l -i 'sheet|workbook|spreadsheet' -g '!node_modules' -g '!.next'` returns no matches.
  - `rg -n '\b[A-Z_]+_TAB\b|\blistTabs\b|\blistOciTabs\b|\btabName\b|\bresolveTab\b' src docs README.md changeHistory.md designchoices.md TODO.md AGENTS.md` returns no matches.
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - `npm run build -- --no-lint` still fails locally with the pre-existing Windows environment error `spawn EPERM`.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (OCI-only runtime boundary cleanup)

- `Change`: Added a neutral runtime data module, moved active routes/pages/libs off the deleted legacy adapter, removed runtime backend-mode branches from active media/attribute/household flows, and removed the deleted backend env dependency from OCI runtime.
- `Type`: API, Infra
- `Why`: Root cause was architectural drift after the OCI cutover: active app code still imported legacy-named modules and still carried mode-switch branches that implied both backends were supported at runtime. That slowed diagnosis, kept dead paths alive, and preserved unnecessary runtime dependency on deleted-backend configuration.
- `Files`:
  - `src/lib/data/runtime.ts`
  - `src/lib/env.ts`
  - `src/lib/google/family.ts`
  - `src/lib/attributes/store.ts`
  - `src/lib/attributes/event-definitions.ts`
  - `src/app/api/t/[tenantKey]/photos/search/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/[photoId]/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/[attributeId]/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/link/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/[photoId]/route.ts`
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
  - `README.md`
  - `docs/data-schema.md`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: No schema change. Runtime reads/writes now assume OCI as the only supported persistence backend.
- `Verify`:
  - `npm run lint` passes.
  - Runtime backend-mode branching is removed from active app flows.
  - Active runtime no longer requires the deleted backend env var to boot in OCI mode.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: OCI is now the only supported runtime persistence backend.

## 2026-03-10 (OCI-only runtime helper cleanup for scaffold/access flows)

- `Change`: Removed the last legacy runtime helper path, made family-group scaffold creation write `FamilyConfig` directly in OCI mode, and moved tenant user-access upsert onto dedicated OCI table writes instead of legacy-backend mutations.
- `Type`: API, Infra
- `Why`: Root cause was incomplete backend cutover: OCI was the intended runtime source of truth, but several active helper paths still instantiated legacy-backend behavior for schema scaffolding and access writes. That kept unsupported dual-backend logic in production code and risked runtime failures when deleted-backend credentials were absent.
- `Files`:
  - `src/lib/data/store.ts`
  - `src/lib/oci/tables.ts`
- `Data Changes`: No schema change. Runtime writes for family config and user access now persist directly to OCI tables instead of relying on legacy-backend branches.
- `Verify`:
  - `npm run lint` passes.
  - Family-group scaffold paths no longer require the deleted backend helper path.
  - Tenant access upsert now writes `user_family_groups` and `user_access` in OCI mode.
  - `npm run build -- --no-lint` still fails on an existing `/games` prerender `workUnitAsyncStorage` invariant after compile, with separate path-casing warnings (`C:\Users\...` vs `C:\users\...`).
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-10 (deploy lint follow-up for OCI helper)

- `Change`: Fixed a deploy-blocking lint error in the new OCI tenant-access helper by changing a non-reassigned variable to `const`.
- `Type`: API, Infra
- `Why`: Root cause was a `prefer-const` violation in the newly added OCI upsert path, which caused Vercel `next build` to fail during lint/type validation.
- `Files`:
  - `src/lib/oci/tables.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` no longer fails on the `prefer-const` error in `src/lib/oci/tables.ts`.
- `Rollback Notes`: Revert this change and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (media-tab one-family default + wizard skip/duplicate decision UX)

- `Change`: Defaulted Media tab person upload/link operations to family-group scope (`one_family`) and current family-group key, added per-image skip (`Do Not Import`), enlarged selection thumbnails, moved `Caption/Title` and `Date` onto one row, renamed `Notes` to `Story/Notes`, and added explicit duplicate decision workflow (`Duplicate` vs `Not Duplicate`) with side-by-side image comparison.
- `Type`: UI, API
- `Why`: Root cause was Media tab person links defaulting to broad share scope and lacking explicit import controls for duplicate candidates. Users needed clear per-item decisions (skip/import/duplicate) with better visual context.
- `Files`:
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/components/MediaLibraryClient.tsx`
  - `src/components/media/MediaAttachWizard.tsx`
  - `src/lib/media/attach-contracts.ts`
  - `src/lib/media/attach-orchestrator.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - Media-tab person link/create requests persist with `share_scope=one_family` and `share_family_group_key=<active family group>`.
  - Wizard allows skipping an image and skipped items are not imported.
  - Duplicate candidates require an explicit decision before save.
  - Choosing `Duplicate` does not upload a new file and links/details are applied against existing media.
  - Per-item editor shows larger thumbnails, `Caption/Title + Date` on one row, and `Story/Notes` label.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (library item link-load speed + wizard step-state/preview stability)

- `Change`: Optimized Media Library item editor open flow by instant local association prefill plus lightweight background refresh (`includeDrive=0`, lower limit), and fixed wizard step UX issues by clearing stale status on transitions, adding explicit Yes/No selection feedback, and preventing blob preview URLs from being revoked during normal item edits/navigation.
- `Type`: UI
- `Why`: Root cause of slow editor open was heavy link-refresh fetch using `includeDrive=1` on open. Root cause of confusing wizard behavior was stale status text leaking across steps and over-aggressive blob URL cleanup causing previews to disappear when revisiting items.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
  - `src/components/media/MediaAttachWizard.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - Opening an existing library item shows links quickly (prefilled) and then refreshes.
  - Grouping step shows clear Yes/No selection state and no stale "Select Yes or No" text on shared metadata step.
  - Multi-item per-image previews remain visible when navigating back and forth between items.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (person attribute insert fix for OCI NOT NULL + wizard target guard)

- `Change`: Fixed person attribute create route to include canonical `entity_type` and `entity_id` fields on attribute insert, and added wizard pre-save validation to block saving items that have no person/household targets.
- `Type`: API, UI
- `Why`: Root cause of `ORA-01400` was person-attribute inserts missing `entity_type` for OCI `Attributes` rows. Root cause of repeated "No attachment target selected" failures was wizard save allowing items with zero targets.
- `Files`:
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/route.ts`
  - `src/components/media/MediaAttachWizard.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - Saving wizard attachments to people no longer throws `ORA-01400 ... ATTRIBUTES.ENTITY_TYPE`.
  - Wizard save is blocked until every selected image has at least one person or household target.
  - Wizard jumps to the first invalid item and shows target-required status message.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (wizard duplicate confirmation + stronger multi-item navigation)

- `Change`: Added checksum-based duplicate detection for wizard image uploads, duplicate confirmation UI with side-by-side selected vs existing library image previews, and clearer multi-item per-image navigation in the wizard item-detail step.
- `Type`: UI
- `Why`: Root cause was loss of duplicate-check behavior during Media Library -> shared wizard migration, plus weak per-item navigation cues that made multi-image captioning/editing appear stuck on the first image.
- `Files`:
  - `src/components/media/MediaAttachWizard.tsx`
  - `src/lib/media/attach-orchestrator.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - Selecting duplicate images shows duplicate detection status in selection list.
  - Per-item view shows side-by-side selected/existing duplicate previews when a duplicate is detected.
  - Duplicate items are handled as link-only (no re-upload).
  - Multi-item step shows explicit item navigation controls and supports moving between all selected images.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (shared media attach wizard MVP foundation + Media Library integration)

- `Change`: Added a shared image-only media attach wizard and shared attach orchestrator/contract layer, then integrated Media Library upload flow to launch the wizard instead of maintaining duplicated upload/link UI logic.
- `Type`: UI, API
- `Why`: Root cause was duplicated media attach logic across screens with drift risk in request payloads and behavior. This centralizes orchestration while preserving existing backend contracts and person attribute-link semantics.
- `Files`:
  - `src/lib/media/attach-contracts.ts`
  - `src/lib/media/attach-orchestrator.ts`
  - `src/lib/media/attach-orchestrator.test.ts`
  - `src/components/media/MediaAttachWizard.tsx`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - Media Library `Add Media` opens shared wizard.
  - Wizard supports image device upload, camera capture input, and existing library linking.
  - Save result status includes `createdLinks`, `createdAttributes`, `skipped`, and `failures`.
  - Person linking still uses attribute creation semantics (`POST /people/:personId/attributes`).
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (admin-managed attribute event definitions)

- `Change`: Added family-group admin management for Attribute event definitions (categories + types + detail labels + date behavior), stored in `FamilyConfig.attribute_event_definitions_json`, and wired Add Attribute modal to use those definitions at runtime with safe defaults fallback.
- `Type`: UI, API, Schema
- `Why`: Event picklists and field labels needed to be configurable by admins without repeated code changes while keeping existing attribute save contracts.
- `Files`:
  - `src/app/api/t/[tenantKey]/attribute-definitions/route.ts`
  - `src/lib/attributes/event-definitions.ts`
  - `src/lib/attributes/event-definitions-types.ts`
  - `src/components/AttributeDefinitionsAdmin.tsx`
  - `src/components/SettingsClient.tsx`
  - `src/components/AttributesModal.tsx`
  - `src/lib/oci/tables.ts`
  - `docs/data-schema.md`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: Adds `attribute_event_definitions_json` compatibility column to OCI `family_config`; legacy store `FamilyConfig/TenantConfig` header is extended on demand.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Admin > Attribute Types tab loads/saves definitions for selected family group.
  - Add Attribute event form loads updated Type/Type Category options and detail label from definitions.
  - End Date field visibility follows selected type configuration (`dateMode` / `askEndDate`).
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: Added 2026-03-07 decision for admin-managed event metadata.

## 2026-03-07 (household info 4-panel layout + married date spouse sync)

- `Change`: Redesigned Household Edit `Info` tab into a 4-panel fixed layout (`Marriage`, `Attributes`, `Address`, `Household Notes`), added a `Married Date` field under spouse tiles, and wired household save to sync a `family_relationship/married` attribute date for both spouses.
- `Type`: UI, API, Data
- `Why`: Household info flow needed to match the person fixed-panel structure and capture marriage date once while keeping spouse life-event data in sync.
- `Files`:
  - `src/components/HouseholdEditModal.tsx`
  - `src/app/api/t/[tenantKey]/households/[householdId]/route.ts`
- `Data Changes`: Extends household write/read shape with `married_date` column compatibility and creates/updates/removes spouse marriage attributes in `Attributes` (marked with a household sync note marker).
- `Verify`:
  - Open Household Edit > `Info` and confirm 4 sections render in two columns on desktop.
  - Husband/Wife tiles remain clickable.
  - `Married Date` shows under spouse tiles and persists after save/reload.
  - Saving household with a married date creates/updates both spouse `married` attributes; clearing married date removes only synced spouse marriage attributes for that household marker.
  - `npm run build -- --no-lint` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (household attributes panel flow alignment + OCI household address persistence fix)

- `Change`: Replaced Household Info upper-right `Attributes` panel from `Manage Attributes` summary UI to the same chip-driven add/view modal flow used in person fixed panel (`AttributesModal` in add/edit mode). Fixed household address persistence by extending OCI Households column mapping/compatibility to include `married_date`, `address`, `city`, `state`, and `zip`.
- `Type`: UI, API, Data
- `Why`: Root cause 1 was OCI payload normalization dropping address fields because Households headers in OCI mapping did not include those columns. Root cause 2 was using `AttributeSummarySection` (legacy manage flow) instead of the person fixed-panel attribute modal pattern requested for household attributes.
- `Files`:
  - `src/components/HouseholdEditModal.tsx`
  - `src/lib/oci/tables.ts`
- `Data Changes`: Adds OCI compatibility `ALTER TABLE households ADD (...)` checks for `married_date/address/city/state/zip` when missing.
- `Verify`:
  - In Household Info, upper-right section shows attribute chips with Ascending/Descending sort and `Add Attribute`.
  - Clicking a chip opens the same add/edit attribute modal flow used by person fixed panel.
  - Editing household address/city/state/zip and saving persists and reloads correctly in OCI-backed env.
  - `npm run build -- --no-lint` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (household load performance + ORA-14411 save hardening)

- `Change`: Deferred household photo-link lookup fetches (`people` + `households`) until the `Pictures` tab is opened, instead of fetching on every household modal open. Hardened OCI household compatibility DDL by retrying transient DDL-concurrency errors (`ORA-14411` / `ORA-00054`) during column-add checks.
- `Type`: UI, API
- `Why`: Root cause of slow load was eager non-critical lookup fetches during initial modal open. Root cause of intermittent save failure was concurrent runtime `ALTER TABLE` compatibility checks in OCI under serverless parallel requests.
- `Files`:
  - `src/components/HouseholdEditModal.tsx`
  - `src/lib/oci/tables.ts`
- `Data Changes`: None to data semantics; runtime compatibility checks remain additive-only.
- `Verify`:
  - Opening household Info tab is faster (no immediate link-option list fetches).
  - First open of Pictures tab still loads link options correctly.
  - Household save no longer fails with `ORA-14411` under normal concurrent access.
  - `npm run build -- --no-lint` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (global household profile values across family groups)

- `Change`: Switched household profile reads from family-group row scope to canonical household-id scope, with duplicate-row merge on read for `label/notes/address/city/state/zip` values. Updated tenant household list and family-tree household loading to filter visibility by people membership in the active family group rather than `Households.family_group_key`.
- `Type`: API, Data
- `Why`: Household profile fields (wedding date/address/etc.) were diverging between family groups because household rows could be family-scoped/duplicated; users expect one shared household profile across groups.
- `Files`:
  - `src/lib/google/family.ts`
  - `src/app/api/t/[tenantKey]/households/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/route.ts`
- `Data Changes`: No destructive migration in this change; duplicate `household_id` rows are merged logically at read time.
- `Verify`:
  - Edit household profile in family group A and save.
  - Switch to family group B (where the same spouses are visible).
  - Household profile values appear consistently.
  - Tenant household list shows only households whose spouses are in active family membership.
  - `npm run build -- --no-lint` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (family view headshot preference + admin-defined attribute category colors)

- `Change`: Family tree data loader now prefers each person’s primary photo attribute over `People.photo_file_id` fallback so family views show real headshots whenever available. Added `categoryColor` to admin-managed attribute event category definitions and surfaced those colors on person/household/attributes chips.
- `Type`: UI, API
- `Why`: Family views were showing fallback avatars even when headshots existed in attributes. Attribute chips needed visual category cues configured by admin (for example Education in light blue).
- `Files`:
  - `src/lib/tree/load-tree-page-data.ts`
  - `src/lib/attributes/event-definitions-types.ts`
  - `src/lib/attributes/event-definitions.ts`
  - `src/app/api/t/[tenantKey]/attribute-definitions/route.ts`
  - `src/components/AttributeDefinitionsAdmin.tsx`
  - `src/components/AttributesModal.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
- `Data Changes`: Existing definitions without `categoryColor` remain valid and are normalized with fallback colors.
- `Verify`:
  - Tree/family views show person headshots when a primary photo attribute exists.
  - Admin > Attribute Event Definitions allows selecting category colors.
  - Person About timeline chips, Household attribute chips, and Attributes modal chips display category tint colors.
  - `npm run build -- --no-lint` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (person fixed panel main events copy + married summary details)

- `Change`: Updated Person fixed panel `About` > `Life Events` copy so `Schools Attended` and `Major Accomplishments and Events` display `coming`. Enhanced `Married` row to show spouse name plus wedding date and computed years married when a married attribute date exists.
- `Type`: UI
- `Why`: Requested content adjustments for contact/fixed-panel summary and clearer marriage snapshot details.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Person fixed panel shows `Schools Attended: coming`.
  - Person fixed panel shows `Major Accomplishments and Events: coming`.
  - `Married` shows `Name, Date, X years married` when marriage date exists; otherwise shows available fields/fallback.
  - `npm run build -- --no-lint` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (attribute definitions UX polish + Next themeColor warning fix)

- `Change`: Reorganized Attribute Types admin screen into a cleaner two-pane editor (category list + selected category detail/types grid, sticky action bar, validation hints) and moved `themeColor` from `metadata` to `viewport` export in root layout for Next.js 15 compliance.
- `Type`: UI, Infra
- `Why`: Admin event-definition editor was functionally correct but hard to manage at scale; Next.js warned that `themeColor` in metadata is unsupported.
- `Files`:
  - `src/components/AttributeDefinitionsAdmin.tsx`
  - `src/app/layout.tsx`
- `Data Changes`: None.
- `Verify`:
  - Attribute Types tab supports category selection + focused type editing with save/discard workflow.
  - `npm run lint` passes.
  - `npm run build` passes.
  - Build output no longer includes `Unsupported metadata themeColor` warnings.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (attribute type-category master/detail editor flow)

- `Change`: Updated the Attribute Types admin right pane to a master/detail flow: type category list box for the selected attribute type, and an edit box below for the selected type category (detail label, date mode, ask end date, enabled, sort order).
- `Type`: UI
- `Why`: Reduce editing complexity and match requested workflow (select type category first, then edit focused fields).
- `Files`:
  - `src/components/AttributeDefinitionsAdmin.tsx`
- `Data Changes`: None.
- `Verify`:
  - Select an attribute type in left pane.
  - Type categories appear in list box on right.
  - Selecting one opens editable fields below.
  - Save persists as before.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (attribute definitions button placement refinement)

- `Change`: Moved `Add Category` into the left category panel below search, and placed `Add Type` beside `Delete Type Category` in the selected type editor.
- `Type`: UI
- `Why`: Align action placement with the editing context and requested workflow.
- `Files`:
  - `src/components/AttributeDefinitionsAdmin.tsx`
- `Data Changes`: None.
- `Verify`:
  - Left pane shows `Add Category` below search/list.
  - Selected type editor shows `Add Type` next to `Delete Type Category`.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (category editor row compaction)

- `Change`: Compacted selected category editor top row so `Category Label`, `Sort`, and `Description` display in one row with tighter field widths.
- `Type`: UI
- `Why`: Keep the category edit surface concise and reduce vertical wrapping.
- `Files`:
  - `src/components/AttributeDefinitionsAdmin.tsx`
- `Data Changes`: None.
- `Verify`:
  - In selected category editor, `Category Label`, `Sort`, and `Description` render on a single row.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (person About stories default + timeline chips sorting)

- `Change`: In person fixed panel About tab, Stories now launches the shared attribute modal with default event type category `Story`; Timeline now renders all person attributes as chips and supports ascending/descending sort.
- `Type`: UI
- `Why`: Align Stories entry with requested default flow and make Timeline more scan-friendly with explicit sort control.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/AttributesModal.tsx`
  - `src/lib/attributes/event-definitions.ts`
- `Data Changes`: None.
- `Verify`:
  - Clicking Stories add opens attribute modal preselected to life_event/story.
  - Timeline shows chips for person attributes and supports Ascending/Descending toggle.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-07 (suppress dependency DEP0169 url.parse warning)

- `Change`: Added server instrumentation that filters only `DEP0169` deprecation warnings (`url.parse()` legacy warning) emitted by dependency code during runtime.
- `Type`: Infra
- `Why`: Root cause is dependency usage (`next-auth -> openid-client@5.7.1`, plus Next internals) of legacy `url.parse()`, not application code.
- `Files`:
  - `src/instrumentation.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Runtime logs no longer include `(node:*) [DEP0169] ... url.parse()` for dependency paths.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-06 (family relationship safety guard + in-law parent visibility rule)

- `Change`: Hardened Family section persistence to prevent accidental relationship/household deletion by preserving selected spouse values in dropdowns, removing UI auto-clear behavior, tracking explicit family edits, and only invoking relationship prune/update when family values change (`familyChanged=true`). Added in-law UX rule to hide Mother/Father selectors and show guidance text.
- `Type`: UI, API
- `Why`: Root cause was a regression path where filtered spouse options could clear UI values and save payloads would be interpreted as intentional deletes in relationship builder prune logic.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
- `Data Changes`: None.
- `Verify`:
  - Opening/saving person without family edits does not remove existing spouse/parent relationships.
  - Selected spouse remains visible in dropdown even when normally filtered out.
  - Relationship builder returns `skipped: true` when `familyChanged` is false.
  - In-law people hide Mother/Father dropdowns and show:
    `As an in-law your parents are not visible in this view. To see/Select your parents, change the family group.`
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-06 (things-about chip label safety + click-to-open add form)

- `Change`: Fixed Things About chip text rendering to safely handle non-string/object-backed values (preventing `[object Object]` labels) and restored chip click behavior to open the Things About attribute add form.
- `Type`: UI
- `Why`: Root cause was direct string operations on attribute values that could be objects, plus prior chip behavior change to non-clickable pills.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Things About chips render readable labels (for example `Eyes: Blue`) and never `[object Object]`.
  - Clicking a Things About chip opens the Things About add form.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-06 (remove chip detail modal path + pill chip visual update)

- `Change`: Removed chip click navigation into attribute detail/list modal flow from About tab, so this surface now uses add-attribute flow only; updated Things About chips to non-clickable pill styling with a light background, subtle border, and left icon dot.
- `Type`: UI
- `Why`: Root cause was chip click wiring that opened nested attribute modals (detail panel then parent attributes panel), creating an unwanted two-form experience.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/AttributesModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Clicking a Things About chip does not open attribute detail/list modals.
  - Add Attribute from About tab still opens the add form and returns to fixed person panel on close.
  - Things About chips display as pills with border, light fill, and left icon.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-06 (birthdate timezone fix + inline contact actions)

- `Change`: Fixed person birthdate display off-by-one behavior by parsing date-only strings as local calendar dates, and updated Contact section rows so phone has inline `Call/Text` actions and email has an inline `Email` action on the same line.
- `Type`: UI
- `Why`: Root cause was `new Date("YYYY-MM-DD")` timezone conversion (UTC -> local) shifting displayed date in US timezones; Contact actions were separated from their fields and less direct to use.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/PhoneLinkActions.tsx`
- `Data Changes`: None.
- `Verify`:
  - Birthdate shown in About/Life Events matches the stored calendar date (no one-day shift).
  - In Contact section, phone row shows editable number with `Call`/`Text` actions inline.
  - In Contact section, email row shows editable email with `Email` action inline when value is present.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-06 (things-about chips + click-to-open attribute detail)

- `Change`: Replaced static Things About placeholder/summary text with clickable chips derived from saved descriptor attributes (for example `Eyes: Blue`, `Allergy: Penicillin`) and wired chip clicks to open the existing attribute detail modal for that specific attribute.
- `Type`: UI
- `Why`: Root cause was the About panel rendering aggregated text only, so users could not open/edit/delete individual descriptor attributes directly from Things About.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/AttributesModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Things About section no longer shows the old placeholder summary lines.
  - Saved descriptor attributes render as chips.
  - Clicking a chip opens attribute detail (not add mode) for that record.
  - Detail view still supports media actions, edit/save, delete, and close.
  - Add buttons still open add mode.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-06 (attributes modal row alignment + About section labels/data binding)

- `Change`: Updated the Add Attribute modal layout so `Date Related` is on its own row and `Type` + `Type of ...` render on the same row; updated About tab section labels to `Life Events` / `Add Life Event` / `Add something about [name]`, and wired Things About summary values to live attribute data (including eye color and related physical/hobby descriptors).
- `Type`: UI
- `Why`: Root cause was inherited global responsive grid behavior (`.settings-chip-list`) causing unintended field pairing in the add form, and About section placeholders not reading descriptor attribute rows for display.
- `Files`:
  - `src/components/AttributesModal.tsx`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - In Add Attribute modal, `Date Related` appears alone on one row.
  - `Type` and `Type of ...` appear on the same row.
  - About tab shows `Life Events` heading and `Add Life Event` button.
  - Things About section button reads `Add something about [name]`.
  - Saved descriptor values (for example eye color) appear in Things About health summary.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (click-to-call and click-to-text links for phone fields)

- `Change`: Added reusable phone link parsing/rendering and enabled `tel:` + `sms:` actions anywhere phone values are displayed in person/profile attribute views.
- `Type`: UI
- `Why`: Phone values were plain text only; users could not tap to open dialer or messaging apps directly from profile screens.
- `Files`:
  - `src/lib/phone-links.ts`
  - `src/components/PhoneLinkActions.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/components/ProfileEditor.tsx`
- `Data Changes`: None.
- `Verify`:
  - Person modal header phone value shows `Call` and `Text` actions.
  - Phone-type attributes show `Call` and `Text` actions in both person modal and profile editor.
  - `tel:` launches dialer with target number.
  - `sms:` launches message composer with target number.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (media library selected-links labels and ordering)

- `Change`: Updated Media Library link-selection UX so selected links/chips are shown above search inputs with explicit section labels (`Selected Links` / `Search to Add Links`) across upload modal, library linked-filter controls, and media edit panel.
- `Type`: UI
- `Why`: Improve clarity between already-selected links and typeahead lookup results.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Upload modal shows selected link chips above search with clear labels.
  - Library linked filter shows selected chips above search with clear labels.
  - Edit Photo panel shows selected links section above search-to-add section.
  - `npm run lint` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (media library chip UX + modal upload + linked-photo editor + load performance)

- `Change`: Refined Media Library UX with chip-based typeahead selectors (add via search, remove via `x`) for linked filters and upload targets, moved upload workflow into an `Add Photos` modal, added in-library `Edit Photo` detail panel with linked-to management matching person/household edit flows, and reduced initial load cost by removing duplicate fetch, lowering default load limit, adding optional Drive merge toggle, and adding short-lived API response caching.
- `Type`: UI, API, Performance
- `Why`: Root cause was a combination of heavy initial media-load query behavior and fragmented media-link management UX compared to person/household photo editors.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
  - `src/app/globals.css`
  - `src/app/api/t/[tenantKey]/photos/search/route.ts`
- `Data Changes`: None.
- `Verify`:
  - Media screen shows `Add Photos` button and opens upload modal.
  - Upload targets and linked filters use chip-style typeahead + removable `x` tokens.
  - Media card `Edit Photo` opens detail panel and supports add/remove people/household links.
  - Initial Media load starts at 100 items and does not double-fetch.
  - `Include unlinked Drive files` toggle controls Drive-merge behavior.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (media library family-scope fallback + orphaned media link integrity tools)

- `Change`: Added family-scoped media search enhancements and dedicated orphan-media integrity actions. Media search now supports configurable limits and optional Drive-folder merge mode for media library views; Settings now includes separate `Scan Orphaned Media Links` and `Repair Orphaned Media Links` actions that audit/repair missing OCI `media_assets`/`media_links` rows from existing person/attribute/household references.
- `Type`: UI, API, Data
- `Why`: Root cause was missing family-scoped media link records for some existing files, causing media library omissions even when files existed in Drive and/or legacy references.
- `Files`:
  - `src/app/api/t/[tenantKey]/photos/search/route.ts`
  - `src/lib/google/drive.ts`
  - `src/components/MediaLibraryClient.tsx`
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
  - `src/components/SettingsClient.tsx`
- `Data Changes`:
  - No schema changes.
  - Added optional repair path that can create missing `MediaAssets` and `MediaLinks` rows in OCI mode.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Media page can include family folder files when using Drive-merge query mode.
  - Integrity page exposes orphan-media scan and repair buttons.
  - `repair_orphan_media_links` returns created counts for missing `MediaAssets`/`MediaLinks`.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (spouse family-group propagation + repair backfill)

- `Change`: Fixed spouse add/save flow to propagate spouse membership and household rows into parent-derived family groups, and extended integrity repair to backfill missing spouse family-group/household associations for existing data.
- `Type`: API, Data
- `Why`: Root cause was family-group scoping in spouse builder writes; spouse and household records were only created in the active family group and not propagated to both parents' family groups.
- `Files`:
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
- `Data Changes`:
  - No schema changes.
  - Integrity repair now creates missing `PersonFamilyGroups` and `Households` rows for spouse pairs where parent-derived family-group propagation was missing.
- `Verify`:
  - Add spouse from person modal and confirm spouse + household appear in both parent family groups.
  - Run integrity repair and confirm response includes:
    - `repairedSpouseFamilyMembershipRows`
    - `repairedSpouseHouseholdRows`
    - `skippedSpouseHouseholdConflicts`
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (top-level media library + multi-file attach to people/households)

- `Change`: Added a new top-level `Media` page with a shared library and multi-file upload flow that supports category/date and attaching uploads to multiple people and households using existing media attach endpoints.
- `Type`: UI, API
- `Why`: Users needed a centralized media workspace instead of uploading only from person/household modals.
- `Files`:
  - `src/components/HeaderNav.tsx`
  - `src/app/page.tsx`
  - `src/app/t/[tenantKey]/page.tsx`
  - `src/app/media/page.tsx`
  - `src/app/t/[tenantKey]/media/page.tsx`
  - `src/components/MediaLibraryClient.tsx`
  - `src/app/api/t/[tenantKey]/photos/search/route.ts`
- `Data Changes`: None.
- `Verify`:
  - New `Media` top-level nav item appears and routes to `/media` and `/t/[tenantKey]/media`.
  - Media library list loads existing photo/video/audio items.
  - Multi-file upload succeeds with category/date set.
  - Selected people and households receive links for uploaded files.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (media upload multi-select reliability fix)

- `Change`: Fixed Media Library file picker behavior to support reliable multi-select workflows across repeated picks and added selected-files list management (`Remove` and `Clear all`).
- `Type`: UI
- `Why`: Root cause was file selection UX ambiguity and picker behavior that made it appear multi-select was not working consistently.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Selecting files multiple times appends to selected list.
  - Selecting the same file again does not duplicate entry.
  - Selected file count and list are visible before upload.
  - Per-file `Remove` and `Clear all` work.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (household photo tagging parity + attribute media link management)

- `Change`: Added full household photo-detail link management (search/add/remove linked people and households), enabled linking an existing media file to additional households via new API route, and expanded person media-detail/tagging flow to include attribute media (`photo/video/audio/media`) not just photo rows.
- `Type`: UI, API
- `Why`: Root cause was split edit experiences: person photo detail had tagging tools, while household photo detail and attribute media did not expose the same association-management flow.
- `Files`:
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/link/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/[photoId]/route.ts`
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - In Household -> Pictures -> Photo Detail: can search/add/remove people tags and linked households.
  - In Person -> Attributes -> Media Attributes: `Manage Links` opens shared media-detail flow with tagging tools.
  - Household unlink endpoint accepts either link ID or file ID in OCI mode.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (media attachments: audio/mobile capture + attribute media + OCI search parity)

- `Change`: Expanded media attachments to support image/video/audio uploads across people, households, and attributes with shared validation/metadata handling; added mobile capture-friendly upload inputs; and switched media search to unified OCI media link tables in OCI mode.
- `Type`: UI, API, Data
- `Why`: Root cause was photo-centric media handling (image/video only in parts of UI, no centralized upload validation, no audio capture path, and search still tied to legacy photo rows).
- `Files`:
  - `src/lib/media/upload.ts`
  - `src/lib/media/upload.test.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/[attributeId]/route.ts`
  - `src/app/api/t/[tenantKey]/photos/search/route.ts`
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/ProfileEditor.tsx`
  - `package.json`
- `Data Changes`: None (existing unified media tables reused).
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Person/Household media upload supports image/video/audio from library plus mobile camera/audio capture inputs where browser/device supports `capture`.
  - Person Attributes tab can upload/list/delete media attributes.
  - OCI mode photo search reads `media_links` + `media_assets` instead of legacy-only photo rows.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (unified media schema + one-pass non-destructive migration tooling)

- `Change`: Added unified OCI media tables (`media_assets`, `media_links`), API integration for household/person/attribute photo flows in OCI mode, and one-pass backfill/parity scripts that keep legacy tables intact.
- `Type`: Schema, API, Data, Infra
- `Why`: Photo data was split across multiple legacy tables/columns and did not support a consistent entity-link model for people, households, and attributes.
- `Files`:
  - `oci-schema.sql`
  - `src/lib/oci/tables.ts`
  - `src/lib/media/ids.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/[photoId]/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/[attributeId]/route.ts`
  - `scripts/oci-media-backfill.cjs`
  - `scripts/oci-media-parity.cjs`
  - `package.json`
- `Data Changes`:
  - Added new tables/indexes for unified media model.
  - Added migration script to backfill from legacy photo locations into `media_*`.
  - Kept all legacy tables/columns unchanged for rollback and parity verification.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - `npm run media:migrate:backfill` completes.
  - `npm run media:migrate:parity` reports `Overall parity: PASS`.
- `Rollback Notes`: Revert code deployment and continue using legacy photo tables; no destructive legacy-table writes were performed by this migration.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (tree relationship lines restore: safe fallback on tenant-scoped read)

- `Change`: Restored Tree relationship rendering robustness by adding a safe fallback in relationship reads: if tenant-scoped OCI relationship load fails or returns zero rows, fall back to global relationship rows and rely on existing in-family filtering.
- `Type`: API, Reliability
- `Why`: Relationship lines could disappear in Tree even when OCI relationship data existed because tenant-scoped reads could resolve to an empty result silently.
- `Files`:
  - `src/lib/google/family.ts`
- `Data Changes`: None.
- `Verify`:
  - Tree view shows relationship lines again for affected families.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (family-group switch feedback + spouse save consistency polish)

- `Change`: Added animated loading feedback in the family-group switcher, updated spouse-action labels for clarity, and strengthened spouse/family relationship upsert logic to keep spouse edges consistent with household saves.
- `Type`: UI, API, Performance
- `Why`: Family-group switches needed immediate visual acknowledgment, and spouse save flows needed stronger relationship-row consistency to avoid stale/missing spouse/family edges.
- `Files`:
  - `src/components/TenantSwitcher.tsx`
  - `src/app/globals.css`
  - `src/components/PersonEditModal.tsx`
  - `src/components/ProfileEditor.tsx`
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
  - `.gitignore`
- `Data Changes`: None.
- `Verify`:
  - Family-group dropdown shows animated `Switching family group...` indicator while switch is pending.
  - Spouse action label reads `Add New Person as Spouse` where applicable.
  - Spouse save updates relationship edges (`spouse`/`family`) consistently and preserves expected household linkage.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (OCI navigation latency reduction: tenant-scoped reads + pooled connections)

- `Change`: Reduced server-side latency for people/tree/profile navigation by removing global relationship/attribute scans from hot paths and reusing OCI pooled connections.
- `Type`: API, Performance, Infra
- `Why`: Navigation remained slow because several pages loaded global `relationships` (then filtered in memory), `person_attributes` in OCI mode read the full table, and each data call created a fresh wallet-backed Oracle connection.
- `Files`:
  - `src/app/people/page.tsx`
  - `src/app/t/[tenantKey]/people/page.tsx`
  - `src/app/people/[personId]/page.tsx`
  - `src/app/t/[tenantKey]/people/[personId]/page.tsx`
  - `src/app/api/t/[tenantKey]/tree/route.ts`
  - `src/lib/tree/load-tree-page-data.ts`
  - `legacy OCI transition adapter`
  - `src/lib/oci/tables.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Route transitions between people/tree/profile are materially faster in OCI mode.
  - Family-group switching no longer triggers global relationships/attributes reads for these paths.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (tree/people navigation performance + household render stability)

- `Change`: Optimized OCI read paths for tree/people navigation and stabilized tree household rendering bounds/refit behavior.
- `Type`: API, UI, Performance
- `Why`: Navigation between tree and people could take 10-25 seconds due to broad data loads, and household clusters could clip or fail to redraw correctly after layout/viewport changes.
- `Files`:
  - `src/lib/oci/tables.ts`
  - `src/lib/google/family.ts`
  - `src/lib/tree/load-tree-page-data.ts`
  - `src/components/TreeGraph.tsx`
- `Data Changes`: None.
- `Verify`:
  - Switching between `/tree` and `/people` feels materially faster in OCI mode.
  - Tree household clusters are no longer clipped after layout changes, viewport resize, or tab navigation.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (duplicate lookup + explicit merge repair tool)

- `Change`: Added an explicit duplicate-people merge tool in Settings and API support to merge a selected source person into a selected target person with reference reassignment and dedupe safeguards.
- `Type`: UI, API, Data
- `Why`: Existing integrity auto-repair intentionally only removed low-risk duplicate rows, so many real duplicate cases appeared unchanged. This adds a controlled, operator-selected merge path.
- `Files`:
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
  - `src/components/SettingsClient.tsx`
- `Data Changes`:
  - Merge operation can update/delete rows in:
    - `Relationships`
    - `Households`
    - `PersonAttributes`
    - `ImportantDates`
    - `PersonFamilyGroups`
    - `UserFamilyGroups`
    - `UserAccess`
    - `People` (source row delete)
- `Verify`:
  - Run Integrity Check and confirm duplicate groups appear in UI merge tool.
  - Select duplicate group, source person, and target person.
  - Execute merge and verify source person is removed and references resolve to target.
  - Re-run Integrity Check to confirm duplicate group count decreases.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy. Data rollback requires restoring affected rows from backup/export.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (default household label on new spouse creation)

- `Change`: When creating a new spouse household, default household label now uses wife maiden last name + husband last name + `Family` (format: `<WifeLastName>-<HusbandLastName> Family`).
- `Type`: API, UI
- `Why`: Household rows created from spouse flow had no default label, causing inconsistent naming and extra manual cleanup.
- `Files`:
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
- `Data Changes`: None.
- `Verify`:
  - Create new spouse from person modal.
  - Confirm created household includes default label in expected format.
  - Confirm spouse/household creation flow still succeeds.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (OCI membership write-path fix + targeted spouse/membership data repair)

- `Change`: Fixed OCI mode membership write path so `ensurePersonFamilyGroupMembership` performs OCI-native upsert instead of legacy-path writes. Repaired affected OCI data by inserting missing `person_family_groups` rows and creating missing household for the reported spouse pair.
- `Type`: API, Data
- `Why`: New spouse/person creation could succeed in `people` but fail tenant-scoped visibility and downstream spouse/household flows when membership rows were not written in OCI mode.
- `Files`:
  - `src/lib/oci/tables.ts`
  - `legacy OCI transition adapter`
- `Data Changes`:
  - Inserted missing `person_family_groups` rows for:
    - `p-0be8e91e` -> `snowestes`
    - `p-2201cda3` -> `snowestes`
    - `p-62ae5519` -> `snowestes`
  - Inserted missing spouse household row for:
    - `p-44b30ff9` + `p-2201cda3` in `snowestes`
- `Verify`:
  - `npm run lint` passes.
  - New spouse/person creates now persist tenant membership in OCI mode.
  - Affected people now resolve in tenant-scoped reads and spouse household exists.
- `Rollback Notes`: Revert this commit and redeploy. For data rollback, delete inserted repair rows by IDs.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (Person modal spouse auto-select after create: race-condition fix)

- `Change`: Fixed spouse auto-selection after creating a new spouse from person modal by preventing transient cleanup logic from clearing the newly created spouse ID before options refresh.
- `Type`: UI
- `Why`: Newly created spouse appeared in the list but was not auto-selected due to a timing race between state updates and spouse-options reconciliation.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Create spouse via Add Spouse popout.
  - After create, spouse dropdown is automatically selected to the new person.
  - New spouse remains selected after option list refresh.
  - `npm run lint` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (Person modal spouse flow: remove redundant existing-selector and use create-new popout)

- `Change`: Simplified spouse-add to two paths: existing spouse selection remains only in the Family spouse dropdown, and `Add Spouse` now opens a separate popout modal for `Create New Spouse` only.
- `Type`: UI
- `Why`: Remove redundant existing-person chooser inside Add Spouse and make add-new-person flow clearer and isolated from the main person modal form.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Existing spouse can be selected only via spouse dropdown in Family section.
  - `Add Spouse` opens a popout modal (not inline card).
  - Popout includes only create-new-person fields and actions.
  - Creating spouse still auto-links spouse and creates household.
  - `npm run lint` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (Person modal spouse flow: upfront choice with default create-new)

- `Change`: Refined Add Spouse UI so the first step is an explicit choice between `Create New Person` (default) and `Select Existing Person`, and only the relevant panel is shown for the selected choice.
- `Type`: UI
- `Why`: Keep spouse-add flow consistent and clear across person modal usage; avoid showing the add-person form when the user intends to pick an existing person.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - In person modal Family section, `Add Spouse` opens with `Create New Person` selected by default.
  - Switching to `Select Existing Person` hides new-person fields and shows existing lookup/select only.
  - Switching back to `Create New Person` restores new-person spouse form.
  - `npm run lint` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (Person modal: default new in-law spouse + immediate spouse/household persistence)

- `Change`: Updated person modal spouse flow to default to creating a new spouse (in-law), default spouse gender to opposite of the edited person, and immediately persist spouse relationship + household creation after spouse record creation.
- `Type`: UI, API
- `Why`: Current flow required an extra Save step after spouse creation and defaulted to existing-person mode, making new in-law spouse entry from person modal feel unavailable/incomplete.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Open person modal -> Family -> Add Spouse defaults to `Create New Person`.
  - `in-law` defaults checked.
  - New spouse gender defaults opposite of current person gender.
  - Creating spouse immediately establishes spouse link and household without extra modal Save.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (OCI-only cutover + relational performance optimization for auth/access/people)

- `Change`: Completed OCI-only cutover for remaining direct Google-client routes/functions and moved high-traffic auth/access/people paths to relational OCI queries (DB-side filtering/joining) with supporting indexes.
- `Type`: API, Data, Schema, Infra
- `Why`: Remove residual legacy-backend runtime dependency and eliminate full-table app-side scans that added OCI latency under auth/session and tenant-access workflows.
- `Files`:
  - `src/lib/oci/tables.ts`
  - `legacy OCI transition adapter`
  - `src/app/api/t/[tenantKey]/admin-snapshot/route.ts`
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
  - `src/app/api/family-groups/delete/route.ts`
  - `legacy admin CRUD smoke route`
  - `oci-schema.sql`
- `Data Changes`:
  - Added `audit_log` table DDL for OCI audit persistence.
  - Added OCI indexes:
    - `ix_user_family_groups_email`
    - `ix_user_family_groups_person`
    - `ix_user_family_groups_family`
    - `ix_user_access_person`
    - `ix_user_access_username`
    - `ix_person_family_groups_family`
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Auth/session callbacks no longer rely on full-table in-memory filtering for OCI mode.
  - Admin snapshot/integrity/family-delete routes no longer require direct legacy source store client usage.
- `Rollback Notes`: Revert this commit and redeploy; OCI mode can be disabled by unsetting `OCI-only runtime mode`.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (OCI parity verifier + OCI-backed table CRUD seam for cutover)

- `Change`: Added a legacy-source-vs-OCI parity verifier and introduced an OCI-backed table CRUD seam in `legacy OCI transition adapter` (enabled by `OCI-only runtime mode`) so existing route imports can switch storage backend without route-by-route rewrites. Added runtime wallet-file loading from `OCI_WALLET_FILES_JSON` for server deployments where local `TNS_ADMIN` paths are not available.
- `Type`: Infra, Data, API
- `Why`: Accelerate clean cutover by preserving current access-layer interface while replacing storage internals and adding objective migration parity checks.
- `Files`:
  - `oci-verify-parity.cjs`
  - `legacy OCI migration runner`
  - `src/lib/oci/tables.ts`
  - `legacy OCI transition adapter`
  - `src/types/oracledb.d.ts`
  - `tsconfig.json`
  - `package.json`
- `Data Changes`:
  - Reloaded OCI data with boolean normalization aligned to legacy-source semantics (`TRUE`/`FALSE`).
  - Revalidated parity after reload.
- `Verify`:
  - `npm run db:migrate:load` passes.
  - `npm run db:parity` returns `Overall parity: PASS`.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and keep `runtime backend mode flag` unset (legacy path remains active by default).
- `Design Decision Change`: No design decision change.

## 2026-03-04 (OCI schema + OCI transition migration tooling and first load)

- `Change`: Added OCI schema bootstrap SQL and a migration runner to move legacy source tables into OCI, including dry-run validation, load mode with truncate, and source/target row-count reporting.
- `Type`: Infra, Data, Schema
- `Why`: Establish an executable migration path from legacy-source-backed storage to OCI with evidence-driven validation before app cutover.
- `Files`:
  - `oci-schema.sql`
  - `legacy OCI migration runner`
  - `package.json`
- `Data Changes`:
  - Fixed 3 `UserFamilyGroups` rows in the legacy source store where `user_email` was blank by generating temporary values in format `firstname.lastname.TEMP@TEMP.org`.
  - Loaded OCI target tables from legacy store after remediation.
- `Verify`:
  - `npm run db:migrate:dry-run` passes and reports source counts.
  - `npm run db:migrate:load` passes and reports target counts matching source counts:
    - `people=11`
    - `person_family_groups=15`
    - `relationships=14`
    - `households=3`
    - `user_access=4`
    - `user_family_groups=10`
    - `family_config=2`
    - `family_security_policy=1`
    - `person_attributes=16`
    - `important_dates=0`
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit. For data remediation/load rollback, restore affected Google Sheet rows and truncate/reload OCI tables from known-good snapshot.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (OCI DB preflight gate for repo runtime readiness)

- `Change`: Added a repeatable OCI connection preflight command (`npm run db:preflight`) that validates required OCI env vars and performs a wallet/TNS-backed Oracle connection + `dual` query.
- `Type`: Infra, Ops
- `Why`: Confirm OCI database readiness in the same Node runtime path used by the app before making broader repo/database changes.
- `Files`:
  - `package.json`
  - `package-lock.json`
  - `scripts/oci-db-preflight.cjs`
- `Data Changes`: None.
- `Verify`:
  - `npm run db:preflight` returns `OCI preflight OK` and prints connected DB user/time.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-03 (people+households tiles + video media support + metadata capture)

- `Change`: Expanded People page to support both `People` and `Households` tile modes, added video-capable rendering in person/household media galleries/detail/upload previews, and captured file metadata into a dedicated `media_metadata` column with created timestamp fallback for default media date.
- `Type`: UI, API, Schema
- `Why`: Support mixed entity browsing on People page and make media workflows handle both photos and movies while preserving existing handlers/routes and sheet-backed storage patterns.
- `Files`:
  - `src/components/PeopleDirectory.tsx`
  - `src/app/people/page.tsx`
  - `src/app/t/[tenantKey]/people/page.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/route.ts`
  - `legacy OCI transition adapter`
  - `src/lib/google/types.ts`
  - `docs/data-schema.md`
- `Data Changes`:
  - Added `media_metadata` column support for person attributes and household gallery media.
  - Upload routes now persist JSON metadata (`fileName`, `mimeType`, `sizeBytes`, `createdAt`) in `media_metadata`.
  - If media date is omitted on upload, API defaults date from provided file-created timestamp (or current timestamp fallback).
- `Verify`:
  - People page toggles between `People` and `Households` card grids and household cards open existing household modal.
  - Person and household gallery/detail views can render video media with controls.
  - Upload picker accepts image/video and shows selected media preview before save.
  - Upload persists metadata to `media_metadata` and date defaults correctly when date input is blank.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-03 (tree vertical row spacing increase to prevent household overlap)

- `Change`: Increased family-tree generation row spacing so household clusters and labels do not overlap vertically.
- `Type`: UI
- `Why`: Root cause was fixed row gap too small for current household cluster/card footprint, causing row-to-row overlap in dense trees.
- `Files`:
  - `src/components/TreeGraph.tsx`
- `Data Changes`: None.
- `Verify`:
  - Family tree shows clear vertical separation between household rows/generations.
  - No household box/label overlap from top to bottom.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (daily horoscope API + home card integration)

- `Change`: Added daily horoscope server route backed by Aztro and surfaced a new Horoscope card on both home pages (`/` and `/t/[tenantKey]`), including loading/missing-birthday/upstream-error states.
- `Type`: API, UI
- `Why`: Provide a lightweight daily engagement feature while reusing existing auth/session and person birthdate data without changing schemas or business flows.
- `Files`:
  - `src/app/api/horoscope/today/route.ts`
  - `src/components/home/HoroscopeCard.tsx`
  - `src/app/page.tsx`
  - `src/app/t/[tenantKey]/page.tsx`
- `Data Changes`: None. No table/column changes.
- `Verify`:
  - Logged-in user with birthdate gets populated horoscope card.
  - Logged-in user without birthdate gets friendly enable message + profile link.
  - Upstream failure shows retry state and does not break page render.
  - Route returns HTTP 200 for `missing_birthday` and `upstream_error` states.
  - Aztro is called only from server route.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-04 (auth token person_id fallback fix for Steve access)

- `Change`: Fixed Steve-access JWT token person resolution to prefer current enabled user-access mapping by email before using legacy fallback person ID.
- `Type`: Auth, Reliability
- `Why`: Root cause of horoscope `missing_birthday` despite valid people data was stale legacy person ID (`19660812-stephen-snow-estes`) retained in token/session after ID migration.
- `Files`:
  - `src/lib/auth/options.ts`
- `Data Changes`: None.
- `Verify`:
  - `GET /api/horoscope/today?tenantKey=<tenant>` resolves logged-in Steve user to current mapped `person_id` (for example `p-ae4081ae`) rather than legacy ID.
  - Horoscope returns `ok:true` when mapped person has birthdate.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-03 (household modal visual parity + pictures UX alignment)

- `Change`: Updated `HouseholdEditModal` to use the same modern modal shell and card-based visual language as person modal, and refactored household pictures tab to gallery/detail/upload overlay flows with staged upload preview actions.
- `Type`: UI
- `Why`: Align household and person editing experiences, improve mobile clarity, and make household photo workflows consistent without changing backend behavior.
- `Files`:
  - `src/components/HouseholdEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Household modal uses sticky header/tabs/content styling consistent with person modal.
  - Pictures tab shows gallery tiles and opens photo detail overlay.
  - Upload flow shows thumbnail preview and explicit `Choose Photo / Save / Cancel`.
  - Remove photo from household still uses existing delete route and does not delete library file.
  - No API routes/payloads/sheet schema changed.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-03 (photo detail typeahead + chips + single save UX)

- `Change`: Refactored Person Photo Detail into componentized Option-2 detail UX with `PhotoDetailHeader`, `PhotoInfoForm`, `PeopleTagger` (typeahead + chips), and `StickySaveBar` (single metadata save control).
- `Type`: UI
- `Why`: Simplify photo-detail interaction by replacing multiple scattered actions with mobile-first staged metadata editing, instant tag feedback, and one clear save path for metadata.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Photo Detail shows `Back | Photo Detail | View Large` header and large preview.
  - Label/description/date/primary edits are staged in draft metadata and saved by one sticky `Save Changes` button.
  - Tagging uses in-memory typeahead results; selecting a person updates chips immediately and calls existing link behavior.
  - Removing non-current-person chips unlinks and updates chips immediately; failures rollback visual state.
  - `Remove from {CurrentPerson}` action remains explicit with confirmation.
  - No API routes, payload shapes, or sheet/data schema changed.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-03 (photo association management: add/remove with live save-state feedback)

- `Change`: Enhanced person-level photo association management in Photo Detail with explicit remove actions for linked people/households, duplicate-link prevention, and live association refresh/status after saves/removals.
- `Type`: UI
- `Why`: Users need clear confirmation of what is linked, avoid duplicate saves, and know immediately whether association changes persisted.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - `Add To Selected Person` disables when already linked and shows `Already Linked`.
  - Linked people list supports remove actions and updates immediately after removal.
  - Linked households list supports remove actions and updates immediately after removal.
  - Photo action buttons show `Saving...` and are disabled while requests are in flight.
  - Association status text updates for save/remove success/failure.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-03 (upload photo staged preview + explicit save/cancel actions)

- `Change`: Updated Person `Pictures` upload flow to stage selected file before upload, show thumbnail/file preview, and provide explicit `Save`, `Cancel`, and `Choose Another Photo` actions.
- `Type`: UI
- `Why`: Prevent metadata mistakes by confirming the selected image before upload and make upload intent/actions explicit.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Selecting a photo in upload flow shows thumbnail preview and filename.
  - Metadata can be edited while preview is shown.
  - `Save` uploads the staged file with the same existing endpoint/payload.
  - `Cancel` clears staged file and closes upload flow.
  - `Choose Another Photo` replaces the staged file and updates preview.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-03 (person pictures tab option-2 UX: gallery + mobile full-screen detail)

- `Change`: Refactored Person modal `Pictures` tab UI to an Option-2 flow: gallery-first grid, mobile full-screen Photo Detail editor, dedicated Browse/Search Library picker, and dedicated Upload flow panel.
- `Type`: UI
- `Why`: Improve mobile-first photo management clarity without changing photo business logic, API behavior, or data contracts.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Pictures tab loads same linked photos as before.
  - Tapping a photo opens detail editor with same metadata fields (name/description/date/primary).
  - Save metadata uses same save behavior and persists correctly.
  - Add-to-another-person action still links via existing handler.
  - Remove-from-current-person still unlinks via existing handler.
  - Browse Library search + link works as before.
  - Upload flow still uploads and links using existing endpoint and payload.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (photo library metadata search + association-based linking)

- `Change`: Added tenant photo-library search endpoint and integrated search UI in Person modal Pictures tab to find photos by metadata and existing associations, then link results to the current person.
- `Type`: API, UI
- `Why`: Users needed to discover existing library photos by name/description/date and association context (people/households) before linking, instead of browsing blindly.
- `Files`:
  - `src/app/api/t/[tenantKey]/photos/search/route.ts`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Person `Pictures` tab shows `Search Photo Library` with query input.
  - Search matches include metadata and association text (people + households).
  - Search result action can link an existing file to the current person.
  - Already-linked files are clearly disabled from duplicate-link action.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (unified photo-link workflow for person + household)

- `Change`: Replaced file-ID-centric photo actions with a unified `Add Photo` upload/link workflow on person and household modals, added inline linked-photo galleries with metadata (`name`, `description`, `date`), and added checkbox-based link dissociation (without deleting files from Drive library).
- `Type`: UI, API, Schema
- `Why`: Users do not know file IDs; the old flow made photo add appear broken in real usage. Product requirement is one add action (camera/file), visible linked photos, and dissociation-only behavior.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/[photoId]/route.ts`
  - `legacy OCI transition adapter`
- `Data Changes`: Added household gallery media persistence with family-scoped file/link metadata support.
- `Verify`:
  - Person modal Photos tab: one `Add Photo` action opens camera/file picker on mobile and uploads file.
  - Person modal photo gallery displays preview + metadata and supports checkbox-based `Remove Selected Links`.
  - Household modal Pictures tab supports same add/gallery/remove-link behavior.
  - Dissociation removes only links (attribute/household photo row), not Drive file.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (birthday tile date fix + person modal photo upload/gallery)

- `Change`: Fixed date rendering on people tiles to prevent one-day birthday shifts, and upgraded Person modal Photos tab to support direct image upload plus inline photo previews in the catalog.
- `Type`: UI, API Integration
- `Why`: Root causes were timezone-sensitive date parsing (`new Date('YYYY-MM-DD')`) and a Photos tab that only accepted manual file IDs, creating a no-op experience for expected upload behavior.
- `Files`:
  - `src/components/PeopleDirectory.tsx`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Birthday shown on people tiles matches stored date exactly (no +/- 1 day shift).
  - Person modal `Photos` tab allows choosing an image file and successfully uploads it.
  - Uploaded photos appear in the same tab with visible preview thumbnails.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (child personal address in household add-child flow)

- `Change`: Added optional child personal address capture in household add-child flow and persist to `People.address` when child is created.
- `Type`: UI, API
- `Why`: Unmarried children who do not live at household address need a person-level physical address at creation time.
- `Files`:
  - `src/components/HouseholdEditModal.tsx`
  - `src/app/api/t/[tenantKey]/households/[householdId]/children/route.ts`
- `Data Changes`: None. New child-create requests may include `address`.
- `Verify`:
  - Add Child form shows `Child Address (optional)` input.
  - Saving child persists provided address on the created person record.
  - Existing required child validations (birthdate + gender) still enforced.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (household child add guardrails: required gender/birthdate + save lock)

- `Change`: Enforced required `birth_date` and explicit `gender` when adding a child from household modal, and blocked household save while child-add is in progress until child is saved or canceled.
- `Type`: UI, API, Validation
- `Why`: Root cause was permissive child form defaults (`gender=unspecified`) and missing workflow lock, which allowed partial/inconsistent household edits during child creation.
- `Files`:
  - `src/components/HouseholdEditModal.tsx`
  - `src/app/api/t/[tenantKey]/households/[householdId]/children/route.ts`
- `Data Changes`: None.
- `Verify`:
  - Child save is blocked if `birth_date` is empty.
  - Child save is blocked if `gender` is not selected (`male` or `female`).
  - `Save Household` is disabled while Add Child form is open.
  - Canceling Add Child clears child draft and re-enables household save.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (photo access decoupled from single family folder)

- `Change`: Updated photo proxy resolution so authorized users can load person/household photos regardless of which family photo folder currently contains the file.
- `Type`: API, Reliability
- `Why`: Root cause was tenant-folder coupling in photo routes. The route required file parent to match the route tenant `photos_folder_id`, which blocked valid photos visible through shared person/household access when file storage was in another family folder.
- `Files`:
  - `src/lib/google/photo-resolver.ts`
  - `src/app/t/[tenantKey]/viewer/photo/[fileId]/route.ts`
  - `src/app/viewer/photo/[fileId]/route.ts`
- `Data Changes`: None.
- `Verify`:
  - Same person/household photo renders when viewed from another authorized family context.
  - Photo routes still return `403` when caller lacks viewer/session tenant access.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (household contact fields + people email consistency)

- `Change`: Aligned data ownership so household records now read/write `address`, `city`, `state`, `zip`, and people records consistently read/write `email` and `hobbies` across create/edit/import/provision flows.
- `Type`: API, UI, Schema
- `Why`: Root cause was inconsistent People write paths after introducing `email`; several secondary create/import endpoints omitted `email`, causing data drift. Household contact fields also needed full API/UI wiring.
- `Files`:
  - `src/lib/google/types.ts`
  - `legacy OCI transition adapter`
  - `src/lib/google/family.ts`
  - `src/lib/validation/person.ts`
  - `src/app/api/t/[tenantKey]/people/route.ts`
  - `src/app/api/family-groups/provision/route.ts`
  - `src/app/api/family-groups/[familyGroupKey]/import-members/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/children/route.ts`
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/PeopleDirectory.tsx`
  - `src/components/TreeGraph.tsx`
  - `src/app/people/page.tsx`
  - `src/app/t/[tenantKey]/people/page.tsx`
  - `src/app/tree/page.tsx`
  - `src/app/t/[tenantKey]/tree/page.tsx`
- `Data Changes`: No migration run. Existing data remains intact; new/updated writes now preserve `People.email` in all covered API paths.
- `Verify`:
  - Person modal shows/edit-saves `email` and `hobbies` at people level.
  - Household modal shows/edit-saves `address`, `city`, `state`, `zip`.
  - Family provision/import and household-child create flows do not drop `People.email`.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (typed opaque IDs + migration endpoint)

- `Change`: Implemented typed 8-character opaque IDs for new entities (`p-`, `rel-`, `h-`, `attr-`, `date-`) and added admin migration endpoint to remap existing IDs and cross-table references.
- `Type`: API, Data, Schema, Ops
- `Why`: Replace long human-readable IDs with stable typed IDs while preserving entity-type readability and enabling full historical ID migration.
- `Files`:
  - `src/lib/entity-id.ts`
  - `src/lib/person/id.ts`
  - `src/app/api/t/[tenantKey]/people/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/children/route.ts`
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
  - `src/app/api/t/[tenantKey]/import/csv/route.ts`
  - `src/app/api/family-groups/provision/route.ts`
  - `src/app/api/admin/migrate-entity-ids/route.ts`
  - `docs/design-decisions.md`
- `Data Changes`: No automatic runtime migration. Migration available via admin endpoint:
  - dry-run: `POST /api/admin/migrate-entity-ids?dryRun=1`
  - execute: `POST /api/admin/migrate-entity-ids?dryRun=0` with body `{"confirm":"MIGRATE_ENTITY_IDS"}`
- `Verify`:
  - New people IDs are created as `p-xxxxxxxx`.
  - New relationships/households/attributes follow `rel-`, `h-`, `attr-` prefixes.
  - CSV imports auto-generate IDs for relationships/households/important dates when missing.
  - Migration dry-run returns remap counts and samples without writing.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit; if migration executed, restore legacy-source backup.
- `Design Decision Change`: Updated entity ID decision in `docs/design-decisions.md`.

## 2026-03-02 (header user modal with sign-out + account/app info)

- `Change`: Replaced static top-right user chip with a clickable user modal showing name, role, login type, app version, and a direct `Sign out` action.
- `Type`: UI
- `Why`: Users needed a clear sign-out path and quick account/session diagnostics in the header, especially on mobile.
- `Files`:
  - `src/components/AppHeader.tsx`
  - `src/components/UserMenu.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Tapping/clicking the upper-right avatar opens the user menu.
  - Menu shows display name, role, login type (`Google` or `Local`), and app version.
  - `Sign out` in the modal routes to `/api/auth/signout`.
  - Menu works on desktop and mobile header layouts.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (tenant access diagnostics for mobile 403s)

- `Change`: Added explicit tenant-access diagnostics (`/api/debug/tenant-access`) and a user-facing `/access-denied` page; middleware now redirects tenant-access denials there with requested tenant/path context.
- `Type`: Ops, Routing, Diagnostics
- `Why`: Root cause investigation for mobile-only failures needed definitive evidence when `/t/[tenantKey]/*` is blocked by session access mismatch (`403`) rather than data/render issues.
- `Files`:
  - `src/middleware.ts`
  - `src/app/api/debug/tenant-access/route.ts`
  - `src/app/access-denied/page.tsx`
- `Data Changes`: None.
- `Verify`:
  - Accessing a tenant route without membership redirects to `/access-denied` instead of generic plain `Forbidden`.
  - `/api/debug/tenant-access?tenantKey=<key>` returns current user email, active tenant cookies, tenantAccesses, and `hasRequestedTenantAccess`.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (tenant header/navigation now route-tenant aware)

- `Change`: Made `AppHeader` accept an optional route tenant key and updated all tenant-scoped pages to pass it, so header family switch context and mobile page-selector links are built from the route tenant.
- `Type`: UI, Routing, Reliability
- `Why`: Root cause was mixed tenant resolution: page data on `/t/[tenantKey]/*` used the route tenant, but header/nav still used cookie-selected tenant. On mobile this could navigate to the wrong family path and show incorrect/empty tree results.
- `Files`:
  - `src/components/AppHeader.tsx`
  - `src/app/t/[tenantKey]/page.tsx`
  - `src/app/t/[tenantKey]/tree/page.tsx`
  - `src/app/t/[tenantKey]/people/page.tsx`
  - `src/app/t/[tenantKey]/people/[personId]/page.tsx`
  - `src/app/t/[tenantKey]/today/page.tsx`
  - `src/app/t/[tenantKey]/games/page.tsx`
  - `src/app/t/[tenantKey]/settings/page.tsx`
- `Data Changes`: None.
- `Verify`:
  - Open `/t/meldrumclark/tree` on mobile and confirm page selector links stay under `/t/meldrumclark/*`.
  - Switch family via header dropdown and confirm destination and data remain aligned to selected route family.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (admin delete person + household workflow)

- `Change`: Added admin delete workflows for person and household with preview-first impact reporting and explicit confirm actions in Admin > Data & System.
- `Type`: API, UI
- `Why`: Admin had no built-in way to safely remove incorrect people/households; deletes needed dependency cleanup and clear impact visibility before execution.
- `Files`:
  - `src/app/api/t/[tenantKey]/people/[personId]/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/route.ts`
  - `src/components/SettingsClient.tsx`
  - `src/app/globals.css`
- `Data Changes`: No migration. Runtime delete actions now remove dependent rows tied to target person/household (relationships, memberships/access, attributes, and related household/spouse rows per preview).
- `Verify`:
  - Admin > Data & System shows `Delete Person / Household` section.
  - Person delete supports preview and removes targeted dependent rows on confirm.
  - Household delete supports preview and removes targeted household plus spouse/family relationship rows on confirm.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (delete-flow quota hotfix: remove post-delete fan-out reads)

- `Change`: Removed automatic post-delete admin reload fan-out (`loadFamilyAccessRows` + `runIntegrityCheck`) from person/household delete actions.
- `Type`: UI, Performance, Reliability
- `Why`: Root cause of immediate post-delete crashes was quota pressure from stacked reads right after a delete request; `family-access` read path was hitting upstream 429.
- `Files`:
  - `src/components/SettingsClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Delete person/household still completes and refreshes UI.
  - Post-delete flow no longer auto-calls integrity/family-access reads.
  - `npm run lint` passes.
- `Rollback Notes`: Revert this hotfix commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (settings quota hotfix: lazy cross-family people fetch)

- `Change`: Made cross-family people fetch in Settings lazy and one-time per tenant set, loading only when `Family Groups` tab/modal needs it.
- `Type`: UI, Performance, Reliability
- `Why`: Root cause of extra legacy-store reads after unrelated actions was eager `tenantOptions -> /api/t/{tenant}/people` fan-out on Settings mount.
- `Files`:
  - `src/components/SettingsClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Opening Settings no longer immediately triggers `/api/t/*/people` for all tenants unless entering Family Groups/create flow.
  - Family Groups existing-person/import options still load when that tab/modal is used.
  - `npm run lint` passes.
- `Rollback Notes`: Revert this hotfix commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (delete household UX: on-demand list + dropdown)

- `Change`: Added admin households list API and wired Delete Household UI with `Load Households` on-demand button plus selectable dropdown (manual ID input kept as fallback).
- `Type`: API, UI
- `Why`: Users do not know household IDs; previous delete-household input-only UX was not usable.
- `Files`:
  - `src/app/api/t/[tenantKey]/households/route.ts`
  - `src/components/SettingsClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Admin > Data & System > Delete Household shows `Load Households`.
  - Clicking `Load Households` populates dropdown with household label/spouse names/ID.
  - Selecting a household fills delete target and preview/confirm still work.
  - `npm run lint` passes.
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (tree spacing/label fixes + child family-group inheritance)

- `Change`: Tuned tree spouse-cluster geometry and row nudge logic to keep spouse pairs adjacent/overlapping consistently, reduced household box over-width pressure, and ensured household label fallback shows household ID when label is blank; also updated add-child flow to inherit all enabled family-group memberships from either parent.
- `Type`: UI, API
- `Why`: Household cards showed inconsistent spouse spacing/overlap and missing top household label in some clusters; child add was only attaching child to active family instead of parent-access families.
- `Files`:
  - `src/components/TreeGraph.tsx`
  - `src/app/api/t/[tenantKey]/households/[householdId]/children/route.ts`
- `Data Changes`: No migration. New child-create operations now write additional `PersonFamilyGroups`/`UserFamilyGroups` links when parents are enabled in multiple families.
- `Verify`:
  - Tree households render tighter (less over-wide), spouse pairs remain adjacent/overlapped consistently.
  - Household label area shows content for previously blank-label clusters (falls back to household ID).
  - Adding child from household in one family results in child membership in all enabled parent family groups.
  - `npm run lint` passes.
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (delete person preview table compact layout)

- `Change`: Made delete-person preview table use compact fixed layout with wrapping to reduce horizontal overflow/scrolling.
- `Type`: UI
- `Why`: Impact labels were too wide, forcing horizontal scroll and hiding values.
- `Files`:
  - `src/components/SettingsClient.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Delete Person preview table fits card width on desktop/laptop without left-right scrolling.
  - Long impact labels wrap cleanly and counts remain visible.
  - `npm run lint` passes.
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (mobile header compact variant + page switcher)

- `Change`: Added mobile-specific header layout with compact top row (`logo`, `EFL`, family dropdown, user avatar) and a second-row page selector showing current section options (`Home`, `People`, `Family Tree`, `Today`, `Games`, `Admin` for admins).
- `Type`: UI
- `Why`: Existing mobile header consumed too much vertical space and duplicated desktop structure; needed a denser mobile-first control layout.
- `Files`:
  - `src/components/AppHeader.tsx`
  - `src/components/HeaderNav.tsx`
  - `src/components/FamilyGroupSwitcher.tsx`
  - `src/components/TenantSwitcher.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - On mobile width, header is shorter and subtitle `Keep your family story alive` is hidden.
  - Top row shows `logo`, `EFL`, family dropdown (without role text), and avatar.
  - Second row shows page selector with current section selected and navigation works.
  - Desktop header/nav remain unchanged.
  - `npm run lint` passes.
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (person modal parent defaulting from spouse)

- `Change`: Updated Person Edit modal parent selectors so choosing Mother auto-defaults Father to her known spouse, and choosing Father auto-defaults Mother similarly.
- `Type`: UI
- `Why`: Parent entry flow was only defaulting `Spouse` field but not auto-populating the opposite parent field.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - In person modal `Family` section, selecting Mother auto-sets Father when selected Mother has a spouse link.
  - Selecting Father auto-sets Mother when selected Father has a spouse link.
  - `Spouse` field continues to default from selected parent.
  - `npm run lint` passes.
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (PWA installability + standalone launch splash)

- `Change`: Updated web manifest for install-friendly app metadata and added a standalone-launch splash overlay (`logo`, app name, tagline) shown once per session when launched in installed app mode.
- `Type`: UI, PWA
- `Why`: Support phone home-screen install behavior with app-like launch experience and branded tagline.
- `Files`:
  - `public/site.webmanifest`
  - `src/app/layout.tsx`
  - `src/components/AppLaunchSplash.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - iOS Safari `Add to Home Screen` / Android Chrome `Install app` available.
  - App launches in standalone mode with icon/name from manifest.
  - On first standalone launch per session, branded splash appears briefly with `Keep your family story alive.`.
  - `npm run lint` passes.
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-02 (tenant-scoped pages now honor route tenant key)

- `Change`: Updated tenant-scoped app pages (`/t/[tenantKey]/*`) to resolve tenant context from route param rather than active-family cookie/session default.
- `Type`: UI, Routing, Reliability
- `Why`: Root cause of incorrect tree/people/settings rendering for one family on mobile was tenant mismatch: page path pointed to one family while data loaded using a different active cookie family.
- `Files`:
  - `src/lib/auth/session.ts`
  - `src/app/t/[tenantKey]/page.tsx`
  - `src/app/t/[tenantKey]/tree/page.tsx`
  - `src/app/t/[tenantKey]/people/page.tsx`
  - `src/app/t/[tenantKey]/people/[personId]/page.tsx`
  - `src/app/t/[tenantKey]/today/page.tsx`
  - `src/app/t/[tenantKey]/games/page.tsx`
  - `src/app/t/[tenantKey]/settings/page.tsx`
- `Data Changes`: None.
- `Verify`:
  - Visiting `/t/<family>/tree` consistently loads people for `<family>` regardless of prior active-family cookie state.
  - Same consistency for `/t/<family>/people`, `/today`, `/games`, `/settings`, and person detail.
  - `npm run lint` passes.
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-02-27

- `Change`: Globalized relationship handling and removed legacy household partner compatibility.
- `Type`: API, Data, Schema
- `Why`: Relationships should remain consistent across family groups; simplify household column usage.
- `Files`:
  - `src/lib/google/family.ts`
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
  - `src/app/api/family-groups/provision/route.ts`
  - `src/app/api/t/[tenantKey]/import/csv/route.ts`
  - `src/app/tree/page.tsx`
  - `src/app/t/[tenantKey]/tree/page.tsx`
  - `src/app/api/t/[tenantKey]/tree/route.ts`
  - `src/app/people/[personId]/page.tsx`
  - `src/app/t/[tenantKey]/people/[personId]/page.tsx`
  - `scripts/normalize-relationships-global.cjs`
- `Data Changes`: Normalized legacy `rel_id` values to canonical global IDs and removed duplicate rows if present.
- `Verify`:
  - Tree view shows only people/edges for selected family membership.
  - Relationship edits persist consistently across families.
  - CSV import for `households` requires `husband_person_id` and `wife_person_id`.
- `Rollback Notes`: Revert commit and restore `Relationships` tab from backup if needed.

## 2026-02-27 (follow-up)

- `Change`: Removed scoped-table resolution capability and added touch pinch-zoom for tree navigation.
- `Type`: API, UI
- `Why`: Reduce resolver overhead/complexity and improve mobile tree usability.
- `Files`:
  - `legacy OCI transition adapter`
  - `src/components/TreeGraph.tsx`
  - `AGENTS.md`
  - `docs/release-checklist.md`
  - `docs/design-decisions.md`
- `Data Changes`: No direct data mutation in this release entry.
- `Verify`:
  - App resolves all table reads/writes from global tabs only.
  - Family tree supports touch pinch in/out and pan on mobile.
  - Existing mouse wheel zoom and control buttons still work.
- `Rollback Notes`: Revert commits `5e46436` and the scoped-table cleanup commit if required.

## 2026-02-27 (family delete + create modal)

- `Change`: Added Family Group deletion workflow (preview + execute), orphan integrity checks, and moved Create Family Group into modal UX.
- `Type`: API, UI
- `Why`: Support safe family-group deletion without deleting people/households and improve settings flow clarity.
- `Files`:
  - `src/app/api/family-groups/delete/route.ts`
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
  - `src/components/SettingsClient.tsx`
- `Data Changes`: Deletion workflow removes family membership/access/config rows for a selected group; optional user disable when no remaining family access.
- `Verify`:
  - Settings > Family Groups shows `Delete Family Group` button and modal.
  - Delete preview lists orphaned people, orphaned households, users-to-disable, and family attributes to delete.
  - Integrity checker reports orphaned people/households/users with no family groups.
  - Create Family Group opens as a modal and preserves existing create/import behavior.
- `Rollback Notes`: Revert commits `0b00504` and modal follow-up commit if required.
- `Design Decision Change`: No design decision change.

## 2026-02-28 (family create wizard + workflow governance)

- `Change`: Replaced Create Family Group flow with a 4-step modal wizard (matriarch, patriarch, initial admin/import preview, summary/create), added preview API for suggested spouse/children import, and enforced repo workflow governance in `AGENTS.md`.
- `Type`: UI, API, Docs
- `Why`: Match the required creation process, improve clarity/debug visibility, and standardize release workflow rules.
- `Files`:
  - `src/components/SettingsClient.tsx`
  - `src/app/api/family-groups/provision/route.ts`
  - `src/app/api/family-groups/provision-preview/route.ts`
  - `AGENTS.md`
  - `designchoices.md`
  - `changeHistory.md`
- `Data Changes`: No direct migration; new family creation now captures first/middle/last/nick/birthdate for matriarch/patriarch and uses selected import candidates.
- `Verify`:
  - Settings > Family Groups > Create Group opens step wizard.
  - Step 3 loads suggested spouse/children for selected initial admin.
  - Step 4 shows summary and create status/debug notes.
  - Successful create switches active family group to new group.
- `Rollback Notes`: Revert this deployment commit and restore prior modal behavior.
- `Design Decision Change`: No design decision change.

## 2026-02-28 (reuse existing parents in family create flow)

- `Change`: Added optional reuse of existing matriarch/patriarch in Create Family Group wizard, with searchable lookup.
- `Type`: UI, API
- `Why`: Avoid forced creation of duplicate top-level parent records and reduce orphan risk when deleting families.
- `Files`:
  - `src/components/SettingsClient.tsx`
  - `src/app/api/family-groups/provision/route.ts`
  - `TODO.md`
- `Data Changes`: No migration. New creates may reference existing parent person IDs instead of creating new parent rows.
- `Verify`:
  - In Create Group wizard, Step 1/2 supports `Use existing ...` + search/select.
  - Create request succeeds when existing parent IDs are selected.
  - Parent members are linked into the new family and household creation still works.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-02-28 (family-create diagnostics + person duplicate guard)

- `Change`: Added family-create failure diagnostics (no more `500 null`) and duplicate prevention flow for Add Person (same birthdate + same/similar name).
- `Type`: API, UI
- `Why`: Improve incident diagnosis and prevent accidental duplicate person creation.
- `Files`:
  - `src/app/api/family-groups/provision/route.ts`
  - `src/components/SettingsClient.tsx`
  - `src/app/api/t/[tenantKey]/people/route.ts`
  - `src/components/AddPersonCard.tsx`
  - `TODO.md`
- `Data Changes`: None.
- `Verify`:
  - Family create failures return meaningful JSON error in modal debug text.
  - Add Person blocks exact same-name+birthdate duplicates.
  - Add Person prompts confirmation for same-birthdate similar-name cases.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-02-28 (build fix: typed family-create response)

- `Change`: Fixed TypeScript build failure in `SettingsClient` by adding explicit typing/guards for family-create API response parsing.
- `Type`: UI
- `Why`: Vercel build failed with `Property 'familyGroupKey' does not exist on type '{}'`.
- `Files`:
  - `src/components/SettingsClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Vercel build passes the previous `SettingsClient.tsx:518` type error stage.
  - Family create modal still displays success/failure/debug text.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-02-28 (gender-filtered global parent lookup)

- `Change`: Updated Create Family Group existing-parent lookup to allow global people selection by gender:
  - Matriarch list = female only
  - Patriarch list = male only
  - Includes people from any family group (including orphans if gender is set)
- `Type`: UI
- `Why`: Support selecting existing parents across families while enforcing role/gender intent.
- `Files`:
  - `src/components/SettingsClient.tsx`
  - `src/app/t/[tenantKey]/settings/page.tsx`
- `Data Changes`: None.
- `Verify`:
  - Create Group modal existing matriarch search returns only female people.
  - Create Group modal existing patriarch search returns only male people.
  - Results include people outside current family when present in global People data.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-02-28 (existing-parent UX completion in family create)

- `Change`: Completed existing-parent create flow UX:
  - fixed global name resolution for selected existing matriarch/patriarch
  - hid manual name/birth fields when using existing parent
  - auto-defaulted matriarch maiden name from selected person middle name (editable)
- `Type`: UI
- `Why`: Remove confusing required-field behavior after selecting existing parent and support faster family-key generation.
- `Files`:
  - `src/components/SettingsClient.tsx`
  - `src/app/t/[tenantKey]/settings/page.tsx`
- `Data Changes`: None.
- `Verify`:
  - Selecting existing matriarch/patriarch no longer requires manual name/birth fields.
  - Selected existing names resolve correctly across families.
  - Matriarch maiden name defaults from middle name when blank and remains editable.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-02-28 (fix existing-parent scope mismatch)

- `Change`: Fixed family create API validation/copy path for existing parents to use global people scope (not source-family-only scope).
- `Type`: API
- `Why`: UI now allows selecting matriarch/patriarch from any family, but API still rejected non-source-family selections with `invalid_existing_patriarch` / `invalid_existing_matriarch`.
- `Files`:
  - `src/app/api/family-groups/provision/route.ts`
- `Data Changes`: None.
- `Verify`:
  - Create Group succeeds when selecting existing parents that are not in the source family.
  - Existing parent records are copied/linked into new family as expected.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-02-28 (provision call-count instrumentation + read-pressure reduction)

- `Change`: Reduced family-provision read pressure and added per-run debug call counters.
- `Type`: API, UI
- `Why`: Investigate and mitigate Google upstream quota errors during family creation.
- `Files`:
  - `src/app/api/family-groups/provision/route.ts`
  - `src/components/SettingsClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Family create success debug output includes call counters.
  - Provision flow uses fewer repeated membership reads than previous implementation.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-02-28 (provision quota hardening follow-up)

- `Change`: Added failure-path debug counters and removed extra source-family people read in family provision flow.
- `Type`: API
- `Why`: Quota errors still occurred and failure responses did not include call-counter diagnostics.
- `Files`:
  - `src/app/api/family-groups/provision/route.ts`
- `Data Changes`: None.
- `Verify`:
  - On `provision_failed`, response includes `debug` counters.
  - Source people derivation uses global people + source membership filtering, avoiding one full extra people read.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-02-28 (create-flow call reduction: initial admin step + optional preview)

- `Change`: Moved Initial Admin selection to step 1 and made spouse/children preview optional; skipped household/relationship recompute when explicit candidate IDs are provided.
- `Type`: UI, API
- `Why`: Reduce legacy-store read pressure and quota hits during family creation.
- `Files`:
  - `src/components/SettingsClient.tsx`
  - `src/app/api/family-groups/provision/route.ts`
- `Data Changes`: None.
- `Verify`:
  - Initial Admin is selected in step 1.
  - Step 3 preview no longer auto-loads unless requested.
  - Provision skips household/relationship reads when candidate IDs are already supplied.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-02-28 (hidden Steve super-access)

- `Change`: Added hidden developer super-access behavior for `stephensestes@gmail.com` that grants global family-group ADMIN session scope without introducing a new visible role in dropdowns.
- `Type`: Auth, Access
- `Why`: Ensure full cross-family administrative control for developer workflows while preserving current `ADMIN`/`USER` UI schema.
- `Files`:
  - `src/lib/auth/options.ts`
  - `legacy OCI transition adapter`
  - `src/types/next-auth.d.ts`
  - `docs/design-decisions.md`
- `Data Changes`: None.
- `Verify`:
  - Developer account can access/switch all family groups without explicit per-family access rows.
  - Existing role dropdowns remain unchanged (`ADMIN`/`USER` only).
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: Added access-control decision record in `docs/design-decisions.md`.

## 2026-02-28 (stabilize Steve session auth)

## 2026-03-01 (profile crash diagnostics + relationship quota reduction + parent/tree relationship UX hardening)

- `Change`: Added request-scoped diagnostics/fallback on profile pages, reduced relationship-builder read/write amplification to lower upstream quota failures, constrained parent selection to age-eligible candidates (>=15 years older), and centered sibling placement under parent household midpoints in tree layout.
- `Type`: API, UI, Ops
- `Why`: Root causes were limited production observability on server-render failures and avoidable repeated upstream operations causing `Read requests per minute per user` quota exhaustion; relationship editing also allowed implausible parent selection and tree child alignment drift under parent households.
- `Files`:
  - `src/app/people/[personId]/page.tsx`
  - `src/app/t/[tenantKey]/people/[personId]/page.tsx`
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
  - `src/components/ProfileEditor.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/components/TreeGraph.tsx`
- `Data Changes`: None.
- `Verify`:
  - Profile load failures render a user-safe fallback including `requestId` and `errorCode`, with matching server logs per route step.
  - Saving relationships returns `429` with quota hint on quota exceed and avoids unnecessary edge/household rewrites.
  - Mother/father picklists exclude candidates that are not at least 15 years older than the edited person (when birthdates are present).
  - Family tree children appear visually centered beneath the related parent household cluster.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-01 (people page crash diagnostics hardening)

- `Change`: Added request-scoped diagnostics and safe fallback rendering to both People page routes.
- `Type`: UI, Ops
- `Why`: Root cause was unhandled server errors in people page data-loading path (`getPeople/getRelationships/getHouseholds/getPersonAttributes`) that surfaced only as production digest crashes. The page now logs step-level telemetry and returns a non-crashing fallback with `requestId` + `errorCode`.
- `Files`:
  - `src/app/people/page.tsx`
  - `src/app/t/[tenantKey]/people/page.tsx`
- `Data Changes`: None.
- `Verify`:
  - On transient backend failure/quota event, people page shows fallback card with `requestId/errorCode` instead of generic application error.
  - Server logs include `load_people_page_data` step start/ok/error with matching `requestId`.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-01 (quota hotfix: people/tree read pressure + fallback diagnostics)

- `Change`: Added short TTL server read-bundle caching for People/Tree routes, added step-level diagnostics + fallback cards on Tree routes, and replaced hard page reloads after editor saves with route refresh calls.
- `Type`: API, UI, Ops
- `Why`: Root cause confirmed in Vercel logs was upstream read-quota exhaustion on read-heavy server routes (`/people`, `/tree`). This reduces burst read amplification and ensures graceful failure with actionable request identifiers.
- `Files`:
  - `src/lib/server/route-cache.ts`
  - `src/app/people/page.tsx`
  - `src/app/t/[tenantKey]/people/page.tsx`
  - `src/app/tree/page.tsx`
  - `src/app/t/[tenantKey]/tree/page.tsx`
  - `src/components/PeopleDirectory.tsx`
  - `src/components/TreeGraph.tsx`
- `Data Changes`: None.
- `Verify`:
  - Repeated route visits to People/Tree no longer fail as quickly under burst usage.
  - On quota failures, People/Tree show non-crashing fallback with `requestId` and `errorCode`.
  - Save flows from directory/tree editors still refresh and show updated data.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

- `Change`: Stabilized Steve-access JWT callback by reusing cached tenant access list and avoiding repeated legacy-store reads on each token refresh.
- `Type`: Auth
- `Why`: Prevent intermittent login/session drops caused by repeated access-list reads under quota pressure.
- `Files`:
  - `src/lib/auth/options.ts`
- `Data Changes`: None.
- `Verify`:
  - Login remains stable for developer account.
  - Session does not drop when navigating across family groups.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-02-28 (crash diagnosis runbook + requestId instrumentation)

- `Change`: Added collaborative crash-diagnosis runbook, expanded logging standards with request correlation/error codes, and implemented shared route diagnostics in high-risk APIs (`/api/people`, `/api/family-groups/provision`).
- `Type`: API, Docs, Infra
- `Why`: Improve true root-cause diagnosis for `500`/quota failures and make incident triage repeatable with Steve.
- `Files`:
  - `docs/runbook-crash-diagnosis.md`
  - `docs/logging-standards.md`
  - `src/lib/diagnostics/route.ts`
  - `src/app/api/people/route.ts`
  - `src/app/api/family-groups/provision/route.ts`
- `Data Changes`: None.
- `Verify`:
  - Error responses from instrumented routes include `requestId`, `step`, and `errorCode`.
  - Logs include `requestId=<id>` and matching `status=error` entries for failures.
  - Lint/build pass.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-02-28 (relationship save diagnostics + parent selection consistency)

- `Change`: Hardened relationship builder ID compatibility (`rel_id`/`relationship_id`/`id`) with failure-phase diagnostics, and updated Profile Editor parent selection to use gender-filtered options while auto-aligning spouse selection.
- `Type`: API, UI
- `Why`: Improve root-cause visibility for relationship-save failures and reduce inconsistent parent/spouse combinations during profile editing.
- `Files`:
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
  - `src/components/ProfileEditor.tsx`
  - `src/app/people/[personId]/page.tsx`
  - `src/app/t/[tenantKey]/people/[personId]/page.tsx`
- `Data Changes`: None.
- `Verify`:
  - Relationship save failure responses include `debug.phase`.
  - Relationship updates succeed when `Relationships` uses any of `rel_id`, `relationship_id`, or `id`.
  - Profile parent dropdowns show mother/father options by gender and spouse auto-updates when selecting a parent with known spouse.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-01 (settings UI hierarchy + tabbed admin layout refresh)

- `Change`: Restyled Settings screen into a compact 3-tab hierarchy (`Users & Access`, `Family Groups`, `Data & System`), simplified Users default view with toolbar + Users card, converted boolean access columns into status chips, and consolidated integrity/import tools under `Data & System` without changing behavior.
- `Type`: UI
- `Why`: Reduce visual noise, improve hierarchy/readability, and align settings UX with modern soft-neutral design standards.
- `Files`:
  - `src/components/SettingsClient.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Settings top tabs map to the same existing tools/actions.
  - Family-group selector still drives the same state and data loads.
  - Add/Manage User actions still perform the same API calls and flows.
  - CSV Import and Integrity Checker actions still work from `Data & System`.
  - Lint/build pass.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-01 (quota reduction: relationship builder read amplification)

- `Change`: Reduced legacy-store read amplification in relationship-save flow by batching relationship creates, batching stale-edge deletes by row number, and caching table metadata lookups.
- `Type`: API, Performance, Reliability
- `Why`: Vercel logs showed repeated `legacy metadata calls` and `GET values/Relationships!A1:ZZ` calls during relationship updates, causing upstream per-user read quota exhaustion (`429` -> surfaced `500` in UI flows).
- `Files`:
  - `legacy OCI transition adapter`
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
- `Data Changes`: None.
- `Verify`:
  - Relationship save performs one relationships read, one batched delete (if needed), and one batched append (if needed), rather than repeated per-edge/per-delete full-tab reads.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-01 (incremental legacy store hardening: nav prefetch + read dedupe)

- `Change`: Disabled Next.js link prefetch on header/home navigation links to reduce multi-route background SSR fan-out, added in-flight tab read de-duplication in legacy access layer, and throttled recurring People schema checks in hot read path.
- `Type`: UI, API, Performance, Reliability
- `Why`: Vercel logs showed single navigation actions triggering multiple route renders and repeated legacy-store reads (`People`, `PersonFamilyGroups`, metadata) that increase quota pressure.
- `Files`:
  - `src/components/HeaderNav.tsx`
  - `src/components/AppHeader.tsx`
  - `src/app/page.tsx`
  - `src/app/t/[tenantKey]/page.tsx`
  - `legacy OCI transition adapter`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Family-group switch/tree navigation no longer prefetches multiple app pages in the background.
  - Concurrent same-tab reads in one request path collapse to one in-flight read.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-01 (family-group switch duplicate tree render fix)

- `Change`: Removed redundant `router.refresh()` after `router.push()` in family-group switch flow to prevent duplicate page renders on switch.
- `Type`: UI, Routing, Performance
- `Why`: Vercel logs showed one family-group switch action causing two `/tree` renders with different request IDs, doubling legacy-store reads for the same transition.
- `Files`:
  - `src/components/TenantSwitcher.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Family-group switch generates one route render instead of two for the destination page.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-01 (family-group switch deterministic navigation)

- `Change`: Updated family-group switch navigation to perform deterministic full-page navigation (`window.location.assign`) after active-family update, removing remaining App Router transition duplicates.
- `Type`: UI, Routing, Performance
- `Why`: Logs still showed multiple `/tree` renders from one switch event after removing `router.refresh`; this change enforces one destination navigation.
- `Files`:
  - `src/components/TenantSwitcher.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - One family-group switch should produce one destination page render request.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-01 (tree page duplicate-render read dedupe guard)

- `Change`: Added shared tree-page data loader with per-tenant in-flight de-duplication and a short (3s) cache window, and wired both `/tree` and `/t/[tenantKey]/tree` pages to it.
- `Type`: API, Performance, Reliability
- `Why`: Switch-flow telemetry showed duplicate tree renders with repeated legacy-store read sets; this guard prevents immediate duplicate renders from re-reading legacy store.
- `Files`:
  - `src/lib/tree/load-tree-page-data.ts`
  - `src/app/tree/page.tsx`
  - `src/app/t/[tenantKey]/tree/page.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Immediate duplicate tree renders reuse cached/in-flight load and reduce repeated legacy-store reads.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-01 (remove hot-path People schema check)

- `Change`: Removed runtime schema-enforcement call from `getPeople()` hot read path.
- `Type`: API, Performance, Reliability
- `Why`: Tree/People page reads were still issuing duplicate `People!A1:ZZ` fetches; one source was schema-check work in the same request path.
- `Files`:
  - `legacy OCI transition adapter`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Tree/People load external API calls no longer include a second `People!A1:ZZ` read from this path.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-01 (tree UX simplification: direct person modal flow)

- `Change`: Updated tree person cards to vertical format (photo, first name, birthdate), removed per-card dot actions, removed non-editable focus panel flow, and routed person-card click directly to the person modal. Also moved household label text to top-center inside household cluster box.
- `Type`: UI
- `Why`: Improve tree readability and reduce interaction complexity by using a single person-detail interaction path.
- `Files`:
  - `src/components/TreeGraph.tsx`
  - `src/components/familyTree/PersonNodeCard.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Clicking a person card opens person modal directly.
  - Person cards render vertical with image, first name, and birthdate.
  - Household label appears top-center in household box.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-01 (tree visual density + interaction safety refinements)

- `Change`: Reduced person card width, tightened spouse spacing, reduced household actions to one dot, improved household label typography/wrapping (shorter, larger, bold with line-wrap), disabled mouse-wheel zoom, and increased top tree padding to prevent clipping of top household box.
- `Type`: UI
- `Why`: Improve tree readability, reduce accidental interactions, and prevent top-of-canvas clipping.
- `Files`:
  - `src/components/TreeGraph.tsx`
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Tree cards are narrower, spouse pairs are visually tighter.
  - Household shows one action dot.
  - Long household labels wrap cleanly within top-center label area.
  - Mouse wheel no longer zooms.
  - Top household cluster no longer clips at viewport top.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (edit photo linked-to redesign + edit phone formatting)

- `Change`: Refactored Edit Photo detail UI in person and household modals to match the redesigned structure: `Edit Photo` header with top-right close, large preview, cleaner photo info block, consolidated `Linked To` section (people + households), per-row unlink controls, and sticky footer actions (`Cancel`, `Save Changes`) while preserving existing link/save API behavior. Also normalized edit-screen phone formatting to `(XXX) XXX-XXXX` for person phone input and phone attribute input flows.
- `Type`: UI, UX
- `Why`: Remove duplicated linking UI paths, align photo editor with modern modal layout, and improve phone value readability/consistency in edit screens.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/app/globals.css`
  - `src/components/ProfileEditor.tsx`
  - `src/lib/phone-format.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Edit Photo shows one `Linked To` list with people (gender placeholder avatars) and households (house icon), with per-row remove controls.
  - Photo save/link/unlink behavior remains on existing routes and persists as before.
  - Phone fields in edit screens format to `(XXX) XXX-XXXX` on blur / save path where applicable.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (attributes for people/households + attribute media attachments)

- `Change`: Added a new `Attributes` data model for people and households (one value per attribute row), new `/api/attributes` CRUD endpoints, compact grouped Attribute summaries on both Person and Household modals, and a reusable `AttributesModal` manager with add/edit/delete/search/tabs. Extended existing photo upload routes to support attaching media directly to an existing attribute via `attributeId`, reusing current upload/link flows and media-link persistence (`entity_type = "attribute"`).
- `Type`: API, Data, UI, UX
- `Why`: Implement compact, data-dense attributes management across both entity types without introducing a separate uploader or changing existing person/household photo behavior.
- `Files`:
  - `src/lib/attributes/types.ts`
  - `src/lib/attributes/store.ts`
  - `src/lib/validation/attributes.ts`
  - `src/app/api/attributes/route.ts`
  - `src/app/api/attributes/[attributeId]/route.ts`
  - `src/components/AttributesModal.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `legacy OCI transition adapter`
  - `src/lib/oci/tables.ts`
  - `docs/data-schema.md`
- `Data Changes`: Additive schema support for `Attributes` table mapping (legacy store + OCI) and OCI runtime table bootstrap for `attributes`.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Person and Household screens show compact grouped Attributes sections (Descriptors/Events) with summarize-on-duplicates behavior.
  - `AttributesModal` supports add/edit/delete/search and media attach/remove against attribute records.
  - Existing person/household photo upload and linkage behavior remains unchanged when `attributeId` is not supplied.
- `Rollback Notes`: Revert this deployment commit.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (person attributes UX redesign to list + detail drawer + add modal; media-card click-to-edit)

- `Change`: Refactored the Person/Household `AttributesModal` into a 3-part flow (list-only default view, attribute detail drawer with view/edit toggle, and dedicated add-attribute modal) while preserving existing attribute/media API routes and payloads. Also updated Media Library cards so clicking a thumbnail opens the edit photo panel, removing the separate `Edit Photo` button.
- `Type`: UI, UX
- `Why`: Root cause was a mixed single-screen attributes experience (list + add/edit + attachments together), which made workflows hard to follow; media edit affordance was split between thumbnail and a secondary button.
- `Files`:
  - `src/components/AttributesModal.tsx`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `AttributesModal` opens to list-only view with filter tabs + search.
  - Clicking an attribute opens detail drawer; edit toggle and delete keep existing behavior.
  - `+ Add Attribute` opens dedicated modal and saves via existing `/api/attributes` create flow.
  - Attribute media attach/remove in drawer still uses existing upload/remove routes.
  - Media Library thumbnail click opens photo editor; separate card `Edit Photo` button is no longer shown.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (person attributes tab cleanup: remove legacy inline controls)

- `Change`: Removed the legacy inline attributes UI from the Person modal Attributes tab (table, inline Add Attribute, Upload Media Attribute, and media-attribute tile actions) so the tab now relies on the unified `Manage Attributes` flow only.
- `Type`: UI, UX
- `Why`: Root cause was mixed rendering of old and new attributes UIs in the same tab, creating duplicate/inconsistent actions and user confusion.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Person `Attributes` tab shows `Manage Attributes` section only (no inline add/upload controls).
  - Attribute create/edit/delete/media attach workflows still work via `Manage Attributes` modal.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (attributes modal CTA dedupe + add-modal media attach wiring)

- `Change`: Removed duplicate `+ Add Attribute` CTA rendering in `AttributesModal` (single bottom action), and wired Add Modal media actions (`Add Photo`, `Add Video`, `Add Audio`) to save-first then auto-open the corresponding upload picker in the attribute detail drawer.
- `Type`: UI, UX
- `Why`: Root cause was dual CTA rendering (empty-state CTA + sticky CTA) and intentionally disabled media buttons in add modal, which caused confusion and non-functional controls.
- `Files`:
  - `src/components/AttributesModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Manage Attributes screen shows only one bottom `+ Add Attribute` button.
  - In Add Attribute modal, media buttons are clickable.
  - Clicking `Add Photo/Video/Audio` saves the attribute and opens the relevant file picker flow.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (attribute detail card readability + safe title rendering + add-media chooser)

- `Change`: Reworked `AttributesModal` saved-detail drawer into a readable card hierarchy with safe display helpers, fixed raw object title rendering (`[object Object]`), formatted date ranges for display, moved media section ahead of destructive actions, lowered delete visual emphasis, and added a single `Add Media` chooser with `File From Device`, `Camera` (mobile), `Media Library`, and `Audio` options.
- `Type`: UI, UX
- `Why`: Root cause was direct interpolation of raw attribute values in the detail title and chip-like detail presentation that made saved state hard to read; media next-step actions were fragmented and not clearly prioritized.
- `Files`:
  - `src/components/AttributesModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Saved attribute header never shows `[object Object]` and displays a readable title.
  - Detail section shows clean read-only rows and user-friendly date format.
  - Media appears before delete; delete has lower emphasis than edit.
  - `Add Media` exposes file/camera/library/audio choices.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-05 (attributes modal UX polish: simplified close/actions/layout language)

- `Change`: Removed add-modal top-right close `X`, aligned `Type` and `Category` on one row, capitalized category/type option labels, updated `Value` copy to event/mission naming language, simplified media source chooser options to `File From Device`, `Media Library`, and `Camera` (mobile), and stabilized list-view panel height to reduce tab-based layout jumps.
- `Type`: UI, UX
- `Why`: Root cause was redundant close affordances, inconsistent field language, and shifting panel layout that made the workflow feel unstable and harder to scan.
- `Files`:
  - `src/components/AttributesModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Add modal closes via `Cancel` / save flow only (no top-right X).
  - Type + Category render side-by-side on common widths.
  - Category/type option labels are title-cased.
  - Value field labels/event naming are clearer.
  - Add Media options match requested sources.
  - Switching tabs no longer causes major panel height jumps.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-06 (person About labeling + stable modal sizing)

- `Change`: Renamed person-facing `Attributes` labels to `About [FirstName]` in the Person modal tab, summary section title, manage button, and attributes manager subtitle. Added stable minimum height to person modal content to prevent visible size/shape shifts when selecting the About tab.
- `Type`: UI, UX
- `Why`: Root cause was inconsistent/legacy naming and variable-content height causing modal layout jumpiness when switching tabs.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/AttributesModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Person tab label shows `About [FirstName]`.
  - Summary section and manage flow use matching `About [FirstName]` wording.
  - Switching tabs no longer changes the modal frame size noticeably.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-06 (contact tab layout: Name section + conditional maiden name + full-width notes)

- `Change`: Updated Person modal Contact Info layout by renaming `Basics` to `Name`, showing a conditional `Maiden Name` field (for female with spouse selected) in the Name section, and moving notes out of the Family section into a dedicated `Notes` section that spans both grid columns.
- `Type`: UI, UX
- `Why`: Improve information hierarchy and reduce crowding in Family details while matching requested naming and layout behavior.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Contact tab shows section title `Name`.
  - `Maiden Name` appears only when gender is female and a spouse is selected.
  - `Notes` appears in its own full-width section below the two-column cards.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-06 (about tab: fixed-size 4-panel scaffold + full-width unknowns section)

- `Change`: Replaced the Person modal `About [FirstName]` tab content with a fixed two-column/four-panel layout (`Main Events`, `Things about [Name]`, `Stories`, `Timeline`) plus a full-width `What we don't yet know about you` section matching Contact tab notes placement. Added `Add (coming soon)` buttons at the bottom of sections 1-4 and removed the embedded manage-attributes summary panel from this tab.
- `Type`: UI, UX
- `Why`: Root cause was the About tab using a different embedded modal/screen pattern than Contact Info, which caused inconsistent sizing/shape and mismatched layout expectations.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - About tab keeps the same modal shell size pattern as Contact Info.
  - Four cards render in the requested positions with section titles.
  - Sections 1-4 each show `Add (coming soon)` at the bottom.
  - Full-width `What we don't yet know about you` section renders in row-spanning position.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-06 (person modal fixed panel with internal tab scrolling)

- `Change`: Converted person modal shell to a fixed-height panel and moved tab overflow to internal content scrolling so switching between `Contact Info`, `About [FirstName]`, and `Pictures` does not resize the modal frame.
- `Type`: UI, UX
- `Why`: Root cause was content-driven panel sizing (`max-height` + outer overflow and tab content min-height), which allowed taller tabs like Contact Info to expand the modal relative to shorter tabs.
- `Files`:
  - `src/app/globals.css`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - Modal frame height stays fixed when switching person tabs.
  - Tab content scrolls inside the content area when content exceeds available height.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-06 (attributes: remove embedded media_metadata usage from Attributes flows)

- `Change`: Removed `media_metadata` dependency from attribute schema headers and attribute write paths. Attribute media linking remains in `MediaAssets`/`MediaLinks`; Attributes now no longer writes/depends on `media_metadata`.
- `Type`: Architecture, Data, API cleanup
- `Why`: Root cause was mixed media storage responsibility, with media metadata still being written/read on `Attributes` while link tables already exist for media associations.
- `Files`:
  - `legacy OCI transition adapter`
  - `src/lib/oci/tables.ts`
  - `src/lib/attributes/store.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/import/csv/route.ts`
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
- `Data Changes`: No net DB mutation required in current environment.
  - Verified via OCI query that `attributes.media_metadata` was already absent (`Column already absent`).
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Attribute create/update/upload flows no longer attempt to write `media_metadata` on Attributes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-06 (person modal fixed panel height increased ~15%)

- `Change`: Increased the person modal fixed panel height budget from `min(92vh, 920px)` to `min(96vh, 1058px)` to show more content at once while keeping fixed-frame behavior.
- `Type`: UI, UX
- `Why`: Root cause was limited visible content area after switching to fixed panel mode; this adjustment increases available viewport space without reverting to content-driven frame resizing.
- `Files`:
  - `src/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - Person modal frame remains fixed across tab switches.
  - Visible content area is noticeably taller than prior fixed-height release.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: No design decision change.

## 2026-03-06 (single-table attribute consolidation: migrate legacy PersonAttributes into Attributes)

- `Change`: Consolidated attribute persistence to the unified `Attributes` table and added compatibility coverage for legacy person/photo flows. Implemented one-time migration on read that copies legacy `PersonAttributes` rows into `Attributes` (by `attribute_id`) and switched legacy constants/routes/import/integrity references to operate on the unified table path.
- `Type`: Architecture, Data, API
- `Why`: Root cause was a mixed storage model (`PersonAttributes` and `Attributes`) where different screens/endpoints read and wrote different tables, producing inconsistent behavior and incomplete cross-screen visibility.
- `Files`:
  - `legacy OCI transition adapter`
  - `src/lib/attributes/store.ts`
  - `src/lib/oci/tables.ts`
  - `src/app/api/t/[tenantKey]/import/csv/route.ts`
  - `src/app/api/t/[tenantKey]/integrity/route.ts`
  - `src/app/api/admin/migrate-entity-ids/route.ts`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: Yes (migration behavior)
  - On first unified person-attribute read per tenant, legacy `PersonAttributes` rows are copied into `Attributes` if missing by `attribute_id`.
  - OCI `attributes` table ensure step now adds legacy-compat columns used by person/photo flows.
- `Verify`:
  - Legacy person-attribute endpoints continue returning expected records while sourcing from unified `Attributes`.
  - Unified `/api/attributes` reads include rows created by legacy person/photo flows.
  - CSV import target `person_attributes` writes to `Attributes` with canonical and compatibility fields.
  - Integrity checks referencing person attributes operate against unified tab constant.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Revert this commit and redeploy.
- `Design Decision Change`: Updated (`docs/design-decisions.md`, `designchoices.md`).

## 2026-03-06 (legacy person_attributes table removed)

- `Change`: Removed remaining runtime references to legacy `PersonAttributes` and dropped OCI table `person_attributes` after cutover validation. Updated attribute media utility scripts and schema docs to reflect a single-table attribute model.
- `Type`: Architecture, Data, Cleanup
- `Why`: Root cause was lingering legacy table existence after consolidation, which risked drift/confusion despite canonical reads/writes already targeting `Attributes`.
- `Files`:
  - `legacy OCI transition adapter`
  - `src/lib/oci/tables.ts`
  - `scripts/oci-media-backfill.cjs`
  - `scripts/oci-media-parity.cjs`
  - `scripts/drop-legacy-person-attributes.cjs`
  - `docs/data-schema.md`
  - `docs/design-decisions.md`
  - `designchoices.md`
- `Data Changes`: Yes.
  - Executed `DROP TABLE person_attributes PURGE` in OCI.
- `Verify`:
  - Drop script returns `Legacy table not found: person_attributes` on repeat run.
  - `npm run lint` passes.
  - `npm run build` passes.
- `Rollback Notes`: Restore from DB backup/snapshot if legacy table is needed again.
- `Design Decision Change`: Updated (`docs/design-decisions.md`, `designchoices.md`).
## 2026-03-06 (attributes schema reset to event/descriptor model with dynamic type categories)

- `Change`: Reworked attribute create/edit payloads and storage mapping to a simplified schema focused on event/descriptor facts, and added a one-time OCI reset script that deletes all existing attribute rows and drops legacy columns.
- `Type`: Data, Schema, UI
- `Why`: Root cause was legacy attribute shape drift (`type_key/category/value_text/date_start/...`) from older flows, which conflicted with the new desired model and made Add Attribute behavior inconsistent.
- `Files`:
  - `src/components/AttributesModal.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/lib/validation/attributes.ts`
  - `src/lib/attributes/store.ts`
  - `legacy OCI transition adapter`
  - `src/lib/oci/tables.ts`
  - `scripts/reset-attributes-schema.cjs`
  - `package.json`
  - `docs/design-decisions.md`
  - `designchoices.md`
  - `docs/data-schema.md`
- `Data Changes`: Yes.
  - Executed `npm run attributes:reset-schema`.
  - Evidence:
    - `attributes rows before delete: 2`
    - `attributes rows after delete: 0`
    - `columns added: 6`
    - `legacy columns dropped: 8`
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Add Attribute flow now writes canonical fields:
    - `attribute_id, entity_type, entity_id, attribute_type, attribute_type_category, attribute_date, date_is_estimated, estimated_to, attribute_detail, attribute_notes, end_date`.
- `Rollback Notes`: Restore attributes table from DB backup snapshot and revert this commit.
- `Design Decision Change`: Updated (`docs/design-decisions.md`, `designchoices.md`).
## 2026-03-06 (person family spouse fallback + attribute modal flow regressions)

- `Change`: Fixed person Family spouse initialization to fall back to spouse/family relationship edges when no household row is present, prevented parent dropdown changes from auto-clearing spouse to blank, and continued the in-progress Attributes modal fixes for chip text safety, add-modal delete action, and return-to-About-tab flow.
- `Type`: UI, Logic
- `Why`: Root cause was data-source mismatch (Family Tree can resolve spouse from relationships while person editor spouse value previously relied on households only), plus add/edit modal branch gaps that caused missing delete action and confusing post-save navigation.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/AttributesModal.tsx`
- `Data Changes`: No.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` compiles and completes static generation in this environment (command timeout occurred after completion output; no build errors were emitted).
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-06 (attribute editor object-value coercion fix)

- `Change`: Normalized attribute editor field binding to coerce object-shaped runtime values into safe text for `attributeTypeCategory`, `attributeDetail/valueText`, `label`, and date fields before rendering chips/forms.
- `Type`: UI, Logic
- `Why`: Root cause was object-shaped payload fragments reaching input bindings during edit-load, causing literal `[object Object]` in `Describe ...` fields and degraded chip labels.
- `Files`:
  - `src/components/AttributesModal.tsx`
- `Data Changes`: No.
- `Verify`:
  - Edit existing attributes no longer renders `[object Object]` in detail inputs.
  - Things/About chip labels can render `TypeCategory: Detail` when both fields exist.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-06 (attribute object fallback for display/detail binding)

- `Change`: Extended safe attribute value extraction to fall back to first primitive object value when preferred keys are absent.
- `Type`: UI, Logic
- `Why`: Root cause was object-shaped runtime values with non-standard keys resolving to empty text, causing blank `Describe ...` fields even when DB `attribute_detail` was correct.
- `Files`:
  - `src/components/AttributesModal.tsx`
- `Data Changes`: No.
- `Verify`:
  - DB rows remain unchanged; UI now shows text instead of blank for object-shaped values.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-06 (temporary attribute raw JSON debug panel)

- `Change`: Added a temporary debug panel under the Add/Edit Attribute Save actions to display raw JSON from the GET attributes payload (selected/editing item preferred).
- `Type`: Debug
- `Why`: Diagnose mismatch between stored `attribute_detail` values and form/chip rendering without guessing.
- `Files`:
  - `src/components/AttributesModal.tsx`
- `Data Changes`: No.
- `Verify`:
  - Open Add/Edit Attribute modal and confirm raw object payload is visible below Save.
- `Rollback Notes`: Remove debug panel once diagnosis is complete.
- `Design Decision Change`: No design decision change.
## 2026-03-06 (OCI CLOB fetch fix for attribute_detail)

- `Change`: Configured Oracle driver to fetch CLOB values as strings.
- `Type`: Data access
- `Why`: Root cause of `[object Object]` payload values was CLOB/Lob conversion via `String(value)` in generic row mapping.
- `Files`:
  - `src/lib/oci/tables.ts`
- `Data Changes`: No.
- `Verify`:
  - Attribute GET payload returns text for `attributeDetail/valueText` instead of `[object Object]` when source column is CLOB.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-06 (person modal polish + in-law reconciliation + debug toggle)

- `Change`: Implemented relationship-save in-law reconciliation (family-group scoped), improved person contact action button alignment and shading, swapped footer button order (Close then Save), made About chips size-to-content, switched Add Attribute modal to dynamic height, and gated attribute debug payload output behind an Admin Debug Mode toggle.
- `Type`: UI, Logic
- `Why`: Resolve in-law drift in person flow and UI consistency issues while keeping diagnosis tooling available only when intentionally enabled.
- `Files`:
  - `src/app/api/t/[tenantKey]/relationships/builder/route.ts`
  - `src/components/PersonEditModal.tsx`
  - `src/components/AttributesModal.tsx`
  - `src/components/SettingsClient.tsx`
  - `TODO.md`
- `Data Changes`: No.
- `Verify`:
  - Saving person family updates now reconciles scoped in-law marker for person/spouse in active family group.
  - Contact action buttons align with input rows and show subtle shaded style.
  - Person footer action order is Close (left) and Save (right).
  - Things/About chips render at text width.
  - Add Attribute modal uses dynamic height.
  - Raw JSON debug block only appears when Admin Debug Mode is On.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-07 (household spouse tiles + person modal family-group switcher)

- `Change`: Added husband/wife person tiles to Household Info tab (between household label and address), wired tile clicks to open person detail/edit flow from People view, and added a person-modal family-group switcher row below the Family Group label in the header.
- `Type`: UI, Navigation
- `Why`: Align Household modal UX with People tab card interactions and make cross-family parent/in-law context switching accessible directly from person editing.
- `Files`:
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/PeopleDirectory.tsx`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: No.
- `Verify`:
  - Household Info shows spouse tiles between label and address.
  - Clicking spouse tile opens person edit/detail modal in People view.
  - Person modal shows family-group switch row under Family Group label and switches active group via `/api/family-groups/active`.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-07 (person modal in-place family-group switch)

- `Change`: Updated person modal family-group switcher to stay in modal context (no page redirect), refresh active family-group session, and reload people/relationships/households + person attributes in-place.
- `Type`: UI, Data loading
- `Why`: Switching family groups from person Family section should not close the panel and interrupt edit context.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: No.
- `Verify`:
  - Change family group inside person Family card keeps modal open.
  - Family section data (parents/spouse/in-law visibility) updates to selected group context.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-07 (fix tenant relationship query bind mismatch + household headshot fallback)

- `Change`: Fixed OCI tenant-scoped relationship query bind usage to prevent NJS-098, and updated household modal header image fallback to use spouse primary headshot when wedding photo is absent.
- `Type`: Backend, UI
- `Why`: Family-group switching triggered client failure due to server-side bind mismatch in relationship loading; household should display available primary person headshot when no wedding image exists.
- `Files`:
  - `src/lib/oci/tables.ts`
  - `src/components/HouseholdEditModal.tsx`
- `Data Changes`: No.
- `Verify`:
  - `/api/t/{tenantKey}/tree` no longer logs NJS-098 bind placeholder error.
  - Household modal header uses wife/husband headshot fallback if wedding photo not set.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-07 (family-switch crash fix + household person return flow)

- `Change`: Fixed person-modal family-switch crash by normalizing switched relationship payloads (`relationshipType` -> `label`) and hardening edge label reads; added return-to-household behavior when opening spouse/child person modals from household; added child-row avatars with click-to-open person edit.
- `Type`: Bugfix, UI
- `Why`: Changing family group produced client-side `trim` on undefined due to payload shape mismatch; household-driven person navigation should return users to household context.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/PeopleDirectory.tsx`
  - `src/components/HouseholdEditModal.tsx`
- `Data Changes`: No.
- `Verify`:
  - Switching family group in person modal no longer throws `Cannot read properties of undefined (reading 'trim')`.
  - Opening husband/wife/child person modal from household and closing returns to same household modal.
  - Children tab shows gender/headshot avatars and opens person editor on selection.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-07 (shared media wizard rollout to person/household/attribute launch points)

- `Change`: Rolled out the shared image-only `MediaAttachWizard` beyond Media Library into `PersonEditModal`, `HouseholdEditModal`, and `AttributesModal`, all using one shared launch-context contract via orchestrator wiring.
- `Type`: UI, Orchestration
- `Why`: Remove duplicated attach UX across screens while preserving existing backend contracts and centralizing attach/link behavior in the shared orchestrator.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/AttributesModal.tsx`
  - `src/components/media/MediaAttachWizard.tsx`
  - `src/lib/media/attach-orchestrator.ts`
- `Data Changes`: No.
- `Verify`:
  - Person, Household, and Attributes launch points now open the shared wizard shell.
  - Wizard context defaults are prefilled from launch source while continuing to use existing media endpoints/contracts.
  - Attribute-context flow preserves person-link semantics and avoids unsupported existing-library attach path for MVP.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-07 (wizard parity cleanup + attach performance optimization)

- `Change`: Removed remaining legacy per-screen media attach/upload pickers from Person, Household, and Attributes modals so attach flows run through the shared wizard only; optimized duplicate detection by caching library checksum catalog per wizard session and caching file hashes; reduced unnecessary association lookups during orchestrator save when no extra links are pending.
- `Type`: UI, Performance, Orchestration
- `Why`: Eliminate duplicated attach UI paths and improve wizard responsiveness for multi-image selections and existing-item save operations while preserving existing backend contracts.
- `Files`:
  - `src/components/PersonEditModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/AttributesModal.tsx`
  - `src/components/media/MediaAttachWizard.tsx`
  - `src/lib/media/attach-orchestrator.ts`
- `Data Changes`: No.
- `Verify`:
  - Person/Household/Attribute attach entry points now route through shared `MediaAttachWizard` only.
  - Re-selecting/adding image batches in the same wizard session no longer rebuilds duplicate checksum catalog each time.
  - Save path avoids `/photos/search` association fetch when an item has no additional links beyond its upload target.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-07 (build fix: wizard summary callback typing)

- `Change`: Updated modal wizard completion handlers to use shared `MediaAttachExecutionSummary` type instead of local narrowed `{ message }` failure shape.
- `Type`: Build fix, Typing
- `Why`: Vercel type-check failed because `formatMediaAttachUserSummary` requires failure entries with `clientId` via `MediaAttachExecutionSummary`.
- `Files`:
  - `src/components/AttributesModal.tsx`
  - `src/components/HouseholdEditModal.tsx`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: No.
- `Verify`:
  - Prior compile error at `AttributesModal.tsx` summary formatting call is resolved.
  - Type-check now proceeds past this failure point.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-08 (wizard item-validation guardrails + TODO hygiene)

- `Change`: Added per-item wizard validation guardrails (duplicate decision required when applicable, required person/household target, missing source detection), surfaced inline "Needs attention" messages in per-item/review steps, and blocked next/review/save transitions when current item is invalid; also updated `TODO.md` to mark multi-photo upload flow complete.
- `Type`: UX, Validation
- `Why`: Prevent late-stage save failures by moving required decisions/target checks earlier in the wizard flow and give users immediate corrective feedback.
- `Files`:
  - `src/components/media/MediaAttachWizard.tsx`
  - `TODO.md`
- `Data Changes`: No.
- `Verify`:
  - Attempting to proceed with unresolved duplicate decision or no link target now shows inline validation and prevents advancement.
  - Review/save highlights first invalid item and routes back to fix.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-09 (media attach OCI null entity_type fix + media-tab preselected link targets)

- `Change`: Fixed person photo upload attribute insert payload to include required `entity_type` and `entity_id` fields for OCI-backed `Attributes` writes, and updated Media tab wizard launch context to preselect current linked-filter people/households as default attach targets.
- `Type`: Bugfix, Orchestration
- `Why`: Media wizard saves were failing with ORA-01400 (`ATTRIBUTES.ENTITY_TYPE` null) during person-upload path; Media tab uploads also needed stronger default link targeting based on current user-selected context.
- `Files`:
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: No.
- `Verify`:
  - Person upload path now sends `entity_type=person` and `entity_id=<personId>` when creating attribute rows.
  - Media tab launches wizard with preselected people/households from active linked filters.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-09 (duplicate detection compatibility: legacy metadata fallback + checksum writes)

- `Change`: Updated wizard duplicate detection to support legacy media metadata without `checksumSha256` using a compatibility fingerprint fallback (`sizeBytes|width|height|mimeType`), and added SHA-256 checksum persistence on new person/household uploads.
- `Type`: Bugfix, Compatibility
- `Why`: Duplicate side-by-side confirm did not appear for older library assets because duplicate scan only matched checksum and many historical records lacked checksum fields.
- `Files`:
  - `src/components/media/MediaAttachWizard.tsx`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
- `Data Changes`: No schema change. New uploads now store `checksumSha256` in `media_metadata`.
- `Verify`:
  - Uploading an existing image now flags duplicate candidates even when existing record metadata predates checksum support.
  - New uploads include checksum in metadata for stronger future duplicate matching.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-09 (duplicate UX cleanup: remove redundant skip + add direct save)

- `Change`: Refined duplicate decision UX by hiding generic "Skip Image" for duplicate-flagged items and adding direct "Save" action on the final per-item screen (alongside Review).
- `Type`: UX
- `Why`: Duplicate flow had redundant controls ("skip/do not import duplicate") and required extra navigation to save.
- `Files`:
  - `src/components/media/MediaAttachWizard.tsx`
- `Data Changes`: No.
- `Verify`:
  - Duplicate-flagged item shows only Duplicate/Not Duplicate decision controls.
  - Final per-item screen provides both Review and Save actions.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-09 (duplicate decision expansion + shared-link targets for bulk metadata)

- `Change`: Extended duplicate actions to include `Duplicate (Skip Import)`, `Not A Duplicate (Import)`, and `New Image Is Better (Overwrite Existing)`; removed redundant top duplicate preview image; added shared people/household link targeting in Shared Metadata step and apply-to-all behavior.
- `Type`: UX, Orchestration
- `Why`: Duplicate flow needed clearer non-redundant decision options and bulk metadata step needed one-pass link assignment across selected items.
- `Files`:
  - `src/components/media/MediaAttachWizard.tsx`
  - `src/lib/media/attach-orchestrator.ts`
- `Data Changes`: No schema change.
- `Verify`:
  - Duplicate item now presents exactly three decision buttons, with no extra redundant preview.
  - Shared Metadata allows selecting link targets and applies them to all selected items.
  - `Overwrite Existing` removes selected-target links to old duplicate file and links new upload.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-09 (selected-photo delete + per-file progress + household permission guard)

- `Change`: Added delete action in Media Library selected-photo editor (removes current person/household links for selected file), added per-file wizard save progress statuses/bars, and added pre-save household permission probe to block unauthorized household-target saves before upload attempts.
- `Type`: UX, Reliability
- `Why`: Users needed direct selected-photo deletion outside the add wizard, clearer visibility into long-running save operations, and earlier handling of household admin permission limits that previously surfaced as late `unauthorized` upload failures.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
  - `src/components/media/MediaAttachWizard.tsx`
  - `src/lib/media/attach-orchestrator.ts`
- `Data Changes`: No.
- `Verify`:
  - Selected photo editor includes a `Delete` action that unlinks selected file from linked people/households.
  - Wizard review/save shows per-item progress states (`pending/working/uploaded/linked/skipped/failed`) with progress bars and status text.
  - Saving with household targets now pre-checks permissions and shows a clear message instead of late `Failed to upload image to household | unauthorized`.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-09 (media library selected-link refresh cache bypass)

- `Change`: Added explicit `noCache` support to media search API and updated Media Library selected-photo association refresh calls to request uncached results.
- `Type`: Bugfix, Reliability
- `Why`: Linking from selected image in Media Library could appear to fail because post-link association refresh read a 20s cached `photos/search` response and showed stale links.
- `Files`:
  - `src/app/api/t/[tenantKey]/photos/search/route.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: No.
- `Verify`:
  - Link a person/household from selected-image editor and confirm `Linked To` updates immediately without waiting for cache expiry.
  - General media library browsing/search cache behavior remains unchanged.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-09 (media library add-link persistence + delete parity hardening)

- `Change`: Fixed household `Add Child` so new children are immediately reclassified from default `undeclared` to the correct family-group relationship type after parent edges are created.
- `Type`: Bugfix, Data Integrity
- `Why`: Root cause was the household child-create route inserting `PersonFamilyGroups` rows as `undeclared` and writing parent relationships, but never running family-group relationship-type reconciliation. That left correctly-parented children stuck as unassigned in the family group.
- `Files`:
  - `src/app/api/t/[tenantKey]/households/[householdId]/children/route.ts`
- `Data Changes`: No schema change. New child-add operations now update `PersonFamilyGroups.family_group_relationship_type` immediately through the existing reconciliation path.
- `Verify`:
  - From `Household -> Children -> Add Child`, save a new child and confirm the child no longer remains in `Needs Placement`.
  - Confirm the child appears with `Direct` family relationship after save.
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

- `Change`: Fixed Media Library selected-image add-link persistence by creating direct OCI person media links when linking from person attribute API, added dedicated person-photo unlink API, and updated Media Library mutation refreshes to force uncached library reads after add/remove/delete actions.
- `Type`: Bugfix, Reliability
- `Why`: Root cause was add-link writes only creating `entity_type=attribute` media links while Media Library chip/list behavior depended on direct person linkage; delete/unlink also missed person-level media links and could leave stale results due to cache.
- `Files`:
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/[photoId]/route.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: No schema change.
- `Verify`:
  - From Media Library selected-image editor, add person link and confirm chip appears immediately and persists after close/reopen.
  - Delete selected media links and confirm the item no longer appears in linked library results for that family/person context.
  - Person unlink from selected-image editor removes chip immediately and remains removed after refresh.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-10 (final OCI person attribute/media contract cleanup)

- `Change`: Removed the last active runtime dependency on the legacy person-attribute adapter by switching person attribute GET/PATCH/DELETE and person photo upload flows to canonical `Attributes` + OCI media-link reads, added canonical helpers for attribute-with-media and primary-photo resolution, fixed test import paths plus media-link `sortOrder` propagation, and deleted the obsolete `person-legacy` adapter plus dead legacy compatibility person-attribute exports/types.
- `Type`: Bugfix, Cleanup, Compatibility
- `Why`: Active person/media routes were still reading through a legacy sheet-shaped compatibility adapter even after OCI became the only supported runtime backend, which kept diagnosis harder and could flatten media ordering metadata on update paths.
- `Files`:
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/attributes/[attributeId]/route.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `legacy OCI transition adapter`
  - `src/lib/attributes/store.ts`
  - `src/lib/attributes/media-response.ts`
  - `src/lib/attributes/types.ts`
  - `src/lib/google/types.ts`
  - `src/lib/data/runtime.ts`
  - `src/lib/attributes/person-legacy.ts` (deleted)
  - `src/lib/media/upload.test.ts`
  - `src/lib/tenant/guard.test.ts`
- `Data Changes`: No schema change. Runtime reads/writes now use canonical OCI attribute/media rows directly in active person routes.
- `Verify`:
  - `npm run lint` passes.
  - `npx tsc --noEmit` passes.
  - Search for `person-legacy`, `PersonAttributeRecord`, `getPersonAttributes(`, and `getPrimaryPhotoFileIdFromAttributes(` in `src` returns no matches.
  - Local `npm run build -- --no-lint` still fails on Windows with the pre-existing `spawn EPERM` environment error before app compile output.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-20 (story workspace step-2 picklist parity + unified in-panel review)

- `Change`: Updated Story Import Workspace so Step 2 uses definition-driven picklists for `Attribute Type` and `Type Category` (same source as Add Attribute), added detail suggestions, removed both legacy draft-review buttons, and made the left panel support Step 2 draft queue navigation/select.
- `Type`: UX Consistency, Bugfix
- `Why`: Root cause was a split review flow: Step 2 used free-text fields and legacy handoff buttons, so behavior diverged from Add Attribute and required extra clicks through old review routes.
- `Files`:
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: No.
- `Verify`:
  - Story Import Workspace Step 2 shows dropdown-style selections for type and type category.
  - Left panel no longer shows `Open Draft Review` or `Open Classic Draft Review`.
  - Left panel supports selecting/cycling drafts while Step 2 form on the right updates accordingly.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-20 (date mode tri-state + story step-1 ask-ai consolidation)

- `Change`: Added tri-state attribute date mode support (`No Date`, `Date`, `Range`) across definitions API, normalization, admin editor, and attribute add/edit behavior; also consolidated Story Workspace Step 1 guidance into one `Ask AI` input + response stream and removed the separate guidance/missing-facts fields and `Ask AI About Step 1` action.
- `Type`: UX Consistency, Bugfix
- `Why`: Root cause was split logic. Date behavior was constrained to `single|range` with event-centric assumptions, and Step 1 guidance was fragmented across multiple controls that all mapped to one refinement intent.
- `Files`:
  - `src/lib/attributes/event-definitions-types.ts`
  - `src/lib/attributes/event-definitions.ts`
  - `src/lib/attributes/definition-defaults.ts`
  - `src/app/api/t/[tenantKey]/attribute-definitions/route.ts`
  - `src/components/AttributeDefinitionsAdmin.tsx`
  - `src/components/AttributesModal.tsx`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: No schema change.
- `Verify`:
  - Attribute definition type editor offers `No Date`, `Date`, and `Range` for all types.
  - Attribute add/edit form hides date controls for `No Date`, shows one date for `Date`, and start/end for `Range`.
  - Date-required validation applies only when selected mode is `Date` or `Range`.
  - Story workspace Step 1 shows a single `Ask AI` input/response area and no longer shows separate guidance/missing-facts controls.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-20 (ai documentarian workflow, no extraction modes, planning-rule update)

- `Change`: Updated AI story extraction to an expert-documentarian flow that supports single-story vs multi-vignette proposals, removed extraction-mode controls/contracts, and made draft regeneration follow iterative user/AI interaction guidance. Added repo operating-rule update requiring agreed multi-step designs to be written to `TODO.md` before implementation, and added the full AI redesign plan entry.
- `Type`: UX Consistency, AI Workflow, Process
- `Why`: Root cause was a constrained import model that forced one primary story and mode toggles (`story/balanced/resume`) instead of iterative guidance-based refinement, which limited intelligent multi-vignette extraction and user-directed adjustment.
- `Files`:
  - `AGENTS.md`
  - `TODO.md`
  - `src/components/PersonEditModal.tsx`
  - `src/app/api/t/[tenantKey]/people/[personId]/story-import/route.ts`
  - `src/lib/ai/story-import.ts`
  - `src/lib/ai/story-chat.ts`
- `Data Changes`: No schema change.
- `Verify`:
  - Story import request payload no longer accepts/uses extraction mode.
  - Story workspace no longer displays extraction mode chips.
  - Regeneration uses accumulated AI/user conversation guidance.
  - Import prompt supports one or multiple story-vignette outputs and retains supporting fact extraction.
  - At least one story proposal is still guaranteed via fallback when model output is incomplete.
  - `npx tsc --noEmit` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-20 (oci media migration tooling + todo execution plan)

- `Change`: Added a detailed TODO execution plan for migrating existing media to OCI Object Storage with thumbnail generation, and added a new migration script plus npm commands for dry-run/apply execution.
- `Type`: Infra Tooling, Process
- `Why`: Existing uploads can generate thumbnails, but legacy files were not migrated to OCI originals + thumbnails. A controlled migration tool is needed to backfill safely and idempotently.
- `Files`:
  - `TODO.md`
  - `package.json`
  - `scripts/oci-object-media-migrate.cjs`
- `Data Changes`: No direct schema change. Script updates `MediaAssets` metadata and storage provider during apply runs.
- `Verify`:
  - `npm run media:oci:migrate:dryrun` executes and reports scan summary without DB writes.
  - `npm run media:oci:migrate:apply` is available for controlled migration execution.
  - Script supports `--limit` and optional `--tenant` filtering.
- `Rollback Notes`: Revert commit; no runtime path cutover is included in this change.
- `Design Decision Change`: No design decision change.
## 2026-03-20 (oci media migration execution + safe oci-first photo reads)

- `Change`: Fixed migration candidate detection in OCI media migration script, executed staged + full migration for existing media assets, propagated migrated metadata to media links, and added runtime OCI-first media read resolution with Drive fallback for safe transition.
- `Type`: Infra, Migration, Runtime Fallback
- `Why`: Root cause was mixed storage state. Existing media had not been backfilled to OCI originals/thumbnails, and runtime retrieval still assumed legacy source-only reads.
- `Files`:
  - `scripts/oci-object-media-migrate.cjs`
  - `src/lib/oci/object-storage.ts`
  - `src/lib/google/photo-resolver.ts`
- `Data Changes`: Existing `MediaAssets` rows and linked `MediaLinks.media_metadata` were updated during migration apply runs to include OCI object pointers (`originalObjectKey`, `thumbnailObjectKey`) and `storage_provider=oci_object`.
- `Verify`:
  - Dry-run staged check succeeded with candidates detected.
  - Apply batch (`--limit 10`) succeeded.
  - Full apply succeeded.
  - Post-run DB verification showed all assets migrated (`73/73`) with original and thumbnail object metadata present.
  - Runtime keeps Drive fallback if OCI object read fails.
- `Rollback Notes`: Revert code commit; data rollback would require a dedicated reverse migration if needed.
- `Design Decision Change`: No design decision change.
## 2026-03-20 (oci upload write cutover + thumbnail/object variant delivery)

- `Change`: Switched new person/household media uploads from Drive writes to OCI object writes (original + generated thumbnail), persisted OCI object pointers in media metadata, stored new assets as `storage_provider=oci_object`, and updated photo delivery to request preview variants so compact surfaces use OCI thumbnails while detail views continue using originals.
- `Type`: Runtime, Media Storage, Performance
- `Why`: Root cause was partial cutover. Existing code only migrated old assets and used OCI-first reads, but new uploads still wrote to Drive and preview routing could not select OCI thumbnail objects for list/grid usage.
- `Files`:
  - `src/app/api/t/[tenantKey]/people/[personId]/photos/upload/route.ts`
  - `src/app/api/t/[tenantKey]/households/[householdId]/photos/upload/route.ts`
  - `src/lib/attributes/person-media.ts`
  - `src/lib/oci/object-storage.ts`
  - `src/lib/google/photo-resolver.ts`
  - `src/lib/google/photo-path.ts`
  - `src/app/viewer/photo/[fileId]/route.ts`
  - `src/app/t/[tenantKey]/viewer/photo/[fileId]/route.ts`
  - `src/lib/media/ids.ts`
- `Data Changes`: No schema change. New upload rows now persist OCI object metadata (`objectStorage.originalObjectKey`, `objectStorage.thumbnailObjectKey`) and `storage_provider=oci_object`.
- `Verify`:
  - `npx tsc --noEmit` passes.
  - `npm run build` passes.
  - New person/household uploads produce OCI-backed media metadata and media assets with `storage_provider=oci_object`.
  - Preview image URLs use `variant=preview` when OCI thumbnail object metadata exists.
  - Full-size views still resolve to original object content.
- `Rollback Notes`: Revert commit to restore previous upload/write and resolver behavior.
- `Design Decision Change`: No design decision change.
## 2026-03-20 (ai story chat empty-answer fix + stronger multi-vignette split guidance)

- `Change`: Fixed AI Story Chat no-answer failures by using resilient response text extraction across response shapes and by sending chat context as a normalized transcript input. Also strengthened story-import prompt guidance for multi-vignette splitting and adjusted proposal dedupe so distinct story titles are less likely to collapse into one proposal.
- `Type`: Bugfix, AI Workflow
- `Why`: Root cause was mixed API-shape fragility. Story chat depended only on `response.output_text` and could return empty despite valid model output in other response content shapes; additionally, story extraction could still under-split by prompt ambiguity and over-aggressive dedupe keys.
- `Files`:
  - `src/lib/ai/story-chat.ts`
  - `src/lib/ai/story-import.ts`
- `Data Changes`: No schema or data migration changes.
- `Verify`:
  - `npx tsc --noEmit` passes.
  - Story chat requests return an answer even when model output is surfaced outside `output_text` convenience field.
  - Multi-vignette prompts now explicitly request separate stories for distinct arcs (e.g., depression context vs home narrative).
  - Story proposal dedupe now includes label, reducing accidental merge of distinct story proposals.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-20 (preview-avatar routing + resolver query optimization + reduced first-story bias)

- `Change`: Added avatar/list preview path helper and switched key people surfaces to request preview variants; replaced OCI media lookup full-table cache scans with direct lookup-by-file-id query + per-file TTL cache; reduced first-story bias in AI story post-processing for multi-vignette imports by using proposal-scoped normalization and only applying title/date hints automatically when a single story proposal exists.
- `Type`: Performance, AI Workflow, Runtime Optimization
- `Why`: Root causes were (1) multiple avatar/list paths still requesting original media payloads, (2) resolver cache rebuild scanning all `MediaAssets`, and (3) story normalization/hinting logic privileging first-story behavior even when multiple vignettes were returned.
- `Files`:
  - `src/lib/google/photo-path.ts`
  - `src/components/home/BirthdaysSection.tsx`
  - `src/components/PeopleDirectory.tsx`
  - `src/components/ViewerPeopleGrid.tsx`
  - `src/components/PersonEditModal.tsx`
  - `src/lib/oci/tables.ts`
  - `src/lib/google/photo-resolver.ts`
  - `src/lib/ai/story-import.ts`
- `Data Changes`: No schema change.
- `Verify`:
  - `npx tsc --noEmit` passes.
  - `npm run build` passes.
  - Avatar/list requests now call preview route variant in updated components.
  - OCI object resolution no longer relies on periodic full-table media scans.
  - Multi-vignette story imports preserve proposal-specific titles/details more reliably and avoid first-story-only hint overrides when multiple stories are present.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-21 (story workspace exact prompt visibility)

- `Change`: Added a read-only "Exact Prompt Sent To AI" field directly under the Story Workspace `Generate Drafts` action so users can inspect the full instructions and input payload used for each story-import request.
- `Type`: UX Transparency, AI Debuggability
- `Why`: Root cause was opaque AI behavior during extraction tuning. Users could not verify the exact prompt being sent, making prompt-quality diagnosis and iterative refinement difficult.
- `Files`:
  - `src/lib/ai/story-import.ts`
  - `src/app/api/t/[tenantKey]/people/[personId]/story-import/route.ts`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: No schema change.
- `Verify`:
  - `npx tsc --noEmit` passes.
  - Story Workspace shows full prompt text after `Generate Drafts` runs.
  - Prompt field appears directly below `Generate Drafts` and is read-only.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-21 (person-centered story extraction prompt tightening)

- `Change`: Updated the AI story-import prompt rules to enforce person-centered extraction, tighter story-scope control, stricter supporting-fact filtering, an explicit relevance test, and prioritization toward the subject's lived environment and formative context.
- `Type`: AI Prompt Quality, Extraction Precision
- `Why`: Root cause was over-extraction of side facts and insufficient subject-centering, which produced too many fragmented or context-only proposals that were not core to the current person's life narrative.
- `Files`:
  - `src/lib/ai/story-import.ts`
- `Data Changes`: No schema change.
- `Verify`:
  - `npx tsc --noEmit` passes.
  - Prompt text now includes `PERSON-CENTERED EXTRACTION RULES`, `STORY SCOPE CONTROL`, `RELEVANCE TEST`, and `PRIORITIZATION RULE`.
  - Existing JSON response schema and allowed category/type constraints remain unchanged.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
# Change Summary

## 2026-03-27 (multi-tenant session refresh paths)

- `Change`: Added feature-flag-aware tenant access refresh paths so family switches no longer 401/403 when the session is missing the target tenant: middleware now defers to server guard when `ENABLE_MULTI_TENANT_SESSION` is on, the family-group switch API refreshes access from the database when needed, and `accessibleTenants` is typed on the session shape.
- `Type`: Auth Reliability, Tenant Switching
- `Why`: Root cause was the single-tenant session check in middleware and the switch API, which blocked valid multi-family users before the server guard could refresh access.
- `Files`:
  - `src/middleware.ts`
  - `src/app/api/family-groups/active/route.ts`
  - `src/types/next-auth.d.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` (fails locally without secret env vars; rely on CI with real env).
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-27 (login easter-egg + clearer reset CTA)

- `Change`: Hid Google sign-in behind an easter egg (enter username `Stephen Estes` to reveal), simplified the first-time instructions, and restyled “Forgot Password?” as a button.
- `Type`: Auth UX
- `Why`: Avoided confusing most users with Google while still allowing the super-access account to sign in; made password reset more discoverable.
- `Files`:
  - `src/components/LoginPageClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` not rerun here (local build requires secret env; rely on CI).
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-27 (add logo to login)

- `Change`: Added the application logo to the login card header.
- `Type`: Auth UX
- `Why`: Branding/recognition on the login surface.
- `Files`:
  - `src/components/LoginPageClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run build` not rerun here (local build requires secret env; rely on CI).
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-27 (media modal tab row + description textarea)

- `Change`: Kept Details/Metadata/AI tab buttons on a single row and enlarged the description editor to a 2-row textarea.
- `Type`: UI polish
- `Why`: Align tab layout and give more room for descriptions.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`:
  - Not rerun locally (build requires secret env; rely on CI).
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-27 (AI tab face detection and linking)

- `Change`: Added on-demand face detection on the Media modal AI tab (OCI Vision), overlays bounding boxes, lists detected faces, and lets you link a face to a person or mark as not family with a label. Adds debug JSON showing call timings.
- `Type`: Feature, Media AI
- `Why`: Allow manual, opt-in face extraction/linking without running intelligence automatically.
- `Files`:
  - `src/app/api/t/[tenantKey]/photos/[fileId]/faces/route.ts`
  - `src/app/api/t/[tenantKey]/photos/[fileId]/faces/[faceId]/associate/route.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: Uses existing face instance/match tables; no new schema.
- `Verify`:
  - Not rerun locally (build requires secret env; rely on CI).
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-28 (AI tab loads only on demand)

- `Change`: AI tab no longer auto-loads faces; user must click Detect/Load. Improved empty state copy and tightened face overlay layout.
- `Type`: UX polish
- `Why`: Avoid unnecessary network calls and reduce noise when switching tabs.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`: Build not rerun locally (requires secrets); rely on CI.
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-28 (AI face detect error reporting)

- `Change`: Face-detect API now returns structured errors and timings; UI surfaces error/debug info on the AI tab.
- `Type`: Observability, Error UX
- `Why`: Diagnose Vision failures (e.g., 500) with clear user-visible feedback instead of silent blanks.
- `Files`:
  - `src/app/api/t/[tenantKey]/photos/[fileId]/faces/route.ts`
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None.
- `Verify`: Build not rerun locally (requires secrets); rely on CI.
- `Rollback Notes`: Revert this commit.
- `Design Decision Change`: No design decision change.

## 2026-03-21 (vignette segmentation anti-merging prompt update)

- `Change`: Updated story-import prompt segmentation instructions to improve vignette splitting by section/theme detection and explicit anti-merging guidance, including section/theme splitting rules, multiple-vignette tests, anti-merging constraints, and a tie-breaker preferring multiple proposals when headings/themes differ.
- `Type`: AI Prompt Quality, Segmentation Precision
- `Why`: Root cause was over-merging adjacent but distinct narrative sections into one broad story proposal, reducing extract quality for multi-part narratives.
- `Files`:
  - `src/lib/ai/story-import.ts`
- `Data Changes`: No schema change.
- `Verify`:
  - `npx tsc --noEmit` passes.
  - Prompt text now includes section/theme splitting and anti-merging rule blocks.
  - Existing JSON schema and attribute/category constraints remain unchanged.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-21 (fix Vercel OCI helper build blocker)

- `Change`: Updated the root-level OCI object-storage diagnostic helper to read its required env vars directly instead of importing a separate local-only helper module.
- `Type`: Build Reliability, Deployment Unblock
- `Why`: Root cause was Vercel production builds failing on `Cannot find module './ociConfig'` because `lib/ociTest.ts` imported `lib/ociConfig.ts`, while `.gitignore` excluded `lib/ociConfig.ts` from git. That blocked the redeploy needed to apply current OCI environment variables in production.
- `Files`:
  - `lib/ociTest.ts`
- `Data Changes`: No schema change.
- `Verify`:
  - `npm run build` passes.
  - Production deploy is no longer blocked by `lib/ociTest.ts` importing a git-ignored module.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.
## 2026-03-21 (photo intelligence request sends session credentials explicitly)

- `Change`: Updated the Media Library photo-intelligence `POST` request to send cookies explicitly with `credentials: "same-origin"` when calling the tenant-scoped intelligence endpoint.
- `Type`: Auth Reliability, Media Suggestions
- `Why`: Root cause was the photo-intelligence modal surfacing plain `unauthorized` from the app endpoint before OCI Vision ran. The failing path was the client-side fetch to `/api/t/[tenantKey]/photos/[fileId]/intelligence`, which needed to send the signed-in session cookie explicitly on the protected request.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: No schema change.
- `Verify`:
  - `npm run build` passes.
  - Opening a photo and selecting `Generate Suggestions` no longer fails immediately with plain `unauthorized` before Vision debug can populate.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (person modal media load fix across family groups)

- `Change`: Fixed person-modal media loading failures by hardening OCI media-link sort ordering against non-numeric `sort_order` values and loading person attribute media links across all accessible family groups (not just the active one). Also renamed the person modal tab label from `Pictures` to `Media` and updated related empty/search text.
- `Type`: Bug fix, Access scope, UI copy
- `Why`: Root cause was the attribute media query path failing in OCI when `media_links.sort_order` contained non-numeric values (`TO_NUMBER(...)` conversion failure), plus person media links being scoped to only the active family group.
- `Files`:
  - `src/lib/oci/tables.ts`
  - `src/lib/attributes/store.ts`
  - `src/app/api/t/[tenantKey]/attributes/route.ts`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None required for this release (query hardening prevents bad `sort_order` values from crashing reads).
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from consistent `C:\\Users\\...` path on Windows).
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (person modal media direct URL loading)

- `Change`: Extended tenant-attributes media payloads with direct OCI `previewUrl`/`originalUrl` values and updated Person modal `Media` tiles/detail/large preview to prefer direct URLs with per-file proxy fallback.
- `Type`: Performance, Reliability, Media UX
- `Why`: Root cause was Person modal media still loading primarily through per-image proxy routes, causing avoidable failures/latency compared with the media-library direct-loading model.
- `Files`:
  - `TODO.md`
  - `src/lib/attributes/types.ts`
  - `src/lib/attributes/store.ts`
  - `src/lib/attributes/media-response.ts`
  - `src/app/api/t/[tenantKey]/attributes/route.ts`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from consistent `C:\\Users\\...` path on Windows).
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (person modal media root-cause fix: missing/duplicate tiles)

- `Change`: Person modal media list now expands all media links (not just the first link per attribute), deduplicates by `fileId`, and uses file-id selection for tile/detail state. Preview loading now falls back in this order: direct preview URL -> direct original URL -> proxy.
- `Type`: Bug fix, Media reliability
- `Why`: Root cause was `toPersonMediaAttributes` only returning the primary media link per attribute, which hid additional linked files, while UI selection keyed on `attributeId` and could collide when one attribute had multiple files. Proxy-only fallback also surfaced avoidable `403` failures.
- `Files`:
  - `src/lib/attributes/media-response.ts`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None (code-path fix; no schema/data mutation).
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from consistent `C:\\Users\\...` path on Windows).
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (person media tab shows all linked images across family groups)

- `Change`: Updated tenant attributes person-media load path to query attribute media links across all families (no tenant-family gate for this person-media query path), while still requiring an authenticated session.
- `Type`: Access scope behavior, Media visibility
- `Why`: Requested to display every image linked to the person, regardless of active family group scope.
- `Files`:
  - `src/app/api/t/[tenantKey]/attributes/route.ts`
  - `src/lib/attributes/store.ts`
  - `src/lib/oci/tables.ts`
  - `designchoices.md`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from consistent `C:\\Users\\...` path on Windows).
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Updated `designchoices.md` (2026-03-29 Person media access scope).

## 2026-03-29 (auth session resilience to transient DB failures)

- `Change`: Hardened NextAuth JWT callback refresh logic to avoid throwing on transient OCI access errors; now falls back to cached token state instead of collapsing session to global `401`.
- `Type`: Reliability, Auth/session
- `Why`: Root cause for broad `401 unauthorized` spikes is session token refresh failures when DB lookups fail mid-session.
- `Files`:
  - `src/lib/auth/options.ts`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from consistent `C:\\Users\\...` path on Windows).
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (media modal AI link now refreshes Details chips immediately)

- `Change`: Updated media modal AI face association flow to reload selected media detail after successful person association so the Details tab `Linked to` chips reflect the new link immediately. Also switched face-saving state updates to functional `setState` to avoid stale-state races.
- `Type`: Bug fix, UI state synchronization
- `Why`: Root cause was the AI associate path refreshing only face state (`loadFaces`) while the Details chip list is sourced from `selectedPhotoAssociations`, which is populated by media-detail load.
- `Files`:
  - `src/components/MediaLibraryClient.tsx`
- `Data Changes`: None (code-path fix only).
- `Verify`:
  - `npm run lint` passes.
  - Manual flow: Media modal -> AI tab -> associate face to person -> Details tab shows new linked-person chip without closing/reopening modal.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-03-29 (person modal media now includes direct person links, not only attribute links)

- `Change`: Extended person-attributes API payload to include `directMediaLinks` for person-level media associations that are not attached to an attribute, and updated Person modal media-state loading to merge those links with attribute-linked media, deduped by `fileId`.
- `Type`: Bug fix, Data-path parity
- `Why`: Root cause was a query/path mismatch: Media Library person filter counted direct `media_links` where `entity_type='person'`, while Person modal only rendered media from `/attributes` (attribute-backed links). This caused lower counts in Person modal.
- `Files`:
  - `src/app/api/t/[tenantKey]/attributes/route.ts`
  - `src/components/PersonEditModal.tsx`
- `Data Changes`: None (code-path read merge only).
- `Verify`:
  - `npm run lint` passes.
  - Person modal `Media` tab now includes files linked directly to the person (for example via AI face-associate) even when no attribute row exists.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-04-04 (share composer uses Add Media modal + thread-seeded group creation)

- `Change`: Updated Share thread compose to remove the legacy inline file input/upload path and use the shared `MediaAttachWizard` via a single `Choose File` button. Added thread-member preselection into the wizard so attached media follows existing person-link behavior. Also completed custom-group seed behavior so `Start From Share Group` loads members from the selected existing share thread.
- `Type`: UX consistency, Reliability, Share flow
- `Why`: Root cause was an incomplete refactor where the share composer still rendered legacy upload controls and stale state references (`selectedFile`, `selectedTaggedPersonIds`, `uploadMediaPost`) instead of the shared add-media flow. Group seeding also needed to derive from existing share-thread membership rather than quick-audience assumptions.
- `Files`:
  - `src/components/shares/SharesClient.tsx`
  - `src/lib/media/attach-orchestrator.ts`
- `Data Changes`: None (code-path only).
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes (from canonical path `C:\\Users\\steph\\the-eternal-family-link`).
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-04-05 (shares delete/archive operations for threads, conversations, and comments)

- `Change`: Added Shares delete APIs for threads, conversations, and post comments, implemented as archive/soft-delete status updates with creator-only mutation rules. Also hardened Shares read/post/upload/read-state routes so archived conversations are treated as not found, and exposed creator metadata in thread/conversation payloads for UI delete authorization.
- `Type`: Bug fix, Shares lifecycle control, Access control hardening
- `Why`: Root cause was missing delete lifecycle support in the new Shares conversation model: users could create content but had no supported way to remove mistaken/obsolete threads/conversations/comments, and archived items were not consistently excluded from active routes.
- `Files`:
  - `src/lib/oci/tables.ts`
  - `src/app/api/t/[tenantKey]/shares/threads/route.ts`
  - `src/app/api/t/[tenantKey]/shares/threads/[threadId]/route.ts`
  - `src/app/api/t/[tenantKey]/shares/threads/[threadId]/conversations/route.ts`
  - `src/app/api/t/[tenantKey]/shares/threads/[threadId]/conversations/[conversationId]/route.ts`
  - `src/app/api/t/[tenantKey]/shares/threads/[threadId]/conversations/[conversationId]/read/route.ts`
  - `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/route.ts`
  - `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/upload/route.ts`
  - `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/[postId]/comments/route.ts`
  - `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/[postId]/comments/[commentId]/route.ts`
  - `src/components/shares/SharesClient.tsx`
- `Data Changes`: None (code-path and route behavior only).
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes from canonical path `C:\\Users\\steph\\the-eternal-family-link`.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-04-05 (shares comment ellipsis actions: edit + delete)

- `Change`: Added per-comment corner ellipsis (`...`) actions in Shares conversation view with `Edit` and `Delete` options for authorized users. Implemented inline comment edit UX (draft, save, cancel) and added `PATCH` support for share post comments on the comment-id API route.
- `Type`: UX, Bug fix, Shares comment lifecycle
- `Why`: Root cause was incomplete delete/edit feature wiring: comment mutation APIs existed only partially and the comment bubble UI provided no discoverable action surface, so users could not edit/delete from the conversation thread.
- `Files`:
  - `src/components/shares/SharesClient.tsx`
  - `src/app/api/t/[tenantKey]/shares/threads/[threadId]/posts/[postId]/comments/[commentId]/route.ts`
- `Data Changes`: None (code-path behavior only; no schema/data migration).
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes from canonical path `C:\\Users\\steph\\the-eternal-family-link`.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-04-05 (shares conversation ellipsis actions: edit + delete, creator-only)

- `Change`: Added per-conversation corner ellipsis (`...`) actions in Shares with inline `Edit` and `Delete` options, and implemented conversation-title edit support on the conversation-id API route.
- `Type`: UX, Bug fix, Access control hardening
- `Why`: Root cause was incomplete conversation lifecycle tooling after the thread/comment deletion work: conversations had no discoverable edit/delete surface, and creator-only enforcement for conversation mutations was not consistently implemented end-to-end.
- `Files`:
  - `src/components/shares/SharesClient.tsx`
  - `src/app/api/t/[tenantKey]/shares/threads/[threadId]/conversations/[conversationId]/route.ts`
  - `src/lib/oci/tables.ts`
- `Data Changes`: None (code-path behavior only; no schema/data migration).
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes from canonical path `C:\\Users\\steph\\the-eternal-family-link`.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-04-06 (shares thread/conversation load performance pass)

- `Change`: Improved Shares loading performance by removing redundant conversation-read loops, adding a lightweight thread-members API, and replacing hot thread/conversation list correlated subqueries with CTE + join/window aggregation queries. Added a person-first thread-members index to support any-family thread inbox lookups.
- `Type`: Performance, Query optimization, Shares reliability
- `Why`: Root cause was cumulative load latency from redundant API round trips (`posts?limit=1` used only for members), extra conversation-read membership/requery loops, and repeated correlated subqueries for unread/latest metadata in thread and conversation list SQL paths.
- `Files`:
  - `src/components/shares/SharesClient.tsx`
  - `src/app/api/t/[tenantKey]/shares/threads/[threadId]/conversations/route.ts`
  - `src/app/api/t/[tenantKey]/shares/threads/[threadId]/members/route.ts`
  - `src/lib/oci/tables.ts`
- `Data Changes`: No schema migration required. Runtime compatibility path now creates an additional OCI index on `share_thread_members(person_id, is_active, thread_id, family_group_key)` if missing.
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` passes from canonical path `C:\\Users\\steph\\the-eternal-family-link`.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-04-06 (image cropping fix across media surfaces)

- `Change`: Updated non-avatar image surfaces to render full images without forced crop by switching key preview/tile/detail surfaces from `object-fit: cover` to `object-fit: contain`, while retaining avatar-focused surfaces on `cover`.
- `Type`: Bug fix, UX consistency
- `Why`: Root cause was mixed image-fit usage where content/media surfaces reused avatar-style `cover` rules in constrained containers, causing portrait/landscape photos to be visibly cropped in Shares, media library previews, and person/household photo flows.
- `Files`:
  - `src/app/globals.css`
  - `src/components/MediaLibraryClient.tsx`
  - `src/components/shares/SharesClient.tsx`
  - `src/components/media/MediaAttachWizard.tsx`
- `Data Changes`: None (presentation-layer style behavior only).
- `Verify`:
  - `npm run lint` passes.
  - `npm run build` fails in this workspace due to an existing pre-render/casing issue (`/404` prerender `useContext` null with mixed path casing), not introduced by this change.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-04-13 (Famailink explicit in-law categories)

- `Change`: Expanded Famailink to represent supported in-laws as explicit one-hop relationship categories across the relationship model, family-graph derivation, preferences defaults, relationship preview/catalog, and tree rendering. Added a dedicated `In-Laws` tree section and new default rows for `parents_in_law`, `siblings_in_law`, `children_in_law`, `aunts_uncles_in_law`, `nieces_nephews_in_law`, and `cousins_in_law`.
- `Type`: Design-aligned feature expansion, Relationship modeling, UX clarity
- `Why`: Root cause was a model gap: Famailink only derived blood-line categories plus spouse, so `Both Sides` widened maternal/paternal blood lineage only and could never express by-marriage relatives. Making in-laws explicit fixes that ambiguity at the model level instead of overloading existing blood-relative controls.
- `Files`:
  - `TODO.md`
  - `designchoices.md`
  - `famailink/lib/model/relationships.ts`
  - `famailink/lib/family/store.ts`
  - `famailink/components/AccessPreferencesClient.tsx`
  - `famailink/app/tree/page.tsx`
- `Data Changes`: None. Existing Famailink OCI rule and derived-map tables are reused without schema changes.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Yes. Added the approved explicit in-law category decision to `designchoices.md`.

## 2026-04-13 (Famailink inclusive defaults + exception-first narrowing)

- `Change`: Switched Famailink to a broad inclusive default posture for the MVP. Missing default rows now synthesize broad subscription and sharing defaults at runtime, the preferences screen loads broad defaults before first save, and person exceptions default to `Exclude` so narrowing one person is faster.
- `Type`: UX, Runtime behavior, Product-default posture
- `Why`: Root cause was exclusive-by-absence behavior. With no saved default rows, Famailink fell through to `no matching rule`, which behaved as deny/no-share in runtime and made the preferences UI start from an unnecessarily restrictive state.
- `Files`:
  - `TODO.md`
  - `designchoices.md`
  - `famailink/lib/access/defaults.ts`
  - `famailink/lib/access/store.ts`
  - `famailink/lib/access/preview.ts`
  - `famailink/components/AccessPreferencesClient.tsx`
- `Data Changes`: None. Existing OCI rule tables are unchanged; inclusive defaults are synthesized in runtime/read paths.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Yes. Added the approved liberal inclusive default posture decision to `designchoices.md`.

## 2026-04-13 (Famailink deployment split runbook)

- `Change`: Documented the canonical deployment and verification path for the isolated `famailink-mvp` project, including the correct app root, env requirements, deploy command, post-deploy checks, and rollback guidance. Added a short production-deploy pointer to the Famailink README.
- `Type`: Documentation, Ops runbook
- `Why`: Root cause was operational ambiguity. The Famailink deploy path had been working, but the exact project/root-dir flow lived in chat history and memory instead of a canonical written runbook.
- `Files`:
  - `TODO.md`
  - `docs/deploy-runbook.md`
  - `famailink/README.md`
- `Data Changes`: None.
- `Verify`:
  - Runbook project name matches `famailink/.vercel/project.json`.
  - Documented env list matches Famailink runtime requirements.
  - Documented deploy command matches the successful production deploy path used for `famailink-mvp`.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-04-13 (Famailink login UX + local password reset)

- `Change`: Added show/hide password on the Famailink login page, added a visible `Forgot Password?` path, and implemented a Famailink-native local password reset flow with reset-token storage, Gmail delivery, reset pages/routes, and automatic sign-in after a successful reset.
- `Type`: UX, Auth usability, Local password recovery
- `Why`: Root cause was missing self-service recovery and missing common login affordances in the isolated Famailink app. Users on the local-only auth track had no way to reset a forgotten password, and the login page lacked baseline usability features that already exist in the main app.
- `Files`:
  - `TODO.md`
  - `docs/deploy-runbook.md`
  - `famailink/package.json`
  - `famailink/package-lock.json`
  - `famailink/README.md`
  - `famailink/app/login/page.tsx`
  - `famailink/app/forgot-password/page.tsx`
  - `famailink/app/reset-password/[token]/page.tsx`
  - `famailink/app/api/password-reset/request/route.ts`
  - `famailink/app/api/password-reset/[token]/route.ts`
  - `famailink/components/ForgotPasswordClient.tsx`
  - `famailink/components/PasswordResetClient.tsx`
  - `famailink/lib/auth/email.ts`
  - `famailink/lib/auth/password.ts`
  - `famailink/lib/auth/password-reset.ts`
- `Data Changes`: Additive OCI compatibility only. Famailink now ensures the canonical `password_resets` table and supporting indexes exist if missing; no destructive schema change or data migration.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change.

## 2026-04-13 (Famailink tree-driven preference modal)

- `Change`: Made Famailink tree cards directly actionable. Clicking a relative on `/tree` now opens a modal that shows that person's relationship context, current saved subscription/sharing readback, relationship-group defaults for that category, and person-only subscription/sharing overrides. The tree refreshes after save so the badges reflect the updated derived rows.
- `Type`: UX, Preferences workflow, Tree interaction
- `Why`: Root cause was a mismatch between the product mental model and the existing administration surface. Famailink preferences were table-first and abstract, even though users think in terms of real relatives in the tree rather than raw rule rows and exception lists.
- `Files`:
  - `TODO.md`
  - `designchoices.md`
  - `famailink/app/tree/page.tsx`
  - `famailink/components/TreeClient.tsx`
  - `famailink/app/globals.css`
- `Data Changes`: None. Existing Famailink defaults and person-exception routes/tables are reused unchanged.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Yes. Added the approved tree-first person preference surface decision to `designchoices.md`.

## 2026-04-14 (Famailink generic relationship rules tree)

- `Change`: Added a new authenticated Famailink route, `/rules-tree`, that renders broad subscription and sharing defaults in a generic relationship-tree layout inspired by the main EFL tree structure. The new surface edits the existing defaults model through the current defaults APIs and links cleanly with the person-tree and table-based preferences screens.
- `Type`: UX, Defaults workflow, Relationship-first administration
- `Why`: Root cause was that broad defaults were still administered primarily through tables even after the person tree became intuitive for exceptions. Defaults are about relationship groups, so they are easier to understand and test in a generic relationship tree than in a spreadsheet-style editor.
- `Files`:
  - `TODO.md`
  - `designchoices.md`
  - `famailink/app/rules-tree/page.tsx`
  - `famailink/components/RulesTreeClient.tsx`
  - `famailink/components/TreeClient.tsx`
  - `famailink/components/AccessPreferencesClient.tsx`
  - `famailink/app/globals.css`
  - `famailink/README.md`
- `Data Changes`: None. Existing Famailink defaults routes/tables are reused without schema changes.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Yes. Added the approved generic relationship rules tree decision to `designchoices.md`.

## 2026-04-14 (Famailink compact rules tree + narrowed in-law defaults)

- `Change`: Narrowed the supported Famailink in-law default model by removing `aunts_uncles_in_law` and `cousins_in_law` from the active relationship/default/tree surfaces, kept the remaining one-hop in-law groups, and compacted `/rules-tree` into a denser summary-first editor. Rules-tree nodes no longer use the decorative relationship orb, `Subs` and `Share` now render on the same row, subscriptions summarize as `B` / `M` / `P` / `-`, and sharing summarizes as `V` / `S` / `M` / `C` scope letters or `-`.
- `Type`: UX, Relationship-model refinement, Mobile compactness
- `Why`: Root cause was a mismatch between the approved MVP defaults surface and the actual rules-tree implementation. The tree still carried low-value in-law categories and used tall, verbose cards with decorative chrome, which made the screen harder to scan and navigate on mobile.
- `Files`:
  - `TODO.md`
  - `designchoices.md`
  - `famailink/lib/model/relationships.ts`
  - `famailink/lib/access/defaults.ts`
  - `famailink/lib/access/store.ts`
  - `famailink/lib/family/store.ts`
  - `famailink/components/RulesTreeClient.tsx`
  - `famailink/components/TreeClient.tsx`
  - `famailink/app/globals.css`
- `Data Changes`: None. Existing Famailink OCI defaults/exception tables and derived-map tables are unchanged. Old saved rows for removed categories are simply no longer surfaced by the active defaults/tree model.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Yes. Updated `designchoices.md` to narrow the supported in-law default categories and define the compact rules-tree shorthand behavior.

## 2026-04-14 (Famailink Administration tab and EFL-style tree shell)

- `Change`: Added a reusable Famailink app header with `Family Tree` and `Administration` tabs plus a user-circle account/build menu, added `/administration` as the management landing page, moved Rules Tree and Full Preferences into the Administration flow, added EFL/Famailink branding to login, made rules-tree generations collapsible, removed repeated edit instructions from rules-tree tiles, prevented rules-tree relationship-name wrapping, and reworked `/tree` into an EFL-inspired person-selection tree with a person detail modal. The person modal now has `Details` and `Inclusion Rules` tabs, with the existing subscription/sharing default and person-override controls under `Inclusion Rules`.
- `Type`: UX architecture, Navigation, Tree interaction, Branding
- `Why`: Root cause was surface sprawl from the MVP test harness. `/tree`, `/rules-tree`, and `/preferences` were all visible peers even though only `/tree` should be the main user experience and the other two are administration/diagnostic tools. The old tree also rendered relationship buckets rather than a person-first EFL-style tree with detail navigation.
- `Files`:
  - `TODO.md`
  - `designchoices.md`
  - `famailink/app/administration/page.tsx`
  - `famailink/app/login/page.tsx`
  - `famailink/app/tree/page.tsx`
  - `famailink/components/FamailinkChrome.tsx`
  - `famailink/components/AccessPreferencesClient.tsx`
  - `famailink/components/RulesTreeClient.tsx`
  - `famailink/components/TreeClient.tsx`
  - `famailink/app/globals.css`
- `Data Changes`: None. Existing Famailink defaults, person exceptions, and recompute/readback tables are reused unchanged.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Yes. Added the Administration/person-detail surface decision to `designchoices.md`.

## 2026-04-18 (Famailink person modal simplification)

- `Change`: Simplified the `/tree` person modal so the individual person tile edits only person-specific subscription and sharing exceptions. The modal no longer fetches or saves broad relationship defaults, removes default-rule controls such as subscription defaults, sharing defaults, default shared content, and side-default selectors, and now presents a compact Overview plus Updates & Sharing readback/edit flow.
- `Type`: UX, Preferences workflow, Tree interaction
- `Why`: Root cause was a stale control-plane mismatch. Earlier MVP work exposed broad relationship defaults and individual overrides in the same person modal, but later design moved broad defaults to Administration/Rules Tree while the modal still retained the older default editor and save paths.
- `Files`:
  - `TODO.md`
  - `famailink/components/TreeClient.tsx`
  - `famailink/app/globals.css`
- `Data Changes`: None. Existing subscription/sharing defaults, person-exception rows, recompute output, and auth behavior are unchanged.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
  - Confirmed `TreeClient` no longer references relationship-default modal controls or writes to the defaults APIs from the person modal.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: No design decision change. This aligns the person modal with the existing Administration/Rules Tree decision for broad defaults.

## 2026-04-18 (Famailink person checkbox controls)

- `Change`: Replaced the `/tree` person modal's subscription and sharing dropdowns with checkbox-first person controls. The modal now has a `Use relationship default` checkbox for updates, a direct updates checkbox for the selected person, a `Use relationship default` checkbox for sharing, and Vitals/Stories/Media/Conversations checkboxes for what the signed-in user shares with that person. Scoped sharing exception booleans now evaluate as exact per-scope outcomes, and the production validation script checks a reversible scoped sharing write.
- `Type`: UX, Preferences workflow, Access evaluation
- `Why`: Root cause was that the person modal still reflected exception storage vocabulary instead of the simple product action. Users should be able to make person-specific subscription/sharing changes without choosing abstract override modes.
- `Files`:
  - `TODO.md`
  - `designchoices.md`
  - `famailink/components/TreeClient.tsx`
  - `famailink/lib/access/preview.ts`
  - `famailink/app/globals.css`
  - `scripts/validate-famailink-production.cjs`
- `Data Changes`: None. Existing exception rows remain valid; scoped sharing rows are now interpreted as exact checked/unchecked scope outcomes.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Yes. Added the checkbox-first person-specific subscription/sharing control decision to `designchoices.md`.

## 2026-04-18 (Famailink stable compact person modal)

- `Change`: Reworked the `/tree` person modal into a stable fixed-height dialog using the blue-white Famailink tree/login surface colors. The modal now has fixed header, content, and footer regions with a scrollable content body, removes the extra header scope line, replaces full default checkbox rows with compact `Customize` / `Reset` actions, and keeps customized updates/sharing controls in tighter rows.
- `Type`: UX, Modal layout, Visual design
- `Why`: Root cause was that the modal used generic beige settings-card styling and variable-height centered content. Switching tabs changed the modal height and caused the dialog to recenter, while redundant default rows consumed too much screen space.
- `Files`:
  - `TODO.md`
  - `designchoices.md`
  - `famailink/components/TreeClient.tsx`
  - `famailink/app/globals.css`
- `Data Changes`: None.
- `Verify`:
  - `npm run lint --prefix famailink` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Yes. Added the stable compact person modal visual/layout behavior decision to `designchoices.md`.

## 2026-05-05 (Famailink admin invite flow)

- `Change`: Added a Famailink Administration `Invite User` surface, Famailink-side invite create/send APIs, a public Famailink invite-accept page, and direct signed-cookie login after local invite acceptance. The admin flow can create a copyable invite or send the email immediately when Gmail env vars are configured.
- `Type`: Admin onboarding, Local auth, Email integration
- `Why`: Root cause was a missing Famailink onboarding slice. Root EFL already had invite/email behavior, but Famailink had no equivalent admin UI or acceptance flow, which blocked second-user setup for Famailink Share and push-notification testing.
- `Files`:
  - `TODO.md`
  - `designchoices.md`
  - `docs/change-summary.md`
  - `docs/deploy-runbook.md`
  - `changeHistory.md`
  - `famailink/README.md`
  - `famailink/app/administration/page.tsx`
  - `famailink/app/administration/invite/page.tsx`
  - `famailink/app/api/invites/route.ts`
  - `famailink/app/api/invite/[token]/route.ts`
  - `famailink/app/invite/[token]/page.tsx`
  - `famailink/components/InviteAdminClient.tsx`
  - `famailink/components/InviteAcceptClient.tsx`
  - `famailink/lib/invite/store.ts`
  - `famailink/lib/invite/types.ts`
  - `famailink/app/globals.css`
- `Data Changes`: None. The flow reuses existing normalized invite and local-access tables (`invites`, `user_access`, `user_family_groups`, `person_family_groups`, and `family_config`) and does not add a separate onboarding schema.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `npm run build --prefix famailink` passes.
- `Rollback Notes`: Revert commit.
- `Design Decision Change`: Yes. Added the Famailink admin-invite decision to `designchoices.md`.

## 2026-05-06 (Famailink invite model tightening and email enablement)

- `Change`: Tightened Famailink invites so they act as person-onboarding instead of old EFL family-group grants. The invite directory now comes from the admin's Famailink relationship graph, the UI shows relationship summaries instead of family-link counts, invite acceptance provisions only the invited person's local Famailink login and session, and invite copy no longer describes family-group access grants. Also synced the four `GMAIL_*` env vars into the `famailink-mvp` Vercel project so direct invite email can work after the next deploy.
- `Type`: Onboarding model, Access behavior, Admin UX, Deployment config
- `Why`: Root cause was mixed. The code still used old EFL family-group semantics in invite candidate filtering, invite wording, and acceptance-time provisioning even though current Famailink runtime access is relationship-derived. Separately, the deployed `famailink-mvp` project lacked the Gmail sender env vars, so the direct send-email path could not work in production.
- `Files`:
  - `TODO.md`
  - `designchoices.md`
  - `docs/change-summary.md`
  - `changeHistory.md`
  - `famailink/app/administration/invite/page.tsx`
  - `famailink/app/api/invites/route.ts`
  - `famailink/components/InviteAcceptClient.tsx`
  - `famailink/components/InviteAdminClient.tsx`
  - `famailink/lib/invite/store.ts`
  - `famailink/lib/invite/types.ts`
- `Data Changes`: None. Existing invite rows and normalized auth tables remain in place. Invite rows still use `family_group_key` as app-scope metadata, but Famailink invite acceptance no longer writes `user_family_groups` as part of onboarding.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `npm run build --prefix famailink` passes.
  - `vercel env add ... --force --sensitive` completed for `GMAIL_SENDER_EMAIL`, `GMAIL_OAUTH_CLIENT_ID`, `GMAIL_OAUTH_CLIENT_SECRET`, and `GMAIL_REFRESH_TOKEN` in project `famailink-mvp`.
- `Rollback Notes`: Revert commit for the code changes. If needed, remove or replace the synced `GMAIL_*` vars in the `famailink-mvp` Vercel project separately.
- `Design Decision Change`: Yes. Updated `designchoices.md` so Famailink invites are relationship-derived person onboarding instead of family-group grant propagation.

## 2026-05-18 (Famailink Share search/media UX and OCI upload config)

- `Change`: Refined Famailink Share so the Add Group individual-member picker stays empty until the user types a search string, split the thread attachment actions into distinct `Files` and `Camera` entry points, added pending-video preview plus inline video playback in Share threads, and synced the missing OCI object-storage env/auth vars into the `famailink-mvp` Vercel project for production media-upload readiness.
- `Type`: Share UX, Media playback, Deployment config
- `Why`: Root cause was mixed. The Add Group picker matched every person when the search query was blank, the attachment UI used a broad media picker that overlapped with the dedicated camera action on phones, videos already had canonical original URLs in the read model but the thread UI only rendered them as attachment cards, and live media uploads failed with `storage_not_configured` because `famailink-mvp` was missing required OCI object-storage location/auth configuration.
- `Files`:
  - `TODO.md`
  - `docs/change-summary.md`
  - `changeHistory.md`
  - `famailink/app/globals.css`
  - `famailink/components/ConversationsClient.tsx`
- `Data Changes`: None. No schema or row changes. Production config only: synced `OCI_OBJECT_BUCKET`, `OCI_OBJECT_NAMESPACE`, `OCI_REGION`, `OCI_TENANCY_OCID`, `OCI_USER_OCID`, `OCI_FINGERPRINT`, and `OCI_PRIVATE_KEY_PEM` into Vercel project `famailink-mvp`.
- `Verify`:
  - `npx tsc --noEmit -p famailink\tsconfig.json` passes.
  - `npm run build --prefix famailink` passes.
  - `vercel env add ... --force --sensitive` completed for the OCI object-storage location/auth vars in project `famailink-mvp`.
- `Rollback Notes`: Revert commit for the Share UI/code changes. If needed, remove or replace the synced OCI env vars in the `famailink-mvp` Vercel project separately.
- `Design Decision Change`: No design decision change.
