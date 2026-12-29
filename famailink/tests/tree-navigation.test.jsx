// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TreeClient } from "@/components/TreeClient";

vi.mock("@/components/FamailinkChrome", () => ({ FamailinkChrome: () => null }));
vi.mock("next/image", () => ({ default: ({ src }) => <span data-avatar={src} /> }));

const person = (id, gender = "") => ({ personId: id, displayName: id, gender, birthDate: "", lineageSides: [] });
const me = person("Me", "male"),
  mom = person("Mom", "female"),
  dad = person("Dad", "male");
const other = person("Other"),
  ancestor = person("Ancestor", "female");
const edge = (from, to, relType = "parent") => ({ fromPersonId: from.personId, toPersonId: to.personId, relType });
const snapshot = {
  viewer: me,
  people: [me, mom, dad, other, ancestor],
  households: [],
  buckets: { self: [me], parents: [mom, dad], extended_family: [other, ancestor] },
  relationships: [
    edge(mom, me),
    edge(dad, me),
    edge(mom, dad, "spouse"),
    edge(ancestor, mom),
    edge(ancestor, other, "spouse"),
  ],
};
let host, root, writes;
const click = async (el) => {
  expect(el).toBeTruthy();
  await act(async () => el.click());
};
const button = (name, parent = host) =>
  [...parent.querySelectorAll("button")].find((b) => b.textContent.trim() === name);
const nav = () => [...host.querySelectorAll(".family-focus-chip-list button")].map((b) => b.textContent);
const avatar = (name) => host.querySelector('button[title="' + name + '"] [data-avatar]')?.dataset.avatar;

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  writes = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_, opts) => {
      if (opts.method === "PUT") writes.push(JSON.parse(opts.body));
      return {
        ok: true,
        json: async () => ({
          sharingDefaults: {
            shareVitals: true,
            shareMedia: false,
            shareStories: false,
            shareConversations: false,
          },
        }),
      };
    }),
  );
  host = document.createElement("div");
  root = createRoot(host);
  await act(async () =>
    root.render(
      <TreeClient
        snapshot={snapshot}
        session={{ personId: "Me", username: "me" }}
        visibilityRows={[]}
        subscriptionRows={[]}
      />,
    ),
  );
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it("lists the recorded parents, lets you move up another generation and stops at the top", async () => {
  expect(avatar("Mom")).toContain("avatar-female");
  expect(avatar("Dad")).toContain("avatar-male");
  await click(button("Parents 2"));
  expect(button("Parents 2").getAttribute("aria-pressed")).toBe("true");
  expect(nav().sort()).toEqual(["Dad", "Mom"]);
  await click(button("Mom", host.querySelector(".family-focus-chip-list")));
  await click(button("Parents 1"));
  expect(nav()).toEqual(["Ancestor"]);
  expect(avatar("Ancestor")).toContain("avatar-female");
  expect(avatar("Other")).toBeUndefined();
  await click(button("Ancestor", host.querySelector(".family-focus-chip-list")));
  await click(button("Parents", host.querySelector(".family-focus-actions")));
  expect(host.textContent).toContain("No parents are recorded for Ancestor");
  expect(avatar("Other")).toContain("avatar-neutral");
  await click(button("Children 1"));
  expect(nav()).toEqual(["Mom"]);
});

