# Famailink

This is the clean Famailink MVP app track.

See [Product assessment and priorities](PRODUCT-STRATEGY.md) for Famailink's private, ad-free approach to building family histories from everyday conversations and photos, the Kunbaa comparison and the proposed order of work.

Use the [phased implementation plan](IMPLEMENTATION-PLAN.md) for the app and prototype comparison, Home priority rules, delivery milestones, privacy safeguards, AI cost scenarios and pilot checks.

## Connected family experience

Home prioritizes unread chats and family dates. Memories searches original group photo replies in Share. It needs no new storage, feature flag or AI provider. The Life Stories proposal is deferred.

## Photo sharing and recognition

Before serving the photo editor apply `migrations/2026-12-30-photo-sharing.sql`. New library uploads use the uploader's live Photos and videos rule. Older uploads stay with the owner until shared. Share photos, topic collections, bookmarks and source replies continue to require source membership. Collections store references. Changes to shared context leave individual photo details intact.

Share's Analyze photo action can reuse confirmed measurements from the same topic. A saved face record is protected with the same dedicated key and bound to its topic, file, name and placement. Measurements never grant access to an image.

## Remembering faces in private photos

Set `FAMAILINK_PRIVATE_FACE_KEY` in server secrets before enabling this feature. Use a dedicated, randomly generated 32-byte key encoded as standard padded base64. Keep it stable across releases using the same database. Use isolated test secrets and data for validation. Never commit it, send it to the browser, log it or reuse a session or wallet key. Without a valid key, new reviews keep request-only matching. Existing encrypted tags survive ordinary edits. A different key cannot read past records. Plan a controlled re-encryption before replacing a key.

The explicit **Find faces and remember confirmed names** action compares a library photo with the owner's other visible confirmed tags. It can also process up to three earlier tagged photos without measurements per request, within the existing budget. This can update older records even if the current photo is later canceled. A face without an unambiguous detection stays manually tagged. Reopen that photo to retry. Saving a confirmed name keeps its encrypted SFace data with that tag. Remove the name and save to remove its data on this photo. Changing a name without fresh detection clears the old reference. Upload alone never runs recognition.

On a disposable account, confirm a person in one photo and check another distinct photo in the other private entry point. Confirm that repeated checks no longer spend Vision operations on processed references. Check nonmatches, competing faces, newly hidden relatives, a second owner, a conversation photo and tag removal. Verify no plaintext measurements or stored ciphertext in read responses. Use an isolated test database for removal and key-loss tests.

## Navigation performance

Run `npm test` for every change. The suite checks the authenticated Home request path, date fallback, batched calendar reads, graph fetch sizes, deferred membership, current access rules, readiness thresholds and regression reporting. It runs without live account credentials. For local virtual passkey coverage set the existing `FAMAILINK_TEST_PLAYWRIGHT` and optional `FAMAILINK_TEST_CHROMIUM` variables.

For every authorized release, run `npm run test:navigation` from this directory against the deployed candidate and again after promotion. `npm run test:release` runs lint, types, tests, build and the deployed check in sequence. It does not deploy. Verify the deployed revision separately before interpreting timings. Use an isolated test member with a relative and one group, the same network, a fresh browser context and the same approved fixture on both revisions. Never use another member’s sign-in. Keep credentials in the test process environment only.

| Test setting | Value |
| --- | --- |
| `FAMAILINK_PERF_ORIGIN` | `https://famailink-mvp.vercel.app` or the approved Famailink project’s accessible HTTPS deployment origin, without a trailing slash |
| `FAMAILINK_PERF_USER` and `FAMAILINK_PERF_PASSWORD` | Dedicated disposable test credentials for that deployment |
| `FAMAILINK_TEST_PLAYWRIGHT` | Absolute path to a supported Playwright or playwright-core installation with Chromium |
| `FAMAILINK_TEST_CHROMIUM` | Optional absolute Chromium executable path |

Use FAMAILINK_CHAT_USER and FAMAILINK_CHAT_PASSWORD for a separate disposable member with exactly one direct conversation, one relative and at least one visible text message. Opening it may mark messages read. Never use real family accounts. The runner sends no messages and takes no screenshots.

