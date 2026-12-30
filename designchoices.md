# Design Choices

## 2026-12-30 · Home unread conversations
Steve requested direct and group message photo previews and automatic advance on return. Use the newest eligible photo attached to an unread post in that exact conversation. Keep the existing Hide preview control and protected Share media access. Keep private message text out of Home. Opening a card leads to Share, which owns read receipts. Return to the next remaining unread conversation and resume ordinary cards when caught up. Keep Memories discovery and sharing rules unchanged.

## 2026-12-30 · Calendar, events and news
Steve approved planning beyond the Home summary, reviewed sharing preferences, optional RSVPs, in-app reminders and discussions. Thirty days describes the Home briefing only. It must never cap how far ahead an event can be planned. Month and Agenda share a date context. Show active news and preserve past events and news in History. An event announced to its audience remains one editable item. Standalone announcements have an explicit last display date. Legacy announcements retain their original audience and fall back to the recorded week of visibility when no end date exists.
Use a single Add menu from Home, the calendar and Share topics. Default family publishing to eligible Home subscribers under sharing preferences. Review names before publishing. Recheck blocks, accounts, subscriptions, media and group or topic access as applicable. Keep replies and opt-in reminders within the app. Never copy Share messages, send push alerts or expand earlier audiences. Move installation to Settings and keep photo help in Play.

## 2026-12-30 · Home briefing and AI controls
Steve requested a factual briefing instead of generic suggestions. OpenAI prioritizes broad categories only. Famailink assembles the wording and dates locally, and the same verified facts work offline from AI. Keep activity prompts grounded in the member’s interests, visible family connections or activity. Show the full calendar only on request. Settings owns ongoing Home AI consent, interest editing and activity reset so the Home feed has no configuration rows.

## 2026-12-30 · Home rotation and Play
Keep the calendar summary in rotation so Plan never breaks Next, Previous or swipe navigation. Let a member open the full calendar and return to the same card. Use broad calendar categories under the existing Home AI choice, keeping all facts local. Extend banner display to upcoming dates without changing review counts or announcement expiry.
Play is for fun first. Use verified facts, optional hints and short rounds. An occasional request to help needs an authorized photo, a specific missing detail and evidence that the member may know the answer. Never convert guesses into facts. Use the existing editor and its confirmation step.

## 2026-12-30 · Ongoing Home recommendations
Steve approved ongoing OpenAI selection for his own Home after disclosure of retention. Offer other welcome members a separate off-by-default choice with the same notice and a way to turn it off. Save this versioned choice in the existing interview JSON. Only send fixed broad activity and interest categories. Keep family names, identifiers, dates, photos, records, messages and free text in Famailink. Use the existing server key and disabled completion storage. Validate choices locally and keep family facts, permissions, unread priority, and fallback independent of the model. Writing belongs under Reflect. This extends the previous one-off guidance decision because Home had no daily personalization.

## 2026-12-29 · Photo audiences, recognition and collections

Steve confirmed that adding a photo uses the uploader’s current Photos and videos preferences and that confirmed facial measurements should be saved and reused. This supersedes the owner-only upload and temporary topic matching decisions below. Recheck preferences on each library and image request. Keep older owner-only uploads protected until the owner applies preferences. Share attachments keep their conversation audience.

Keep the encrypted recognition records separate for each owner or Share topic. Match eligible confirmed examples across the full scope, enroll at most three older unprocessed sources per analysis, and require confirmation. Removing the tag removes its record. Never include those records in gallery, notes or review responses.

Collections link to existing photos, support multiple memberships and provide context where a photo has none. The collection creator edits the collection. Recheck original topic membership or media access for each source. Keep original replies linked. Saving a comment or story in the photo editor does not send a message.

## 2026-12-29 · Reusable private photo matches

Steve requested storing confirmed measurements once so later photos do not require repeated analysis of the same references. This supersedes the request-only rule and three-reference limit below for opted-in private matching only. Keep the existing on-demand path when the option is off. No shared conversation or profile photos enter the private library.

Use a separate server key and authenticated encryption bound to the private owner, photo, tag, region and model version. Store only confirmed tags in the existing private photo record. Removing a tag removes its measurement. Recheck visibility on use and require confirmation for every new name. Only the opt-in action can enroll older confirmed tags, up to three previously unprocessed photos at a time under existing Vision limits. Never run a background scan. Keep conversation matching request-local.

## 2026-12-29 · Share navigation and recipient selection
Steve approved one Share release using the reviewed prototype. Use one conversation picker for private and group messages. Combine all available Family Tree relationships with independent side choices, exclude the viewer from selection and reuse exact audiences. Keep existing group-only branching and existing sharing restrictions. No forwarding to new audiences. Use authorized message previews and membership checks, device-local archive, reminder and partial-read IDs without message content, and the existing server read position once older unread cards are covered. Show only supported Sent and Read states.

## 2026-12-29 • Password-free first invitations
Steve approved extending the single-use first passkey flow beyond Ruth so new members do not need old passwords. New invitations use a verified address on file and device verification within 30 minutes. Never accept substitute destinations, replace a key, grant administration, or change existing EFL credentials in this flow. Keep the original pilot contact binding for Ruth. Retain existing recovery, revocation, access checks and prior invitation semantics. A forwarded unused link is a risk. Use separate confirmation notices for inviter and recipient. Personal guidance can accompany the standard welcome without opting into interviews or photo processing.

## 2026-12-29 • Famailink face comparison
Steve approved server-side face comparison because Oracle rejects the embedding request. Oracle Vision locates faces and landmarks on request. Famailink runs SFace on the server, caching only the model. Discard vectors after comparison. Keep the owner’s confirmed private references separate from confirmed conversation references and require confirmation for every suggestion. No new external recognition service.

## 2026-12-29 • Share message alerts

Steve requested text-style alerts that respect silent mode. Request high Web Push urgency for Share activity and device tests. Keep one alert per conversation where the browser can alert again on replacement. Otherwise use each message’s notification ID so later replies can alert separately. Leave sound, vibration, Focus and lock-screen presentation to the device. Urgency is a delivery request and does not guarantee arrival time.

## 2026-12-29 • Private photo capture and matching
Steve approved on-demand Oracle Vision for pilot members because private photos have no Share conversation. Save on selection in Memories and Family Tree Media. The collection is private to its owner. Placement does not identify anyone. Recheck visibility for tags. Use only the owner's other confirmed private regions as references, up to three recent photos, under existing limits. Keep embeddings in memory for one request. Save only reviewed names. Keep conversation matching separate. Send a separate copy and optional message only after recipient review.

## 2026-12-29 • Private device photos

Approved a private photo library for welcome pilot members. Keep resized JPEGs and thumbnails in OCI with a member-scoped key and optional caption, apart from shared family media. Encode images without filenames or embedded metadata, and check the owner on every read. Only the member sees their private collection. Adding a private photo does not start a conversation, change the tree or send anything to AI. Existing authorized family photos can also be remembered without writing a story.

## 2026-12-29 • Direct OpenAI for the welcome pilot

Steve approved using the existing OpenAI API billing and server-only production key because the Vercel gateway rejected requests. This supersedes the gateway and zero-retention requirement below. Disable completion storage and disclose default abuse-monitoring retention before sending. Require the current notice and opt-in for categories. For each reflection let the member choose story text, first photo and optionally its related name. Retain live access checks, image resizing and metadata removal. Never send private conversations or raw interview answers. Use local suggestions if OpenAI is unavailable.

## 2026-12-29 • Personal welcome pilot

Approved exception to deferred private storage and AI. Enroll individual members by OCI row so existing members can start fresh without changing their accounts. Store answers and private memory text with media references separately from family records. Resolve permissions on each use. Operator reset clears interview only and increments revision. No public reset.
Optional guidance uses broad categories. A separate explicit action can send the displayed story, first selected family photo (resized, metadata stripped) and associated display name for one question via Vercel AI Gateway with zero-retention routing. Exclude conversations, protect media with live access checks, and fall back locally. AI cannot send, publish or update records.

## 2026-12-28 · Release 1A prototype alignment

Steve authorized bringing Home and Share in line with the reviewed prototype. Continue the most recent explicitly private chat for the verified pair. Keep earlier histories available. Adding people selects an expanded audience for future messages and leaves earlier history with its original readers. Ordinary members and owners cannot expel another member. Keep voluntary leave, safety controls and ownership transfer.

Attach a media reply by reference to an existing post in the same topic. Check it at publication. Do not copy a caption, object URL or permission. Keep passage links with the relevant text. Limit Home previews and review counts to authorized sources. Store device preferences and review state without family text or media. Keep the existing tab order, birthday priority and separate per-feature tutorial switches.

## 2026-12-28 · Home birthdays and events (approved for Release 1)

Give birthdays priority among calendar highlights, including when several relatives share a birthday. Keep the existing relationship-based examples from the prototype.

The Home banner highlights events until they pass and announcements until read or one week old, whichever comes first. Selecting the banner opens calendar details. Home does not issue event alerts.

## 2026-12-28 · Manual branching in Share (approved for Release 1)

Steve approved applying the migration for branch origins and moved reply IDs. Existing topic rows have no parent reference. A comment points to its post, so rewriting that reference would lose the original photo connection. Store topic and source IDs and optional passage offsets in share_topic_branches. Use share_branch_replies for individual comment placements. Ordinary posts can move with their existing IDs. Resolve links against current membership and source availability. No copied bodies or media, separate permissions or history import. The two tables and two indexes were validated before staging.

For an unchanged topic, Enter or Send submits once using the current recipient list, a retry ID and server validation. Require fresh review when membership changes. Reject a stale viewer, changed readers or blocked participants. Use device-local, per-person flags for tutorial progress and reviewed calendar items. Keep message bodies and media out of that storage. Tutorial copy, AI and forwarding to another audience remain deferred.

Steve chose to let any group member organize an existing conversation, including replies by other authors. Members can select nonconsecutive comments and move them to a branch within the same group. The move must be reversible. Keep the same audience, original authorship and a path back to the source. Moving a comment grants no right to edit or delete it. This lets relatives separate overlapping discussions without asking every contributor for approval.

Undo applies to the whole branch so later replies stay with the comments they answer. Before acting, show the total number of comments, name the original topic and explain that the branch will close. On confirmation, return all comments, including those added after branching, to the original topic in chronological order and close the branch. Cancel leaves both topics unchanged.

## 2026-12-28 · Check design assumptions against the intended outcome

Steve wants practical design decisions and independent engineering judgment. A walkthrough shows one path. Its sample size does not establish a product limit. The canoe example starts with one reply. A real family event can have many photos, contributors and conflicting accounts, each with different permissions.

For a decision that changes the experience, ask a concrete question in context and show the effect of each choice in the prototype. Label live behavior, proposals and limitations. Demonstrate a counterexample such as a second contributor, contradictory dates or revoked access. Keep implementation details with engineering. Steve selected one photo with all permitted replies together for the next prototype review. Production currently returns a separate search result per eligible reply.

Before adding a lasting constraint or proposing storage, state the user outcome and distinguish requirements from assumptions. Trace ordinary cases with multiple contributors, different audiences, corrections and access loss. Compare existing records with the smallest viable alternative. Explain which user action requires new storage, how likely it is, and the read, write, privacy, migration and maintenance costs. Prefer the simpler option when it meets the need. Preserve the Phase 0B targets and cover each distinct risk once. When challenged, explain the evidence for the recommendation or correct the assumption that changed it.

## 2026-12-28 · Connected family experience (approved for implementation)

Steve approved Memories between Share and Family Tree so the original discussion and the family history are one tap apart. Keep Coming last, the existing privacy menu and the Phase 0B regression rules. The five main destinations are Home, Share, Memories, Family Tree and Coming.

Use the existing conversation kind to mark a newly verified one-to-one send as direct. A two-member group alone is ambiguous. Never infer a direct conversation from group size. Keep group messages and already-shared history in Share under the existing rules. Exclude private threads, imported pilot material, blocked contributors and ambiguous two-person sources from memory discovery.

