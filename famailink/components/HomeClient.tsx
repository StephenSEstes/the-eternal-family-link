"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnnouncementAudience, useAudience } from "./AnnouncementAudience";
import { MemoryButton } from "./PhotoMemories";
import { ActionFeedback } from "./ActionFeedback";
import { FamailinkChrome } from "./FamailinkChrome";
import { finishNavigation } from "@/lib/navigation-timing";
import { InstallFamailink } from "./InstallFamailink";
import { useLifeSuggestion } from "./LifeSuggestion";
import { lifeTypes } from "@/lib/family/life";
import { Hills, HomeIcon } from "./HomeArt";
import { NavigationLabel } from "./NavigationLabel";
import { addDays, todayInZone, type GroupItem, type HomeData, type Milestone } from "@/lib/home/calendar";

type EventItem = Extract<GroupItem, { kind: "event" }>;
type Detail = GroupItem | Milestone;
type Panel = "event" | "announcement" | "subscriptions" | Detail;
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const endpoint = () => "/api/home?zone=" + encodeURIComponent(zone());
const asDate = (day: string) => new Date(day + "T12:00:00");
const format = (day: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  asDate(day).toLocaleDateString("en-US", options);
const longDate = (day: string) => format(day, { weekday: "long", month: "long", day: "numeric" });
const when = (day: string, today: string) => day === today ? "Today" : day === addDays(today, 1) ? "Tomorrow" : format(day, { weekday: "long" });
function eventInfo(item: EventItem) {
  const time = item.time ? new Date("2000-01-01T" + item.time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "All day";
  return [time, item.location].filter(Boolean).join(" · ");
}
const groupName = (data: HomeData, id: string) => data.groups.find(g => g.id === id)?.name;

function HomeBoard({ data, show }: { data: HomeData; show: (panel: Panel) => void }) {
  const { today, viewerName, milestones, items, groups } = data;
  const events = items.filter((e): e is EventItem => e.kind === "event");
  const notices = items.filter(n => n.kind === "announcement");
  const schedule = [...milestones, ...events].sort((a,b) => a.date.localeCompare(b.date)
    || (a.kind === "event" ? a.time : "").localeCompare(b.kind === "event" ? b.time : ""));
  const counts = (["birthday","anniversary","event"] as const).map(kind => {
    const n = schedule.filter(m => m.kind === kind).length;
    const plural = kind === "anniversary" ? "anniversaries" : kind + "s";
    return n ? `${n} ${n === 1 ? kind : plural}` : "";
  }).filter(Boolean).join(" · ");
  const news = useRef<HTMLElement>(null);

  return <>
    <div className="h-hero">
      <Hills />
      <p className="h-date">{longDate(today)}</p>
      <h1>{viewerName ? `Hello, ${viewerName.split(/\s+/)[0]}!` : "Welcome home!"}</h1>
      <p>{counts || "Your next 30 days are clear."}</p>
      <div className="h-quick-actions">
        <button className="h-quick" onClick={() => {
          news.current?.focus({ preventScroll: true });
          news.current?.scrollIntoView({ block: "start" });
        }}><HomeIcon kind="speaker" /> Announcements ({notices.length})</button>
        <InstallFamailink />
        {!!groups.length && <MemoryButton/>}
      </div>
    </div>
    {!groups.length && <p className="h-tip">To add events, <Link href="/conversations">join or create a group in Share</Link>.</p>}
    <div className="h-columns">
      <section className="h-panel" aria-label="Upcoming dates">
        <div className="h-head">
          <div><h2>Next 30 days</h2><small>{format(today)} – {format(addDays(today,29))}</small></div>
          <button className="primary-button" disabled={!groups.length} onClick={() => show("event")}><HomeIcon kind="plus" />Add event</button>
        </div>
        {schedule.map(item => <button key={item.kind === "event" ? item.id : item.kind + item.people.map(p => p.id).join(":")}
          className={`h-entry${item.date === today ? " h-today" : ""}`} onClick={() => show(item)}>
          <time className="h-day" dateTime={item.date}>{format(item.date,{ month: "short" })}<b>{asDate(item.date).getDate()}</b></time>
          <span className={`h-symbol h-${item.kind}`}><HomeIcon kind={item.kind} size={23} /></span>
          <span><strong>{item.title}</strong><small>{when(item.date,today)} · {item.kind === "event" ? eventInfo(item) : item.info}</small></span>
          <HomeIcon kind="next" />
        </button>)}
        {!schedule.length && <p className="h-blank">No upcoming dates. Add an event or check who you subscribe to.</p>}
        <div className="h-foot"><button className="h-text" onClick={() => show("subscriptions")}><HomeIcon kind="people" />Manage subscriptions</button></div>
      </section>

      <section ref={news} tabIndex={-1} className="h-panel" aria-label="Announcements">
        <div className="h-head"><h2>Announcements</h2><button aria-label="Post announcement"
          onClick={() => show("announcement")}><HomeIcon kind="plus" />Post</button></div>
        {notices.map(n => {
          const day = todayInZone(zone(), new Date(n.createdAt));
          const stamp = day === today ? "Today" : day === addDays(today,-1) ? "Yesterday" :
            format(day, { month: "short", day: "numeric", year: "numeric" });
          return <button className="h-note" key={n.id} onClick={() => show(n)}>
            <span className="h-by">
              <span aria-hidden="true" className="h-symbol">{n.author.split(/\s+/).slice(0,2).map(w => w[0]).join("").toUpperCase()}</span>
              <span>{n.author}<small>{groupName(data,n.groupId) || "Family announcement"} · {stamp}</small></span><HomeIcon kind="next" />
            </span>
            <strong>{n.title}</strong><span className="h-body">{n.text}</span>
          </button>;
        })}
        {!notices.length && <p className="h-blank">No announcements yet. Post a note to your subscribers.</p>}
      </section>
    </div>
  </>;
}

function BirthdayDetails({ item }: { item: Milestone }) {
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
      <div><strong>{longDate(item.date)}</strong><p>{item.info}</p>
        <small role="status">{!showPhoto ? "No photo available" : status === "loading" ? "Loading photo…"
          : photo.headshot ? "" : "Family photo"}</small>
      </div>
    </div>
    <section className="h-connection">
      <h3>How you’re connected</h3>
      {connection?.length ? <ol>
        <li><strong>You</strong></li>
        {connection.map((step, index) => <li key={index}>
          <small>{index ? `${connection[index - 1].name}’s` : "Your"} {step.relationship}</small>
          <strong>{step.name}</strong>
        </li>)}
      </ol> : <p>The family path is unavailable.</p>}
    </section>
  </>;
}

function Details({ item, data }: { item: Detail; data: HomeData }) {
  if ("people" in item) return <div className="h-detail">
    {item.kind === "birthday" ? <BirthdayDetails key={item.people[0].id} item={item} />
      : <><strong>{longDate(item.date)}</strong><p>{item.info}</p></>}
    <div className="h-links">{item.people.map(p => <Link className="secondary-button" key={p.id}
      href={`/tree?personId=${encodeURIComponent(p.id)}`}><NavigationLabel>View {p.name}’s profile</NavigationLabel></Link>)}</div>
  </div>;
  return <div className="h-detail">
    {item.kind === "event" && <><strong>{longDate(item.date)}</strong><p>{eventInfo(item)}</p></>}
    <small>{groupName(data,item.groupId) || "Family announcement"} · {item.author} · {new Date(item.createdAt).toLocaleDateString()}</small>
    <p className="h-body">{item.text}</p>
    {item.kind==="announcement" && item.recipients && <details><summary>Recipients at posting ({item.recipients.length})</summary><p>{item.recipients.join(", ")}</p></details>}
  </div>;
}

function HomeDialog({ panel, data, close, saved, suggest }: {
  suggest:ReturnType<typeof useLifeSuggestion>["suggest"];
  panel: Panel; data: HomeData; close: () => void; saved: (result: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const request = useRef<{ body: string; id: string } | null>(null);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const follow = panel === "subscriptions";
  const isEvent = panel === "event";
  const title = typeof panel === "object" ? panel.title : follow ? "Your subscriptions" : isEvent ? "Add event" : "Post announcement";
  const audience=useAudience(panel==="announcement");
  const count=audience.selected.length;
  const label = follow ? "Save changes" : isEvent ? title : "Post to "+count+(count===1?" person":" people");
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector("input")?.focus();
    return () => el.close();
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return;
    const form = new FormData(e.currentTarget);
    const lifeKind=String(form.get("lifeKind")||"");
    form.delete("lifeKind");
    const changes = follow ? data.people.filter(p => form.has("follow:" + p.id) !== p.subscribed)
      .map(p => ({ id: p.id, subscribed: !p.subscribed })) : [];
    if (follow && !changes.length) return close();
    if (!follow && (!String(form.get("title")).trim() || (!isEvent && !String(form.get("text")).trim()))) {
      setError("Complete the required fields before saving."); return;
    }
    if(panel==="announcement"&&!count)return;
    lock.current = true;
    setError("");
    setPending(follow ? "Saving subscriptions…" : isEvent ? "Adding event…" : "Posting announcement…");
    try {
      const payload = follow ? { changes } : { ...Object.fromEntries(form), kind: panel, ...(panel==="announcement"?{selection:audience.selection,recipientIds:audience.selected.map(p=>p.id)}:{}) };
      const body = JSON.stringify(payload);
      if (request.current?.body !== body) request.current = { body, id: crypto.randomUUID() };
      const response = await fetch(endpoint(), {
        method: follow ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, id: request.current.id }),
      });
      if (response.status === 401) throw new Error("Your session ended. Sign in again to save.");
      if (response.status === 409) { audience.reload(); throw new Error("Your audience changed. Review the refreshed recipients before posting."); }
      if (response.status === 404) throw new Error("This group is no longer available. Choose a current group.");
      if (response.status === 400) throw new Error(follow ? "Your family list changed. Reopen Home and try again." : isEvent?"Check the date, group and required fields.":"Check the headline, announcement and audience.");
      if (!response.ok || !(await response.json()).ok) throw new Error("Save could not be confirmed. Retry with the same details.");
      if(panel==="announcement")suggest(String(form.get("title"))+" "+String(form.get("text")),"Announcement",lifeKind,request.current.id);
      saved(follow ? "Subscriptions updated." : isEvent ? "Event added." : "Announcement posted.");
    } catch (err) {
      setError(err instanceof TypeError ? "Connection interrupted. Your draft is ready to retry." : (err as Error).message);
      setPending("");
      lock.current = false;
    }
  }

  return <dialog ref={ref} aria-labelledby="home-title" onCancel={e => { e.preventDefault(); if (!lock.current) close(); }}>
    <div className="h-heading"><h2 id="home-title">{title}</h2><button aria-label="Close" disabled={!!pending} onClick={close}>×</button></div>
    {typeof panel === "object" ? <Details item={panel} data={data} /> :
      <form onSubmit={submit}>
        <fieldset className="h-detail" disabled={!!pending}>
          {follow ? <>
            <p>Show birthdays and anniversaries when people you follow share those dates with you.</p>
            {data.people.length > 8 && <label>Find a relative<input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>}
            <div className="h-options">
              {data.people.map(p => <label className="h-follow" key={p.id} hidden={!p.name.toLowerCase().includes(query.trim().toLowerCase())}>
                <input type="checkbox" name={"follow:" + p.id} defaultChecked={p.subscribed} />{p.name}<small>{p.relation}</small>
              </label>)}
              {!data.people.length && <p>No relatives available.</p>}
            </div>
            <small>Following someone also lets you receive their new announcements. Group events stay separate.</small>
          </> : <>
            {!isEvent&&<label>Announcement type<select name="lifeKind"><option value="">Recognize automatically</option>{lifeTypes.map(t=><option key={t}>{t}</option>)}</select><small>Only you see suggestions. Review them before updating the tree.</small></label>}
            <label>{isEvent ? "Event name" : "Headline"}<input name="title" required maxLength={80} /></label>
            {isEvent && <label>Share with<select name="groupId" required defaultValue="">
              <option value="">Choose a family group</option>
              {data.groups.map(g => <option key={g.id} value={g.id}>{g.name} ({g.size})</option>)}
            </select></label>}
            {isEvent && <>
              <div className="h-timing">
                <label>Date<input name="date" type="date" required min={data.today} max={addDays(data.today,29)} defaultValue={addDays(data.today,1)} /></label>
                <label>Local time (optional)<input name="time" type="time" /></label>
              </div>
              <label>Location (optional)<input name="location" maxLength={90} /></label>
            </>}
            <label>{isEvent ? "Details (optional)" : "Announcement"}<textarea name="text" maxLength={500} required={!isEvent} /></label>
            {isEvent ? <small>Only members of the selected group can see this. Times are local to the event location.</small> : <AnnouncementAudience value={audience}/>}

          </>}
        </fieldset>
        <ActionFeedback pending={pending} message={error} error />
        <div className="h-links">
          <button type="button" disabled={!!pending} onClick={close}>Cancel</button>
          <button className="primary-button" disabled={!!pending||(panel==="announcement"&&!count)}>{pending || label}</button>
        </div>
      </form>}
  </dialog>;
}

export function HomeClient({ username, personId, notices, initialData }: {
  username: string; personId: string; notices?: React.ReactNode; initialData?: HomeData;
}) {
  const life=useLifeSuggestion(personId);
  const [data, setData] = useState<HomeData | null>(null);
  useEffect(() => { if (data) finishNavigation("home"); }, [data]);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const refresh = () => { setVersion(n => n + 1); setError(""); setData(null); };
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
    if (!data || panel) return;
    const checkDay = () => { if (todayInZone(zone()) !== data.today) refresh(); };
    const timer = window.setInterval(checkDay, 60000);
    window.addEventListener("focus", checkDay);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", checkDay); };
  }, [data, panel]);
  return <main className="shell">
    <FamailinkChrome active="home" username={username} personId={personId} />
    <div className="family-home">
      <ActionFeedback message={message} floating />
      {notices}
      {life.panel}
      {!data && !error && <ActionFeedback pending="Loading your family calendar…" />}
      {error && <div className="h-tip"><ActionFeedback message={error} error /><button onClick={refresh}>Try again</button></div>}
      {data && <HomeBoard data={data} show={next => { setMessage(""); setPanel(next); }} />}
      {panel && data && <HomeDialog panel={panel} data={data} suggest={life.suggest} close={() => setPanel(null)}
        saved={result => { setPanel(null); setMessage(result); refresh(); }} />}
    </div>
  </main>;
}
