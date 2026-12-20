# Famailink camera and upload release checks

Released 2026-12-13. See [the change summary](change-summary.md) for candidate and production results. After the one-day lifecycle interval and the next OCI run, check that `efl-media/famailink/share/staging/release-b61a370-lifecycle-probe.txt` is gone. This 12-byte synthetic marker was deliberately left for the expiry check. No phone photo is used in that check.

Prepared 2026-12-13. Steve authorized deployment after the repairs. The staging policy and regional service permission have been applied and read back. The instructions below record the release procedure. Do not recreate an existing rule. No migration is required.

## Storage prerequisite

Before release the private, unversioned `EFL-Media` bucket had no lifecycle policy. Finalization deletes its staging object immediately. Abandoned uploads are covered by this rule, scoped only to `efl-media/famailink/share/staging/`:

```json
{"name":"famailink-expired-staging","target":"objects","action":"DELETE","timeAmount":1,"timeUnit":"DAYS","isEnabled":true,"objectNameFilter":{"inclusionPrefixes":["efl-media/famailink/share/staging/"]}}
```

During the approved release, re-read bucket configuration, inventory matching staging objects, and verify the OCI Object Storage lifecycle service has bucket-read/object-inspect/delete permission in this bucket's compartment. Preserve any rules introduced since inspection. The utility backs up the current policy and uses its ETag, or create-only semantics when absent; it refuses public/versioned buckets or an already named rule. Use a fresh backup path each time. Never print the environment file or upload bearer URLs.

From the repository root, using the existing private release environment snapshot:

```powershell
node --experimental-strip-types famailink/scripts/staging-lifecycle.mjs --env .vercel/access-release.production.env --out <absolute-new-backup-path>
```

Review dry-run scope, then run with another fresh backup path and `--apply` during the approved release. Verify saved rule/service IAM before promotion. Observe deletion of a uniquely named abandoned staging probe after the lifecycle interval; readback alone is not proof of scheduled execution. Never cover `/original/`, `/thumb/`, or legacy media. One-day retention exceeds the one-hour ticket and ten-minute grant. OCI runs cleanup on its schedule, not immediately at expiry. [Oracle lifecycle documentation](https://docs.oracle.com/en-us/iaas/Content/Object/Tasks/usinglifecyclepolicies.htm).

## Candidate deployment validation

1. Commit approved code/docs; preserve the separately created prototype. The repository ignores new `docs/` and `scripts/` files, so explicitly stage `docs/famailink-upload-release.md` and `famailink/scripts/staging-lifecycle.mjs` with `git add -f` when committing. Do not stage private `.vercel` scripts/environment snapshots. Deploy a candidate without promoting production. Verify actual deployment storage credentials/prefix/session signing; older environment snapshots may be incomplete.
2. With isolated test members, prepare/send the same 13,768,976-byte JPEG. Verify app POSTs contain small JSON and file bytes use the one-object OCI PUT. Confirm immediate preparation, percentage, verification and result/error feedback; unchanged original hash, rotated thumbnail, member reads and denied nonmember/tag-only/legacy reads.
3. Repeat finalization concurrently and simulate a lost final response. Confirm one post, no repeated notification scheduling and retained edited metadata. Reject changed account/credential/group/topic tickets, size/checksum mismatch, expiration, removed members and deleted-post replay. Check no active broad grants; clean exact probe objects/rows only.
4. On Steve's Android, refresh to load the new composer; verify `+ -> Camera` launches capture and sends once, then `+ -> Photo Library` sends a separate photo. Verify two persisted posts/originals/thumbnails, a large photo and visible progress.
5. Recheck background push/tap-through, mute suppression and truthful alert enable/disable status. Prior Android background arrival and correct-topic navigation passed; device alerts-off validation remains outstanding. Keep testing instructions in the authorized test group.
6. Promote after candidate checks and storage prerequisites pass; validate production again, update release identifiers/evidence in change logs, then ask before marking TODO complete.

## Limits and rollback

The 40 MiB client/default server cap applies at preparation/publication; an OCI write grant cannot impose that cap on staging PUT. Ten-minute expiry, one-object scope and staging cleanup limit exposure. Originals remain private. A failure after canonical copy but before publication may leave an inaccessible canonical orphan; audit separately instead of introducing canonical lifecycle deletion. Notification scheduling retains existing best-effort behavior after commit. Draft/ticket retry state does not survive browser reload.

Rollback can restore the prior deployment without deleting assets/posts; old clients retain the multipart size limitation. Preserve staging cleanup unless a reviewed policy rollback is necessary. Do not rerun the access-control migration or alter existing family rows.
