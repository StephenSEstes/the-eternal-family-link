// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PhotoMemories } from "@/components/PhotoMemories";

const person = { personId: "sam", displayName: "Sam Morgan" };
const data = {
  postId: "post",
  fileId: "f",
  circleId: "g",
  conversationId: "c",
  group: "Family",
  topic: "Lake",
  url: "/protected",
  label: "Lake",
  description: "Family caption",
  photoDate: "",
  review: { source: "unknown", precision: "unknown", revision: 2, faces: [] },
  taggedPeople: [{ personId: "emma", displayName: "Emma" }],
  people: [person],
  replies: [],
};
let root, host, requests, saved;
const button = (label) => [...host.querySelectorAll("button")].find((b) => b.textContent.trim() === label);
const click = async (b) =>
  act(async () => {
    b.click();
  });
beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  requests = [];
  saved = vi.fn();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, opts) => {
      if (!opts.method) return { ok: true, json: async () => data };
      requests.push([url, JSON.parse(opts.body)]);
      if (url.startsWith("/api/memories"))
        return {
          ok: true,
          json: async () => ({
            faces: [{ x: 0.4, y: 0.2, width: 0.1, height: 0.2, suggestion: "sam" }],
            description: "Suggested",
            label: "Lakeshore",
            source: "camera",
            date: "2024-07-06",
          }),
        };
      return { ok: true, json: async () => ({ taggedPeople: [person], media: {} }) };
    }),
  );
  await act(async () =>
    root.render(<PhotoMemories fileId="f" postId="post" close={vi.fn()} saved={saved} />),
  );
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});
it("saves a tap on the actual image, preserves prior names and permits a failed save to be retried", async () => {
  const photo = host.querySelector(".pm-tap");
  photo.getBoundingClientRect = () => ({ left: 20, top: 50, width: 300, height: 400 });
  await act(async () => {
    photo.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1, clientX: 95, clientY: 250 }));
  });
  await click(button("Sam Morgan"));
  fetch.mockRejectedValueOnce(new TypeError("offline"));
  await click(button("Save memory"));
  expect(host.textContent).toContain("draft is still here");
  await click(button("Save memory"));
  const [url, body] = requests[0];
  expect(url).toBe("/api/conversations/circles/g/conversations/c/posts/post/tags");
  expect(body.personIds).toEqual(["emma", "sam"]);
  expect(body.review).toMatchObject({ revision: 2, faces: [{ personId: "sam", x: 0.25, y: 0.5 }] });
  expect(saved).toHaveBeenCalledOnce();
});
it("keeps an unaccepted suggestion out of saved links and never silently replaces the caption", async () => {
  await click(button("Analyze photo"));
  expect(requests[0][1]).toEqual({ match: false });
  await click(button("Use 2024-07-06 · Camera date"));
  await click(button("Save memory"));
  expect(requests[1][1]).toMatchObject({
    description: "Family caption",
    photoDate: "2024-07-06",
    personIds: ["emma"],
    review: { source: "camera", faces: [] },
  });
});
it("asks only after explicit send and uses the original post's reply route", async () => {
  await click(button("Ask family"));
  expect(requests).toHaveLength(0);
  await click(button("Send question"));
  expect(requests[0][0]).toBe("/api/conversations/circles/g/conversations/c/posts/post/comments");
  expect(host.textContent).toContain("Question posted");
});
