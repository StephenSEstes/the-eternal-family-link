import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { fixtureDb } from "./sqlite-fixture.mjs";
import { withConnection } from "@/lib/oci/client";
import { issueMemberInvite, withdrawInvite, acceptInviteWithLocal } from "@/lib/invite/store";
import { loadNetwork } from "@/lib/family/network.server";
import { updatePrompt } from "@/lib/family/life.server";
import { recognizeLife, suggestedDate } from "@/lib/family/life";
import { saveChange, history, familyBoard, processDue } from "@/lib/family/changes.server";
import { POST } from "@/app/api/tree/invitations/route";
import { GET as runReviews } from "@/app/api/tree/process/route";
import { sendPlainTextEmail } from "@/lib/auth/email";
vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
vi.mock("@/lib/auth/email", () => ({ sendPlainTextEmail: vi.fn(), isGmailSendingConfigured: () => true }));
vi.mock("@/lib/auth/guards", () => ({
  requireRouteSession: async () => ({ session: { personId: "alex", userEmail: "alex@local" } }),
}));
let db;
const one = (sql) => db.prepare(sql).get();
const propose = (actor, command, id = randomUUID()) =>
  saveChange(actor, { id, command, reason: "Review our records" });
const decide = (actor, id, decision = "approve") => saveChange(actor, { id, decision });
const add = (anchor = "alex", args = {}) => ({
  action: "add",
  proposal: { anchor, kind: "child", first: "River", last: "Morgan", gender: "unspecified", ...args },
});
const invite = (id = "guest", mail = "different@example.test") =>
  issueMemberInvite("alex", "alex@local", id, mail);
beforeEach(() => {
  sendPlainTextEmail.mockReset();
  const f = fixtureDb();
  db = f.db;
  db.exec(`CREATE TABLE invites(invite_id TEXT, family_group_key TEXT, person_id TEXT, invite_email TEXT, auth_mode TEXT, role TEXT,
    local_username TEXT, family_groups_json TEXT, status TEXT, token_hash TEXT, expires_at TEXT, accepted_at TEXT, accepted_by_email TEXT,
    accepted_auth_mode TEXT, created_at TEXT, created_by_email TEXT, created_by_person_id TEXT);
    CREATE TABLE user_access(person_id TEXT, role TEXT, user_email TEXT, username TEXT, google_access TEXT, local_access TEXT, is_enabled TEXT,
      password_hash TEXT, failed_attempts TEXT, locked_until TEXT, must_change_password TEXT, last_login_at TEXT);
    CREATE TABLE famailink_app_access(person_id TEXT PRIMARY KEY, app_role TEXT, is_enabled TEXT, granted_at TEXT, granted_by_person_id TEXT);
    CREATE TABLE people(person_id TEXT PRIMARY KEY, display_name TEXT, first_name TEXT, last_name TEXT, email TEXT,middle_name TEXT,birth_date TEXT,gender TEXT);

    CREATE TABLE relationships(rel_id TEXT PRIMARY KEY,family_group_key TEXT,from_person_id TEXT,to_person_id TEXT,rel_type TEXT);
    CREATE TABLE famailink_person_blocks(blocker_person_id TEXT,blocked_person_id TEXT);
    CREATE TABLE famailink_tree_changes(change_id TEXT PRIMARY KEY,author_id TEXT,anchor_id TEXT,proposal TEXT,state TEXT,
      created_at TEXT,decided_by TEXT,decided_at TEXT,result_id TEXT,due_at TEXT,objected_by TEXT,objected_at TEXT,objection TEXT,resolution TEXT);
    CREATE TABLE famailink_family_admins(unit_key TEXT,person_id TEXT,grant_id TEXT,PRIMARY KEY(unit_key,person_id));
    CREATE TABLE famailink_family_notices(change_id TEXT,person_id TEXT,PRIMARY KEY(change_id,person_id));
    CREATE TABLE famailink_life_prompts(prompt_id TEXT PRIMARY KEY,author_id TEXT,event_kind TEXT,origin TEXT,selected_type TEXT,suggested_day TEXT,created_at TEXT,state TEXT);
    CREATE TABLE attributes(attribute_id TEXT,entity_id TEXT,entity_type TEXT,attribute_kind TEXT,attribute_type TEXT,attribute_type_category TEXT,attribute_date TEXT,created_at TEXT,updated_at TEXT);
    INSERT INTO relationships VALUES ('1','one','dad','alex','parent'),('2','one','dad','emma','parent'),
      ('3','one','emma','guest','spouse'),('4','one','guest','extra','parent');
  `);
  for (const id of ["alex", "emma", "dad", "admin", "guest", "extra", "outside"]) {
    db.prepare(
      "INSERT INTO people(person_id,display_name,first_name,last_name,email,birth_date) VALUES(?,?,?,'Morgan',?,'1970-01-01')",
    ).run(id, id + " Morgan", id, id === "extra" ? null : id + "@example.test");
    if (["alex", "emma", "dad", "admin"].includes(id)) {
      db.prepare(
        "INSERT INTO user_access(person_id,local_access,is_enabled,username,password_hash) VALUES(?,'TRUE','TRUE',?,'test')",
      ).run(id, id);
      db.prepare("INSERT INTO famailink_app_access VALUES(?,?,'TRUE','','')").run(
        id,
        id === "admin" ? "ADMIN" : "USER",
      );
    }
  }
  const execute = f.connection.execute;
  f.connection.execute = async (sql, binds = {}) => {
    if (sql.startsWith("MERGE INTO famailink_app_access"))
      return execute(
        `INSERT INTO famailink_app_access VALUES (:personId,:appRole,'TRUE',:grantedAt,:grantedBy)`,
        binds,
      );
    return execute(sql, binds);
  };
  withConnection.mockImplementation(async (fn) => {
    db.exec("BEGIN");
    try {
      return await fn(f.connection);
    } finally {
      if (db.isTransaction) db.exec("ROLLBACK");
    }
  });
});
afterEach(() => {
  db.close();
  vi.useRealTimers();
});

