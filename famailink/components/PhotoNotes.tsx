"use client";
import {useEffect,useState} from "react";
import type {PhotoRef} from "@/lib/media/photo-access.server";

export async function collectionRequest(viewer:string,op:string,fields:object={}){
  const res=await fetch("/api/photo-collections",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({viewer,op,...fields})});
  if(!res.ok)throw Error(res.status===409?"This collection changed. Reopen it before editing.":res.status===400?"Check the title, dates and selected photos.":"Unavailable. Check access and try again.");
  return res.json();
}

type Target={viewer:string;photo?:PhotoRef;id?:string;post?:string};
type Note={id:string;author:string;text:string;kind:string};
export function PhotoNotes({viewer,photo,id,post}:Target){
  const [notes,set]=useState<Note[]>([]);
  const [kind,choose]=useState("comment");
  const [text,write]=useState("");
  const [status,say]=useState("");
  const [busy,wait]=useState(false);
  const owner=photo?.owner,key=photo?.id;
  const draft=JSON.stringify(["photo-note",viewer,owner,key,id,post,kind]);
  useEffect(()=>{
    let live=true;
    collectionRequest(viewer,"notes",{photo:owner?{owner,id:key}:undefined,id,post})
      .then(data=>{if(live)set(data.notes);}).catch(()=>{if(live)say("Couldn’t load stories and comments.");});
    return ()=>{live=false;};
  },[viewer,owner,key,id,post]);
  useEffect(()=>{write(sessionStorage.getItem(draft)||"");},[draft]);
  async function add(){
    wait(true);
    try{
      const data=await collectionRequest(viewer,"addNote",{photo:owner?{owner,id:key}:undefined,id,post,kind,text});
      set(data.notes);write("");sessionStorage.removeItem(draft);say(kind==="story"?"Story saved":"Comment saved");
    }catch{say("Couldn’t save. Try again.");}finally{wait(false);}
  }
  return <section className="pp-notes"><strong>Stories and comments</strong>
    {notes.map(n=><p key={n.id}><b>{n.author} · {n.kind}</b>{"\n"}{n.text}</p>)}
    <div className="pp-actions">{["comment","story"].map(k=><button type="button" key={k} disabled={busy} aria-pressed={k===kind} onClick={()=>choose(k)}>{k==="story"?"Story":"Comment"}</button>)}</div>
    <textarea rows={kind==="story"?5:2} disabled={busy} maxLength={6000} placeholder={kind==="story"?"Tell the story…":"Add a comment…"} value={text} onChange={e=>{write(e.target.value);sessionStorage.setItem(draft,e.target.value);}}/>
    <small>Visible to people who can see this {id?"collection":"photo"}. No message is sent.</small>
    <button type="button" disabled={busy||!text.trim()} onClick={add}>Save {kind}</button>
    {status&&<span role="status">{status}</span>}
  </section>;
}
