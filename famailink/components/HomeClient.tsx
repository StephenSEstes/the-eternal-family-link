"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {CalendarBoard} from "./CalendarBoard";
import {PlanComposer,type Draft} from "./PlanComposer";
import {PlanDiscussion} from "./PlanDiscussion";
import { ActionFeedback } from "./ActionFeedback";
import { FamailinkChrome } from "./FamailinkChrome";
import { finishNavigation } from "@/lib/navigation-timing";
import { useLifeSuggestion } from "./LifeSuggestion";
import { FamilyToday } from "./FamilyToday";
import {agenda,viewed,noticeKey} from "@/lib/home/deck";
import {master} from "./FeatureProgress";
import { useShareUpdates } from "./useShareUpdates";
import { NavigationLabel } from "./NavigationLabel";
import { todayInZone, type GroupItem, type HomeData, type Milestone } from "@/lib/home/calendar";

type EventItem = Extract<GroupItem, { kind: "event" }>;
type Detail = GroupItem | Milestone;
type Panel = "subscriptions" | "message" | Detail;
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const endpoint = () => "/api/home?zone=" + encodeURIComponent(zone());
const asDate = (day: string) => new Date(day + "T12:00:00");
const format = (day: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  asDate(day).toLocaleDateString("en-US", options);
const longDate = (day: string) => format(day, { weekday: "long", month: "long", day: "numeric" });

function eventInfo(item: EventItem) {
  const time = item.time ? new Date("2000-01-01T" + item.time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "All day";
  return [time, item.location].filter(Boolean).join(" · ");
}
function HomeBoard({data,show,inboxError,retry,viewer,reviewed,compose,create}:{
  compose:(text:string)=>void;create:(draft:Draft)=>void;data:HomeData;show:(panel:Panel)=>void;
  inboxError:boolean;retry:()=>void;viewer:string;reviewed:Set<string>
}){
  const [anchor,setAnchor]=useState<string>();
  const highlights=useRef<HTMLDivElement>(null);
  const opener=useRef<HTMLElement|null>(null);
  useEffect(()=>{
    if(anchor===undefined&&opener.current){
      opener.current.focus({preventScroll:true});
      opener.current=null;
    }
  },[anchor]);
  return <>
    <div ref={highlights} hidden={anchor!==undefined}>
      <FamilyToday data={data} viewer={viewer} reviewed={reviewed} show={show} inboxError={inboxError} retry={retry} compose={compose}
        create={kind=>create({kind})}
        calendar={(open,item)=>{
          if(open){
            master(viewer,"Calendar");
            const active=document.activeElement;
            opener.current=active instanceof HTMLElement&&highlights.current?.contains(active)
              ?active:highlights.current?.querySelector<HTMLElement>(".today-card")??null;
          }
          setAnchor(open?(item&&"date" in item?item.date:""):undefined);
        }}/>
    </div>
    <section className="today-board" aria-label="Calendar and announcements" hidden={anchor===undefined}>
      {anchor!==undefined&&<CalendarBoard key={anchor} data={data} anchor={anchor} show={show}
        create={(kind,date)=>create({kind,date})} subscriptions={()=>show("subscriptions")} back={()=>setAnchor(undefined)}/>}
    </section>
  </>;
}

function BirthdayDetails({ item, compose }: { item: Milestone; compose: (target: MessageTarget) => void }) {
  const { photo, connection } = item;
  const name = item.people[0].name;
  const [status, setStatus] = useState<"loading" | "loaded" | "failed">("loading");
  const initials = name.split(/\s+/).filter(Boolean).map(part => part[0]).slice(0, 2).join("");
  const showPhoto = photo && status !== "failed";
  return <>
    <div className="h-birthday-summary">
      <div className="h-portrait">
        {status !== "loaded" && <span aria-hidden="true">{initials}</span>}
        {showPhoto && <Image unoptimized loading="eager" width={144} height={144}
          src={photo.url} alt={photo.headshot ? name : `From ${name}’s family photos`}
          onLoad={() => setStatus("loaded")} onError={() => setStatus("failed")} />}
      </div>
      <div><strong>{longDate(item.date)}</strong><p><button className="h-text" aria-controls="birthday-connection"
        onClick={()=>{const path=document.getElementById("birthday-connection") as HTMLDetailsElement;path.open=!path.open;}}>{item.info}</button></p>
        <small role="status">{!showPhoto ? "No photo available" : status === "loading" ? "Loading photo…"
          : photo.headshot ? "" : "Family photo"}</small>
      </div>
    </div>
    {item.directRecipientId === item.people[0].id
      ? <button className="primary-button" onClick={() => compose({ kind: "private", ...item.people[0] })}>Send birthday message</button>
      : <small>Private messaging is unavailable for this person.</small>}
    <details className="h-connection" id="birthday-connection">
      <summary>How you’re connected</summary>
      {connection?.length ? <ol>
        <li><strong>You</strong></li>
        {connection.map((step, index) => <li key={index}>
          <small>{index ? `${connection[index - 1].name}’s` : "Your"} {step.relationship}</small>
          <strong>{step.name}</strong>
        </li>)}
      </ol> : <p>The family path is unavailable.</p>}
    </details>
  </>;
}

import {sendCalendarMessage,type MessageTarget} from "@/lib/conversations/compose";

function Recipients({data,choose}:{data:HomeData;choose:(target:MessageTarget)=>void}){
  const [names,setNames]=useState<{personId:string;displayName:string}[]>();
  const [error,setError]=useState(false);
  const [search,setSearch]=useState("");
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/conversations/directory",{cache:"no-store",signal:controller.signal}).then(async res=>{
      if(!res.ok)throw Error();
      const result=await res.json();
      if(!controller.signal.aborted)setNames(result.people);
    }).catch(()=>{if(!controller.signal.aborted)setError(true);});
    return ()=>controller.abort();
  },[attempt]);
  const match=(name:string)=>name.toLowerCase().includes(search.trim().toLowerCase());
  return <div className="h-detail">
    <label>Find a relative or group<input type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label>
    <strong>Private message</strong>
    {error?<button onClick={()=>{setError(false);setAttempt(n=>n+1);}}>Retry directory</button>:!names?"Loading relatives…":
      names.filter(p=>match(p.displayName)).map(p=><button key={p.personId} onClick={()=>choose({kind:"private",id:p.personId,name:p.displayName})}>{p.displayName}</button>)}
    <strong>Group message</strong>{data.groups.filter(g=>g.size>1&&match(g.name)).map(g=>
      <button key={g.id} onClick={()=>choose({...g,kind:"group"})}>{g.name} ({g.size})</button>)}
  </div>;
}


