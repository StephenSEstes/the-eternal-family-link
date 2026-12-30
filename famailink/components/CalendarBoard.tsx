"use client";
import {useEffect,useRef,useState} from "react";
import {addDays,type GroupItem,type HomeData,type Milestone} from "@/lib/home/calendar";
import {planUrl} from "./PlanComposer";
import {activeItem,noticeKey} from "@/lib/home/deck";
import {HomeIcon} from "./HomeArt";
import {CalendarAdd,type Creation} from "./CalendarAdd";

type Entry=Milestone|Extract<GroupItem,{kind:"event"}>;
type View="Month"|"Agenda"|"Announcements"|"History";
const showDate=(date:string,options:Intl.DateTimeFormatOptions={month:"short",day:"numeric"})=>
  new Date(date+"T12:00:00").toLocaleDateString("en-US",options);
const full=(date:string)=>showDate(date,{weekday:"long",month:"long",day:"numeric",year:"numeric"});
function Portrait({entry}:{entry:Entry}){
  const [failed,fail]=useState(false);
  if(entry.kind==="birthday"&&entry.photo?.headshot&&!failed)
    // eslint-disable-next-line @next/next/no-img-element -- Protected portraits need the signed-in session.
    return <img alt="" src={entry.photo.url} loading="lazy" onError={()=>fail(true)}/>;
  return <HomeIcon kind={entry.kind} size={20}/>;
}
export function CalendarBoard({data,anchor,show,create,back,subscriptions}:{
  data:HomeData;anchor:string;show:(item:GroupItem|Milestone)=>void;create:(kind:Creation,date?:string)=>void;
  back:()=>void;subscriptions:()=>void;
}){
  const {today}=data;
  const [view,setView]=useState<View>("Agenda");
  const [selected,select]=useState(anchor);
  const [month,move]=useState((anchor||today).slice(0,7)+"-01");
  const [now,tick]=useState(()=>Date.now());
  const focus=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    focus.current?.focus({preventScroll:true});
    focus.current?.scrollIntoView?.({block:"start"});
    const timer=setInterval(()=>tick(Date.now()),60000);
    return ()=>clearInterval(timer);
  },[]);
  const [range,rangeTo]=useState(false);
  const [attempt,retry]=useState(0);
  const [result,set]=useState<{key:string;items:GroupItem[];milestones:Milestone[];failed?:boolean}>();
  const key=view==="History"?"past":view==="Month"||view==="Agenda"&&range?month:"";
  useEffect(()=>{
    if(!key)return;
    const controller=new AbortController();
    set(undefined);
    fetch(planUrl(key==="past"?{history:"1"}:{month:key}),{cache:"no-store",signal:controller.signal})
      .then(async res=>{
        if(!res.ok)throw Error();
        const loaded=await res.json();
        if(!controller.signal.aborted)set({...loaded,key});
      }).catch(()=>{if(!controller.signal.aborted)set({key,failed:true,items:[],milestones:[]});});
    return ()=>controller.abort();
  },[key,attempt]);
  const slice=key?result?.key===key?result:undefined:data;
  const loading=!!key&&(!slice||result?.failed);
  const entries:Entry[]=[...slice?.milestones||[],...(slice?.items||[]).filter(i=>i.kind==="event")];
  entries.sort((a,b)=>a.date.localeCompare(b.date)||("time" in a?a.time:"").localeCompare("time" in b?b.time:""));
  const active=data.items.filter(i=>(i.kind==="announcement"||i.plan?.announced)&&activeItem(i,today,now));
  const announcements=view==="History"?(slice?.items||[]).filter(i=>!activeItem(i,today,now)):active;
  announcements.sort((a,b)=>(b.plan?.updated||b.createdAt).localeCompare(a.plan?.updated||a.createdAt));
  const span=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),0)).getUTCDate();
  const prev=addDays(month,-1).slice(0,7)+"-01",next=addDays(month,span);
  function dayRow(item:Entry){
    const time=item.kind==="event"&&item.time?new Date(item.date+"T"+item.time).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}):"All day";
    const info=item.kind==="event"?[time,item.location].filter(Boolean).join(" · "):item.info;
    return <button key={noticeKey(item)} className="h-entry" onClick={()=>show(item)}>
      <time className="h-day" dateTime={item.date}>{showDate(item.date,{month:"short"})}<b>{Number(item.date.slice(8))}</b></time>
      <span className={"h-symbol h-"+item.kind}><Portrait entry={item}/></span>
      <span><strong>{item.title}</strong><small>{item.date===today?"Today":showDate(item.date,{weekday:"long"})} · {info}</small></span><HomeIcon kind="next"/>
    </button>;
  }
  const visible=entries.filter(e=>selected?e.date===selected:range||e.date>=today&&e.date<=addDays(today,29));
  const arrows=<div className="cal-arrows">
    <button aria-label="Previous month" onClick={()=>{move(prev);rangeTo(true);select("");}}>‹</button>
    <button onClick={()=>{move(today.slice(0,7)+"-01");rangeTo(view==="Month");select(view==="Month"?today:"");}}>{view==="Month"?"Today":"Next 30 days"}</button>
    <button aria-label="Next month" onClick={()=>{move(next);rangeTo(true);select("");}}>›</button>
  </div>;
  return <>
    <div className="cal-toolbar">
      <button ref={focus} className="h-text calendar-return" onClick={back}>‹ Back to card</button>
      <CalendarAdd create={kind=>create(kind,selected>=today?selected:range&&month>today?month:undefined)}/>
    </div>
    <section className="h-panel cal-panel" aria-label="Family calendar">
      <nav aria-label="Calendar views" className="cal-tabs">
        {(["Month","Agenda","Announcements","History"] as const).map(key=>
          <button key={key} aria-pressed={view===key} onClick={()=>{setView(key);select("");if(key==="Month")rangeTo(true);}}>
            {key}{key==="Announcements"&&!!active.length&&<span> {active.length}</span>}</button>)}
      </nav>
      {loading&&<div className="h-blank">{result?.failed?<button onClick={()=>retry(n=>n+1)}>Calendar couldn’t load. Retry</button>:<p role="status">Loading dates…</p>}</div>}
      {view==="Month"&&<>
        <div className="h-head"><h2>{showDate(month,{month:"long",year:"numeric"})}</h2>
          {arrows}
        </div>
        {!loading&&<div className="cal-grid">
          {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><small key={d}>{d}</small>)}
          {Array.from({length:span},(_,index)=>{
            const date=addDays(month,index),items=entries.filter(e=>e.date===date);
            return <button key={date} style={index?undefined:{gridColumnStart:1+new Date(date+"T12:00:00").getDay()}}
              aria-pressed={date===selected} aria-label={[full(date),...items.map(i=>i.title)].join(", ")}
              aria-current={date===today?"date":undefined} onClick={()=>select(date)}>
              <time dateTime={date}>{index+1}</time>
              {items.slice(0,2).map(i=><span key={noticeKey(i)} className={"cal-chip h-"+i.kind}>
                <Portrait entry={i}/><span>{i.kind==="birthday"?i.people[0].name.split(" ")[0]:i.title}</span>
              </span>)}
              {items.length>2&&<small>+{items.length-2}</small>}
            </button>;
          })}
        </div>}
        {!loading&&!selected&&<p className="h-blank">Choose a day to see details or add an event.</p>}
      </>}
      {(view==="Agenda"||view==="Month"&&selected)&&<>
        <div className="h-head"><div><h2>{selected?full(selected):range?showDate(month,{month:"long",year:"numeric"}):"Upcoming"}</h2>
          {!range&&!selected&&<small>{showDate(today)} – {showDate(addDays(today,29))}</small>}</div>
          {selected?<button className="h-text" onClick={()=>select("")}>Clear date</button>:arrows}</div>
        {visible.map(dayRow)}
        {!loading&&!visible.length&&<p className="h-blank">{selected?"Nothing scheduled.":"No upcoming dates."}</p>}
        {selected&&selected>=today&&<button className="h-text cal-day-add" onClick={()=>create("event",selected)}>＋ Add event on {showDate(selected)}</button>}
      </>}
      {(view==="Announcements"||view==="History")&&<>
        <div className="h-head"><h2>{view==="History"?"Past events and news":"Family news"}</h2></div>
        {announcements.map(item=>item.kind==="event"?dayRow(item):<button className="h-note" key={item.id} onClick={()=>show(item)}>
          <span className="h-by">{item.author} · {new Date(item.createdAt).toLocaleDateString()}<HomeIcon kind="next"/></span>
          <strong>{item.title}</strong><span className="h-body">{item.text}</span>
        </button>)}
        {!loading&&!announcements.length&&<p className="h-blank">{view==="History"?"No past events or announcements.":"No active announcements."}</p>}
      </>}
      <div className="h-foot"><button className="h-text" onClick={subscriptions}><HomeIcon kind="people"/>Manage subscriptions</button></div>
    </section>
  </>;
}
