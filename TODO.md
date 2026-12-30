# Project TODO

## 2026-12-29 · Reuse confirmed private face measurements
- Reproduce with four tagged photos, two examples of one person in opposite orders and two detections competing for one identity. The private query takes only the newest three pictures and the matcher keeps the first vector and first qualifying detection. Repeated comparisons also spend Vision operations on the same references.
- Keep the work in private photo review. Preserve separate conversation analysis, texting, navigation, authentication, permissions and manual tagging. No deployment, live data edits or automatic processing on upload. Record the private-only exception to request-local storage.
- Store versioned, authenticated ciphertext alongside each confirmed tag in existing details_json. Bind to owner, photo, person and region. Require a dedicated server key and explicit opt-in. Carry only short-lived sealed evidence between analysis and confirmation. Preserve unchanged tags on edit, omit removed or corrected measurements, reject stale saves and never return stored measurements.
- On opt-in, compare against all eligible saved examples with current visibility and owner checks. Gradually process up to three previously tagged unmeasured photos per opted-in check under existing budgets. Skip previously processed photos. Resolve duplicate candidates and competing detections without dependence on order. Keep existing score thresholds.
- Add focused tests for consent, encryption, isolation, correction, deletion, replay, legacy enrollment, reuse without repeated image reads, multiple examples and ambiguity. Check lint, types, standard suite including navigation, build and diff. On authorized release verify with disposable photos, an isolated test key and deployed navigation against the reviewed baseline. No acceptance of recognition accuracy from simulated tests alone.

## 2026-12-29 · Intermittent first-load delays
- Reproduce on an unpromoted deployment with the app's OCI connection path, two batches of three concurrent SELECT 1 requests per cold pool and separate socket/checkout/query timestamps. TCP connection attempts timed out at 15.3 s and the wallet added 3 s per retry. The driver serializes connection growth. Warm queries took ~20 ms.
- Apply a short transport timeout and one bounded checkout retry policy in the shared Famailink client. Keep the wallet, authentication and access checks intact. Do not replay application work or retry unrelated errors. No UI or schema change.
- Verify timeout, retry limits, cold and warm connection measurements under the same conditions. Check test suite, lint, types, build, first visits and 20 repeats of Home, Share, Tree and existing conversations on staged and live builds. Report residual risks, remove isolated diagnostic builds, preserve baseline.
- Under simultaneous cold misses, share one setup retry budget while reserving a separate lease per caller. Allow an occupied connection 65 ms to return before expanding. Verify both burst reuse and independent nested leases.

## 2026-12-29 · Share audience visibility
- Reproduce in Share by comparing a group with its topics. The generic group icon, initials-only header and absent composer audience give little context. The UI also takes readers from the whole circle even though sending checks active topic membership.
- Implement approved sample preview in Share. Display protected designated portraits with initials fallback, names and member counts including the viewer. Show topic-specific recipients in a tappable header and group composer. Add relationships on demand in the member sheet. Keep DM and group actions, read permissions and send validation intact.
- Extend existing member and topic queries, no schema change. Validate restricted audiences, fallback and permissions, lint, types, tests and build. Check staged and live responsive behavior and performance for Home, Share, Family Tree, existing recipient and both DM paths. Review timing flags before closing.

## 2026-12-29 · Existing conversation performance
- Reproduce via Share → New conversation → existing DM → Continue and by tapping an inbox row. A directory request exceeded 25 seconds while posts took 167–231 ms. The picker waits for unrelated directory data, then refreshes all groups and requests topics twice.
- Use verified inbox matches during directory loading, avoid redundant selection refreshes and request authorized posts alongside topics. Preserve recipient checks, permission checks, group-only branches and sends. No schema change.
- Extend deployed navigation checks with an isolated populated DM, first visit and 20 repeats through both paths, feedback and actual message readiness. Preserve the three-screen fixture. Verify lint, tests, typecheck, build, candidate and live timings, report failures and compare reviewed baselines before closing.
- A staged posts GET remained unanswered for 25 seconds. Bound topic and post GET waits with one retry for a timeout only. Test recovery and leave HTTP failures and writes alone.

## 2026-12-29 • Share release
- Reproduce by opening Share. Separate direct and group forms force a choice before selecting recipients and share one side filter across relationships. Replace both with New conversation, a lazy directory, existing groups, searchable contact rows, removable recipients and a searchable multi-select relationship picker with per-category side choice.
- Combine by person ID, exclude the viewer, preserve expansion locks, compare complete membership including the viewer, reuse matching groups and preserve historical group identity. Use the existing authenticated circle, direct and post APIs, retry IDs and reviewed audiences. No simulated replies, fabricated delivery states or new schema.
- Check direct and group entry, mixed relationships, exclusions, exact matches, failures, read boundaries, responsive controls and existing Home, Share and Tree navigation. Run lint, tests, types, build, staged production validation and live navigation against the reviewed fixture. Complete after deployed verification and Steve's review.

## 2026-12-29 • Password-free first enrollment
- Reproduce by inviting an existing relative. Tree and administration create a 14-day password flow, while first sign-up, authentication and notices assume a single pilot. Replace new member invitations with device-verified passkey links bound to a unique address on file, member, inviter, account version and origin. Never convert old links. Preserve existing sign-in and recovery.
- Reuse the invitation transaction, single-use 30-minute expiry, current membership and visibility checks, two separate registration notices, live credential checks and revocation. Resolve login by credential ID and verified user handle. Do not alter existing EFL passwords. No schema changes.
- Make invitation review and email person-specific. Guide Brent to Share → New message → Stephen Estes, standard welcome only. Never send a message for him or enroll him in the private-photo pilot. Verify multiple accounts, misuse, expiry, cancellation, delivery failures, sign-in and navigation. Deploy before one authorized invitation. Confirm the pending invite and delivery status, never expose its link.

## 2026-12-29 • Famailink face comparison
- Reproduce using a sample and one confirmed reference. Oracle detects faces and five landmarks but rejects FACE_EMBEDDING with HTTP 400. Keep opt-in detection under current limits and replace embedding calls in both review APIs with server-side inference.
- Bundle a pinned SFace model and CPU runtime. Align by landmarks, compare only authorized reviewed regions from at most three references per request, keep the existing score and ambiguity checks, discard vectors, and never auto-save guesses. Retain manual selection on failure. No database or API contract changes. Clarify the consent text.
- Validate with model inference, negative and ambiguous matches, isolation and error tests, lint, types, build, staged then production recognition and navigation via disposable accounts. Verify that a confirmed private tag produces a reviewable suggestion across Memories and Tree without sending a message.

## 2026-12-29 • Text-style Share alerts
- Send two messages or a reply to the same conversation while the first alert is still visible. The sender uses normal Web Push urgency and the worker reuses the conversation tag without asking for another alert. Actual phone latency remains unmeasured.
- First capture the sender options and worker output with synthetic messages. Request high urgency for Share and device tests. Request a fresh alert on replacement where supported and use the stable notification ID per message elsewhere. Leave sound, vibration, banners, lock screen and Focus to the phone.
- Keep the existing APIs, database, message content, opt-in, hidden previews, mute, blocks, retry rules and tap destinations. No settings UI or migration. Run sender, worker, access and retry checks, the full suite including navigation, lint, types and build.
- For release, compare deployed Home, Share and Family Tree timings with the reviewed baseline. On locked and backgrounded phones compare test alerts, messages and replies with sound enabled, silent and Focus, checking timing, no extra duplicate alert, hidden previews and correct tap destination. Confirm muted groups stay quiet. Close only after device verification.

## 2026-12-29 • Fast capture and private face review
- Home and welcome currently contain upload controls, Tree lacks private capture, and private photos lack the confirmed face regions used by Share. Move capture to Memories and personal Media, keep direct attachments in Share, save privately on selection, and allow details later.
- Extend existing owner-keyed private photos with collection, revision and reviewed details. Recheck current profile permissions for tree placement and face tags. Share OCI Vision detection, budget, geometry and conservative matching with conversation analysis, using only this viewer's other privately confirmed regions. Run only after opt-in. Offer manual correction and no-match states. Never persist vectors.
- Review recipients and optional message before sending a separate JPEG through Share. Verify isolation, matching, immediate save, desktop/mobile behavior, retry, lint, types, tests and builds. Run deployed navigation checks for candidate and production. Verify on disposable accounts, keep pilot and baseline unchanged.

## 2026-12-29 • Photo-only memories and cleaner Share photos
- Reproduce by attaching a phone photo to a direct message, opening the photo and replying. The tray and title use raw filenames. Remove machine labels from image previews, replies and the viewer. Retain meaningful captions and existing file handling.
- Home currently searches existing family photos and rejects empty story text. Give pilot members a clear Add a photo entry, private saving with optional text and a clean viewer. Preserve enrollment, family media access, AI consent and Share audiences. Approved private device uploads. Add a per-member OCI table for resized images, thumbnails and optional captions. Server-check enrollment and ownership on list, image and upload routes. Provide Home, welcome and Memories entry points and a local-only prototype.
- Verify photo-only saves, permission boundaries, rejection of empty submissions, mobile and desktop layouts, normal attachment retry and navigation. Verify both requested first visits independently without altering existing memories.

## 2026-12-29 • Direct OpenAI guidance
- The gateway rejects guidance and reflection with billing verification errors. Use the approved production-only OpenAI secret and existing API billing. Keep OCI, login, enrollment and Home navigation unchanged.
- Replace gateway requests with server-side OpenAI requests with storage disabled. Show retention terms before category guidance or individually selected story, photo and name. Require updated consent on the server and recheck media permissions. Keep local fallback.
- Test request minimization, denied access, old clients and provider failures. Run lint, types, tests and build. Verify the protected and live releases with a disposable member and compare Home, Share and Tree timings to the reviewed reference. Finish when both AI actions return verified results without using family content.

## 2026-12-29 • Signed-in welcome pilot
- Existing Home and device tutorials cannot start a member-specific interview. Preserve login, tabs and all existing content. Use an OCI pilot row per enrolled person, private interview and separate memory data, with revision checks and an operator-only interview reset.
- Add a session-bound private API and a Home interview with interests, occupation, intent, current focus, actionable prompts, permitted photo selection and review. Use only approved inputs for optional AI guidance with local fallback. Keep Share explicit.
- Validate access boundaries, stale updates, private saves, responsive flow, standard suite, build and deployed Home, Share and Tree timings against reviewed baseline. Release to the verified pair only and confirm a fresh interview for Elizabeth without touching family content.

This file tracks development tasks for this project.
I will update this list as we add, complete, or remove work.

## Active
- [ ] Release 1A · Prototype alignment for Home and Share (2026-12-28)
  Priority: High
  - Separate authorized direct chats from group topics and reuse the active private conversation under the membership lock. Keep older histories accessible. Add a private composer, independent topics and an expanded audience picker without changing past access. Reject ordinary owner removals.
  - Place branch links beside their passages. Allow media replies with a nullable source post ID, checked at publication inside the existing upload transaction. Test retry, deletion, branch navigation and mismatched audiences.
  - Compact the Home controls, open the calendar directly, restore permitted photo previews with a hide control and add counts for authorized Memories and Family Tree items. Unify per-feature tutorial controls without writing content.
  - Run lint, types, build and tests. Verify protected deployment and production with disposable accounts, including scope, duplicate sends, navigation and cleanup. Compare signed-in Home, Share and Family Tree median and p95 to Phase 0B and 500 ms. Document differences and rollback. Leave AI, forwarding and new apps for separate review.
