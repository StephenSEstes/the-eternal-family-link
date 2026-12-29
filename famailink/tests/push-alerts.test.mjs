import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { afterEach, expect, it, vi } from "vitest";
import webpush from "web-push";
import { sendWebPushMessage } from "@/lib/notifications/webpush";

vi.mock("web-push", () => ({
  default: { setVapidDetails: vi.fn(), sendNotification: vi.fn() },
}));
afterEach(() => vi.unstubAllEnvs());

const message = {
  title: "Sample conversation",
  body: "Sample message",
  tag: "conversation:sample",
  notificationId: "notif-one",
  url: "/conversations?circleId=demo&conversationId=sample",
};
const testAlert = { title: "Famailink", body: "Test", tag: "famailink-test", url: "/administration" };

it.each([message, testAlert])("requests prompt delivery for $tag without extending expiry", async payload => {
  vi.stubEnv("FAMAILINK_WEB_PUSH_PUBLIC_KEY", "public");
  vi.stubEnv("FAMAILINK_WEB_PUSH_PRIVATE_KEY", "private");
  vi.stubEnv("FAMAILINK_WEB_PUSH_SUBJECT", "mailto:test@example.test");
  const device = { endpoint: "https://push.example.test/", p256dh: "key", auth: "auth" };
  await sendWebPushMessage(device, payload);
  expect(webpush.sendNotification).toHaveBeenCalledWith(
    expect.objectContaining({ endpoint: device.endpoint }),
    JSON.stringify(payload),
    { urgency: "high", TTL: 3600 },
  );
});

const worker = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
function simulateDevice({ renotify, hidden = false }) {
  const handlers = {};
  const showNotification = vi.fn();
  const openWindow = vi.fn();
  runInNewContext(worker, {
    URL,
    Notification: { prototype: renotify ? { renotify: false } : {} },
    caches: { open: async () => ({ match: async () => hidden }) },
    self: {
      addEventListener: (name, handler) => { handlers[name] = handler; },
      registration: { showNotification },
      location: { origin: "https://example.test" },
      clients: { matchAll: async () => [], openWindow },
    },
  });
  async function dispatch(name, event) {
    let work;
    handlers[name]({ ...event, waitUntil: promise => { work = promise; } });
    await work;
  }
  return {
    async push(payload) {
      await dispatch("push", { data: { json: () => payload } });
      const [title, options] = showNotification.mock.calls.at(-1);
      expect(options).not.toHaveProperty("silent");
      expect(options).not.toHaveProperty("vibrate");
      return { title, ...options };
    },
    tap: alert => dispatch("notificationclick", { notification: { ...alert, close: vi.fn() } }),
    openWindow,
  };
}

it("asks for a fresh alert when a reply replaces a visible conversation notification", async () => {
  const device = simulateDevice({ renotify: true });
  const first = await device.push(message);
  const reply = await device.push({ ...message, notificationId: "notif-two", body: "Reply" });
  expect(first.tag).toBe(message.tag);
  expect(reply).toMatchObject({ tag: first.tag, renotify: true, body: "Reply" });
  expect(await device.push(testAlert)).toMatchObject({ tag: testAlert.tag, renotify: true });
});

it("distinguishes messages without renotify support and keeps the same tag on retry", async () => {
  const device = simulateDevice({ renotify: false });
  const first = await device.push(message);
  const reply = await device.push({ ...message, notificationId: "notif-two" });
  expect(first.tag).toBe(message.notificationId);
  expect(reply.tag).toBe("notif-two");
  expect((await device.push(message)).tag).toBe(first.tag);
  expect((await device.push(testAlert)).tag).toBeFalsy();
});

it.each([true, false])("preserves hidden previews and tap destination with renotify support %s", async renotify => {
  const device = simulateDevice({ renotify, hidden: true });
  const alert = await device.push(message);
  expect(alert).toMatchObject({ title: "Famailink", body: "You have a new family update." });
  await device.tap(alert);
  expect(device.openWindow).toHaveBeenCalledWith("https://example.test" + message.url);
});
