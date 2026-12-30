// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ConversationsClient } from "@/components/ConversationsClient";

vi.mock("@/components/FamailinkChrome", () => ({ FamailinkChrome: () => null }));
vi.mock("@/components/PushNotificationsControl", () => ({ PushNotificationsControl: () => null }));

const circle = { circleId: "g", title: "Group", members: [], unreadCount: 3 };
const thread = { circleId: "g", conversationId: "t", title: "Topic", unreadCount: 3 };
const post = { postId: "p", authorPersonId: "me", caption: "First message", comments: [] };
let root, host, postLoads, receipts, deleted, media, receiptOk;
beforeEach(() => {
  postLoads = receipts = 0;
  deleted = false;
  media = null;
  receiptOk = true;
  host = document.createElement("div");
  root = createRoot(host);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  HTMLElement.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("fetch", vi.fn(async (url, opts) => {
    let data;
    if(url.startsWith("/api/memories?"))data={fileId:"f",postId:"p",circleId:"g",conversationId:"t",group:"Group",topic:"Topic",
      label:"",description:"Saved details",url:"/sample.jpg",review:{faces:[],revision:1,precision:"unknown",source:"unknown"},
      photoDate:"",people:[],taggedPeople:[],replies:[]};
    else if (url.endsWith("/circles")) data = { circles: [circle] };
    else if (url.endsWith("/conversations")) data = { conversations: [thread] };
    else if (url.endsWith("/posts")) {
      // Bound the old feedback loop so the regression fails with a request count.
      if (++postLoads > 4) throw new Error("Repeated idle requests");
      data = { posts: deleted ? [] : [{ ...post, media }] };
    } else if (url.endsWith("/read")) { receipts++; data = { ok: receiptOk }; }
    else if (url.endsWith("/posts/p") && opts.method === "DELETE") { deleted = true; data = { ok: true }; }
    else throw new Error("Unexpected URL: " + url);
    return { ok: true, json: async () => data };
  }));
});
afterEach(async () => {
  await act(() => root.unmount());
  vi.unstubAllGlobals();
  delete HTMLElement.prototype.scrollIntoView;
});
async function openThread() {
  await act(() => root.render(<ConversationsClient session={{ personId: "me" }} initialCircles={[circle]}
    initialCircleId="g" initialConversationId="t" people={[]} relationshipOptions={[]} />));
}
it("defers the family directory until Add Group and supports a retry without losing the inbox", async () => {
  await act(() => root.render(<ConversationsClient session={{ personId: "me" }} initialCircles={[circle]}
    initialCircleId="" initialConversationId="" />));
  const reads = () => fetch.mock.calls.filter(([url]) => url.endsWith("/directory"));
  const click = text => act(async () => [...host.querySelectorAll("button")].find(b => b.textContent.includes(text)).click());
  expect(reads()).toHaveLength(0);
  fetch.mockRejectedValueOnce(new Error("offline"));
  await click("New conversation");
  expect(reads()).toHaveLength(1);
  expect(host.textContent).toContain("Couldn’t load relatives");
  fetch.mockResolvedValueOnce({ ok: true, json: async () => ({
    people: [{ personId: "a", displayName: "Alex" }],
    relationshipOptions: [{ key: "everyone", label: "Everyone", personIds: ["a"], supportsSides: false }],
  }) });
  await click("Try again");
  expect(reads()).toHaveLength(2);
  await click("Add by relationship");
  await act(async()=>host.querySelector('.relationship-row input').click());
  await click("Add 1 person");
  expect(host.textContent).toContain("Alex");
  await click("Cancel");
  expect(host.textContent).toContain("Group");
});

