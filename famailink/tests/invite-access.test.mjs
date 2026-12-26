import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { fixtureDb } from "./sqlite-fixture.mjs";
import { acceptInviteWithLocal, getInvitePresentationByToken } from "@/lib/invite/store";
import { hashPassword } from "@/lib/auth/password";
import { withConnection } from "@/lib/oci/client";
import { NextRequest } from "next/server";
import { POST as activate } from "@/app/api/invite/[token]/route";
import { getSessionFromRequest } from "@/lib/auth/session";
vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
let fixture;
const password = "Fixture-password-123";
beforeEach(() => {
  fixture = fixtureDb();
  fixture.db.exec(`CREATE TABLE invites(invite_id TEXT, family_group_key TEXT, person_id TEXT, invite_email TEXT, auth_mode TEXT, role TEXT,
    local_username TEXT, family_groups_json TEXT, status TEXT, token_hash TEXT, expires_at TEXT, accepted_at TEXT, accepted_by_email TEXT,
    accepted_auth_mode TEXT, created_at TEXT, created_by_email TEXT, created_by_person_id TEXT);
    CREATE TABLE user_access(person_id TEXT, role TEXT, user_email TEXT, username TEXT, google_access TEXT, local_access TEXT, is_enabled TEXT,
      password_hash TEXT, failed_attempts TEXT, locked_until TEXT, must_change_password TEXT, last_login_at TEXT);
    CREATE TABLE famailink_app_access(person_id TEXT PRIMARY KEY, app_role TEXT, is_enabled TEXT, granted_at TEXT, granted_by_person_id TEXT);
    CREATE TABLE attributes(entity_id TEXT,entity_type TEXT,attribute_type TEXT,attribute_type_category TEXT);
    CREATE TABLE people(person_id TEXT, display_name TEXT, first_name TEXT, last_name TEXT, email TEXT);
    INSERT INTO people VALUES ('bob','Bob','Bob','','bob@example.test');
    INSERT INTO famailink_app_access VALUES ('alice','ADMIN','TRUE','','');
    INSERT INTO user_access(person_id,role,is_enabled) VALUES ('alice','ADMIN','TRUE');`);
  fixture.db.prepare("INSERT INTO invites(invite_id,family_group_key,person_id,invite_email,auth_mode,role,status,token_hash,expires_at,created_by_person_id) VALUES ('invite','famailink','bob','bob@example.test','local','ADMIN','pending',?,'2999-01-01T00:00:00Z','alice')")
    .run(createHash("sha256").update("test-token").digest("hex"));
  const execute = fixture.connection.execute;
  fixture.connection.execute = async (sql, binds = {}) => {
    // Oracle MERGE equivalent for this disposable engine; the surrounding transaction is real.
    if (sql.startsWith("MERGE INTO famailink_app_access")) {
      return execute(`INSERT INTO famailink_app_access(person_id,app_role,is_enabled,granted_at,granted_by_person_id)
        VALUES (:personId,:appRole,'TRUE',:grantedAt,:grantedBy)
        ON CONFLICT(person_id) DO UPDATE SET is_enabled='TRUE',app_role=excluded.app_role`, binds);
    }
    return execute(sql, binds);
  };
  withConnection.mockImplementation(async (fn) => {
    fixture.db.exec("BEGIN");
    try { return await fn(fixture.connection); } finally { if (fixture.db.isTransaction) fixture.db.exec("ROLLBACK"); }
  });
});
afterEach(() => fixture.db.close());
it.each([false,true])("activates a compacted invitation with the original spaced login (pilot %s)", async pilot => {
  vi.stubEnv("FAMAILINK_SESSION_SECRET", "test-only-secret");
  vi.stubEnv("FAMAILINK_PASSKEY_PERSON_ID",pilot?"bob":"someone-else");
  vi.stubEnv("FAMAILINK_PASSKEY_ORIGIN","https://example.test");
  try {
    fixture.db.prepare("INSERT INTO user_access(person_id,username,user_email,role,local_access,is_enabled,password_hash) VALUES ('bob','Bob Jones','bob@example.test','USER','TRUE','TRUE',?)").run(hashPassword(password));
    fixture.db.exec("UPDATE invites SET local_username='bobjones'");
    expect((await getInvitePresentationByToken("test-token")).localUsername).toBe("Bob Jones");
    const request = new NextRequest("https://example.test/api/invite/test-token", {
      method: "POST", body: JSON.stringify({action:"accept_local",username:"bobjones",password}),
    });
    const response = await activate(request,{params:Promise.resolve({token:"test-token"})});
    const payload = await response.json();
    expect(payload.error).toBeUndefined();
    expect(response.status).toBe(200);
    expect(payload.redirectPath).toBe(pilot?"/passkeys?welcome=1":"/tree?welcome=1");
    const cookie = response.headers.get("set-cookie").split(";")[0];
    const session = await getSessionFromRequest(new NextRequest("https://example.test/tree",{headers:{cookie}}));
    expect(session).toMatchObject({personId:"bob",username:"Bob Jones"});
    expect(Boolean(session.passwordVerifiedAt)).toBe(pilot);
    expect(fixture.db.prepare("SELECT local_username FROM invites").get().local_username).toBe("Bob Jones");
    expect(JSON.stringify(payload)).not.toContain("passwordHash");
  } finally { vi.unstubAllEnvs(); }
});
it("atomically provisions app access and consumes the invitation once", async () => {
  await acceptInviteWithLocal("test-token", "bob", password);
  expect(fixture.db.prepare("SELECT role FROM user_access WHERE person_id='bob'").get().role).toBe("USER");
  expect(fixture.db.prepare("SELECT app_role FROM famailink_app_access WHERE person_id='bob'").get().app_role).toBe("ADMIN");
  await expect(acceptInviteWithLocal("test-token", "bob", password)).rejects.toThrow("no longer active");
});
it("cannot activate an administrator invitation after a death is recorded",async()=>{
 fixture.db.exec("INSERT INTO attributes(entity_id,entity_type,attribute_type) VALUES('bob','person','death')");
 await expect(acceptInviteWithLocal("test-token","bob",password)).rejects.toThrow(/unavailable/);
 expect(fixture.db.prepare("SELECT * FROM famailink_app_access WHERE person_id='bob'").get()).toBeUndefined();
});
it("does not reset existing shared credentials and requires the current password", async () => {
  const hash = hashPassword(password);
  fixture.db.prepare("INSERT INTO user_access(person_id,username,user_email,role,local_access,is_enabled,password_hash) VALUES ('bob','bob','original@example.test','USER','TRUE','TRUE',?)").run(hash);
  await expect(acceptInviteWithLocal("test-token", "bob", "different-password")).rejects.toThrow("existing active local");
  const accepted = await acceptInviteWithLocal("test-token", "bob", password);
  expect(accepted.userEmail).toBe("original@example.test");
  expect(fixture.db.prepare("SELECT password_hash FROM user_access WHERE person_id='bob'").get().password_hash).toBe(hash);
});
it("rejects a legacy-app token and invalid expiry", async () => {
  fixture.db.exec("UPDATE invites SET family_group_key='legacy-family'");
  expect(await getInvitePresentationByToken("test-token")).toBeNull();
  await expect(acceptInviteWithLocal("test-token", "bob", password)).rejects.toThrow("not found");
  fixture.db.exec("UPDATE invites SET family_group_key='famailink',expires_at='invalid'");
  await expect(acceptInviteWithLocal("test-token", "bob", password)).rejects.toThrow("no longer active");
});
it("rolls back account and app grants if consuming the invite fails", async () => {
  fixture.db.exec("CREATE TRIGGER fail_invite BEFORE UPDATE ON invites BEGIN SELECT RAISE(ABORT,'fixture failure'); END;");
  await expect(acceptInviteWithLocal("test-token", "bob", password)).rejects.toThrow("fixture failure");
  expect(fixture.db.prepare("SELECT person_id FROM user_access WHERE person_id='bob'").get()).toBeUndefined();
  expect(fixture.db.prepare("SELECT person_id FROM famailink_app_access WHERE person_id='bob'").get()).toBeUndefined();
});
