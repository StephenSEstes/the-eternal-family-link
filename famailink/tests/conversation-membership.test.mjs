import { beforeEach, expect, it, vi } from "vitest";
import { canAccessConversation, listConversationNotificationRecipients } from "@/lib/conversations/store";
import { withConnection } from "@/lib/oci/client";
vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
let parentActive;
const execute = vi.fn(async (sql) => {
  if (sql.includes("SELECT DISTINCT tm.person_id")) return { rows: [
    { PERSON_ID: "bob", MUTED_UNTIL: "" },
    { PERSON_ID: "carol", MUTED_UNTIL: "2999-01-01T00:00:00Z" },
    { PERSON_ID: "dave", MUTED_UNTIL: "2020-01-01T00:00:00Z" },
    { PERSON_ID: "erin", MUTED_UNTIL: "invalid" },
  ] };
  // Fixture has a stale active topic row after parent membership was revoked.
  const enforcesParent = sql.includes("FROM share_thread_members tm") && sql.includes("tm.is_active");
  return { rows: !parentActive && enforcesParent ? [] : [{ CONVERSATION_ID: "topic", THREAD_ID: "group" }] };
});
beforeEach(() => {
  parentActive = true;
  withConnection.mockImplementation((fn) => fn({ execute }));
});
it("denies a stale active topic membership after parent membership is revoked", async () => {
  const input = { circleId: "group", conversationId: "topic", personId: "bob" };
  expect(await canAccessConversation(input)).toBe(true);
  parentActive = false;
  expect(await canAccessConversation(input)).toBe(false);
});
it("honors active mutes and fails closed on malformed mute dates", async () => {
  expect(await listConversationNotificationRecipients({ circleId: "group", conversationId: "topic" })).toEqual(["bob", "dave"]);
  const [sql, binds] = execute.mock.calls[0];
  expect(sql).toContain("cm.is_active");
  expect(sql).toContain("tm.is_active");
  expect(sql).toContain("u.is_enabled");
  expect(binds).toEqual({ circleId: "group", conversationId: "topic", familyGroupKey: "famailink-person", actorPersonId: null });
});
