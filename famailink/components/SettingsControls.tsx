"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { RelativeSearch, type Person } from "./RelativeSearch";

export async function request(path:string,body?:object,method="PUT"){
  const result=await fetch(path,body?{method,headers:{"content-type":"application/json"},body:JSON.stringify(body)}:{cache:"no-store"});
  const payload=await result.json().catch(()=>null);
  if(!result.ok || !payload) throw Error(result.status===409?payload?.error:"Couldn’t confirm the change. Check your connection and try again.");
  return payload;
}
export function Sheet({title,close,busy,children}:{title:string;close:()=>void;busy:boolean;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close();},[]);
  return <dialog className="fl-dialog" aria-label={title} ref={ref} onCancel={e=>{e.preventDefault();if(!busy)close();}}>
    <div className="fl-line"><h2>{title}</h2><button className="secondary-button" aria-label="Close" disabled={busy} onClick={close}>×</button></div>
    <fieldset disabled={busy}>{children}</fieldset>
  </dialog>;
}
export function Blocked({people,blocked}:{people:Person[];blocked:{personId:string;displayName:string}[]}) {
  const router=useRouter();
  const [open,setOpen]=useState(false);
  const [person,select]=useState<Person|null>(null);
  const [list,setList]=useState(blocked);
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  function close(){setOpen(false);select(null);setStatus("");}
  async function change(p:{personId:string;displayName:string},block:boolean){
    if(busy || (!block && !window.confirm("Unblock "+p.displayName+"? Your existing sharing choices will apply again."))) return;
    setBusy(true);setStatus("Saving…");
    try {
      await request("/api/access/blocks",{personId:p.personId,blocked:block});
      setList(block?[...list,p]:list.filter(row=>row.personId!==p.personId));
      close();setStatus(p.displayName+(block?" blocked.":" unblocked."));router.refresh();
    } catch {setStatus("Couldn’t confirm the change. Try again.");}
    finally {setBusy(false);}
  }
  return <>
    {!list.length && <p>No one is blocked.</p>}
    {list.map(p=><div className="fl-line" key={p.personId}>{p.displayName}<button className="secondary-button" disabled={busy} onClick={()=>change(p,false)}>Unblock</button></div>)}
    <button className="primary-button" disabled={busy} onClick={()=>{setStatus("");setOpen(true);}}>Block a person</button>
    {!open && <p role="status">{status}</p>}
    {open && <Sheet title="Block a person" busy={busy} close={close}>
      <RelativeSearch label="Person to block" choose={select} people={people.filter(p=>!list.some(b=>b.personId===p.personId))}/>
      {person && <strong>{person.displayName} · {person.relation}</strong>}
      <p>Blocking hides profile content from each other and stops notifications between you. You can’t join new groups together. Existing group history stays available.</p>
      <p role="status">{status}</p>
      <div className="fl-actions"><button className="secondary-button" onClick={close}>Cancel</button>
        <button className="primary-button" disabled={!person} onClick={()=>person && change(person,true)}>Block person</button></div>
    </Sheet>}
  </>;
}
type Group={circleId:string;title:string;mutedUntil?:string};
export function MutedGroups({groups}:{groups:Group[]}) {
  const router=useRouter();
  const [muted,setMuted]=useState(()=>new Set(groups.filter(g=>g.mutedUntil && Date.parse(g.mutedUntil)>Date.now()).map(g=>g.circleId)));
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState("");
  async function change(group:Group) {
    if(busy)return;
    const id=group.circleId, mute=!muted.has(id);
    setBusy(true);setStatus("Saving…");
    try {
      await request("/api/conversations/circles/"+encodeURIComponent(id)+"/members",{action:mute?"mute":"unmute"},"POST");
      const next=new Set(muted);
      if(mute) next.add(id); else next.delete(id);
      setMuted(next);setStatus(group.title+(mute?" muted.":" unmuted."));router.refresh();
    }catch {setStatus("Couldn’t update group alerts. Try again.");}
    finally{setBusy(false);}
  }
  return <>
    <p>{groups.length?"Muted groups stay in Share. You can still read their messages.":"You haven’t joined any groups yet."}</p>
    <p role="status">{status}</p>
    {[...groups].sort((a,b)=>Number(muted.has(b.circleId))-Number(muted.has(a.circleId))).map(g=>
      <div className="fl-line" key={g.circleId}><strong>{g.title}</strong>
        <button className="secondary-button" disabled={busy} onClick={()=>change(g)}>{muted.has(g.circleId)?"Unmute":"Mute"}</button></div>)}
  </>;
}
