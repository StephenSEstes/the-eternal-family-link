# Famailink Release 1

## What to try

1. Open [Home](https://famailink-mvp.vercel.app/). Check birthdays in the banner, then open the calendar. Select a name, expand the relationship and check the available message action.
2. Swipe up and down on a card. Swipe left to enter the conversation and right to return. Pull down on the first For you card, or advance past Play, to refresh. Moving through cards alone should never mark the conversation read.
3. In [Share](https://famailink-mvp.vercel.app/conversations), open an ordinary family topic. Choose **Branch topic**, select a passage or keep the whole message, give it a name and select related replies. A new message can start the branch when there are no existing replies.
4. Follow **From** to the source. Reply again to try automatic routing. **Undo branch** previews how many messages will return. Cancel first, then confirm after another family member has replied. The original topic should contain every message in order.
5. Try the smile button to insert emoji or caption a photo from your device. Check the attachment preview before sending. Use **Edit / Delete** on your own messages.

## Implementation choices made during the build

| Area | Decision and consequence |
| --- | --- |
| Calendar | Birthdays take priority. The banner uses seven days for immediate family and two days for other relatives. The full 30-day calendar remains available. A timed event has a start time and no end field, so it leaves the banner after its listed time. An all-day event stays through the day. No event alerts or reminder settings. |
| Read state | Share read receipts remain on the server. Home remembers return positions during an in-app visit and checks current access before reopening a read topic. A full document reload can reset that position. Calendar reviews and tutorial switches are scoped to this account and browser. Other devices have independent progress. |
| Home | Home and Share badges use actual calendar and inbox activity. No counts were invented for Tree or Memories. Direct messages hide the text and subject. A group photo excerpt requires a matching permitted photo reply. Other cards use the built-in illustration or an authorized birthday picture. |
| Tutorial | Completing one supported task retires that feature independently. The controls in Settings → Tutorials can pause or reset guidance. The earlier guided tour remains available. No new lesson content, activity analytics or AI. |
| Share | A branch requires the same active audience in an ordinary group topic. No branching from private chats or the imported WhatsApp pilot. Replies can be selected separately. Moving a whole post also moves its attached discussion. Connected topics must be merged before using the ordinary delete-topic action. |
| Source edits and Undo | Passage links use text positions. After editing the source the link returns to the message without highlighting stale words. Undo rechecks membership and the count before closing the branch. Nested branches reconnect to the restored topic. |
| Media | The smile menu offers common emoji alongside the device keyboard. Meme creation uses a local photo and caption, then the existing attachment upload. No external GIF or meme service receives family content. |
| Later work | Play is a destination for the planned games. The game library, AI assistance, cross-group resharing approvals, expanded calendar, new profiles and Life Stories are outside this release. |

## Verification

The migration added two reference tables and two indexes. Oracle reported all four objects valid. No family messages or photos were copied or backfilled. Automated tests used isolated data. Deployed checks used temporary accounts and synthetic conversations. Actual family chats were not used for testing.

Physical devices and larger family groups remain separate validation tasks. Browser automation does not establish hardware keyboard, camera picker or network behavior on a physical phone.

Lint, TypeScript, the production build and 356 automated tests passed. The final candidate passed signed-out denials, viewer mismatch, rejected audience changes, unauthorized edits, transactional rollback, nonconsecutive moves, Enter, later replies, stale confirmation and Undo. Browser checks covered 320, 390 and 1280 pixel widths, the birthday modal, gestures, the original topic link, emoji insertion and tutorial reset.

## Navigation measurements

The signed-in Chromium benchmark used the same one-relative, one-group fixture for each 390 × 844 run. Values are in milliseconds. Each pair gives median / p95 for 20 repeat visits per screen. The budget is under 500 ms for both. First visits are separate.

| Screen | Phase 0B | Pre-release control | Staged candidate | First staged visit |
| --- | ---: | ---: | ---: | ---: |
| Home | 351.5 / 357 | 342 / 414 | 353 / 358 | 354 |
| Share | 353.5 / 359 | 348.5 / 362 | 351.5 / 360 | 438 |
| Family Tree | 348 / 354 | 341.5 / 354 | 338.5 / 384 | 1,114 |

Two earlier staging runs were incomplete on the first Share and Tree circuits. Separate interaction checks also timed out on initial Home or transitions. A standalone process took 35.7 seconds to start and obtain an Oracle connection. Another attempt reported a connection drop. Once connected, three simple queries took 44–67 ms apiece. Database session capacity could not be inspected with the application account. The complete candidate run followed separating the workloads and recorded zero browser/request errors or feedback delays over 100 ms. The cause of the slow starts remains unconfirmed. The Phase 0B baseline is unchanged.