function Details({ item, data, compose,viewer,edit,changed }: {viewer:string;edit:(item:GroupItem)=>void;changed:(item:GroupItem)=>void; item: Detail; data: HomeData; compose: (target: MessageTarget) => void }) {
  if ("people" in item) return <div className="h-detail">
    {item.kind === "birthday" ? <BirthdayDetails key={item.people[0].id} item={item} compose={compose} />
      : <><strong>{longDate(item.date)}</strong><p>{item.info}</p></>}
    <div className="h-links">{item.people.map(p => <Link className="secondary-button" key={p.id}
      href={`/tree?personId=${encodeURIComponent(p.id)}`}><NavigationLabel>View {p.name}’s profile</NavigationLabel></Link>)}</div>
  </div>;
  const group = data.groups.find(g => g.id === item.groupId);
  const authorId = item.kind === "event" && item.directRecipientId;
  return <div className="h-detail">
    {item.kind === "event" && <><strong>{longDate(item.date)}</strong><p>{eventInfo(item)}</p></>}
    <small>{group?.name || (item.kind==="event"?"Family event":"Family announcement")} · {item.author} · {new Date(item.createdAt).toLocaleDateString()}</small>
    <p className="h-body">{item.text}</p>
    {authorId && <button className="primary-button" onClick={() => compose({ kind: "private", id: authorId, name: item.author })}>
      Message {item.author} privately
    </button>}
    {!item.plan && item.kind === "event" && group && group.size > 1 &&
      <button onClick={() => compose({ kind: "group", ...group })}>Message entire group</button>}
    {item.plan&&<PlanDiscussion viewer={viewer} today={data.today} item={item} edit={()=>edit(item)} changed={changed}/>}
    {item.kind==="announcement" && item.recipients && <details><summary>Recipients at posting ({item.recipients.length})</summary><p>{item.recipients.join(", ")}</p></details>}
  </div>;
}

