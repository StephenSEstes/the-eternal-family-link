"use client";
import {useState} from "react";
import type {InviteDirectoryPerson} from "@/lib/invite/types";

export function PasskeyInvite({people}:{people:InviteDirectoryPerson[]}){
  const [id,choose]=useState("");
  const [filter,search]=useState("");
  const [note,write]=useState("");
  const [step,show]=useState<"edit"|"review"|"sending"|"sent">("edit");
  const [error,report]=useState("");
  const person=people.find(p=>p.personId===id);
  async function send(){
    if(step!=="review" || !person)return;
    show("sending");report("");
    try{
      const response=await fetch("/api/tree/invitations",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"passkey",personId:id,message:note.trim()})});
      const result=await response.json();
      if(response.status===201 && result.ok){show("sent");return;}
      report(result.message||"Check the family tree before retrying.");
    }catch{report("Couldn’t confirm delivery. Check the family tree before retrying.");}
    show("review");
  }
  return <section className="panel login-form">
    {step==="edit"?<>
      <label>Find a relative<input className="input" value={filter} onChange={e=>{search(e.target.value);choose("");}}/></label>
      <select className="input" aria-label="Choose a relative" value={id} onChange={e=>choose(e.target.value)}>
        <option value="">Choose a relative</option>
        {people.filter(p=>p.displayName.toLowerCase().includes(filter.trim().toLowerCase())).map(p=>
          <option key={p.personId} value={p.personId}>{p.displayName} · {p.relationshipSummary}</option>)}
      </select>
      {person&&<p>{person.email?"Email on file: "+person.email:"Confirm an email on this profile first."}</p>}
      <label>Your message<textarea className="input" rows={6} maxLength={350} value={note} onChange={e=>write(e.target.value)}/></label>
      <button className="primary-button" disabled={!person?.email||!note.trim()} onClick={()=>show("review")}>Review invitation</button>
    </>:step==="sent"?<>
      <p role="status">Invitation sent to {person?.displayName}. The link expires in 30 minutes.</p>
      <button onClick={()=>{show("edit");choose("");search("");write("");}}>Invite another relative</button>
    </>:<>
      <h2>Invite {person?.displayName}?</h2>
      <p>{person?.email}</p><p style={{whiteSpace:"pre-line"}}>{note}</p>
      <p>They’ll receive a one-use link valid for 30 minutes, instructions to create a passkey and directions to message you privately. This replaces any previous password invitation. You’ll each get a confirmation when they join.</p>
      {error&&<p role="alert">{error}</p>}
      <button className="primary-button" disabled={step==="sending"} onClick={send}>{step==="sending"?"Sending…":"Send invitation"}</button>
      <button disabled={step==="sending"} onClick={()=>{show("edit");report("");}}>Edit</button>
    </>}
  </section>;
}