async function openTree(props = {}) {
  await act(async () =>
    root.render(
      <TreeClient
        key="with-network"
        snapshot={snapshot}
        pathIds={snapshot.people.map((p) => p.personId)}
        network={{
          admin: false,
          members: {
            Me: { state: "joined" },
            Mom: { state: "eligible", emailOnFile: true },
            Dad: { state: "invited" },
          },
        }}
        session={{ personId: "Me", username: "me" }}
        visibilityRows={[]}
        subscriptionRows={[]}
        {...props}
      />,
    ),
  );
}
it("explains a path through an in-law and restores the prior selection", async () => {
  await openTree({ initialFocus: "Other" });
  await click(host.querySelector('[aria-label="How you’re related"]'));
  expect(host.querySelector("dialog").textContent).toContain("Ancestor’s spouse");
  await click(button("Mom · Your mother"));
  expect(host.querySelector(".family-focus-head h2").textContent).toBe("Mom");
  await click(button("‹ Back"));
  expect(host.querySelector(".family-focus-head h2").textContent).toBe("Other");
  await openTree({ initialFocus: "Other", pathIds: ["Me", "Mom", "Other"] });
  expect(host.querySelector(".tree-path")).toBeNull();
});
it("pans from a card, suppresses its click after dragging, pinches and fits again", async () => {
  const box = host.querySelector(".family-tree-viewport");
  Object.defineProperties(box, { clientWidth: { value: 320 }, clientHeight: { value: 240 } });
  const board = host.querySelector(".family-tree-board");
  const card = host.querySelector('button[title="Mom"]');
  async function pointer(type, id, x) {
    const e = new MouseEvent(type, { bubbles: true, clientX: x, clientY: 100, detail: 1 });
    Object.defineProperty(e, "pointerId", { value: id });
    await act(async () => {
      card.dispatchEvent(e);
    });
  }
  await click(button("Fit"));
  const fit = board.style.transform;
  await pointer("pointerdown", 1, 110);
  await pointer("pointermove", 1, 130);
  expect(board.style.transform).not.toBe(fit);
  const scale = () => Number(board.style.transform.match(/scale\(([^)]+)\)/)[1]);
  const before = scale();
  await pointer("pointerdown", 2, 220);
  await pointer("pointermove", 2, 300);
  expect(scale()).toBeGreaterThan(before);
  await pointer("pointerup", 1, 130);
  await pointer("pointerup", 2, 300);
  await pointer("click", 1, 130);
  expect(host.querySelector(".family-focus-head h2").textContent).toBe("Me");
  await click(button("Fit"));
  expect(board.style.transform).toBe(fit);
});
it("keeps the map usable while membership loads and ignores superseded results", async () => {
  const older = Promise.withResolvers(), newer = Promise.withResolvers();
  await openTree({ membership: older.promise });
  expect(host.querySelector(".tree-map")).toBeTruthy();
  await click(button("Members"));
  expect(host.querySelector("dialog").textContent).toContain("Loading membership");
  await openTree({ membership: newer.promise });
  await act(async () => older.resolve({ members: { Mom: { state: "eligible" } } }));
  expect(host.querySelector("dialog").textContent).toContain("Loading membership");
  await act(async () => newer.resolve(undefined));
  expect(button("Retry membership")).toBeTruthy();
  expect(button("Invite")).toBeFalsy();
});
it("offers welcome, membership and retry without losing the invitation message", async () => {
  await openTree({ welcome: true });
  expect(host.querySelector("dialog").textContent).toContain("Welcome, Me!");
  await click(button("Invite", host.querySelector("dialog")));
  expect(host.querySelector("dialog").textContent).toContain("email on file");
  expect(host.querySelector("input[type=email]")).toBeNull();
  const draft = host.querySelector("textarea").value;
  await click(button("Review invitation"));
  fetch.mockRejectedValueOnce(new TypeError("Offline"));
  await click(button("Send invitation"));
  expect(host.querySelector("[role=alert]").textContent).toContain("retry");
  expect(host.querySelector("textarea").value).toBe(draft);
  fetch
    .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ members: { Mom: { state: "invited" } } }) });
  await click(button("Send invitation"));
  expect(host.querySelector("dialog").textContent).toContain("Invitation sent");
});
it("distinguishes direct and requested additions before submitting", async () => {
  await openTree();
  for (const confirm of ["Confirm change", "Request approval"]) {
    await click(button("+ Add Family"));
    await click(button("Child"));
    expect(host.querySelector("dialog").textContent).not.toContain("Use an existing profile");
    for(const [i,value] of [[0,"Kim"],[2,"River"]]){
      const input=host.querySelectorAll("dialog input")[i];
      await act(async()=>{
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,value);
        input.dispatchEvent(new Event("input",{bubbles:true}));
      });
    }
    await click(button("Review addition"));
    expect(button(confirm)).toBeTruthy();
    await click(host.querySelector('dialog [aria-label="Close"]'));
    if (confirm === "Confirm change") await click(host.querySelector('button[title="Mom"]'));
  }
});
it("shows gender without Vitals and saves a restriction without opting into other sharing", async () => {
  await click(host.querySelector('button[title="Mom"]'));
  expect(fetch.mock.calls.some(([url]) => url.includes("person-settings"))).toBe(false);
  await click(button("View Profile"));
  expect(fetch.mock.calls.filter(([url]) => url.includes("person-settings")).map(([url]) => url))
    .toEqual(["/api/access/person-settings?profile=1&targetPersonId=Mom"]);
  expect(host.querySelector('[role="dialog"]').textContent).toContain("Female");
  await click(button("Updates & Sharing"));
  await click(button("Custom", host.querySelector('[aria-label="Sharing mode"]')));
  const checks = [...host.querySelectorAll(".share-controls input")];
  expect(checks.map((input) => input.checked)).toEqual([true, false, false]);
  await click(checks[0]);
  await click(button("Save and Apply"));
  expect(writes).toEqual([
    {
      targetPersonId: "Mom",
      shareException: {
        effect: "deny",
        shareVitals: false,
        shareStories: null,
        shareMedia: null,
        shareConversations: null,
      },
    },
  ]);
});
