// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import ComingPage from "@/app/coming/page";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { cookies } from "next/headers";
import { readHome } from "@/lib/home/store";
import { todayInZone } from "@/lib/home/calendar";

vi.mock("next/headers", () => ({ cookies: vi.fn(async () => ({ get: () => undefined })) }));
vi.mock("@/lib/home/store", () => ({ readHome: vi.fn() }));

// The async server slot is tested separately from this client-only React renderer.
vi.mock("@/components/FamilyNotices",()=>({ FamilyNotices: () => null }));
vi.mock("@/lib/auth/session",()=>({ getSessionFromCookieStore: vi.fn() }));
vi.mock("next/navigation",()=>({ redirect: url => { throw Error(url); } }));
vi.mock("next/link",()=>({ default: ({children,href,className,"aria-current":current})=><a href={href} className={className} aria-current={current}>{children}</a>,useLinkStatus:()=>({pending:false}) }));
vi.mock("next/image",()=>({ default:({src,alt,onError,onLoad})=><img src={src} alt={alt} onError={onError} onLoad={onLoad}/> }));
let host, root, data, writes;
const click = async el=>{ await act(async()=>{el.click();}); };
const button = name=>[...host.querySelectorAll("button")].find(b=>b.textContent.trim()===name);
const submit = async()=>{ await act(async()=>{host.querySelector("form").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));}); };
async function render(){
  const view=await HomePage();
  await act(async()=>root.render(view));
}
beforeEach(()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  // Do not start the timed EventSource fallback during deterministic composer tests.
  vi.stubGlobal("EventSource", class { close() {} });
  HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  HTMLDialogElement.prototype.close=function(){this.open=false;};
  host=document.createElement("div"); root=createRoot(host);
  getSessionFromCookieStore.mockResolvedValue({personId:"me",username:"alex"});
  data={viewerName:"Alex Morgan",today:"2026-12-20",items:[],groups:[{id:"family",size:2,name:"Family"}],
    people:[{id:"a",name:"Alice",subscribed:true},{id:"b",name:"Ben",subscribed:false}],
    milestones:[{title:"Alice’s birthday",kind:"birthday",people:[{id:"a",name:"Alice"}],date:"2026-12-20",info:"Turns 30"}]};
  writes=[];
  vi.stubGlobal("fetch",vi.fn(async(url,opts)=>{
    if(url.includes("audience=1"))return {ok:true,json:async()=>({sides:[{id:"mine",name:"My family"}],people:[{id:"a",name:"Alice",paths:[{side:"mine",role:"sibling"}]}]})};
    if(opts.method) writes.push(JSON.parse(opts.body));
    return {ok:true,json:async()=>opts.method?{ok:true}:data};
  }));
});
afterEach(async()=>{
  await act(async()=>root.unmount());
  delete HTMLDialogElement.prototype.showModal;
  delete HTMLDialogElement.prototype.close;
  vi.unstubAllGlobals();
});
it("reuses a fresh signed-in Home result without a second calendar request", async () => {
  const day = todayInZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  cookies.mockResolvedValueOnce({ get: () => ({ value: day }) });
  readHome.mockResolvedValueOnce({ ...data, today: day });
  await render();
  expect(readHome).toHaveBeenCalledExactlyOnceWith("me", day);
  expect(host.textContent).toContain("Hello, Alex!");
  expect(fetch.mock.calls.filter(([url]) => url.startsWith("/api/home"))).toHaveLength(0);
});
it("discards a wrong-day response and loads only the browser's own calendar", async () => {
  const day = todayInZone("UTC");
  cookies.mockResolvedValueOnce({ get: () => ({ value: day }) });
  readHome.mockResolvedValueOnce({ ...data, today: "1999-01-01", viewerName: "Stale" });
  await render();
  expect(host.textContent).not.toContain("Stale");
  expect(host.textContent).toContain("Hello, Alex!");
  expect(fetch.mock.calls.filter(([url]) => url.startsWith("/api/home?zone="))).toHaveLength(1);
});
it("falls back once after a failed server calendar request", async () => {
  cookies.mockResolvedValueOnce({ get: () => ({ value: todayInZone("UTC") }) });
  readHome.mockRejectedValueOnce(new Error("unavailable"));
  await render();
  expect(host.textContent).toContain("Hello, Alex!");
  expect(fetch.mock.calls.filter(([url]) => url.startsWith("/api/home?zone="))).toHaveLength(1);
});
it("guards the default screen and loads Home for a signed-in member with a profile link",async()=>{
  getSessionFromCookieStore.mockResolvedValueOnce(null);
  await expect(HomePage()).rejects.toThrow("/login");
  expect(readHome).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
  await render();
  expect(host.textContent).toContain("Hello, Alex!");
  expect(button("Install Famailink")).toBeTruthy();
  expect(host.querySelector('nav a[href="/"]').textContent).toContain("Home");
  await click(host.querySelector(".h-entry"));
  expect(host.querySelector("dialog a").getAttribute("href")).toBe("/tree?personId=a");
  expect(host.querySelector("dialog").textContent).toContain("No photo available");
  expect(host.querySelector("dialog img")).toBeNull();
});
it("puts Share second and Coming last while keeping privacy in the initials menu",async()=>{
  await render();
  expect([...host.querySelectorAll("nav a")].map(link=>[link.textContent,link.getAttribute("href")])).toEqual([
    ["Home","/"],["Share","/conversations"],["Family Tree","/tree"],["Coming","/coming"]
  ]);
  expect(host.querySelector('a[href="/administration"]')).toBeNull();
  const account=host.querySelector(".account-trigger");
  expect(account.textContent).toBe("A");
  await click(account);
  expect(account.getAttribute("aria-expanded")).toBe("true");
  const menu=host.querySelector(".account-popout");
  expect(menu.querySelector('a[href="/administration"]').textContent).toBe("Settings");
  expect(menu.querySelector('form[action="/api/auth/logout"]')).toBeTruthy();
  await click(menu.querySelector('[aria-label="Close account menu"]'));
  expect(account.getAttribute("aria-expanded")).toBe("false");
  expect(host.querySelector(".account-popout")).toBeNull();
});
it("requires sign-in for Coming and shows the five planned features",async()=>{
  getSessionFromCookieStore.mockResolvedValueOnce(null);
  await expect(ComingPage()).rejects.toThrow("/login");
  const view=await ComingPage();
  await act(async()=>root.render(view));
  expect(host.querySelector('nav a.is-active[aria-current="page"]').getAttribute("href")).toBe("/coming");
  expect([...host.querySelectorAll("section li")].map(item=>item.textContent)).toEqual([
    "Sharing and using family recipes","Family games","A shared family calendar","Phone controls and help",
    "AI history builder exports"
  ]);
  expect(fetch).not.toHaveBeenCalled();
});
it("shows who can read a suggestion, prevents double sending and retries an intact draft",async()=>{
  const view=await ComingPage();
  await act(async()=>root.render(view));
  expect(host.textContent).toContain("Only you and Famailink administrators");
  expect(button("Send suggestion").disabled).toBe(true);
  await click(host.querySelector('input[value="improvement"]'));
  const box=host.querySelector("textarea");
  await act(async()=>{
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(box,"Larger photos");
    box.dispatchEvent(new Event("input",{bubbles:true}));
  });
  let reject;
  fetch.mockImplementationOnce((url,opts)=>new Promise((_,fail)=>{writes.push(JSON.parse(opts.body));reject=fail;}));
  await submit();
  expect(host.textContent).toContain("Sending your suggestion");
  expect(button("Send suggestion").disabled).toBe(true);
  await submit();
  expect(fetch).toHaveBeenCalledTimes(1);
  await act(async()=>reject(new TypeError("offline")));
  expect(box.value).toBe("Larger photos");
  expect(host.querySelector('[role="alert"]').textContent).toContain("draft");
  await submit();
  expect(writes[1]).toEqual(writes[0]);
  expect(writes[0]).toMatchObject({kind:"improvement",message:"Larger photos",id:expect.any(String)});
  expect(box.value).toBe("");
  expect(host.textContent).toContain("saved for Famailink administrators");
});
it("loads submission history on demand and clears the administrator list on lost access",async()=>{
  const view=await ComingPage();
  await act(async()=>root.render(view));
  fetch.mockResolvedValueOnce(Response.json({admin:true,next:"older",items:[
    {id:"one",kind:"idea",author:"Pat",message:"<b>Recipes</b>",createdAt:"2026-12-23T01:02:03.123Z"}
  ]}));
  await click(button("View submissions"));
  expect(host.textContent).toContain("All submissions");
  expect(host.querySelector("article").textContent).toContain("Idea · Pat");
  expect(host.querySelector("article b")).toBeNull();
  fetch.mockResolvedValueOnce(new Response(null,{status:403}));
  await click(button("Older submissions"));
  expect(fetch).toHaveBeenLastCalledWith("/api/suggestions?before=older",{cache:"no-store"});
  expect(host.textContent).not.toContain("Pat");
  expect(host.textContent).toContain("Access unavailable");
  fetch.mockResolvedValueOnce(Response.json({admin:false,items:[],next:null}));
  await click(button("View submissions"));
  expect(host.textContent).toContain("Your submissions");
  expect(host.textContent).toContain("No suggestions yet");
});
it("shows a named connection immediately and keeps it if the private image fails",async()=>{
  data.milestones[0].connection=[{name:"Morgan",relationship:"spouse"},{name:"Alice",relationship:"mother"}];
  data.milestones[0].photo={url:"/api/media/object?key=portrait",headshot:true};
  await render();
  expect(host.querySelector(".h-portrait")).toBeNull();
  await click(host.querySelector(".h-entry"));
  const dialog=host.querySelector("dialog"), img=dialog.querySelector("img");
  expect(img.getAttribute("src")).toBe("/api/media/object?key=portrait");
  expect(dialog.textContent).toContain("Loading photo");
  await act(async()=>img.dispatchEvent(new Event("error")));
  expect(dialog.querySelector("img")).toBeNull();
  expect(dialog.textContent).toContain("No photo available");
  expect([...dialog.querySelectorAll("li")].map(li=>li.textContent)).toEqual(["You","Your spouseMorgan","Morgan’s motherAlice"]);
});
it("labels a family image and leaves the anniversary dialog alone",async()=>{
  data.milestones[0].photo={url:"/api/media/object?key=family",headshot:false};
  data.milestones.push({...data.milestones[0],title:"Anniversary",kind:"anniversary"});
  await render();
  await click(host.querySelector(".h-entry"));
  await act(async()=>host.querySelector("dialog img").dispatchEvent(new Event("load")));
  expect(host.querySelector("dialog").textContent).toContain("Family photo");
  await click(host.querySelector('[aria-label="Close"]'));
  await click(host.querySelectorAll(".h-entry")[1]);
  expect(host.querySelector("dialog img,dialog ol")).toBeNull();
});
it("keeps a failed event draft and reuses its id on retry",async()=>{
  await render();await click(button("Add event"));
  const f=host.querySelector("form");
  f.elements.title.value="Dinner";
  f.elements.groupId.value="family";
  fetch.mockImplementationOnce(async(url,opts)=>{writes.push(JSON.parse(opts.body));throw new TypeError("offline");});
  await submit();
  expect(host.textContent).toContain("ready to retry");
  expect(f.elements.title.value).toBe("Dinner");
  await submit();
  expect(writes[1]).toEqual(writes[0]);
  expect(writes[0]).toMatchObject({groupId:"family",kind:"event",date:"2026-12-21",title:"Dinner"});
  expect(host.querySelector("dialog")).toBeNull();
  expect(host.textContent).toContain("Event added.");
});
it("submits only changed update preferences and renders a refreshed calendar",async()=>{
  await render();await click(button("Manage subscriptions"));
  await click(host.querySelector('[name="follow:a"]'));
  data={...data,milestones:[]};
  await submit();
  expect(writes[0].changes).toEqual([{id:"a",subscribed:false}]);
  expect(host.textContent).toContain("No upcoming dates");
});
it("shows load failure, retries and posts to subscribers without a group",async()=>{
  fetch.mockRejectedValueOnce(Error("unavailable"));await render();
  await click(button("Try again"));
  await click(button("Post"));
  const f=host.querySelector("form");
  f.elements.title.value="News";expect(f.elements.groupId).toBeUndefined();f.elements.text.value="Welcome!";
  await submit();
  expect(writes[0]).toMatchObject({recipientIds:["a"],kind:"announcement",text:"Welcome!"});
  expect(host.textContent).toContain("Announcement posted.");
});
