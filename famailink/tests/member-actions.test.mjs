import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fixtureDb } from "./sqlite-fixture.mjs";
import { changeGroupMembership } from "@/lib/conversations/membership";
import { withConnection } from "@/lib/oci/client";
vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
let fixture;
beforeEach(() => {
  fixture = fixtureDb();
  fixture.db.exec(`CREATE TABLE share_threads(thread_id TEXT, owner_person_id TEXT, family_group_key TEXT, thread_status TEXT, audience_key TEXT, updated_at TEXT);
    CREATE TABLE share_thread_members(thread_id TEXT, person_id TEXT, is_active TEXT, member_role TEXT, muted_until TEXT);
    CREATE TABLE share_conversation_members(thread_id TEXT, person_id TEXT, is_active TEXT);
    INSERT INTO share_threads VALUES ('group','alice','famailink-person','active','old-signature','');
    INSERT INTO share_thread_members VALUES ('group','alice','TRUE','owner',''),('group','bob','TRUE','member','');
    INSERT INTO share_conversation_members VALUES ('group','alice','TRUE'),('group','bob','TRUE');`);
  withConnection.mockImplementation((fn) => { fixture.db.exec("BEGIN"); return fn(fixture.connection); });
});
afterEach(() => fixture.db.close());
const act = (actorPersonId, action, targetPersonId) => changeGroupMembership({ actorPersonId, action, targetPersonId, circleId: "group" });
const active = (table, person) => fixture.db.prepare(`SELECT is_active FROM ${table} WHERE person_id = ?`).get(person).is_active;
it("prevents outsiders and nonowners changing membership", async () => {
  await expect(act("outsider", "leave")).rejects.toThrow("group_not_found");
  await expect(act("bob", "remove", "alice")).rejects.toThrow("invalid_member_action");
  expect(active("share_thread_members", "alice")).toBe("TRUE");
});
it("rejects owner removal and lets the member leave all topics voluntarily", async () => {
  await expect(act("alice", "remove", "bob")).rejects.toThrow("invalid_member_action");
  expect(active("share_thread_members", "bob")).toBe("TRUE");
  expect(active("share_conversation_members", "bob")).toBe("TRUE");
  await act("bob", "leave");
  expect(active("share_thread_members", "bob")).toBe("FALSE");
  expect(active("share_conversation_members", "bob")).toBe("FALSE");
  await expect(act("bob", "mute")).rejects.toThrow("group_not_found");
});
it("requires ownership transfer before an owner leaves, and transfers management rights", async () => {
  await expect(act("alice", "leave")).rejects.toThrow("transfer_ownership_before_leaving");
  await act("alice", "transfer", "bob");
  await expect(act("alice", "transfer", "bob")).rejects.toThrow("group_owner_required");
  await act("alice", "leave");
  expect(active("share_thread_members", "alice")).toBe("FALSE");
  expect(fixture.db.prepare("SELECT owner_person_id FROM share_threads").get().owner_person_id).toBe("bob");
});
it("archives the group when its last member leaves", async () => {
  await act("bob", "leave"); await act("alice", "leave");
  expect(fixture.db.prepare("SELECT thread_status FROM share_threads").get().thread_status).toBe("archived");
});
it("mutes only the acting member, even if a different target is supplied", async () => {
  await act("bob", "mute", "alice");
  expect(fixture.db.prepare("SELECT muted_until FROM share_thread_members WHERE person_id='alice'").get().muted_until).toBe("");
  expect(fixture.db.prepare("SELECT muted_until FROM share_thread_members WHERE person_id='bob'").get().muted_until).toContain("9999");
  await act("bob", "unmute");
  expect(fixture.db.prepare("SELECT muted_until FROM share_thread_members WHERE person_id='bob'").get().muted_until).toBeNull();
});
it("rolls back the voluntary leave if updating topic membership fails", async () => {
  fixture.db.exec("CREATE TRIGGER fail_topic BEFORE UPDATE ON share_conversation_members BEGIN SELECT RAISE(ABORT,'fixture failure'); END;");
  await expect(act("bob", "leave")).rejects.toThrow("fixture failure");
  expect(active("share_thread_members", "bob")).toBe("TRUE");
});
