// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { FamilyAdministration } from "@/components/FamilyAdministration";
import { useLifeSuggestion } from "@/components/LifeSuggestion";
import { FamilyNotices } from "@/components/FamilyNotices";
import { familyBoard, processDue } from "@/lib/family/changes.server";
vi.mock("@/lib/family/changes.server", () => ({ familyBoard: vi.fn(), processDue: vi.fn() }));
vi.mock("next/link", () => ({ default: ({ href, children }) => <a href={href}>{children}</a> }));
let root, host, writes, board;
const button = (t) => [...host.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const click = async (t) => {
  expect(button(t)).toBeTruthy();
  await act(async () => button(t).click());
};
const mount = async (props) => act(async () => root.render(<FamilyAdministration viewer="alex" {...props} />));
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  writes = [];
  board = {
    people: [
      { id: "alex", name: "Alex" },
      { id: "rose", name: "Rose" },
      { id: "emma", name: "Emma" },
    ],
    items: [],
    suggestions: [],
    units: [{ key: "k", parents: ["rose"], children: ["alex", "emma"], appointed: ["emma"], manages: false }],
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_, opts) => {
      if (opts.method === "POST") {
        writes.push(JSON.parse(opts.body));
        return Response.json({ state: "waiting" });
      }
      return Response.json(board);
    }),
  );
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});
it("separates appointed rights from automatic rights and shows the seven-day review before saving", async () => {
  await mount({});
  expect(host.querySelectorAll("button")).toBeTruthy();
  expect([...host.querySelectorAll("button")].filter((b) => b.textContent === "Request removal")).toHaveLength(1);
  await click("Request family admin rights");
  expect(writes).toEqual([]);
  host.querySelector("textarea").value = "Help organize the family";
  await click("Start 7-day review");
  expect(writes[0]).toMatchObject({
    command: { action: "appoint", unit: "k", anchor: "alex" },
    reason: "Help organize the family",
  });
  expect(host.textContent).toContain("Review started");
});
it("offers an objection without exposing ordinary approval controls", async () => {
  board.items = [
    {
      id: "x",
      state: "waiting",
      canObject: true,
      description: "Family request",
      author: "Emma",
      due: "2027-01-01",
      time: "2026-12-25",
    },
  ];
  await mount({ tab: "requests" });
  expect(button("Approve")).toBeUndefined();
  host.querySelector("textarea").value = "Please check";
  await click("Object to request");
  expect(writes[0]).toMatchObject({ decision: "object", reason: "Please check" });
});
it("requires a second confirmation after an explicit life-event review", async () => {
  board.suggestions = [
    { id: "abc", kind: "Birth", source: "Announcement", created: "2026-12-10", date: "2026-12-10" },
  ];
  await mount({ prompt: "abc" });
  host.querySelector("[name=first]").value = "Robin";
  await click("Review update");
  expect(writes).toHaveLength(0);
  await click("Confirm change");
  expect(writes[0]).toMatchObject({
    promptId: "abc",
    command: { action: "add", proposal: { anchor: "alex", first: "Robin" } },
  });
});
it("lets the sharer review a baby announcement for another parent", async () => {
  board.suggestions = [
    { id: "abc", kind: "Birth", source: "Conversation", created: "2026-12-10", date: "2026-12-10" },
  ];
  await mount({ prompt: "abc" });
  const parent = host.querySelector("[name=parent]");
  expect(parent.value).toBe("alex");
  await act(async () => {
    parent.value = "emma";
    parent.dispatchEvent(new Event("change", { bubbles: true }));
  });
  host.querySelector("[name=first]").value = "Robin";
  await click("Review update");
  expect(writes).toHaveLength(0);
  await click("Confirm change");
  expect(writes[0]).toMatchObject({
    promptId: "abc",
    command: { action: "add", proposal: { anchor: "emma", parents: [] } },
  });
});
it("checks due requests before rendering Home's private links and handles an unavailable queue", async () => {
  board.items = [{ canObject: true, due: "2027-01-08T01:00:00.000Z" }];
  board.suggestions = [{ id: "abc", source: "Conversation", kind: "Birth" }];
  familyBoard.mockResolvedValueOnce(board);
  const notices = await FamilyNotices({ viewer: "alex" });
  await act(async () => root.render(notices));
  expect(processDue).toHaveBeenCalledBefore(familyBoard);
  expect(familyBoard).toHaveBeenCalledWith("alex");
  expect(host.textContent).toContain("Object before");
  expect(host.textContent).toContain("Only you");
  expect(host.textContent).not.toContain("Birth");
  expect(host.querySelector('a[href="/family?tab=requests"]')).toBeTruthy();
  familyBoard.mockRejectedValueOnce(new Error("unavailable"));
  const retry = await FamilyNotices({ viewer: "alex" });
  await act(async () => root.render(retry));
  expect(host.textContent).toContain("Family notices unavailable");
});
function Suggest() {
  const { suggest, panel } = useLifeSuggestion("alex");
  return (
    <>
      <button onClick={() => suggest("Our baby was born today, secret text", "Conversation")}>Send</button>
      {panel}
    </>
  );
}
it("keeps text out of the private prompt API and supports deferral", async () => {
  await act(async () => root.render(<Suggest />));
  await click("Send");
  expect(host.textContent).toContain("Only you");
  expect(JSON.stringify(writes)).not.toContain("secret text");
  await click("Later");
  expect(writes[1]).toMatchObject({ action: "later", id: writes[0].id });
  expect(host.textContent).not.toContain("Only you");
});
