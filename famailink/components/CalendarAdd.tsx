"use client";
import {useState} from "react";
import {HomeIcon} from "./HomeArt";

export type Creation="event"|"announcement";
export function CalendarAdd({create,compact=false}:{create:(kind:Creation)=>void;compact?:boolean}){
  const [open,toggle]=useState(false);
  function choose(kind:Creation){
    toggle(false);
    create(kind);
  }
  return <>
    <button className={compact?"calendar-plus":"primary-button"} aria-label="Add event or announcement"
      aria-haspopup="dialog" onClick={()=>toggle(true)}><HomeIcon kind="plus"/>{!compact&&"Add"}</button>
    {open&&<dialog ref={el=>{if(el&&!el.open)el.showModal();}} onCancel={()=>toggle(false)} className="calendar-add" aria-label="Add to Home">
      <div className="h-heading"><h2>Add to Home</h2><button aria-label="Close menu" onClick={()=>toggle(false)}>×</button></div>
      <button onClick={()=>choose("event")}><HomeIcon kind="event"/><span><strong>New event</strong><small>Plan a gathering with a date and place.</small></span></button>
      <button onClick={()=>choose("announcement")}><HomeIcon kind="speaker"/><span><strong>New announcement</strong><small>Share family news or a story.</small></span></button>
    </dialog>}
  </>;
}
