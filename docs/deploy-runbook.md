# Deploy Runbook

## Famailink MVP (`famailink-mvp`)

This section is the canonical deployment path for the isolated Famailink MVP. Do not use the legacy app deploy path for this track.

### Target

- Vercel project: `famailink-mvp`
- App root: `C:\Users\steph\the-eternal-family-link\famailink`
- Linked project file: `famailink/.vercel/project.json`
- Active branch used for this track: `famailink-mvp`

### Required Environment Variables

- `OCI_DB_USER`
- `OCI_DB_PASSWORD`
- `OCI_DB_CONNECT_STRING`
- `OCI_WALLET_PASSWORD`
- `OCI_WALLET_FILES_JSON` or `TNS_ADMIN`
- `FAMAILINK_SESSION_SECRET` or `UNIT1_SESSION_SECRET`

Optional for self-service password reset and invite email delivery:

- `GMAIL_SENDER_EMAIL`
- `GMAIL_OAUTH_CLIENT_ID`
- `GMAIL_OAUTH_CLIENT_SECRET`
- `GMAIL_REFRESH_TOKEN`

Optional for real Famailink Share push delivery:

- `FAMAILINK_WEB_PUSH_PUBLIC_KEY`
- `FAMAILINK_WEB_PUSH_PRIVATE_KEY`
- `FAMAILINK_WEB_PUSH_SUBJECT`

The daily Share delivery retry job at `/api/push/retry` requires `CRON_SECRET` in the Famailink production project. Store this as a sensitive variable. Confirm that unauthenticated requests return 401 and check the scheduled invocation in Vercel. A manual authorized invocation can deliver pending notifications.

### Pre-Deploy

- From repo root:
  - `npm run lint --prefix famailink`
  - `npm run build --prefix famailink`
- Confirm you are deploying the intended branch/commit.
- Confirm the working directory for the actual deploy command is `famailink/`, not the repo root and not `efl2/`.
- Confirm no unrelated local files are staged.

### Deploy

From `C:\Users\steph\the-eternal-family-link\famailink`:

```powershell
vercel --prod --yes
```

Do not run the Famailink production deploy command from the repo root. The intended target is the linked `famailink/` app directory only.

Expected result:

- Vercel reports project `steve-estes-projects/famailink-mvp`
- production alias resolves to `https://famailink-mvp.vercel.app`

### Post-Deploy Verification

- `GET /login` returns `200`
- signed-out `/tree` resolves to the login surface
- signed-out `/preferences` resolves to the login surface
- local username/password login succeeds for a known working account
- after sign-in, `/tree` and `/preferences` both load
- if password-reset changes were part of the release:
  - `/forgot-password` loads
  - submitting a known local-account email returns the generic success message
- if invite/onboarding changes were part of the release:
  - an admin can open `/administration/invite`
  - creating an invite returns a copyable Famailink invite link
  - if Gmail env vars are configured, the send-email path completes without error
  - `/invite/[token]` accepts local credentials and lands the invited user in Famailink
- if Share push-notification changes were part of the release:
  - `/api/push/public-key` returns `supported: true` when VAPID env vars are configured
  - a signed-in Famailink user can enable notifications for the current device from Home → initials → Settings or Share options
  - unread counts update in a second signed-in session and scrolling up preserves the reader's place
  - a new Group conversation/post/comment notifies another subscribed Group member on a real device
- if access/default changes were part of the release:
  - save one preference
  - confirm `/tree` readback reflects the saved state

### Automated Production Validation

Run the Famailink production validation script from the repo root after each Famailink production deploy:

```powershell
npm run famailink:validate:prod
```

The script validates `https://famailink-mvp.vercel.app` by default. It uses a short-lived signed Famailink session cookie, so it requires `FAMAILINK_SESSION_SECRET` or `UNIT1_SESSION_SECRET` in the environment. On Steve's local machine, the script can also read the session secret from `famailink/.env.vercel-prod.tmp` when that file exists. Override the target URL or person with:

```powershell
npm run famailink:validate:prod -- --base-url https://famailink-mvp.vercel.app --person-id p-ae4081ae
```

Read-only mode checks:

- signed-out `/login` and `/tree` behavior
- authenticated `/tree`, `/administration`, `/preferences`, and `/rules-tree`
- access catalog relationship coverage
- access preview calculation
- recompute status and persisted map summary
- defaults and person-exception API shapes

For releases touching save/recompute behavior, run the explicit write/restore validation:

```powershell
npm run famailink:validate:prod -- --write-restore
```

`--write-restore` temporarily writes person exception rows, verifies preview changes, then restores the original exception rows. It is intentionally opt-in because it creates normal production recompute job/run history even when restoration succeeds.

### Rollback

Option A (preferred):

- Open Vercel project `famailink-mvp`
- promote the previous known-good deployment

Option B (git):

- from repo root on branch `famailink-mvp`
- `git log --oneline`
- `git revert <sha>`
- `git push origin famailink-mvp`
- redeploy from `famailink/`

### Notes

- Famailink is intentionally isolated from the legacy app deployment target.
- Do not deploy this track to the existing legacy production project alias.

## Environment Variables (Vercel)

Required:

- `NEXTAUTH_URL`
- `NEXTAUTH_SECRET`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_SERVICE_ACCOUNT_JSON`
- `PHOTOS_FOLDER_ID`
- `VIEWER_PIN`

Optional:

- `OPENAI_API_KEY` (required only for the in-app Help assistant and AI story import)
- `OPENAI_HELP_MODEL` (defaults to `gpt-5-mini`)
- `OPENAI_STORY_IMPORT_MODEL` (defaults to `OPENAI_HELP_MODEL`)

Verify quickly after deploy:

- `GET /api/health` => required env booleans expected true. `OPENAI_API_KEY` is true only when AI help is enabled.

## Pre-Deploy

- `npm run lint`
- Ensure no accidental local artifacts committed (`dev.log`, `dev.err`, temp reports).
- Confirm branch status and target commit hash.

## Deploy

- Push to `main`.
- Wait for Vercel production deployment completion.

## Post-Deploy API Validation

- `GET /api/health` => 200
- `GET /api/me` signed out => 401
- `GET /api/people` signed out => 401
- `GET /api/tables` signed in admin => 200 list of logical OCI tables

## Post-Deploy UI Validation

- Home page route loads for signed-in allowlisted user.
- People grid and profile pages load.
- Viewer PIN flow works.

## Vercel Logs

- Open Vercel Dashboard -> Project -> Deployments -> latest deploy -> Logs.
- Filter by route name (`api/people`, `api/tables`).
- Confirm step markers and error context if failures occur.

## Rollback

Option A (Vercel):

- Promote previous successful deployment.

Option B (Git):

- `git checkout main`
- `git log --oneline`
- Revert problematic commit(s): `git revert <sha>`
- Push revert to `main`

## Known Good Recovery Points

- Backup branch: `backup/20260218-235233`
- Safety tag: `safe-20260218-235233`
- Local zip: `backups/workspace-snapshot-20260218-235302.zip`
