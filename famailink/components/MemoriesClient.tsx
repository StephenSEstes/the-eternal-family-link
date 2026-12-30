"use client";
import {PhotoViewer} from "./PhotoMemories";
import {PrivatePhotos} from "./PrivatePhotos";

import { useEffect, useRef, useState } from "react";
import {markPhoto} from "./ReviewBadges";
import Link from "next/link";
import Image from "next/image";
import { FamailinkChrome } from "./FamailinkChrome";
import { shareSource,type MemoryRef,type HistoryPage,type Recollection } from "@/lib/media/history";

function Evidence({item,viewer}:{item:Recollection;viewer:string}){
  const [open,show]=useState(false);
  const details=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!details.current||typeof IntersectionObserver==="undefined")return;
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)&&!document.hidden){
        markPhoto(viewer,item.post,item.time);observer.disconnect();
      }
    });
    observer.observe(details.current);
    return ()=>observer.disconnect();
  },[viewer,item.post,item.time]);
  const estimated=["estimate","approx"].includes(item.precision);
  return <article className="history-entry">
    <div>
      <button type="button" className="pm-history" aria-label="Open photo" onClick={()=>show(true)}>
        <Image unoptimized width={640} height={448} src={item.photo} alt={item.title||"Family photograph"}/>
      </button>
      {open&&<PhotoViewer fileId={item.file} postId={item.post} close={()=>show(false)}/>}
      <p>Shared by {item.photographer} · {item.group}</p>
      {item.caption&&<p>{item.caption}</p>}
    </div>
    <div ref={details} className="history-details">
      <small>{[item.place,item.date&&(estimated?"Around ":"")+item.date].filter(Boolean).join(" · ")||"Photo date unknown"}</small>
      <h2>{item.title}</h2>
      <blockquote><strong>{item.contributor} · Original reply</strong><p>{item.words}</p></blockquote>
      <Link href={shareSource(item)} prefetch={false}>See the original reply in Share →</Link>
      <small>Only available while you can open the source conversation.</small>
    </div>
  </article>;
}

export function MemoriesClient({viewer,username,initial,welcome}:{welcome?:boolean;viewer:string;username:string;initial?:MemoryRef}){
  const [term,setTerm]=useState("");
  const [search,setSearch]=useState<{query:string;offset:number;exact?:MemoryRef}>({query:"",offset:0,exact:initial});
  const [page,setPage]=useState<HistoryPage>();
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let revision=0;
    let controller:AbortController;
    async function read(){
      controller?.abort();
      controller=new AbortController();
      const seq=++revision;
      setPage(undefined);setError(false);
      if(document.hidden)return;
      try{
        const res=await fetch("/api/memories/search",{method:"POST",cache:"no-store",signal:controller.signal,
          headers:{"Content-Type":"application/json"},body:JSON.stringify({...search,viewer})});
        if(seq!==revision)return;
        if(res.status===401){window.location.assign("/login");return;}
        if(!res.ok)throw Error();
        const reply=await res.json();
        if(seq===revision)setPage(reply);
      }catch{if(seq===revision)setError(true);}
    }
    const restore=(event:PageTransitionEvent)=>{if(event.persisted)void read();};
    void read();
    document.addEventListener("visibilitychange",read);
    window.addEventListener("pageshow",restore);
    return ()=>{revision++;controller?.abort();document.removeEventListener("visibilitychange",read);window.removeEventListener("pageshow",restore);};
  },[search,viewer,retry]);
  function request(query:string,offset=0){
    setPage(undefined);setError(false);setSearch({query,offset});
  }
  return <main className="shell">
    <FamailinkChrome active="memories" username={username} personId={viewer}/>
    <PrivatePhotos viewer={viewer} mayUpload={!!welcome}/>
    <section className="history">
      <header><p>From Share</p><h1>Memories</h1>
        <p>Find a family photo by a name, place, date or words from a reply.</p></header>
      <form onSubmit={e=>{e.preventDefault();request(term.trim());}}>
        <input aria-label="Search memories" type="search" maxLength={120} placeholder="Search your family’s recollections" value={term} onChange={e=>setTerm(e.target.value)}/>
        <button className="primary-button">Search</button>
        {(search.query||search.exact||search.offset>0)&&<button type="button" className="secondary-button" onClick={()=>{setTerm("");request("");}}>All memories</button>}
      </form>
      {error?<p role="alert">Memories couldn’t load. <button onClick={()=>setRetry(r=>r+1)}>Retry</button></p>:
        !page?<p role="status">Finding photos and replies…</p>:
        !page.items.length?<p role="status">{search.exact?"This memory is unavailable.":search.query?"No matching memories. Try another phrase.":"No group photos with replies yet."} <Link href="/conversations">Open Share</Link></p>:
        page.items.map(item=><Evidence viewer={viewer} key={item.reply} item={item}/>)}
      <div className="history-paging">
        {search.offset>0&&<button className="secondary-button" onClick={()=>request(search.query,search.offset-12)}>Newer</button>}
        {page?.more&&<button className="secondary-button" onClick={()=>request(search.query,search.offset+12)}>Older</button>}
      </div>
    </section>
  </main>;
}
