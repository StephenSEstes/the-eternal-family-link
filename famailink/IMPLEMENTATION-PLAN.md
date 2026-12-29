# Famailink implementation plan

**December 28, 2026 · Product direction and proposed engineering sequence**

**Next release · Home and Share with manual conversation branching.** The first connected experience is already live. The sequence below governs upcoming work. Earlier phase numbers remain as references for the released baseline and design history.

The longer-term product promise is that ordinary conversations and photos can build a private, ad-free family history. The test is whether a relative can find a memory, understand who contributed it and recover the original source years later.

This plan records Steve’s priorities and the [product assessment](PRODUCT-STRATEGY.md). It distinguishes the product direction from proposed implementation details. The prototype uses fictional data. Nothing here authorizes deployment, data collection, a new provider, schema changes or invitations.

## Upcoming releases

| Order | Focus | What to evaluate |
| --- | --- | --- |
| 1 | Home, Share and manual branching | Can a relative open the right unread topic, reply once, branch a passage and return to the original Home card? Include the date banner, birthday details, message actions, attachments, emoji, local memes and independent tutorial controls. No tutorial content or AI in this release. |
| 2 | Define AI assistance and refine Family Tree | Agree on useful interventions, privacy boundaries, cost and evidence of engagement before building AI. Walk through the current Tree and limit work to observed gaps. |
| 3 | Memories and personal profiles | Group permitted contributions around the original photo or event. Confirm attribution and profile visibility after access changes. |
| 4 | Games, recipes, expanded calendars and other family tools | Test one activity at a time. Existing date reminders and calendar details stay in release 1. |

**Manual branching.** Any participant can branch a message or passage inside the same permitted group. Keep independent topics available. Link back to the exact source and show the branch from the original. A reply to a passage with one branch follows it. For multiple matches let the sender choose a branch or stay. Any group member can move selected earlier comments, including other authors’ nonconsecutive replies, into a branch within that group. Support Undo and preserve the audience, drafts and authorship. Cross-group resharing needs a separate owner-approval and revocation review. Its release date remains open.

**AI design review.** Start with the boating and Tommy’s first tooth conversation. Define the trigger, eligible inputs, who sees a suggestion, how to correct or decline it and how to return to the source. Compare manual branching with an optional suggested title and selection of related replies. Also evaluate a photo question on a quiet Home screen. Proposed measures include useful replies, voluntary return conversations, corrections and dismissals. Test against the manual experience with sample data first. Agree on measurement, consent, deletion, latency and cost before processing family content. No automated moves or sends.

