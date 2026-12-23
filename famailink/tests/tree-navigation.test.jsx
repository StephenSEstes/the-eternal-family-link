// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TreeClient } from "@/components/TreeClient";

vi.mock("@/components/FamailinkChrome", () => ({ FamailinkChrome: () => null }));
vi.mock("next/image", () => ({ default: ({src}) => <span data-avatar={src} /> }));

const person = (id, gender = "") => ({personId:id, displayName:id, gender, birthDate:"", lineageSides:[]});
const me = person("Me","male"), mom = person("Mom","female"), dad = person("Dad","male");
const other = person("Other"), ancestor = person("Ancestor","female");
const edge = (from, to, relType = "parent") => ({fromPersonId:from.personId,toPersonId:to.personId,relType});
const snapshot = {
  viewer:me, people:[me,mom,dad,other,ancestor], households:[],
  buckets:{self:[me], parents:[mom,dad], extended_family:[other,ancestor]},
  relationships:[edge(mom,me),edge(dad,me),edge(mom,dad,"spouse"),edge(ancestor,mom),edge(ancestor,other,"spouse")],
};
let host, root, writes;
const click = async el => { expect(el).toBeTruthy(); await act(async () => el.click()); };
const button = (name, parent = host) => [...parent.querySelectorAll("button")].find(b=>b.textContent.trim()===name);
const nav = () => [...host.querySelectorAll(".family-focus-chip-list button")].map(b=>b.textContent);
const avatar = name => host.querySelector('button[title="'+name+'"] [data-avatar]')?.dataset.avatar;

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  writes=[];
  vi.stubGlobal("fetch",vi.fn(async (_,opts) => {
    if (opts.method==="PUT") writes.push(JSON.parse(opts.body));
    return {ok:true,json:async()=>({
      sharingDefaults:{shareVitals:true,shareMedia:false,shareStories:false,shareConversations:false},
    })};
  }));
  host=document.createElement("div");
  root=createRoot(host);
  await act(async()=>root.render(<TreeClient snapshot={snapshot} session={{personId:"Me",username:"me"}}
    visibilityRows={[]} subscriptionRows={[]} personContentById={{}} />));
});
afterEach(async () => {
  await act(async()=>root.unmount());
  vi.unstubAllGlobals();
});

it("lists the recorded parents, lets you move up another generation and stops at the top",async()=>{
  expect(avatar("Mom")).toContain("avatar-female");
  expect(avatar("Dad")).toContain("avatar-male");
  await click(button("Parents 2"));
  expect(button("Parents 2").getAttribute("aria-pressed")).toBe("true");
  expect(nav().sort()).toEqual(["Dad","Mom"]);
  await click(button("Mom",host.querySelector(".family-focus-chip-list")));
  await click(button("Parents 1"));
  expect(nav()).toEqual(["Ancestor"]);
  expect(avatar("Ancestor")).toContain("avatar-female");
  expect(avatar("Other")).toBeUndefined();
  await click(button("Ancestor",host.querySelector(".family-focus-chip-list")));
  expect(host.querySelector(".family-focus-actions").textContent).not.toContain("Parents");
  expect(avatar("Other")).toContain("avatar-neutral");
  await click(button("Children 1"));
  expect(nav()).toEqual(["Mom"]);
});

it("shows gender without Vitals and saves a restriction without opting into other sharing",async()=>{
  await click(host.querySelector('button[title="Mom"]'));
  await click(button("Open Person Details"));
  expect(host.querySelector('[role="dialog"]').textContent).toContain("Female");
  await click(button("Updates & Sharing"));
  await click(button("Custom",host.querySelector('[aria-label="Sharing mode"]')));
  const checks=[...host.querySelectorAll(".share-controls input")];
  expect(checks.map(input=>input.checked)).toEqual([true,false,false,false]);
  await click(checks[0]);
  await click(button("Save and Apply"));
  expect(writes).toEqual([{targetPersonId:"Mom",shareException:{
    targetPersonId:"Mom",effect:"deny",shareVitals:false,shareStories:false,shareMedia:false,shareConversations:false,
  }}]);
});
