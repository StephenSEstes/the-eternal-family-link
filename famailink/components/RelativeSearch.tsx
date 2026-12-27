"use client";
import { useId, useState } from "react";
import type { Person } from "@/lib/access/relation";
export type {Person};
function normalize(text:string) {
  return text.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
}
export function RelativeSearch({people,label,choose,disabled=false}:{people:Person[];label:string;choose:(p:Person|null)=>void;disabled?:boolean}) {
  const id=useId();
  const [text,setText]=useState("");
  const [open,setOpen]=useState(false);
  const [active,setActive]=useState(0);
  const terms=normalize(text).split(" ");
  const matches=people.filter(p=>{
    const value=normalize(p.displayName+" "+p.relation);
    return terms.every(term=>value.includes(term));
  });
  function pick(p:Person){
    setText(p.displayName);
    choose(p);
    setOpen(false);
  }
  function move(i:number){
    setActive(i);
    document.getElementById(id+"-"+i)?.scrollIntoView?.({block:"nearest"});
  }
  return <div className="relative-search">
    <label className="field"><span>{label}</span>
      <input type="search" role="combobox" aria-autocomplete="list" autoComplete="off" placeholder="Name or relationship"
        aria-controls={id} aria-expanded={open} aria-activedescendant={open&&matches[active]?id+"-"+active:undefined}
        className="input" value={text} disabled={disabled}
        onFocus={()=>{setActive(0);setOpen(true);}} onBlur={()=>setOpen(false)}
        onChange={e=>{choose(null);setText(e.target.value);setActive(0);setOpen(true);}}
        onKeyDown={e=>{
          if(e.key==="Escape" && open){e.preventDefault();e.stopPropagation();setOpen(false);}
          if(e.key==="ArrowDown" || e.key==="ArrowUp"){
            e.preventDefault();setOpen(true);
            if(matches.length) move(open?(active+(e.key==="ArrowDown"?1:-1)+matches.length)%matches.length:0);
          }
          if(e.key==="Enter" && open){e.preventDefault();if(matches[active])pick(matches[active]);}
        }}/>
    </label>
    <div id={id} role="listbox" aria-label={label} hidden={!open}>
      {matches.map((p,i)=><button type="button" role="option" tabIndex={-1} aria-selected={i===active} key={p.personId}
        id={id+"-"+i} onMouseDown={e=>e.preventDefault()} onClick={()=>pick(p)}>
        <strong>{p.displayName}</strong><small>{p.relation}{p.blocked?" · Blocked":""}</small>
      </button>)}
      {!matches.length && <p role="status">No matches. Try a name or relationship.</p>}
    </div>
  </div>;
}