it("honors saved mail, hides the secret and contact, requires no admin and shows welcome", async () => {
  const response = await POST({
    json: async () => ({
      action: "invite",
      personId: "guest",
      email: "wrong@example.test",
      message: "Join us",
      role: "ADMIN",
    }),
  });
  expect(response.status).toBe(201);
  const delivery = sendPlainTextEmail.mock.calls[0][0];
  expect(delivery.to).toBe("guest@example.test");
  const token = delivery.text.split("/invite/")[1].split("\n")[0];
  expect(await response.json()).toEqual({ ok: true });
  const network = await loadNetwork("alex");
  // React server components reject null-prototype records even though JSON accepts them.
  expect(Object.getPrototypeOf(network.members) === Object.prototype).toBe(true);
  expect(JSON.stringify(network)).not.toContain("@");
  expect(network.members.guest.state).toBe("invited");
  expect(network.members.outside).toBeUndefined();
  await expect(invite()).rejects.toThrow(/pending/);
  const result = await acceptInviteWithLocal(token, "guest", "Fixture-password-123");
  expect(result.redirectPath).toBe("/tree?welcome=1");
  expect(one("SELECT app_role FROM famailink_app_access WHERE person_id='guest'").app_role).toBe("USER");
  await expect(acceptInviteWithLocal(token, "guest", "Fixture-password-123")).rejects.toThrow(/active/);
  expect((await history("admin")).some((r) => r.author === "alex Morgan" && r.state === "accepted")).toBe(true);
});
it("allows a missing contact for an extended relative and keeps a withdrawal history", async () => {
  const r = await invite("extra");
  expect(one("SELECT email FROM people WHERE person_id='extra'").email).toBe("different@example.test");
  await expect(withdrawInvite("emma", r.inviteId)).rejects.toThrow();
  await withdrawInvite("alex", r.inviteId);
  expect((await history("alex")).some((r) => r.description.includes("Withdrew"))).toBe(true);
  await expect(acceptInviteWithLocal(r.token, "extra", "Fixture-password-123")).rejects.toThrow();
});
it("does not invite disabled, disconnected or blocked people and rechecks before acceptance", async () => {
  await expect(invite("outside")).rejects.toThrow();
  db.exec("UPDATE famailink_app_access SET is_enabled='FALSE' WHERE person_id='emma'");
  await expect(invite("emma")).rejects.toThrow();
  const r = await invite();
  db.exec("INSERT INTO famailink_person_blocks VALUES ('guest','alex')");
  await expect(acceptInviteWithLocal(r.token, "guest", "Fixture-password-123")).rejects.toThrow();
  expect((await loadNetwork("alex")).members.guest).toBeUndefined();
  db.exec(
    "DELETE FROM famailink_person_blocks; UPDATE famailink_app_access SET is_enabled='FALSE' WHERE person_id='alex'",
  );
  await expect(acceptInviteWithLocal(r.token, "guest", "Fixture-password-123")).rejects.toThrow();
});
it("requires parental or admin permission for an existing email, even on an adult's own profile", async () => {
  const id = randomUUID();
  expect(
    (await propose("emma", { action: "email", anchor: "emma", address: "fixed@example.test" }, id)).state,
  ).toBe("pending");
  await expect(decide("emma", id)).rejects.toThrow();
  await expect(decide("alex", id)).rejects.toThrow();
  expect((await history("dad"))[0].canReview).toBe(true);
  await decide("dad", id);
  expect(one("SELECT email FROM people WHERE person_id='emma'").email).toBe("fixed@example.test");
  expect((await history("emma"))[0].reviewer).toBe("dad Morgan");
});
it.each(["guest", "extra"])("revokes a failed send to %s and preserves the original contact", async (personId) => {
  sendPlainTextEmail.mockRejectedValueOnce(new Error("delivery failed"));
  const response = await POST({
    json: async () => ({ action: "invite", personId, email: "retry@example.test", message: "Join" }),
  });
  expect(response.status).toBe(502);
  expect(one("SELECT status FROM invites").status).toBe("revoked");
  expect(db.prepare("SELECT email FROM people WHERE person_id=?").get(personId).email).toBe(
    personId === "extra" ? null : "guest@example.test",
  );
  const log = await history("alex");
  expect(log.some((row) => row.description.includes("delivery failed"))).toBe(true);
  expect(new Set(log.map((row) => row.id)).size).toBe(log.length);
  await invite(personId);
});
it("prefers a real login address if the profile has none and still checks existing credentials", async () => {
  db.exec(
    "INSERT INTO user_access(person_id,user_email,username,password_hash) VALUES('extra','real@example.test','localuser','not-a-hash')",
  );
  expect((await loadNetwork("alex")).members.extra.emailOnFile).toBe(true);
  const r = await invite("extra");
  expect(r.address).toBe("real@example.test");
  await expect(acceptInviteWithLocal(r.token, "someone", "Fixture-password-123")).rejects.toThrow(/existing/);
});
it("rejects expired invitations and permits a new one", async () => {
  const r = await invite();
  db.exec("UPDATE invites SET expires_at='2000-01-01T00:00:00.000Z'");
  await expect(acceptInviteWithLocal(r.token, "guest", "Fixture-password-123")).rejects.toThrow(/active/);
  expect((await history("alex"))[0].state).toBe("expired");
  await invite();
});
it("revokes outstanding invites on email correction", async () => {
  await invite();
  const id = randomUUID();
  await propose("alex", { action: "email", anchor: "guest", address: "new@example.test" }, id);
  await decide("admin", id);
  expect(one("SELECT status FROM invites").status).toBe("revoked");
});
it("adds only explicitly selected parents and is retry safe", async () => {
  const id = randomUUID(),
    c = add("emma");
  const { personId } = await propose("emma", c, id);
  expect((await propose("emma", c, id)).personId).toBe(personId);
  expect(db.prepare("SELECT from_person_id FROM relationships WHERE to_person_id=?").all(personId)).toEqual([
    { from_person_id: "emma" },
  ]);
  await expect(propose("emma", c)).rejects.toThrow(/existing profile/);
  expect((await propose("alex", add("alex", { existing: personId }))).state).toBe("waiting");
});
it.each(["emma", "dad"])("allows %s to decide a relative's change exactly once", async (reviewer) => {
  const id = randomUUID();
  expect((await propose("alex", add("emma"), id)).state).toBe("pending");
  await expect(decide("alex", id)).rejects.toThrow();
  expect(one("SELECT * FROM people WHERE first_name='River'")).toBeUndefined();
  await decide(reviewer, id);
  await expect(decide(reviewer, id)).rejects.toThrow();
  expect((await history("alex"))[0].reviewer).toBe(reviewer + " Morgan");
});
it("checks current parent permission and prevents stale or circular edits", async () => {
  const id = randomUUID();
  await propose("alex", { action: "remove", anchor: "emma", kind: "spouse", previous: "guest" }, id);
  db.exec("DELETE FROM relationships WHERE rel_id='2'");
  await expect(decide("dad", id)).rejects.toThrow();
  await decide("emma", id, "decline");
  expect(one("SELECT * FROM relationships WHERE rel_id='3'")).toBeTruthy();
  await expect(propose("alex", add("alex", { existing: "dad" }))).rejects.toThrow();
});
it("replaces and unlinks exact edges without deleting profiles", async () => {
  await propose("alex", {
    action: "replace",
    anchor: "alex",
    kind: "parent",
    previous: "dad",
    replacement: "guest",
  });
  await expireAll();
  expect(one("SELECT from_person_id FROM relationships WHERE to_person_id='alex'").from_person_id).toBe("guest");
  await propose("alex", { action: "remove", anchor: "alex", kind: "parent", previous: "guest" });
  await expireAll();
  expect(one("SELECT * FROM relationships WHERE to_person_id='alex'")).toBeUndefined();
  expect(one("SELECT person_id FROM people WHERE person_id='guest'")).toBeTruthy();
});
const unitKey = async (actor = "alex") => (await familyBoard(actor)).units[0].key;
const role = async (actor = "alex", target = actor) => ({
  action: actor === target ? "appoint" : "revoke",
  anchor: target,
  unit: await unitKey(actor),
});
const object = (actor, id) => saveChange(actor, { id, decision: "object", reason: "Check with the others" });
it("waits exactly 168 hours, never gives an early grant, and supports multiple appointments and removal", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const start = Date.now(),
    id = randomUUID();
  const grant = await role();
  expect((await propose("alex", grant, id)).state).toBe("waiting");
  await expect(propose("alex", grant)).rejects.toThrow(/already/);
  await expect(propose("dad", { ...grant, anchor: "dad" })).rejects.toThrow();
  await expect(decide("admin", id)).rejects.toThrow();
  expect((await history("emma"))[0].canObject).toBe(true);
  expect(await history("admin")).toHaveLength(0);
  vi.setSystemTime(start + 168 * 3600000 - 1);
  expect((await processDue()).processed).toBe(0);
  vi.setSystemTime(start + 168 * 3600000);
  await expect(object("dad", id)).rejects.toThrow();
  expect((await processDue()).processed).toBe(1);
  expect((await processDue()).processed).toBe(0);
  await propose("emma", await role("emma"));
  await expireAll();
  expect((await familyBoard("alex")).units[0].appointed.sort()).toEqual(["alex", "emma"]);
  await expect(propose("alex", await role("alex", "dad"))).rejects.toThrow();
  await propose("dad", await role("dad", "alex"));
  await expireAll();
  expect((await familyBoard("alex")).units[0].appointed).toEqual(["emma"]);
  expect((await familyBoard("dad")).units[0].manages).toBe(true);
});
it.each(["approve", "decline"])(
  "freezes disputes past deadline and allows only an independent administrator to %s",
  async (decision) => {
    const id = randomUUID();
    await propose("alex", await role(), id);
    await expect(object("alex", id)).rejects.toThrow();
    await expect(object("admin", id)).rejects.toThrow();
    await object("emma", id);
    db.exec("UPDATE famailink_tree_changes SET due_at='2020-01-01'");
    expect((await processDue()).processed).toBe(0);
    await expect(saveChange("dad", { id, decision, reason: "ok" })).rejects.toThrow();
    await expect(decide("admin", id, decision)).rejects.toThrow();
    await saveChange("admin", { id, decision, reason: "Family consulted" });
    const [item] = await history("alex");
    expect(item).toMatchObject({
      author: "alex Morgan",
      objector: "emma Morgan",
      reviewer: "admin Morgan",
      resolution: "Family consulted",
    });
    expect(item.objection).toBeUndefined();
    expect((await familyBoard("alex")).units[0].manages).toBe(decision === "approve");
  },
);
it("keeps authority scoped to the exact parents and their own children", async () => {
  db.exec("INSERT INTO relationships VALUES ('5','one','emma','extra','parent')");
  await propose("alex", await role());
  await expireAll();
  const correction = {
    action: "details",
    first: "Em",
    last: "Morgan",
    anchor: "emma",
    middle: "",
    birthday: "1980-01-01",
  };
  await propose("alex", correction);
  await expect(propose("alex", { ...correction, anchor: "extra" })).rejects.toThrow();
  expect(one("SELECT display_name FROM people WHERE person_id='emma'").display_name).toBe("Em Morgan");
  expect((await propose("alex", { action: "email", anchor: "emma", address: "alt@example.test" })).state).toBe(
    "pending",
  );
});
it("never confers authority from a self-asserted parent link, including duplicate and inverse paths", async () => {
  const id = randomUUID();
  expect((await propose("alex", add("alex", { existing: "extra" }), id)).state).toBe("waiting");
  expect(one("SELECT rel_id FROM relationships WHERE from_person_id='alex'")).toBeUndefined();
  await expect(propose("alex", add("extra", { kind: "parent", existing: "alex" }))).rejects.toThrow(/already/);
  const details = { action: "details", anchor: "extra", first: "Extra", last: "Morgan", birthday: "1999-01-01" };
  await expect(propose("alex", details)).rejects.toThrow();
  await expireAll();
  await propose("alex", details);
  expect(
    (await propose("alex", { action: "remove", kind: "child", anchor: "alex", previous: "extra" })).state,
  ).toBe("waiting");
});
it("invalidates pending parent changes after the underlying family changes", async () => {
  const id = randomUUID();
  await propose("alex", add("alex", { kind: "parent", first: "Jamie" }), id);
  db.exec("DELETE FROM relationships WHERE rel_id='1'");
  await expireAll();
  expect(one("SELECT state FROM famailink_tree_changes").state).toBe("stale");
  expect(one("SELECT person_id FROM people WHERE first_name='Jamie'")).toBeUndefined();
});
it("recognizes only outbound event text, retains no private text and protects suggestions even from admins", async () => {
  expect(recognizeLife("Family dinner")).toBeNull();
  expect(recognizeLife("We welcomed our baby River today")).toBe("Birth");
  expect(recognizeLife("He passed away yesterday")).toBe("Death or remembrance");
  expect(recognizeLife("A wedding", "Graduation")).toBe("Graduation");
  expect(suggestedDate("yesterday", new Date(2026, 1, 12))).toBe("2026-02-11");
  const p = {
    id: randomUUID(),
    action: "create",
    source: "Conversation",
    kind: "Birth",
    text: "private text",
    date: "",
  };
  await updatePrompt("alex", p);
  await updatePrompt("alex", p);
  await expect(updatePrompt("admin", { ...p, action: "dismiss" })).rejects.toThrow();
  await updatePrompt("alex", { ...p, action: "later" });
  expect((await familyBoard("admin")).suggestions).toHaveLength(0);
  expect((await familyBoard("alex")).suggestions).toHaveLength(1);
  expect(JSON.stringify(one("SELECT * FROM famailink_life_prompts"))).not.toContain("private text");
  await expect(saveChange("emma", { command: add("emma"), promptId: p.id, id: randomUUID() })).rejects.toThrow();
  await saveChange("alex", { command: add(), promptId: p.id, id: randomUUID() });
  expect((await familyBoard("alex")).suggestions).toHaveLength(0);
  expect(JSON.stringify(await history("dad"))).not.toContain("private text");
});
it("requires an explicit family confirmation for death, checks succession, and blocks invitations", async () => {
  const event = {
    action: "milestone",
    kind: "Death or remembrance",
    anchor: "dad",
    date: "2020-01-01",
    confirmed: true,
  };
  await expect(propose("admin", event)).rejects.toThrow();
  await expect(propose("alex", { ...event, confirmed: false })).rejects.toThrow();
  await expect(propose("dad", event)).rejects.toThrow();
  expect(one("SELECT * FROM attributes")).toBeUndefined();
  await propose("alex", event);
  expect(one("SELECT entity_id FROM attributes").entity_id).toBe("dad");
  expect((await familyBoard("emma")).units[0].needsAdmin).toBe(true);
  await expect(propose("dad", add("emma"))).rejects.toThrow();
  await propose("emma", await role("emma"));
  await expireAll();
  expect((await familyBoard("alex")).units[0].needsAdmin).toBe(false);
  await invite();
  await expect(propose("extra", { ...event, anchor: "guest" })).rejects.toThrow();
  expect(one("SELECT status FROM invites").status).toBe("pending");
  db.exec("INSERT INTO attributes(entity_type,entity_id,attribute_type) VALUES ('person','guest','died')");
  expect((await loadNetwork("alex")).members.guest).toBeUndefined();
});
it("cannot bypass the seven days through a sibling link, admin or missing parent", async () => {
  const q = add("emma", { kind: "parent", first: "Pat" });
  const request = randomUUID();
  expect((await propose("alex", q, request)).state).toBe("waiting");
  await expect(decide("admin", request)).rejects.toThrow();
  expect(one("SELECT * FROM people WHERE first_name='Pat'")).toBeUndefined();
  await expireAll();
  expect(one("SELECT * FROM people WHERE first_name='Pat'")).toBeTruthy();
  expect(
    (await propose("alex", add("alex", { kind: "sibling", existing: "extra", parents: ["dad"] }))).state,
  ).toBe("waiting");
});
it("keeps routine family changes out of an unrelated app administrator’s queue", async () => {
  await propose("alex", add("emma"));
  expect(await history("admin")).toHaveLength(0);
});
it("does not treat a block as consent from the rest of the family", async () => {
  const grant = await role();
  db.exec("INSERT INTO famailink_person_blocks VALUES ('alex','emma')");
  await expect(propose("alex", grant)).rejects.toThrow(/review/);
  db.exec("DELETE FROM famailink_person_blocks");
  await propose("alex", grant);
  db.exec("INSERT INTO famailink_person_blocks VALUES ('emma','alex')");
  await expireAll();
  expect(one("SELECT state FROM famailink_tree_changes").state).toBe("stale");
  expect(one("SELECT * FROM famailink_family_admins")).toBeUndefined();
});
it("only runs the scheduled review with a configured bearer secret", async () => {
  await propose("alex", await role());
  db.exec("UPDATE famailink_tree_changes SET due_at='2025-01-01T00:00:00.000Z'");
  const request = new Request("https://example.test/api/tree/process", {
    headers: { authorization: "Bearer test-only" },
  });
  try {
    vi.stubEnv("CRON_SECRET", "");
    expect((await runReviews(request)).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "test-only");
    expect((await runReviews(new Request(request.url))).status).toBe(401);
    expect(await (await runReviews(request)).json()).toEqual({ processed: 1, failed: 0 });
    expect(await (await runReviews(request)).json()).toEqual({ processed: 0, failed: 0 });
  } finally {
    vi.unstubAllEnvs();
  }
});
async function expireAll() {
  db.exec("UPDATE famailink_tree_changes SET due_at='2025-01-01T00:00:00.000Z' WHERE state='waiting'");
  expect((await processDue()).failed).toBe(0);
}
it("rolls back tree changes if the audit fails", async () => {
  db.exec(
    "CREATE TRIGGER fail BEFORE INSERT ON famailink_tree_changes BEGIN SELECT RAISE(ABORT,'no audit'); END;",
  );
  await expect(propose("alex", add())).rejects.toThrow();
  expect(one("SELECT * FROM people WHERE first_name='River'")).toBeUndefined();
});