it("waits for the viewer's time zone to display group activity", async () => {
  const lastActivityAt = "2026-12-24T03:34:00.000Z";
  const inbox = <ConversationsClient session={{ personId: "me" }}
    initialCircles={[{ ...circle, lastActivityAt }]} people={[]} relationshipOptions={[]} />;
  const initial = document.createElement("div");
  initial.innerHTML = renderToString(inbox);
  expect(initial.querySelector(".inbox-meta time")?.dateTime).toBe(lastActivityAt);
  expect(initial.querySelector(".inbox-meta time")?.textContent).toBe("");
  await act(() => root.render(inbox));
  expect(host.querySelector(".inbox-meta time")?.textContent).toBe(
    new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(lastActivityAt)),
  );
});
it("loads an open thread once, even after updating unread state", async () => {
  await openThread();
  expect(host.textContent).toContain("First message");
  expect({ postLoads, receipts }).toEqual({ postLoads: 1, receipts: 1 });
});
it("shows imported provenance, loads older messages first and leaves live replies available",async()=>{
  const original=fetch;
  vi.stubGlobal("fetch",vi.fn(async(url,opts)=>{
    if(!url.includes("/posts")) return original(url,opts);
    const before=url.includes("beforeImport=");
    return {ok:true,json:async()=>({posts:[{...post,postId:before?"wa-1":"wa-2",
      createdAt:"2020-04-01T10:10:00Z",authorDisplayName:"Alex",caption:before?"First":"Second"}],
      older:before?undefined:"wa-2"})};
  }));
  await openThread();
  expect(host.textContent).toContain("Imported from WhatsApp");
  expect(host.textContent).toContain("2020");
  await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes("Load earlier")).click());
  expect([...host.querySelectorAll(".conversation-post-bubble p")].map(n=>n.textContent)).toEqual(["First","Second"]);
  expect(host.textContent).not.toContain("Load earlier");
  expect(host.querySelector('[placeholder="Send a message"]')).toBeTruthy();
});
it("refreshes once after an explicit thread mutation", async () => {
  await openThread();
  await act(() => host.querySelector('[aria-label="Your message options"]').click());
  await act(() => host.querySelector(".conversation-delete-post").click());
  expect(deleted).toBe(true);
  expect(host.textContent).not.toContain("First message");
  expect({ postLoads, receipts }).toEqual({ postLoads: 2, receipts: 2 });
});
it("keeps an original-only photo visible and available for tagging", async () => {
  media = {fileId:"f", mediaKind: "image",label:"IMG_938199.HEIC",fileName:"IMG_938199.HEIC", originalUrl: "/sample.jpg", previewUrl: "", taggedPeople: [] };
  await openThread();
  expect(host.querySelector(".conversation-image-frame img")?.getAttribute("src")).toBe("/sample.jpg");
  expect(host.querySelectorAll("textarea")).toHaveLength(1);
  await act(()=>host.querySelector(".album-tile").click());
  const viewer=document.querySelector('dialog[aria-label="Photo"]');
  expect(viewer.textContent).toContain("Saved details");
  expect(viewer.querySelector("img").getAttribute("src")).toBe("/sample.jpg");
  expect(host.textContent).not.toContain("IMG_938199");
  expect(host.querySelector(".album-tile").getAttribute("aria-label")).toContain("Open Photo");
  await act(()=>[...viewer.querySelectorAll("button")].find(b=>b.textContent==="Edit").click());
  expect([...viewer.querySelectorAll(".pm-tabs button")].map(b=>b.textContent)).toEqual(["People","Context","Stories","Comments"]);
  expect(document.querySelectorAll("dialog")).toHaveLength(1);
});
it.each([true, false])("only clears thread and group badges for an acknowledged read (%s)", async (ok) => {
  receiptOk = ok;
  await openThread();
  for (let i = 0; i < 2; i++) {
    await act(() => host.querySelector(".conversation-back-button").click());
    expect(host.querySelector(".conversation-unread")?.textContent ?? "").toBe(ok ? "" : "3");
  }
  expect(postLoads).toBe(1);
});

