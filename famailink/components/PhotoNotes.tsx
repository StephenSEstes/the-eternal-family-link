"use client";
import {useEffect,useRef,useState} from "react";
import type {PhotoRef} from "@/lib/media/photo-access.server";

export async function collectionRequest(viewer:string,op:string,fields:object={}){
  const res=await fetch("/api/photo-collections",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({viewer,op,...fields})});
  if(!res.ok)throw Error(res.status===409?"This collection changed. Reopen it before editing.":res.status===400?"Check the title, dates and selected photos.":"Unavailable. Check access and try again.");
  return res.json();
}

type Target={viewer:string;photo?:PhotoRef;id?:string;post?:string;section?:"story"|"comment"|"overview";onBusy?:(status:string)=>void};
type Note={id:string;author:string;text:string;kind:string};
export function PhotoNotes({viewer,photo,id,post,section,onBusy}:Target){
  const change=useRef(0);
  const [notes,set]=useState<Note[]>([]);
  const [tab,choose]=useState("comment");
  const kind=section&&section!=="overview"?section:tab;
  const [text,write]=useState("");
  const [status,say]=useState("");
  const [busy,wait]=useState(false);
  const owner=photo?.owner,key=photo?.id;
  const draft=JSON.stringify(["photo-note",viewer,owner,key,id,post,kind]);
  useEffect(()=>{
    let live=true;
    const revision=change.current;
    collectionRequest(viewer,"notes",{photo:owner?{owner,id:key}:undefined,id,post})
      .then(data=>{if(live&&revision===change.current)set(data.notes);}).catch(()=>{if(live&&revision===change.current)say("Couldn’t load stories and comments.");});
    return ()=>{live=false;};
  },[viewer,owner,key,id,post]);
  useEffect(()=>{write(sessionStorage.getItem(draft)||"");},[draft]);
  async function add(){
    wait(true);onBusy?.("Saving "+kind+"…");
    try{
      const data=await collectionRequest(viewer,"addNote",{photo:owner?{owner,id:key}:undefined,id,post,kind,text});
      change.current++;set(data.notes);write("");sessionStorage.removeItem(draft);say(kind==="story"?"Story saved":"Comment saved");
    }catch{say("Couldn’t save. Try again.");}finally{wait(false);onBusy?.("");}
  }
  if(section==="overview")return <>
    {["story","comment"].map(k=>{
      const records=notes.filter(n=>n.kind===k);
      return records.length?<section key={k} className="pm-records"><strong>{k==="story"?"Stories":"Comments"} · {records.length}</strong>
        {records.map(n=><p key={n.id}><b>{n.author}</b>{"\n"}{n.text}</p>)}</section>:null;
    })}{status&&<span role="status">{status}</span>}</>;
  return <section className="pp-notes">{!section&&<strong>Stories and comments</strong>}
    {notes.filter(n=>!section||n.kind===section).map(n=><p key={n.id}><b>{n.author} · {n.kind}</b>{"\n"}{n.text}</p>)}
    {!section&&<div className="pp-actions">{["comment","story"].map(k=><button type="button" key={k} disabled={busy} aria-pressed={k===kind} onClick={()=>choose(k)}>{k==="story"?"Story":"Comment"}</button>)}</div>}
    <textarea aria-label={kind==="story"?"New story":"New comment"} rows={kind==="story"?5:2} disabled={busy} maxLength={6000} placeholder={kind==="story"?"Tell the story…":"Add a comment…"} value={text} onChange={e=>{write(e.target.value);sessionStorage.setItem(draft,e.target.value);}}/>
    <small>Visible to people who can see this {id?"collection":"photo"}. No message is sent.</small>
    <button type="button" disabled={busy||!text.trim()} onClick={add}>Save {kind}</button>
    {status&&<span role="status">{status}</span>}
  </section>;
}