**Every release.** Run navigation regression checks with the test suite. Run the [signed-in benchmark](README.md#navigation-performance) on the deployed candidate and after promotion. Compare 20 repeat visits each for Home, Share and Family Tree with Phase 0B. Separate first visits, report every slowdown and target median and p95 below 500 ms per screen. Also exercise opening a branch and returning to Home. Keep new journey timings separate from the established comparison. For Release 1 Steve authorized promotion after investigating timing misses. Keep privacy and data integrity checks mandatory and the reviewed baseline unchanged.

**Undo a branch.** Show the number of comments that will return, the original topic and the closure of the branch. After confirmation, merge all comments including later replies into the original topic in chronological order and close the branch. Preserve authorship and existing permissions.

## Original phase references

| Phase | Deliverable | Decision before proceeding |
| --- | --- | --- |
| 0 | Verified baseline | Can the team reproduce current behavior and restore a family’s records and media? |
| 0A | Responsive signed-in navigation | Can Home, Share and Tree load without database setup or redundant reads and keep permissions current? |
| 0B | Repeat navigation under 500 ms | Do all three screens meet the budget with current permissions and no regression against the reviewed baseline? |
| 0C | Device, privacy and recovery validation | Do real phones, larger families, account changes and isolated restore pass? |
| 1A + 1B + 1C + 2 | [Connected family experience](#connected-family-experience) | Can a person reply and find the original photo and answer while retaining current access controls? |
| 3 | More and interviews | Do optional questions lead people to features they value without surprising them about sharing? |
| 4 | Adaptive Home | Does local learning improve voluntary participation while preserving trust? |
| 5 | Two independent decisions | Does generation justify its cost and risk? Are families ready to pay for preservation? |

[Home order](#what-gets-the-first-card) · [App inventory](#what-exists-today) · [Delivery details](#phased-delivery) · [Privacy](#privacy-and-ai-operating-rules) · [Cost model](#monthly-cost-model) · [First work queue](#release-checks-and-first-work-queue)

## What gets the first card

**Eligibility comes first.** Use the signed-in member’s authorized results. Recheck access on open and before every send, publication or reuse. A hidden item must leave no hint in a count, photo, title, search result or generated question.

| Order on For you | Eligible activity | Expected behavior |
| --- | --- | --- |
| 1 | Unread direct messages | Open the exact private conversation. Show the sender and an unread indicator. Keep text previews under the member’s control. |
| 2 | Unread group conversations | Show the group name and destination. Honor active membership and mute choices. Never silently convert a private reply into a group post. |
| 3 | Birthdays, events and anniversaries | Prioritize birthdays within the existing 30-day calendar and respect date visibility. Keep events eligible for the banner until they pass. Preserve calendar details and permitted messaging. |
| 4 | Other family communications | Surface eligible announcements, questions and follow-ups. A new human reply already counted as unread belongs in rows 1–2. Avoid duplicating it here. |
| 5 | Memories and discoveries | Offer one authorized photo, family story, shared interest or useful feature. Explain why it appeared. |
| 6 | Optional interviews | Offer one relevant question when welcome. Respect Later, Skip and Stop. |
| 7 | Games | Offer a short activity. A guess never becomes a family fact. |

Show one card at a time, with persistent shortcuts to Share and dates. Next and swipe leave messages unread. Explicit choices such as Play can jump to that activity. Returning to For you restores family priorities. Preserve a typed reply when new activity arrives. A failed inbox refresh should show a retry and a link to Share, never a false “all caught up.”

**Boundary of the agreement.** Rows 1–3 are fixed in the latest preview. The preview still mixes later cards, including interview timing and photo quizzes. The table sets the recommended default order for implementing those later cards. Rank within a category only. A member can always select another path. No activity score can displace family communications.

## What exists today

Repository review of `famailink-mvp` at `bdaefb9`, plus the current working tree. This is a code inventory. The deployed revision and live data were not inspected for this plan.

| Area | Evidence in the app | Remaining work |
| --- | --- | --- |
| Home | [HomeClient](components/HomeClient.tsx), [Home API](app/api/home/route.ts), [calendar rules](lib/home/calendar.ts) and [store](lib/home/store.ts) support milestones, events and announcements. | Introduce one-card navigation, exact unread destinations and reliable refresh. Preserve the detailed schedule and announcement tools. |
| Messaging | [Share](components/ConversationsClient.tsx), [conversation store](lib/conversations/store.ts), [updates](components/useShareUpdates.ts) and [navigation](components/FamailinkChrome.tsx) already handle circles, conversations, replies, read state, refresh and an unread badge. | Reconcile message counts with conversation counts. Verify the private/group destination before presenting a shortcut. |
| Work in progress | Local Home, access, store and test changes include birthday messaging and private or group actions from Home. | Review the diff separately. Verify recipients, duplicate sends, retry and cancellation before relying on it. Do not assume these changes shipped. |
| Access and onboarding | [Preferences](components/AccessPreferencesClient.tsx), [tutorials](components/Tutorial.tsx) and the tree provide rules, exceptions and optional guidance. Current tabs are Home, Share, Family Tree and Coming. | Keep enrollment and sign-in intact. Review the proposed Memories and More tabs against [approved navigation](../designchoices.md) before changing them. |
| History | [Photo Memories](components/PhotoMemories.tsx), [memory source lookup](lib/media/memories.server.ts) and [life-event suggestions](components/LifeSuggestion.tsx) provide photo review, evidence and private suggestions. | Build searchable cross-conversation retrieval, exact reply references, private drafts and reviewed Life Story publication. |
| Optional features | [WhatsApp import](components/WhatsAppImport.tsx) is a restricted administrator pilot. Existing photo analysis includes separate optional OCI Vision and Google landmark processing. | The wider Family Hub, interviews, adaptive ranking, playable discoveries and ongoing chat-to-story flow are prototype work. Preserve the import limit and separate photo permissions. |

## Phased delivery

Keep Phase 0C open alongside the combined milestone. Steve approved the [offline walkthrough](../docs/prototypes/famailink/index.html#connected) for local implementation. Pilot expansion and deployment require separate decisions.

### 0 · Establish a trustworthy baseline

- **Engineering** — Identify the deployed build, inventory pending diffs and isolate one candidate. Compare Home and Share counts for a direct reply, a group reply, a muted group and a removed member. Record the reproduction steps, actual responses and cause before fixing discrepancies.
- **QA and pilot coordinator** — Verify the [production validator](../scripts/validate-famailink-production.cjs) against current normal sign-in, signed-out redirects and access denials. Keep credentials and authentication behavior unchanged. Restore records and original media together in isolation. Check links, deletions and revoked permissions.
- **Exit** — Record the verified build, outstanding risks, restore evidence and privacy results. Resolve critical and high issues before widening the existing three-person pilot. Respect all existing invitation and delivery holds.

### 0A · Remove avoidable waits before adding new features

**Reproduction and cause.** Sign in, open Home, Share and Tree, then repeat on the same device. Separate the first visit to a fresh server instance from repeat visits. In an isolated database double, concurrent access loaders attempted 88 setup statements for 22 unique definitions, or 176 with the unused Tree status path. Share attempted another 19 on first use. Completion flags allowed concurrent initialization. These are code-path counts, not measured production latency. Repeat visits also fetched complete groups for a badge and repeated graph reads.

1. Move existing access, Share and notification setup SQL into a [manual deployment prerequisite](migrations/README.md). Validate existing objects before rollout. Never auto-create them during a request. Keep the same schema and credentials.
2. Eliminate unused Tree status, reuse identical graph reads within a render and return just a count for badge refreshes. Preserve permissions, unread rules, time zones and messages arriving during navigation. Keep optional work off the initial display path where safe.
3. Measure page data loading, connection wait and work separately. Keep browser timings on the device. Enable aggregate server diagnostics only for controlled testing. Never record family content, account keys, query strings or SQL.

**Exit** — Prove zero request-time setup on these paths with concurrent and repeat fixtures, verify badge parity and revocation, then run the release checks below. Before and after an approved rollout compare the same accounts, devices, data and network over Home → Share → Tree → Home. Record first visits separately, plus median and p95 across at least 20 warm repetitions per route. Aim for visible feedback within 100 ms and usable warm content within one second at p95. Investigate misses before expanding. Roll back the app revision if access, updates or responsiveness regress. Retain existing tables.

#### Phase 0A measurement procedure

**Production results · December 28, 2026.** Promoted `f34b9dc` to [Famailink](https://famailink-mvp.vercel.app/). The same disposable member, one relative and one group were used before and after promotion. Each run used fresh Chromium with a 390 × 844 viewport on the same computer and network, a normal sign-in, and live refresh enabled. Start on Home and click Share → Family Tree → Home 21 times. Measure from the tab click to the frame after the group, tree map or populated Home date appears. Wait 550 ms between transitions. Initial sign-in and the initial Home page load are excluded.

All values below are milliseconds. The first circuit is separate. For the remaining 20 circuits use the middle pair for the median and the 19th sorted sample for p95. The circuit total sums the three waits per circuit and excludes the pauses.

| Destination | First before → after | Median before → after | Median reduction | p95 before → after |
| --- | ---: | ---: | ---: | ---: |
| Home | 1166 → 1092 | 1148 → 1096.5 | 4% | 1231 → 1117 |
| Share | 3054 → 635 | 528 → 423.5 | 20% | 596 → 489 |
| Family Tree | 7773 → 1901 | 1645 → 1459 | 11% | 1774 → 1535 |
| Full circuit | 11993 → 3628 | 3336 → 2983 | 11% | 3491 → 3089 |

Across the two 63-transition runs, the browser observed 62 full Share inbox API responses before and 21 after. The second run used 42 count-only responses for the badge. These totals include refreshes. A single response can involve several database queries. The 95th percentile time to observe a pending tab in the browser was 13 ms before and 12 ms after.

Only Share met the one-second repeat p95 goal. Investigate the sequential family network and administration reads on Tree and the session-to-calendar request sequence on Home. Measure these stages separately before changing access checks. A single first visit cannot establish a server cold-start improvement. This sample does not cover large active inboxes, physical phones or cellular networks. Repeat on representative devices before closing Phase 0A.

- Inspect the browser Performance panel for `famailink.home.ready`, `famailink.conversations.ready` and `famailink.tree.ready`. Each entry measures a tab navigation until the destination component mounts, or until Home data renders. Record each duration before repeating that destination. These measurements exclude direct page loads, photo decoding and later background updates. Record visible feedback separately using the browser timeline.
- In a controlled deployment set `FAMAILINK_PERF=1` temporarily. Compare `famailink.performance` entries by operation. `elapsedMs` is server data preparation time. Home has separate session and data requests. `checkouts` counts connection attempts, `waitMs` includes pool initialization and checkout, `maxWaitMs` identifies the longest individual wait and `workMs` measures time inside connection callbacks. Concurrent calls overlap, so the sums can exceed elapsed time. These measurements do not isolate SQL execution time. Disable the flag after comparison.
- Validate the map without opening a profile, then open a permitted relative, a blocked relative and self. Switching relatives or closing a dialog must discard late responses. Browse Share before opening Add Group, then check retries, family-side filters and recipient validation. Check unread totals against the inbox when a message arrives and when membership changes. Keep live refresh enabled throughout.

### 0B · Keep repeat navigation under 500 ms

**Code and configuration issue.** On a repeat Home visit the session check precedes a second authenticated calendar request. The calendar also waits for independent database reads. Tree blocks the map on a longer chain of membership, invitation and administration queries. Phase 0A ran in Virginia with Oracle in Phoenix. The separate contribution of region placement to latency is unmeasured.

1. Test a single San Francisco function region closer to Oracle and larger fetch buffers only for narrow graph queries. Keep connection limits unchanged. Validate the production build and measure the full circuit again in a controlled deployment.
2. Read the authorized calendar during the Home navigation request using a temporary date-only hint. Keep date validation, direct-entry fallback and explicit refresh after a write. Batch independent calendar lookups. Render the Tree once live permissions and graph data are ready and deliver the membership controls separately. Keep all authorization on the server.
3. Run privacy and request-count regressions in the standard suite. For every release, run the [deployed navigation check](README.md#navigation-performance) on a controlled signed-in fixture. Keep one first circuit separate and at least 20 repeat visits per destination. Measure actual content readiness including the first group, usable map and populated Home. Continue checking pending feedback within 100 ms. Record only numeric timings, fixed screen names and aggregate errors.

**Exit** — Each repeat median and p95 must be below 500 ms. Report any increase against the reviewed baseline to Steve with the route, before and after values, sample size and likely cause. Recheck noise with another matched run and agree on a resolution before accepting a regression or changing a baseline. Never count a spinner as ready. Test two accounts, a revoked grant, blocked relatives, failed requests, timezone changes, physical devices and a larger family. A passing local suite cannot establish deployed speed. Retain the last stable build for rollback.

**Production results · December 28, 2026.** Deployed `aaeb7c8` to [Famailink](https://famailink-mvp.vercel.app/). Repeated Phase 0A just before switching deployments, then signed into Phase 0B with the same disposable account in a fresh browser context. Each run used touch Chromium at 390 × 844 in America/Denver with two test profiles and one group. After login and initial Home load, tap Share → Family Tree → Home with a 550 ms pause after each visit. Measure through the frame after the first inbox group, map or Home date appears. Exclude pauses and report the first circuit separately.

All times are milliseconds. Each pair shows median / p95 over 20 repeat circuits. The reduction compares medians with the original Phase 0A results.

| Destination | Original 0A | Matched 0A | Live 0B | Reduction | First 0B | Slowest repeat 0B |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 1096.5 / 1117 | 1096 / 1154 | 351.5 / 357 | 68% | 373 | 364 |
| Share | 423.5 / 489 | 408 / 460 | 353.5 / 359 | 17% | 377 | 366 |
| Family Tree | 1459 / 1535 | 1385 / 1417 | 348 / 354 | 76% | 644 | 356 |
| Full circuit | 2983 / 3089 | 2891 / 2990 | 1041 / 1065 | 65% | 1394 | 1075 |

All 60 repeat visits passed. Family Tree exceeded 500 ms on first entry. Phase 0A Home p95 rose by 37 ms on retest with unchanged code. Phase 0B improved all six metrics against both comparisons. Pending feedback p95 fell from 13 to 7 ms in the paired runs. Browser requests to `/api/home` fell from 22 to 1, including initial load. The calendar still loads on the server. The region and query changes shipped together, so the benchmark cannot separate their effects.

The live checks passed for the inbox count, recipient list, group picker, permitted relative and four signed-out requests. No browser or API errors occurred during navigation.

**Implementation and production benchmark complete.** Steve approved the Live 0B column above as the [release baseline](scripts/navigation-budget.mjs) on December 28, 2026. Flag any increase in a screen’s median or p95, even below 500 ms. Physical phones on Wi-Fi and cellular and larger active families remain separate [open validation tasks](../TODO.md#active), along with the remaining access and recovery checks.

### Connected family experience

**December 28, 2026.** Steve approved release using existing records. Keep the photo and discussion in Share. Check both memberships, blocks, deleted sources, direct threads and import exclusions on each lookup. Defer Life Stories and AI, including new storage.

Use the independent c9112e9 reference application and the separately verified pre-change working copy for comparisons. Neither contains production credentials or a family database. A source archive does not satisfy the Phase 0C recovery exercise.

#### Connected release results

December 28, 2026. Deployed `ad843b0` with the existing schema. Times are milliseconds from the unchanged navigation runner. Each pair shows the median and p95 over 20 repeat visits per destination.

| Screen | Approved Phase 0B | Same-day 0B control | Staged | Live | First live | Slowest live repeat |
| --- | --- | --- | --- | --- | --- | --- |
| Home | 351.5 / 357 | 352.5 / 369 | 355.5 / 367 | 355.5 / 374 | 352 | 388 |
| Share | 353.5 / 359 | 340 / 356 | 340 / 355 | 340 / 356 | 678 | 357 |
| Family Tree | 348 / 354 | 338.5 / 356 | 338 / 354 | 338 / 355 | 898 | 356 |

No navigation errors or feedback misses. Slowest initial feedback was 48 ms on production. Home exceeded the approved median by 4 ms and p95 by 17 ms. Tree exceeded the approved p95 by 1 ms. The same-day control used the previous immutable deployment and the same disposable fixture shape and Chromium settings. It also triggered Home and Tree warnings. Home was 3 ms slower at the median and 5 ms slower at p95 versus that control. Staging and control used protected URLs and live used the public domain. These runs cannot isolate network variation from the new unread query. Keep the baseline and profile that query before considering additional changes. Physical phone and large family work remains open.

**One development cycle, four testable checkpoints.** Previously the plan stopped at sending a message and treated memory retrieval as a later project. Designing these together lets us test whether a reply can still be found after later messages, while keeping the original audience intact. Existing phase IDs remain for traceability.

| Checkpoint | Member experience | Evidence before integration |
| --- | --- | --- |
| 1A · Eligible activity | See who is waiting and where the reply goes. | Match Home and Share across direct, group, muted, blocked, duplicate and withdrawn messages. Distinguish messages from conversations. |
| 1B · One Home card | Open the right thread or advance without marking it read. Dates come before optional prompts. | Check swipe, keyboard, unread counts, failed refresh, calendar and a new arrival while composing. |
| 1C · Respond | Reply privately or review the group audience before sending. Return to the next Home priority. | Prove recipient, cancellation, draft recovery, retry without duplication, stale permission denial and two-device read state. |
| 2. Recover the original | Search by a word in a reply and follow its exact link. | Verify attribution, older replies, blocks and revocation. |

**Review scenario.** Reply to Emma privately. Ask who took the canoe photo in Family album. Rose’s scripted reply supplies the recollection. Check the dates on Home, then search Memories for “anniversary” and open the original photo reply. Remove access and verify that search and old links no longer return it.

**Release gate.** Compare all three destinations against the approved Phase 0B values and flag any slower median or p95. Require both below 500 ms and feedback within 100 ms. Verify access on a deployed fixture with multiple accounts. Restore the Phase 0B app for a full rollback without deleting conversations. Resolve any disclosure, failed restore or delivery defect before expanding the pilot.

#### 1A–1C · Home and Share details

1. **Read before writing.** Build a small server-side summary from existing authorized Share queries and `GET /api/home`. Include a stable destination, audience type, permitted display label, unread count, last activity and dates. Keep message bodies and attachment URLs out of the ranking input. Batch reads and reuse refresh signals. Start with no schema change.
2. **Resolve a count mismatch.** The app badge sums unread messages. The prototype counts unread conversations. For example, three messages in one conversation produce one card. Label each count explicitly and use the same eligibility rules. If the destination cannot be verified, open Share instead of guessing from group size.
3. **Ship the read-only card first.** Keep the full schedule and existing navigation reachable. Use the existing circle and conversation links. Mark read through Share only after the authorized conversation opens. Handle new arrivals, offline retry, empty state, keyboard access, swipe and reduced motion.
4. **Then add composing.** Reuse the reviewed local messaging changes. Show the exact recipient or group and confirm before a group send. Preserve drafts after failure. On an uncertain response reconcile the existing send before retrying. Do not create duplicate conversations, posts or alerts.
5. **Preserve date rules.** Keep viewer-local calendar days and venue-local event times. A birthday needs a subscription and permission for personal details. An anniversary appears once when at least one spouse is followed and both allow those details. Recheck eligibility for any contact button.

**Exit** — With learning disabled and with a strong game preference, prove the same order for an unread direct message, group message, dinner, birthday and anniversary. Swiping changes no unread state. Removing access clears the corresponding card, count and deep link. Verify cancellation, expired sessions, two-device read reconciliation and a message arriving mid-reply. Roll back to the existing Home board without undoing messages.

#### 2. Searchable Memories

Find a group photo and its original comment by name, place, date or words in the conversation. Check exact links and suppress removed sources, blocked authors and private discussions. No independent narrative, publication or history index is part of this release.

### 3 · Introduce interests, More and private interviews

- Offer skippable interests before invitations. Trial the proposed Home, Share, Memories, Family Tree and More navigation following design review. Keep the existing welcome, replay and account recovery paths.
- Introduce one relevant destination at a time. Cooking opens Recipes, Planning opens the calendar, History and Photography introduce Family Detective, and writing opens My Life Story. Reuse calendar and profile photo capabilities before adding new storage. Keep WhatsApp access limited to authorized pilot users. Never imply ordinary members can import.
- Begin with a reviewed question library and fixed trial visits on days 1, 7, 14, 21 and 30. The first visit sets interests. Later visits offer a private answer, an optional note and a separate draft action. Provide Edit, Delete, Later, Skip and Pause. Keep the prototype’s time selector out of production.
- Keep interests private until the member adds one to their profile. Use existing personal-detail rules, individual exceptions, blocks and mutual eligibility before showing a cousin match. An interview answer does not grant sharing permission.

**Exit** — Skipping still gives a functioning Home. Two eligible cousins see the same permitted interest. Neither sees the other’s private notes. Revocation removes the match. Changing a preference updates the suggested destination without moving communications or dates.

### 4 · Pilot optional on-device learning and one game

- Compare the fixed experience with a small, explainable model. Offer For you, Reflect, Connect and Play. A permitted photo can invite a private recollection, a reply in the original group or a short quiz. Start with one game based on confirmed facts. Where the answer is uncertain, ask an open question.
- Only after opt-in, learn broad preferences on the member’s device. Start with temporary state. Before persisting anything, review shared-device isolation, reset, expiration and sign-out. Keep the non-personalized path available without a feature penalty.
- Trial the prototype’s pacing rule. Two deliberate choices can make a question eligible on the next visit. Lighter activity leaves more space. Skip adds a break, Later requests another visit, and Pause wins. These are hypotheses. Compare against fixed timing before adopting them.

**Exit** — Verify no preference data leaves the device, including via diagnostics. Change and reset the ranking. Run the month with no activity, repeated skips and frequent replies. Compare voluntary family contributions and returns against the fixed experience. Withdraw learning if it reduces trust or interferes with communication.

### 5 · Evaluate generation and paid expansion separately

- Start by generating generic questions from fictional examples in batches, reviewing them once and selecting from that library locally. Consider live generation only if it demonstrably improves on this approach. Require a separate provider, consent and cost review. On failure or budget exhaustion use the library.
- Before a paid pilot, verify independent family creation, separation, recovery, export, departure and billing. A sponsor pays for service without receiving extra access. Keep privacy controls and an ad-free experience at every tier. Paid expansion does not depend on live AI.

**Exit** — Review the [existing commercial pilot targets](PRODUCT-STRATEGY.md#proposed-targets-for-the-larger-pilot). For 20 families, test whether at least 12 return to contribute in days 22–30, 12 have three contributors and six actually purchase. Report counts, dropouts and trust concerns. These are proposed thresholds, not market evidence.

## Privacy and AI operating rules

**Keep family access, preference learning and content analysis separate.** Share already needs read state for delivery and unread counts. That operational state does not give a recommendation system permission to inspect correspondence. A member who declines learning can still send, receive, search, answer and save memories.

| Optional signal | Proposed treatment after opt-in |
| --- | --- |
| Open a story or feature | Weak positive evidence for a broad category. Opening cannot establish that a person read or enjoyed it. |
| Complete a suggested activity, voluntarily reply or save | Stronger evidence for that activity type. Count successful completion once. Exclude ordinary private correspondence and required family actions. |
| Next, swipe, inactivity or time on screen | No inference. People get interrupted. |
| Skip a question, choose Less like this, pause | Adjust invitation timing or category weight. Honor explicit exclusions immediately. Never suppress a relative’s message. |

The prototype keeps temporary path signals and uses a simple statistical estimate. The proposed pilot should keep only rolling category totals per signed-in account on that device. Start with a 30-day expiry for learned totals. Clear them on opt-out, reset, sign-out or account switch. Explain that devices may differ. Keep explicit saved stories and sharing settings independent of a learning reset.

Do not store message text, names, relationships, contact identifiers, photo contents, precise reading times or a browsing history in the preference model. Do not label members as private, antisocial or disengaged. Keep **Why this?**, manual paths and reset available. No ads, sale of family information, sponsored rankings or third-party behavioral tracking.

**External processing needs its own decision.** Existing [photo analysis](components/PhotoMemories.tsx) and [landmark requests](lib/media/landmarks.server.ts) have a separate purpose and budget. Verify the actual provider settings and data flow before publishing a privacy claim. Home personalization should send no family content to a model provider. A future user-requested content analysis needs a separate review of contributor rights, disclosure, consent, retention, deletion and withdrawal. Do not assume a group member can authorize processing everyone’s words.

For example, [OpenAI’s API data controls](https://developers.openai.com/api/docs/guides/your-data/) describe default exclusion from training unless the customer opts in. Abuse monitoring may still retain customer content for up to 30 days by default, with legal exceptions. Additional retention controls require approval. Check the actual endpoint, account terms and logging before enabling any provider.

## Monthly cost model

**Recommended starting spend for Home ranking is $0 in model API charges.** Use the device for ranking and pacing. Measure engineering, QA, support, delivery, media, storage and current vision costs separately. No billing data was reviewed, so these estimates cannot establish total cost per member or a subscription price.

For an optional text-generation comparison, the [OpenAI standard short-context rates](https://developers.openai.com/api/docs/pricing/) checked for this plan list GPT-6 Luna at $0.10 per million input tokens and $0.50 per million output tokens. This is a benchmark, not a vendor decision. Reprice before procurement.

Assume a 30-day month, 1,000 billed input tokens and 200 billed output tokens per request. One request costs (1,000 × $0.10 + 200 × $0.50) ÷ 1,000,000 = **$0.0002**.

| Scenario | Requests per active member per month | Per member | 1,000 active members | 10,000 | 100,000 |
| --- | ---: | ---: | ---: | ---: | ---: |
| On-device ranking | 0 | $0 | $0 | $0 | $0 |
| One generation daily | 30 | $0.006 | $6 | $60 | $600 |
| Five daily | 150 | $0.030 | $30 | $300 | $3,000 |
| Ten daily | 300 | $0.060 | $60 | $600 | $6,000 |

The table assumes every active member uses the stated volume. For partial adoption multiply the total by the participating fraction. Include actual billed tokens, retries and failed attempts when reconciling invoices. Images, speech, additional tools and infrastructure are outside the example.

**Planning allowance if generation is approved** — Reserve $0.05–$0.10 per monthly active member for optional AI services during a pilot. At 10,000 active members that is $500–$1,000 per month. This is a planning range, not expected spend. Choose one approved monthly ceiling before enabling requests. Use a server-side budget reservation, per-member limits, an alert at 80% and a hard stop at 100%. If accounting is unavailable, use reviewed prompts. Never interrupt Share or the calendar. Record aggregate usage and cost without prompts or family content.

## Release checks and first work queue

| Work item | Responsible role | Evidence required |
| --- | --- | --- |
| 0. Compare deployed, committed and pending Home behavior | Engineering | Revision, isolated diff, existing test results and pilot risks |
| 0A. Remove avoidable navigation waits | Engineering | Schema preflight, query counts, badge parity, cold and warm timing comparison |
| 0B. Establish a 500 ms repeat navigation budget | Engineering | Privacy tests, deployed samples and per-screen regression report |
| 0C. Exercise real device and recovery paths using approved test accounts | QA and pilot coordinator | Permission matrix, restore record and private sign-in checks |
| 1A. Specify the eligible conversation summary and ordering | Engineering | Fixtures for direct, group, muted, blocked, withdrawn, duplicate and stale activity |
| 1B. Integrate one read-only card and shortcuts | Product and engineering | Desktop, keyboard, iPhone and Android walkthroughs, including a failed or late refresh |
| 1C. Reuse the verified composer and pilot the complete return journey | Engineering and QA | Correct recipient, retry without duplication, read-state reconciliation and rollback demonstrated |
| 2. Search and reopen a memory | Product, engineering and QA | Original source, attribution, denial after removal and no extra read receipt |

For every code phase, run `npm run lint --prefix famailink`, `npm test --prefix famailink`, `npx --no-install tsc --noEmit` from inside `famailink` for the type check, and `npm run build --prefix famailink` from the repository root. Extend existing Home, Share, privacy, media and notification tests. Validate in an authorized deployed test environment with controlled accounts. Verify a release after deployment through the reviewed production validation procedure. Local viewport tests alone cannot approve a release.

**Stop expansion on any unauthorized disclosure.** Disable the affected feature, preserve minimal diagnostic evidence, fix the cause and repeat the access tests. Gate the three-person round on consent, working recovery and restore evidence. Before widening it, require all eight essential tasks and privacy checks to pass, zero open critical or high issues, average ease, reliability and privacy confidence each at least 4/5 and Steve’s approval.

Use aggregate pilot outcomes with participant consent. Measure successful replies, correct recipients, voluntary contributions, retrieval of an attributed memory, privacy mistakes and interview dismissals. Record denominators and failures. Avoid collecting raw family interactions for analytics.

The local review materials are `docs/famailink-pilot.md` and `docs/prototypes/famailink/README.md`. They are in an ignored directory, so this plan includes the essential delivery and safety criteria. Record approved design changes and release notes in the same release cycle as any future code change.
