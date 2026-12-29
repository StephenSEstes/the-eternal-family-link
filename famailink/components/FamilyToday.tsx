"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { sourcePath,type MemoryRef } from "@/lib/media/history";
import type { HomeChat, HomeData, GroupItem, Milestone } from "@/lib/home/calendar";
import { Hills } from "./HomeArt";

type DateOrNote = Milestone | GroupItem;
type Card = { key:string; label:string; heading:string; detail:string; href?:string; action:string; item?:DateOrNote; dismiss?:boolean };
const format = (day:string) => new Date(day+"T12:00:00").toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"});
function chatCard(chat:HomeChat):Card {
  const query=new URLSearchParams({circleId:chat.group,conversationId:chat.topic});
  return {key:"chat:"+chat.topic,label:(chat.direct?"Private":"Group")+" · "+chat.count+" unread",
    heading:chat.direct?"Message from "+chat.label:chat.label,detail:chat.title,
    href:"/conversations?"+query,action:"Read & reply"};
}

export function FamilyToday({data,show,calendar,inboxError,retry,compose,viewer}:{
  viewer:string;
  data:HomeData; show:(item:DateOrNote)=>void; calendar:()=>void; inboxError:boolean; retry:()=>void;compose:()=>void;
}){
  const [seen,setSeen]=useState<string[]>([]);
  const [selected,setSelected]=useState<{key:string;first:string}|null>(null);
  const touch=useRef<{x:number;y:number}|null>(null);
  const chats=data.inbox?.chats??[];
  const dates=[...data.milestones,...data.items.filter(i=>i.kind==="event")].sort((a,b)=>
    a.date.localeCompare(b.date)||("time" in a?a.time:"").localeCompare("time" in b?b.time:""));
  const cards:Card[]=chats.map(chatCard);
  for(const item of dates){
    const key=item.kind+item.date+("id" in item?item.id:item.people.map(p=>p.id).join(":"));
    if(seen.includes(key))continue;
    cards.push({key,item,label:(item.date===data.today?"Today":format(item.date))+" · "+item.kind,
      heading:item.title,detail:"time" in item?[item.time,item.location].filter(Boolean).join(" · "):item.info,
      action:item.kind==="event"?"View event":"View details",dismiss:true});
  }
  for(const item of data.items){
    if(item.kind==="announcement")cards.push({item,key:"note:"+item.id,label:"Announcement · "+item.author,
      heading:item.title,detail:"",action:"Read announcement"});
  }
  cards.push({key:"memories",label:"Memories",heading:"What’s the story behind a family photo?",
    detail:"Find the words your family shared alongside a picture.",href:"/memories",action:"Explore memories"});
  const first=cards[0].key;
  const index=selected?.first===first?Math.max(0,cards.findIndex(c=>c.key===selected.key)):0;
  const [teaser,setTeaser]=useState<MemoryRef & {by:string}>();
  const eligible=cards[index].key==="memories"&&!inboxError&&data.groups.some(g=>g.size>=3);
  useEffect(()=>{
    setTeaser(undefined);
    if(!eligible)return;
    const controller=new AbortController();
    // Avoid starting a history read while the member is moving between tabs.
    const timer=window.setTimeout(async()=>{
      try{
        const response=await fetch("/api/memories/search",{method:"POST",cache:"no-store",signal:controller.signal,
          headers:{"Content-Type":"application/json"},body:JSON.stringify({viewer,latest:true})});
        const next=response.ok?await response.json():null;
        if(next?.post&&next.reply&&!controller.signal.aborted)setTeaser(next);
      }catch{/* The general Memories shortcut stays usable. */}
    },800);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[eligible,viewer,data.inbox]);
  const card:Card=eligible&&teaser?{key:"latest",label:"From Share · Memories",heading:teaser.by+" replied to a family photo",
    detail:"See the photo and the original answer together.",action:"View memory",href:sourcePath(teaser.post,teaser.reply)}:cards[index];
  const move=(n:number)=>setSelected({key:cards[(index+n+cards.length)%cards.length].key,first});
  return <section className="today" aria-label="For you">
    <div className="today-top"><div><p className="h-date">{format(data.today)}</p>
      <h1>{data.viewerName?`Hello, ${data.viewerName.split(/\s+/)[0]}!`:"Welcome home!"}</h1></div>
      <div className="today-links"><Link href="/conversations" prefetch={false}>{chats.length?chats.length+" unread "+(chats.length===1?"chat":"chats"):"Share"}</Link>
        <button onClick={calendar}>Calendar ({dates.length})</button><button onClick={compose}>New message</button>
        </div></div>
    {inboxError?<div className="h-tip" role="alert">Messages couldn’t refresh. <Link href="/conversations">Open Share</Link> or <button onClick={retry}>Retry</button></div>:null}
    <article className="today-card" tabIndex={0} aria-label="Family activity" onKeyDown={e=>{
      if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();move(e.key==="ArrowRight"?1:-1);}
    }} onTouchStart={e=>{const t=e.touches[0];touch.current=t?{x:t.clientX,y:t.clientY}:null;}}
      onTouchEnd={e=>{const t=e.changedTouches[0],from=touch.current;touch.current=null;
        if(from&&t&&Math.abs(t.clientX-from.x)>Math.max(50,Math.abs(t.clientY-from.y)))move(t.clientX<from.x?1:-1);}}>
      <Hills/><div className="today-body" aria-live="polite" aria-atomic="true">
        <p>{card.label}</p><h2>{card.heading}</h2>{card.detail&&<p>{card.detail}</p>}
        <div className="today-links">{card.href?<Link href={card.href} prefetch={false}>{card.action}</Link>:
          <button onClick={()=>card.item&&show(card.item)}>{card.action}</button>}
          {card.dismiss&&<button onClick={()=>{setSeen(s=>[...s,card.key]);setSelected(null);}}>Got it</button>}
        </div>
      </div>
    </article>
    {cards.length>1&&<div className="today-controls"><button onClick={()=>move(-1)} disabled={!index}>Previous</button>
      <small>{index+1} / {cards.length}</small><button className="primary-button" onClick={()=>move(1)}>{index+1===cards.length?"Start over":"Next"}</button></div>}
  </section>;
}
