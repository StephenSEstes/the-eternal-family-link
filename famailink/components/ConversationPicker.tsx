"use client";

import { useState, type ReactNode } from "react";
import { ShareDialog, initials, Icon } from "./ShareUI";
import { AttachmentTray } from "./AttachmentTray";
import { attachmentError, type Attachment } from "@/lib/media/attachment";
import { MAX_ATTACHMENTS } from "@/lib/media/album";

type Person = {personId:string;displayName:string};
type Option = {key:string;label:string;personIds:string[];supportsSides:boolean;maternalPersonIds:string[];paternalPersonIds:string[]};
type Group = {circleId:string;title:string;members:Person[];directTopic?:string};
type Side = "both"|"maternal"|"paternal";
const fold=(s:string)=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
export function RelationshipPicker({options,eligible,selected,close,add}:{
  options:Option[];eligible:Set<string>;selected:Set<string>;close:()=>void;add:(ids:string[])=>void;
}){
  const [query,setQuery]=useState("");
  const [choices,setChoices]=useState<Record<string,Side>>({});
  const rows=options.map(o=>{
    const side=choices[o.key]||"both";
    const ids=(side==="maternal"?o.maternalPersonIds:side==="paternal"?o.paternalPersonIds:o.personIds).filter(id=>eligible.has(id));
    return {...o,side,ids};
  });
  const additions=[...new Set(rows.filter(o=>choices[o.key]).flatMap(o=>o.ids))].filter(id=>!selected.has(id));
  const visible=rows.filter(o=>fold(o.label).includes(fold(query)));
  return <ShareDialog title="Add by relationship" close={close}>
    <div className="new-chat">
      <input type="search" className="input" aria-label="Find a relationship" placeholder="Find a relationship" value={query} onChange={e=>setQuery(e.target.value)}/>
      <div className="chat-directory">
        {!visible.length&&<p>No matching relationships.</p>}
        {visible.map(o=><div className="relationship-row" key={o.key}>
          <label><input type="checkbox" checked={!!choices[o.key]} onChange={()=>{
            const next={...choices};
            if(next[o.key])delete next[o.key];else next[o.key]="both";
            setChoices(next);
          }}/>{o.label} <small>{o.ids.length}</small></label>
          {o.supportsSides&&<select aria-label={"Family side for "+o.label} value={o.side}
            onChange={e=>setChoices({...choices,[o.key]:e.target.value as Side})}>
            <option value="both">Both sides</option>
            {!!o.maternalPersonIds.length&&<option value="maternal">Maternal</option>}
            {!!o.paternalPersonIds.length&&<option value="paternal">Paternal</option>}
          </select>}
        </div>)}
      </div>
      <small role="status">{selected.size+additions.length} selected in total · Review recipients before sending.</small>
      <button className="primary-button" disabled={!additions.length} onClick={()=>add(additions)}>Add {additions.length} {additions.length===1?"person":"people"}</button>
    </div>
  </ShareDialog>;
}

