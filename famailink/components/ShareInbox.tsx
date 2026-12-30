"use client";

import {useEffect,useRef,useState,type PointerEvent} from "react";
import {Faces,readerNames,readersFor} from "./ConversationAudience";
import {Icon,ShareDialog} from "./ShareUI";

type Group={circleId:string;title:string;members:{personId:string;displayName:string}[];directTopic?:string;unreadCount:number;lastActivityAt:string;mutedUntil?:string};
type Item={readerIds?:string[];id:string;topic:string;group:string;time:string;title:string;author:string;mine:boolean;text:string;attachment:boolean;unread:boolean;seen:boolean};
type Flags={archived:string[];marked:string[];viewed:Record<string,string>};
const blank=():Flags=>({archived:[],marked:[],viewed:{}});
const path=(g:string,t:string)=>"/api/conversations/circles/"+encodeURIComponent(g)+"/conversations/"+encodeURIComponent(t);
async function post(url:string,body:object,signal?:AbortSignal){
  const res=await fetch(url,{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal});
  if(!res.ok)throw new Error("Refresh and try again.");
  return res.json();
}
const flip=(list:string[],id:string)=>list.includes(id)?list.filter(x=>x!==id):[...list,id];
const name=(g:Group,viewer:string)=>g.directTopic?g.members.find(m=>m.personId!==viewer)?.displayName||"Private conversation":g.title;
const message=(m:Item)=>m.text|| (m.attachment?"Attachment":"Message");
const muted=(g:Group)=>Date.parse(g.mutedUntil||"")>Date.now();
type Props={groups:Group[];viewer:string;drafts:Record<string,string>;date:(stamp:string)=>string;
  open:(group:string,topic?:string)=>void;members:(group:string)=>void;refresh:()=>Promise<void>};
