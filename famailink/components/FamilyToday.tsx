/* eslint-disable @next/next/no-img-element -- Private photo URLs require the viewer's session. */
"use client";
import {CalendarAdd,type Creation} from "./CalendarAdd";
import {PersonalWelcome,type WelcomeActions} from "./PersonalWelcome";
import {ShareDialog} from "./ShareUI";
import {FamilyQuiz,type RoundNavigation} from "./FamilyQuiz";
import {brief,daysAhead,upcoming} from "@/lib/home/briefing";
import {PhotoViewer} from "./PhotoMemories";
import {useHomeIdeas} from "./HomeDiscoveries";
import {recentActions,type Activity,type Discovery} from "@/lib/home/discover";
import {master} from "./FeatureProgress";
import {agenda,noticeKey,reminderDue} from "@/lib/home/deck";
import {HomeIcon} from "./HomeArt";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { sourcePath,type MemoryRef } from "@/lib/media/history";
import type { HomeChat, HomeData, GroupItem, Milestone } from "@/lib/home/calendar";
import { Hills } from "./HomeArt";

type DateOrNote = Milestone | GroupItem;
type Card = { key:string; label:string; heading:string; detail:string; href?:string; action:string; item?:DateOrNote; dismiss?:boolean;kind?:Activity;photo?:Discovery["photos"][number];answer?:string };
const sections=["For you","Reflect","Connect","Plan","Play"] as const;
const icons=["M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z","M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1zM12 6v14","M3 4h18v13H9l-6 4zM7 9h10M7 13h6","M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2","M7 6h10q4 0 5 12-1 4-6-2H8q-5 6-6 2Q3 6 7 6M6 11h4M8 9v4m7-1h1m1-2h1"];
// The return bookmark contains no chat text or images. A read thread must be authorized again.
let bookmark:{viewer:string;section:number;key:string;opened:{group:string;topic:string;index:number}[]}|undefined;
const format = (day:string) => new Date(day+"T12:00:00").toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"});
function chatCard(chat:HomeChat):Card {
  const query=new URLSearchParams({circleId:chat.group,conversationId:chat.topic});
  return {key:"chat:"+chat.topic,label:(chat.direct?"Private":"Group")+" · "+chat.count+" unread",
    heading:chat.direct?"Message from "+chat.label:chat.label,detail:chat.direct?"":chat.title,
    href:"/conversations?"+query,action:"Read & reply"};
}
export function FamilyToday({data,show,calendar,create,inboxError,retry,compose,viewer,reviewed}:{
  viewer:string;reviewed:Set<string>;create:(kind:Creation)=>void;
  data:HomeData; show:(item:DateOrNote)=>void; calendar:(open:boolean,item?:DateOrNote)=>void; inboxError:boolean; retry:()=>void;compose:(text:string)=>void;
}){
  const quiz=useRef<RoundNavigation>(null);
  const welcome=useRef<WelcomeActions>(null);
  const [selectedPhoto,pickPhoto]=useState<Discovery["photos"][number]>();
  const [answer,reveal]=useState("");
  const [saved]=useState(()=>bookmark?.viewer===viewer?bookmark:undefined);
  const [restored,setRestored]=useState<{index:number;card:Card}[]>([]);
  const [section,setSection]=useState(saved?.section??0);
  const [cursor,setCursor]=useState(saved?.key||"");
  const [seen,setSeen]=useState<string[]>([]);
  const [notice,setNotice]=useState(0);
  const [now,setNow]=useState(()=>Date.now());
  const preference="fl.hidePreviews."+encodeURIComponent(viewer);
  const [previews,enable]=useState(false);
  useEffect(()=>{try{enable(localStorage.getItem(preference)!=="1");}catch{enable(false);}},[preference]);
  function togglePreview(){
    setTeaser(undefined);
    enable(!previews);
    try{localStorage.setItem(preference,previews?"1":"0");}catch{/* Use session state only. */}
  }
  const touch=useRef<{x:number;y:number}|null>(null);
  const action=useRef<HTMLAnchorElement>(null);
  const [teaser,setTeaser]=useState<MemoryRef & {by:string;photo:string;excerpt:string;key:string}>();
  const chats=data.inbox?.chats??[];
  const {dates,banner}=agenda(data,reviewed,now);
  const forward=upcoming(data,now);
  // Extend the display after urgent highlights without creating spurious unread badges.
  const ticker=[...banner,...forward.filter(d=>!banner.includes(d)&&!reviewed.has(noticeKey(d)))];
  const highlight=ticker[notice%ticker.length];
  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),60000);
    return ()=>clearInterval(timer);
  },[]);
  useEffect(()=>{
    setRestored([]);
    if(!saved?.opened.length||inboxError)return;
    const abort=new AbortController();
    const visits=saved.opened.filter(o=>!data.inbox?.chats.some(c=>c.topic===o.topic)&&data.groups.some(g=>g.id===o.group));
    for(const group of new Set(visits.map(v=>v.group))){
      void fetch("/api/conversations/circles/"+encodeURIComponent(group)+"/conversations",{cache:"no-store",signal:abort.signal})
        .then(res=>res.ok?res.json():null).then(result=>{
          if(abort.signal.aborted||!Array.isArray(result?.conversations))return;
          for(const entry of visits.filter(v=>v.group===group)){
            const match=result.conversations.find((c:{conversationId:string})=>c.conversationId===entry.topic);
            if(!match||match.unreadCount)continue;
            const card={key:"chat:"+entry.topic,label:"Read",heading:match.kind==="direct"?"Private conversation":match.title,
              detail:"",action:"Open conversation",href:"/conversations?"+new URLSearchParams({circleId:group,conversationId:entry.topic})};
            setRestored(prev=>[...prev.filter(p=>p.card.key!==card.key),{index:entry.index,card}]);
          }
        }).catch(()=>{});
    }
    return ()=>abort.abort();
  },[saved,viewer,data,inboxError]);
  const memories:Card={key:"memories",label:"Memories",heading:"Explore your family memories",
    detail:"Find a shared photo or story by person or topic.",href:"/memories",action:"Explore memories"};
  const message:Card={key:"compose",label:"Share",heading:"Who’s on your mind?",
    detail:"Start a conversation with a relative or family group.",action:"New message"};
  const plan:Card={key:"calendar",label:"Family calendar",heading:dates.length?"Your next 30 days":"Your calendar is clear",
    detail:"",action:"View calendar"};
  const forYou:Card[]=chats.map(chatCard);
  if(!inboxError)for(const restoredCard of [...restored].sort((a,b)=>a.index-b.index)){
    if(!forYou.some(c=>c.key===restoredCard.card.key))forYou.splice(restoredCard.index,0,restoredCard.card);
  }
  const dateCards=dates.map((item):Card=>({key:noticeKey(item),item,label:(item.date===data.today?"Today":format(item.date))+" · "+item.kind,
    heading:item.title,detail:"time" in item?[item.time,item.location].filter(Boolean).join(" · "):item.info,
    action:item.kind==="event"?"View event":"View details",dismiss:true}));
  const eligibleDates=new Set(banner.map(noticeKey));
  forYou.push(...dateCards.filter(c=>c.item!==highlight&&eligibleDates.has(c.key)&&!seen.includes(c.key)&&!reviewed.has(c.key)));
  const excluded=new Set(data.milestones.filter(d=>d===highlight||eligibleDates.has(noticeKey(d))||reviewed.has(noticeKey(d))).map(d=>d.people[0].id));
  const ideas=useHomeIdeas(viewer,data,excluded);
  const reflect:Card[]=ideas.all.filter(c=>c.kind==="reflect"||c.kind==="saved-story");
  const summary=brief(forward,data.today,ideas.briefing);
  const play:Card={key:"round",label:"Play",heading:"Family quiz",detail:"",action:""};
  // Keep conversations and timely highlights ahead of optional discoveries.
  const discoveries=ideas.cards.filter(c=>c.kind!=="reflect"&&c.kind!=="saved-story"&&
    (c.kind!=="explore"||ideas.enabled));
  if(discoveries.length)forYou.push(...discoveries.slice(0,5));
  else forYou.push(memories);
  const decks:Card[][]=[forYou,[...reflect,memories],[message,{key:"share",label:"Share",heading:"Family conversations",detail:chats.length?chats.length+(chats.length===1?" conversation has":" conversations have")+" unread messages.":"Pick up a conversation where you left off.",href:"/conversations",action:"Open Share"}],
    [plan],[play]];
  const cards=decks[section],index=Math.max(0,cards.findIndex(c=>c.key===cursor)),base=cards[index];
  const chat=chats.find(c=>"chat:"+c.topic===base.key);
  const canPreview=!!base.photo||(base.key==="memories"||!!chat&&!chat.direct)&&!inboxError&&data.groups.some(g=>g.size>=3);
  const eligible=!base.photo&&canPreview&&previews;
  const previewKey=base.key+":"+chat?.time;
  useEffect(()=>{
    setTeaser(undefined);
    if(!eligible)return;
    const controller=new AbortController();
    const timer=window.setTimeout(async()=>{
      try{
        const response=await fetch("/api/memories/search",{method:"POST",cache:"no-store",signal:controller.signal,
          headers:{"Content-Type":"application/json"},body:JSON.stringify({viewer,latest:true,topic:chat?.topic,activity:chat?.time})});
        const next=response.ok?await response.json():null;
        if(next?.post&&(next.reply||chat)&&!controller.signal.aborted)setTeaser({...next,key:previewKey});
      }catch{/* Keep the ordinary shortcut. */}
    },chat?350:800);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[eligible,viewer,previewKey,chat,data.inbox]);
  const photo=eligible&&teaser?.key===previewKey?teaser:undefined;
  const card:Card=photo?{...base,label:(chat?chat.label+" · "+chat.count+" unread":"Memories"),
    heading:photo.excerpt?"“"+photo.excerpt+"”":"Shared a photo",
    detail:[photo.by,chat?.title].filter(Boolean).join(" · "),action:chat?"Read & reply":"View memory",href:chat?base.href:sourcePath(photo.post,photo.reply)}:base;
  const hiddenPreview=card.photo&&!previews;
  const picture=(previews&&card.photo?.url)||photo?.photo||(card.item?.kind==="birthday"?card.item.photo?.url:undefined);
  function select(next:number,i=0){
    if(next===3)master(viewer,"Plan");
    calendar(false);
    reveal("");setSection(next);setCursor(decks[next][i].key);
  }
  function refresh(){bookmark=undefined;setRestored([]);setCursor("");setSection(0);calendar(false);retry();}
  function move(n:number){
    if(section===4&&quiz.current?.move(n))return;
    if(index+n>=0&&index+n<cards.length)select(section,index+n);
    else if(n>0&&section<4)select(section+1);
    else if(n<0&&section>0)select(section-1,decks[section-1].length-1);
    else if(n>0)select(0);
    else select(4);
  }
  function track(){if(ideas.enabled&&card.kind)recentActions(viewer,card.kind);}
  function remember(){
    track();
    const opened=saved?.opened.filter(o=>o.topic!==chat?.topic)??[];
    if(chat)opened.push({topic:chat.topic,group:chat.group,index});
    bookmark={viewer,section,key:base.key,opened};
    if(section)master(viewer,sections[section] as "Reflect"|"Connect"|"Plan"|"Play");
  }
  function open(){
    if(card.href){action.current?.click();return;}
    track();
    if(card.answer){reveal(answer===card.key?"":card.key);return;}
    if(card.photo){
      pickPhoto(card.photo);
      return;
    }
    if(card.kind==="reflect"||card.kind==="saved-story"){welcome.current?.open(card.kind==="reflect"?"write":"saved");return;}
    if(card.kind==="shared-birthday"){calendar(true,card.item);return;}
    if(section===3)master(viewer,"Plan");
    if(card.item)show(card.item);
    else if(card.key==="compose")compose("");
    else if(card.key==="calendar")calendar(true);
  }
  return <section className="today" aria-label="Home highlights">
    <div className="agenda-row">
      <button className="agenda-item" onClick={()=>highlight&&"id" in highlight?show(highlight):calendar(true,highlight)}>
        <HomeIcon kind={highlight?.kind==="announcement"?"speaker":highlight?.kind??"event"} size={22}/>
        <span>{highlight?<><small>{highlight.kind==="announcement"?"Announcement":(reminderDue(highlight,data.today)?"Reminder · ":highlight.kind==="event"&&highlight.plan?.announced?"Event · ":"")+daysAhead(data.today,highlight.date)+" · "+format(highlight.date)+
          (highlight.kind==="event"&&highlight.time?" · "+highlight.time:"")}</small><strong>{highlight.title}</strong></>:
          <><small>Next 30 days</small><strong>{summary.headline}</strong></>}</span><HomeIcon kind="next"/>
      </button>
      {ticker.length>1&&<button aria-label="Next highlight" onClick={()=>setNotice(n=>n+1)}>{notice%ticker.length+1} / {ticker.length}</button>}
      <CalendarAdd compact create={create}/>
    </div>
    <div className="path-title"><div><h1>{sections[section]}</h1><small className="h-date">{data.viewerName&&<span className="sr-only">Hello, {data.viewerName.split(/\s+/)[0]}! </span>}{format(data.today)}</small></div>
    <nav aria-label="Home sections" className="home-paths">{sections.map((name,i)=>
      <button key={name} aria-label={name} aria-pressed={i===section} onClick={()=>i===0?refresh():select(i)}>
        <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={icons[i]}/></svg>
      </button>)}</nav>
    </div>
    {inboxError&&<div className="h-tip" role="alert">Messages couldn’t refresh. <Link href="/conversations">Open Share</Link> or <button onClick={retry}>Retry</button></div>}
    <article className="today-card" tabIndex={0} aria-label="Family activity" onClick={e=>{
      if(section!==4&&!(e.target as HTMLElement).closest("button,a,dialog"))open();
    }} onKeyDown={e=>{
      if((e.target as HTMLElement).closest("dialog"))return;
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();move(e.key==="ArrowDown"?1:-1);}
      if(e.key==="ArrowLeft"||(e.key==="Enter"&&e.target===e.currentTarget))open();
    }} onTouchStart={e=>{if((e.target as HTMLElement).closest("dialog")){touch.current=null;return;}const t=e.touches[0];touch.current=t&&e.touches.length===1?{x:t.clientX,y:t.clientY}:null;}}
      onTouchCancel={()=>{touch.current=null;}}
      onTouchEnd={e=>{const t=e.changedTouches[0],from=touch.current;touch.current=null;
        if(!from||!t)return;
        const x=t.clientX-from.x,y=t.clientY-from.y;
        if(Math.abs(y)>Math.max(48,Math.abs(x)))move(y<0?1:-1);
        else if(x< -55)open();
      }}>
      <Hills/>{picture&&<img className="deck-photo" key={picture} alt="" src={picture} onError={e=>{e.currentTarget.hidden=true;}}/>}
      <div className="deck-track" aria-hidden="true"><span style={{width:(index+1)*100/cards.length+"%"}}/></div>
      {canPreview&&<button className="preview-toggle" onClick={togglePreview}>{previews?"Hide preview":"Show preview"}</button>}
      <div className="today-body" aria-live="polite" aria-atomic="true">
        {section===4?<FamilyQuiz navigation={quiz} key={viewer+data.today} viewer={viewer} data={data} previews={previews}
          onPlay={()=>{master(viewer,"Play");if(ideas.enabled)recentActions(viewer,"quiz");}}/>:
        section===3?<><p>Plan · Next 30 days</p><h2 className="deck-excerpt">{summary.headline}</h2>
          {summary.summary&&<p className="plan-summary">{summary.summary}</p>}
          <div className="brief-dates">{summary.rows.map(row=><button key={row.date} onClick={()=>{
            if(row.group.length===1)show(row.group[0]);else calendar(true,row.group[0]);
          }}>
            <time dateTime={row.date}>{new Date(row.date+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric"})}</time>
            <span>{row.text}</span><HomeIcon kind="next"/>
          </button>)}</div>
          <div className="today-links"><button onClick={open}>View full calendar</button></div>
        </>:<>
        <p>{hiddenPreview?"Memories":card.label}</p><h2 className={photo?"deck-excerpt":""}>{hiddenPreview?"Family photo":card.heading}</h2>{!hiddenPreview&&card.detail&&<p>{card.detail}</p>}
        {card.answer&&answer===card.key&&<p className="home-answer">{card.answer}</p>}
        <div className="today-links">{card.href?<Link ref={action} href={card.href} prefetch={false} onClick={remember}>{card.action}</Link>:
          card.action&&<button onClick={open}>{card.answer&&answer===card.key?"Hide answer":card.action}</button>}
          {section===1&&ideas.visit?.interview&&<button onClick={()=>welcome.current?.open("ideas")}>More ideas</button>}
          {section===0&&ideas.enabled&&card.kind&&<button className="home-fewer" onClick={()=>{ideas.less(card.kind!);setCursor("");}}>Show fewer like this</button>}
          {card.dismiss&&section===0&&<button onClick={()=>{setSeen(s=>[...s,card.key]);setCursor("");}}>Got it</button>}
        </div></>}
      </div>
    </article>
    <div className="today-controls"><button onClick={()=>move(-1)}>Previous</button>
      <small>{section===4?"Play":section===3?"Plan":<>{index+1} / {cards.length}</>}</small><button className="primary-button" onClick={()=>move(1)}>Next</button></div>
    {data.welcome&&<PersonalWelcome ref={welcome} viewer={viewer} name={data.viewerName} compose={compose} ready={ideas.ready}
      question={ideas.question}/>}
    {selectedPhoto&&!selectedPhoto.library&&<ShareDialog title={selectedPhoto.title} close={()=>pickPhoto(undefined)}>
      <img className="home-original" alt={selectedPhoto.title} src={selectedPhoto.full}/>
      <p>{selectedPhoto.name} · {selectedPhoto.date||"Family photo"}</p>
    </ShareDialog>}
    {selectedPhoto?.library&&<PhotoViewer library={{viewer,photo:selectedPhoto.library,src:selectedPhoto.full}} close={()=>pickPhoto(undefined)}/>}
  </section>;
}