export type NewChat = {ids:string[];text:string;name:string;files:Attachment[];existing?:string};
export function ConversationPicker({people,options,groups,viewer,locked,busy,directoryNotice,feedback,submit,close}:{
  people:Person[];options:Option[];groups:Group[];viewer:string;locked:string[];busy:boolean;
  directoryNotice?:ReactNode;feedback:ReactNode;submit:(chat:NewChat)=>void;close:()=>void;
}){
  const [ids,setIds]=useState(locked);
  const [query,setQuery]=useState("");
  const [relationships,setRelationships]=useState(false);
  const [name,setName]=useState("");
  const [text,setText]=useState("");
  const [files,setFiles]=useState<Attachment[]>([]);
  const [error,setError]=useState("");
  const [explicit,setExplicit]=useState("");
  const selected=new Set(ids);
  const eligible=new Map(people.filter(p=>p.personId!==viewer).map(p=>[p.personId,p]));
  const directory=new Map(groups.flatMap(g=>g.members.map(m=>[m.personId,m.displayName] as const)));
  eligible.forEach(p=>directory.set(p.personId,p.displayName));
  const matches=groups.filter(g=>g.members.length===ids.length+1&&g.members.some(m=>m.personId===viewer)&&
    g.members.every(m=>m.personId===viewer||selected.has(m.personId)));
  const match=explicit?matches.find(g=>g.circleId===explicit):matches.find(g=>ids.length!==1||g.directTopic);
  const terms=new Map<string,string[]>();
  for(const option of options)if(option.key!=="everyone")for(const id of option.personIds){
    const labels=terms.get(id)||[];labels.push(option.label);terms.set(id,labels);
  }
  const visible=[...eligible.values()].filter(p=>fold([p.displayName,...(terms.get(p.personId)||[])].join(" ")).includes(fold(query)));
  const recent=[...new Set(groups.filter(g=>g.directTopic).flatMap(g=>g.members.map(m=>m.personId)).filter(id=>eligible.has(id)))].slice(0,4);
  const existing=locked.length?[]:groups.filter(g=>!g.directTopic&&g.members.length>1&&fold(g.title).includes(fold(query)));
  function update(next:string[]){
    setIds([...new Set(next)]);setExplicit("");setQuery("");setName("");setError("");
  }
  function person(p:Person){
    const id=p.personId,checked=selected.has(id);
    return <button className="recipient-row" key={id} aria-pressed={checked} disabled={locked.includes(id)}
      onClick={()=>update(checked?ids.filter(i=>i!==id):[...ids,id])}>
      <span className="recipient-face">{initials(p.displayName)}</span>
      <span>{p.displayName}<small>{terms.get(id)?.join(" · ")}</small></span>
      <span className="recipient-check" aria-hidden="true">{checked?"✓":""}</span>
    </button>;
  }
  const canSubmit=(!directoryNotice|| (!!match&&!text.trim()&&!files.length))&&ids.length>locked.length&&(!explicit||!!match)&&(!ids.some(id=>!directory.has(id)));
  return <>
    {feedback}
    <fieldset disabled={busy} className="new-chat">
      <div className="recipient-chips"><strong>To</strong>{!ids.length&&<small>Choose one or more people</small>}
        {ids.map(id=><button key={id} disabled={locked.includes(id)} aria-label={"Remove "+directory.get(id)}
          onClick={()=>update(ids.filter(n=>n!==id))}>{directory.get(id)||"Unavailable member"}{!locked.includes(id)&&" ×"}</button>)}
      </div>
      <input type="search" placeholder="Search people, groups or relationships" className="input" aria-label="Search people, groups or relationships" value={query} onChange={e=>setQuery(e.target.value)}/>
      <div className="new-chat-bar"><button disabled={!!directoryNotice} onClick={()=>setRelationships(true)}><Icon name="plus" size={16}/>Add by relationship</button><small>{ids.length} selected</small></div>
      {directoryNotice}
      {locked.length>0&&<small>Earlier messages stay with the original group.</small>}
      {match?<small role="status">{match.directTopic?"Continue your private conversation.":'Continue in “'+match.title+'” with these same members.'}</small>:
        ids.length>1?<input className="input" aria-label="Group name" placeholder="Group name (optional)" value={name} maxLength={100} onChange={e=>setName(e.target.value)}/>:null}
      <div className="chat-directory">
        {visible.some(p=>recent.includes(p.personId))&&<><h3>Recent</h3>{recent.map(id=>visible.find(p=>p.personId===id)).map(p=>p&&person(p))}</>}
        {!!existing.length&&<><h3>Groups</h3>{existing.map(g=><button key={g.circleId} className="recipient-row" onClick={()=>{
          const members=g.members.map(m=>m.personId).filter(id=>id!==viewer);
          if(!ids.length&&!text.trim()&&!files.length)submit({ids:members,existing:g.circleId,text:"",name:"",files:[]});
          else {update(members);setExplicit(g.circleId);}
        }}><span className="recipient-face group"><Icon name="members"/></span><span>{g.title}<small>{g.members.length} members</small></span><Icon name="next"/></button>)}</>}
        {visible.some(p=>!recent.includes(p.personId))&&<><h3>Family</h3>{visible.filter(p=>!recent.includes(p.personId)).map(person)}</>}
        {!directoryNotice&&!visible.length&&!existing.length&&<p>No matches. Try a name or relationship.</p>}
      </div>
      {error&&<small role="alert">{error}</small>}
      {!!files.length&&<AttachmentTray items={files} busy={busy} onRemove={id=>setFiles(files.filter(f=>f.id!==id))} onRetry={()=>{}}/>}
      {!locked.length&&<div className="new-chat-bar">
        <button aria-label="Attach media" onClick={e=>e.currentTarget.parentElement?.querySelector("input")?.click()}><Icon name="plus"/></button>
        <input hidden type="file" multiple accept="image/*,video/*" onChange={e=>{
          const list=Array.from(e.target.files||[]);e.target.value="";
          if(list.some(f=>attachmentError(f))||files.length+list.length>MAX_ATTACHMENTS){setError("Check the file type, size and number of attachments.");return;}
          setError("");setFiles([...files,...list.map(file=>({id:crypto.randomUUID(),file}))]);
        }}/>
        <textarea aria-label="Write a message" rows={2} maxLength={4000} placeholder="Write a message…" className="input" value={text} onChange={e=>setText(e.target.value)}/>
      </div>}
      <div className="new-chat-bar"><button onClick={close}>Cancel</button>
        <button className="primary-button" disabled={!canSubmit} onClick={()=>submit({ids,text:text.trim(),name,files,existing:match?.circleId})}>
          {locked.length?"Open expanded group":files.length?"Review in chat":text.trim()?"Send":match?"Continue":"Start"}</button>
      </div>
    </fieldset>
    {relationships&&<RelationshipPicker options={options} eligible={new Set(eligible.keys())} selected={selected} close={()=>setRelationships(false)}
      add={added=>{update([...ids,...added]);setRelationships(false);}}/>}
  </>;
}