function HomeDialog({ draft, panel, data, close, saved, suggest, viewer, sent,edit,changed }: {
  edit:(item:GroupItem)=>void;changed:(item:GroupItem)=>void;
  draft:string; viewer: string; sent: (result: string) => void;
  suggest:ReturnType<typeof useLifeSuggestion>["suggest"];
  panel: Panel; data: HomeData; close: () => void; saved: (result: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const request = useRef<{ body: string; id: string } | null>(null);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState<MessageTarget | null>(null);
  const title = typeof panel === "object" ? panel.title : panel==="message"?"New message":"Your subscriptions";
  const [review,setReview]=useState<{text:string;members:{personId:string;displayName:string}[]}|null>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector("input")?.focus();
    return () => el.close();
  }, []);

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!target || lock.current) return;
    const text = String(new FormData(e.currentTarget).get("message") || "").trim();
    if (!text) return setError("Write a message before sending.");
    lock.current = true;
    setError("");
    if(target.kind==="group"&&!review){
      setPending("Checking group…");
      try{
        const res=await fetch("/api/conversations/circles/"+encodeURIComponent(target.id),{cache:"no-store"});
        if(!res.ok)throw Error();
        const {circle}=await res.json();
        if(circle.circleId!==target.id||circle.members.length<2||!circle.members.some((m:{personId:string})=>m.personId===viewer))throw Error();
        setReview({text,members:circle.members});
      }catch{setError("Couldn’t confirm the audience. Check the group in Share before sending.");}
      finally{lock.current=false;setPending("");}
      return;
    }
    if(review&&text!==review.text){setReview(null);lock.current=false;return;}
    setPending("Sending message…");
    try {
      const recipients=target.kind==="group"?review!.members.map(m=>m.personId):[viewer,target.id];
      const body=JSON.stringify([target.id,text,recipients]);
      if(request.current?.body!==body)request.current={body,id:crypto.randomUUID()};
      await sendCalendarMessage(target,viewer,data.viewerName,title,text,request.current.id,recipients);
    } catch (err) {
      lock.current = false;
      setPending("");
      setError(err instanceof TypeError || err instanceof SyntaxError
        ? "Send couldn’t be confirmed. Check Share before retrying. Your draft is still here."
        : (err as Error).message);
      return;
    }
    sent(`Message sent to ${target.name}.`);
    if(target.kind==="group")suggest(text,"Conversation");
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return;
    const form = new FormData(e.currentTarget);
    const changes=data.people.filter(p=>form.has("follow:"+p.id)!==p.subscribed).map(p=>({id:p.id,subscribed:!p.subscribed}));
    if(!changes.length)return close();
    lock.current=true;setError("");setPending("Saving subscriptions…");
    try{
      const payload={changes};
      const body = JSON.stringify(payload);
      if (request.current?.body !== body) request.current = { body, id: crypto.randomUUID() };
      const response = await fetch(endpoint(), {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, id: request.current.id }),
      });
      if (response.status === 401) throw new Error("Your session ended. Sign in again to save.");
      if(response.status===400)throw Error("Your family list changed. Reopen Home and try again.");
      if (!response.ok || !(await response.json()).ok) throw new Error("Save could not be confirmed. Retry with the same details.");
      saved("Subscriptions updated.");
    } catch (err) {
      setError(err instanceof TypeError ? "Connection interrupted. Your draft is ready to retry." : (err as Error).message);
      setPending("");
      lock.current = false;
    }
  }

  return <dialog ref={ref} aria-labelledby="home-title" onCancel={e => { e.preventDefault(); if (!lock.current) close(); }}>
    <div className="h-heading"><h2 id="home-title">{title}</h2><button aria-label="Close" disabled={!!pending} onClick={close}>×</button></div>
    {typeof panel === "object" || panel==="message" ? target ? <form className="h-detail" onSubmit={send}>
      <strong>{target.kind === "private" ? `Private message to ${target.name}` : `Entire group · ${target.name} (${target.size} members)`}</strong>
      <label>Message<textarea name="message" autoFocus required maxLength={2000} disabled={!!pending} readOnly={!!review}
        onInput={() => setError("")}
        defaultValue={typeof panel==="object"&&panel.kind === "birthday" ? `Happy birthday, ${target.name.split(/\s+/)[0]}!` : draft} /></label>
      {review&&<p>Send to {review.members.filter(m=>m.personId!==viewer).map(m=>m.displayName).join(", ")}?</p>}
      <small>This starts a new topic in Share.</small>
      <ActionFeedback pending={pending} message={error} error />
      <div className="h-links">
        <button type="button" disabled={!!pending} onClick={() => { if(review)setReview(null);else setTarget(null); setError(""); }}>{review?"Keep editing":"Cancel"}</button>
        <button className="primary-button" disabled={!!pending}>{target.kind === "group" ? review?"Send to group":"Review recipients" : "Send privately"}</button>
      </div>
    </form> : panel==="message"?<Recipients data={data} choose={setTarget}/>:<Details viewer={viewer} edit={edit} changed={changed} item={panel} data={data} compose={setTarget} /> :
      <form onSubmit={submit}>
        <fieldset className="h-detail" disabled={!!pending}>

            <p>Show birthdays and anniversaries when people you follow share those dates with you.</p>
            {data.people.length > 8 && <label>Find a relative<input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>}
            <div className="h-options">
              {data.people.map(p => <label className="h-follow" key={p.id} hidden={!p.name.toLowerCase().includes(query.trim().toLowerCase())}>
                <input type="checkbox" name={"follow:" + p.id} defaultChecked={p.subscribed} />{p.name}<small>{p.relation}</small>
              </label>)}
              {!data.people.length && <p>No relatives available.</p>}
            </div>
            <small>Following someone also lets you receive their new announcements. Group events stay separate.</small>
        </fieldset>
        <ActionFeedback pending={pending} message={error} error />
        <div className="h-links">
          <button type="button" disabled={!!pending} onClick={close}>Cancel</button>
          <button className="primary-button" disabled={!!pending}>{pending || "Save changes"}</button>
        </div>
      </form>}
  </dialog>;
}

