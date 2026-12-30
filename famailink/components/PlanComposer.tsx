"use client";
import {useState,useRef,useEffect,type FormEvent} from "react";
import {addDays,type GroupItem,type HomeGroup} from "@/lib/home/calendar";
import {lifeTypes} from "@/lib/family/life";
import {AnnouncementAudience,useAudience} from "./AnnouncementAudience";
import type {Creation} from "./CalendarAdd";

export function planUrl(params:Record<string,string>={}){
  return "/api/home/plans?"+new URLSearchParams({zone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC",...params});
}
export async function savePlan(viewer:string,payload:object){
  const response=await fetch(planUrl(),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({viewer,...payload})});
  if(!response.ok)return response.status;
  return (await response.json()).ok?200:503;
}
type Photo={id:string;caption:string};
function PhotoChoice({viewer,initial}:{viewer:string;initial?:string}){
  const [value,set]=useState(initial||"");
  const [photos,put]=useState<Photo[]>();
  const [more,next]=useState(false),[busy,wait]=useState(false),[error,fail]=useState(false);
  async function load(){
    wait(true);fail(false);
    try{
      const response=await fetch(planUrl({photos:String(photos?.length||0)}),{cache:"no-store"});
      if(!response.ok)throw Error();
      const data=await response.json();
      put([...(photos||[]),...data.photos]);next(data.photos.length===25);
    }catch{fail(true);}finally{wait(false);}
  }
  const url=(id:string)=>"/api/welcome/photos?"+new URLSearchParams({id,viewer,small:"1"});
  return <>
    <input type="hidden" name="photo" value={value}/>
    {value?<div className="h-links">
      {/* eslint-disable-next-line @next/next/no-img-element -- Signed-in image. */}
      <img src={url(value)} width={76} alt="Selected photo"/>
      <button type="button" onClick={()=>set("")}>Remove photo</button>
    </div>:<>
      {!!photos?.length&&<div className="cal-photos">{photos.map((p,i)=><button type="button" key={p.id} onClick={()=>set(p.id)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Signed-in image. */}
        <img src={url(p.id)} loading="lazy" alt={p.caption||"Photo "+(i+1)}/>
      </button>)}</div>}
      {photos?.length===0&&<small>No shared photos in your library yet.</small>}
      {(!photos||more)&&<button disabled={busy} type="button" onClick={load}>{busy?"Loading photos…":error?"Retry loading photos":more?"More photos":"Add a shared photo"}</button>}
    </>}
    {(value||photos)&&<small>Only people with access to the original photo can see it.</small>}
  </>;
}
export type Draft={kind:Creation;date?:string;item?:GroupItem;source?:{thread:string;topic:string;name:string}};
export function PlanComposer({draft,viewer,today,groups,close,saved,suggest}:{
  draft:Draft;viewer:string;today:string;groups:HomeGroup[];close:()=>void;saved:(message:string)=>void;
  suggest?:(text:string,source:"Announcement",kind:string,id:string)=>void;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const request=useRef<{body:string;id:string}|null>(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const lock=useRef(false);
  const {kind,item,source}=draft;
  const event=kind==="event",prior=item?.kind==="event"?item:undefined;
  const [group,setGroup]=useState(source?.thread||item?.groupId||"");
  const audience=useAudience(!item,group,source?.topic);
  const [review,setReview]=useState(false);
  const [rsvp,ask]=useState(item?.plan?.rsvp||false);
  const [announce,publish]=useState(item?.plan?.announced||false);
  const [day,chooseDay]=useState(prior?.date||draft.date||addDays(today,1));
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(lock.current)return;
    const form=new FormData(e.currentTarget);
    const text=String(form.get("text")||"").trim(),title=String(form.get("title")||"").trim();
    if(!title||!event&&!text){setError("Complete the required fields.");return;}
    if(!item&&!audience.selected.length)return;
    if(!review){setReview(true);setError("");dialog.current?.scrollTo?.(0,0);return;}
    const payload={...Object.fromEntries(form),title,text,kind,announce,rsvp,groupId:group,topic:source?.topic||"",
      ...(item?{op:"edit",revision:item.plan?.revision}:{op:"create",selection:audience.selection,recipientIds:audience.selected.map(p=>p.id)})};
    const body=JSON.stringify(payload);
    if(request.current?.body!==body)request.current={id:item?.id||crypto.randomUUID(),body};
    const id=request.current.id;
    lock.current=true;setBusy(true);setError("");
    try{
      const status=await savePlan(viewer,{...payload,id});
      if(status===409){
        if(!item)audience.reload();
        setReview(false);
        setError(item?"This item changed. Reopen it to review the latest details.":"Recipients changed. Review the refreshed list.");
        return;
      }
      if(status===400||status===403||status===404){setReview(false);setError("Check the date, photo and recipients before saving.");return;}
      if(status!==200)throw Error();
      if(!event&&!item)suggest?.(title+" "+text,"Announcement",String(form.get("lifeKind")||""),id);
      saved(item?"Changes saved.":event?"Event added.":"Announcement posted.");
    }catch{setError("Save couldn’t be confirmed. Your draft is ready to retry.");}
    finally{lock.current=false;setBusy(false);}
  }
  return <dialog ref={dialog} aria-labelledby="plan-title" onCancel={e=>{e.preventDefault();if(!busy)close();}}>
    <div className="h-heading"><h2 id="plan-title">{review?"Review":item?"Edit":"New"} {kind}</h2>
      <button aria-label="Close" disabled={busy} onClick={close}>×</button></div>
    <form onSubmit={submit}>
      <fieldset className="h-detail" disabled={busy} onChange={()=>setReview(false)}>
        <label>{event?"Event name":"Headline"}<input name="title" required maxLength={80} defaultValue={item?.title}/></label>
        {event?<><div className="h-timing">
          <label>Date<input name="date" type="date" required min={today} value={day} onChange={e=>chooseDay(e.target.value)}/></label>
          <label>Local time (optional)<input name="time" type="time" defaultValue={prior?.time}/></label>
        </div>
        <label>Location (optional)<input name="location" maxLength={90} defaultValue={prior?.location}/></label>
        <small>Times are local to the event location.{item&&" Changing the date or time clears previous RSVPs."}</small></>:
        <label>Show through<input type="date" name="through" required min={today} defaultValue={item?.plan?.through||addDays(today,6)}/><small>After this day it moves to History.</small></label>}
        <label>{event?"Details (optional)":"News or story"}<textarea name="text" required={!event} maxLength={500} defaultValue={item?.text}/></label>
        {!event&&!item&&<label>Announcement type<select name="lifeKind"><option value="">Recognize automatically</option>{lifeTypes.map(t=><option key={t}>{t}</option>)}</select>
          <small>Only you see suggestions. Review them before updating the tree.</small></label>}
        <PhotoChoice viewer={viewer} initial={item?.plan?.photoId}/>
        {event&&<>
          <label className="h-follow"><input type="checkbox" checked={announce} onChange={e=>publish(e.target.checked)}/>Also announce on Home until the event</label>
          <label className="h-follow"><input type="checkbox" checked={rsvp} onChange={e=>ask(e.target.checked)}/>Ask for RSVPs</label>
        </>}
        {item?<small>The original audience stays the same.</small>:<>
          {source?<strong>From Share · {source.name}</strong>:
          <label>Share with<select name="groupId" value={group} onChange={e=>{setGroup(e.target.value);audience.reload();}}>
            <option value="">My sharing preferences</option>
            {groups.map(g=><option key={g.id} value={g.id}>{g.name} ({g.size})</option>)}
          </select></label>}
          {!review&&<AnnouncementAudience value={audience}/>}
          {review&&<div className="cal-review"><strong>Share on Home with {audience.selected.length}</strong>
            <p>{audience.selected.map(p=>p.name).join(", ")}</p><small>Replies are visible to this audience. No message or device alert will be sent.</small></div>}
        </>}
      </fieldset>
      {error&&<p role="alert">{error}</p>}
      <div className="h-links">
        <button type="button" disabled={busy} onClick={()=>review?setReview(false):close()}>{review?"Keep editing":"Cancel"}</button>
        <button className="primary-button" disabled={busy||!item&&!audience.selected.length}>{busy?"Saving…":!review?"Review":item?"Save changes":event?"Add event":"Post announcement"}</button>
      </div>
    </form>
  </dialog>;
}