Steve requested a practical release using the existing schema. Memories reads the original Share photo and exact comment after checking current group and topic access. This avoids copies, sync work and competing access rules. Life Stories, AI processing and new storage are deferred. Revisit storage when a separate editable narrative has a demonstrated need. No private drafts or publication API in this release.

## 2026-12-28 · Famailink Phase 0B performance budget (live)

Require sub-500 ms median and p95 repeat navigation for Home, Share and Tree. Flag slower readings even if the budget still passes. Compare releases against the reviewed production timings, using actual content readiness and a separate first visit. Keep test results anonymous and report misses to Steve. Do not collect family activity in production to run this check.

Steve approved the [Phase 0B measurements](famailink/IMPLEMENTATION-PLAN.md#0b--keep-repeat-navigation-under-500-ms) from `aaeb7c8` as the regression baseline. The Phase 0A reference would miss slowdowns within the gains made in Phase 0B. Keep physical phone and larger family results separate from this controlled Chromium comparison.

Famailink runs in San Francisco (sfo1) near the Phoenix database and uses larger bounded Oracle fetch buffers and a combined calendar lookup. The authenticated Home request can receive a date-only, secure, same-site 15-second navigation hint. It confers no access. Recheck the browser day before rendering and use the ordinary calendar API on mismatch, missing hint, failure or refresh. Keep viewer data request-scoped. Deliver the Tree membership projection after the live graph and blocks, with membership actions pending until the response. No shared private cache, offline family content, authentication or schema changes.

## 2026-12-28 · Famailink signed-in navigation (Phase 0A, live)

Provision existing access, Share and notification objects outside the request path. A cold instance previously repeated table and index setup across parallel requests. Check the target schema using the [preflight](famailink/migrations/README.md) before rollout. Keep the current connection limits. A failed pool initialization can be attempted again by a later request. Never replay work after a connection has been handed to a caller.

Deduplicate identical graph reads within one server render. Recheck permissions for the selected profile, refresh unread totals with the same membership and activity predicates as the inbox and validate recipients again when creating a group. Keep private responses out of shared caches. Browser timings stay on the device. Optional server diagnostics report fixed operation names, elapsed time and aggregate connection counts and durations only.

## 2026-12-27 · Famailink Settings and first visit

Steve approved replacing the invitation-first welcome and the older administration-first rules layout. New members get a short introduction, a choice of guided lessons or Home, and a reminder at their initials if they skip. Returning sign-ins go to Home. Replay is available from the initials and Settings. Lessons must never send a message, change settings or issue invitations on a member’s behalf.

Access & Sharing groups family defaults, searchable exceptions and review, blocks and muted groups. Keep Rules Tree and Full Preferences under Advanced. The tree and Settings edit the same personal choices. Distinguish incoming Home updates from profile details, media and stories. Omit the Conversations checkbox because profile preferences do not determine access to content shared within a conversation. Preserve the separate stored conversation permissions and group membership checks. Keep device alerts, sign-in and administrator tools separate.

## 2026-12-26

### Single-use first invitation · approved for the one-person pilot

Steve approved implementation and deployment on December 26 because returning from password recovery to an invitation was confusing. A separate first-enrollment path replaces password proof once for Ruth. Only Steve can issue it from the private review screen after recent password sign-in. Issuance and sending remain on hold until Steve approves the final copy. No other account or EFL behavior changes.

- **One invitation.** After separate authorization, issue a fresh, private link only to Ruth’s independently confirmed account address. Use a 30-minute expiry from issue. Bind it to her existing account, invitation, access scope and first Famailink passkey. Never accept an inviter-supplied destination or convert an ordinary or outstanding link into this credential. Withdraw older invitations for this pilot when issuing a replacement.
- **One action.** Show one Get started button. No username, password reset, text code or coordinator approval. Opening or scanning the link cannot consume it, create a session or expose family data. Require a deliberate setup action, a fresh WebAuthn challenge on the configured origin and device user verification. Allow cancellation and retry while valid.
- **One use.** Store only a digest of the random link secret. Exclude the secret from logs, analytics, referrers and notices. On completion recheck eligibility, account and address, expiry, withdrawal, prior use and absence of an existing passkey. In one transaction consume the invitation, activate the intended grant, save the verified credential and queue two separate notification jobs. Issue a session only after commit. Reject concurrent reuse, expired links and attempts to replace a passkey. Nothing changes on cancellation or failed verification.
- **Two private notices.** After successful registration email Ruth and Steve separately at their established addresses. Include time with zone, the event and instructions to contact each other independently and have the passkey revoked if unexpected. No invitation link, secrets, biometric details or other recipient address. Retry failures independently without repeating registration or duplicating a successful notice. Flag unresolved delivery for coordinator review. A later sign-in creates no new enrollment notices.
- **Risk and limits.** Someone who obtains the unused link could enroll their own device. Device verification confirms control of that device. The notices help detect misuse after registration. Keep this exception limited to Ruth. Retain existing password fallback, recovery, password checks for removal and subsequent enrollment, revocation, app access boundaries and EFL credentials. No sending during deployment or verification.

### Original pilot · applies outside the first-invitation exception

- **Famailink passkey pilot.** Steve chose passkeys with a password fallback after a relative had difficulty moving between reset and invitation messages. For Famailink this supersedes password-only sign-in for the selected pilot member. Preserve the existing local account, recovery and initial password proof. Never treat possession of an invitation as sufficient to replace an existing login. Preserve the verified username including spaces when creating the session.
- **Scope and privacy.** Restrict enrollment and authentication to one server-selected person on one configured HTTPS origin. Require a recent password sign-in for enrollment or removal, a discoverable credential and device user verification. Use single-use challenges. Retain public credential material only. Device unlock and biometrics stay with the device. Recheck live access and credential version, including after password changes. Keep password sign-in available when unsupported, skipped, canceled or disabled. No EFL sign-in changes. The first invitation needs Steve’s separate review before sending.

## 2026-12-25

- **Nearby landmark review.** Steve approved combining recognition, GPS and family context because the Oxford photo produced either a nearby theatre or no clear match. Keep public site coordinates in an offline Wikidata index. Use photo GPS for approximate distances only during the authorized analysis. When GPS is missing, distinguish sites near a Google prediction from a camera location. Match names in the current post’s caption, topic and five most recent visible replies. One consented Google request may return several candidates under the existing monthly cap. Reordering or filtering requires no new analysis. Show the sources and let the member compare, skip or correct before final confirmation. Save only the chosen name and evidence category in the existing details object. Never save a shortlist, distances or coordinates.

- **Photo Memories for places.** Steve approved identifying landmarks and recording family context when there are no faces. Show evidence for each suggestion. Resolve original GPS to a nearby city on the server using offline data. Never persist coordinates in the review or send them to a lookup provider. Keep the original object unchanged. Treat the contributor as a clue, require a separate choice for photographer credit and never create a person link from it. Use the authorized photo’s topic, caption and replies as optional clues. Only the reviewed details are saved, with existing audience and revision checks.
- **Landmark recognition.** Oracle scene labels do not reliably name buildings. Steve approved optional Google Cloud Vision landmark detection. Disable it unless explicitly configured. Each analysis requires opt-in and a successful Oracle check with zero faces. Skip known face placements, failures and ambiguous results. Send only a resized, metadata-stripped image with no conversation, device or family metadata. Face detection can miss people. Reserve before sending under an Oracle row lock, at most 900 requests per UTC month across Famailink. Count failed attempts and never bypass accounting. This limit is independent of Oracle feature limits. Preserve manual and offline suggestions if either service fails.

- **Famailink member invitations.** Steve approved replacing the administrator-only invitation rule so relatives can bring their family onto the app. Active members can invite eligible people anywhere in their connected tree as regular users. The separate administrator tool retains role management. Keep blocks, disabled accounts and existing credentials in force. Membership badges do not expose private contact details. Recheck eligibility at acceptance.
- **Claiming a profile.** Steve approved using a member-supplied recipient email when no contact is available, without advance administrator approval. Deliver the single-use activation link directly to the recipient by email. Text and device sharing carry a personal note without the private link. Existing users must prove their existing login. Mailbox control cannot prove kinship. Keep inviter attribution, withdrawal and administrator intervention available for mistakes.
- **Family authority.** Steve approved separate administration for each generation. Children with the same recorded parents form one immediate family with those parents. Living parents retain automatic authority regardless of their children's ages. Multiple members may serve together. A member may request an appointment for themselves even while the parents are living. Any immediate family member may request removal of an appointment. Neither action changes parental authority, app roles, EFL membership or conversation access.
- **Parent changes and objections.** A self-declared parent link could otherwise confer authority immediately. Steve approved a 168-hour objection period for every appointment, removal of an appointment, and addition, replacement or removal of a parent of an existing person. This supersedes direct parent edits from either side, including missing parents and duplicate matches. Notify affected immediate family in the app. A timely objection pauses the request for an independent app administrator to resolve with a reason. Apply unopposed requests automatically after rechecking eligibility and the underlying links. Record the requester, objector, decisions and dates.
- **Other edits and invitations.** Add a new person directly to one's own immediate family with parents selected in context. For another person's family, the subject, their parent or their appointed family administrator may approve ordinary changes. Record siblings through shared parents and spouses separately. A recorded parent or app administrator must authorize a change to an existing contact email. Revoke pending invitations on correction. Keep attribution for changes and invitations.
- **Share suggestions.** Steve approved explicit announcement types and private recognition of outgoing announcements, messages, replies and captions. Only the sender sees the suggestion. Keep message text and attachments out of the suggestion and activity records. Require an explicit review before updating a person or recording a milestone. Births use the same family and duplicate checks as the tree.
- **Death and succession.** Steve approved immediate confirmation by an immediate family member after verifying the person and date of death. A suggestion alone changes nothing. Confirmation records the death, ends that person's family authority and revokes pending invitations to them. Preserve family links and surviving parents' authority. If no living parent or appointed administrator remains, prompt relatives to request rights through the usual seven-day process so each generation can continue managing its family.
- **Navigation and welcome.** The old mobile panel fell below the map and missing controls looked like access denials. Keep the selected person's controls in reach. Distinguish recorded parent counts from data failures. Explain connections using permitted relationships, omitting blocked paths. After activation welcome the new member with their family and optional invitations. Existing sign-ins still open Home.

## 2026-12-24

- **Famailink Vision spending.** Oracle budget alerts can arrive after requests have incurred costs. Reserve each feature operation in an Oracle transaction shared by all Famailink instances before sending the request. A failed or uncertain send keeps its reservation. Default to 4,500 operations per UTC month and allow a lower server setting. The 500-operation margin leaves some room for external testing within the published 5,000 transactions. Other applications on the tenancy are outside this counter.
- **Approval.** Members can start 25 analyses per UTC day. A current administrator can explicitly approve another 25 for a member who reaches the limit, including themselves. Grants expire at midnight UTC, cannot raise the monthly ceiling and never initiate a photo scan. Keep one current usage row per member, without photo identifiers or facial data. If accounting is unavailable, preserve manual editing and date extraction.

- **Home announcement audiences.** Steve approved replacing the December 20 group requirement for new announcements. Resolve branches through the author or a named spouse and include spouses of relatives only as selected. Apply incoming subscriptions, account grants, blocks and explicit exclusions. Freeze the reviewed recipients at publication, require continued subscription and access on read, and restrict recipient lists to the author. Earlier group announcements and calendar events retain their original audience. Announcements stay on Home without push.
- **Photo Memories.** Steve approved a dedicated review experience for conversation photos. A name alone cannot locate someone in a group picture. Store normalized regions against the original file, require human confirmation, and keep unplaced links valid. Manual taps work without analysis. Preserve date precision and evidence separately from the upload timestamp. Never turn a suggestion into a link or expand the audience through a link. Keep raw recognition vectors off the client. Existing profile and conversation access rules still apply.

- **Famailink Share and Settings.** Steve requested a close implementation of the reviewed phone proposal. Keep Home, Share, Family Tree and Coming. Settings opens from the upper-right account initials and retains the existing permissions and administrator routes. Share options provides a shortcut to device alerts. The group menu owns mute, access and management. Member counts and colored initials open a read-only list.
- **Reading and sending.** Keep one level visible at a time. Group rows show unread totals, topic rows show the latest sender and activity, and a single bottom composer serves messages and replies. Show replies in time order with a jump to the source. Preserve text and pending selections per conversation in memory. Show compact album thumbnails with one detail view per attachment. Linking people does not extend access.
- **Updates and delivery.** A visible client listens for an opaque change signal and requests authorized data through existing endpoints. An open chat follows the newest messages only at the bottom. Receipt timestamps advance to the latest displayed activity when the viewer reaches the bottom. Counts exclude own activity and deleted or archived content. Keep phone alerts opt-in and asynchronous. Reserve due outbox entries before bounded concurrent delivery. Recheck membership, mute, blocks and source validity on each retry. A browser-local setting can hide previews. Test notifications target only that member’s registered device.
- **Why.** Repeated controls and large inline images made the conversation hard to follow. The prior client required manual refresh, and transient delivery errors could wait for another write. The short foreground connection checks versions without keeping a database connection open between checks. Background work attempts a quick retry, with later recovery through new activity or an authenticated daily sweep. No new user tables or third-party chat service are required.

## 2026-12-23

- **Famailink navigation.** Updated December 28, 2026. Use Home, Share, Memories, Family Tree and Coming. Privacy & Notifications stays under the initials in the upper right. Existing URLs and administrator permissions stay the same.

- **Private suggestions on Coming.** Steve approved replacing the read-only page with a fixed list of plans and a private form for ideas and improvements. The list alone gave members no way to contribute. Keep submitted names and messages separate from the list, family posts, alerts and email. Only the author and current Famailink administrators can read a submission. Recheck access for each page of results and use one ID per draft so retries do not duplicate a submission. Prototype review deferred.

- **WhatsApp import pilot.** Steve approved administrator-only import for one family group and deferred prototype review. Require active group membership, explicit review of all recipients and a fresh authorization and membership check at publication. A single conversation primary key limits the pilot to one history across the database, including retries. Keep original labels visible and optional sender matches separate from membership.
- **Reason.** Sending historical posts through the live composer would credit the uploader and alert the family. Preview the export on the device, scope protected media to the admin, export and audience, then publish the conversation, read state and historical posts together without push. Retain normal Share permissions, per-object media checks and live replies.

- **Install Famailink.** Steve approved an install button and deferred prototype review. Offer installation on sign-in and Home, and in Share when Apple mobile devices need a Home Screen app for push. Prepare the existing service worker independently of push consent. Hide the action when the app runs standalone or the browser reports installation.
- **Reason.** An emailed link can open in a browser without an install prompt. Previously Famailink registered its worker only through Share and could report push as unsupported before explaining installation. Capture the one-use browser prompt before hydration, invoke it only on a tap, and distinguish acceptance from confirmed installation. Give manual steps if necessary. Copy only the site root and preserve browser warnings, existing login rules and separate opt-in alerts.

## 2026-12-22

- **Famailink birthday details.** Show one shortest path from the viewer to the birthday person using recorded parent, child and spouse links among visible Home identities. A category such as Extended family does not explain the connection. Omit the path if it would require a blocked person. Keep the existing calendar and profile permissions.
- **Birthday photo.** Prefer the permitted image identified by `People.photo_file_id`. When absent, label a permitted linked image as a family photo because it may show several people. Exclude conversation assets. Use initials when no image is available. Request image bytes only on selection through the existing authenticated media route.

- **Famailink tree and identity.** Steve approved replacing the April category limit on tree navigation. Follow recorded parent and spouse links in either direction within the signed-in member's connected family. Keep existing relationship labels where available and use Extended family for other connected relatives. Name, gender and relationships belong to tree identity. Missing gender uses a neutral avatar. Parents lists and centers the selected person's recorded parents. A spouse of a parent does not automatically become a parent.
- **Personal details.** Share Vitals within this connected family by default, including when the owner has no matching relationship category for the viewer. Preserve explicit restrictions, lineage choices, person exceptions and blocks on profile content. Keep subscriptions, invitations, group membership, media, stories and conversation permissions separate from expanded navigation.
- **Reason.** Category filtering removed recorded parents and entire branches. A missing reverse category hid personal details and caused the male avatar to appear when gender was withheld. No schema or family record change is required.

## 2026-12-20

- `Area`: Famailink Home
- `Decision`: Steve approved Home as the default signed-in screen. The next 30 days include today and use the viewer’s local calendar. Show only subscribed relatives’ permitted birthdays. A shared wedding date appears once if at least one spouse is followed and both profiles permit Vitals. The viewer can see their own Vitals. An absent or invalid date is omitted.
- `Reason`: Members need one place to see milestones and group news without opening each relative or thread. Existing relationship, subscription, privacy and block rules still govern personal dates.
- `Impact`: Events use local time at the venue. Events and announcements are separate group records, available only through active Famailink membership. They do not create public posts or send alerts. Direct conversation links retain their destination.

- `Area`: Famailink multi-photo and video sharing
- `Decision`: Steve approved sending multiple photos and videos together, replacing the May single-attachment compose limit. One send accepts up to 20 items with a shared caption. Keep photo capture image-only and provide a separate video capture action. Set the direct video upload default to 100 MiB, preserving 40 MiB for other media and explicit server limits.
- `Reason`: A single-file picker and a single retry ticket dropped additional selections. Family members need to review a set before sending and retry only interrupted items.
- `Impact`: Process one file at a time using the existing private direct upload and publication checks. Keep a post and asset per item for independent permissions, replies, tags and deletion. A validated album UUID and ordinal in the signed storage path preserve grouping and selection order without database changes. Only group posts in the same author and conversation scope. Display the caption once and notify on the first published item. Other items may arrive later. A page reload discards the unsent queue. Prototype review was deferred.

## 2026-12-13

- `Area`: Famailink camera and large originals
- `Decision`: Steve requested repairs before deploying. Camera requests photo capture only; Photo Library/Files retain other supported media. Transfer original bytes directly to a short-lived, object-write-only OCI staging grant; application requests carry metadata and finalization only. Bind the signed upload ticket to the current person/credential version, conversation, size, content hash and type. Recheck membership at finalization and revoke the staging grant before validation/publication. Canonical objects never receive client write grants and are created without overwrite.
- `Impact`: The application retains its 40 MiB default validation limit without sending those bytes through a Vercel request. SHA-256 and byte-size verification precede canonical metadata/publication. Existing asset rows serialize publication retries without a schema migration. Staging grants expire after ten minutes; cleanup of abandoned staging objects must be verified before release. Read authorization and member-only tagged-photo policy are unchanged.
- `Release prerequisite`: A dry-run utility prepares a one-day DELETE lifecycle rule scoped only to `efl-media/famailink/share/staging/` (or the configured media prefix). Preserve existing rules, back up the policy, use conditional writes, and verify service IAM/readback before promotion. Canonical originals/thumbnails are excluded. During the approved release the private unversioned bucket had no pre-existing policy. The regional Object Storage service received only bucket inspection/read and object inspection/deletion permissions conditioned on EFL-Media. The one-day staging rule was applied and verified by readback. Upload tickets expire after one hour, so staging retention exceeds the retry window.

- `Area`: Famailink interaction responsiveness
- `Decision`: At Steve's request, every interaction should immediately produce a visible result or acknowledge that work is underway. Network actions show specific progress from the first pending render, explain unusually long waits, and end in a confirmed result or actionable error. Loading and empty states are distinct. Feedback must remain visible on mobile, above dialogs when applicable, and accessible to screen readers.
- `Impact`: Prevent duplicate submissions while work is pending; preserve unsent input on failure. A successful server write may update the view immediately; a later refresh failure must not be reported as a failed write. Never claim delivery, saved data, or notification settings without the relevant acknowledgement. Do not weaken access checks or reduce original image quality for perceived speed. Actual server latency remains a separate measurement and optimization concern.

## 2026-12-12

- `Area`: Famailink authorization and private image delivery
- `Decision`: Evaluate current sharing rules when reading profile content and current enabled local credentials when accepting a signed session. Persisted visibility maps remain diagnostics, not permission grants. Session cookies include a keyed credential fingerprint so password changes invalidate prior cookies without a schema migration.
- `Reason`: Owner exceptions previously invalidated the wrong viewer direction, while content trusted cached grants; signed cookies previously survived account disablement and password resets.
- `Impact`: Existing Famailink sessions require a fresh login on rollout. Tree payloads contain supported relatives only and omit denied vitals. Inclusive relationship defaults and existing member topic rename/archive permissions are preserved, as Steve confirmed.
- `Decision`: For Famailink, replace the 2026-03-29 list-time-only media authorization decision with an authenticated application URL that checks current access at image request time and redirects to a single-object OCI read grant lasting 60 seconds. Steve explicitly approved the additional check and this decision update on 2026-12-12.
- `Alternatives Considered`: List-time object-specific grants; long-lived bucket-wide grants; public object URLs. Public/bucket-wide delivery bypasses current audience checks and is no longer used by Famailink.
- `Impact`: Thumbnail/image requests add an authorization read; image bytes still travel directly from OCI. A granted URL remains a bearer capability for up to 60 seconds; previously downloaded content cannot be recalled. Existing bucket-wide PARs and public bucket configuration must be reviewed during rollout. The legacy EFL app remains a separate access surface requiring its own review.
- `Decision`: Steve approved keeping tagged conversation photos member-only, including profile listings and object requests. Tags identify people; they never grant viewing access. Famailink-uploaded originals without an active source post, and photos whose source conversation/group is archived, are denied by this path. Canonical assets and person links are retained. Explicit public/archive publishing is not part of this release.
- `Decision`: Members can mute/unmute or leave groups; only the current owner can remove members or transfer ownership. An owner must transfer ownership before leaving a group with other members. The final member leaving archives the group. Parent/topic membership updates commit together; remaining members retain history, and removal does not delete posts/assets. Groups that acquire the same member set through removal keep their distinct histories; new-group creation continues to reuse an existing matching group.
- `Decision`: As Steve confirmed, a person block hides each other's profile content, prevents new groups containing both people (including groups created by a third person), and suppresses notifications between them. It does not eject members or hide already-shared group history. Leave/remove controls revoke group access. A new `famailink_person_blocks` table records blocker, blocked person, and creation time; only the blocker can remove their block. Existing sharing defaults and member topic rename/archive permissions stay unchanged.
- `Decision`: Steve approved a separate `famailink_app_access` gate and a prepared migration preserving reviewed existing users/admins. New app grants come from Famailink invitations. Account roles and enablement are app-specific; invitations must not overwrite existing shared credentials or elevate legacy EFL roles. Existing local users prove their current password; new users choose a password. Invitation consumption, account creation, and app grant commit atomically. App admins can disable/enable other approved accounts; they cannot revoke themselves through that control.
- `Impact`: Deploying this code requires creating both new tables and approving/provisioning the migration candidate list first. Steve authorized release on 2026-12-12; the migration was applied for three distinct reviewed people (two admins), preserving shared credentials/family/media records. Personal controls are labeled `Privacy & Notifications`; app administration tools render only for enabled Famailink admins. New-group directories and server validation use supported relatives rather than all database people.
- `Decision`: Steve approved closing the legacy EFL shared-bucket bypass on 2026-12-12. EFL now uses its authenticated image-delivery fallback, never public-base or bucket-wide grants. Legacy metadata/byte readers exclude Famailink conversation assets even when tagged, archived, or deleted. This supersedes the March 29 direct-delivery performance decision for EFL as well as Famailink; the shared bucket must not bypass either app's authorization. Cross-app invite/reset tokens remain scoped to their issuing app.
- `Rollout verified 2026-12-12`: The shared bucket is private; all 290 historical grants were expired. Before/after promotion inventories found no active broad grants. Deployed checks proved member original/thumbnail access, tagged-nonmember and removed-member denial, legacy private-file denial, and bearer-link expiry while the object still existed. Both tested builds are in production. Measure sustained EFL proxy latency and video range/expiry behavior as follow-ups.

This is the canonical design decision log for product, data, and UX behavior in this repo.

## Governance Rule

- If a proposed implementation conflicts with any decision here, pause and confirm with Steve before proceeding.
- If Steve approves the change, update this file in the same commit with:
  - date of change
  - updated decision
  - reason for change

## Decision Record Template

- `Date`:
- `Area`:
- `Decision`:
- `Reason`:
- `Alternatives Considered`:
- `Impact`:
- `Follow-up`:

## 2026-02-27

- `Area`: Relationship modeling
- `Decision`: Use global `Relationships` records across family groups.
- `Reason`: Parent/child and spouse relationships should not vary by selected family group.
- `Alternatives Considered`: Family-scoped relationships keyed by family group.
- `Impact`: `rel_id` is the canonical global format `<from_person_id>-<to_person_id>-<rel_type>`.
- `Follow-up`: Keep family-specific views filtered by people membership, not by relationship-row scope.

- `Area`: Household schema labels
- `Decision`: Standardize on `husband_person_id` and `wife_person_id`.
- `Reason`: Remove legacy label ambiguity and reduce compatibility complexity.
- `Alternatives Considered`: Continuing dual support for `partner1_person_id` and `partner2_person_id`.
- `Impact`: CSV import and runtime reads/writes use only `husband_person_id` / `wife_person_id`.
- `Follow-up`: Remove remaining legacy partner-column references when ready.

- `Area`: Data model documentation
- `Decision`: Maintain `docs/data-schema.md` as the canonical schema reference for tables, columns, IDs, joins, logical indexes, and media-link design.
- `Reason`: Prevent drift between implemented schema and expected behavior.
- `Alternatives Considered`: Keep schema details spread across code only.
- `Impact`: Schema changes must be reflected in `docs/data-schema.md` in the same change.
- `Follow-up`: Keep the schema doc aligned with the active access-layer behavior.

## 2026-02-28

- `Area`: Access control
- `Decision`: Add hidden Steve-access superuser behavior at the auth/session layer for the developer account.
- `Reason`: Ensure uninterrupted administrative access across all family groups without adding a visible role option in UI dropdowns.
- `Alternatives Considered`: Add a visible role or manually maintain per-family admin rows.
- `Impact`: `stephensestes@gmail.com` receives global family-group `ADMIN` scope in session context.
- `Follow-up`: Revisit before multi-admin production rollout.

## 2026-03-02

- `Area`: Entity ID format
- `Decision`: Standardize entity IDs to typed opaque format with 8-character tokens:
  - `p-xxxxxxxx`
  - `rel-xxxxxxxx`
  - `h-xxxxxxxx`
  - `attr-xxxxxxxx`
  - `date-xxxxxxxx`
- `Reason`: Remove long data-derived IDs while preserving quick type readability.
- `Alternatives Considered`: Keep readable composite IDs.
- `Impact`: New writes use typed opaque IDs and linked references are remapped.
- `Follow-up`: Run migrations with dry-run first.

## 2026-03-04

- `Area`: Identifier policy
- `Decision`: Do not use mutable business data values as identifiers anywhere in the system.
- `Reason`: Data-derived identifiers create coupling, migration risk, and integrity drift.
- `Alternatives Considered`: Continue using names, emails, dates, or other business values as selected IDs.
- `Impact`: Use opaque stable IDs for all identity and joins.
- `Follow-up`: Audit remaining data-as-identifier usage and migrate it.

## 2026-03-06

- `Area`: Attribute storage architecture
- `Decision`: Consolidate person attribute persistence on unified `Attributes` and remove legacy `PersonAttributes` runtime/storage dependency.
- `Reason`: Dual-table behavior created inconsistent results and write-path ambiguity.
- `Alternatives Considered`: Keep dual-table compatibility indefinitely.
- `Impact`: `PERSON_ATTRIBUTES_TABLE` resolves to `Attributes`; legacy OCI `person_attributes` is removed from active runtime shape.
- `Follow-up`: Keep `docs/data-schema.md` aligned to the single-table model.

- `Area`: Attribute schema simplification
- `Decision`: Standardize `Attributes` rows on canonical fields: `attribute_id`, `entity_type`, `entity_id`, `attribute_type`, `attribute_type_category`, `attribute_date`, `date_is_estimated`, `estimated_to`, `attribute_detail`, `attribute_notes`, `end_date`, `created_at`, `updated_at`.
- `Reason`: Legacy compatibility fields were causing UI/data ambiguity.
- `Alternatives Considered`: Continue dual-shape compatibility with old columns.
- `Impact`: Attribute UI and APIs now map to the canonical fields only.
- `Follow-up`: Model future media pointers explicitly instead of reintroducing legacy attribute columns.

## 2026-03-07

- `Area`: Attribute event metadata management
- `Decision`: Store family-group-specific event category/type UI definitions in `FamilyConfig.attribute_event_definitions_json`.
- `Reason`: Event options and detail labels need admin control without code edits.
- `Alternatives Considered`: Hardcoded frontend lists only or dedicated definitions tables.
- `Impact`: Admin manages event definitions and Add Attribute reads from that config with defaults fallback.
- `Follow-up`: Move to normalized tables only if definitions become large or need history.

## 2026-03-10

- `Area`: Attribute kind and unified definitions
- `Decision`: Persist `Attributes.attribute_kind` as the canonical discriminator (`descriptor` | `event`) and manage descriptor/event definitions from the same family-level definitions document.
- `Reason`: Inferred kind behavior was too fragile.
- `Alternatives Considered`: Infer kind from `attribute_type` or use a more generic category field.
- `Impact`: Reads/writes persist `attribute_kind`; the definitions screen manages both descriptor and event types.
- `Follow-up`: Add stronger integrity audits later if production data needs them.

- `Area`: Runtime persistence backend
- `Decision`: OCI is the only supported persistence backend.
- `Reason`: Keeping deleted-backend tooling around added noise and preserved dead paths.
- `Alternatives Considered`: Keep old backend tooling for migration/debug only.
- `Impact`: Active runtime is OCI-only.
- `Follow-up`: Keep new code/docs free of legacy-backend naming.

- `Area`: User onboarding and invitations
- `Decision`: Use person-bound invite records with one invite URL as the onboarding path.
- `Reason`: The app already treats `People`, `UserAccess`, and `UserFamilyGroups` as the canonical identity/access model.
- `Alternatives Considered`: Email-only invites not bound to `person_id`, manual provisioning only, or magic-link auth.
- `Impact`: Added `Invites`, invite-time family snapshots, and local/Google-era provisioning behavior.
- `Follow-up`: Keep future outbound email on the same invite records.

- `Area`: AI product help and reviewed story import
- `Decision`: Keep AI Help as a grounded read-only assistant and story import as a separate reviewed proposal workflow.
- `Reason`: Help and data mutation are different risk levels.
- `Alternatives Considered`: Static help only, client-side AI calls, or a broader autonomous AI agent.
- `Impact`: Help remains read-only; story import requires explicit user approval before normal save flows.
- `Follow-up`: Keep any future AI data-entry tools as explicit reviewed workflows too.

- `Area`: Household media modeling
- `Decision`: Use `MediaAssets` + `MediaLinks` as the household gallery model while keeping `Households.wedding_photo_file_id` as the direct household avatar pointer.
- `Reason`: The obsolete gallery compatibility path duplicated state and no longer matched the OCI runtime model.
- `Alternatives Considered`: Keep the obsolete bridge path.
- `Impact`: Household gallery behavior is driven by `MediaLinks`; the primary household image remains `wedding_photo_file_id`.
- `Follow-up`: Drop obsolete tables from live OCI environments after validation if needed.

- `Area`: Family-group data editing permissions
- `Decision`: Any signed-in user with family-group access can edit shared family data in that family group; admin remains for operational/admin functions.
- `Reason`: The product expects collaborative family curation.
- `Alternatives Considered`: Keep `USER` self-edit only or add a separate editor role first.
- `Impact`: Family-data routes/pages are gated by tenant access instead of admin role.
- `Follow-up`: Add an explicit read-only role later if needed.

- `Area`: Family-group relationship typing
- `Decision`: Store system-managed `family_group_relationship_type` on `PersonFamilyGroups` with `founder`, `direct`, `in_law`, and `undeclared`.
- `Reason`: A boolean in-law flag was too weak for the actual product rules.
- `Alternatives Considered`: Keep `in_law` as a boolean or derive everything only at read time.
- `Impact`: `family_group_relationship_type` is the canonical family-group classification field.
- `Follow-up`: Keep future role concepts on edges/households, not on membership classification.

## 2026-03-12

- `Area`: Household runtime model
- `Decision`: Keep `Households.husband_person_id` / `wife_person_id`, but treat a household as a valid one-parent or two-parent unit at runtime.
- `Reason`: Divorce and single-parent flows must preserve households, children, media, and notes without introducing a second household system.
- `Alternatives Considered`: Keep couple-only households, add a second table, or fake a second spouse.
- `Impact`: Tree, detail, edit, child-add, and integrity flows all treat one-parent households as valid.
- `Follow-up`: Keep tooling aligned to the one-or-two-parent rule.

## 2026-03-13

- `Area`: Person memorial and death-date modeling
- `Decision`: Record death as a canonical `Attributes` event instead of top-level person columns.
- `Reason`: The product needs quiet memorial support without a second person-status model.
- `Alternatives Considered`: Add `is_deceased` / `death_date` on `People`.
- `Impact`: Memorial state and lifespan display derive from the `death` event.
- `Follow-up`: Keep any future memorial features on the same event model.

## 2026-03-14

- `Area`: Family-group access inheritance
- `Decision`: Keep `UserFamilyGroups` as the persisted access model, but derive additional access from enabled parent access intersected with the child’s enabled family memberships at create/provision time only.
- `Reason`: Children were missing expected family access when parents already had it.
- `Alternatives Considered`: Fully manual access, live recursive auth derivation, or access derived only from `PersonFamilyGroups`.
- `Impact`: Provisioning flows can add inherited `UserFamilyGroups` rows; auth/session reads remain unchanged.
- `Follow-up`: If inherited access later needs reconciliation, add a repair workflow instead of moving auth to live recursive derivation.

## 2026-03-16

- `Area`: Modal and async interaction standard
- `Decision`: Standardize modal/action behavior with one interaction model: immediate pending state, status in the active surface, `X` and `Cancel` mean close-without-save, and the default modal footer is `Cancel` plus `Save and Close`.
- `Reason`: The app had accumulated inconsistent modal and async patterns.
- `Alternatives Considered`: Fix each modal independently or standardize only copy without shared patterns.
- `Impact`: New and updated modals use the shared interaction standard and primitives.
- `Follow-up`: Audit remaining modal/card flows against `docs/ui-interaction-standards.md`.

- `Area`: User onboarding and sign-in
- `Decision`: User-facing onboarding and sign-in are local username/password only.
- `Reason`: The mixed Google/local model and generated temporary passwords were too confusing.
- `Alternatives Considered`: Keep the mixed model or generated temporary passwords.
- `Impact`: New invites are local-only from the user-facing perspective; existing Google-era data may remain for compatibility.
- `Follow-up`: Remove remaining Google compatibility branches later if desired.

- `Area`: Local password recovery
- `Decision`: Add family-context self-service password reset for local users.
- `Reason`: Local-only sign-in requires self-service recovery.
- `Alternatives Considered`: Keep resets admin-only or use a different lookup model.
- `Impact`: Added public reset routes and `PasswordResets`.
- `Follow-up`: Decide how to handle multiple active users sharing one email in one family group if that becomes a real case.

## 2026-03-17

- `Area`: Person profile editing UX
- `Decision`: The person `Profile` tab is summary-first and reveals editing one section at a time.
- `Reason`: The screen is read far more often than it is edited.
- `Alternatives Considered`: Keep the full-form layout or a single global edit mode.
- `Impact`: The tab now shows summaries by default with section-level edit actions.
- `Follow-up`: Apply the same pattern to other read-mostly screens if needed.

## 2026-03-19

- `Area`: Media storage and delivery
- `Decision`: Store original uploads as canonical media assets and generate a derived image thumbnail object when possible.
- `Reason`: List/tile surfaces need faster preview loading without losing source quality.
- `Alternatives Considered`: Serve originals everywhere or generate thumbnails only at view time.
- `Impact`: Uploads attempt best-effort thumbnail generation and preview delivery prefers thumbnail object variants.
- `Follow-up`: Keep storage behavior variant-aware.

## 2026-03-29

- `Area`: Person media access scope
- `Decision`: For the person modal media load path (`/api/t/[tenantKey]/attributes?entity_type=person`), temporarily bypass tenant-family membership gating and load media links across all family groups for the signed-in session.
- `Reason`: Requested to prioritize complete person-linked media visibility over tenant-scoped filtering in this phase.
- `Alternatives Considered`: Keep tenant-scoped access list gating; add a new opt-in global media mode.
- `Impact`: Person media tab can surface all images linked to the person even when links exist outside the active tenant scope.
- `Follow-up`: Revisit and formalize long-term cross-family access policy after reliability/performance stabilization.

## 2026-03-22

- `Area`: Face-recognition review workflow
- `Decision`: Manual reviewed face-to-person association is the trusted workflow for building person face profiles.
- `Reason`: Face recognition needs a reliable human-confirmed path.
- `Alternatives Considered`: Headshot-only seeding or broader auto-assignment before explicit review.
- `Impact`: Face UI should expose detected crops plus explicit association actions.
- `Follow-up`: Expand to multi-face reviewed workflows later.

- `Area`: Person primary-photo ownership
- `Decision`: `People.photo_file_id` is the only canonical primary headshot field for people.
- `Reason`: Mixed global and family-scoped primary-photo state created split-brain behavior.
- `Alternatives Considered`: Keep family-scoped person primaries or add two parallel primary-photo models.
- `Impact`: Person UI/runtime derives primary state only from `People.photo_file_id`.
- `Follow-up`: Backfill stale rows and duplicate legacy primary flags separately.

- `Area`: Face-recognition identity scope
- `Decision`: Face profiles and detected face instances are globally person/file scoped.
- `Reason`: Family-scoped biometric duplication conflicted with the product rule that a person is the same person everywhere.
- `Alternatives Considered`: Keep family-scoped face/profile rows or store both global and family-specific copies.
- `Impact`: Runtime writes use global sentinel scope and enforce family access only at read time.
- `Follow-up`: Add confirm/reject flows and cleanup of remaining legacy rows.

- `Area`: Media EXIF persistence
- `Decision`: Persist high-value normalized EXIF fields directly on `MediaAssets` and use `exif_extracted_at` as the canonical “attempted” marker.
- `Reason`: EXIF is file-level metadata and should not require reparsing bytes on later runs.
- `Alternatives Considered`: Keep EXIF transient or store it only in JSON.
- `Impact`: `MediaAssets` now carries query-friendly EXIF fields without new indexes in this phase.
- `Follow-up`: Add indexes only if later workloads justify them.

## 2026-03-23

- `Area`: OCI Vision request transport
- `Decision`: Use direct signed OCI Vision REST requests for `analyzeImage` while keeping the OCI SDK for auth/signing/http transport.
- `Reason`: The generated high-level client wrapper was unreliable on some valid images.
- `Alternatives Considered`: Keep patching the wrapper or replace the full OCI SDK stack.
- `Impact`: The app now owns request/response parsing for that endpoint and surfaces clearer failure details.
- `Follow-up`: Reevaluate only if Oracle later fixes the wrapper behavior.

## 2026-03-25

- `Area`: Media asset recency semantics
- `Decision`: Treat `MediaAssets.created_at` as the immutable database add/upload timestamp for a media asset, not as the photo's capture date or the browser file's `lastModified` value.
- `Reason`: Using file-age timestamps for `created_at` caused newly uploaded older photos to sort incorrectly in the media library and made "recent" behavior misleading.
- `Alternatives Considered`: Keep file-age semantics, or add a second upload-timestamp column while leaving `created_at` ambiguous.
- `Impact`: Upload/write paths must set `created_at` from upload-now, media-library recency must sort on that timestamp, and `photo_date` plus EXIF fields remain the canonical media-date model.
- `Follow-up`: Backfill existing `MediaAssets.created_at` values from upload audit evidence where available so current rows match the corrected rule.

## 2026-03-24

- `Area`: Media modal intelligence behavior
- `Decision`: The media modal is a stored-data surface only for analysis. It must not auto-run intelligence or expose modal actions for generating suggestions, refreshing processing status, refreshing EXIF, applying suggested title/description/date, or associating faces until the workflow is redesigned.
- `Reason`: The modal had become an unstable catch-all workflow.
- `Alternatives Considered`: Keep active intelligence controls or remove the analysis surface entirely.
- `Impact`: Media detail editing remains; intelligence-related behavior is inactive from the modal surface.
- `Follow-up`: Redesign intelligence as a separate narrower workflow before re-enabling any active analysis actions.

- `Area`: Media asset storage metadata normalization
- `Decision`: Store asset-level technical media fields as normalized `MediaAssets` columns. The approved normalized fields are `source_provider`, `source_file_id`, `original_object_key`, `thumbnail_object_key`, `checksum_sha256`, `media_width`, `media_height`, and `media_duration_sec`. `MediaLinks` should not store copied asset technical metadata.
- `Reason`: Technical asset fields were buried in JSON and duplicated into links, which made reads slower and directly caused `ORA-12899` failures on metadata-heavy writes.
- `Alternatives Considered`: Keep a catch-all JSON design, enlarge `media_metadata`, or keep mirroring into `MediaLinks`.
- `Impact`: Upload/resolver/intelligence/duplicate-detection paths should read/write the normalized asset columns directly.
- `Follow-up`: Confirm any future normalized fields with Steve before expanding further.

## 2026-03-25

- `Area`: Design-document consolidation
- `Decision`: `designchoices.md` is the single canonical design document for this repo. `docs/design-decisions.md` is retained only as a compatibility pointer.
- `Reason`: Keeping two parallel design-document entry points created unnecessary drift risk and extra process overhead.
- `Alternatives Considered`: Keep dual documents in sync indefinitely or make `docs/design-decisions.md` canonical instead.
- `Impact`: Repo rules, TODO references, and future design updates should point to `designchoices.md` only.
- `Follow-up`: Keep the alias file short and non-authoritative.

- `Area`: Canonical media asset model
- `Decision`: Canonical media-level fields now live on `MediaAssets`. The approved canonical fields are `media_kind`, `label`, `description`, `photo_date`, and immutable `created_at`, along with the already-normalized technical asset and EXIF fields. `MediaLinks` is association-only in active runtime behavior.
- `Reason`: Photo-level identity and display metadata were split across `MediaAssets`, `MediaLinks`, and attribute compatibility writes, which caused inconsistent ordering, inconsistent edit behavior, and the misleading use of link timestamps as if they were asset timestamps.
- `Alternatives Considered`: Keep photo-level fields on `MediaLinks`, keep `created_at` mutable, or continue treating `MediaLinks.created_at` as the media library ordering source.
- `Impact`: Media library/detail reads and edit/write paths should resolve canonical name, description, user date, media kind, and created timestamp from `MediaAssets`. `MediaLinks` remains responsible for association scope, usage, primary/sort behavior, and family visibility only.
- `Follow-up`: Keep temporary fallback reads only as a migration bridge while old rows are normalized.

- `Area`: Media metadata JSON retirement
- `Decision`: `MediaAssets.media_metadata` and `MediaLinks.media_metadata` are no longer active runtime write surfaces. Do not persist capture source, processing status, photo intelligence, face suggestions, thumbnail detail payloads, or legacy technical asset data into those JSON fields.
- `Reason`: The remaining JSON payload had become a mixed-purpose storage bucket for behavior state, stale compatibility data, and technical metadata that already has better normalized homes.
- `Alternatives Considered`: Keep a lean-but-active JSON write model or widen the metadata field.
- `Impact`: Active runtime writes stop persisting new metadata JSON. Existing rows may still contain historical JSON, but the app should not depend on it for current canonical behavior.
- `Follow-up`: Remove dead metadata readers as the remaining surfaces are cut over.

- `Area`: Storage provider contract
- `Decision`: `storage_provider` is removed from the active media runtime/schema contract. OCI object storage is the only supported storage backend for media assets.
- `Reason`: Provider branching is no longer part of the supported product model and keeping it in the active contract preserves unnecessary ambiguity.
- `Alternatives Considered`: Keep `storage_provider` as an active first-class field for future multi-provider support.
- `Impact`: Media resolution should use normalized object-key presence and OCI configuration instead of provider branching.
- `Follow-up`: Physical column cleanup can be handled separately after active runtime references are gone.

- `Area`: Deferred media identity cleanup
- `Decision`: The `media_id` / `file_id` redundancy is explicitly deferred and must not be mixed into this cutover.
- `Reason`: The repo needs to finish the canonical `MediaAssets` cutover first without expanding scope into a separate identity refactor.
- `Alternatives Considered`: Combine canonical field migration and identity simplification in the same release.
- `Impact`: Current runtime keeps both identifiers for now.
- `Follow-up`: Revisit only after the new canonical asset model is stable.

## 2026-03-29

- `Area`: Media thumbnail delivery performance
- `Decision`: Authorize media visibility at list/search time and deliver OCI-direct thumbnail/original URLs in media API payloads, while keeping proxy fallback for reliability.
- `Reason`: Per-image auth-proxy checks were a major tile-load bottleneck and degraded adoption-critical perceived performance.
- `Alternatives Considered`: Keep session-checked proxy on every image request, or make all media objects globally public.
- `Impact`: Media tile/modal surfaces prefer direct object URLs for keyed assets; proxy routes remain fallback paths.
- `Follow-up`: Continue reducing missing `thumbnail_object_key` rows so preview never falls back to full originals.

- `Area`: Person modal media scope
- `Decision`: Person modal media (`Profile > Media`) should aggregate person-linked media across all family groups the signed-in user can access, not only the currently active family group.
- `Reason`: Active-family-only scoping hid valid person-linked media and caused inconsistent user trust when switching families.
- `Alternatives Considered`: Keep active-family-only scoping in person modal media.
- `Impact`: Tenant-scoped attribute reads now load person media links across accessible family groups for person entities.
- `Follow-up`: Keep non-person entity views scoped to active family unless explicitly changed.

## 2026-03-30

- `Area`: Media conversation threads
- `Decision`: Persist media comments in a dedicated `MediaComments` table keyed by `comment_id`, scoped by `family_group_key`, linked to media by `file_id`, and threaded by `parent_comment_id` with soft-delete (`comment_status=deleted`) to preserve thread continuity.
- `Reason`: Robust family conversations on media need explicit threaded storage, author metadata, and edit/delete lifecycle behavior that should not be mixed into media metadata JSON or link rows.
- `Alternatives Considered`: Store comments in media metadata JSON, keep flat non-threaded comments only, or hard-delete comment rows.
- `Impact`: Media modal can render conversational threads with replies, author/admin mutation rules, and stable history on deleted comments.
- `Follow-up`: Add notifications/mentions and unread state after baseline thread behavior is stable.

## 2026-04-04

- `Area`: Family Shares threads + notification pipeline
- `Decision`: Add a dedicated family-sharing model using audience-scoped threads (`share_threads`, `share_thread_members`) with posts/comments (`share_posts`, `share_post_comments`) and asynchronous notification plumbing (`push_subscriptions`, `notification_outbox`). Writes must stay non-blocking for end users: post/comment creation enqueues outbox events instead of waiting for delivery.
- `Reason`: Home-level WhatsApp-style family sharing requires persistent audience threads, media-aware posts, and conversational comments without overloading existing media-link tables or coupling user actions to push delivery latency.
- `Alternatives Considered`: Reuse `MediaComments` only, store sharing threads in media metadata JSON, or send push synchronously in request paths.
- `Impact`: New `/api/t/[tenantKey]/shares/...` endpoints become the canonical sharing API surface; Home/Nav can surface a `Shares` destination while existing Media/People flows remain unchanged.
- `Follow-up`: Add production push dispatcher transport and retry/backoff tuning, then expand Shares UX with richer thread grouping and unread indicators.

- `Area`: Family Shares group creation + thread-open UX
- `Decision`: Support custom member-based share groups (`audience_type=custom_group`) keyed by canonical member-set signature, prevent duplicate groups with the same exact members, show current thread members at the top of the thread view, and treat audience/group selection as the open action (no separate Open button for standard audiences).
- `Reason`: Opening and understanding a thread should be immediate, and duplicate groups with identical membership create unnecessary clutter/confusion.
- `Alternatives Considered`: Keep Open button workflow, allow duplicate custom groups, or hide thread members until a secondary details view.
- `Impact`: Shares thread create path now accepts custom member sets and reuses existing group thread if membership signature already exists; posts payload includes thread-member display data for header rendering.
- `Follow-up`: Add optional group rename/member-edit workflow if group management becomes a recurring user need.

- `Area`: Family Shares normalized custom-group model
- `Decision`: Promote custom groups to first-class normalized entities (`share_groups`, `share_group_members`) and link threads via `share_threads.group_id`, while retaining audience-key thread uniqueness for compatibility.
- `Reason`: Signature-only custom groups tied directly to thread rows were not flexible enough for durable group lifecycle management and created coupling between membership identity and thread records.
- `Alternatives Considered`: Keep signature-only thread model or store custom-group metadata in thread JSON.
- `Impact`: Custom-group create/reuse path now resolves a normalized group row first, then resolves/creates its thread; duplicate-member-set prevention is enforced at normalized group signature scope.
- `Follow-up`: Add explicit group-rename and member-edit APIs/UX on top of normalized group identity.

- `Area`: Family Shares audience semantics (`household` => Immediate Family)
- `Decision`: Keep internal audience key `household` for compatibility, but present it as `Immediate Family` and resolve recipients as: actor + spouse + user-children when user-children exist; otherwise actor + parents + siblings + spouse.
- `Reason`: The previous household label/logic did not match the requested family-sharing intent and produced recipient sets that were too narrow or ambiguous.
- `Alternatives Considered`: Rename API enum immediately (breaking change) or keep old household member expansion rules.
- `Impact`: UI now shows `Immediate Family`; server audience resolver applies deterministic immediate-family recipient rules using relationships, household spouse linkage, and enabled-user detection.
- `Follow-up`: Revisit enum naming migration (`household` -> `immediate_family`) only when all clients can migrate together.

- `Area`: Legacy media/share support retirement (test-data environment)
- `Decision`: Remove runtime compatibility fallbacks for legacy media-link/metadata behavior and allow full purge of legacy test-only media/share content.
- `Reason`: The current environment contains only test data, so preserving old compatibility paths creates ambiguity and operational drag without product value.
- `Alternatives Considered`: Keep dual read paths and slowly migrate data in place.
- `Impact`: Media reads depend on canonical `MediaAssets` columns; `usage_type='share'` compatibility links are excluded from canonical media reads; reset tooling can clear share/media/face/comment test content safely.
- `Follow-up`: If production historical data is introduced later, define explicit migration scripts before reintroducing any compatibility mode.

- `Area`: Family Shares conversation topics + per-topic read-state
- `Decision`: Model each share group (`share_threads`) as a continuous communication container with distinct titled conversation topics (`share_conversations`) and per-conversation membership/read-state (`share_conversation_members`). All new share posts must write a `conversation_id`.
- `Reason`: A single post stream per share group did not support durable topic separation or accurate read/unread behavior for uploads and comments by topic.
- `Alternatives Considered`: Keep one flat thread stream; infer topics from caption hashtags only; store topic state in JSON fields.
- `Impact`: Shares UI opens a share group, then shows a conversation list ordered by activity. Unread badges are computed and cleared per conversation. New conversation creation requires a title and supports optional initial text/media.
- `Follow-up`: Add conversation rename/archive/member-edit controls when needed.

- `Area`: Header action placement
- `Decision`: Move Help to a question-mark action beside user initials, move Admin into the user-initials popout, and remove duplicate top-nav Sign out.
- `Reason`: Keep top navigation focused on destinations and move account/actions into one consistent user-menu surface.
- `Alternatives Considered`: Keep Help/Admin/Sign out as top-level nav pills.
- `Impact`: Header nav now contains only section destinations; Help/Admin/Sign out are available from the user-initials area.
- `Follow-up`: Keep future account-scoped actions in the same user popout to avoid duplicate controls.

## 2026-04-05

- `Area`: Family Shares access model (people-first kickoff)
- `Decision`: Shift Shares runtime read/access semantics to membership-first. Thread list and thread resolution are based on `share_thread_members(person_id)` membership, not active family-group route context. Family-group audience concepts remain creation templates and metadata in this phase.
- `Reason`: Users think in recipient/member conversations, not family-group containers. Active-family-gated reads caused avoidable context switches and inconsistent visibility for multi-family users.
- `Alternatives Considered`: Keep family-group-gated reads and rely on more UI hints/training.
- `Impact`: Shares inbox and thread access become stable across family-group switching for valid members; existing thread/post/comment payload contracts stay compatible.
- `Follow-up`: Complete people-first creation identity (member-signature-first threads) and then retire legacy family-group-centric share gating logic.

## 2026-04-08

- `Area`: Unit 1 redesign execution model
- `Decision`: Implement Unit 1 as an isolated greenfield app under `efl2/` on a dedicated branch/deploy track, and migrate functionality in small units. Do not ship Unit 1 by extending the legacy EFL app surfaces on `main`.
- `Reason`: Prior additive rollout carried legacy scope and conflicted with the agreed goal of rebuilding access/visibility behavior from a clean baseline.
- `Alternatives Considered`: Continue additive `/u1` inside the existing app; pause implementation until a future full rewrite branch.
- `Impact`: Unit 1 development is constrained to login/session + preference administration first, with explicit module boundaries and separate deployment targeting.
- `Follow-up`: Keep each new unit explicitly scoped and approved before importing any legacy module or extending to new domains (media, people, calendars, stories).

## 2026-04-11

- `Area`: Unit 1/Famailink relationship visibility, subscriptions, and sharing
- `Decision`: Split the model into three separate concepts:
  - family-tree visibility: supported family members are always visible in the tree at least by name and relationship
  - subscriptions: notification/update preferences only
  - sharing: content visibility rules for `vitals`, `stories`, `media`, and `conversations`
- `Reason`: Treating subscription as an access gate made the model harder to understand and did not match the intended product behavior.
- `Alternatives Considered`: Keep subscription as the main visibility/access gate; hide unsubscribed relatives entirely from the tree.
- `Impact`: Unit 1/Famailink must show supported relatives in the tree regardless of subscription state, allow subscribe/unsubscribe from that tree surface, and evaluate sharing separately from notification preferences.
- `Follow-up`: Keep derived visibility/share results separate from derived subscription results in the Unit 1 implementation.

- `Area`: Unit 1/Famailink relationship storage
- `Decision`: Store only direct structural relationships in the relationship layer and derive extended family categories from those direct rows.
- `Reason`: Direct-only relationship rows are easier to maintain and avoid drift from storing both direct and derived family links.
- `Alternatives Considered`: Store sibling/cousin/aunt/uncle style derived relationships directly; move father/mother/spouse IDs onto `People` as the only family-structure model.
- `Impact`: Direct relationship rows should cover the core structural links (`parent`, `step_parent`, `spouse`, `ex_spouse`, with `adoptive_parent` / `guardian` available if needed). Extended categories used by Unit 1 (`siblings`, `cousins`, `cousins_children`, etc.) are derived in code or derived-map tables.
- `Follow-up`: Keep schema additions additive and validate the derivation logic through the Unit 1 family tree MVP.

- `Area`: Unit 1/Famailink MVP test surface
- `Decision`: The MVP must prove the model through a family tree view, not only through admin/rule-edit screens.
- `Reason`: The easiest way to validate whether the model works is to let the signed-in user change rules and immediately see family members in the tree reflect the expected visibility, sharing, and subscription state.
- `Alternatives Considered`: Build preferences-only administration first and defer the tree test surface.
- `Impact`: The isolated Unit 1 app should include login, rule editors, recompute/status, preview, and a family tree test view where every supported family member appears at least by name.
- `Follow-up`: Keep the first MVP scope narrow and use the tree to validate the principle before porting the model back into broader EFL surfaces.

## 2026-04-12

- `Area`: Famailink preferences default-rule modeling
- `Decision`: Default preferences must be expressed as one logical row per relationship category. For side-specific categories, the saved default is a single lineage selection (`none`, `both`, `maternal`, or `paternal`) rather than overlapping side rows.
- `Reason`: Rendering and evaluating separate `both`, `maternal`, and `paternal` rows for the same relationship category exposed storage mechanics directly in the UI, allowed contradictory states, and created ambiguous rule resolution.
- `Alternatives Considered`: Keep one row per side with overlap rules; add more precedence logic on top of the existing row model.
- `Impact`: Preferences UI/runtime should no longer repeat the same relationship category across multiple side rows. Subscription and sharing defaults should read and save one logical default per relationship category.
- `Follow-up`: If future product needs truly independent side overrides again, reintroduce them only with explicit fallback/override semantics rather than overlapping peer rows.

## 2026-04-13

- `Area`: Famailink in-law relationship modeling
- `Decision`: Represent in-laws as explicit one-hop relationship categories in Famailink instead of implying them through blood-line category selectors. The supported in-law categories are `parents_in_law`, `grandparents_in_law`, `siblings_in_law`, `children_in_law`, `aunts_uncles_in_law`, `nieces_nephews_in_law`, and `cousins_in_law`.
- `Reason`: Users expect by-marriage relatives to be visible and configurable explicitly. Using blood-line controls such as `Both Sides` to imply in-laws would make those controls ambiguous and unstable. `Grandparents-In-Law` was later added for symmetry and generational completeness in the rules tree and defaults model.
- `Alternatives Considered`: Keep the blood-line-only model; silently fold in-laws into existing blood categories; recursively expand in-laws of in-laws.
- `Impact`: Famailink tree/catalog/preview/defaults now need to surface explicit in-law categories. These categories are non-side-specific in v1 and remain limited to one marriage hop.
- `Follow-up`: Revisit whether spouse-side extended relatives should become separate categories in a later pass, but do not add recursive in-law expansion without explicit approval.

- `Area`: Famailink default posture
- `Decision`: Famailink defaults should be liberally inclusive in the MVP. Missing default rows are treated as broad system defaults rather than deny-by-absence, and person exceptions are the primary way to narrow behavior for specific people.
- `Reason`: The product intent is to encourage closer family relationships, and the previous exclusive-by-absence behavior made the MVP feel like a rule engine users had to opt into category by category.
- `Alternatives Considered`: Keep deny-by-absence runtime behavior; add presets instead of changing the default posture; hide rows to simplify the screen.
- `Impact`: Subscription defaults synthesize broad coverage by relationship, sharing defaults synthesize broad baseline scope visibility, and the preferences UI should present exceptions as the normal way to exclude one person without narrowing a whole category.
- `Follow-up`: Revisit whether some sharing scopes should become less broad by default only if real usage shows the current MVP default is too open.

- `Area`: Famailink preference administration surface
- `Decision`: The Famailink tree is the primary person-first preference surface for one-relative-at-a-time changes. Clicking a relative on the tree opens a modal for relationship-default context plus person-level subscription/sharing overrides, while `/preferences` remains the full-table editor for broader management.
- `Reason`: Users think in terms of real relatives and family structure more naturally than raw rule rows. A tree-driven modal keeps the existing rules model intact while making the most common edits more intuitive.
- `Alternatives Considered`: Keep preferences table-first only; replace the full preferences screen entirely with a tree-only editor in the MVP.
- `Impact`: `/tree` is no longer readback-only. It now supports direct preference editing for a selected relative without changing the underlying defaults/exceptions storage model.
- `Follow-up`: If the tree-driven flow proves out, revisit how much of the table-heavy preferences screen still needs to remain first-class.

- `Area`: Famailink defaults administration surface
- `Decision`: Broad Famailink defaults should be administered in a generic relationship rules tree, while person-specific overrides stay on the real person tree. `/rules-tree` is the relationship-first defaults surface; `/tree` is the person-first override surface; `/preferences` remains the table fallback.
- `Reason`: Defaults are about relationship buckets, not one specific relative. A generic relationship tree matches how users think about broad family groups better than a spreadsheet-style table.
- `Alternatives Considered`: Keep defaults table-first only; move all editing onto the real person tree; remove the table screen immediately.
- `Impact`: Famailink now has separate conceptual surfaces for defaults and exceptions without changing the underlying defaults/exceptions storage model.
- `Follow-up`: Revisit whether the table-based defaults editor still needs to remain visible once the rules tree has been tested in practice.

## 2026-04-14

- `Area`: Famailink in-law default scope
- `Decision`: Narrow the Famailink broad-default in-law categories to `parents_in_law`, `grandparents_in_law`, `siblings_in_law`, `children_in_law`, and `nieces_nephews_in_law`. Remove `aunts_uncles_in_law` and `cousins_in_law` from the supported defaults/tree model. Keep edge cases and unusual relative handling at the person-exception level rather than continuing to expand low-value default categories.
- `Reason`: The broader in-law set made the rules tree denser without enough product value. The desired MVP posture is broad, simple defaults with exceptions for unusual cases, not an ever-expanding relationship grid.
- `Alternatives Considered`: Keep all one-hop in-law categories in the defaults tree; hide the extra categories visually but keep them active in the model.
- `Impact`: Famailink relationship constants, derived buckets, rules-tree layout, and tree grouping exclude `aunts_uncles_in_law` and `cousins_in_law` as supported broad-default categories. Remaining in-law defaults stay limited to one marriage hop.
- `Follow-up`: Reintroduce removed in-law categories only with explicit product approval and a clear user value case.

- `Area`: Famailink rules-tree summary density
- `Decision`: Keep `/rules-tree` compact and summary-first. Relationship nodes should not use decorative icon circles. Broad defaults are summarized with a two-column shorthand row: `Subs` shows `B` / `M` / `P` / `-`, and `Share` shows active content scope letters `V` / `S` / `M` / `C` or `-`. Editing remains in a small modal popout instead of inline on the tree.
- `Reason`: The earlier rules-tree cards spent too much space on decoration and verbose labels, which reduced mobile scanability and made the surface feel more like settings cards than a compact family-structure editor.
- `Alternatives Considered`: Keep verbose node summaries; keep inline editing on the tree; rely on responsive CSS only without changing the summary model.
- `Impact`: `/rules-tree` is now a compact navigation-and-summary surface. Users can scan broad defaults quickly, while detailed or exceptional handling remains in the modal or on the person tree.
- `Follow-up`: Keep testing whether the compact tree removes enough need for the table-based defaults screen before reducing that screen further.

- `Area`: Famailink navigation and person detail administration
- `Decision`: Famailink should present `Family Tree` as the main user surface and `Administration` as the home for broad defaults and diagnostics. The Rules Tree remains the graphical default-rule editor under Administration, while the real person tree owns person selection, person detail, and person-specific inclusion/exclusion controls through a person detail modal tab.
- `Reason`: `/rules-tree` and `/preferences` were becoming redundant peer destinations even though both administer defaults. Users should primarily think in terms of people on the tree, while defaults and diagnostics belong under an explicit administration surface.
- `Alternatives Considered`: Keep Tree, Rules Tree, and Preferences as top-level peers; remove `/preferences` immediately; import the legacy EFL tree/modal components directly into Famailink.
- `Impact`: Famailink now has an app header with `Family Tree` and `Administration`, a management landing page, a more EFL-like tree presentation, and inclusion/exclusion controls moved into a person detail tab. The isolated Famailink implementation still does not import legacy EFL runtime components.
- `Follow-up`: Continue tightening the Famailink tree toward the full EFL tree behavior only after validating this isolated implementation against live Famailink data.

## 2026-04-15

- `Area`: Famailink household tree behavior
- `Decision`: Famailink `/tree` should render from direct household/parent/spouse structure rather than derived relationship buckets. The isolated Famailink tree should expose household units, household-to-child connector lines, centered child rows, person focus, search, zoom/reset controls, and relationship navigation chips while continuing to use the existing person detail modal for inclusion/exclusion rules.
- `Reason`: The derived-bucket tree did not match the EFL mental model. Users expect a family tree to show households and children under parents, not rows of relationship categories.
- `Alternatives Considered`: Keep the bucket tree and improve styling only; import the legacy EFL `TreeGraph` component directly; defer household rendering until the full app port.
- `Impact`: `buildTreeLabSnapshot()` now exposes direct people, relationships, and lightweight household rows to the Famailink client. `/tree` builds an isolated household graph from those inputs and keeps existing defaults/exceptions save APIs unchanged.
- `Follow-up`: Validate against live family data and decide whether to add true pan/drag canvas behavior or deeper legacy EFL parity after the household prototype is tested.

## 2026-04-18

- `Area`: Famailink selected-person tree navigation
- `Decision`: Famailink `/tree` should not expose a separate in-law display switch. The selected person and focus navigation should dictate the displayed tree context, while supported one-hop in-law categories remain available to the client graph by default.
- `Reason`: The selected-person-centered tree requires spouse, parent-in-law, and sibling-in-law context to remain available when those people are selected. A separate hide/show switch can remove required graph members and make the tree disagree with the navigation panel.
- `Alternatives Considered`: Keep the In-laws switch as an advanced view filter; replace it with a separate in-law mode; expand in-laws recursively.
- `Impact`: The `/tree` toolbar stays focused on search and navigation controls. `TreeClient` always loads supported relationship buckets into the graph, while relationship derivation remains limited to the approved one-hop in-law categories.
- `Follow-up`: Continue validating spouse, parent-in-law, and sibling-in-law selected views against live data before deciding whether any additional in-law category expansion is needed.

- `Area`: Famailink EFL-style focused tree behavior
- `Decision`: Famailink `/tree` should resemble the EFL tree's focused navigation and motion while remaining independent from EFL family-group routing. The active focused tree should animate the positioned map layer to the selected person, show adjacent spouse household tiles, draw SVG parent-to-child connectors, center children under parents, and stop at the selected person's children/child households rather than rendering grandchildren.
- `Reason`: The prior selected-person tree used static flex rows and grandchild branches, which did not match EFL's navigational feel and created visual gaps below child households. Famailink can match the interaction model by reusing the same client-side layout concepts against its existing graph snapshot.
- `Alternatives Considered`: Keep the static selected-person layout; import the legacy EFL tree component directly; preserve grandchild rows in the focused view.
- `Impact`: The tree pane is now motion/focus oriented. It does not add family-group support to Famailink and does not change relationship derivation, data storage, or preference APIs.
- `Follow-up`: Validate the focused map against live spouse, parent-in-law, sibling-in-law, and child-household cases before deciding whether broader EFL map behaviors such as full pinch zoom parity are needed.

- `Area`: Famailink person-specific subscription and sharing controls
- `Decision`: The real person tree modal should use checkbox-first controls for person-specific exceptions: one default checkbox plus one updates checkbox for subscriptions, and one default checkbox plus Vitals/Stories/Media/Conversations checkboxes for what the signed-in user shares with that person. Broad relationship defaults remain under Administration/Rules Tree.
- `Reason`: Users need to make simple per-person choices without seeing storage terms such as allow/deny exceptions or broad relationship-default selectors. Scope checkboxes match the actual sharing model better than dropdown modes.
- `Alternatives Considered`: Keep dropdown override modes; expose all relationship defaults in the person modal; require the full preferences table for scope-level person exceptions.
- `Impact`: Scoped sharing exception booleans are treated as exact per-scope outcomes for that person: checked scopes are allowed, unchecked scopes are hidden, and no person exception means the relationship default applies.
- `Follow-up`: Carry the same checkbox-first model into the fuller person view when Vitals, Stories, Media, and Conversations tabs are added.

- `Area`: Famailink person modal visual and layout behavior
- `Decision`: The real person tree modal should use a stable fixed-height dialog frame with fixed header/tab/footer regions and a scrollable content body. Person settings should use compact mode/action rows that visually match the blue-white tree/login system, not beige generic settings cards.
- `Reason`: Variable-height centered modals jump when tabs change and make the person flow feel unstable. Full-size default rows waste screen space and conflict with the compact tree surface.
- `Alternatives Considered`: Keep auto-height modal cards; preserve full checkbox rows for default/custom state; move settings out of the modal entirely.
- `Impact`: Switching between person modal tabs should not move or resize the dialog frame. Default/custom remains available through compact mode controls instead of prominent relationship-default checkboxes.
- `Follow-up`: Reuse this stable modal frame for the future fuller person view with Vitals, Stories, Media, and Conversations tabs.

## 2026-04-19

- `Area`: Famailink person modal default/custom controls
- `Decision`: Person-specific update and sharing settings in the `/tree` modal should use one explicit `Default` / `Custom` segmented control per setting. Selecting `Default` removes the person exception and returns the person to the administered default; selecting `Custom` reveals only the person-specific checkboxes.
- `Reason`: A separate status chip plus `Customize`/`Reset` buttons made `Reset` look like a vague destructive action instead of the same mode choice as `Default`.
- `Alternatives Considered`: Keep `Reset`; rename it to `Use Default`; show full default checkboxes again.
- `Impact`: The mode state and mode-changing action are now the same control, while broad defaults remain administered outside the person modal.
- `Follow-up`: When the fuller person view adds Vitals, Stories, Media, and Conversations tabs, keep person-specific privacy/subscription modes segmented and avoid separate reset buttons.

- `Area`: Famailink person modal save path
- `Decision`: The person modal should save changed subscription and sharing exception payloads through one modal-specific API call, followed by one viewer recompute. Dedicated exception-table APIs remain available for Administration/preferences and validation tooling.
- `Reason`: The previous modal save path reused separate exception APIs. Each route synchronously performed its own full derived-map recompute, so changing both update and sharing settings could duplicate the slowest part of the save.
- `Alternatives Considered`: Keep two PUT requests; make recompute fully asynchronous immediately; add query parameters to skip recompute on existing APIs.
- `Impact`: A modal save that changes both settings avoids duplicate recompute work while preserving the current synchronous "saved and applied" semantics.
- `Follow-up`: If save time is still too long, move derived-map recompute to a background/queued or targeted recompute model with explicit UI status.

- `Area`: Famailink person modal targeted persistence/readback
- `Decision`: The `/tree` person modal should load and save settings for the selected target person only. Full-list subscription and sharing exception APIs remain available for Administration/preferences and validation tooling, but the person modal should use targeted `person-settings` reads/writes and update the selected target's derived readback locally instead of refreshing the whole route.
- `Reason`: The modal edits exactly one person. Loading all exception rows, replacing full exception lists, and refreshing the route couples one-person edits to viewer-wide data volume and creates avoidable latency.
- `Alternatives Considered`: Keep full-list replacement and rely on faster recompute only; make recompute asynchronous immediately; remove local readback updates and keep full page refresh.
- `Impact`: Person modal open and save perform less database and client work while preserving the existing synchronous recompute semantics for "saved and applied" behavior.
- `Follow-up`: If saves remain too slow after targeted exception persistence, evaluate background or targeted derived-map recompute with explicit UI status rather than reintroducing full route refresh.

- `Area`: Famailink person detail content tabs
- `Decision`: The `/tree` person detail modal should expose the fuller tab structure now: Overview, Vitals, Media, Stories, Conversations, and Updates & Sharing. Vitals and Media are viewer-facing content tabs gated by what the selected person makes available to the signed-in viewer; Updates & Sharing remains the outbound settings tab for what the signed-in viewer shares with the selected person. Stories and Conversations are tab shells only in this MVP pass.
- `Reason`: The privacy/sharing model is useful only if the person modal begins showing real content one scope at a time. Vitals and Media are the next practical scopes, while building stories or conversations now would expand the MVP beyond the immediate application-running goal.
- `Alternatives Considered`: Keep the two-tab modal until all content types are ready; populate Stories and Conversations immediately; ship all Vitals/Media data to the client and hide denied scopes in React.
- `Impact`: Famailink `/tree` now loads person content through a server-side content map that omits Vitals or Media for denied scopes before serialization. Vitals use `People` contact fields plus person employment/death attributes for occupation and age, and Media uses direct person `MediaLinks` joined to `MediaAssets`. No schema changes are introduced.
- `Follow-up`: Add a durable Famailink media delivery path or public media base configuration if object-storage thumbnails need to render beyond existing direct/public URLs, then populate Stories and Conversations in separate passes after the Vitals/Media MVP is validated.

## 2026-04-22

- `Area`: Famailink conversations
- `Decision`: Build Famailink conversations from the root EFL Family Shares concepts while enforcing access by `person_id` membership, not active family-group context. Existing share tables may be reused as the normalized persistence shape, but `family_group_key` is implementation metadata for Famailink-created conversations.
- `Reason`: The product goal is family communication that grows family history. Root EFL already implemented the useful conversation primitives, but Famailink's intended model is person-based visibility and membership rather than family-group-scoped access.
- `Alternatives Considered`: Import root EFL Shares directly; keep Famailink Conversations as a shell; build a brand-new schema before the first user-facing slice.
- `Impact`: Famailink gets a standalone Conversations page, member-based route guards, named conversations, posts, comments, and read state without changing the existing subscription/profile-sharing rules.
- `Follow-up`: Add canonical media attach/upload in the next slice using `MediaAssets` originals/thumbnails and `MediaLinks` associations, instead of inventing a separate conversation-media path.

- `Area`: Famailink groups
- `Decision`: Use the user-facing term `Groups` for the family member sets that contain conversations and later mediate media/story sharing. A Famailink group has a name, description, exact active member set, and owner; duplicate active groups with the same exact member set are blocked/reused. Group access is direct membership-based and acts as an additional permission method alongside subscription and profile-sharing rules.
- `Reason`: The product direction is that media and stories can be shared naturally through family groups, while subscription and sharing settings remain important for person-profile visibility and update preferences.
- `Alternatives Considered`: Keep the temporary `circle` label; rely only on relationship-derived sharing rules; allow duplicate named groups with identical members.
- `Impact`: The UI presents Groups instead of Circles, Famailink group rows are namespaced to Famailink-created share threads, and owner deletion archives groups without hard-deleting conversation/media/story history.
- `Follow-up`: Wire group membership into canonical media/story attach flows so group-shared content can become person-linked history while preserving group conversation context.

- `Area`: Famailink group creation
- `Decision`: Group creation should support relationship preset member selection using the existing Famailink relationship categories, while still allowing individual add/remove. Group descriptions are optional. Each group member can have a member-specific display name for the same group.
- `Reason`: Groups are intended to be natural sharing containers, so users should not have to manually search every sibling, cousin, parent-in-law, or niece/nephew when the relationship graph can resolve those sets.
- `Alternatives Considered`: Keep only the flat person picker; create separate automatic system groups; force one shared group name for every member.
- `Impact`: The Groups creation UI can add members by relationship category, and `share_thread_members.group_display_name` stores the member-specific group title used when that member views the group.
- `Follow-up`: Add owner/admin member editing for existing groups after the create flow is validated.

## 2026-04-23

- `Area`: Famailink Group messaging UX
- `Decision`: Famailink Group creation should default to a text-style `New Message` composer instead of a form-first create-group workflow. The composer must show removable recipient chips, support relationship-preset adds plus manual add/remove, allow `Both` / `Maternal` / `Paternal` preset resolution where lineage sides exist, and reuse an existing active Group when the exact member set already exists. Group description and explicit conversation title stay in optional advanced fields.
- `Reason`: The previous Group creation flow required too much form completion before the user could send a message. The product goal is for Group creation and first-message sending to feel like texting, with relationship presets acting as fast recipient seeding rather than as a rigid separate workflow.
- `Alternatives Considered`: Keep the full create-group form; keep relationship add in a separate modal but preserve the form-first flow; add temporary non-Group conversations before simplifying the Group composer.
- `Impact`: `/conversations` now centers on `New Message`, recipients can be removed after preset add, side-aware preset adds are available during composition, and sending without an explicit conversation title reuses the latest conversation in an exact-match Group or creates a default retained conversation only when needed.
- `Follow-up`: Add owner/admin editing for existing Group membership after the text-style composer is validated in production.

## 2026-04-24

- `Area`: Famailink Share surface behavior
- `Decision`: The user-facing section should be named `Share`, not `Groups`. The Share screen should open on a compact list of Groups ordered by recent activity with unread bubbles, expose `Add Group` as a modal entry point instead of a persistent create surface, and keep the active experience conversation-first after a Group is selected. Opening a conversation should jump to the unread boundary so the thread behaves like texting.
- `Reason`: The previous screen still centered the Group construct and creation flow too much. The intended product behavior is that users enter a sharing inbox first, then pick a Group, then read/respond inside conversations like a text thread.
- `Alternatives Considered`: Keep the `Groups` label; keep `New Message` as the main CTA; continue opening conversations at the top of the full thread regardless of unread position.
- `Impact`: App navigation now presents `Share`, the left column is a recent/unread Group inbox, Group creation is modal-first, and conversation open behavior scrolls to the unread point when unread content exists.
- `Follow-up`: Refine the Add Group modal further after validating the compact Share-first layout in production.

## 2026-04-29

- `Area`: Famailink Share navigation model
- `Decision`: The Share screen should behave like a texting app with single-level navigation. It must show only one level at a time: first the Group list, then the conversation list for a selected Group, then the selected thread. In-app back controls and browser history should step from thread -> conversations -> groups instead of rendering multiple levels simultaneously.
- `Reason`: The prior Share screen still behaved like a dashboard with parallel panes, which made the hierarchy harder to read and did not match the requested text-style mental model.
- `Alternatives Considered`: Keep the three-column simultaneous layout; hide panes responsively without changing selection behavior; keep only visual back buttons without URL/history state.
- `Impact`: `ConversationsClient` now uses explicit `groups` / `conversations` / `thread` view state, no longer auto-opens the first Group or first conversation, and syncs `circleId` / `conversationId` into browser history so back navigation matches the visible level.
- `Follow-up`: Continue tightening the Add Group modal and thread view once the single-level Share flow is validated in production.

## 2026-04-30

- `Area`: Famailink Share participant identity styling
- `Decision`: Famailink selected conversations should show Group members as colored chips at the top of the thread, and the same stable per-member color mapping should be reused for message and comment bubbles. The palette and treatment should follow the existing EFL Shares pattern instead of introducing a different Famailink-only style.
- `Reason`: Once Share moved to single-level navigation, participant identity became harder to scan inside the open thread. The older EFL Shares surface already solved this with durable member chips and repeated author colors across the thread.
- `Alternatives Considered`: Keep plain text member names only; color only chips but not message/comment bubbles; invent a new Famailink-specific participant styling pattern.
- `Impact`: Famailink thread headers now render colored participant chips, and post/comment bubbles use the same author color family for faster visual scanning without changing any share data or API shape.
- `Follow-up`: Reuse the same member color treatment when canonical media/story sharing is added into Famailink conversations.

- `Area`: Famailink mobile install and Share push notifications
- `Decision`: Famailink Share should support an installable mobile web-app shell and opt-in per-device web-push notifications. The app uses a manifest plus service worker for installability and notification display, stores subscriptions per person/device, and delivers push events for new Group conversations, posts, and comments as a best-effort background step after the share write commits.
- `Reason`: Famailink's Share experience is intended to behave like a family messaging surface on a phone. Before this change, the code had no PWA manifest, no service worker, no Famailink push-subscription APIs, and no delivery path for Share activity notifications.
- `Alternatives Considered`: Keep Famailink browser-only without installability; defer all phone alerts to email or SMS; make conversation writes wait on notification delivery.
- `Impact`: Famailink now exposes a device notification control in Share, uses `push_subscriptions` and `notification_outbox` for Famailink Share events, requires VAPID environment variables for real delivery, and deactivates expired endpoints instead of repeatedly retrying dead subscriptions.
- `Follow-up`: Validate production VAPID configuration and real device delivery, then extend the same push model to canonical media/story sharing once Group-based media posting is added.

## 2026-05-05

- `Area`: Famailink admin invites
- `Decision`: Famailink should expose its own admin-only invite tool under `Administration`, plus a Famailink-domain invite acceptance flow at `/invite/[token]`. The implementation should reuse the existing normalized `invites`, `user_access`, `user_family_groups`, and `person_family_groups` model instead of creating a separate Famailink-only onboarding schema. Invite acceptance remains local-credential only from the user perspective, and successful acceptance should set the Famailink signed-cookie session immediately so the invited user can land directly in the app.
- `Reason`: Root EFL already had useful invite and email-delivery behavior, but Famailink had no onboarding surface of its own. That blocked second-user setup for Famailink Share and push-notification testing, even though the underlying access tables already existed.
- `Alternatives Considered`: Keep all onboarding in the root EFL admin surface; create a new Famailink-only invite schema; send only copyable links and leave email delivery out of Famailink.
- `Impact`: Famailink admins can invite existing people who share one of their enabled family groups, optionally send the invite email through the existing Gmail env path, and recipients can activate local access and sign directly into Famailink without a separate root-app handoff.
- `Follow-up`: Add deployed-environment validation for the invite path and confirm Gmail env coverage in `famailink-mvp` if direct invite-email delivery is expected in production.

## 2026-05-06

- `Area`: Famailink invite onboarding model
- `Decision`: Tighten Famailink invites so they are person-onboarding only. The invite directory should be derived from the signed-in admin's Famailink relationship graph, not shared EFL `person_family_groups`. Invite acceptance should provision the local Famailink login for the invited `person_id` and immediate Famailink session only; it should not copy `user_family_groups` as a pseudo access model. `family_group_key` on the invite row remains app-scope metadata (`famailink`) rather than a user-facing access grant.
- `Reason`: Famailink's intended access model is relationship-derived visibility plus inclusive subscription/sharing defaults with person exceptions. The prior invite implementation leaked old EFL family-group semantics into candidate selection, invite wording, and acceptance-time provisioning even though the current Famailink runtime already derives tree access from the invited person's relationship graph.
- `Alternatives Considered`: Keep shared-family-group filtering and propagation in the invite flow; require manual family-scope selection during invite; invent a new Famailink-only invite table.
- `Impact`: Admins invite related people based on Famailink relationships, invite copy no longer describes legacy family-group grants, accepted invites create/update only the invited person's local `user_access` row plus Famailink session, and invite email delivery in `famailink-mvp` depends on the deployment's `GMAIL_*` env vars rather than on the root EFL surface.
- `Follow-up`: Deploy this tightened invite model, then run a real end-to-end Famailink invite plus second-user Share push-notification test.

## 2026-05-18

- `Area`: Famailink Share media posts
- `Decision`: Famailink Share should add media to conversations by reusing canonical `MediaAssets` rows plus `share_posts.file_id`, while keeping tagging/linking out of this slice. Share media upload should feel like texting: one attached file per send from either device files or camera capture, optional caption text, image-thumbnail previews in-thread, and original objects preserved for later export/tagging/history work. Videos and documents are stored as canonical original assets and rendered as attachment cards until richer preview generation is added later.
- `Reason`: The missing behavior was the remaining code gap in the Famailink Share MVP. Conversations were text-only even though the product definition requires everyday family sharing to grow the family archive naturally. Reusing the canonical asset registry solves archive/thumbnail storage at the right layer without prematurely mixing in person-tagging or history-link writes.
- `Alternatives Considered`: Build a Famailink-only conversation-media table; defer media until tagging is ready; attach media by writing person/media links immediately even though tagging rules are not built yet.
- `Impact`: Famailink Share now depends on the same OCI object-storage/media-asset environment as the canonical media system, `share_posts.file_id` becomes the conversation/media join, and future people-tagging can build on the stored original asset instead of re-uploading or remapping files.
- `Follow-up`: Deploy with Famailink object-storage env coverage, validate live upload from phone/desktop, then add people-tagging/media-link writes as the next follow-up slice.
