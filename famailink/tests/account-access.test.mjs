import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fixtureDb } from "./sqlite-fixture.mjs";
import { listLocalUsersByUsername } from "@/lib/family/store";
import { setAppAccountEnabled } from "@/lib/access/accounts";
import { withConnection } from "@/lib/oci/client";
vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
let fixture;
beforeEach(() => {
  fixture = fixtureDb();
  fixture.db.exec(`CREATE TABLE user_access(person_id TEXT, username TEXT, user_email TEXT, password_hash TEXT, local_access TEXT, is_enabled TEXT);
    CREATE TABLE famailink_app_access(person_id TEXT, app_role TEXT, is_enabled TEXT);
    INSERT INTO user_access VALUES ('bob','bob','bob@local','hash','TRUE','TRUE');
    INSERT INTO famailink_app_access VALUES ('alice','ADMIN','TRUE');`);
  withConnection.mockImplementation(async (fn) => {
    fixture.db.exec("BEGIN");
    try { return await fn(fixture.connection); } finally { if (fixture.db.isTransaction) fixture.db.exec("ROLLBACK"); }
  });
});
afterEach(() => fixture.db.close());
it("requires explicit Famailink approval even when the legacy local credentials are valid", async () => {
  expect(await listLocalUsersByUsername("bob")).toEqual([]);
  fixture.db.exec("INSERT INTO famailink_app_access VALUES ('bob','USER','TRUE')");
  expect(await listLocalUsersByUsername("bob")).toHaveLength(1);
  await setAppAccountEnabled("alice", "bob", false);
  expect(await listLocalUsersByUsername("bob")).toEqual([]);
  expect(fixture.db.prepare("SELECT is_enabled FROM user_access").get().is_enabled).toBe("TRUE");
});
it("prevents regular users and self-revocation from changing app access", async () => {
  await expect(setAppAccountEnabled("bob", "alice", false)).rejects.toThrow("admin_required");
  await expect(setAppAccountEnabled("alice", "alice", false)).rejects.toThrow("cannot_change_own_access");
});
