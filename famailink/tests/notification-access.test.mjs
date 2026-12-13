import { beforeEach, expect, it, vi } from "vitest";
import { dispatchPendingPushNotifications, queueConversationActivityNotifications } from "@/lib/notifications/store";
import { getConversationCircleForPerson, listConversationNotificationRecipients } from "@/lib/conversations/store";
import { withConnection } from "@/lib/oci/client";
import { sendWebPushMessage } from "@/lib/notifications/webpush";

vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
vi.mock("@/lib/conversations/store", () => ({
  getConversationCircleForPerson: vi.fn(),
  listCircleConversations: vi.fn(async () => [{ conversationId: "topic", title: "Private topic" }]),
  listConversationNotificationRecipients: vi.fn(),
}));
vi.mock("@/lib/notifications/webpush", () => ({
  isWebPushConfigured: () => true,
  sendWebPushMessage: vi.fn(),
  getWebPushPublicKey: () => "public",
  summarizePushError: (error) => String(error),
  isExpiredPushSubscriptionError: () => false,
}));
let pending;
let actor = "alice";
const execute = vi.fn(async (sql) => {
  if (sql.includes("AS actor_person_id")) return { rows: actor ? [{ ACTOR_PERSON_ID: actor }] : [] };
  if (sql.trim().startsWith("SELECT") && sql.includes("FROM notification_outbox")) return { rows: pending };
  if (sql.trim().startsWith("SELECT") && sql.includes("FROM push_subscriptions")) return { rows: [{ PERSON_ID: "bob", ENDPOINT: "https://push.test", P256DH: "p", AUTH: "a" }] };
  return { rows: [], rowsAffected: 1 };
});
beforeEach(() => {
  actor = "alice";
  pending = [{ ENTITY_TYPE: "share_post", ENTITY_ID: "post", NOTIFICATION_ID: "notice", PERSON_ID: "bob", PAYLOAD_JSON: JSON.stringify({ title: "Private topic", body: "Private text", url: "/conversations?circleId=group&conversationId=topic" }) }];
  withConnection.mockImplementation((fn) => fn({ execute, commit: vi.fn() }));
  getConversationCircleForPerson.mockResolvedValue({ circleId: "group", title: "Group", members: [{ personId: "alice" }, { personId: "bob" }, { personId: "outsider" }] });
  listConversationNotificationRecipients.mockResolvedValue(["alice", "bob"]);
});
it("queues only eligible topic members, excluding the actor and other group members", async () => {
  await queueConversationActivityNotifications({ actor: { personId: "alice", username: "Alice" }, circleId: "group", conversationId: "topic", eventType: "message_posted", entityType: "share_post", entityId: "post", previewText: "secret" });
  const inserts = execute.mock.calls.filter(([sql]) => sql.includes("INSERT INTO notification_outbox"));
  expect(inserts.map(([, binds]) => binds.personId)).toEqual(["bob"]);
});
it.each(["removed", "muted", "disabled"])("discards a pending preview when its recipient is now %s", async () => {
  listConversationNotificationRecipients.mockResolvedValue([]);
  await dispatchPendingPushNotifications();
  expect(sendWebPushMessage).not.toHaveBeenCalled();
  expect(execute.mock.calls.some(([sql]) => sql.includes("UPDATE notification_outbox") && sql.includes("status = 'sent'"))).toBe(true);
});
it("delivers to a still-authorized recipient", async () => {
  await dispatchPendingPushNotifications();
  expect(sendWebPushMessage).toHaveBeenCalledOnce();
});

it("suppresses notifications for a deleted source event", async () => {
  actor = "";
  await dispatchPendingPushNotifications();
  expect(sendWebPushMessage).not.toHaveBeenCalled();
});