export function HomeClient({ username, personId, notices, initialData }: {
  username: string; personId: string; notices?: React.ReactNode; initialData?: HomeData;
}) {
  const life=useLifeSuggestion(personId);
  const [creation,create]=useState<Draft>();
  const [draft,setDraft]=useState("");
  const [data, setData] = useState<HomeData | null>(null);
  useEffect(() => { if (data) finishNavigation("home"); }, [data]);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [reviewed,setReviewed]=useState(()=>new Set<string>());
  useEffect(()=>{setReviewed(viewed(personId));},[personId]);
  const swipe=useRef<{x:number;y:number}|null>(null);
  function review(next:Panel){
    setDraft("");
    if(typeof next==="object"){
      viewed(personId,next);
      setReviewed(current=>new Set([...current,noticeKey(next)]));
      master(personId,"Calendar");
    }
    setMessage("");setPanel(next);
  }
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const refresh = () => { setVersion(n => n + 1); setError(""); setData(null); };
  const [inboxError,setInboxError]=useState(false);
  const inboxRequest=useRef(0);
  useEffect(()=>()=>{inboxRequest.current++;},[personId,version]);
  useShareUpdates(data?personId:"",async()=>{
    const seq=++inboxRequest.current;
    try{
      const res=await fetch("/api/conversations/unread?home=1",{cache:"no-store"});
      if(res.status===401){window.location.assign("/login");throw Error();}
      if(!res.ok)throw Error();
      const inbox=await res.json();
      if(inbox.viewer!==personId||!Array.isArray(inbox.chats))throw Error();
      if(inboxRequest.current===seq){
        setData(d=>d&&({...d,inbox}));setInboxError(false);
      }
      return true;
    }catch{
      if(inboxRequest.current===seq){
        setInboxError(true);setData(d=>d&&({...d,inbox:undefined}));
      }
      throw Error("home_inbox_unavailable");
    }
  });
  useEffect(() => {
    // Confirm the browser's date before rendering. Never reuse boot data after a write or refresh.
    if (version === 0 && initialData && initialData.today === todayInZone(zone())) {
      setData(initialData);
      return;
    }
    const controller = new AbortController();
    async function load() {
      try {
        const r = await fetch(endpoint(), { cache: "no-store", signal: controller.signal });
        if (r.status === 401) { window.location.assign("/login"); return; }
        if (!r.ok) throw new Error();
        const result: HomeData = await r.json();
        if (!controller.signal.aborted) setData(result);
      } catch {
        if (!controller.signal.aborted) setError("Home couldn’t load. Please try again.");
      }
    }
    void load();
    return () => controller.abort();
  }, [version, initialData]);
  useEffect(() => {
    if (!data || panel || creation) return;
    const checkDay = () => { if (todayInZone(zone()) !== data.today) refresh(); };
    const timer = window.setInterval(checkDay, 60000);
    window.addEventListener("focus", checkDay);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", checkDay); };
  }, [data, panel,creation]);
  return <main className="shell">
    <FamailinkChrome active="home" username={username} personId={personId} unread={data?.inbox?.unread??0}
      highlights={data?agenda(data,reviewed,Date.now()).count:0}/>
    <div className="family-home" onTouchStart={e=>{const t=e.touches[0];swipe.current=t?{x:t.clientX,y:t.clientY}:null;}}
      onTouchEnd={e=>{const t=e.changedTouches[0],from=swipe.current;
        if(from&&t&&t.clientX-from.x>Math.max(75,2*Math.abs(t.clientY-from.y))){
          if(panel&&typeof panel==="object")e.currentTarget.querySelector<HTMLButtonElement>('dialog [aria-label="Close"]')?.click();
          if(creation||panel)return;
          e.currentTarget.querySelector<HTMLButtonElement>(".calendar-return")?.click();
        }
      }}>
      <ActionFeedback message={message} floating />
      {life.panel}
      {!data && !error && <ActionFeedback pending="Loading your family calendar…" />}
      {error && <div className="h-tip"><ActionFeedback message={error} error /><button onClick={refresh}>Try again</button></div>}
      {data && <HomeBoard create={create} compose={text=>{review("message");setDraft(text);}} key={personId} reviewed={reviewed} viewer={personId} inboxError={inboxError} retry={()=>{setInboxError(false);refresh();}} data={data} show={review} />}
      {notices}
      {creation&&data&&<PlanComposer viewer={personId} draft={creation} today={data.today} groups={data.groups} suggest={life.suggest}
        close={()=>create(undefined)} saved={result=>{create(undefined);setMessage(result);refresh();}}/>}
      {panel && data && <HomeDialog edit={item=>{setPanel(null);create({kind:item.kind,item});}}
        changed={item=>{setPanel(item);setData({...data,items:data.items.map(i=>i.id===item.id?item:i)});}} draft={draft} panel={panel} data={data} viewer={personId} suggest={life.suggest} close={() => setPanel(null)}
        sent={result => { setPanel(null); setMessage(result); }}
        saved={result => { setPanel(null); setMessage(result); refresh(); }} />}
    </div>
  </main>;
}