export function ShareInbox({groups,viewer,drafts,date,open,members,refresh}:Props){
  const [items,setItems]=useState<Item[]>([]);
  const [query,setQuery]=useState("");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [retry,setRetry]=useState(0);
  const [waiting,setWaiting]=useState(false);
  const [archive,setArchive]=useState(false);
  const [flags,setFlags]=useState<Flags>(blank);
  const [menu,setMenu]=useState("");
  const [quick,setQuick]=useState<Item>();
  const [deck,setDeck]=useState<Item[]>([]);
  const [cursor,setCursor]=useState(0);
  const [answers,setAnswers]=useState<Record<string,string>>({});
  const [sent,setSent]=useState<Record<string,string>>({});
  const [busy,setBusy]=useState(false);
  const request=useRef({key:"",id:""});
  const lock=useRef(false);
  const gesture=useRef<{x:number;y:number;timer?:ReturnType<typeof setTimeout> }|undefined>(undefined);
  const suppress=useRef(false);
  const storage="famailink:share:"+viewer;
  const current=deck[cursor];
  const target=quick||current;
  const active=groups.find(g=>g.circleId===menu);
  const term=query.trim().toLowerCase();
  useEffect(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem(storage)||"null");
      if(Array.isArray(saved?.archived)&&Array.isArray(saved.marked)&&saved.viewed)setFlags(saved);
    }catch{/* Per-tab preferences still work without storage. */}
  },[storage]);
  const latest=useRef(flags);
  latest.current=flags;
  function save(next:Flags){
    latest.current=next;setFlags(next);
    try{localStorage.setItem(storage,JSON.stringify(next));}catch{/* No message content is stored. */}
  }
  useEffect(()=>{
    const abort=new AbortController();
    const run=async()=>{
      try{
        const data=await post("/api/conversations/inbox",{viewer,search:term},abort.signal);
        if(!abort.signal.aborted){setItems(data.items);setError("");}
      }catch{if(!abort.signal.aborted){setItems([]);setError("Couldn’t load message previews.");}}
    };
    const timer=setTimeout(run,term?220:0);
    return ()=>{clearTimeout(timer);abort.abort();};
  },[groups,term,viewer,retry]);
  useEffect(()=>()=>clearTimeout(gesture.current?.timer),[]);
  const eligible=groups.filter(g=>flags.archived.includes(g.circleId)===archive);
  const count=(g:Group)=>Math.max(0,g.unreadCount-Object.values(flags.viewed).filter(id=>id===g.circleId).length);
  const total=eligible.reduce((n,g)=>n+count(g),0);
  const rows=eligible.map(g=>{
    const topics=items.filter(m=>m.group===g.circleId);
    const unread=topics.filter(m=>m.unread&&!flags.viewed[m.id]);
    const first=unread[0]||topics[0];
    const pending=count(g);
    return {g,first,topicCount:unread.length,amount:pending,highlight:pending>0||flags.marked.includes(g.circleId)};
  }).filter(({g,first})=>!term||first||[g.title,...g.members.map(m=>m.displayName)].some(label=>label.toLowerCase().includes(term)))
    .sort((a,b)=>Number(b.highlight)-Number(a.highlight)||(b.first?.time||b.g.lastActivityAt||"").localeCompare(a.first?.time||a.g.lastActivityAt||""));
  const firstFor=(id:string)=>rows.find(row=>row.g.circleId===id)?.first;
  function visit(g:Group,m?:Item){
    const f=latest.current;
    save({...f,marked:f.marked.filter(id=>id!==g.circleId)});
    open(g.circleId,m?.topic||g.directTopic);
  }
  async function begin(){
    if(waiting)return;
    setWaiting(true);setError("");
    try{
      const data=await post("/api/conversations/inbox",{viewer,unread:true});
      const list:Item[]=data.items.filter((m:Item)=>eligible.some(g=>g.circleId===m.group));
      const fresh=list.filter(m=>!flags.viewed[m.id]);
      if(!fresh.length){await refresh();setNotice("You’re caught up.");return;}
      setDeck(fresh);setCursor(0);
    }catch{setError("Couldn’t load unread messages.");}finally{setWaiting(false);}
  }
  // Advance a topic's server watermark only after the last older card has been shown.
  const readKey=current?.id;
  useEffect(()=>{
    if(!current)return;
    const card=current;
    const timer=setTimeout(async()=>{
      if(document.hidden)return;
      const f=latest.current;
      const viewed={...f.viewed,[card.id]:card.group};
      save({...f,viewed});
      const topic=deck.filter(m=>m.topic===card.topic);
      if(topic.some(m=>!viewed[m.id]))return;
      try{
        const ok=await post(path(card.group,card.topic)+"/read",{through:topic[0].time});
        if(!ok.ok)throw Error();
        await refresh();
        const next={...latest.current.viewed};
        for(const m of topic)delete next[m.id];
        save({...latest.current,viewed:next});
      }catch{
        const next={...latest.current.viewed};
        for(const m of topic)delete next[m.id];
        save({...latest.current,viewed:next});
        setError("Couldn’t save your read position.");
      }
    },0);
    return ()=>clearTimeout(timer);
    // The snapshot is fixed for the duration of a review.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[readKey]);
  function turn(delta:number){
    if(busy||cursor+delta<0)return;
    if(cursor+delta>=deck.length){setDeck([]);setCursor(0);return;}
    setCursor(cursor+delta);
  }
  function start(e:PointerEvent,group?:Group){
    if(!e.isPrimary||e.button!==0)return;
    suppress.current=false;
    clearTimeout(gesture.current?.timer);
    gesture.current={x:e.clientX,y:e.clientY,timer:group?setTimeout(()=>{
      suppress.current=true;setMenu(group.circleId);gesture.current=undefined;
    },550):undefined};
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  function cancel(){clearTimeout(gesture.current?.timer);gesture.current=undefined;}
  function move(e:PointerEvent){
    const g=gesture.current;
    if(g&&Math.hypot(e.clientX-g.x,e.clientY-g.y)>10)clearTimeout(g.timer);
  }
  function end(e:PointerEvent,g?:Group){
    const p=gesture.current;cancel();if(!p)return;
    const x=e.clientX-p.x,y=e.clientY-p.y;
    if(!g){
      const d=Math.abs(x)>Math.abs(y)?x:y;
      if(Math.abs(d)>45)turn(d<0?1:-1);
    }else if(Math.abs(x)>Math.max(45,Math.abs(y)*1.3)){
      suppress.current=true;
      const m=firstFor(g.circleId);
      if(x>0&&m)setQuick(m);else setMenu(g.circleId);
    }
  }
  async function reply(m:Item){
    const text=answers[m.id]?.trim();
    const g=groups.find(t=>t.circleId===m.group);
    if(!text||!g||lock.current)return;
    lock.current=true;setBusy(true);setError("");
    const recipients=readersFor(g.members,m.readerIds).map(p=>p.personId);
    const key=JSON.stringify([m.topic,text,recipients]);
    if(request.current.key!==key)request.current={key,id:crypto.randomUUID()};
    try{
      await post(path(m.group,m.topic)+"/posts",{viewer,recipients,requestId:request.current.id,caption:text});
      request.current={key:"",id:""};setAnswers(old=>({...old,[m.id]:""}));setSent(old=>({...old,[m.id]:text}));
      if(quick){setQuick(undefined);setNotice("Reply sent.");}
      await refresh().catch(()=>setError("Sent. Refresh to update the list."));
    }catch{setError("Couldn’t confirm the send. Check the conversation before retrying.");}
    finally{lock.current=false;setBusy(false);}
  }
  const group=groups.find(g=>g.circleId===target?.group);
  const title=group?name(group,viewer):"Conversation";
  return <>
    <div className="share-tools">
      <button disabled={!total||waiting} onClick={begin}>{waiting?"Loading…":"Unread ("+total+")"}</button>
      {(archive||flags.archived.length>0)&&<button onClick={()=>setArchive(!archive)}>{archive?"Back to inbox":"Archived"}</button>}
      <input type="search" className="input" placeholder="Search people, groups and messages" aria-label="Search people, groups and messages" maxLength={100}
        value={query} onChange={e=>{setQuery(e.target.value);setItems([]);}}/>
    </div>
    {notice&&<p role="status">{notice}</p>}
    {error&&!target&&<p role="alert">{error} <button onClick={()=>setRetry(n=>n+1)}>Refresh</button></p>}
    {!rows.length&&<p className="inbox-empty">{term?"No matches.":archive?"Nothing archived.":"Start with New conversation."}</p>}
    {rows.map(({g,first,amount,topicCount,highlight},i)=>{
      const label=name(g,viewer),draft=drafts[first?.topic||g.directTopic||""];
      const readers=readersFor(g.members,first?.readerIds);
      const stamp=first?.time||g.lastActivityAt;
      return <div key={g.circleId}>
        {(i===0||rows[i-1].highlight!==highlight)&&<h2>{highlight?"Unread":"Recent"}</h2>}
        <div className={"inbox-group share-row"+(highlight?" fresh":"")}>
          <button className="inbox-open" onPointerDown={e=>start(e,g)} onPointerCancel={cancel} onPointerMove={move}
            onPointerUp={e=>end(e,g)} onContextMenu={e=>{e.preventDefault();setMenu(g.circleId);}}
            onClick={e=>{if(!suppress.current||!e.detail)visit(g,first);suppress.current=false;}}>
            <Faces members={readers} viewer={viewer} compact/>
            <span className="share-copy"><strong>{label} {muted(g)&&<small>Muted</small>}</strong>
              {!g.directTopic&&<small className="reader-names">{readers.length} members · {readerNames(readers,viewer)}</small>}
              {topicCount>1?<small>{amount} unread across {topicCount} topics</small>:first&&first.topic!==g.directTopic&&<small>{first.title}</small>}
              <span>{draft?<><b>Draft · </b>{draft}</>:first?<>{first.mine?"You":first.author}: {message(first)}</>:g.directTopic?"Private conversation":"No messages yet"}</span>
              {!draft&&first?.mine&&<small>{first.seen?"✓✓ Read":"✓ Sent"}</small>}
            </span>
            <span className="inbox-meta"><time dateTime={stamp}>{date(stamp)}</time>{highlight&&<span className="inbox-unread">{amount?<><span className="conversation-unread">{amount}</span> unread</>:"•"}</span>}</span>
          </button>
          <button className="chat-icon" aria-label={"Conversation options for "+label} onClick={()=>setMenu(g.circleId)}><Icon name="menu"/></button>
        </div>
      </div>;
    })}
    {active&&<ShareDialog title={name(active,viewer)} close={()=>setMenu("")} busy={busy}>
      <div className="chat-menu">
        <button onClick={()=>{setMenu("");open(active.circleId);}}>All topics &amp; earlier chats</button>
        <button onClick={()=>{setMenu("");members(active.circleId);}}>View members</button>
        {firstFor(menu)&&<button onClick={()=>{setQuick(firstFor(menu));setMenu("");}}>Quick reply</button>}
        <button onClick={async()=>{
          setBusy(true);
          try{await post("/api/conversations/circles/"+encodeURIComponent(menu)+"/members",{action:muted(active)?"unmute":"mute"});await refresh();}
          catch{setError("Couldn’t update notifications.");}finally{setBusy(false);setMenu("");}
        }}>{muted(active)?"Unmute":"Mute"}</button>
        {!active.unreadCount&&<button onClick={()=>{save({...flags,marked:flip(flags.marked,menu)});setMenu("");}}>{flags.marked.includes(menu)?"Clear unread reminder":"Mark as unread"}</button>}
        <button onClick={()=>{save({...flags,archived:flip(flags.archived,menu)});setMenu("");}}>{archive?"Unarchive":"Archive"}</button>
        <small>Archive and unread reminders apply on this device.</small>
      </div>
    </ShareDialog>}
    {target&&group&&<ShareDialog title={quick?"Quick reply":"Unread · "+(cursor+1)+" of "+deck.length} busy={busy} close={()=>{setQuick(undefined);setDeck([]);}}>
      <div className="read-preview">
        <article onPointerDown={e=>start(e)} onPointerMove={move} onPointerCancel={cancel} onPointerUp={e=>end(e)}>
          <h3>{title}</h3><small>{target.topic===group.directTopic?"Private":target.title} · {date(target.time)}</small>
          <p><strong>{target.mine?"You":target.author}</strong></p><p>{message(target)}{target.text.length>=500?"…":""}</p>
          {sent[target.id]&&<p>You: {sent[target.id]}</p>}
        </article>
        <button onClick={()=>visit(group,target)}>Open conversation</button>
        {!quick&&<div className="new-chat-bar"><button disabled={busy||!cursor} onClick={()=>turn(-1)}>Previous</button>
          <small>Swipe up for next</small><button disabled={busy} onClick={()=>turn(1)}>{cursor===deck.length-1?"Done":"Next"}</button></div>}
        {error&&<p role="alert">{error}</p>}
        {!group.directTopic&&<small>To <strong>{title}</strong> · {readerNames(readersFor(group.members,target.readerIds),viewer)}</small>}
        <div className="new-chat-bar"><textarea className="input" maxLength={4000} placeholder={"Reply to "+title} aria-label={"Reply to "+title} disabled={busy}
          value={answers[target.id]||""} onChange={e=>setAnswers({...answers,[target.id]:e.target.value})}/>
          <button className="primary-button" disabled={busy||!answers[target.id]?.trim()} onClick={()=>reply(target)}>Send</button></div>
      </div>
    </ShareDialog>}
  </>;
}
