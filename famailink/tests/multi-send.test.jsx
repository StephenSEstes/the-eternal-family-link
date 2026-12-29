// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ConversationsClient } from "@/components/ConversationsClient";
import { sendDirectUpload } from "@/lib/media/direct-upload.client";

vi.mock("@/components/FamailinkChrome", () => ({ FamailinkChrome: () => null }));
vi.mock("@/components/PushNotificationsControl", () => ({ PushNotificationsControl: () => null }));
vi.mock("@/lib/media/direct-upload.client", () => ({ sendDirectUpload: vi.fn() }));
const photo = new File(["photo"], "lake.jpg", { type: "image/jpeg" });
const video = new File(["movie"], "walk.mp4", { type: "video/mp4" });
const group = { circleId: "g", title: "Group", members: [] };
const topic = { circleId: "g", conversationId: "t", title: "Topic", unreadCount: 0 };
let host, root, revoked;
const button = (text) => [...host.querySelectorAll("button")].find(b => b.textContent.trim() === text);
const click = async (target) => { await act(async () => { target.click(); }); };
async function choose(files, selector = 'input[accept="image/*,video/*"]') {
  const input = host.querySelector(selector);
  Object.defineProperty(input, "files", { value: files, configurable: true });
  await act(async () => { input.dispatchEvent(new Event("change", { bubbles: true })); });
}
beforeEach(async () => {
  host = document.createElement("div");
  root = createRoot(host);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  HTMLElement.prototype.scrollIntoView = vi.fn();
  revoked = vi.fn();
  URL.createObjectURL = vi.fn(file => "blob:" + file.name);
  URL.revokeObjectURL = revoked;
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ conversations: [topic], posts: [] }) })));
  await act(async () => root.render(<ConversationsClient session={{ personId: "me" }} initialCircles={[group]}
    initialCircleId="g" initialConversationId="t" people={[]} relationshipOptions={[]} />));
});
afterEach(async () => {
  await act(() => root.unmount());
  vi.unstubAllGlobals();
  delete HTMLElement.prototype.scrollIntoView;
  delete URL.createObjectURL;
  delete URL.revokeObjectURL;
});
it("accepts mixed picks, appends a capture and releases only removed previews", async () => {
  expect(host.querySelectorAll("input[type=file][multiple]")).toHaveLength(2);
  const record = host.querySelector('input[accept="video/*"][capture="environment"]');
  const spy = vi.spyOn(record, "click").mockImplementation(() => {});
  await click(host.querySelector('[aria-label="Choose media source"]'));
  await click(button("Record video"));
  expect(spy).toHaveBeenCalledOnce();
  await choose([photo, video]);
  await choose([new File(["extra"], "next.jpg", { type: "image/jpeg" })], 'input[accept="image/*"]');
  expect(host.querySelectorAll(".attachment-tray li")).toHaveLength(3);
  await click(host.querySelector('[aria-label="Remove Photo 1"]'));
  expect(revoked.mock.calls).toEqual([["blob:lake.jpg"]]);
  expect(host.querySelector(".attachment-tray video")).toBeTruthy();
  expect(button("Send 2")).toBeTruthy();
});
it("continues after a failed item and retries only that ticket in the original album position", async () => {
  await choose([photo, video]);
  const caption = host.querySelector(".conversation-textarea");
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(caption, "Family picnic");
    caption.dispatchEvent(new Event("input", { bubbles: true }));
  });
  let retry = false;
  const job = { ticket: "first" };
  sendDirectUpload.mockImplementation(async ({ file, caption, onPrepared, onProgress, album }) => {
    onProgress("Uploading attachment… 42%");
    if (file === photo && !retry) { onPrepared(job); throw Error("Connection lost"); }
    const media = { mediaKind: file === video ? "video" : "image", originalUrl: "/media", fileName: file.name,
      originalObjectKey: "root/famailink/share/original/g/t/album-" + album.id + "/" + album.index + "/mfile-1234567890abcdef/" + file.name };
    return { post: { postId: file.name, caption, authorPersonId: "me", comments: [], media } };
  });
  await click(button("Send 2"));
  expect(sendDirectUpload).toHaveBeenCalledTimes(2);
  expect(host.textContent).toContain("Connection lost");
  expect(host.querySelectorAll(".attachment-tray li")).toHaveLength(1);
  expect(revoked.mock.calls).toEqual([["blob:walk.mp4"]]);
  retry = true;
  await click(host.querySelector('[aria-label="Retry Photo 1"]'));
  const attempts = sendDirectUpload.mock.calls.map(([input]) => input);
  expect(attempts.map(input => input.file.name)).toEqual(["lake.jpg", "walk.mp4", "lake.jpg"]);
  expect(attempts[2].job).toEqual(job);
  expect(attempts[2].album).toEqual(attempts[0].album);
  expect(attempts[1].album.id).toBe(attempts[0].album.id);
  expect(host.querySelector(".attachment-tray")).toBeNull();
  expect(host.querySelectorAll(".conversation-album .album-tile")).toHaveLength(2);
  expect(host.querySelector(".conversation-posts").textContent.match(/Family picnic/g)).toHaveLength(1);
  await click(host.querySelectorAll(".album-tile")[1]);
  expect(host.querySelector("video source").getAttribute("src")).toBe("/media");
  expect(host.querySelector(".conversation-album strong").textContent).toContain("walk.mp4");
});
it("reports skipped picks without losing valid items or exceeding the limit", async () => {
  await choose([new File([], "empty.jpg", { type: "image/jpeg" }), ...Array(21).fill(photo)]);
  expect(host.textContent).toContain("Skipped 2");
  expect(host.textContent).not.toContain("empty.jpg");
  expect(host.textContent).toContain("Photo 1");
  expect(host.textContent).toContain("maximum 20");
  expect(button("Send 20")).toBeTruthy();
  expect(host.querySelector('[aria-label="Choose media source"]').disabled).toBe(true);
});
it("locks duplicate taps, shows active progress and retries only the unsent queue", async () => {
  await choose([photo, video]);
  const send = button("Send 2");
  let reject;
  sendDirectUpload.mockImplementationOnce(({ onProgress }) => {
    onProgress("Uploading attachment… 35%");
    return new Promise((_, fail) => { reject = fail; });
  }).mockRejectedValueOnce(new Error("Timed out"));
  await act(async () => { send.click(); send.click(); });
  expect(sendDirectUpload).toHaveBeenCalledOnce();
  expect(host.querySelectorAll(".attachment-tray .is-active")).toHaveLength(1);
  expect(host.querySelector(".attachment-tray .is-active").textContent).toContain("35%");
  await act(async () => { reject(new Error("Interrupted")); });
  expect(host.querySelectorAll(".attachment-tray .has-error")).toHaveLength(2);
  sendDirectUpload.mockImplementation(async ({ file }) => ({
    post: { postId: file.name, authorPersonId: "me", media: null, comments: [] },
  }));
  await click(button("Retry unsent"));
  expect(sendDirectUpload).toHaveBeenCalledTimes(4);
  expect(host.querySelector(".attachment-tray")).toBeNull();
});
