"use client";
import {useState,useEffect,useRef} from "react";
import Link from "next/link";
import type {GroupItem} from "@/lib/home/calendar";
import {activeItem} from "@/lib/home/deck";
import {planUrl,savePlan} from "./PlanComposer";

type Thread={guests:{name:string;rsvp:string}[];replies:{id:string;author:string;text:string;stamp:string}[]};
const options:Record<string,string>={yes:"Going",maybe:"Maybe",no:"Can’t go"};
export function PlanDiscussion({item,today,viewer,edit,changed}:{item:GroupItem;today:string;viewer:string;edit:()=>void;changed:(i:GroupItem)=>void}){
  const plan=item.plan!;
  const [answer,respond]=useState(plan.response),[days,remind]=useState(plan.reminder);
  const [content,display]=useState<Thread>(),[attempt,retry]=useState(0),[failed,fail]=useState(false);
  const [busy,wait]=useState(false),[error,setError]=useState(""),[message,status]=useState("");
  const [text,write]=useState("");
  const sending=useRef<{id:string;text:string}|null>(null);
  const live=activeItem(item,today,Date.now());
  useEffect(()=>{
    const controller=new AbortController();
    fetch(planUrl({id:item.id}),{cache:"no-store",signal:controller.signal}).then(async r=>{
      if(!r.ok)throw Error();
      const data=await r.json();if(!controller.signal.aborted)display(data);
    }).catch(()=>{if(!controller.signal.aborted)fail(true);});
    return ()=>controller.abort();
  },[item.id,attempt]);
  async function send(reply:boolean){
    if(busy)return;
    wait(true);status("");setError("");
    if(reply&&sending.current?.text!==text)sending.current={id:crypto.randomUUID(),text};
    try{
      const result=await savePlan(viewer,{id:item.id,revision:plan.revision,...(reply?
        {op:"reply",text,replyId:sending.current!.id}:{op:"respond",response:answer,reminder:days})});
      if(result===409||result===404){setError("This item changed or is no longer available. Reopen Home to check it.");return;}
      if(result!==200)throw Error();
      if(reply){write("");sending.current=null;retry(n=>n+1);status("Reply posted.");}
      else{changed({...item,plan:{...plan,response:answer,reminder:days}});status("Preferences saved.");}
    }catch{setError("Couldn’t confirm the save. Try again.");}finally{wait(false);}
  }
  return <>
    {plan.photo&&<a href={plan.photo} target="_blank" rel="noreferrer">
      {/* eslint-disable-next-line @next/next/no-img-element -- Original media permissions apply. */}
      <img className="cal-image" src={plan.photo+"&small=1"} alt="Shared photo" onError={e=>{e.currentTarget.hidden=true;}}/></a>}
    {plan.revision>1&&<small>Updated {new Date(plan.updated).toLocaleDateString()}</small>}
    {item.kind==="announcement"&&<small>Shown through {new Date(plan.through+"T12:00:00").toLocaleDateString()}</small>}
    {plan.mine&&<button onClick={edit}>Edit {item.kind}</button>}
    {item.kind==="event"&&live&&<fieldset className="h-detail" disabled={busy}>
      {plan.rsvp&&!plan.mine&&<label>RSVP<select value={answer} onChange={e=>{respond(e.target.value);status("");}}>
        <option value="">No response</option>{Object.keys(options).map(key=><option key={key} value={key}>{options[key]}</option>)}
      </select><small>Only the organizer sees your answer.</small></label>}
      <label>Remind me on Home<select value={days} onChange={e=>{remind(e.target.value);status("");}}>
        <option value="">Off</option><option value="0">On the day</option><option value="1">Starting the day before</option><option value="7">Starting a week before</option>
      </select></label>
      <button onClick={()=>send(false)}>Save {plan.rsvp&&!plan.mine?"RSVP and reminder":"reminder"}</button>
    </fieldset>}
    {plan.mine&&content&&<details><summary>{plan.rsvp?"Invitations and RSVPs":"Recipients"} ({content.guests.length})</summary>
      {content.guests.map((g,i)=><p key={i}>{g.name}{plan.rsvp&&" · "+(options[g.rsvp]||"No response")}</p>)}</details>}
    {plan.topic&&<Link className="secondary-button" href={"/conversations?"+new URLSearchParams({circleId:item.groupId,conversationId:plan.topic})}>Open original conversation</Link>}
    <h3>Discussion</h3>
    {failed?<button onClick={()=>{fail(false);retry(n=>n+1);}}>Couldn’t load replies. Retry</button>:!content?<small>Loading replies…</small>:
      content.replies.map(r=><div key={r.id}><strong>{r.author}</strong> <small>{new Date(r.stamp).toLocaleString()}</small><p className="h-body">{r.text}</p></div>)}
    <label>Reply<textarea maxLength={500} value={text} disabled={busy} onChange={e=>{write(e.target.value);status("");}}/>
      <small>Everyone who can see this {item.kind} can read your reply.</small></label>
    <button disabled={busy||!text.trim()} onClick={()=>send(true)}>Post reply</button>
    {message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}
  </>;
}
