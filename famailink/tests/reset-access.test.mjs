import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { fixtureDb } from "./sqlite-fixture.mjs";
import { completePasswordReset } from "@/lib/auth/password-reset";
import { withConnection } from "@/lib/oci/client";
vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
vi.mock("@/lib/auth/email", () => ({ sendPlainTextEmail: vi.fn() }));
let fixture;
beforeEach(() => {
  fixture = fixtureDb();
  fixture.db.exec(`CREATE TABLE password_resets(reset_id TEXT, person_id TEXT, family_group_key TEXT, reset_email TEXT, username TEXT,
    token_hash TEXT, status TEXT, expires_at TEXT, completed_at TEXT, created_at TEXT);
    CREATE TABLE user_access(person_id TEXT, password_hash TEXT, local_access TEXT, is_enabled TEXT);
    CREATE TABLE famailink_app_access(person_id TEXT, is_enabled TEXT);
    INSERT INTO user_access VALUES ('bob','old-hash','TRUE','TRUE');
    INSERT INTO famailink_app_access VALUES ('bob','TRUE');`);
  fixture.db.prepare("INSERT INTO password_resets(reset_id,person_id,family_group_key,token_hash,status,expires_at) VALUES ('reset','bob','famailink',?,'pending','2999-01-01T00:00:00Z')")
    .run(createHash("sha256").update("reset-token").digest("hex"));
  withConnection.mockImplementation(async (fn) => {
    fixture.db.exec("BEGIN");
    try { return await fn(fixture.connection); } finally { if (fixture.db.isTransaction) fixture.db.exec("ROLLBACK"); }
  });
});
afterEach(() => fixture.db.close());
it("consumes a reset once and refuses app-revoked accounts", async () => {
  fixture.db.exec("UPDATE famailink_app_access SET is_enabled='FALSE'");
  await expect(completePasswordReset("reset-token", "new-password")).rejects.toThrow("Active local user");
  fixture.db.exec("UPDATE famailink_app_access SET is_enabled='TRUE'");
  await completePasswordReset("reset-token", "new-password");
  await expect(completePasswordReset("reset-token", "other-password")).rejects.toThrow("already been used");
});
it("rejects cross-app tokens and rolls back credentials if token consumption fails", async () => {
  fixture.db.exec("UPDATE password_resets SET family_group_key='legacy'");
  await expect(completePasswordReset("reset-token", "new-password")).rejects.toThrow("not found");
  fixture.db.exec("UPDATE password_resets SET family_group_key='famailink'; CREATE TRIGGER fail_reset BEFORE UPDATE ON password_resets BEGIN SELECT RAISE(ABORT,'fixture failure'); END;");
  await expect(completePasswordReset("reset-token", "new-password")).rejects.toThrow("fixture failure");
  expect(fixture.db.prepare("SELECT password_hash FROM user_access").get().password_hash).toBe("old-hash");
});
