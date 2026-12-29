# Famailink Release 1A

December 29, 2026 · Home and Share

## What to try

1. Open [Home](https://famailink-mvp.vercel.app/) with a new group photo or reply. Hide the preview, then show it again. Open Plan and select a birthday. The name and available age are in the date cell. Tap the relationship to trace the connection.
2. In [Share](https://famailink-mvp.vercel.app/conversations), send two private messages to the same relative. Check the private shortcut and earlier chats. Choose a named group, then Add members to select a larger audience for future messages.
3. Select part of a multi-paragraph message and branch it. Return to the parent and check the link beside that paragraph. Use Reply and Media, then reopen the topic. The attachment refers back to the original. New topic starts independently.
4. In [tutorial settings](https://famailink-mvp.vercel.app/administration?section=tutorials), reset a single feature. No tutorial lessons have been written for this release.

## Findings and decisions

These were code and interface gaps. No family data was repaired or reclassified.

| Reproduction | Cause in Release 1 | Release 1A behavior and assumptions |
| --- | --- | --- |
| Open Home after a text follows a photo | The teaser query required a photo comment at the exact time of the latest activity. | Show the newest eligible photo or reply in the topic at or before that activity. The excerpt can be older than the newest message. The Hide preview preference is per viewer on this device. Direct chats show no private text. |
| Tap Plan | The deck displayed a second calendar invitation. | The banner and Plan both open the existing 30-day calendar immediately. The heading sits beside the section icons. Use the calendar header to switch sections while retaining normal scrolling through dates. |
| Open Share and look for a private conversation | The inbox projected group membership alone. | Expose a direct shortcut only for a marked active private chat with exactly the current pair. Preserve access to older topics. Two people alone do not make a chat private. |
| Start another private message | The reviewed send path always inserted a topic. | Continue the newest eligible private conversation under the group lock. A retry returns the prior result without notifying twice. Old histories stay separate. |
| Expand a group | The access panel allowed owner removal. Adding readers to old messages would change the audience. | Reject removal at the API and in the membership writer. Keep voluntary leave, transfer and mute. Lock the existing readers in the expanded picker and reuse an exact audience or create one for future messages. |
| Branch one paragraph | Selection assumed one text node and all links appeared at the bottom. | Keep original UTF-16 offsets as the message is laid out in paragraphs. Place the link after the paragraph where the selected passage starts. Keep whole-message links below the message. |
| Attach a photo to a reply | Uploads created posts, while text replies used comments. The composer disabled media. | A signed upload carries the source ID and an audience digest. Publication verifies the audience and source. The nullable link carries no copied message or additional permission. Multi-file sends keep a reference per file. |
| Inspect the navigation counts | Only Home and Share had counts. | Memories counts up to 200 recent eligible photo posts with replies from other people after their replies are read in Share. A visible reply in Memories records that photo version on this device. Family Tree counts authorized requests for review or objection. It does not count all profile edits. Counts load after navigation and may be absent if unavailable. |
| Open tutorial settings | Legacy tours and per-feature progress coexisted. | One panel controls individual features. A completed action retires only the relevant feature. |

## Performance investigation

The first protected benchmark completed with 47 request errors. Share median and p95 were 349.5 and 353 ms. Family Tree reached 753 and 839 ms. Home reached 1,106 and 1,154 ms. Server logs showed failed Oracle handshakes on the background conversation activity route. Each brief page visit was opening a new activity stream alongside the foreground read. Oracle session capacity was unavailable to the application account. The evidence identifies failed connection establishment, but does not establish the database service's underlying cause.

The revised client waits 1.2 seconds before opening a stream and cancels the timer on departure. The initial authorized page query still runs immediately. The first token catches intervening changes. Device push and online or visibility recovery continue to refresh without waiting for that timer. Optional badge reads wait 1.65 seconds. This reduces connection churn on short visits. The tradeoff is a brief delay on the first background update. No change to authentication, database capacity, permission checks, test timing or thresholds.

The next protected run completed with zero request or browser errors and no feedback delays over 100 ms. Median and p95 in milliseconds were Home 356 / 522, Share 339 / 353 and Family Tree 339 / 490. The Home tail still exceeded the budget by 22 ms. First visits were 540, 499 and 1,250 ms respectively. The release proceeded under Steve’s instruction to report performance misses after attempting mitigation.

## Deployment

Vercel initially promoted `dpl_pRQ9Amn2xayyrev8astuKbEcHCLi` to [Famailink](https://famailink-mvp.vercel.app/). Lint, type checks, the production build and all 358 tests passed. The migration was verified against Oracle with the column nullable, foreign key enabled and index valid.

Two live interaction runs and the first live benchmark stopped during Share navigation or branching. These incomplete runs are excluded from the measurements. Cleanup removed 19, 31 and 8 rows respectively. Production logs showed recoverable NJS-500 and NJS-521 errors during Oracle connection creation for Share, group lists and live updates. The existing checkout could retry only once after 200 ms. The follow-up allows up to two retries with staggered delays of 200–299 ms and 600–699 ms, limited to those recoverable errors before application work begins. Queue timeouts, authentication errors and SQL work are never retried by this code. Connection limits and wallet handling are unchanged. This mitigates short disruptions and cannot guarantee availability during an Oracle outage.

The first isolated interaction check verified the protected app and found a missing storage location in the cleanup runner. Using the existing storage configuration, the runner deleted the test thumbnail and original, verified both were absent and removed all 41 fixture rows. No real family accounts were used. Both protected timing runs removed all eight rows each.

### Follow-up deployment

The production alias was checked against `dpl_9QVFV3jaBTHoikNWbnUGN4euYVmu` after promotion. Its application subtree is `e00c9d08b5840af6097b218b4157cf3cb8b85bf0`. The final build, type checks, lint and 359 tests passed, including simulated double connection interruption and single execution of the action.

The protected follow-up passed access, Home gestures, calendar, 320 / 390 / 1,280 px layout, branch placement, source return, Undo, stale audience, author editing, owner removal denial, independent tutorial progress, direct-message reuse and retry, attachment publication, image rendering and hiding. A further Oracle failure opening the topic from the photo interrupted that interaction run. Both objects and all 41 synthetic rows were cleaned up. The separate benchmark completed with zero reported browser or request errors. Median and p95 were Home 565 / 1,208, Share 344 / 357, Family Tree 570.5 / 802 ms. First visits were 1,222, 418 and 1,202 ms respectively. The browser benchmark measures tab navigation, not time to open a specific topic or refresh a badge.

### Live interaction checks

The live signed-in checks passed anonymous denials, birthday and connection detail, swipe and return, refresh, desktop and simulated phone widths, manual branches, paragraph links, recipient mismatch rejection, edits, Enter, confirmed Undo, tutorial reset, removal denial, exact recipient reuse and private chat continuation. Oracle interrupted the upload preparation step with a connection error. The run cleaned up 38 synthetic rows. An isolated production rerun of the media path passed upload, linked reply, retry, image rendering, preview hiding and navigation to the message. The Memories counter appeared after the Share read and cleared when the reply became visible in Memories. Cleanup verified the objects were gone and removed all 22 rows. The checks establish feature behavior across separate runs. Connection reliability remains open. No live family request was generated to test a positive Tree badge.

## Final production benchmark

Use the signed-in Chromium benchmark on a 390 × 844 touch viewport, America/Denver, with a disposable account, one relative and one group. The first production run on this build stopped on Home in circuit three. The next run included browser request diagnostics and completed all 60 repeat visits. Both runs removed their eight fixture rows. The completed run reported zero browser or request errors and zero feedback delays over 100 ms. All values below are milliseconds.

| Screen | First | Phase 0B median | Live median | Change | Phase 0B p95 | Live p95 | Change | Under 500 ms for both |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Home | 777 | 351.5 | 676 | +324.5 | 357 | 723 | +366 | No |
| Share | 429 | 353.5 | 339 | −14.5 | 359 | 358 | −1 | Yes |
| Family Tree | 1,005 | 348 | 662 | +314 | 354 | 703 | +349 | No |

Retain Phase 0B as the baseline. Connection failures are confirmed. The relative contributions of server processing, Oracle connection time and browser network latency to the slower completed visits have not been isolated. Compare route timing, Oracle checkout and query duration under the same load before changing the data model, connection limits or rendering strategy.

## Scope and recovery

The approved navigation order still ends with Coming. AI, forwarding to other audiences, Life Stories, new games, recipes, notification alerts and additional calendar features remain outside this release. Real phone keyboards, device gestures and large family workloads remain follow-ups.

The former production deployment is `dpl_DaR8HtrqSDU3nExx5f5qRKMtoQUD`. Keep the additive column and index during rollback. The older app can display the media post but will omit the reply link, and it still permits owner removal. Prefer a forward fix for access controls. Production schema details are in [Data Schema](data-schema.md).
