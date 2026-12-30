// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {PersonalWelcome} from "@/components/PersonalWelcome";
import {homeNotice} from "@/lib/home/welcome";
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
vi.mock("next/link",()=>({ default: ({children,href,className,onClick,"aria-current":current})=><a onClick={onClick} href={href} className={className} aria-current={current}>{children}</a>,useLinkStatus:()=>({pending:false}) }));
vi.mock("next/image",()=>({ default:({src,alt,onError,onLoad})=><img src={src} alt={alt} onError={onError} onLoad={onLoad}/> }));
let host, root, data, writes;
const click = async el=>{ await act(async()=>{el.click();}); };
const button = name=>[...host.querySelectorAll("button")].find(b=>b.textContent.trim()===name);
const submit = async()=>{ await act(async()=>{host.querySelector("form").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));}); };
async function calendar(){
  await click(host.querySelector('[aria-label="Plan"]'));await click(button("View full calendar"));
}
async function add(kind){
  await click(host.querySelector(".calendar-plus"));
  await click([...host.querySelectorAll(".calendar-add>button")].find(b=>b.textContent.includes("New "+kind)));
}
async function render(){
  const view=await HomePage();
  await act(async()=>root.render(view));
}
beforeEach(()=>{
  localStorage.clear();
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
  expect(button("Install Famailink")).toBeUndefined();
  expect(host.querySelector(".memory-launch")).toBeNull();
  expect(host.querySelector('nav a[href="/"]').textContent).toContain("Home");
  await calendar();await click(host.querySelector(".h-entry"));
  expect(host.querySelector("dialog a").getAttribute("href")).toBe("/tree?personId=a");
  expect(host.querySelector("dialog").textContent).toContain("No photo available");
  expect(host.querySelector("dialog img")).toBeNull();
});
it("keeps the Home card short, advances without marking read, and links to the exact chat",async()=>{
  data.inbox={unread:3,chats:[
    {direct:true,topic:"direct",group:"pair",label:"Emma",title:"Dinner",count:2},
    {direct:false,topic:"photos",group:"family",label:"Family",title:"Album",count:1}
  ]};
  await render();
  const card=()=>host.querySelector(".today-card");
  expect(card().textContent).toContain("Message from Emma");
  expect(card().querySelector("a").getAttribute("href")).toBe("/conversations?circleId=pair&conversationId=direct");
  expect(host.querySelector('a[href="/conversations"] .nav-unread').textContent).toBe("3");
  expect(host.textContent).not.toContain("2 unread chats");
  expect(card().textContent).not.toContain("Dinner");
  await click(button("Next"));
  expect(card().querySelector("a").getAttribute("href")).toBe("/conversations?circleId=family&conversationId=photos");
  await act(()=>card().dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowDown",bubbles:true})));
  expect(card().textContent).toContain("Memories");
  expect(host.querySelector(".agenda-item").textContent).toContain("Alice’s birthday");
  expect(host.querySelector(".h-entry")).toBeNull();
  expect(writes).toEqual([]);
  expect(host.querySelector(".today-board").hidden).toBe(true);
  await click(host.querySelector(".agenda-item"));
  expect(host.querySelector(".h-entry").textContent).toContain("Alice");
  expect(host.querySelector(".h-entry").textContent).toContain("Turns 30");
  expect(host.querySelector(".today-board").hidden).toBe(false);
});
it("shows direct and group message photos with the existing preview preference and exact links",async()=>{
  data.inbox={unread:2,chats:[
    {direct:true,topic:"dm",group:"pair",label:"Sender",photo:"/direct",count:1},
    {direct:false,topic:"group",group:"family",label:"Group",photo:"/group",count:1}
  ]};
  await render();
  const photo=()=>host.querySelector(".today-card img")?.getAttribute("src");
  expect(photo()).toBe("/direct");
  await click(button("Hide preview"));expect(photo()).toBeUndefined();
  await click(button("Next"));expect(photo()).toBeUndefined();
  await click(button("Show preview"));expect(photo()).toBe("/group");
  expect(host.querySelector(".today-card a").getAttribute("href")).toContain("conversationId=group");
  expect(writes).toEqual([]);
});
it("continues with the next remaining unread and never restores a read card",async()=>{
  const chats=["first","second","third"].map(topic=>({direct:false,group:"family",topic,label:topic,count:1}));
  data.inbox={unread:3,chats};
  await render();await click(button("Next"));
  const visit=async remaining=>{
    const link=host.querySelector(".today-card a");
    link.addEventListener("click",e=>e.preventDefault());
    await click(link);
    await act(()=>root.render(null));
    data={...data,inbox:{unread:remaining.length,chats:remaining}};
    await render();
  };
  await visit([chats[0],chats[2]]);
  expect(host.querySelector(".today-card a").getAttribute("href")).toContain("conversationId=third");
  await visit([chats[0]]);
  expect(host.querySelector(".today-card a").getAttribute("href")).toContain("conversationId=first");
  await visit([]);
  expect(host.querySelector(".today-card").textContent).toContain("Memories");
  expect(fetch.mock.calls.some(([url])=>url.includes("/circles/"))).toBe(false);
  expect(writes).toEqual([]);
});
it("keeps consent and activity reset in Settings and reflects saved changes only",async()=>{
  const state={revision:3,interview:{homeAI:homeNotice,work:"",now:"",interests:["Travel"],goals:[]},memories:[]};
  localStorage.setItem("fl.home.actions.me.less",'["photo"]');
  fetch.mockResolvedValueOnce(Response.json(state));
  await act(async()=>root.render(<PersonalWelcome viewer="me" settings/>));
  expect(button("Turn off AI for Home")).toBeTruthy();
  expect(host.textContent).toContain("30 days");
  await click(button("Reset activity preferences"));
  expect(localStorage.getItem("fl.home.actions.me.less")).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
  fetch.mockResolvedValueOnce(new Response("",{status:409}));
  await click(button("Turn off AI for Home"));
  expect(host.textContent).toMatch(/Reload Settings/);
  expect(button("Turn off AI for Home")).toBeTruthy();
  fetch.mockResolvedValueOnce(Response.json({...state,revision:4,interview:{...state.interview,homeAI:undefined}}));
  await click(button("Turn off AI for Home"));
  expect(button("Turn on AI for Home")).toBeTruthy();
  expect(JSON.parse(fetch.mock.calls.at(-1)[1].body)).toMatchObject({op:"homeAI",enabled:false,revision:3,viewer:"me",notice:homeNotice});
});
it("gives a shared birthday one For You card and excludes the banner and generic writing prompts",async()=>{
  const entry=(name,date)=>({...data.milestones[0],date,title:name+"’s birthday",people:[{id:name,name}]});
  data.milestones=[entry("Chris","2027-01-01"),entry("Kai","2027-01-05"),entry("Sue","2027-01-05")];
  await render();
  expect(host.querySelector(".agenda-item").textContent).toContain("Chris");
  const card=host.querySelector(".today-card");
  expect(card.textContent).toContain("Kai · Sue");
  expect(card.textContent).not.toMatch(/Chris|Write a memory/);
  await click(button("View calendar"));
  expect(host.querySelector(".today-board").hidden).toBe(false);
});
it("opens a day in place and keeps the calendar when canceling events and announcements",async()=>{
  await render();await calendar();
  const board=host.querySelector(".today-board");
  await click(button("Month"));
  const day=()=>board.querySelector('time[datetime="2026-12-20"]')?.closest("button");
  await click(day());
  expect(board.querySelector(".cal-grid")).toBeNull();
  expect(board.querySelector(".h-entry").textContent).toContain("Alice");
  await click(board.querySelector(".cal-day-add"));
  expect(host.querySelector('form [name="date"]').value).toBe("2026-12-20");
  await click(button("Cancel"));await click(button("‹ Back to month"));
  expect(day()).toBeTruthy();
  await click(button("Announcements"));
  await click(board.querySelector('[aria-label="Add event or announcement"]'));
  await click([...board.querySelectorAll(".calendar-add>button")].find(b=>b.textContent.includes("New announcement")));
  expect(host.querySelector('form [name="through"]')).toBeTruthy();
  await click(button("Cancel"));
  expect(button("Announcements").getAttribute("aria-pressed")).toBe("true");
  expect(host.querySelector(".today-card").closest("[hidden]")).toBeTruthy();
  expect(writes).toEqual([]);
});
it("keeps Plan in the rotation and returns to the card after calendar drill-down",async()=>{
  await render();
  await click(host.querySelector('[aria-label="Connect"]'));
  await click(button("Next"));await click(button("Next"));
  const calendar=host.querySelector(".today-board");
  expect(calendar.hidden).toBe(true);
  expect(host.querySelector(".plan-summary").textContent).toBe("Alice turns 30 today.");
  expect(host.textContent).not.toMatch(/Full calendar & announcements|Personalized with OpenAI|Personalize Home/);
  expect(host.querySelector(".brief-dates").textContent).toContain("Alice turns 30");
  const card=host.querySelector(".today-card");
  await click(button("View full calendar"));expect(calendar.hidden).toBe(false);
  expect(card.closest("[hidden]")).toBeTruthy();
  expect(calendar.closest("[hidden]")).toBeNull();
  await click(button("‹ Back to card"));expect(calendar.hidden).toBe(true);
  expect(card.closest("[hidden]")).toBeNull();
  expect(host.querySelector(".today-card")).toBe(card);
  expect(host.querySelector('[aria-label="Plan"]').getAttribute("aria-pressed")).toBe("true");
  await click(button("Next"));
  expect(host.querySelector('[aria-label="Play"]').getAttribute("aria-pressed")).toBe("true");
  await click(button("Previous"));
  expect(button("View full calendar")).toBeTruthy();
  expect(calendar.hidden).toBe(true);
  await act(()=>host.querySelector(".today-card").dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowDown",bubbles:true})));
  await click(button("Next"));
  expect(host.querySelector('[aria-label="For you"]').getAttribute("aria-pressed")).toBe("true");
  expect(writes).toEqual([]);
});
it("shows distant birthdays without turning them into unread alerts",async()=>{
  data.milestones[0].date="2027-01-10";
  await render();
  expect(host.querySelector(".agenda-item").textContent).toContain("In 21 days");
  expect(host.querySelector('nav a[href="/"]').textContent).toBe("Home");
});
it("plays a round with Previous and Next, keeps the answer and never posts guesses",async()=>{
  data.people.push({id:"j",name:"Jo",subscribed:true},{id:"l",name:"Lou",subscribed:true});
  data.milestones.push({title:"Jo’s birthday",kind:"birthday",people:[{id:"j",name:"Jo"}],date:"2026-12-24",info:"Turns 19",
    connection:[{name:"June",relationship:"mother"},{name:"Jo",relationship:"son"}]});
  await render();
  await click(host.querySelector('[aria-label="Play"]'));
  expect(host.querySelector(".today-card").textContent).toContain("1 of 3");
  await click(button("Hint"));
  expect(host.querySelector(".quiz-hint")).toBeTruthy();
  await click(host.querySelector(".quiz-choices button"));
  const feedback=host.querySelector(".home-answer").textContent;
  await click(button("Next"));
  expect(host.querySelector(".today-card").textContent).toContain("2 of 3");
  await click(button("Previous"));
  expect(host.querySelector(".home-answer").textContent).toBe(feedback);
  await click(button("Next"));await click(button("Reveal answer"));await click(button("Next"));await click(button("Skip"));
  expect(button("Play again")).toBeTruthy();
  expect(host.querySelector(".quiz-bonus")).toBeNull();
  await click(button("Next"));
  expect(host.querySelector('[aria-label="For you"]').getAttribute("aria-pressed")).toBe("true");
  expect(writes).toEqual([]);
});
it("keeps a targeted invitation optional, after the round, with no automatic save or repeat that week",async()=>{
  data.people.push({id:"j",name:"Jo",subscribed:true});
  localStorage.setItem("fl.play.me",JSON.stringify({round:3,skill:0,recent:[]}));
  await render();
  const offer={postId:"p",fileId:"photo",reason:"You shared this photo.",gap:"names",url:"/protected"};
  fetch.mockResolvedValueOnce({ok:true,json:async()=>({photos:[],mystery:offer})});
  await click(host.querySelector('[aria-label="Play"]'));
  expect(host.querySelector(".quiz-bonus")).toBeNull();
  await click(host.querySelector(".quiz-choices button"));await click(button("Next"));
  expect(host.querySelector(".quiz-bonus").textContent).toContain("You shared this photo");
  await click(button("Pass"));
  expect(host.querySelector(".quiz-bonus")).toBeNull();
  for(let i=0;i<4;i++){
    await click(button("Play again"));
    await click(host.querySelector(".quiz-choices button"));
    await click(button("Next"));
    expect(host.querySelector(".quiz-bonus")).toBeNull();
  }
  expect(writes).toEqual([]);
  expect(JSON.stringify(localStorage)).not.toContain(offer.reason);
});
it("puts Memories between Share and Tree while keeping privacy in the initials menu",async()=>{
  await render();
  expect([...host.querySelectorAll("nav a")].map(link=>[link.textContent,link.getAttribute("href")])).toEqual([
    ["Home1","/"],["Share","/conversations"],["Memories","/memories"],["Family Tree","/tree"],["Coming","/coming"]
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
  await calendar();await click(host.querySelector(".h-entry"));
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
  await calendar();await click(host.querySelector(".h-entry"));
  await act(async()=>host.querySelector("dialog img").dispatchEvent(new Event("load")));
  expect(host.querySelector("dialog").textContent).toContain("Family photo");
  await click(host.querySelector('[aria-label="Close"]'));
  await click(host.querySelectorAll(".h-entry")[1]);
  expect(host.querySelector("dialog img,dialog ol")).toBeNull();
});
function eventData() {
  data.milestones=[];
  data.items=[{kind:"event",id:"dinner",title:"Dinner",groupId:"family",author:"Alice",directRecipientId:"a",
    date:data.today,time:"",location:"",text:"At the lake",createdAt:"2026-12-20T00:00:00Z"}];
}
const pair=()=>Response.json({circle:{circleId:"pair",members:[{personId:"me"},{personId:"a"}]}});
const sent=()=>Response.json({conversation:{conversationId:"topic"}});
it("opens an editable birthday greeting and uses only the exact pair on send",async()=>{
  data.milestones[0].directRecipientId="a";
  await render();
  await calendar();await click(host.querySelector(".h-entry"));
  await click(button("Send birthday message"));
  const draft=host.querySelector("dialog textarea");
  expect(draft.value).toContain("Happy birthday");
  expect(writes).toEqual([]);
  draft.value="Have a wonderful day!";
  fetch.mockResolvedValueOnce(pair()).mockResolvedValueOnce(sent());
  await submit();
  const calls=fetch.mock.calls.slice(-2);
  expect(calls[0][0]).toBe("/api/conversations/circles");
  expect(JSON.parse(calls[0][1].body).memberPersonIds).toEqual(["a"]);
  expect(calls[1][0]).toBe("/api/conversations/circles/pair/conversations");
  expect(JSON.parse(calls[1][1].body)).toEqual({title:"Alice’s birthday",initialMessage:"Have a wonderful day!",
    requestId:expect.any(String),viewer:"me",recipients:["me","a"],directRecipient:"a"});
  expect(host.textContent).toContain("Message sent to Alice");
});
it("keeps a private event draft private even on failure, then retries to the author",async()=>{
  eventData();
  await render();
  await calendar();await click(host.querySelector(".h-entry"));
  await click(button("Message Alice privately"));
  const draft=host.querySelector("dialog textarea");
  draft.value="Can I arrive early?";
  fetch.mockResolvedValueOnce(Response.json({circle:{circleId:"family",members:[{personId:"me"},{personId:"a"},{personId:"b"}]}}));
  const count=fetch.mock.calls.length;
  await submit();
  expect(fetch).toHaveBeenCalledTimes(count+1);
  expect(host.querySelector('dialog [role="alert"]')).toBeTruthy();
  expect(draft.value).toBe("Can I arrive early?");
  fetch.mockResolvedValueOnce(pair()).mockResolvedValueOnce(sent());
  await submit();
  expect(fetch.mock.calls.at(-1)[0]).toBe("/api/conversations/circles/pair/conversations");
});
it("uses the original event group, names the audience and blocks a second send",async()=>{
  eventData();
  data.groups.unshift({id:"other",size:3,name:"Other"});
  await render();
  await calendar();await click(host.querySelector(".h-entry"));
  await click(button("Message entire group"));
  expect(host.querySelector("dialog").textContent).toContain("Family (2 members)");
  await submit();
  expect(writes).toEqual([]);
  const message=host.querySelector("textarea");
  expect(host.querySelector('[role="alert"]').textContent).toContain("Write a message");
  message.value="See you there!";
  await act(async()=>message.dispatchEvent(new Event("input",{bubbles:true})));
  expect(host.querySelector('[role="alert"]')).toBeNull();
  fetch.mockResolvedValueOnce(Response.json({circle:{circleId:"family",members:[{personId:"me"},{personId:"a",displayName:"Alice"}]}}));
  await submit();
  expect(host.querySelector("dialog").textContent).toContain("Send to Alice?");
  expect(message.readOnly).toBe(true);
  let finish;
  fetch.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  const count=fetch.mock.calls.length;
  await submit();
  await submit();
  expect(fetch).toHaveBeenCalledTimes(count+1);
  const [url,opts]=fetch.mock.calls.at(-1);
  expect(url).toBe("/api/conversations/circles/family/conversations");
  expect(JSON.parse(opts.body)).toEqual({title:"Dinner",initialMessage:"See you there!",requestId:expect.any(String),viewer:"me",recipients:["me","a"]});
  await act(async()=>finish(sent()));
  expect(host.textContent).toContain("Message sent to Family");
});
it("keeps the group option when the author cannot receive a direct message",async()=>{
  eventData();
  delete data.items[0].directRecipientId;
  await render();
  await calendar();await click(host.querySelector(".h-entry"));
  expect(button("Message Alice privately")).toBeUndefined();
  expect(button("Message entire group")).toBeTruthy();
});
it("keeps a failed event draft and reuses its id on retry",async()=>{
  await render();await add("event");
  const f=host.querySelector("form");
  f.elements.title.value="Dinner";
  f.elements.groupId.value="family";
  await act(async()=>f.elements.groupId.dispatchEvent(new Event("change",{bubbles:true})));
  await submit();expect(writes).toHaveLength(0);expect(host.querySelector(".cal-review").textContent).toContain("Alice");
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
  await render();await calendar();await click(button("Manage subscriptions"));
  await click(host.querySelector('[name="follow:a"]'));
  data={...data,milestones:[]};
  await submit();
  expect(writes[0].changes).toEqual([{id:"a",subscribed:false}]);
  await calendar();expect(host.textContent).toContain("No upcoming dates");
});
it("shows load failure, retries and posts to subscribers without a group",async()=>{
  fetch.mockRejectedValueOnce(Error("unavailable"));await render();
  await click(button("Try again"));
  await add("announcement");
  const f=host.querySelector("form");
  f.elements.title.value="News";expect(f.elements.groupId.value).toBe("");f.elements.text.value="Welcome!";
  await submit();expect(writes).toHaveLength(0);
  await submit();
  expect(writes[0]).toMatchObject({recipientIds:["a"],kind:"announcement",text:"Welcome!"});
  expect(host.textContent).toContain("Announcement posted.");
});