The runner performs normal password sign-in and first visits Home, Share and Tree with the original fixture. It then signs into the separate chat fixture and measures tapping the inbox row, finding an existing person in New conversation, and pressing Continue. Opening requires a visible message paragraph. Recipient readiness requires a selectable person. Each measurement starts on click and excludes time spent choosing the recipient. Report the new timings separately until a baseline is reviewed. It uses a touch-enabled 390 × 844 Chromium viewport and America/Denver time. It waits for visible screen content and an additional animation frame. It measures one first circuit and 20 repeat circuits, with 550 ms between tab changes. Review physical phones and larger families separately. A protected URL that redirects to sign-in or lacks authorized access is an incomplete check.

Exit code 0 means all budgets and regression checks passed. Code 1 means a delay, regression or browser/API error requires review. Code 2 means the check was incomplete. Missing data never counts as a pass. Report each affected screen to Steve, including the prior and current median, p95, sample size, and initial feedback misses. Repeat under matched conditions to separate noise from a reproducible change. The [reviewed reference](scripts/navigation-budget.mjs) comes from [Phase 0B](IMPLEMENTATION-PLAN.md#0b--keep-repeat-navigation-under-500-ms), deployed as `aaeb7c8`. Update it only after reviewing a measured release with Steve. Never automatically relax the budget.

## Landmark comparison

Photo Memories uses the public-domain [Wikidata Gazetteer](https://github.com/Wikidata-Gazetteer/wikidata-gazetteer). The bundled 2018 snapshot contains 104,674 selected sites with English articles. Coverage and names can be incomplete or outdated. To rebuild, download the [source archive](https://s3.amazonaws.com/firstdraftgis/wikidata-gazetteer.tsv.zip), verify the SHA256 in the script and run `python lib/media/build-landmarks.py path/to/wikidata-gazetteer.tsv.zip` from this directory. Only the compressed index ships with the analysis route.

Search within 750 m of photo GPS, falling back to a visual prediction’s location when GPS is missing. Only camera distances are displayed, rounded to 10 m. Keep up to eight nearest alternatives, eight family matches and five visual results before deduplication. The reviewer can expand the initial five. Count each enabled source once and break ties by family evidence, visual evidence and then proximity. Family matching uses normalized names, with a specific alias for the round library in Radcliffe Square. It does not interpret arbitrary descriptions. No location, family text or photo goes to a new provider.

Reference photos are served locally. Each resized WebP keeps the license of its original. See the credits in the comparison view.

- [Radcliffe Camera on Radcliffe Square](https://commons.wikimedia.org/wiki/File:Radcliffe_Camera_on_Radcliffe_Square.jpg) by APK, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Sheldonian Theatre, Oxford](https://commons.wikimedia.org/wiki/File:Sheldonian_Theatre,_Oxford.jpg) by Dmitry Djouce, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- [St Mary’s Church, Radcliffe Square, Oxford](https://commons.wikimedia.org/wiki/File:St_Mary%27s_Church,_Radcliffe_Sq,_Oxford,_UK_-_Diliff.jpg) by DAVID ILIFF, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

## WhatsApp import pilot

One Famailink administrator can publish **one conversation across the entire pilot database**. Archiving it does not reopen the slot. This is a snapshot. There is no ongoing sync, reply reconstruction or reaction history.

1. Export a single WhatsApp group chat on the phone. Choose to include media if needed. Keep the original export private.
2. Tap your initials in the upper right and choose **Settings → Import from WhatsApp**. Choose an existing active Share group you belong to. Check every recipient. Normal group membership rules continue to apply after publication.
3. Select one unencrypted ZIP or the UTF-8 transcript and its loose attachments together. Preview runs on this device. Check date order, the phone's time zone at export, the date range, missing files and original labels. Names and phone numbers may be visible even when matched. Matching a sender to a current member never creates an account or grants access.
4. Confirm permission to share the history with everyone listed, then import. Keep the page open. Retry in the same tab to reuse completed uploads. If the response is lost, revisit the import page to check for a completed conversation. Historical posts arrive marked as read without alerts. Members can respond normally.

The parser recognizes common Android and iPhone numeric dates and English attachment markers. It skips recognized senderless notices. Review the preview for language differences and omissions. Only supported files referenced in messages are uploaded. Missing files remain indicated in the conversation.

Pilot limits are 10,000 messages, 3 MiB of transcript, 32,000 UTF-8 bytes per message body and filename combined, and 4,000,000 bytes for each JSON request including sender and file mappings. Select up to 5,000 files and 1 GiB unpacked, with up to 500 linked attachments. The ZIP itself must fit in 1 GiB. Normal upload limits apply, up to 100 MiB per video and 40 MiB per other file.

**Release checks.** Use an isolated test database and storage for a complete trial. Never use the production slot for a smoke test. Confirm ordinary users cannot import, changed membership stops publication, members can open protected media, outsiders cannot, older pages load in order, and a repeated submission adds nothing. Check live replies and absence of historical alerts. Production checks can stop at preview.

**Operations.** No schema migration is required. The conversation primary key `conv-whatsapp-pilot-v1` prevents concurrent or repeated publication. Reverting the build does not erase published history. If a transfer is abandoned, completed private media can remain unposted. The staging lifecycle does not remove finalized objects. Check media references before considering cleanup.

## Scope in this first slice

- local username/password login
- show/hide password on sign-in
- self-service local password reset
- signed-cookie session
- relationship-driven tree lab page
- tree-card modal editing for one-relative subscription/sharing changes
- generic relationship rules tree for broad defaults
- authenticated preferences page
- subscription defaults editor
- subscription person exception editor
- sharing defaults editor
- sharing person exception editor
- live preview that separates tree visibility, subscription, and sharing
- recompute trigger and persisted status summary
- direct OCI reads for people and relationships

## Not in scope yet

- Google sign-in
- recompute jobs
- production EFL feature surfaces

## Required env

- `OCI_DB_USER`
- `OCI_DB_PASSWORD`
- `OCI_DB_CONNECT_STRING`
- `OCI_WALLET_PASSWORD`
- `OCI_WALLET_FILES_JSON` or `TNS_ADMIN`
- `FAMAILINK_SESSION_SECRET` or `UNIT1_SESSION_SECRET`

Optional for password reset and invite email delivery:

- `GMAIL_SENDER_EMAIL`
- `GMAIL_OAUTH_CLIENT_ID`
- `GMAIL_OAUTH_CLIENT_SECRET`
- `GMAIL_REFRESH_TOKEN`

Optional for Share push notifications:

- `FAMAILINK_WEB_PUSH_PUBLIC_KEY`
- `FAMAILINK_WEB_PUSH_PRIVATE_KEY`
- `FAMAILINK_WEB_PUSH_SUBJECT`

## Run

```powershell
npm install --prefix famailink
npm run dev --prefix famailink
```

## Build/Lint

```powershell
npm run lint --prefix famailink
npm run build --prefix famailink
```

## Production Validation

After a production deploy, run the Famailink validation script from the repo root:

```powershell
npm run famailink:validate:prod
```

Use the write/restore mode only when the release touches preference save or recompute behavior:

```powershell
npm run famailink:validate:prod -- --write-restore
```

See [docs/deploy-runbook.md](C:/Users/steph/the-eternal-family-link/docs/deploy-runbook.md) for required session-secret inputs and pass/fail expectations.

## Production Deploy

- Vercel project: `famailink-mvp`
- Deploy from app root: `C:\Users\steph\the-eternal-family-link\famailink`

```powershell
vercel --prod --yes
```

Use [docs/deploy-runbook.md](C:/Users/steph/the-eternal-family-link/docs/deploy-runbook.md) as the canonical Famailink deploy and verification runbook.

## Current routes

- `/login`
- `/tree`
- `/rules-tree`
- `/preferences`
- `/administration/invite`
- `/forgot-password`
- `/invite/[token]`
- `/reset-password/[token]`
- `/api/auth/login`
- `/api/auth/logout`
- `/api/invites`
- `/api/invite/[token]`
- `/api/password-reset/request`
- `/api/password-reset/[token]`
- `/api/access/catalog`
- `/api/access/subscription/defaults`
- `/api/access/subscription/exceptions/people`
- `/api/access/sharing/defaults`
- `/api/access/sharing/exceptions/people`
- `/api/access/preview`
- `/api/access/recompute`
- `/api/access/recompute/status`