function deferredResponse() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}
function enterDraft(value) {
  const input = host.querySelector('.conversation-textarea');
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
function sendButton() {
  return [...host.querySelectorAll('button')].find((button) => button.textContent === 'Send');
}
it('acknowledges a delayed thread load instead of showing a false empty state', async () => {
  const original = fetch;
  const pending = deferredResponse();
  vi.stubGlobal('fetch', vi.fn((url, opts) => url.endsWith('/posts') ? pending.promise : original(url, opts)));
  await openThread();
  expect(host.textContent).toContain('Loading messages');
  expect(host.textContent).not.toContain('No messages yet.');
  await act(() => pending.resolve({ ok: true, json: async () => ({ posts: [post] }) }));
  expect(host.textContent).not.toContain('Loading messages');
});
it('acknowledges a send immediately, blocks duplicate submits, and preserves a failed draft', async () => {
  const original = fetch;
  const pending = deferredResponse();
  vi.stubGlobal('fetch', vi.fn((url, opts) => url.endsWith('/posts') && opts?.method === 'POST' ? pending.promise : original(url, opts)));
  await openThread();
  await act(() => enterDraft('Keep this draft'));
  const send = sendButton();
  await act(() => { send.click(); send.click(); });
  expect(host.textContent).toContain('Sending message');
  expect(fetch.mock.calls.filter(([url, opts]) => url.endsWith('/posts') && opts?.method === 'POST')).toHaveLength(1);
  await act(() => pending.resolve({ ok: false, status: 503, json: async () => ({ error: 'Please try again.' }) }));
  expect(host.querySelector('.conversation-textarea').value).toBe('Keep this draft');
  expect(host.querySelector('[role="alert"]')?.textContent).toContain('Please try again.');
});
it('renders a confirmed send without redundant list reads that could fail', async () => {
  const original = fetch;
  const refresh = deferredResponse();
  vi.stubGlobal('fetch', vi.fn((url, opts) => {
    if (url.endsWith('/posts') && opts?.method === 'POST') return Promise.resolve({ ok: true, json: async () => ({ post: { ...post, postId: 'new', caption: 'Saved message' } }) });
    if (url.endsWith('/circles')) return refresh.promise;
    return original(url, opts);
  }));
  await openThread();
  await act(() => enterDraft('Saved message'));
  await act(() => sendButton().click());
  expect(host.querySelector('.conversation-posts').textContent).toContain('Saved message');
  expect(host.textContent).toContain('Message sent.');
  expect(fetch.mock.calls.some(([url]) => url.endsWith('/circles'))).toBe(false);
  await act(() => refresh.resolve({ ok: false, status: 503, json: async () => ({ error: 'Refresh failed' }) }));
  expect(host.textContent).toContain('Message sent.');
  expect(host.querySelector('.conversation-textarea').value).toBe('');
});
it('keeps confirmed deletion distinct from a failed follow-up refresh', async () => {
  const original = fetch;
  vi.stubGlobal('fetch', vi.fn((url, opts) => url.endsWith('/circles')
    ? Promise.resolve({ ok: false, status: 503, json: async () => ({ error: 'Refresh failed' }) }) : original(url, opts)));
  await openThread();
  await act(() => host.querySelector('[aria-label="Your message options"]').click());
  await act(() => host.querySelector('.conversation-delete-post').click());
  expect(host.textContent).toContain('Post deleted.');
  expect(host.textContent).toContain('Use Refresh');
  expect(host.textContent).not.toContain('First message');
});
it('announces pending edits inside the active modal for screen readers', async () => {
  const original = fetch;
  const pending = deferredResponse();
  vi.stubGlobal('fetch', vi.fn((url, opts) => opts?.method === 'PATCH' ? pending.promise : original(url, opts)));
  await openThread();
  await act(() => host.querySelector('[aria-label="Conversation options"]').click());
  await act(() => [...host.querySelectorAll('button')].find((button) => button.textContent === 'Rename conversation').click());
  const dialog = host.querySelector('[role="dialog"]');
  await act(() => [...dialog.querySelectorAll('button')].find((button) => button.textContent.includes('Save')).click());
  expect(dialog.querySelector('[role="status"]').textContent).toContain('Saving thread name');
  await act(() => pending.resolve({ ok: false, status: 503, json: async () => ({ error: 'Try again.' }) }));
  expect(dialog.querySelector('[role="alert"]').textContent).toContain('Try again.');
});

it("keeps the compact member list separate from controls and unread state",async()=>{
  const group={...circle,members:[{personId:"me",displayName:"Alex",role:"owner"},{personId:"other",displayName:"Rose"}]};
  await act(()=>root.render(<ConversationsClient session={{personId:"me"}} initialCircles={[group]}
    initialCircleId="" initialConversationId="" people={[]} relationshipOptions={[]} />));
  expect(host.textContent).not.toContain("Family Sharing");
  expect(host.querySelector(".inbox-group").textContent).not.toContain("Edit");
  await act(()=>host.querySelector('[aria-label="Conversation options for Group"]').click());
  await act(()=>[...host.querySelectorAll("dialog button")].find(b=>b.textContent==="View members").click());
  expect(host.querySelector("dialog .member-list").textContent).toContain("Alex (you)");
  expect(host.querySelectorAll("dialog li")).toHaveLength(2);
  expect(host.querySelector("dialog").textContent).not.toContain("Remove");
  await act(()=>host.querySelector('[aria-label="Close dialog"]').click());
  expect(host.querySelector(".inbox-unread").textContent).toBe("3 unread");
  await act(()=>host.querySelector(".inbox-open").click());
  expect(host.querySelector(".group-hint").textContent).toBe("Each topic has its own group chat.");
});

it("receives posts without stealing scroll or drafts and acknowledges only after reaching Latest",async()=>{
  vi.useFakeTimers();
  try {
    let source;
    vi.stubGlobal("EventSource",class { constructor(){source=this;} close(){} });
    const original=fetch;
    const first={...post,createdAt:"2026-12-01T10:00:00.000Z"};
    const second={...first,postId:"incoming",authorPersonId:"other",authorDisplayName:"Rose",caption:"New photo",
      createdAt:"2026-12-01T10:01:00.000Z"};
    let newer=false;
    vi.stubGlobal("fetch",vi.fn(async (url,opts)=>{
      if(url.endsWith("/conversations")) return {ok:true,json:async()=>({conversations:[{...thread,unreadCount:newer?1:0,
        lastActivityAt:newer?second.createdAt:first.createdAt}]})};
      if(url.includes("/posts")) return {ok:true,json:async()=>({posts:newer?[first,second]:[first]})};
      return original(url,opts);
    }));
    await openThread();
    await act(()=>enterDraft("private draft"));
    const log=host.querySelector(".chat-log");
    Object.defineProperties(log,{scrollHeight:{value:900},clientHeight:{value:300}});
    log.scrollTop=120;
    await act(()=>log.dispatchEvent(new Event("scroll")));
    newer=true;
    expect(source).toBeUndefined();
    await act(async()=>{await vi.advanceTimersByTimeAsync(1200);});
    await act(async()=>{source.onmessage({data:"change"});await vi.advanceTimersByTimeAsync(180);});
    expect(host.querySelectorAll(".chat-log article")).toHaveLength(2);
    expect(log.scrollTop).toBe(120);
    expect(host.querySelector(".chat-latest").textContent).toContain("1 new message");
    expect(host.querySelector("textarea").value).toBe("private draft");
    expect(receipts).toBe(1);
    await act(()=>host.querySelector(".chat-latest").click());
    expect(receipts).toBe(2);
    expect(fetch.mock.calls.filter(([url])=>url.endsWith("/read")).at(-1)[1].body).toContain(second.createdAt);
    expect(fetch.mock.calls.some(([url])=>url.includes("/posts?since="))).toBe(true);
    await act(()=>host.querySelector('[aria-label="Message options for Rose"]').click());
    await act(()=>[...host.querySelectorAll("dialog button")].find(b=>b.textContent==="Reply").click());
    expect(host.querySelector(".chat-context").textContent).toContain("New photo");
    expect(host.querySelectorAll("textarea")).toHaveLength(1);
  } finally {vi.useRealTimers();}
});

it("opens the matched DM while relatives are pending and reads posts alongside topics exactly once",async()=>{
  const base=fetch.getMockImplementation();
  let release;
  const topics=new Promise(resolve=>{release=resolve;});
  fetch.mockImplementation((url,opts)=>{
    if(url.endsWith("/directory"))return new Promise(()=>{});
    if(url.endsWith("/conversations"))return topics;
    return base(url,opts);
  });
  const dm={...circle,directTopic:"t",members:[{personId:"me",displayName:"Me"},{personId:"a",displayName:"Alex"}]};
  await act(async()=>root.render(<ConversationsClient session={{personId:"me"}} initialCircles={[dm]} initialCircleId="" initialConversationId=""/>));
  const click=selector=>act(async()=>host.querySelector(selector).click());
  await click(".inbox-actions .primary-button");
  await click(".recipient-row");
  await click(".new-chat .primary-button");
  expect(postLoads).toBe(1);
  expect(host.textContent).not.toContain("First message");
  await act(async()=>release({ok:true,json:async()=>({conversations:[{...thread,kind:"direct"}]})}));
  expect(host.textContent).toContain("First message");
  expect(fetch.mock.calls.filter(([u])=>u.endsWith("/conversations"))).toHaveLength(1);
  expect(fetch.mock.calls.some(([u])=>u.endsWith("/circles"))).toBe(false);
  expect(postLoads).toBe(1);
});

it("retries an unanswered message read once without replaying writes",async()=>{
  vi.useFakeTimers();
  try {
    const base=fetch.getMockImplementation();
    let attempts=0;
    fetch.mockImplementation((url,opts)=>{
      if(url.endsWith("/posts") && ++attempts===1)return new Promise((_,reject)=>{
        opts.signal.addEventListener("abort",()=>reject(new Error("aborted")));
      });
      return base(url,opts);
    });
    await openThread();
    await act(async()=>vi.advanceTimersByTimeAsync(1801));
    expect(attempts).toBe(2);
    expect(host.textContent).toContain("First message");
    expect(fetch.mock.calls.filter(([url])=>url.endsWith("/posts")).every(([,opts])=>opts.method==="GET")).toBe(true);
  } finally { vi.useRealTimers(); }
});

it("shows only current topic readers in the header, reply reminder and member dialog",async()=>{
  const base=fetch.getMockImplementation();
  fetch.mockImplementation((url,opts)=>{
    if(url.endsWith("/conversations"))return {ok:true,json:async()=>({conversations:[{...thread,kind:"topic",readerIds:["me","a"]}]})};
    if(url.endsWith("/directory"))return {ok:true,json:async()=>({people:[],relationshipOptions:[{key:"siblings",personIds:["a"]}]})};
    return base(url,opts);
  });
  const group={...circle,members:[{personId:"me",displayName:"Sam"},{personId:"a",displayName:"Alex Reed",portrait:"/api/media/object?key=example"},{personId:"b",displayName:"Blake"}]};
  await act(()=>root.render(<ConversationsClient session={{personId:"me"}} initialCircles={[group]} initialCircleId="g" initialConversationId="t"/>));
  expect(host.querySelector(".reader-header").textContent).toContain("2 members · Alex");
  expect(host.querySelector(".reader-to").textContent).toContain("2 members");
  expect(host.querySelector(".reader-header img")).toBeTruthy();
  expect(fetch.mock.calls.some(([url])=>url.endsWith("/directory"))).toBe(false);
  await act(()=>host.querySelector(".reader-to").click());
  const list=host.querySelector(".member-list");
  expect(list.textContent).toContain("Sibling");
  expect(list.textContent).not.toContain("Blake");
  expect(list.querySelectorAll("li")).toHaveLength(2);
});
