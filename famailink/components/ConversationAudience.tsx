/* eslint-disable @next/next/no-img-element -- Requests go through the authenticated media route. */
"use client";

import { useState } from "react";
import { initials } from "./ShareUI";

type Person = { personId:string; displayName:string; portrait?:string };

export function readersFor<T extends Person>(members:T[], ids?:string[]) {
  if (!ids) return members;
  const allowed = new Set(ids);
  return members.filter(person => allowed.has(person.personId));
}

export function readerNames(members:Person[], viewer:string) {
  const others = members.filter(m => m.personId !== viewer);
  const first = (m:Person) => m.displayName.trim().split(/\s+/)[0];
  const names = others.slice(0,3).map(m =>
    others.some(p => p.personId !== m.personId && first(m)===first(p)) ? m.displayName : first(m));
  return (names.join(", ") || "You") + (others.length>3 ? " +"+(others.length-3) : "");
}

export function Portrait({person}:{person:Person}) {
  const [failed,setFailed] = useState("");
  return <span aria-hidden="true" className="reader-face">
    {initials(person.displayName)}
    {person.portrait && person.portrait!==failed &&
      <img src={person.portrait} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
        onError={()=>setFailed(person.portrait || "")}/>}
  </span>;
}

export function Faces({members,viewer,compact=false}:{members:Person[];viewer:string;compact?:boolean}) {
  const others = members.filter(m=>m.personId!==viewer);
  const limit = compact && others.length>3 ? 2 : 3;
  return <span className={"reader-stack"+(compact&&others.length>1?" clustered":"")} aria-hidden="true">
    {others.slice(0,limit).map(m=><Portrait key={m.personId} person={m}/>)}
    {others.length>limit && <span className="reader-face">+{others.length-limit}</span>}
  </span>;
}

const labels:Record<string,string> = {
  parents:"Parent",siblings:"Sibling",spouse:"Spouse",children:"Child",cousins:"Cousin",
  grandparents:"Grandparent",grandchildren:"Grandchild",aunts_uncles:"Aunt or uncle",
  nieces_nephews:"Niece or nephew",cousins_children:"Cousin’s child",extended_family:"Extended family",
  parents_in_law:"Parent-in-law",children_in_law:"Child-in-law",siblings_in_law:"Sibling-in-law",
  grandparents_in_law:"Grandparent-in-law",nieces_nephews_in_law:"Niece or nephew-in-law"
};

export function relationship(id:string, options:{key:string;label:string;personIds:string[];maternalPersonIds:string[];paternalPersonIds:string[]}[]) {
  return options.filter(o=>o.key!=="everyone" && o.personIds.includes(id)).map(o=>{
    const mother=o.maternalPersonIds?.includes(id),father=o.paternalPersonIds?.includes(id);
    return (labels[o.key]||o.label)+(!!mother===!!father?"":mother?" · Maternal":" · Paternal");
  }).join(", ");
}