- [ ] Release 1 · Home and Share with manual branching (2026-12-28)
  - Steve authorized implementation, migration, deployment and independent resolution of engineering assumptions. Add indexed origin and comment placement references, update topic and unread projections and use one authenticated transaction for each move or confirmed undo. Lock the group, validate membership and source IDs, preserve the photo association and fail closed on a changed audience or stale count. Validate SQL with isolated fixtures. Report assumptions and test evidence.
  Priority: High
  - Steve added manual branching to the [first release](famailink/IMPLEMENTATION-PLAN.md#upcoming-releases). Resolve open interactions one at a time before implementation. Keep AI, cross-group resharing, tutorial copy and expanded family tools out of this build.
  - Home. Reuse authorized inbox and date reads for compact teasers, source-based badges and the announcement banner. Prioritize direct and group messages over optional activities. Keep announcements until read or one week old and events until over. Fit birthday names and ages inside dates and open relationship paths and permitted messaging in details. Verify swiping across For you, Reflect, Connect, Plan and Play, active icons, accessible controls, exact return position and clearing read cards only on refresh or wraparound.
  - Share. Keep independent topics, group uniqueness and direct-message boundaries. Show the audience and send once on Enter in an unchanged topic. Revalidate on send and require review when recipients change. Cover Shift+Enter, retry, author edits with Edited, deletion, photos, videos, emoji and local meme composition.
  - Branches. Reproduce by creating a new topic from a passage in Share. The current topic insert records no origin and a reply points to a post. Inspect available storage for a durable source reference before proposing any migration. Extend topic creation and reads to link source and child both ways without duplicating message bodies. Recheck access to both, prevent cycles and preserve attribution. Any member may move selected comments by any author within the same group and unchanged audience. Support Undo. Test mixed boating and tooth replies, nonconsecutive selections, undo after new replies, blocked cross-group moves, one or multiple destinations, a standalone topic, draft safety, unread counts, edits, deletion and revoked access.
  - Tutorial. Extend Settings with independently dismissible, resettable feature progress and a global pause. Retire each hint independently on proficiency. No new tutorial content, visible placeholders or activity logging. Review existing preference storage first.
  - Verify loading, empty, error and success states on desktop and mobile. Run lint, types, tests including navigation and production build. On every authorized release verify privacy with isolated fixtures and run npm run test:navigation --prefix famailink on staging and again after promotion. Separate first visits from 20 repeats per screen. Compare Home, Share and Tree median and p95 against Phase 0B, report any slowdown and target both below 500 ms on each screen. Record branch round trips separately. Hold promotion for privacy failures or broken journeys. For Release 1 investigate timing misses and proceed without resetting the baseline. Retain rollback and record release evidence.
  - Next in order. Define AI assistance and engagement criteria alongside targeted Family Tree refinement, then Memories and personal profiles, then games, recipes, expanded calendars and other tools.

- [ ] Verify agreed Home behavior for Release 1
  Priority: High
  - Use the [Home prototype](docs/prototypes/famailink/index.html#home-priorities) as the reference. Check a private message, two unread topics in the same group and a family announcement. Verify the return to Home after reading. Keep unread counts tied to their sources and private message text out of previews.
  - Prioritize birthdays among calendar highlights. Test multiple birthdays on the same day, different family relationships, date visibility and a competing event. Verify that events remain eligible for the banner until they pass and announcements until read or one week old. Check that selecting the banner opens calendar details.
  - Keep implementation within the agreed scope. Raise only concrete conflicts with Steve, one at a time. Preserve existing privacy rules and Phase 0B performance checks.

- [ ] Review Share branching with existing replies
  - Walk through two topics within one family group. Check nonconsecutive replies from several people, a link back to the original discussion, separate unread counts and unchanged audiences.
  - Undo test. Move five comments, add two replies and verify the confirmation names the original topic, counts all seven and explains that the branch will close. Cancel must change nothing. Confirm must restore all seven exactly once in chronological order alongside existing messages and close the branch. Recheck the count if another reply arrives during confirmation.

- [ ] Follow up on Home navigation in the next measured release (2026-12-28)
  Priority: High
  - Live ad843b0 Home median and p95 were 355.5 and 374 ms against 351.5 and 357 ms approved. The same-day Phase 0B control measured 352.5 and 369 ms. Compare the combined calendar and unread query with the earlier group read under equivalent load before tuning. Keep Phase 0B unchanged. Tree p95 was 355 ms against 354 approved and 356 on the same-day control. Keep first visits separate.

- [ ] Review one photo with all permitted replies together in Memories (2026-12-28)
  Priority: High
  - Steve chose a grouped photo for a local walkthrough. Compare it with released per-reply search results. Try two contributors with conflicting dates, a second audience, removal, an old link and a missing result. Keep each reply attributed. Limit the example to one shared post so reposts cannot merge audiences.
  - Use sample data only, rebuild the standalone preview, check wide and phone layouts and document limits. No production or storage change from this preview. Ask about choices that affect the outcome before implementing.

- [ ] Release connected Home, Share and Memories using the existing schema (2026-12-28)
  Priority: High
  - Steve approved deployment. This scope supersedes story-related steps below. Keep the single-reply experiment outside the released app. No migration, new storage, generated narrative, AI service or background processing.
  - Use the existing calendar and Share reads for priority cards. Verify direct versus group, mute and block rules, reviewed recipients, retry and navigation. Keep the five tabs and searchable group photo replies with exact links. Recheck live permissions and reject expired or mismatched sessions.
  - Run lint, types, automated tests and build. Ship a clean archive of the approved revision to the linked Famailink project. Check protected routes and signed-in access on the staged version and after promotion. Use isolated disposable test data, verify cleanup and preserve the prior deployment for rollback.
  - Compare 20 repeat visits per screen with Phase 0B including feedback, medians and p95. Flag any regression, retain device and large-family checks, record results and push the approved release changes. Stop promotion on a disclosure or broken flows.

- [ ] Deferred · Review the proposed AI Life Stories prototype with Steve when needed (2026-12-28)
  Priority: Deferred
  - Use fictional data in docs/prototypes/famailink/prototype.html only. Connect an album photo, an attributed Share reply, an interview and an event into one reviewable chapter. Identify the evidence and uncertainty behind the text. Keep private chats and unapproved content out.
  - Show a private draft, background preparation, corrections, source selection, reviewed readers and explicit publication. Compare reader views before and after loss of access or consent. Withhold affected text, allow a fresh draft from remaining evidence and keep Home communications first.
  - Rebuild index.html with the prototype build script. Exercise wide and phone layouts, keyboard, empty, failed, retry, blocked and reset paths. Record simplifications and give Steve the clickable review. No live processing, API changes, app changes or schema changes in this review.

- [ ] Implement the connected family experience after Steve’s walkthrough approval (2026-12-28)
  Priority: High
  - Before changes, archive the committed Phase 0B application at c9112e9 and the tracked workspace including unfinished Home code separately. Verify extraction, file hashes and the independent test run. Keep secrets, deployment links and real records out.
  - 1A. Reproduce the gap with unread comments, muted groups, revoked membership, deleted posts and direct messages. Reuse calendar and activity paths. Return minimal authenticated conversation metadata with Home and refresh via existing Share signals. Require live group and topic membership. Never classify a group by size alone or send message bodies to the ranker.
  - 1B. Present one keyboard and swipe accessible Home card. Prioritize direct unread, group unread, dates and announcements. Preserve calendar, reminders, subscription, install and announcement tools. Mark read only when the exact Share thread opens. Preserve drafts and provide retry on failure.
  - 1C. Integrate the existing private and group composer, verify the recipient set before writing, show group review, preserve failed drafts and use a stable request ID to reconcile an uncertain send. Keep links to the exact original reply and permit photo follow-ups in Share.
  - 2. Provide a Memories tab between Share and Family Tree. Read original Share sources under current permissions. Defer independent stories, new tables and AI processing.

- [ ] Review the connected family experience · Phases 1A, 1B, 1C and 2 (2026-12-28)
  Priority: High
  - Steve approved the [plan](famailink/IMPLEMENTATION-PLAN.md#connected-family-experience) and [fictional walkthrough](docs/prototypes/famailink/index.html#connected) for local implementation. Deployment remains separate.
  - Connect a private reply and confirmed group question to an attributed answer, family reminders and searchable memory. The story editor remains a prototype only.
  - Rebuild the standalone preview. Verify desktop, phone-sized layout, keyboard, unread state, failure and retry, source links, corrections, removal, empty results and reset. Ask Steve to review before implementation.
  - After separate approval, deliver one milestone with four checkpoints. Use authorized Home and Share reads, direct links and existing send actions. Check any missing storage with Steve before migration. Verify access, recovery, Phase 0B timings and rollback at each checkpoint. Keep Phase 0C open.

- [ ] Validate Phase 0B navigation on physical phones (2026-12-28)
  Priority: High
  - Run the [signed-in circuit](famailink/README.md#navigation-performance) on physical phones over Wi-Fi and cellular. Record first visits separately and compare median and p95 over 20 repeats per screen. Report the device and network, feedback delays and any missed targets.

- [ ] Validate Phase 0B navigation with larger families (2026-12-28)
  Priority: High
  - Repeat the circuit with an approved larger test tree and active inbox. Check live delivery, account changes, blocked and revoked access, retries and local dates. Report only timings, aggregate counts and errors. Keep family content and identifiers out of results.

- [ ] Phase 0A · Make signed-in Famailink navigation responsive (2026-12-28)
  Priority: High
  - Reproduce cold and repeat Home → Share → Tree → Home reads with instrumented fixtures. Current cold access reads can race through 22 schema statements per caller. Share adds 19. The badge fetches full circles and Tree requests unused status and duplicate graph inputs.
  - Move existing access, Share and notification setup to a reviewed offline SQL baseline. Before release verify required objects in the target schema. No new fields, live DDL, account changes or grants. Leave the pool size and login policy alone.
  - Keep the current UI. Reuse graph reads only within one render, remove unused reads, return an authenticated unread total with the same membership rules and defer optional work where safe. Preserve read state, refresh, blocks, dates and permissions.
  - Add optional aggregate server timings for data loading and pool wait and browser-local navigation measurements. No content, identifiers, URLs or third-party tracking.
  - Require zero setup statements in concurrent and warm reads, matching badge counts, isolated viewers, and passing lint, types, suite and build. After release approval compare cold and warm navigation times on deployed devices, including refresh, expiry, membership changes and rollback. See [Phase 0A](famailink/IMPLEMENTATION-PLAN.md).

- [ ] Deploy reviewed Famailink Settings and first-visit tutorials (2026-12-27)
  - Isolate the approved release from unpublished Home messaging and local prototype work. Replace the invitation-first landing with a signed-in overview, optional guided Home, Share and Family Tree lessons, skip hint and replay from initials and Settings. Keep returning sign-ins, enrollment, membership and delivery unchanged.
  - Group Settings by task, retaining device, security and authorized admin controls. Use one relationship-aware picker for individual exceptions, sharing review and blocks. Include group mute controls, four family switches, relationship and individual exceptions, advanced Rules Tree and the diagnostic fallback. Preserve hidden conversation permissions, block precedence and per-member ownership. Persist settings through authenticated server operations, with no data backfill.
  - Validate accessibility and mobile layouts, cancellation, error and retry, inheritance, protected routes and confirmation. Run tests, lint, types and production build against the isolated release. Commit the approved files with decision and release notes, push famailink-mvp, verify the staged deployment, promote and verify the production alias. No live messages, invitations or changes to members during testing.
- [ ] Recover the two passkey confirmation emails (2026-12-26)
  Priority: High
  - Reproduce the pending-job claim against Oracle with a nonmatching ID and rollback. Both notices were pending at zero attempts. Oracle rejects the reserved bind name PRIOR before delivery. Change only the parameter and add a regression check. No schema, interface or sign-in change.
  - Repeat the Oracle probe, check independent retries and run release checks. Use the corrected claim only for the two approved notices after checking for prior sends and matching the original addresses. Reconcile delivery state, sent mail, available inbox evidence and failures without contacting other people or reissuing the invitation. Release the permanent fix on deployment approval.

- [ ] Deploy the Ruth-only first passkey invitation and verify without sending (2026-12-26)
  Priority: High
  - Supersedes the preview-only hold below for implementation and deployment. Do not issue a production link or send any messages. Steve must review the final copy and explicitly approve sending.
  - Require the configured pilot, pinned member and coordinator addresses, enabled related admin and a recent password session to issue. Show Steve the exact one-button email before sending. On deliberate issuance only, withdraw prior pending invitations, use a new 30-minute secret in the URL fragment and store a purpose-specific digest. Do not upgrade other invitations.
  - Add the welcome page and first-enrollment API actions. Validate without granting access. On device verification check origin, challenge, live accounts, role, relationship, block, expiry, credential changes and withdrawal. Commit one grant, one credential, one consumed invitation and two private outbox entries atomically, then set the normal revocable passkey session. Preserve password fallback and existing EFL behavior.
  - Add Oracle delivery records, immediate dispatch, authorized retry and coordinator failure visibility. Test cancellation, failure, rollback, wrong account, duplicate submissions, password changes, isolated virtual WebAuthn, and two separate mail payloads with mocked delivery. Update rollout and release notes.
  - Run lint, type, isolated tests and production build on the approved release. Apply additive DDL and scoped production settings, push and deploy only Famailink. Verify signed-out boundaries, invalid-link handling, no issued invitation or delivery, unchanged credentials and return the invitation for review. Real activation, mail and device sign-in await approval.

- [ ] Review the single-use invitation and two registration notices (2026-12-26)
  Priority: High
  - Design and local preview only. The deployed pilot below still requires an existing password. Record the approved exception for first enrollment, its risk, and the proposed 30-minute lifetime in designchoices.md. Keep the current invitation and accounts untouched.
  - Replace the Testing Center passkey sample with a fictional one-button email, setup on the recipient’s device and simulated confirmation. Show the two private email previews only after success. Include cancellation, unsupported device, failed save, expired or consumed link, delayed notice, sign-out, passkey return and password fallback.
  - No API, database, production or email changes in this review. A future rollout needs a fresh scoped invitation to the confirmed account address, transactional acceptance and credential storage, single-use enforcement, and separate retryable notices to the member and Steve. Never upgrade existing invitations. Keep other users and EFL unchanged.
  - Rebuild the standalone sample, exercise the primary path and error states on narrow and desktop layouts, confirm no external requests, and update the prototype README. Give Steve a clickable preview. Keep implementation, deployment, live trials and all sending on hold.

- [ ] Preserve existing login names at activation and prepare an optional Ruth-first passkey pilot (2026-12-26)
  Priority: High
  - Reproduce a preexisting local account with a space in its username. The invite formatter removes spaces, acceptance commits, then buildSession searches for the shortened name and cannot find the account. Test the route through signed-session readback with a disposable fixture. Use the verified account's actual username for acceptance and session creation, retaining old invite compatibility. Preserve app gates, password proof, roles and shared EFL records.
  - Passkey scope subject to the sign-in decision. Add optional Famailink-only WebAuthn after password proof. Gate the pilot on one server-configured person and a pinned HTTPS origin. No automatic enrollment, password mutation, raw biometric storage, access to other apps or changes to normal login when disabled. Existing usernames and credentials remain valid. Keep the password recovery path.
  - Use a maintained WebAuthn server/browser library, require user verification and a discoverable credential. Add reviewed Oracle DDL for isolated passkey records and short-lived single-use ceremonies. Check origin, challenge, account binding, revocation and counters. Recheck enabled app/local account at sign-in and issue the existing cookie. Provide password fallback, cancellation, unsupported-device and recovery guidance, and a way to remove a passkey. Keep setup restricted to recent password verification.
  - Verify regression fixtures, passkey enrollment/sign-in and rejection cases, lint, typecheck and production build. Document feature switches, rollback and test plan. No production DDL, deployment, live invitation use, resets or mail until separately approved. Review a single-link invitation with Steve first. After approved release confirm deployed login fallback, privacy gates and pilot configuration, then have Ruth activate, enroll, log out and use her own device to sign back in. Expand only with approval.

- [ ] Build and verify combined landmark suggestions for Photo Memories
  - Reproduce the Oxford mismatch with a single Sheldonian Theatre prediction, nearby GPS and family text about the Radcliffe Camera. The existing analysis keeps one visual result, turns GPS into a city and uses the conversation only for stories. Confirm the replacement can surface both buildings without deciding for the family.
  - Build a reproducible offline index of public landmarks. Use the existing authorized analysis endpoint and one optional, budgeted, stripped Google image to return multiple named hints. Keep coordinates on the server and use the current photo’s authorized topic, caption and replies only. Rank locally, explain the sources and handle absent GPS, recognition failure and conflicting evidence. No new service, schema or audience changes.
  - Add responsive comparison and source controls, local reference photos where available, manual entry, family questions, skip, correction, review and explicit confirmation. Keep the existing photographer and people flows. Persist only confirmed fields and evidence via the existing revision lock.
  - Verify with analysis, privacy, fallback, ranking, UI and save tests plus lint, typecheck and production build. Document coverage, attribution and limitations. After Steve approves deployment, verify production suggestions, mobile comparison and authorized save/readback with a disposable example. Close after Steve confirms.

- [ ] Review combined landmark suggestions in the Famailink prototype
  - The production Oxford test returned no match or the nearby Sheldonian Theatre. Prototype a private, sample-only comparison of the family photo with several nearby landmarks. Show the contribution of photo recognition, camera GPS and family clues. Let the reviewer change the clues, compare reference photos, choose another name, ask family or skip.
  - Use the existing Photo Memories review, including final confirmation, original audience and independent photographer credit. No production code, API, schema, lookup, real location or messaging changes. Rebuild standalone and inline copies, check narrow phones, desktop, dark mode, missing and conflicting clues, loading, errors, retry, confirmation and corrections. Document coverage and limitations for Steve’s review.

- [ ] Build and verify production Photo Memories for places and family context
  - Baseline at 84fe5e7. Analyze a photo without faces to reproduce the generic scene label and face prompt. The analyzer reads only DateTimeOriginal, the review stores only date evidence and faces, and the editor has no place or photographer fields. Extend the authorized review without changing file bytes, access, audiences, person links or the separate face matching work.
  - Data and API. Add a nullable checked details object to famailink_photo_reviews. Validate bounded fields and evidence, preserve old reviews and omitted fields, and save under the existing revision lock. Keep the title, family story and date in their existing fields. Return the current post’s contributor and caption as review clues. Extract camera model and date, resolve GPS to an approximate city offline, and discard raw metadata. Return only reviewable hints. Keep manual review available on failures. Verify the landmark provider decision before enabling external recognition.
  - Steve approved an optional Google Cloud Vision landmark call. Require explicit per-photo opt-in, successful face-free analysis, a metadata-free resized copy, and a separate atomic 900/month reservation before sending. Disable by default. Do not send GPS, names, captions or file identifiers. Test no-send paths, failures and rollover.
  - UI. Implement the accepted Oxford flow for manual and no-face review, sourced suggestions, fast corrections, missing data, distinct uploader and photographer, existing family questions and selective use of replies. Show a final audience and details check before confirmation. Keep the existing face flow and preserve drafts across retry.
  - Verify EXIF, privacy, approval, isolation, missing metadata, denied access, stale and legacy writes, provider limits and retry with automated tests. Run lint, typecheck, suite and build. Update design and release notes. After release approval apply the additive migration before promotion, validate deployed disposable photos and readback across two members, confirm no access outside the group and clean up. Complete after deployed checks and Steve's confirmation.

- [ ] Review places and family stories in the Photo Memories prototype
  - Add an Oxford sample and a copy without camera details to the existing offline review. Keep the lake photo accessible. Show sources for the landmark, location, date, device, possible photographer and family context. Allow corrections, omissions, a question to the group and a final check before saving.
  - Simulate these actions in memory only. No production code, APIs, schema, metadata reads or real messages. Rebuild the standalone and inline previews, check phone and desktop layouts, missing details, loading, errors, retry and saved state. Document the baseline and differences in the prototype README. Ready for review when Steve can try both examples from the clickable preview.

- [ ] Build the reviewed family administration and life event workflows in Famailink (2026-12-25)
  - Resume production work at 754508a plus the paused tree draft. The newer seven-day rules below supersede the earlier direct parent edits. The old saveChange path allows an existing person to be attached as a child and immediately grants parental authority. Reproduce via add existing, remove or replace from either end. The old ledger has no objection state. Share and Home successful sends only clear their drafts. Preserve existing sessions, audience checks and roles.
  - Phase 1. Extend the pending Oracle migration with review deadlines, per-recipient notices, scoped appointments and private suggestion records. Group immediate families by the exact recorded parent set and their children. Reuse person death attributes. Derive current authority from living parents and appointed members, without inheritance to other families. Recheck membership, blocks and relationship validity in the write transaction.
  - Phase 2. Add a protected request API for appointments, removal, every parent change for an existing person and decisions. Freeze affected recipients, reject duplicate/conflicting changes, record requester, objector, dates and decision. Allow objections for 168 hours, pause disputed cases until app administrator resolution, process unopposed requests automatically with a protected scheduled job and catch-up. Revalidate before applying and mark invalid proposals stale. Keep new children direct, preselect parents in context, detect duplicate people and remove the arbitrary existing-child picker.
  - Phase 3. Provide a phone and desktop family view with unit selector, current roles, corrections, requests, notices, objections, dispute resolution, activity, administrator succession and links to the tree. Add a type selector to announcements and author-only suggestions after successful Home or Share sends including captions, replies and topic openers. Detect locally, persist only private suggestion metadata, support later, dismiss and editable confirmation. Confirmed births use the tree rules, birthday corrections require authority, deaths trigger succession review, other milestones record activity only. Never copy conversation text into family notices or activity.
  - Phase 4. Check the same failure paths with transaction fixtures, timing, idempotency, authorization, account separation, privacy, delivery and UI tests. Run the Famailink suite, lint, types and production build. Document migration order, scheduler, prototype drift, outstanding release checks and rollback. Ask Steve before committing or deploying. Verify in the deployed environment with controlled test accounts, no real family messages or invitations.

- [ ] Review family administration and Share life events in the Famailink preview (2026-12-25)
  - Keep production work paused. The prior sample allowed immediate parent links, represented other edits as generic admin requests and had no family succession, objection window or private Share suggestions. Replace those paths in the editable sample and rebuild the preview. No API, database, messaging, account or live AI changes.
  - Demonstrate separate immediate families, living parent authority, multiple appointed admins, removal, succession, requests, notifications, attribution and a simulated clock. Apply after seven days without objections. Suspend disputed items for an app administrator. Protect every missing, replaced or removed parent of an existing person, including duplicate matches. Preselect parents for new children in context.
  - Demonstrate typed announcements and automatic suggestions from Share messages or captions, author-only review, editing, deferral, dismissal and confirmation. Cover new babies and death records with succession follow-up. Never add private message text to shared activity.
  - Validate simulated error, retry, empty, pending, disputed and completed states, time boundaries, roles and privacy on phone and desktop. Record coverage, simplifications and production differences in the prototype README and deliver a clickable review.

- [ ] Famailink production tree and onboarding (2026-12-25)
  - Steve requested production work following the two December 24 prototype reviews. Baseline at 754508a. TreeClient hides zero-count controls, ignores drag starts on cards and stores one pointer. The profile panel follows a 560 px minimum mobile map. The invite route and store require administrators at creation and acceptance. All 12 original invite, tree and session tests passed, including the assertion that hides Parents.
  - Phase 1. Preserve recorded parents, spouses and connected navigation. Add a phone layout with visible controls, expandable family list, drag, pinch, zoom, Fit, Me and Back with map recovery. Explain the path from the viewer using permitted links only. Omit paths through blocked people. Show absent, partial and complete parent links, plus retry on actual tree read failure. Do not infer privacy from a missing link. Retain profile details, subscriptions, default sharing, Home links and desktop controls. No schema change for navigation.
  - Phase 2 approved. Add a session-protected member invitation endpoint for eligible connected relatives, badges, pending status, withdrawal, email and companion text/share notes. Only the recipient inbox gets the 14-day single-use token. Use a recorded email when available, otherwise a member-supplied address without admin approval. Protect disabled accounts and blocks, recheck actor and target at acceptance, require existing credentials, keep admin role grants separate and show a welcome with the new user's network. Test isolation, expiration, replay, mail failures and changed grants.
  - Phase 3 approved and clarified. Add a dedicated Oracle request and audit table before release. Provide session-protected family changes and review routes for adding people, choosing a duplicate, recording parents, children, siblings and spouses, replacing or unlinking a recorded connection and correcting email. Apply one's own immediate-family changes directly. For another person's family allow the subject, either recorded parent regardless of age, or an administrator to decide. Existing email changes require parent or admin permission. Record inviter, author, decision maker, timestamps and outcome. Use the recorded address first and invalidate pending links on correction. Recheck grants, connectivity, proposed links and duplicates at approval. Verify graph integrity, rollback, review permissions, history and retries. Migrate before promoting code and verify against disposable profiles after approval.
  - Verify scoped tests, lint, type check, full suite and production build. Document scope, preview differences and remaining release checks. Ask Steve before release. On an approved deployment verify with disposable connected profiles and mobile/desktop checks. Never send real invitations during testing.

- [ ] Famailink Oracle spending safeguards (2026-12-24)
  Priority: High
  - Steve requested Pay As You Go for the tenancy while retaining the Always Free database. Verify Oracle account and instance status separately. Use the verified Oracle account email for monthly actual spending alerts at $1, $5 and $10 across the tenancy. Never convert the database to paid. Test Phoenix Vision with the disposable prototype image and check the limits response.
  - Baseline. Photo Memories accepts one authorized image at a time but has no shared counter. Repeated requests and optional reference comparisons can incur charges before budget alerts arrive. The Phoenix service-limit rejection is a separate account issue.
  - Add a migration for a shared monthly counter and per-member UTC daily analysis totals and approvals. Reserve feature operations under an Oracle row lock before each Vision call. Include reference comparisons, keep failed attempts counted, and prevent calls on accounting failure. Default to 4,500 operations per month with a configurable lower cap or zero. Leave manual review, date extraction and photo access intact.
  - Require current administrator approval in Settings for each extra 25 attempts after 25 per member per UTC day. Check current grants and exact day and allowance on the server. Extra attempts cannot raise the monthly limit. No bulk upload endpoint or automated photo scans.
  - Verify boundaries, overlap, rollover, approvals, outages and metadata fallback in tests. Run lint, typecheck, full suite and build. Apply migration before deploying the code with release approval. Verify deployed account isolation, manual review, blocked analysis and photo suggestions with disposable data. Record outstanding account or deployment work separately.

- [ ] Restore automatic suggestions in Famailink Photo Memories
  Priority: High
  - In Phoenix (`us-phoenix-1`), Analyze photo falls back to manual entry. An isolated signed AnalyzeImage request on 2026-12-24 at 16:09 UTC returned HTTP 400 for `sync-transactions-per-second-count`. The tenancy reports a free trial with a past end date. The Limits API did not list this specific limit. Confirm eligibility and the effective rate with Oracle before considering a paid upgrade.
  - After access is available, use disposable images to verify detection, suggested descriptions, camera dates and optional matching within the same topic. Verify that suggestions require confirmation and raw face vectors stay private. See [release checks](docs/change-summary.md).

- [ ] Verify Photo Memories on physical phones and across two test accounts
  Priority: High
  - Check portrait rotation, saved tags, linked profiles and original bytes on a phone. In an isolated group, verify a question and reply with two test members. The deployed browser check opened the question editor without sending a message.

- [ ] Famailink Share conversations, settings and delivery (2026-12-24)
  Priority: High
  - Reproduce by opening Share, a group and a thread. Inline management, notification setup and one reply form per post obscure the conversation. A second member's messages require a refresh. The sample still has a Privacy tab. Check the current Share renderer, read receipts, send readback, background dispatcher and service worker.
  - Match the approved phone proposal at the existing three navigation levels. Use compact unread rows, a read-only people dialog, menu actions and a single line explaining topics. Keep Add Group, access controls and deep links. Use one bottom composer with isolated drafts, chronological attributed replies, compact albums and a per-photo viewer with group member links and existing media permissions. Preserve imports, upload retry and original bytes.
  - Keep Home, Share, Family Tree and Coming. Open Settings from the account initials. Preserve sharing and administration permissions. Provide device opt-in, message preview preference, a self-test and muted groups. Reuse settings from Share options. Update the sample preview and note simulation limits.
  - Connect visible signed-in views to authorized change signals, refresh unread badges, merge new posts and replies, protect scroll position and mark only viewed items read. Handle reconnect, access loss, slow or failed updates and switching topics. Use current membership and database records. Limit send readback to the saved post where possible. Keep notifications asynchronous, recheck recipient access and blocks, bound parallel delivery, and retry pending work even in a quiet group.
  - Verify with focused regression tests, full Famailink suite, lint, TypeScript and production build. Review phone and desktop with fictional data. Before release check real two-device updates, background alert, deep link, mute, retry scheduler, revoked access and latency on an approved deployment. No deploy or real alerts during design review.

- [ ] Famailink Coming ideas and improvements (2026-12-23)
  Priority: High
  - Add AI history builder exports as a fifth idea on the signed-in Coming page. Keep the roadmap text separate from submitted suggestions. Verify the list and sign-in behavior.
  - Steve approved updating the read-only decision and deferred prototype review. Add an Idea or Improvement choice, private message, audience notice, progress, confirmation and retry with the draft intact. Allow members to review their own history and current admins to review all submissions, newest first, in pages.
  - Add a session-protected /api/suggestions GET and POST. Use server-derived identity, live app grants, private uncached reads and retry-safe IDs. Prepare an additive Oracle table for category, message, author, timestamp and ID, with date indexes. No family feed, messages or emails.
  - Check unauthenticated and disabled access, author isolation, admin revocation, input limits, pagination, retry safety and UI states. Run the full suite, lint, type checks and build. On release apply and verify the migration before promotion, then verify deployed member and admin views using disposable data.
- [ ] Famailink account navigation (2026-12-23)
  Priority: High
  - Remove the duplicate Privacy & Notifications tab while keeping the account link, sign-out and role checks. Steve requested using the freed space for Coming and moving Share second. Order the shared header Home, Share, Family Tree, Coming on desktop and mobile.
  - Add a signed-in, read-only /coming page listing recipe sharing and use, family games, a shared family calendar, and phone controls and help. No API or data changes.
  - Verify tab order, login redirect, Coming content, account menu and settings link in tests. Run lint, type checks and build. After release approval check desktop and phone navigation including settings for members and administrators.
- [ ] Famailink WhatsApp import pilot (2026-12-23)
  Priority: High
  - Steve approved one family group, administrators only. Prototype review deferred. Share currently accepts individual uploads without a transcript parser, and normal publication would attribute every post to the uploader and notify recipients.
  - Add an admin-only entry in Privacy & Notifications and a protected server page. Select one existing active group the administrator belongs to. Show every recipient and require an explicit audience confirmation. Do not create accounts, add members or grant access through sender matching.
  - Preview a mobile export locally from a ZIP or text plus attachments. Parse Android/iOS date/time formats, multiline messages and missing media, let the admin check date order and match senders to current members or retain original labels. Report file totals, omissions and size errors before uploading.
  - Reuse the protected media uploader for referenced files only. Scope upload and verification to admin credentials, group and audience. Publish one marked WhatsApp conversation in a transaction using existing Share tables, preserving chronological order and original names. Reject changed membership, duplicate pilot imports and unrelated media. Suppress historical push and unread counts. Keep live replies available.
  - Test parsing, archives, admin and audience enforcement, media binding, retries, ordering, preview and error feedback. Check lint, types, tests and production build. After release approval test a disposable group on a deployment with isolated data and storage. Use preview only in production until the family export and audience are confirmed. Confirm completion with Steve.
- [ ] Install Famailink button and phone setup (2026-12-23)
  Priority: High
  - Steve approved implementation and deferred prototype review. Sign-in and Home have no install action. Share can report unsupported push on iOS before explaining the Home Screen requirement.
  - Capture the browser's single-use install prompt early, reuse the existing manifest and worker, and expose the action on sign-in, Home and the iOS Share installation state. Hide it in standalone mode. Keep notification consent separate.
  - Provide Android, iPhone/iPad and desktop directions if a prompt is unavailable, dismissed or fails. Guide members to Share after installation. Avoid copying private invite, reset and conversation URLs. Preserve browser warnings. No API, database or sign-in changes.
  - Test native prompt, manual help, installed and failure states, alert gating and navigation. Run tests, lint, types and production build. After deployment approval, check the production manifest and installation flows on desktop and mobile, then confirm before closing.
- [x] Famailink birthday photo and family connection (2026-12-22)
  Priority: High
  - Released `48b6815` on 2026-12-22. Signed-in Home checks passed for all three upcoming birthdays. Steve confirmed completion on 2026-12-23.
  - Derive one shortest chain of recorded parent, child and spouse links from the viewer through visible Home identities. Keep the subscription, Vitals and block checks. Include only path names and relationship labels for eligible birthdays.
  - Batch permitted profile photo metadata. Prefer People.photo_file_id, then a clearly labeled linked family image. Exclude conversation content. Use the existing authenticated image route on open. No schema changes or family record edits.
  - Keep the profile link, add a mobile-friendly path and photo with loading, initials and missing-path states. Test multi-hop paths, blocks, missing or denied media, image failure and unchanged anniversaries. Run lint, types, tests and build. After deployment approval validate signed-in Home on desktop and mobile and confirm before closing.
- [ ] Famailink connected tree, navigation and personal details (2026-12-22)
  Priority: High
  - Steve approved connected family navigation, visible name, gender and relationships, and sharing personal details by default. Prototype review deferred. Released `0695aed` on 2026-12-22. All 29 live checks passed. Awaiting Steve's confirmation before closing.
  - Reproduce from Steve's tree. Category filtering shows only 85 of 139 connected people, drops both parents for one relative and hides children for 36 parents. Missing reverse categories suppress 42 sets of Vitals. The male fallback misrepresents 19 people.
  - Derive connected relatives from recorded parent and spouse edges. Use the full component for the tree, access maps, per-person controls and privacy choices. Preserve existing group and invite eligibility. Default missing reverse categories to shared Vitals within this component only. Enforce person exceptions, saved rules, blocks and existing media, story and conversation boundaries. Keep gender in tree identity when Vitals are restricted.
  - Align the map and focus chips with direct relationships, including one-parent households. Show selected parents and correct avatars. Use a neutral fallback for missing gender. Document decisions and prototype drift.
  - Test disconnected trees, distant relatives, parent focus, avatars, sharing restrictions and unrelated access. Repeat the read-only Oracle comparison, run tests, lint, types and production build. After release approval verify the deployed tree, navigation and privacy with signed-in accounts. Confirm before closing.
- [ ] Famailink Home and sign-in landing page (2026-12-20)
  Priority: High
  - Steve approved the Home prototype and requested implementation. Current sign-in and root redirect to Tree. There is no Home reader or group calendar table. Keep live data and deployment unchanged until the release choice.
  - Make / the authenticated Home page, including ordinary login, reset, invite, app launch and brand navigation. Preserve direct conversation targets. Add a responsive Home tab, approved landscape, rolling 30 local calendar days, announcement panel and mobile shortcut. Link milestones to the corresponding Tree profiles.
  - Reuse live per-viewer access calculations. Include subscribed, visible and permitted birthdays and unique household anniversaries when both profiles share Vitals and at least one spouse is subscribed. Do not infer missing dates. Save only changed subscription exceptions in one transaction without changing sharing.
  - Add an additive Oracle migration and session-protected Home API. Store group events and announcements with author, group, content, event details and timestamps. Enforce active Famailink membership for reads and writes. Validate dates, audience and input lengths. Show loading, empty, error, retry and success states and retain failed drafts.
  - Test calendar boundaries, privacy, group revocation, form retries, duplicate prevention and routing. Run tests, lint, type check and production build. At release verify migration, deployed login, group isolation, subscriptions and phone layout before promotion. Request confirmation before closing.
- [ ] Famailink multi-photo and video sends (2026-12-20)
  Priority: High
  - Live on 2026-12-20 at runtime 2ef5009. All 122 automated tests, lint, TypeScript, the production build, 27 candidate checks and 10 live checks passed. One notification queued for two posts. Test data removed. Confirm physical Android mixed selection, recording and alert arrival before asking Steve to close this task.
  - Steve requested the recommended multi-select, preview gallery, individual progress and retry, grouped conversation media, larger video uploads and direct video recording. He deferred prototype review. This supersedes the one-attachment compose decision. Leave the deployed release and separate prototype edits intact.
  - Reproduction and scope: Library/Files omit multiple, the change handler takes files[0], and the composer/job ref track one file. The client and server cap all files at 40 MiB. Camera captures still photos only. Keep that path and add a separate video-only mobile recorder. Use a removable gallery, optional shared caption and a single send for up to 20 items, including repeated picks. Default to 100 MiB per video, 40 MiB for other files. Explain rejected items and retain valid picks.
  - API and data: use the existing authorized, revocable staging flow per file. Validate an optional random album identifier and selection position, bind them via signed object keys, and preserve one immutable original, asset, post, reply stream and tagging/deletion controls per file. Group only matching author/topic album items in selection order after reload. Avoid repeat alerts for successive members of the same send. No schema migration, family data repairs, new grants or audience changes.
  - Execution: send sequentially to bound phone memory. Show preparation, transfer percentage, saving, success and specific errors. Retain only unsent items and their tickets, retry one or all failures without re-sending successful files, and clean up preview URLs on removal, navigation and completion. Maintain existing single sends and text behavior.
  - Verify selection/appending/removal, mixed types, picker dispatch, per-file retries/duplicate prevention, album scope/order, old posts, video size boundaries and storage integrity. Run Famailink tests, lint, type and production build. After release choice, test the deployed browser, cross-member grouped reads, playback, phone recording, large transfers, retry, deletion and alerts. Ask before marking complete.
- [ ] Famailink camera and large-photo repairs (2026-12-13)
  Priority: High
  - Live 2026-12-13: runtime `b61a370` promoted after 45 candidate checks, with seven live checks passing. Retest steps posted to Camera and alerts. Await physical Android observations and scheduled staging-marker expiry. Do not mark complete without Steve’s confirmation.
  - Release authorized by Steve after sign-in. Commit and push the Famailink repairs and feedback, stage production without changing domains, validate an isolated large upload, access checks, retries and cleanup, then promote and recheck live routes. Send Android follow-up steps to the existing test group. Preserve the separate prototype work. Storage checks found a private unversioned bucket, empty staging and no broad grants. The regional lifecycle service policy is active and the one-day staging rule was applied and read back. Actual scheduled expiry and phone observations remain follow-ups.
  - Authorized by Steve: continue changes, fix Camera and large photo uploads before deployment; preserve the concurrent prototype chat's work.
  - Root causes: Camera combines image/video accept types, preventing Chromium's single-type capture branch. Multipart originals cross the Vercel request-body limit before application validation (13,768,976-byte JPEG reproduced HTTP 413).
  - Implementation: photo-only camera input; retain mixed media in Library/Files. Add authenticated upload preparation, short-lived object-write-only staging grant, signed scope/person/credential/size/hash/type ticket, browser direct PUT with real progress, and authenticated finalization. Finalize checks current membership, revokes the write grant, verifies bounded storage bytes/size/SHA-256, writes an immutable canonical original, generates a thumbnail, and publishes once using an existing asset-row transaction lock. Preserve originals and existing member-only reads; no new tables or family-data migration.
  - Recovery/security: retain the same ticket after interrupted transfer/finalization; finalize retries must return the original post without duplicate notifications or resurrecting deleted posts. Never issue a bucket grant or a write grant for canonical originals. Reject altered/expired/cross-user/cross-topic tickets and oversized/mismatched bytes. Expired abandoned staging cleanup is a release prerequisite; leave unrelated storage untouched.
  - Validation: camera-input regression; upload client progress/retry; route/token/storage and concurrent/replayed finalization tests; real isolated OCI upload above the old limit with integrity, grant scope/revocation and cleanup checks. Run full Famailink tests/lint/type/build. Deployed application + Android camera/library checks remain required after release approval. Ask release choice before commit/deploy, and ask before marking complete.
  - Local progress: camera input/direct upload implemented; live 13,768,976-byte storage transfer and isolation checks passed. Oracle concurrent finalization created one post, preserved edited metadata on retry, and rejected deleted-post replay. Probe objects/rows/grants removed; Steve's phone photo/test group retained. Staging lifecycle utility dry-run and release runbook prepared; policy not applied. Steve deferred prototype review; drift recorded in its README. No commit/deployment; leave open through deployed Android validation.
  - Final code checks: 109 tests, lint, final production build/type validation, diff whitespace and lifecycle-script syntax passed. Candidate deployment, lifecycle application/service IAM validation, and Android camera/library/large-upload checks remain release work.
- [ ] Famailink immediate interaction feedback (2026-12-13)
  Priority: High
  - Live 2026-12-13: deployed with `b61a370`. Mobile Chromium verified separate camera/library selections, upload progress, saving feedback and committed posts. Device feedback and notification disable observations remain open.
  - Steve requested responsiveness as an app-wide priority: input must immediately change the view or acknowledge work, then report a confirmed result or useful error.
  - Scope/plan: document the interaction requirement; reproduce silent Share loads/sends with delayed responses; add accessible pending/slow/success/error feedback visible at the active control or above dialogs; distinguish loading from empty lists; guard duplicate mutations and preserve unsent drafts. Show acknowledged posts/replies without waiting for list refreshes, and distinguish a failed refresh from a failed write. Add route loading/navigation feedback and pending feedback for privacy/group actions. Correct the already reproduced reset-success rendering error as part of truthful progress feedback, preserving authentication behavior. No schema/data/access-policy changes, polling architecture changes, camera workaround, or upload transport redesign.
  - Validation: delayed/rejected network component tests for visible progress, duplicate prevention, draft retention, successful-write/failed-refresh separation, and reset-success pending login; retain idle-load request-count regression. Run Famailink tests, lint, type check and production build. Deployed phone validation is required after release approval; never treat local UI as the release gate.
  - Truthful notification feedback: use the existing current-account subscription read to verify browser registration before reporting alerts on, and surface server/browser removal failures instead of claiming alerts off. Keep opt-in explicit and preserve existing endpoints/API/access rules. Validate the previously failing push-control probes plus partial-failure retry.
  - Completion: all scoped checks pass; record remaining camera/upload/push-state issues separately. Ask Steve whether to continue changes or deploy before commit/push/deploy. Ask before marking this TODO complete.
  - Local progress: immediate/slow/result feedback, explicit loading states, guarded mutations, confirmed send/reply rendering without redundant reads, navigation/loading feedback, and truthful reset/push state implemented. All 88 Famailink tests, lint, standalone type check, production build, and diff checks pass. Deployment and actual Android verification remain pending; no production change or commit in this phase.
- [x] Famailink access-control enforcement repairs (2026-12-12)
  Priority: High
  - Release execution, authorized 2026-12-12: verify both production project targets and matching OCI database/bucket configuration; re-read the candidate review (four rows, three distinct people) and preserve existing shared-account duplicates. Back up affected schema/grant metadata and record shared-data fingerprints. Apply only the two approved tables/index and one app grant per reviewed person; verify enabled admins and unchanged shared family/credential rows. Inventory bucket policy and all active PARs, make the shared bucket private if needed, and retire application-owned broad grants after deploying the isolated EFL reader; do not blindly remove unrelated grants. Commit approved code/docs, push the existing branch, stage both production builds without assigning domains, and validate actual deployed login, app revocation, group ownership/removal, blocking, scoped tokens, and image authorization using disposable fixtures that are cleaned afterward. Promote only validated builds once migration/storage prerequisites pass; recheck public production routes and runtime errors. Update release docs with evidence and deployment identifiers. Ask Steve before marking the TODO complete after commit.
  - Release status 2026-12-12: both tested production builds promoted from runtime commit `84af1cb`; 47 deployed checks passed, fixtures cleaned, shared data fingerprints unchanged, and private storage/expired-link checks passed. This release authorization supersedes the earlier prepare-only/no-deploy restrictions below. Steve confirmed task completion on 2026-12-12. Device push/camera, video range/expiry, and sustained latency remain separately documented follow-ups.
  - Historical continuation plan, approved 2026-12-12 before release authorization: keep tagged conversation photos member-only and complete remaining access controls before deployment.
    - Media: apply one source-conversation audience predicate to profile listings and object authorization. Tags never grant access; archived/deleted source content and removed members cannot use person links as a bypass. Preserve canonical assets/links.
    - Group management: add server-authorized self-leave, owner-only member removal, explicit ownership transfer before an owner leaves, and member-specific mute/unmute. Update parent/topic membership together in a transaction; retain history and prevent inactive members regaining access through existing topics.
    - Blocking: add a dedicated person-pair block store and manage/unblock UI; enforce blocks in profile permissions, new-group creation, and notification delivery. Steve confirmed that existing shared-group history stays accessible to current members; blocks prevent new groups and notifications between the pair. Do not reuse scoped sharing exceptions as blocks.
    - Directory/admin: limit new-group candidates to supported relatives and validate candidates server-side; make personal privacy settings distinct from admin-only tools. Keep existing topic rename/archive permissions and inclusive defaults.
    - Onboarding: implement approved app-specific access gating/migration policy; prepare any approved schema/migration without applying it to live data. Reject cross-app invite tokens and make invite consumption/account provisioning atomic, preserving existing credentials rather than silently resetting them.
    - Legacy isolation (approved): disable EFL direct/public/bucket-wide links; filter private Famailink assets from legacy metadata and authenticated byte delivery, including cached keys/Drive fallback. Reject Famailink-scoped tokens in legacy onboarding/reset readers. Cover isolation and ordinary EFL fallback with fixtures, then run both apps lint/type/build checks. Inventory old grants at release time.
    - Validation: add regression fixtures before fixes for tag-based audience expansion, non-owner membership mutation, removed-member reads/writes, ownership/leave behavior, mute/block boundaries, invite replay/scope, and app eligibility if approved. Run tests, lint, type check, and production build. Update design/schema/release documentation; record deployed checks as pending. No commit/deploy or live-data repair without the release choice.
  Scope: resolve the reviewed code defects, preserving family rows and existing uncommitted tree self-profile work. Steve approved adding separate Famailink app-access and person-block records; prepare the migration without applying it to live data.
  - Phase 1: replace cached visibility as an authorization source with current sharing-rule evaluation; filter serialized tree people/edges/households and protected vitals. Verify the Alice-denies-Bob fixture and unrelated-person payload fixture before/after.
  - Phase 2: validate enabled local credentials on every authenticated request and bind signed sessions to the current credential hash. Password changes revoke previous cookies; deployment requires one fresh login. Cover disabled users, changed credentials, expired/malformed cookies, and valid users.
  - Phase 3: require active parent-group and topic membership consistently, check upload access before object/asset writes, and recheck notification recipients/mute status at delivery. Add regression coverage for revoked parent membership and unauthorized uploads.
  - Phase 4: replace bucket-wide media bearer URLs with an authenticated asset endpoint and short-lived object-specific URLs; re-evaluate audience before issuing a URL. Apply the approved member-only conversation audience to tagged profile photos. Preserve canonical originals and existing links.
  - Policy decisions: Steve confirmed preserving inclusive defaults/member topic management, per-image authorization, member-only tagged photos, blocks that preserve shared-group history, and separate Famailink app approval. Steve also approved closing legacy EFL bucket-link and media-read bypasses and updating the design decision. No live migrations or deployment yet.
  - Local progress: current-rule reads, filtered payloads, credential/app-bound sessions, parent/topic enforcement, member-only tagged photos, object-specific links, transactional group controls, blocks, scoped atomic invites/resets, app-admin controls, and legacy media isolation implemented. Read-only OCI review returned four candidate rows for three distinct people and verified media exclusion predicates (99 assets, one private asset excluded from EFL). Release authorized: schema/index and three distinct app grants applied; shared data fingerprints unchanged. Bucket private; all historical grants expired. Both builds promoted after 47 deployed checks passed and fixture cleanup completed. 73 Famailink tests and 10 legacy isolation tests pass; both apps pass lint, standalone type checks, and production builds. Storage and migration release checks passed; Steve approved marking this task complete on 2026-12-12.
  - Validation: meaningful authorization tests, Famailink lint/type/production build; no local UI release gate. Record root causes, reproduction paths, and fixes in docs/change-summary.md and changeHistory.md. After deployment approval, validate deployed login, two-user deny/revoke, tree payload, member/nonmember media and upload, and notification cases using disposable data. Existing issued bucket-wide PARs require deployment-time expiry/revocation review.
  - Completion: confirmed defects have regression coverage and local checks pass; report policy/deployment limitations explicitly. Ask whether to continue changes or deploy; do not commit or deploy before that choice.
- [ ] Famailink person-based Conversations MVP from EFL Shares
  Priority: High (#1)
  Status: In progress 2026-04-22
  - Validation plan 2026-12-13: finish deployed mobile photo and push checks using two isolated disposable people/accounts and a private test group; preserve real family content and credentials. Inspect production manifest/service worker/VAPID readiness, exercise small and camera-sized JPEG uploads (including orientation and platform size limits), verify stored originals/thumbnails and cross-member rendering, and inspect notification queue/delivery state without exposing endpoint secrets. Use Steve's Android for real camera/library selection, opt-in notification registration, background delivery, tap-to-thread navigation, and mute/off suppression. Record API/provider results separately from device observations. Clean exact fixture rows/objects/subscriptions after testing; document any reproduced root cause before proposing application fixes. Completion requires observed phone results plus server evidence, or a precise outstanding blocker; no deployment or production code changes are implied by this testing request.
  - Validation progress 2026-12-13: Android background push and correct notification deep link confirmed after enabling Android Chrome notifications; server mute suppression confirmed. One phone original/thumbnail verified. Separately labeled Camera/Library retests and alerts-off checks continue in the disposable conversation at Steve's request; retain fixture data until testing/dialogue ends. Reproduced large-upload HTTP 413, inaccurate push on/off state after failures, the reset-success error flash, and the POST sign-out redirect error; application fixes are not yet authorized in this testing scope.
  - Implementation plan 2026-11-22: address the three Share review findings in Famailink only.
    - Reproduce on disposable fixtures: open an idle thread and count requests, submit incomplete photo details, and simulate a failed thumbnail write. Do not change live family data.
    - UI: key thread loading to a valid selection and explicit refresh after a mutation. Preserve deep links, unread badges, scrolling, and post/comment refresh.
    - API/data: reject malformed or incomplete full-form tag replacements before calling the store; allow intentional clears. Publish only confirmed thumbnail keys, retry a transient thumbnail write without resending the original, and preserve the original on persistent failure. No schema, permissions, or data migration changes.
    - Completion: run the same regression tests before and after, cover valid and failure cases, pass Famailink lint, type check, and production build. Record results and run deployed health checks; validate the changed Share flows on a deployment with disposable data after deployment approval.
  Progress 2026-04-22:
  - Completed initial store/API/UI slice for person-based groups (initially labeled circles), named conversations, text posts, comments, read state, and person-modal conversation summaries.
  - In progress: renamed the user-facing circle concept to `Groups`, added group descriptions, duplicate member-set prevention/feedback, owner soft-delete, and Famailink group namespace filtering.
  - In progress: added relationship preset member selection for group creation and member-specific group display names.
  - Completed local implementation: replaced the create-group form with a text-style `New Message` composer that uses recipient chips, removable preset-added members, side-aware relationship selection, optional advanced fields, and send-to-existing-group behavior.
  - In progress 2026-04-24: shifting the user-facing surface from `Groups` to `Share`, keeping the group list compact with unread bubbles and an `Add Group` modal entry point, and making conversation open/scroll behavior jump to the unread boundary like a text thread.
  - In progress 2026-04-29: changing Share to single-level navigation so it shows only one layer at a time: Groups list, then conversations list for one Group, then the selected thread. Back behavior should step thread -> conversations -> groups.
  - In progress 2026-04-30: matching the EFL Shares thread identity treatment by showing Group members as colored chips at the top of the selected conversation and reusing those member colors for Famailink message/comment bubbles.
  - Completed local implementation 2026-04-30: added installable mobile/PWA support and real web-push notifications for Famailink Share using the existing repo push-table concepts where possible.
  - In progress 2026-05-05: porting the root EFL invite/create-and-send-email capability into Famailink so a second user can be onboarded directly from Famailink administration and used for Share push-notification testing.
  - Completed local implementation 2026-05-05: added a Famailink Administration `Invite User` tool, Famailink-domain invite acceptance, optional Gmail send, and direct signed-cookie login after local invite acceptance.
  - In progress 2026-05-06: tightening invites so they act as pure person-onboarding for Famailink, removing the remaining old family-group semantics from invite provisioning/copy, and enabling real invite email delivery in the Famailink deployment.
  - Completed local implementation 2026-05-06: invite candidates now come from the Famailink relationship graph, invite acceptance provisions only the local Famailink login for that `person_id`, user-facing invite copy no longer describes old family-group grants, and the `famailink-mvp` Vercel project now has the required `GMAIL_*` env vars for invite email delivery after the next deploy.
  - Completed local implementation 2026-05-18: added canonical Share media attach/upload so conversation posts can include images, videos, and documents from phone camera capture or file pickers, store canonical `MediaAssets` originals, create image thumbnails, render attachment posts in-thread, and preserve the existing post-comment workflow for media discussion.
  - Completed local implementation 2026-05-18: refined Share so Add Group individual-member results stay hidden until the user types a search string, separated thread-level `Files` and `Camera` entry points, added inline video preview/playback in Share threads, and synced the required OCI object-storage env/auth vars into `famailink-mvp` for deployed media-upload readiness.
  - Implementation plan 2026-06-14: add Share group and thread management controls.
    - Scope: allow a signed-in group member to rename the selected Group, allow a signed-in conversation member to rename a thread, and allow a signed-in conversation member to archive/delete a thread from the active Group.
    - API/UI/data changes: reuse existing `share_threads.audience_label` / `share_thread_members.group_display_name` for Group rename, add conversation PATCH/DELETE handlers that update `share_conversations.title` or archive the conversation, and add compact edit/delete actions with confirmation in the existing single-level Share UI.
    - Validation checks: Famailink lint/build pass, Group rename reloads the updated name in the group list/header/thread meta, thread rename reloads the updated name in the conversation list/thread header, and deleted threads no longer appear in the Group's active conversation list.
    - Completion criteria: group/thread names can be changed without schema changes or auth behavior changes, and thread delete archives conversation history instead of hard-deleting posts/media.
  - Implementation plan 2026-06-14: refine Share thread rows so the full row opens the thread except edit/delete controls, and the list previews the oldest unread activity or latest read activity with the topic name and last-activity date in fine print.
  - Implementation plan 2026-06-14: condense Share thread rows to one line with activity preview, timestamp, and right-aligned thread name while preserving edit/delete buttons.
  - Implementation plan 2026-06-14: refine Share thread posting so the compose box sits below existing posts, media attach uses a single `+` action, and signed-in authors can soft-delete their own text/media posts without removing media assets.
  - Implementation plan 2026-06-14: align Share thread bubbles by author so messages from the signed-in person sit on the right and messages from everyone else sit on the left.
  - Implementation plan 2026-06-15: confirm Share image uploads store both OCI original and generated thumbnail object keys, render uploaded images as thumbnail-only in threads, and include image thumbnails in the conversation/thread list row.
  - Implementation plan 2026-06-16: add low-distraction people tagging for Famailink Share image posts.
    - Scope: allow a signed-in conversation member to open a compact tag editor from an image post, search/select database people already available to Famailink Share, save tagged people, and show only a small tag badge/count in the thread.
    - API/UI/data changes: extend Share post reads with existing `MediaLinks(entity_type='person')` tags for the post `file_id`; add a member-gated post tags route that replaces person links for that file within the Famailink share scope; write canonical `MediaLinks` person rows using the existing `MediaAssets.media_id`; render image tag badges and a modal editor without adding face boxes or bulky in-thread controls.
    - Validation checks: Famailink type/lint/build pass; an image post with no tags shows a minimal tag action; saving tags updates the badge/chips without reloading the page; person-linked media remains driven by canonical `MediaLinks`.
    - Completion criteria: tagged Share images link to database people through canonical media links, are discoverable from person media surfaces using existing `MediaLinks` joins, and thread real estate remains thumbnail-first.
  - Implementation plan 2026-06-16: complete Share image tagging metadata and person profile visibility.
    - Scope: make Share-tagged image links render through existing person media views, including the root nonmodal person profile media tab, and let the tag editor save image title, date, and description.
    - API/UI/data changes: keep person associations in `MediaLinks`, persist title/date/description on canonical `MediaAssets`, return updated media metadata from the tags route, and update the Share post state after saving tags. Do not introduce face boxes, a separate tag table, or link-level canonical metadata.
    - Validation checks: Famailink type/lint/build pass; root type check still accepts the person-profile media payload; tagged images remain available through `MediaLinks -> MediaAssets` joins used by person profile media surfaces.
    - Completion criteria: a tagged image has person links plus asset metadata in one save flow, and existing person media renderers can show the thumbnail, title, date, and description without a new profile-specific query path.
  - Implementation plan 2026-06-17: make the Share composer `+` mobile-aware for camera and library uploads.
    - Scope: detect mobile/touch devices in the Famailink Share client, keep desktop `+` behavior direct, and show a compact mobile source menu from `+` with camera capture and photo/media library choices.
    - API/UI/data changes: add separate hidden file inputs for camera capture, photo/video library, and supported media files; preserve the existing upload API and canonical media storage path; keep one pending attachment and one send action.
    - Validation checks: Famailink type/lint/build pass; mobile source buttons use `capture="environment"` only for camera and no `capture` for library/files; pending attachment origin copy reflects camera, library, or files.
    - Completion criteria: on mobile the `+` button intentionally opens camera/library choices, and selected photos/media continue through the existing thumbnail/original upload flow.
  - Remaining for this task: deployed-environment validation of the Share media slice.
  Desc: Port the useful root EFL Family Shares concepts into Famailink as a person/member-based conversation system, without making family groups the access gate.
  Scope:
  - Add a Famailink `Share` surface for named family groups, optional group descriptions, durable conversations, posts, comments, and conversation read state.
  - Reuse the existing EFL Shares table concepts (`share_threads`, `share_thread_members`, `share_conversations`, `share_conversation_members`, `share_posts`, `share_post_comments`) while treating `family_group_key` as implementation metadata.
  - Enforce access by active `person_id` membership in the group/conversation.
  - Prevent duplicate active groups with the exact same member set.
  - Allow group owners to delete/archive groups without hard-deleting conversation, media, or story history rows.
  - Support relationship preset member selection (siblings, parents, cousins, in-laws, nieces/nephews, everyone, etc.) while preserving individual member add/remove.
  - Store each member's own display name for the same group.
  - Treat Groups as an additional direct access-permission method for group-linked media and stories, alongside subscription and profile-sharing rules.
  - Keep Famailink profile visibility rules separate from conversation participation.
  - Surface conversation summaries under the person detail `Conversations` tab when the signed-in viewer is allowed to see that person's conversation profile scope.
  - Keep media upload/linking as the next implementation slice so canonical `MediaAssets`/`MediaLinks` behavior is preserved rather than rebuilt hastily.
  - Add mobile-install and push-notification support to Famailink Share without changing conversation membership/access rules.
  - Add Famailink admin-side user invite capability, reusing the existing normalized invite/user-access tables and local-credential onboarding model.
  Phases:
  - Phase 1: Conversation store and route handlers for groups, conversations, text posts, comments, and read-state.
  - Phase 2: User-facing Share page with compact group-list-first UX, Add Group modal entry, relationship preset member selection, manual add/remove chips, conversation creation, message posting, comments, unread counts, and participant display.
  - Phase 2a: Share-first UX pass with `Share` labeling, compact group-list-first layout, `Add Group` modal entry, and conversation open behavior that scrolls to the unread boundary.
  - Phase 2b: Single-level Share navigation with one-pane behavior, explicit back controls, and browser/history state that steps from thread to conversations to groups instead of showing multiple levels simultaneously.
  - Phase 2c: Installable mobile shell + web-push notifications for Famailink Share.
  - Phase 2d: Famailink admin invite creation + local-account acceptance flow.
  - Phase 2e: Invite-model tightening + production email enablement.
  - Phase 2f: Canonical Share media attach/upload.
  - Phase 3: Person modal Conversations tab showing linked/participating conversation summaries.
  - Phase 4: Follow-up media attach flow using the existing canonical media storage/linking path.
  API/UI/data changes:
  - API: new Famailink `/api/conversations/...` route handlers.
  - UI: new `/conversations` page surfaced to users as `Share` in the app header.
  - Data: no destructive migration; runtime compatibility creates/uses existing normalized share tables if needed.
  - API/UI/Data for Phase 2c:
    - Add Famailink manifest + service worker so the app can be installed on mobile and receive push while backgrounded.
    - Add Famailink push-subscription API surface for register/list/delete using `push_subscriptions` rows.
    - Add Famailink notification settings UI to enable/disable browser push on the current device.
    - Add Famailink notification event writes for new conversation posts/comments, excluding the author and inactive subscriptions.
    - Add actual web-push delivery using VAPID keys and mark subscription rows inactive when endpoints are gone.
    - Keep delivery best-effort after the message/comment commit so conversation writes stay durable even if push delivery fails.
  - API/UI/Data for Phase 2d:
    - Add a Famailink administration invite tool that lets an admin choose an existing person, confirm invite email/role/username/expiry, and either create a copyable invite or create and send email directly.
    - Add Famailink invite APIs and acceptance pages that reuse the existing normalized `Invites` table plus `user_access`/family-membership provisioning behavior instead of inventing a separate onboarding model.
    - Keep Famailink invite acceptance local-only from the user-facing perspective, matching the current product direction.
    - After invite acceptance, allow the invited user to sign directly into Famailink with the confirmed username and chosen password.
  - API/UI/Data for Phase 2e:
    - Remove remaining user-facing old EFL family-group semantics from Famailink invite creation, invite messaging, acceptance copy, and provisioning logic where they are not needed for the Famailink runtime.
    - Keep invites centered on person onboarding: identify the invited `person_id`, activate local login, and let the normal Famailink relationship-derived tree/subscription/sharing model determine access after sign-in.
    - Verify whether Famailink runtime actually depends on `user_family_groups` for current tree/share behavior; if not, stop using invite-time family-group propagation as a pseudo-access model.
    - Enable real invite email delivery for the `famailink-mvp` deployment by ensuring the required `GMAIL_*` environment variables exist in that Vercel project.
  - API/UI/Data for Phase 2f:
    - API:
      - Add a Famailink multipart upload route for conversation posts that accepts one attached file plus optional caption/comment text.
      - Keep the existing text-post route for text-only sends; media-backed sends should create normal `share_posts` rows with `file_id` populated.
      - Extend post-list reads so each returned post can include joined canonical media asset fields and direct preview/original URLs.
    - Data:
      - Reuse canonical `MediaAssets` rows for archived originals and image thumbnails; do not create a Famailink-only media table.
      - Preserve `share_posts.file_id` as the conversation-media join and do not add people-tag or media-link writes yet.
      - Save original uploads to OCI object storage for all supported media kinds.
      - Generate a thumbnail only for image uploads in this slice; videos/documents remain original-only assets with attachment cards in the thread.
      - Keep image thumbnails as the thread/distribution surface and reserve original image URLs for explicit open/download behavior.
    - UI:
      - Add thread-level attach controls that feel like texting: file picker plus camera-capable image/video picker on supported mobile browsers.
      - Allow an optional caption/comment with the attached upload before send.
      - Show uploaded media inline in the thread:
        - images render from thumbnail preview with open-original action
        - videos/documents render as attachment cards with metadata/open action
      - Preserve the existing per-post comment workflow so other members can comment on uploaded media posts the same way they comment on text posts.
    - Validation details for Phase 2f:
      - Image upload from the Share thread stores a canonical `MediaAssets` row, populates `share_posts.file_id`, stores the original object key, and stores a thumbnail object key.
      - Video/document upload from the Share thread stores a canonical `MediaAssets` row and populates `share_posts.file_id` without requiring image-thumbnail generation.
      - Share thread GET returns enough media metadata for the UI to render attachment previews/cards without extra per-post fetches.
      - The Share compose area can still send text-only messages when no file is selected.
      - A media-backed post can be created with no caption, with caption, and still accept follow-up comments from other members.
  Validation:
  - Famailink type/build check passes.
  - Share navigation/tab labels use `Share` instead of `Groups` for the main user-facing surface.
  - The Share screen shows a compact list of Groups with unread bubbles ordered by most recent activity.
  - The Share screen exposes an `Add Group` button that opens the Group-creation modal without taking persistent page space.
  - The Share screen shows only one level at a time instead of Group list, conversation list, and thread together.
  - Selecting a Group shows only that Group's conversations.
  - Selecting a conversation shows only that thread.
  - Back navigation steps from thread -> conversations -> groups.
  - Signed-in member can use `Add Group`, add/remove recipients as chips, and create/select a group without consuming persistent page space.
  - Signed-in member can add group members by relationship preset and still add individual members.
  - Relationship presets can add recipients by `Both`, `Maternal`, or `Paternal` side where applicable.
  - Preset-added recipients can still be removed manually before send.
  - Sending to an exact existing member set reuses that group instead of creating a duplicate.
  - Each group member can have their own display name for that group.
  - Group owner can delete/archive a group and remove it from member-visible group lists.
  - Signed-in member can create multiple named conversations inside a group when they intentionally provide a conversation title in advanced options.
  - Members can add text posts and comments.
  - Conversation unread counts clear through per-person read state.
  - Opening a conversation scrolls the thread to the first unread point when unread content exists.
  - The selected conversation shows Group members as colored chips at the top of the thread.
  - Message/comment bubbles reuse stable per-member colors so participant identity is easier to scan.
  - Famailink can be installed on a supported mobile browser home screen.
  - Signed-in user can enable push notifications for the current device from Famailink.
  - New Group posts/comments create push notifications for other subscribed Group members.
  - Failed/expired push endpoints are deactivated instead of causing repeated send failures.
  - Famailink administration shows an invite tool for admins only.
  - Admin can create a copyable invite for an existing person from Famailink.
  - If Gmail env is configured, admin can create and send the invite email from Famailink.
  - Invite acceptance on the Famailink domain lets the invited user choose a password and activate local access.
  - After acceptance, the invited user can sign into Famailink with the chosen credentials.
  - Invite creation/acceptance no longer implies or exposes old EFL family-group labels as the user-facing access model.
  - Famailink invite provisioning aligns with the existing relationship-derived default access model after login.
  - Famailink production invite email sending works when `send email` is chosen in Administration.
  - Signed-in member can attach an image, video, or document directly from the Share thread compose area.
  - Supported mobile browsers can invoke camera capture or device file selection from the Share thread compose area.
  - Image uploads create and use thumbnail previews in the thread while preserving the original object for later exports/features.
  - Video/document uploads render as attachment posts in the thread without breaking text/comment flows.
  - Other group members can comment on media-backed posts using the existing post-comment workflow.
  - Famailink type/build checks pass after the Share media slice.
  - Person detail shows conversation summaries only when the viewer has conversation profile visibility or is viewing self.
  Completion criteria:
  - Famailink has a usable group/conversation MVP that follows the project definition, does not depend on active family-group access, and supports canonical media-backed Share posts with thumbnail-backed image previews.
- [ ] Legacy media/share compatibility hard cutover + test-content reset
  Priority: High
  Status: In progress 2026-04-04
  Progress 2026-04-21:
  - Removed the remaining runtime media-kind read fallback from legacy `MediaAssets.media_metadata`; canonical reads now use the normalized `media_kind` column only.
  - Expanded `scripts/reset-content-hard-cutover.cjs` dry-run/apply coverage to include current normalized Shares group/conversation tables.
  - Captured read-only dry-run counts; destructive reset apply is still pending explicit approval.
  - Disabled destructive reset apply mode; dry-run reporting remains available while a targeted reset plan is defined.
  Est date: 2026-04-05
  Desc: Remove compatibility support for pre-canonical media/share behaviors and purge existing test-only media/share content so only the canonical write/read model remains active.
  Scope:
  - Remove media-link read fallback that mixes `MediaLinks` descriptive fields and legacy metadata JSON when canonical `MediaAssets` fields are missing.
  - Stop returning legacy `usage_type='share'` media-link rows in canonical media read paths.
  - Remove `getOciMediaAssetByFileId` legacy metadata fallback behavior and use normalized asset columns only.
  - Add a deterministic OCI reset script to clear test-only share/media/face/comment payloads and media-type attributes.
  Phases:
  - Phase 1: Remove compatibility reads in runtime paths.
  - Phase 2: Add/reset script with dry-run and apply modes.
  - Phase 3: Run lint/build and execute dry-run evidence capture.
  - Phase 4: Apply reset in environment when approved.
  Validation:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Dry-run reset script reports current counts.
  - Apply reset script leaves share/media/face/comment content tables empty and clears stale profile photo pointers.
  Completion criteria:
  - Old test media/share data no longer appears.
  - Runtime no longer relies on previous media compatibility behavior.
- [ ] Family Shares feed (WhatsApp-style media sharing threads) with audience targeting and push-ready notifications
  Priority: High (#1)
  Status: In progress 2026-04-05
  Progress 2026-04-04:
  - Completed: Phase 1 schema/OCI compatibility foundation.
  - Completed: Phase 2 API foundation (threads, posts, upload, comments, read-state, audience resolve, push subscription endpoints).
  - Completed: Phase 3 initial UX surface (Home/Nav `Shares` entry + Shares page in current style).
  - Completed: Phase 4 scaffold (notification outbox writes + admin dispatch scaffold route).
  - In progress: Phase 5 hardening (cross-family-group thread access resolution across all share endpoints and direct-media fallback behavior).
  - In progress: Thread-group UX update (show group members at top of selected thread, support custom member-based groups with duplicate-member-set prevention, and open audience threads by selection without a separate Open Thread button).
  - In progress: Normalize custom share groups into first-class `share_groups` / `share_group_members` with `share_threads.group_id` linkage.
  - In progress: Shares media upload cutover to canonical person-attribute/media association path (no migration/backfill required for current test-only data set).
  - In progress: Share thread UX pass (remove quick-audience selector, auto-ensure default audience threads, chip-based member editing in Create New Group, unread count badge on thread list, and right/left chat bubble alignment).
  - In progress: Phase 9 people-first conversation model kickoff (member-based thread access/listing independent of active family group; family group retained as audience-template metadata).
  - Completed 2026-04-05: Shares conversation/comment mutation controls now include corner ellipsis actions with inline `Edit`/`Delete`; conversation edit/delete is creator-only end-to-end (UI + API), with conversation-title `PATCH` support on the conversation route.
  - Remaining: deeper UX polish and production push transport.
  Est date: 2026-04-12
  Desc: Add a Home-level family sharing feed where users can upload media, tag/link people, choose a sharing audience (siblings, household, entire family, specific family group), and continue conversation threads with comments.
  Scope:
  - Reuse current media storage pipeline (`MediaAssets` originals + thumbnails, direct preview URLs).
  - Add thread model grouped by sharing audience and designed for continuous conversation.
  - Keep media-link associations for tagged people/households so shared media remains connected to family profiles.
  - Add Home-level feed surface and dedicated Shares screen using current app UX style (no new visual system).
  - Add push-notification readiness:
    - web-push subscription storage
    - notification outbox events for new posts/comments
    - dispatch hook/worker route for later rollout
  - Preserve existing People/Households/Media functionality and avoid regressions in current upload/link flows.
  Phases:
  - Phase 1: Data model + OCI compatibility
    - Status: Completed 2026-04-04
    - Add tables:
      - `share_threads`
      - `share_thread_members`
      - `share_posts`
      - `share_post_comments`
      - `push_subscriptions`
      - `notification_outbox`
    - Add indexes for tenant/thread/post/member lookup and unread ordering.
    - Add OCI helper functions for thread/post/comment CRUD and member resolution.
  - Phase 2: API foundation
    - Status: Completed 2026-04-04
    - Add APIs:
      - list/create threads
      - list/create posts (with media upload path)
      - list/create comments on posts
      - mark thread read
      - resolve audience recipients (`siblings`, `household`, `entire family`, selected family group)
      - register/unregister push subscriptions
    - Add audit log entries for create/update operations.
  - Phase 3: UX implementation (current style)
    - Status: Completed 2026-04-04
    - Add `Family Shares` section on Home.
    - Add Shares page with:
      - thread list grouped by audience
      - compose area with audience selector and media upload
      - post stream with comments
    - Keep controls consistent with existing People/Media design patterns.
  - Phase 4: Notification pipeline
    - Status: Completed 2026-04-04 (scaffold)
    - Write notification outbox entries for new posts/comments.
    - Add dispatcher route/job scaffold for push delivery with retries and failure state.
    - Keep delivery idempotent and non-blocking for user actions.
  - Phase 5: Hardening + validation
    - Status: In progress 2026-04-04
    - Verify tenant access guards on all share endpoints.
    - Verify thumbnail/original URL performance path and pagination/cursor behavior.
    - Confirm no regressions in existing Media tab, person modal media, and comments.
  - Phase 6: Normalized custom-group model + immediate-family audience rule
    - Status: In progress 2026-04-04
    - Scope:
      - Add `share_groups` (group identity) and `share_group_members` (membership history/current state).
      - Add `group_id` column on `share_threads` and wire custom-thread creation to first resolve/create a group row.
      - Keep duplicate-prevention deterministic by unique member signature (`family_group_key + member_signature`) at group level.
      - Keep thread behavior unchanged for existing standard audiences (`siblings`, `household`, `entire_family`, `family_group`).
      - Update `household` audience semantics to "Immediate Family":
        - actor + spouse + user-children (if any user-children exist),
        - else actor + parents + siblings + spouse.
      - Rename UI label from `My Household` to `Immediate Family`.
    - API/UI/data changes:
      - API:
        - `/api/t/[tenantKey]/shares/threads` custom-group POST path now resolves/creates `share_groups` and writes `group_id` on thread.
        - Existing thread-list/read/post endpoints continue to work; thread payload includes optional `groupId`.
      - UI:
        - Shares audience selector label updated to `Immediate Family` (internal key remains `household` for compatibility).
      - Data/schema:
        - New tables: `share_groups`, `share_group_members`.
        - New column: `share_threads.group_id`.
        - Add indexes for group signature and member lookup.
    - Validation:
      - `npm run lint` passes.
      - `npm run build` passes.
      - Creating custom group with same exact members reuses existing group/thread.
      - Creating custom group with different members creates new group/thread.
      - Shares audience selector displays `Immediate Family`.
      - Immediate-family resolution returns:
        - spouse + user-children when user-children exist,
        - otherwise parents + siblings + spouse.
    - Completion criteria:
      - Custom groups are first-class normalized entities linked from threads.
      - Duplicate group prevention is enforced by normalized group signature.
      - Immediate-family audience behavior matches the requested rule and UI naming.
  - Phase 7: Share list and chat UX normalization
    - Status: In progress 2026-04-04
    - Scope:
      - Remove inline quick-audience selector UI from the Share screen.
      - Ensure default threads (siblings, immediate family, entire family, family-group scope) are present and visible in the thread list without manual quick-open actions.
      - Keep thread list focused on all threads the signed-in member belongs to and show unread count badges on the right.
      - Upgrade Create New Group member selection to chip-based add/remove with search, plus optional audience-seed loading for starter membership.
      - Render thread messages in text-thread alignment: signed-in user messages on the right, others on the left, while preserving member color coding.
    - API/UI/data changes:
      - API: Reuse existing `/shares/threads` and `/shares/audience/resolve` contracts; no schema changes.
      - UI: `SharesClient` thread list and modal compose/thread rendering updates.
      - Data: No migration/backfill required.
    - Validation:
      - `npm run lint` passes.
      - `npm run build` passes.
      - Share screen loads with thread list only (no quick-audience selector block).
      - Default audience threads appear in the list and are reusable.
      - Create-group modal supports search chips add/remove and optional audience-seed member loading.
      - Signed-in user posts render right-aligned; other members left-aligned.
      - Thread rows show unread count badge on the right.
    - Completion criteria:
      - Thread-first Share UX is in place with no quick-audience dependency.
      - Default audience conversations are visible and usable from the thread list.
  - Phase 8: Conversation-topics model inside each share group + header action relocation
    - Status: In progress 2026-04-04
    - Scope:
      - Treat each share group (`share_threads`) as a continuous communication container.
      - Add distinct conversation/topic records inside each share group with required titles.
      - Track per-conversation read state so unread status reflects unseen uploads/comments per conversation.
      - Allow creating a new conversation with:
        - required `title`
        - optional initial message
        - optional media via the canonical Add Media attach flow
      - Ensure conversations are linked to:
        - creator person (`owner_person_id` / `created_by_person_id`)
        - tagged people through canonical media links on attached media posts
      - Surface linked conversations in Person modal media context (readable list).
      - Move top-level Help/Admin actions into the user-initials area and remove duplicate Sign out from main nav.
    - API/UI/data changes:
      - Data/schema:
        - Add `share_conversations` (conversation identity + metadata + last activity).
        - Add `share_conversation_members` (conversation membership/read state).
        - Add `conversation_id` on `share_posts` (nullable for compatibility reads).
      - API:
        - Add conversation list/create routes under share thread:
          - `GET/POST /api/t/[tenantKey]/shares/threads/[threadId]/conversations`
        - Add conversation read-state route:
          - `POST /api/t/[tenantKey]/shares/threads/[threadId]/conversations/[conversationId]/read`
        - Extend posts routes to filter/create by `conversationId`.
        - Add person-linked conversation list route for Person modal reads.
      - UI:
        - Shares: selecting a share group shows conversation list ordered by recent activity.
        - Shares: selecting a conversation loads its messages/media/comments.
        - Shares: Add New Conversation flow requires title and supports optional initial text/media.
        - Header: question-mark Help action beside user initials; Admin moved into initials popout; remove Sign out from main menu.
        - Person modal: linked conversation list under media context with open-navigation affordance.
    - Validation:
      - `npm run lint` passes.
      - `npm run build` passes.
      - In a share group, user can create multiple titled conversations and reopen them by date/activity order.
      - Conversation unread badges clear only after conversation read update.
      - New conversation can be created with title-only, title+text, or title+media.
      - Media attached in conversation still creates canonical media/person links.
      - Header nav no longer shows Help/Admin/Sign out pills; Help/Admin/Sign out available from initials area.
      - Person modal shows linked conversations for that person (creator-linked and media-tag-linked).
    - Completion criteria:
      - Share groups contain multiple durable conversation topics with per-topic unread tracking.
      - New conversation creation and media posting run through canonical media link behavior.
      - Navigation/action placement matches requested UX with no duplicate sign-out entry.
  - Phase 9: People-first conversation identity and access model (cross-family conversations)
    - Status: In progress 2026-04-05
    - Scope:
      - Shift Shares mental model from family-group containers to people/member containers.
      - Make thread/conversation visibility primarily membership-based (`person_id` in active members), not active family-group based.
      - Keep family-group audiences (`Immediate Family`, `Siblings`, `Family Group`) as recipient templates for conversation creation, not as read/access gates.
      - Preserve existing media-link behavior so posts continue to augment person/media history.
      - Deliver in safe incremental passes without breaking existing shares UX.
    - Phases:
      - Phase 9.1 (current): member-based read/access foundation
        - Add OCI helper reads for:
          - list all threads for a person across all family groups
          - resolve thread by (`thread_id`, `person_id`) membership
        - Update share thread list and thread resolution paths to use member-based lookup first.
        - Keep payload/contracts unchanged for current UI compatibility.
      - Phase 9.2: creation model split (template vs conversation identity)
        - Keep audience template selection in UI.
        - Store conversation identity by member-set/thread membership semantics, not by active family-group route.
        - Prevent duplicate conversations by canonical active-member signature where applicable.
      - Phase 9.3: UI language and flow simplification
        - Rename user-facing surfaces from family-group wording to conversation wording (`Conversations`, `Chats`).
        - Keep family-group picker only for template defaults and filtering, not inbox scoping.
      - Phase 9.4: migration and cleanup
        - Backfill or normalize existing share rows into the final people-first model.
        - Remove obsolete family-group-scoped share guard logic once parity is proven.
    - API/UI/data changes:
      - API:
        - `/api/t/[tenantKey]/shares/threads` GET should return all conversations the actor belongs to, regardless of active family-group route.
        - `/api/t/[tenantKey]/shares/threads/[threadId]/...` routes should resolve access by membership first.
      - UI:
        - Shares list behaves as a member inbox.
        - Existing post/comment/conversation behavior remains while access semantics shift.
      - Data:
        - Start with helper/index/query changes only; no destructive schema migration in Phase 9.1.
    - Validation:
      - `npm run lint` passes.
      - `npm run build` passes.
      - Member sees the same threads when switching active family group.
      - Opening/posting/commenting in a thread does not fail due to active family-group mismatch when membership is valid.
    - Completion criteria:
      - Shares behaves as people-first conversation inbox.
      - Family group is no longer the primary runtime access key for reading conversations.
      - Existing media/person linkage remains intact.
  API/UI/data changes:
  - API: new `/api/t/[tenantKey]/shares/...` routes plus push subscription endpoints and dispatch hook.
  - UI: Home feed card + Shares screen + compose/comments interactions.
  - Data: new normalized share-thread and notification-support tables.
  Validation:
  - `npm run lint` passes.
  - `npm run build` passes (environment permitting).
  - User can create a thread by audience, upload media, and see post in continuous thread.
  - Thread comments persist and reload in order.
  - Tagged people media links are created/updated correctly.
  - Notification outbox entries are created for recipients.
  Completion criteria:
  - Family Shares is usable end-to-end with audience-based continuous threads.
  - Existing app media functionality remains stable.
  - Push infrastructure is wired and ready for production dispatch enablement.
- [ ] Media comments with threaded family conversations
  Priority: High
  Status: In progress 2026-03-30
  Est date: 2026-03-31
  Desc: Add robust media comments so family members can hold conversational threads on each media item, including replies, edit/delete controls, and audit-safe write behavior.
  Scope:
  - Add media-comment persistence table as a child model of media (`file_id`) scoped by family group.
  - Support threaded replies via `parent_comment_id`.
  - Support top-level comments and nested replies from media modal.
  - Store author identity context (`person_id`, display fallback, email), status, and timestamps.
  - Support comment edit and soft-delete while preserving thread continuity.
  - Enforce author/admin permissions for edit/delete.
  - Render comments in media modal with clear chronological thread ordering.
  - Keep current media metadata/linking/AI behavior unchanged.
  Phases:
  - Phase 1: Data model + OCI compatibility
    - Add `MediaComments` table contract in runtime table map.
    - Add compatibility bootstrap for create/alter/index in OCI path.
    - Add read/write helpers for list/create/update/soft-delete by tenant/file.
  - Phase 2: API routes
    - Add `GET/POST` comments route under media file path.
    - Add `PATCH/DELETE` comment-id route.
    - Validate payloads, parent-child linkage, and permission checks.
  - Phase 3: Media modal UI
    - Add `Comments` tab in media modal.
    - Add top-level comment composer and per-comment reply/edit/delete actions.
    - Render threaded view with status/error feedback.
  - Phase 4: Verification + docs
    - Run lint/build checks.
    - Update schema/design/change docs in same commit cycle.
  API/UI/data changes:
  - API: new media comments routes (`/api/t/[tenantKey]/photos/[fileId]/comments` and comment-id mutations).
  - UI: media modal gains threaded comments tab and actions.
  - Data: new `media_comments` table with indexes for (`family_group_key`, `file_id`, `created_at`) and (`parent_comment_id`).
  Validation:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Family member can add top-level comment and replies on a media file.
  - Author/admin can edit/delete; non-author non-admin cannot mutate others' comments.
  - Deleted comment keeps thread structure and reply visibility.
  Completion criteria:
  - Media modal supports stable conversational threads per media item.
  - Thread writes/reads are permission-safe and auditable.
  - No regressions in existing media detail, linking, and AI tabs.
- [ ] Weekly birthday newsletter emails by family-group membership
  Priority: High
  Status: Planned 2026-03-29
  Est date: 2026-04-03
  Desc: Send weekly emails to users with upcoming birthdays for people in family groups they can access, including profile highlights (attributes/hobbies/facts) with safe privacy-aware content.
  Scope:
  - Build weekly digest job for upcoming birthdays (default next 7 days; configurable window).
  - Resolve user recipients by active family-group memberships.
  - Group digest content by family group and birthday date.
  - Include concise person highlights where available:
    - hobbies
    - selected attributes/facts/events
    - optional profile/photo snippet
  - Add per-user newsletter preferences:
    - opt-in/out
    - frequency (weekly initial; extensible)
    - delivery day/time window
  - Add dedupe logic so multi-group users receive one consolidated send per schedule window.
  - Add delivery/audit tracking for sent, skipped, failed, and retried messages.
  - Keep role/access constraints aligned to family-group visibility rules.
  Phases:
  - Phase 1: Recipient + birthday query model
    - Define deterministic query for upcoming birthdays per family group and per user access.
    - Define exclusion rules (disabled users, missing email, opt-out).
  - Phase 2: Content assembly
    - Build digest template model (subject, grouped sections, highlights).
    - Add safe fallback content when highlights are sparse.
  - Phase 3: Preferences + controls
    - Add user preference fields and UI controls for newsletter opt-in/schedule.
    - Add admin visibility where needed for support/debug.
  - Phase 4: Scheduled send pipeline
    - Implement scheduled runner (cron/job) to compose and send digests.
    - Add idempotency keys + dedupe window to prevent duplicate sends.
  - Phase 5: Monitoring + retry + hardening
    - Add send audit and error tracking.
    - Add bounded retry logic and failure reporting.
    - Validate timezone handling and send windows.
  API/UI/data changes:
  - API/Jobs: scheduled digest generator/sender and support endpoints.
  - UI: user preference controls for birthday newsletter delivery.
  - Data: newsletter preference + send-log persistence (table(s) or equivalent store) for idempotency and audit.
  Validation:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Eligible users receive one correct weekly digest grouped by accessible family groups.
  - Content includes correct upcoming birthdays and selected highlights.
  - Opt-out users do not receive newsletter sends.
  - Multi-group users are deduped to one scheduled send per cycle.
  Completion criteria:
  - Weekly digest pipeline runs reliably with auditability.
  - Users can control subscription preferences.
  - Birthday content is accurate, access-scoped, and delivered on schedule.
- [ ] Family relationship games (child selection + sibling age order) with optional AI quiz generation
  Priority: High
  Status: Planned 2026-03-29
  Est date: 2026-04-02
  Desc: Build engaging family-learning quizzes in Games using deterministic family data for correctness, with optional AI assistance for prompt variety and round generation.
  Scope:
  - Add quiz mode 1: `Which children belong to these parents?`
    - Show parent(s) and a candidate list (ex: 8 names) with mixed distractors.
    - User selects all correct children.
  - Add quiz mode 2: `Order siblings by age`
    - Show sibling set and require oldest-to-youngest ordering.
  - Add scoring model based on accuracy + completion time.
  - Add round progression across multiple families/households in one session.
  - Keep answer correctness deterministic from canonical relationship and birth-date data.
  - Add optional AI-assisted content generation for:
    - wording/theme variants
    - hint text
    - difficulty tuning
  - Validate all AI-generated rounds against deterministic data rules before display.
  Phases:
  - Phase 1: Quiz data selectors + deterministic validators
    - Build household/sibling candidate selectors from canonical graph data.
    - Build strict validators for child-membership and age-order answers.
  - Phase 2: Core game engine
    - Implement round loop, timer, scoring, and result summary.
    - Implement difficulty settings (candidate size, distractor similarity, sibling count).
  - Phase 3: Game UI in `Games`
    - Build quiz cards, answer controls (checkbox + ordering UI), and progress display.
    - Build result/review view with correct-answer explanations.
  - Phase 4: Optional AI assist layer
    - Add AI generation path for prompt phrasing and round flavor text only.
    - Add deterministic post-generation validation and fallback to non-AI round generation.
  - Phase 5: Validation and balancing
    - Validate scoring fairness and timing behavior.
    - Validate edge-case handling (unknown birthdates, twins, incomplete households).
  API/UI/data changes:
  - API: game-round endpoints and scoring session endpoint (or server actions) for deterministic round generation and scoring.
  - UI: new Games flows for child-selection and sibling-order quizzes with timer/progress/score.
  - Data: optional game-session persistence for score history/leaderboards; no required schema change for core quiz correctness.
  Validation:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Child-selection quiz answers are always checked against deterministic parent-child links.
  - Sibling-order quiz answers are always checked against deterministic birth-date ordering rules.
  - AI-generated round text never overrides deterministic correctness.
  Completion criteria:
  - Two quiz modes are playable end-to-end with scoring and timing.
  - Correctness is deterministic and auditable.
  - Optional AI assistance improves variety without reducing accuracy.
- [ ] Person profile external private survey link -> attribute ingestion
  Priority: High
  Status: Planned 2026-03-29
  Est date: 2026-03-31
  Desc: Add a person-profile action that creates a private temporary survey link for a specific person, and map completed survey responses into canonical `Attributes` rows for that person.
  Scope:
  - Add `Create Survey Link` action on person profile/modal for authorized users.
  - Create tokenized survey links tied to:
    - `tenantKey`
    - `personId`
    - expiration timestamp
    - optional one-time or multi-submit policy
  - Provide a private external survey page reachable by token URL only.
  - On save/submit, map survey answers to canonical attribute writes for the linked person.
  - Support configurable survey field mapping (question -> attribute type/category/detail/date/notes).
  - Track audit metadata for survey-origin writes.
  - Support link revoke/disable before expiration.
  - Preserve current auth/session behavior for in-app users; survey token route uses token auth only.
  Phases:
  - Phase 1: Survey link data model + token lifecycle
    - Define storage for survey links/tokens, status, expiry, and target person.
    - Add token create/revoke/validate logic.
  - Phase 2: Survey page + submission API
    - Build token-gated survey page.
    - Build submission route that validates token and payload.
  - Phase 3: Attribute mapping engine
    - Implement deterministic mapping from survey answers to `Attributes` payloads.
    - Write attributes on explicit save/submit (not per keystroke).
  - Phase 4: Person profile action + admin controls
    - Add `Create Survey Link` button on person profile/modal.
    - Add copy link + revoke controls and status display.
  - Phase 5: Validation and hardening
    - Verify link expiry/revoke behavior.
    - Verify mapped attributes appear under target person.
    - Verify audit rows include survey-source context.
  API/UI/data changes:
  - API: survey-link create/revoke endpoints; token validate/submit endpoint.
  - UI: person profile survey-link controls; token survey form page.
  - Data: new survey-link/survey-response persistence layer (table(s) or equivalent store), plus canonical `Attributes` writes.
  Validation:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Created survey link opens only while valid and unrevoked.
  - Submit creates expected attribute rows for linked person and tenant.
  - Expired/revoked tokens cannot submit.
  Completion criteria:
  - Authorized user can generate and manage private person-specific survey links.
  - External responses reliably create canonical attributes for the target person.
  - Token security and auditability are in place.
- [x] Harden Help with deterministic task playbooks + dynamic deep links
  Priority: High
  Status: Completed 2026-03-30
  Est date: 2026-03-30
  Desc: Make Help reliable for common "how do I..." tasks by combining deterministic guidance for core workflows with dynamic, session-aware action links (including "Add photo to my profile"), while keeping AI fallback for unmatched questions.
  Scope:
  - Add a curated help intent/playbook set for top tasks:
    - add person
    - add photo/media to my profile
    - what is an attribute
    - add attribute/event/story
    - invite/access basics
  - Extend Help API response to support structured actions (`label`, `href`, `kind`, `requiresRole`, optional `description`) in addition to text answer.
  - Generate action links dynamically from current session context (`tenantKey`, `role`, `session.user.person_id`) so links target the current user and active tenant.
  - Add Help UI action rendering (button/link cards under the answer) instead of relying only on free-text instructions.
  - Add deep-link handling in person-profile flow so Help links can open specific context (`tab=photos`, `action=add-media`) for the active person route.
  - Preserve guardrails and role-aware responses (admin-only vs user-safe guidance).
  - Preserve AI text fallback for questions outside deterministic playbooks.
  Phases:
  - Phase 1: Intent and response contract
    - Define top-priority playbooks and matching logic.
    - Extend `/api/t/[tenantKey]/ai/help` response shape with structured action list.
  - Phase 2: Dynamic action builders
    - Add session-aware link builder utilities for tenant/person scoped routes.
    - Implement "Add photo to my profile" dynamic link generation.
  - Phase 3: Help UI actions
    - Render structured actions in Help panel with clear labels and safe navigation.
    - Keep answer text plus actions together for clarity.
  - Phase 4: Deep-link execution path
    - Add query-param handling in person-profile client/modal to switch to Media tab and trigger add-media action.
    - Ensure return path back to Help remains intact.
  - Phase 5: Validation and rollout
    - Validate deterministic responses and links for target intents.
    - Validate fallback AI behavior for unmatched questions.
  API/UI/data changes:
  - API: `/api/t/[tenantKey]/ai/help` adds structured action payloads for supported intents.
  - UI: Help assistant renders answer actions as clickable buttons/links.
  - UI routing: person profile/modal reads optional deep-link query params for tab/action targeting.
  - Data: No schema/data migration.
  Validation:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Asking "How do I add a photo to my profile?" returns a working action link for the signed-in person.
  - Clicking that action opens person profile in Media context and can launch add-media flow.
  - Asking "What is an attribute?" returns deterministic definition + relevant action links.
  - Non-playbook questions still get grounded AI responses.
  Completion criteria:
  - Core help intents return deterministic guidance with actionable links.
  - Links are user/tenant-aware and route correctly.
  - Help remains stable for unmatched questions via AI fallback.
- [ ] Person attribute import with in-modal format guide + file upload
  Priority: High
  Status: In progress 2026-03-29
  Est date: 2026-03-29
  Desc: Add a person-scoped attribute import workflow directly in the Person modal Attributes tab, including a format/guide button with sample data and a second button to upload an import file.
  Scope:
  - Add `Format & Guide` action in Person modal Attributes tab.
  - Add `Upload Import File` action in Person modal Attributes tab.
  - Limit imported rows to the active person in the open modal (no cross-person imports).
  - Provide import guidance with:
    - expected CSV headers
    - field type/size guidance
    - allowed attribute type/category options from active tenant definitions
    - sample CSV rows
  Phases:
  - Phase 1: Person import API
    - Add person-scoped import route to return guide metadata and accept CSV import payloads.
    - Validate rows against canonical attribute constraints and report row-level failures.
  - Phase 2: Person modal UI
    - Add two buttons in the Attributes tab for guide display and file upload.
    - Add guide modal/panel showing format details and sample rows.
  - Phase 3: Import execution + refresh
    - Read selected file client-side and post CSV to route.
    - Refresh person attributes/media state after successful import.
  - Phase 4: Validation
    - Confirm imports create attributes for active person only.
    - Confirm guide shows current attribute type/category options and sample CSV.
  API/UI/data changes:
  - API: new person-scoped attributes import route (guide + upload import).
  - UI: Person modal Attributes tab gets guide and upload controls.
  - Data: creates person attributes via canonical `Attributes` write path; no schema change.
  Validation:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Uploading valid CSV in person modal creates attributes and refreshes the view.
  Completion criteria:
  - Two-button import UX exists in person modal Attributes tab.
  - Guide includes field sizing/types, allowed types/categories, and sample data.
  - Import is constrained to the active person.
- [ ] Add attribute linking in Person modal Media detail ("Linked To")
  Priority: High
  Status: In progress 2026-03-29
  Est date: 2026-03-29
  Desc: Extend the Person modal Media detail link picker so users can link selected media to existing attributes of the active person, in addition to people and households.
  Scope:
  - Add `attribute` as a supported link target in the Person modal `Linked To` search picker.
  - Limit attribute search candidates to attributes owned by the active person in the open modal.
  - Show linked attribute chips in the same `Linked To` list and support removing those links.
  - Keep existing person/household link behavior unchanged.
  Phases:
  - Phase 1: API route support
    - Add tenant-scoped route to add/remove a media link for an existing person attribute.
    - Validate person and attribute ownership before link mutation.
  - Phase 2: Person modal UI wiring
    - Extend search result types and chips to include attributes.
    - Add attribute link/unlink handlers and pending-operation state.
  - Phase 3: Association refresh model
    - Include active-person attribute associations in selected-photo association refresh.
    - Preserve people/household refresh behavior from existing `/photos/search` path.
  - Phase 4: Validation
    - Confirm attribute options are limited to active person attributes.
    - Confirm add/remove link updates chips and persists after modal reopen.
  API/UI/data changes:
  - API: add person-attribute media link mutation route under tenant/person/attribute path.
  - UI: `PersonEditModal` `Linked To` list includes `attribute` chips and search options.
  - Data: `media_links` adds/removes `entity_type='attribute'` rows for selected attribute IDs.
  Validation:
  - `npm run lint` passes.
  - `npm run build` passes.
  - In deployed UI, selected media can be linked/unlinked to active-person attributes from the same linking control.
  Completion criteria:
  - `Linked To` supports people, households, and attributes.
  - Attribute search candidates are restricted to the active person's attributes.
  - Link changes persist and reload correctly.
- [ ] Extend direct media delivery model to Person modal Media tab
  Priority: High
  Status: In progress 2026-03-29
  Est date: 2026-03-29
  Desc: Apply the media-library direct-loading model to the Person modal `Media` tab so tiles stop depending on per-image proxy auth checks and load reliably/speed-first.
  Scope:
  - Authorize once on `/api/t/[tenantKey]/attributes` for the person entity.
  - Return direct OCI media URLs in that attributes response for linked media (`previewUrl` and `originalUrl`) when object keys exist.
  - Load image tiles directly from OCI preview URLs with per-file fallback to existing `/viewer/photo/...` proxy paths on load error.
  - Load modal originals from direct OCI original URLs where available, with safe fallback for failures.
  - Keep runtime thumbnail backfill behavior active for rows missing `thumbnail_object_key` so preview fallback self-heals legacy assets.
  - Ensure person-linked media visibility is not constrained to only the active family group for users with access to multiple groups.
  Phases:
  - Phase 1: API payload extension
    - Extend person-attributes media link payload shape to include object keys and direct URL fields.
    - Generate direct URLs once per request via OCI direct URL factory.
  - Phase 2: Person modal UI cutover
    - Update tile/detail image sources to prefer direct URLs.
    - Add per-file fallback tracking for preview and original URL failures.
  - Phase 3: Legacy thumbnail resilience
    - Preserve preview fallback path so missing thumbnail keys continue to self-heal via existing backfill behavior.
    - Verify fallback no longer leaves persistent blank tiles.
  - Phase 4: Validation
    - Confirm person modal tiles render directly from OCI for keyed assets.
    - Confirm no regression for audio/video/document media paths.
    - Confirm person modal still shows linked media across accessible family groups.
  API/UI/data changes:
  - API: `/api/t/[tenantKey]/attributes` includes direct URL fields for media links.
  - UI: `PersonEditModal` media tile/detail image loads prefer direct URLs with fallback.
  - Data: No schema change required; existing thumbnail backfill remains the healing mechanism.
  Validation:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Deployed person modal media images load reliably and faster than proxy-only behavior.
  Completion criteria:
  - Person modal image tiles no longer rely primarily on per-image proxy endpoints.
  - Missing thumbnails no longer produce persistent blank tiles in normal usage.
- [ ] Direct thumbnail delivery (authorized list + OCI direct URLs + thumbnail backfill)
  Priority: High
  Status: In progress 2026-03-29
  Est date: 2026-03-29
  Desc: Remove per-image auth/proxy bottlenecks on media tiles by authorizing once on media search, returning OCI-direct thumbnail URLs in the search/detail payload, and backfilling missing thumbnail object keys so preview requests do not keep falling back to large originals.
  Scope:
  - Keep tenant authorization at `/api/t/[tenantKey]/photos/search` as the primary access gate for tile eligibility.
  - Add direct OCI URL fields to media search/detail payloads (`previewUrl`, `originalUrl`) when object keys are available.
  - Move media tile image loading to direct preview URLs with safe fallback to existing proxy routes on load failure.
  - Support modal image/document direct loading from signed/direct object URLs with fallback to existing proxy paths.
  - Add missing `thumbnailObjectKey` to list payloads so modal metadata no longer waits on detail fetch just to display that field.
  - Add safe thumbnail backfill behavior for image assets missing `thumbnail_object_key` so preview paths can self-heal legacy rows.
  - Preserve existing behavior for non-image assets and for rows without OCI object keys.
  Phases:
  - Phase 1: URL delivery plumbing
    - Add OCI direct URL generation helper in object storage layer with safe fallback behavior when signing/direct URL generation is unavailable.
    - Extend search/detail routes to include `previewUrl`/`originalUrl` and key fields from canonical `MediaAssets`.
  - Phase 2: UI cutover with fallback
    - Update media tiles and modal preview to use direct URLs first.
    - Keep robust per-item fallback to existing `/viewer/photo/...` proxy paths on image load error.
  - Phase 3: Thumbnail-key healing
    - Add runtime-safe thumbnail generation/backfill path for image assets that have original object keys but missing thumbnail keys.
    - Persist generated thumbnail keys on `MediaAssets` to eliminate repeated fallback work.
  - Phase 4: Validation
    - Confirm tile network behavior uses OCI-direct URLs for items with thumbnail keys.
    - Confirm unauthorized media still does not appear from search results.
    - Confirm modal metadata shows `thumbnailObjectKey` immediately when present in list payload.
    - Confirm legacy rows with missing thumbnail keys are healed and then serve previews without original-size fallback.
  API/UI/data changes:
  - API: `/photos/search` and `/photos/[fileId]` include direct URL fields and thumbnail/original object key-backed fields.
  - UI: media tile/modal preview use direct URLs first with proxy fallback.
  - Data: `MediaAssets.thumbnail_object_key` can be backfilled for legacy image assets when missing.
  Validation:
  - `npm run lint` passes.
  - `npm run build` passes.
  - Deployed media tiles load via direct preview URLs for keyed assets and remain functional via fallback for edge cases.
  Completion criteria:
  - Media tile loading is no longer bottlenecked by per-image session-checked proxy requests for keyed OCI assets.
  - Missing thumbnail keys are reduced through backfill and no longer routinely force large-original preview fallbacks.
- [ ] Correct media recency to use database add timestamp
  Priority: High
  Status: In progress 2026-03-25
  Est date: 2026-03-25
  Desc: Fix media ordering so "recent" means the date/time the file was added to the database, not the file's old browser `lastModified` timestamp or the photo's capture date. Keep `photo_date` and EXIF fields as the media-date model, and make `MediaAssets.created_at` the immutable database add/upload timestamp used for library recency.
  Scope:
  - Redefine `MediaAssets.created_at` in active runtime behavior as the immutable database add/upload timestamp.
  - Stop seeding `MediaAssets.created_at` from browser `fileCreatedAt` / `lastModified`.
  - Preserve `MediaAssets.photo_date` as the canonical user/media date and keep EXIF capture fields separate.
  - Backfill existing `MediaAssets.created_at` rows where upload audit data proves the real add time.
  - Reverify media library sorting using the new timestamp semantics.
  Phases:
  - Phase 1: Design + schema contract
    - Update `designchoices.md` and `docs/data-schema.md` so `created_at` means database add/upload timestamp, not media creation/capture time.
    - Record that `photo_date` and EXIF fields remain the media-date model.
  - Phase 2: Write-path correction
    - Update person and household upload routes so `created_at` is set to `new Date().toISOString()` at upload time.
    - Keep `photo_date` defaulting from the requested user date or the file timestamp fallback, not from the upload timestamp.
    - Preserve the existing immutable-upsert rule so later links/edits do not overwrite asset `created_at`.
  - Phase 3: Data backfill
    - Backfill `MediaAssets.created_at` from `AuditLog.timestamp` for upload events where `AuditLog.entity_id = MediaAssets.file_id`.
    - Restrict the backfill to rows where the upload audit timestamp is authoritative for the original add event.
    - Leave rows without upload-audit evidence unchanged in this phase rather than inventing a weaker timestamp.
  - Phase 4: Validation
    - Verify the just-uploaded OCI-native file sorts into the first page by `created_at`.
    - Verify top-12 ordering from `/photos/search` matches `MediaAssets.created_at DESC`.
    - Verify newly uploaded old photos no longer inherit 2022-style file timestamps as recency values.
  API/UI/data changes:
  - API: Media search/detail continue returning `createdAt`, but it now represents database add/upload time.
  - UI: Media library recency becomes true upload recency.
  - Data: Targeted OCI backfill updates existing `MediaAssets.created_at` values from authoritative audit evidence.
  Validation:
  - `npm run build` passes.
  - The latest uploaded file appears in the top 12 when sorted by recent.
  - `MediaAssets.created_at` for new uploads reflects current upload time, not browser file age.
  - Existing rows with upload audit evidence are normalized to audit-backed add timestamps.
  Completion criteria:
  - `created_at` means database add/upload time everywhere in active media runtime behavior.
  - `photo_date` and EXIF remain separate from upload recency.
  - The media library's recent ordering matches actual upload timing.
- [ ] Reset media modal to stored-detail and stored-snapshot mode
  Priority: High
  Est date: 2026-03-24
  Desc: Remove live intelligence behavior from the media modal so the modal only displays stored media detail, stored links, and stored analysis/process snapshots. The modal should stop triggering or offering any active intelligence, EXIF, processing-status refresh, or face-association actions until the intelligence workflow is redesigned.
  Scope:
  - Remove active modal controls for:
    - `Generate Suggestions`
    - `Load Processing Status`
    - `Load EXIF`
    - `Use Title`
    - `Use Description`
    - `Use Date`
    - `Associate Face`
  - Remove any auto-run intelligence behavior when the modal opens.
  - Keep media detail editing, linked people/households editing, and stored analysis/process snapshot display.
  - Do not delete intelligence routes/tables in this phase; only deactivate them from the modal UI and modal-triggered behavior.
  Phases:
  - Phase 1: Design reset documentation
    - Record that the media modal is now a stored-data/read-only intelligence surface.
    - State explicitly that modal intelligence actions are inactive pending redesign.
  - Phase 2: Modal UI shutdown
    - Remove the active intelligence button from the modal header.
    - Remove the embedded interactive photo-suggestions card from the `Info` tab.
    - Convert the `Analysis` tab to read-only stored snapshot display only.
    - Remove modal-triggered EXIF/status refresh and face-association actions.
  - Phase 3: Active behavior shutdown
    - Remove the modal auto-run intelligence effect.
    - Ensure opening the modal does not trigger intelligence/status/exif requests.
    - Ensure the modal no longer posts to intelligence or face-association routes from any button path.
  - Phase 4: Validation
    - Confirm the media modal still opens and shows media detail plus stored snapshot/process data.
    - Confirm modal open no longer triggers intelligence/status/exif network activity.
    - Confirm linked people/households editing and normal media detail save still work.
  API/UI/data changes:
  - UI: Media modal becomes a stored-detail and stored-snapshot surface with no active intelligence controls.
  - API: Existing intelligence-related routes remain available but are no longer invoked from the media modal.
  - Data: No schema/data migration in this phase.
  Validation:
  - `npm run build` passes.
  - Media modal header contains no active intelligence action.
  - Opening the modal no longer auto-runs intelligence.
  - `Analysis` tab shows stored snapshot/process data only.
  Completion criteria:
  - No modal control can trigger intelligence, EXIF loading, processing-status recompute, or face association.
  - Media detail and stored snapshot display remain functional.
  - The design reset is documented.
- [x] Canonicalize media asset fields on `MediaAssets` and stop `media_metadata` writes
  Priority: High
  Status: Completed 2026-03-25
  Est date: 2026-03-25
  Desc: Move the remaining canonical photo-level fields onto `MediaAssets`, stop writing runtime JSON into `MediaAssets.media_metadata`, treat `created_at` as the immutable asset timestamp, and reduce `MediaLinks` to association-only runtime behavior. Defer the `media_id` / `file_id` simplification until this task is complete so the current release stays focused on one storage-model cutover.
  Scope:
  - Add canonical `MediaAssets` columns for:
    - `media_kind`
    - `label`
    - `description`
    - `photo_date`
  - Keep `created_at` as the canonical immutable asset timestamp and stop any route/helper from overwriting it after the first asset write.
  - Remove active runtime dependence on `MediaAssets.media_metadata` for:
    - `captureSource`
    - `processingStatus`
    - `photoIntelligence`
    - `photoIntelligenceDebug`
    - legacy object-key/source/checksum/dimension data
    - leftover thumbnail detail payload fields
  - Remove active runtime dependence on `MediaLinks.label`, `MediaLinks.description`, and `MediaLinks.photo_date` as canonical media metadata; keep link rows for association only.
  - Remove `storage_provider` from the active schema/runtime contract in this phase because OCI object storage is now the only supported backend.
  - Do not address `media_id` / `file_id` redundancy in this task; keep that as an explicitly deferred follow-up after the new canonical asset model is stable.
  Phases:
  - Phase 1: Design + schema contract
    - Update `designchoices.md` and `docs/data-schema.md` to state that canonical media-level name, description, user date, media kind, and immutable created timestamp live on `MediaAssets`.
    - Extend `oci-schema.sql` and `ensureMediaAssetsTableCompatibility()` for `media_kind`, `label`, `description`, and `photo_date`.
    - Remove `storage_provider` from the active documented contract and plan the schema/runtime cleanup for the same release.
  - Phase 2: Data backfill + timestamp normalization
    - Backfill `MediaAssets.label`, `MediaAssets.description`, and `MediaAssets.photo_date` from existing `MediaLinks` using deterministic per-`file_id` precedence rules.
    - Backfill missing `media_kind` from existing metadata or file-extension/mime inference.
    - Normalize `MediaAssets.created_at` so each asset keeps one stable timestamp and future writes never replace it.
    - Do not derive `created_at` from EXIF capture date or user-entered `photo_date`; those remain separate concepts.
  - Phase 3: Write-path cutover
    - Update upload, link, detail edit, and media association flows to write canonical media fields to `MediaAssets`.
    - Stop writing `MediaAssets.media_metadata` for capture source, processing status, intelligence/debug payloads, legacy object-storage data, and thumbnail detail payloads.
    - Stop updating `MediaLinks.label`, `MediaLinks.description`, and `MediaLinks.photo_date` as the canonical write target.
  - Phase 4: Read-path cutover
    - Update media library/detail/order logic to read canonical media name, description, user date, media kind, and created timestamp from `MediaAssets`.
    - Update UI media-type detection to read `MediaAssets.media_kind` instead of parsing JSON.
    - Remove active runtime reads of `processingStatus`, `photoIntelligence`, and other media-metadata JSON from media library/detail surfaces.
  - Phase 5: Cleanup + validation
    - Remove `storage_provider` from remaining code paths and schema references.
    - Verify `MediaAssets.media_metadata` is no longer written by active routes.
    - Confirm the media library and detail APIs still return the expected item shape using normalized columns only.
    - Leave `media_id` / `file_id` simplification deferred to a later dedicated task.
  API/UI/data changes:
  - API: `/photos/search`, `/photos/[fileId]`, upload routes, and edit routes should resolve canonical media metadata from `MediaAssets`.
  - UI: Media detail and media library should display asset-level name/date/description from `MediaAssets`; stored processing/intelligence snapshots should no longer come from JSON on these surfaces after cutover.
  - Data: One-time backfill is required for the new `MediaAssets` columns and immutable `created_at` normalization.
  Validation:
  - `npm run build` passes.
  - Media upload/link/edit flows persist `media_kind`, `label`, `description`, `photo_date`, and stable `created_at` on `MediaAssets`.
  - Media library ordering uses `MediaAssets.created_at`, not link timestamps.
  - No active route writes new `media_metadata` payloads.
  - `storage_provider` is gone from active schema/runtime behavior.
  Completion criteria:
  - `MediaAssets` is the only canonical storage location for media-level metadata.
  - `MediaLinks` is association-only in active runtime behavior.
  - `created_at` is immutable after initial asset write.
  - `media_metadata` is no longer used by active runtime writes.
  - `media_id` / `file_id` redundancy is explicitly deferred, not mixed into this change.
- [x] Rework media display controls after the `MediaAssets` canonicalization cutover
  Priority: Med
  Status: Completed 2026-03-25
  Est date: 2026-03-26
  Desc: After the canonical `MediaAssets` cutover lands, fix the media display so it no longer behaves like an implicit newest-10 image list driven by non-canonical ordering. Add explicit filters and `Next 12` / `Last 12` navigation based on canonical asset fields.
  Scope:
  - Change the default media display to use canonical `MediaAssets` ordering instead of `MediaLinks.created_at`.
  - Add user-facing filter controls for the agreed media slices.
  - Replace the current implicit limit behavior with explicit batched navigation using `Next 12` and `Last 12`.
  - Keep the media detail editor and link-management flows working with the new list controls.
  Validation:
  - Media display order matches canonical `MediaAssets.created_at`.
  - Users can filter the media list without losing the current selection state unexpectedly.
  - `Next 12` and `Last 12` navigation work without falling back to the current hidden top-10 behavior.
- [ ] Make auth/session multi-tenant (no re-auth on family switch)
  Priority: High
  Status: In progress 2026-03-27 (awaiting validation)
  Desc: Replace the single-tenant session model with one session that lists all accessible family groups so switching families no longer causes 401/403, with a feature flag to fall back to current behavior.
  Scope:
  - Session payload includes `accessibleTenants[]` and `preferredTenant` on sign-in.
  - `requireTenantAccess` allows any tenant in `accessibleTenants`; still denies tenants not in the list.
  - Callback/session validity is tenant-agnostic; derive tenant from the request path.
  - `active_tenant` becomes UI preference only; switching tenants just reloads data.
  Phases:
  - Phase 1: Feature flag + guard support (multi-tenant guard when flag on, existing behavior when off). ✅ Done in `requireTenantAccess`, gated by `ENABLE_MULTI_TENANT_SESSION`.
  - Phase 2: Session issuance populates `accessibleTenants`/`preferredTenant`.
  - Phase 3: Client updates remove assumptions that session tenant === active tenant. (Middleware and family switch API now allow refresh when flag is on; client fetches already key off route+cookies—no further changes planned unless validation exposes gaps.)
  - Phase 4: Validation with multi-family user (API/media/viewer) and intentional forbidden tenant check. **Pending**
  Validation:
  - `npm run build` passes.
  - Switching family groups for a user with multiple memberships requires no re-auth and no 401/403 for allowed tenants.
  - Accessing a non-member tenant still returns 403.
  Completion criteria:
  - Tenant switches are auth-stable; feature flag can revert to single-tenant checks if needed.
- [ ] Update login screen UX (show password, add logo)
  Priority: Med
  Status: Planned 2026-03-27
  Desc: Modernize login: show a password field, remove “look for password in email” messaging, and display the app logo.
  Scope:
  - Add visible password input to the login form.
  - Remove any “check email for password” text.
  - Add the app logo to the login page header.
  Validation:
  - `npm run build` passes.
  - Login page renders with logo and password field; no legacy messaging.
- [ ] Normalize person primary-photo model to one global canonical headshot
  Priority: High
  Est date: 2026-03-23
  Desc: Make person headshot selection person-based only by treating `People.photo_file_id` as the single canonical primary photo for a person across all family groups. Remove tenant-scoped person-photo primary authority from runtime behavior, repair stale data left by the old dual-source model, and fix person-photo surfaces that fall back to person IDs instead of names.
  Scope:
  - Treat `People.photo_file_id` as the only authoritative primary photo pointer for people.
  - Stop relying on `MediaLinks.is_primary` for `entity_type='person'` when reading, saving, or rendering person photos.
  - Keep household primary-photo behavior unchanged.
  - Repair stale `People.photo_file_id` rows and duplicate person-photo primaries left by the old route behavior.
  - Ensure person-linked photo flows resolve and display person names, not person IDs.
  Phases:
  - Phase 1: Design + source-of-truth alignment
    - Update design docs to record that person primary photos are global/person-scoped, not family-group-scoped.
    - Identify all person-photo save/upload/link/delete code paths that still read or write `isPrimary` as authoritative state.
    - Define the runtime rule that a linked person photo is primary only when its `fileId === People.photo_file_id`.
  - Phase 2: Runtime write-path changes
    - Update person photo upload, attribute create, attribute patch, and delete flows to set or clear `People.photo_file_id` directly.
    - Ensure new primary selection validates that the chosen file is linked to that person before updating the person row.
    - Keep person `MediaLinks` rows for association/search metadata, but stop using `is_primary` on those rows as the deciding field.
  - Phase 3: Runtime read-path + UI changes
    - Update person media read models and person photo UI to compute `isPrimary` from `People.photo_file_id`.
    - Remove person-photo sorting/selection logic that depends on tenant-scoped `media_links.is_primary`.
    - Keep existing household media read logic unchanged.
  - Phase 4: Data remediation + person-name display fix
    - Backfill stale `People.photo_file_id` values where a single linked person photo should now be canonical.
    - Normalize duplicate person-photo primary flags that were left behind by the old model.
    - Fix person-photo flows that currently fall back to raw `personId` strings by resolving names from canonical person records with safe display-name fallback.
  Validation:
  - A person can have only one effective primary photo because the UI and runtime derive primary from `People.photo_file_id` only.
  - Changing a person’s primary photo in one family group updates the same canonical headshot everywhere for that person.
  - Removing the current primary photo recomputes or clears `People.photo_file_id` correctly.
  - Existing stale rows like Brent Estes are repaired and the People tile matches the linked primary photo.
  - New person-photo suggestion/search surfaces show the person’s display name, not `p-xxxxxxxx`.
  Completion criteria:
  - No person-photo save/read path depends on tenant-scoped `media_links.is_primary` for authority.
  - `People.photo_file_id` is the only canonical person headshot field in active runtime behavior.
  - Targeted build and OCI data checks confirm the old split-brain state is removed.
- [ ] Face recognition architecture and phased implementation for media upload
  Priority: High
  Est date: 2026-04-20
  Desc: Add reviewed face-recognition suggestions in media flows so uploads can propose likely people matches across accessible family groups, with strict permission filtering, one global person identity model, and no silent auto-assignment.
  Scope:
  - Detect faces from uploaded images and create per-face records.
  - Generate embeddings and query nearest candidates from a face index.
  - Return ranked match suggestions with confidence for user review.
  - Allow confirm/reject actions to improve matching quality over time.
  - Enforce access controls so suggestions only include people the current user can access.
  - Treat person face profiles and detected face instances as global identity data, not family-scoped duplicates.
  - Add biometric/privacy controls (retention, delete cascade, audit).
  Architecture:
  - Services
    - `FaceDetector`: extracts face bounding boxes from image bytes.
    - `FaceEmbedder`: generates embedding vectors for each detected face crop.
    - `FaceMatchEngine`: similarity search + score normalization + thresholding.
    - `FaceReviewService`: confirm/reject lifecycle and profile update logic.
  - Processing model
    - Upload is write-fast and enqueues async face processing job.
    - Worker pipeline: load image -> detect faces -> embed -> match -> persist suggestions.
    - Existing media backfill runs as resumable batch jobs.
  - Suggested data model
    - `face_instances`
      - `face_id` (PK), `media_id`, `file_id`, `bbox_x`, `bbox_y`, `bbox_w`, `bbox_h`,
      - `embedding_vector` (or `embedding_ref`), `quality_score`, `created_at`, `updated_at`.
    - `face_matches`
      - `match_id` (PK), `face_id`, `candidate_person_id`, `confidence_score`,
      - `match_status` (`suggested|confirmed|rejected`), `reviewed_by`, `reviewed_at`, `created_at`.
    - `person_face_profiles`
      - `profile_id` (PK), `person_id`, `embedding_centroid` (or references), `sample_count`, `updated_at`.
    - `face_review_audit`
      - `audit_id` (PK), `face_id`, `person_id`, `action`, `actor_user_id/email`, `family_group_key`, `created_at`.
  - Access model
    - Face/profile storage is global by `person_id` and `file_id`.
    - Candidate search can use all global person face profiles.
    - Response filter enforces current-user family access before returning candidates.
    - No cross-tenant leakage in responses; access is enforced at suggestion/read/review time instead of by duplicating storage per family.
  - UX model
    - Upload card shows `Face analysis in progress`.
    - Suggestions panel per photo: face chips + top candidates + confidence bands.
    - Actions: `Confirm`, `Reject`, `Not sure`, `Create person`.
    - Never auto-link without explicit confirmation.
  Phase 1 (MVP suggest-only):
  - 2026-03-22 progress: Face/profile storage and canonical identity are now global by `file_id` and `person_id`, with family access enforced when candidate suggestions are read instead of by duplicating biometric rows per family.
  - Add schema tables + migration.
  - Add worker scaffold + queue trigger from upload routes.
  - Persist face instances and raw candidate suggestions.
  - Add read-only suggestion UI.
  Validation:
  - Uploading an image with faces produces `face_instances` and `face_matches`.
  - The same person has one canonical face-profile identity everywhere in the app.
  - Only accessible people appear in suggestions.
  - 2026-03-22 implementation plan:
    - Use the existing `/api/t/[tenantKey]/photos/[fileId]/intelligence` route as the first persisted face-analysis trigger so the app reuses the already-working OCI object-byte load, auth, and media metadata update path before adding a separate worker queue.
    - Add OCI bootstrap support plus schema/docs entries for `face_instances`, `face_matches`, and `person_face_profiles`, with face/profile identity stored globally by `file_id` and `person_id` instead of partitioning storage by `family_group_key`.
    - Extend OCI Vision image analysis to request face embeddings in addition to labels/objects, then persist detected face boxes, quality/confidence scores, and embedding payloads for the analyzed image.
    - Seed or refresh global `person_face_profiles` from canonical person headshots, preferring cached profile rows and opportunistically updating profiles when a primary person photo upload provides fresh image bytes.
    - Generate suggest-only candidate matches by comparing detected face embeddings against global cached person profiles, then filter the returned candidate set to people accessible in the current family context before writing UI-facing suggestion metadata.
    - Render a read-only face suggestions section in the media detail modal that shows each detected face plus top candidate people/confidence bands without auto-linking or creating person relationships yet.
    - Validate with `npm run build`, then regenerate production photo intelligence on images with and without faces and confirm table persistence plus metadata-backed UI rendering.
  Phase 2 (review + learning loop):
  - 2026-03-22 implementation plan (manual face association MVP):
    - Add a reviewed manual-association workflow in the media detail modal that operates on already-detected OCI face instances instead of relying on automatic candidate ranking.
    - Render a visible crop/preview for each detected face using the stored normalized face bounding box so the user can confirm the exact face region being associated.
    - Add a tenant-scoped API to explicitly associate one detected `face_id` with one accessible `person_id`, without auto-linking any other faces in the photo.
    - On manual confirmation, persist that relationship in `face_matches` with `match_status='confirmed'` and update the canonical `person_face_profiles` row for that `person_id` using the confirmed face embedding.
    - For the first cut, support the single-person-in-photo use case cleanly, while keeping the UI/API shape compatible with multiple detected faces later.
    - Keep existing suggest-only matching code available, but treat this manual face-to-person confirmation flow as the required reviewed path for building trustworthy person face profiles.
    - Validate with `npm run build`, then confirm in production that a detected face crop can be associated to a selected person and that the person profile row stores the embedding for that person.
  - 2026-03-22 performance experiment plan:
    - Remove the generic OCI Vision label/object detection request from the recognition path and test whether a single `FACE_EMBEDDING` request can supply both detected face regions and usable embeddings for matching.
    - Add step-level latency metrics for source-byte load, image preparation, OCI Vision request time, face-persistence time, metadata-update time, and total route time so slow photos can be diagnosed from the debug payload instead of inferred.
    - Keep this as an implementation experiment only for now: do not update the permanent design decision docs until runtime behavior and performance are validated.
    - Validate with `npm run build`, then compare production debug timings and face-suggestion responsiveness on known slow photos before deciding whether to keep the one-call Vision path.
  - 2026-03-22 experiment adjustment:
    - Root cause from production debug showed whole-image `FACE_EMBEDDING` requests failing before the OCI TypeScript SDK could surface a readable service error, while source-byte load and EXIF remained fast.
    - Switch `Generate Suggestions` to `FACE_DETECTION` only so the route still finds and persists face boxes quickly without paying for or failing on full-image embedding requests.
    - Generate embeddings later from the selected face crop during manual `Associate Face`, and use the same detect-then-crop-then-embed path when seeding canonical person face profiles from headshots.
    - Keep the latency debug fields so production runs still expose source-load, Vision request, face-persistence, and total route timing for diagnosis.
  - 2026-03-22 experiment rollback note:
    - Production debug showed that `FACE_DETECTION` alone was also less reliable than the older mixed OCI analyze request on some images.
    - Revert `Generate Suggestions` to the last known-good primary OCI analysis request (`IMAGE_CLASSIFICATION` + `OBJECT_DETECTION` + `FACE_DETECTION`) for face-box generation, while keeping crop-based embedding for manual face association and headshot profile seeding.
    - Persist the final latency/debug payload after timing fields are populated so stored media metadata no longer reopens with zeroed `metadataUpdateMs` and `routeTotalMs`.
  - 2026-03-22 OCI diagnostics patch:
    - Patch the OCI helper error formatter at runtime so if the SDK crashes while building `OciError`, the app still preserves the raw OCI response body, service code, status code, and request ID.
    - Surface that preserved raw OCI rejection through the existing Vision debug message path so future Vision failures can be diagnosed from the actual service response instead of the masked `toLowerCase` crash.
  - 2026-03-23 direct REST diagnostic:
    - Add a standalone signed OCI Vision diagnostic script that bypasses the SDK error formatter entirely and prints raw HTTP status, body, and `opc-request-id` for a local test image.
    - Support `mixed`, `detect`, and `embed` feature modes so the same image can be tested against the exact request shapes the app has been using.
  - 2026-03-23 Vision transport replacement plan:
    - Root cause from direct A/B testing showed that the same failing production image succeeds via a direct signed OCI Vision REST request and fails only through the high-level `AIServiceVisionClient.analyzeImage(...)` wrapper path.
    - Replace the production Vision request path with direct signed REST calls that keep the existing OCI SDK auth/signing/http client, but bypass the generated `analyzeImage` response/error wrapper for `Generate Suggestions` and face-embedding requests.
    - Keep the existing request shapes, image-preparation logic, and app-normalized Vision output contract unchanged so only the transport/error layer changes.
    - Surface explicit HTTP status, service code, raw body, and `opc-request-id` from the direct response path whenever OCI returns a non-OK response.
    - Validate with `npm run build`, then compare production behavior on a known failing image (`Steve's Mission to Guatemala`) and a known working image (`Brent Headshot - Working`).
  - 2026-03-23 EXIF-at-upload + media processing status plan:
    - Move EXIF extraction from the photo-intelligence route to every image upload path so file metadata is collected once when the original bytes are first written to OCI.
    - Persist the normalized EXIF fields during upload for both person-photo and household-photo uploads, and leave non-image uploads with empty EXIF fields.
    - Update the intelligence route to reuse only the already-persisted EXIF fields instead of reparsing the source image bytes during `Generate Suggestions`.
    - Add a dedicated status tab to the media modal that shows the current step state for upload, EXIF, thumbnail generation, face coordinates identified, face vectors stored, and face identities verified.
    - Drive those status indicators from persisted media metadata, persisted EXIF columns, stored face-instance rows, confirmed face-match rows, and current suggestion/debug payloads instead of transient UI state alone.
    - Validate with `npm run build`, then confirm in production that new uploads already have EXIF before running suggestions and that the media modal status tab reflects both completed and pending steps correctly.
  - 2026-03-23 analysis-tab on-demand status/exif plan:
    - Stop computing processing status automatically on every media-detail open so the modal does not pay for extra status queries unless the user asks for them.
    - Add a manual `Load Processing Status` action that recomputes the status snapshot on demand, persists it back to media metadata, and then lets future opens reuse the cached snapshot.
    - Add a manual `Load EXIF` action for older image files whose EXIF was never collected at upload, and persist the extracted EXIF plus refreshed processing status when that button is used.
    - Keep the `Face Vectors` and `Face Identities` tiles behavior unchanged, but show the original file name in the `Upload` tile, show the thumbnail file/object name in the `Thumbnail` tile, and show the detected face count directly in the `Face Coordinates` tile.
    - Validate with `npm run build`, then confirm in production that opening the media modal no longer auto-loads processing status, that the two on-demand buttons work, and that the requested tile details display correctly.
  - Add confirm/reject APIs and UI actions.
  - Persist review actions + audit rows.
  - Update `person_face_profiles` from confirmed samples.
  Validation:
  - Confirmed suggestions create durable person links and improve future ranking.
  - Rejected suggestions are suppressed for the same face/profile pair.
  Phase 3 (backfill + quality controls):
  - Backfill existing media in batches with resumable checkpoints.
  - Add confidence thresholds and false-positive guardrails.
  - Add admin settings for enable/disable and confidence tuning.
  Validation:
  - Backfill completes without blocking normal uploads.
  - Precision/recall metrics are captured for tuning.
  Phase 4 (privacy + lifecycle hardening):
  - Add delete cascade for person/media removal.
  - Add retention rules and optional reprocessing controls.
  - Document biometric handling in help/admin policy surfaces.
  Validation:
  - Deleting person/media removes or invalidates associated face artifacts.
  - Audit shows who confirmed/rejected each suggestion.
- [ ] Photo intelligence pipeline: people tagging + AI description + date inference
  Priority: High
  Est date: 2026-04-24
  Desc: Enrich uploaded photos with reviewed people tags, AI-generated human-friendly descriptions (for example "Fun with cousins at the beach"), and best-available photo date (explicit or estimated), then persist all outputs in existing media entities and audit trails.
  Scope:
  - Add caption generation for photos after upload.
  - Add date extraction/inference with confidence and estimated flag behavior.
  - Integrate face-tag suggestions with person-link confirmation UI.
  - Persist outputs in the canonical media model without reintroducing active `media_metadata` JSON writes.
  Data mapping (current app model after `MediaAssets` canonicalization):
  - `MediaAssets.label`: short title/caption (editable, user-facing).
  - `MediaAssets.description`: richer AI photo description (editable).
  - `MediaAssets.photo_date`: resolved date (explicit or inferred).
  - `MediaLinks`: reviewed people/household/attribute associations only.
  - `Audit`: log AI suggestion generation and user confirm/reject/edit actions.
  - If inference/debug payload persistence is needed later, use a dedicated storage model instead of reviving active `media_metadata` writes.
  - `Audit`: log AI suggestion generation and user confirm/reject/edit actions.
  Date resolution policy:
  - Priority order:
    1. User-entered date (always wins)
    2. EXIF capture timestamp (when valid)
    3. OCR/date text found in image
    4. Contextual inference (linked people/events/location hints)
  - Store inferred dates with:
    - `photo_date` set to inferred value
    - metadata flags: `dateIsEstimated=true`, `estimatedTo=year|month` as applicable
    - `dateInferenceSource` and `dateConfidence`
  Caption policy:
  - Generate short, human-friendly caption for `label` (about 3-10 words).
  - Generate optional fuller sentence/phrase for `description`.
  - Never overwrite user-edited caption/description without explicit user action.
  UX behavior:
  - Upload response state: `Processing photo intelligence...`.
  - Suggestions panel:
    - Suggested people tags with confidence
    - Suggested caption + description
    - Suggested date with source and confidence
  - User actions:
    - Confirm/reject each person suggestion
    - Accept/edit caption
    - Accept/edit/clear date suggestion
    - Save all
  Phase 1:
  - 2026-03-21 progress: Added deterministic image suggestion generation endpoint (`/photos/[fileId]/intelligence`), persisted `photoIntelligence` metadata, and media-editor apply controls (`Use Title/Description/Date`).
  - 2026-03-21 progress: Switched generation to OCI Vision-first analysis (labels/objects/faces) with deterministic fallback when Vision is unavailable.
  - 2026-03-22 progress: Production OCI Vision integration now works end-to-end for photo suggestions. The intelligence route reaches OCI auth, reads original image bytes from OCI Object Storage, and executes Vision analysis successfully in production.
  - 2026-03-22 implementation plan (persisted EXIF fields):
    - Add normalized EXIF columns to `MediaAssets` for the high-value file-level fields we want to query later (`exif_extracted_at`, `exif_source_tag`, `exif_capture_date`, `exif_capture_timestamp_raw`, `exif_make`, `exif_model`, `exif_software`, `exif_width`, `exif_height`, `exif_orientation`, `exif_fingerprint`) without adding new indexes yet.
    - Extend the OCI table compatibility layer and `MediaAssets` lookup/update helpers so EXIF columns can be read and updated alongside existing media metadata without changing family-scoped `MediaLinks`.
    - Refactor EXIF extraction to return a normalized structured payload, then persist that payload back to `MediaAssets` the first time image bytes are analyzed.
    - Update the photo-intelligence route so it reuses persisted `MediaAssets` EXIF fields when present and only reruns EXIF parsing when the stored EXIF columns are blank.
    - Keep checksum-based duplicate detection as the primary exact-match rule for now; do not wire EXIF into duplicate scans yet beyond storing the normalized values/fingerprint for future use.
    - Validate with `npm run build`, then confirm a second forced `Generate Suggestions` run on the same photo no longer needs fresh EXIF extraction once the columns are populated.
  - 2026-03-22 implementation plan:
    - Add EXIF parser support for OCI-backed image bytes and extract capture-date candidates before heuristic fallback.
    - Extend photo-intelligence suggestion building to rank date signals in this order: EXIF capture date, file name date, createdAt fallback.
    - Add optional OpenAI caption refinement using linked people plus OCI Vision labels/objects/faces, while preserving deterministic fallback when OpenAI is unavailable or returns unusable output.
    - Persist the richer suggestion metadata (`dateSource`, `dateConfidence`, caption notes/model hints) without changing the existing media-editor apply workflow.
    - Validate with `npm run build` and redeployed photo-suggestion generation against production OCI media.
  - Remaining for full Phase 1: add EXIF parser-backed date extraction and optional OpenAI caption refinement using Vision outputs.
  - Implement caption + EXIF date extraction and persist suggestions.
  - Render suggestions in media detail panel with accept/edit controls.
  Validation:
  - New uploads show suggested caption/date.
  - Accepted values save to `MediaLinks` and display in media search/detail.
  Phase 2:
  - Integrate face candidate suggestions from face pipeline and confirmation actions.
  - Persist confirmed people tags as canonical media links.
  Validation:
  - Confirmed people appear immediately in linked entities.
  - Rejected candidates are recorded and suppressed.
  Phase 3:
  - Add OCR/context date inference fallback and confidence display.
  - Add admin controls for enabling/disabling auto-suggestion categories.
  Validation:
  - Date source is visible and auditable.
  - Low-confidence suggestions are clearly marked and not auto-accepted.
- [ ] AI story extraction redesign as expert personal history documentarian
  Priority: High
  Est date: 2026-03-22
  Desc: Replace the current single-primary-story-oriented importer with an expert documentarian workflow that can identify one vignette vs multiple vignettes, produce story attributes plus high-signal supporting attributes, and iteratively refine proposals through user/AI interaction before save.
  Scope:
  - Remove extraction-mode controls and mode-based prompt branches.
  - Make proposal adjustment loop driven by ongoing AI interaction and user feedback.
  - Ensure prompt output supports both single-story and multi-vignette decomposition.
  - Keep user-reviewed save flow (`add/replace/skip`) as final authority.
  Phase 1 (completed/in progress in this cycle):
  - Remove extraction mode from UI and request payload.
  - Route all rebuild guidance through Ask AI interaction context.
  - Keep story workspace 2-step flow and in-panel review.
  Phase 2:
  - Upgrade story-import prompt to explicitly classify `single_story` vs `multi_vignette`.
  - Require one story attribute per vignette and optional supporting facts (moves, descriptors, key relationships, milestones).
  - Add evidence grounding per proposal (`sourceExcerpt` + rationale quality threshold).
  - Relax single-primary-story enforcement in post-processing while guaranteeing at least one story proposal.
  Phase 3:
  - Add duplicate-awareness input context from existing person attributes into prompt payload.
  - Surface potential duplicates and decisions (`add/replace/skip`) per proposal in the workspace.
  - Add iterative refinement cycle controls: ask AI, regenerate drafts, preserve chat context across cycles.
  Validation:
  - `npx tsc --noEmit` passes.
  - Story containing one coherent narrative returns one story + optional supporting attributes.
  - Story containing multiple distinct vignettes returns multiple story attributes.
  - Repeated Ask AI + rebuild cycles materially update proposals without extraction modes.
  Completion criteria:
  - User can iterate with AI until satisfied, then finalize proposals in step 2 without leaving the workspace.
  - No forced single-story behavior remains in instructions or post-processing.
- [ ] Migrate existing media assets to OCI Object Storage with generated thumbnails
  Priority: High
  Est date: 2026-03-23
  Desc: Backfill all existing media files to OCI Object Storage by uploading full originals and generating thumbnail variants for images during migration, then persist OCI object pointers/metadata on media assets without breaking existing file associations.
  Scope:
  - Add migration tooling with dry-run + apply modes.
  - Read legacy media bytes from current storage and upload originals to OCI bucket.
  - Generate/store thumbnail objects for image media in OCI.
  - Update `MediaAssets` metadata to include OCI original/thumbnail object keys and mark provider state for migrated assets.
  - Keep migration idempotent and resumable across reruns.
  Phase 1:
  - Build script scaffolding and safety flags (`--apply`, `--limit`, optional tenant filtering).
  - Add environment and auth validation for DB, Drive source access, and OCI bucket access.
  Phase 2:
  - Implement per-asset migration pipeline (read source, upload original, create/upload thumbnail, update metadata).
  - Add robust per-item error capture and continue behavior.
  - Add summary reporting (processed, migrated, skipped, failed, thumbnails created).
  Phase 3:
  - Verify parity counts and sample retrieval after migration.
  - Add follow-up task for runtime cutover to serve OCI object storage content directly.
  Validation:
  - Dry-run reports candidate count and planned actions without DB writes.
  - Apply run uploads originals + thumbnails and updates metadata pointers.
  - Rerun does not duplicate work for already migrated assets.
  Completion criteria:
  - Existing media library items have OCI object metadata for original and thumbnail where applicable.
  - Migration can be resumed safely after interruption.
- [ ] Replace in-law flag with family-group relationship types
  Priority: High
  Est date: 2026-03-07
  Desc: Use `PersonFamilyGroups.family_group_relationship_type` (`founder`, `direct`, `in_law`, `undeclared`) as the canonical family-group classification. Relationship save and integrity repair should reconcile direct/in-law/undeclared from founders plus parent/spouse structure, keep `founder` admin-managed with max two per family group, hide `undeclared` from the main tree, and keep legacy `Attributes.in_law` rows deleted.
- [ ] AI summary of person profile
  Priority: Med
  Est date: 2026-03-10
  Desc: Generate an AI-written summary for each person using profile fields, relationships, notes, and key dates with admin review before publish.
- [ ] AI game generation with point system
  Priority: Med
  Est date: 2026-03-14
  Desc: Generate replayable AI-driven family games and score rules, including points, streaks, and leaderboard tracking.
- [ ] Import related contacts when creating/migrating a family group
  Priority: Med
  Est date: 2026-03-21
  Desc: Add relationship-aware import rules so selected members bring related contacts into the target group automatically; 3rd gen child import includes parents, and 2nd gen import includes spouse plus in-law children.
- [ ] Develop Add Contact screen
  Priority: Med
  Est date: 2026-03-24
  Desc: Build a dedicated Add Contact flow with required fields, validation, and family-group association.
- [ ] Develop Contact attributes
  Priority: Med
  Est date: 2026-03-26
  Desc: Define and implement contact-level attributes and editing workflow.
- [ ] Develop Household attributes
  Priority: Med
  Est date: 2026-03-27
  Desc: Define and implement household-level attributes and editing workflow.
- [ ] Add primary contact attributes (phone, email, address)
  Priority: Med
  Est date: 2026-03-30
  Desc: Implement primary attribute flags and UI behavior for phone, email, and address so one value can be designated as primary per type.
- [ ] Evaluate value/necessity of Viewer PIN function
  Priority: Med
  Est date: 2026-04-06
  Desc: Review whether Viewer PIN unlock is needed for this product phase, including UX complexity, security value, and whether to keep, simplify, or remove.
- [ ] Add Android share-to-app media import flow
  Priority: Med
  Est date: 2026-04-08
  Desc: Add Android PWA share-target support so images/videos shared from phone apps can open the app and route into the shared media attach flow. Keep iPhone on the in-app camera/upload path because iOS web apps do not support share-target onboarding the same way.
- [ ] Optimize media search and library performance
  Priority: Med
  Est date: 2026-04-10
  Desc: Rebuild media search/library loading to stop full-table scans and large in-memory joins across media-related tables. Query canonical media rows directly, preserve current person/household/attribute link behavior, and keep Drive listing optional and bounded.
- [ ] Develop story/memory workflow with attached media
  Priority: Med
  Est date: 2026-04-12
  Desc: Make story/event attributes first-class for people and households, including attaching photos, video, and audio to a story/memory without turning media assets into standalone attribute-owning entities.
- [x] Expand AI Help guide coverage and permission accuracy
  Priority: Med
  Status: Completed 2026-03-30
  Est date: 2026-04-14
  Desc: Broaden `src/lib/ai/help-guide.ts` with more screen-specific workflows, role-aware permission details, and sharper guidance for edge cases so Help answers match the current app behavior more exactly.

## Backlog

- [ ] Potential feature · Event and announcement alerts
  - Consider whether a reminder before an event starts or an alert for an important announcement would help families. Discuss before designing or implementing. Outside Release 1.
- [ ] Define current top 3 development priorities
- [ ] List known bugs and reliability issues
- [ ] List highest-impact next features
- [ ] Add test coverage goals by area
- [ ] Add performance and monitoring tasks
- [ ] Add deployment and ops hardening tasks

## Completed
- [x] Phase 0B · Implement faster signed-in navigation and benchmark production (2026-12-28)
  - Steve approved the [Phase 0B baseline](famailink/IMPLEMENTATION-PLAN.md#0b--keep-repeat-navigation-under-500-ms) from `aaeb7c8`. All 60 repeat visits finished under 500 ms. Use the approved median and p95 for each screen and report any slowdown on future releases.
- [x] Famailink subscriber announcements (2026-12-24)
  - Steve confirmed completion. Released in `fc13291`. Verified recipient review, exclusions, duplicate submissions, subscription revocation and author-only recipient names. Existing group announcements retain their audience.
- [x] Famailink manual photo tagging (2026-12-24)
  - Steve confirmed completion. Released in `fc13291`. Verified a direct face tap, saved person link, estimated year, stale edit protection, access revocation and unchanged original bytes. See [release checks](docs/change-summary.md).

- [x] Unit 1 greenfield lab app / Famailink MVP (isolated, no legacy feature imports)
  Priority: High (#0)
  Status: Completed/deployed 2026-04-21
  Cleanup rationale:
  - Reproduction path: Open TODO.md and the top Active item still shows the Unit 1/Famailink MVP as in progress despite multiple deployed completion entries.
  - Failing tracking path: Completed implementation plans remained nested under the active parent item, so the project tracker did not clearly expose the next real priority.
  - Root cause: Unit 1/Famailink was delivered incrementally, and post-deploy TODO hygiene marked individual slices but never closed the parent MVP item.
  - Why this cleanup fixes it: The active list now removes the completed parent and keeps one concise completed record with follow-up notes instead of carrying the full deployed execution history at the top of TODO.md.
  Summary:
  - Built the isolated Famailink app with local login/session, password reset, preferences, preview, recompute/status, relationship rules, tree view, and person-specific settings.
  - Added broad inclusive defaults, explicit supported in-law categories, Administration/Rules Tree surfaces, EFL-style household/focused tree behavior, and person detail tabs for Overview, Vitals, Media, Stories, Conversations, and Updates & Sharing.
  - Added a repeatable Famailink production validation command and runbook, plus root build-scope cleanup so nested standalone apps are validated through their own package builds.
  Verification:
  - Famailink implementation slices were linted, built, committed, and deployed through the entries referenced in docs/change-summary.md and changeHistory.md.
  - Root production build and deployed smoke checks passed after the 2026-04-21 build-scope and warning-cleanup deploys.
  Follow-up notes:
  - Stories and Conversations are intentional MVP tab shells; populate them as separate future product tasks when ready.
  - Local direct efl2 build still hits a Windows spawn EPERM before compilation; this is a local worker-spawn follow-up, not a blocker for the completed Famailink MVP or root production build.
- [x] Eliminate data-as-identifier usage across app and schema
- [x] Remove tenant/tenancy terminology from codebase (phased migration)
- [x] Workflow for adding new attributes
- [x] Develop Household as an entity with attributes and pictures
- [x] Develop Family attributes
- [x] Develop delete person workflow
- [x] Create project TODO tracker (`TODO.md`)
- [x] OCI migration readiness + first load milestone (OCI preflight, schema bootstrap, initial data load verification)
- [x] Simplify admin screen with sub-tabs under each main admin tab
- [x] Review Viewer tile visibility on family home
- [x] Gender-based fallback headshots for missing profile photos
- [x] Improve multi-family group switching for shared users
- [x] Document data structure (tables, columns, joins, indexes, media links, entity IDs)
- [x] Develop Add Family screen
- [x] Crash diagnosis runbook + requestId/errorCode instrumentation for core APIs
- [x] Develop delete family workflow
- [x] Develop delete household workflow (Untested)
- [x] Multi-photo uploads in photo flow
- [x] Develop user invitation flow with launch icon support
