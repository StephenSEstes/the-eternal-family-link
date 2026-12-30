"use client";
import {useEffect,useState} from "react";
import type {HomeData,Milestone} from "@/lib/home/calendar";
import {signals,upcoming} from "@/lib/home/briefing";
import {validDay} from "@/lib/home/calendar";
import {direction,homeNotice,type Visit} from "@/lib/home/welcome";
import {activity,activityKey,recentActions,type Activity,type Discovery} from "@/lib/home/discover";

type Idea={
  key:string;label:string;heading:string;detail:string;action:string;kind:Activity;
  item?:Milestone;href?:string;photo?:Discovery["photos"][number];answer?:string;
};
const day=(date:string,year=false)=>validDay(date)?new Date(date+"T12:00:00").toLocaleDateString("en-US",{
  month:"long",day:"numeric",...(year?{year:"numeric"}:{})
}):date;
function fewer(viewer:string):Activity[]{
  try{
    const values=JSON.parse(localStorage.getItem(activityKey(viewer)+".less")||"[]");
    return Array.isArray(values)?values.filter(activity):[];
  }catch{return [];}
}

export function useHomeIdeas(viewer:string,data:HomeData,excluded:Set<string>){
  const [visit,ready]=useState<Visit>();
  const calendar=signals(upcoming(data,Date.now())).join(",");
  const enabled=visit?.interview?.homeAI===homeNotice;
  const [result,put]=useState<Discovery>();
  const [resetId,restart]=useState(0);
  const [skip,hide]=useState<Activity[]>([]);
  function reset(){
    try{localStorage.removeItem(activityKey(viewer));localStorage.removeItem(activityKey(viewer)+".less");}catch{}
    hide([]);restart(n=>n+1);
  }
  function less(kind:Activity){
    const values=[...new Set([...skip,kind])];
    hide(values);
    try{localStorage.setItem(activityKey(viewer)+".less",JSON.stringify(values));}catch{}
  }
  useEffect(()=>{
    put(undefined);
    if(!enabled)return;
    const controller=new AbortController();
    const reduced=fewer(viewer);
    hide(reduced);
    fetch("/api/home/discover",{
      method:"POST",signal:controller.signal,cache:"no-store",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({viewer,zone:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC",recent:recentActions(viewer),less:reduced,calendar:calendar.split(",")})
    }).then(async r=>{
      if(!r.ok)throw Error();
      const next:Discovery=await r.json();
      if(!controller.signal.aborted)put(next);
    }).catch(()=>{if(!controller.signal.aborted)put({ai:false,order:[],photos:[]});});
    return ()=>controller.abort();
  },[viewer,enabled,visit?.revision,data.today,resetId,calendar]);

  const plan=enabled?result:undefined;
  const all:Idea[]=[];
  const birthdays=data.milestones.filter(m=>m.kind==="birthday");
  const dates=birthdays.filter(m=>!excluded.has(m.people[0].id));
  const next=dates[0];
  const pair=dates.find((d,i)=>i>0&&dates[i-1].date===d.date);
  for(const p of plan?.photos||[]){
    const name=p.name;
    const kind=p.birthday?"birthday-photo":"photo";
    all.push({key:kind,kind,photo:p,
      label:p.birthday?"Birthday memories":"From your family photos",heading:p.title,
      detail:[p.birthday?name+"’s birthday · "+day(p.birthday):p.library?"Shared by "+name:"From "+name+"’s profile",
        p.date?"Photo · "+day(p.date,true):""].filter(Boolean).join("  ·  "),
      action:"View photo"});
  }
  if(next){
    const name=next.people[0].name;
    const age=next.info.match(/Turns (\d+)/)?.[1];
    all.push({key:"birthdays",kind:"birthdays",label:"Next birthday · "+day(next.date),
      heading:age?name+" turns "+age:name+"’s birthday",detail:birthdays.length===1?"One birthday in the next 30 days":birthdays.length+" birthdays in the next 30 days",action:"View birthday",item:next});
  }
  if(pair&&pair.date!==next?.date){
    const names=dates.filter(d=>d.date===pair.date).map(d=>d.people[0].name);
    all.push({key:"shared-birthday",kind:"shared-birthday",label:day(pair.date),heading:names.length+" birthdays on the same day",
      detail:names.join(" · "),action:"View calendar"});
  }
  const connected=dates.find(d=>(d.connection?.length??0)>1);
  if(connected?.connection){
    const path=connected.connection;
    all.push({key:"connection",kind:"connection",label:"Your family tree",heading:"How are you related to "+connected.people[0].name+"?",
      detail:"Follow "+path.length+" links in your family tree.",answer:["You",...path.map(s=>s.name+" ("+s.relationship+")")].join(" → "),action:"Show the connection"});
  }
  if(visit?.memories.length)all.push({key:"saved-story",kind:"saved-story",label:"Only you",heading:"Revisit your saved memories",
    detail:"You have "+visit.memories.length+" saved "+(visit.memories.length===1?"memory":"memories")+".",action:"Read memories"});
  const relative=dates.find(d=>d!==next&&d.date!==pair?.date)??next;
  if(relative){
    const name=relative.people[0].name;
    const options=[...new Set([name,...data.people.filter(p=>p.subscribed).map(p=>p.name)])].slice(0,3).sort();
    all.push({key:"quiz",kind:"quiz",label:"Family trivia",heading:"Whose birthday is "+day(relative.date)+"?",
      detail:options.length>=2?options.join(" · "):"A date from your family calendar",answer:name+" · "+relative.info,action:"Reveal answer"});
  }
  if(visit?.interview){
    const {prompt,category}=direction(visit.interview);
    all.push({key:"reflect",kind:"reflect",label:"Reflect",heading:plan?.question||prompt,
      detail:category==="family"?"A question for you":"Inspired by your interest in "+category,action:"Write a memory"});
  }
  const people=data.people.filter(p=>p.subscribed);
  const link=people[Math.floor(Date.parse(data.today)/86400000)%people.length];
  if(link)all.push({key:"explore",kind:"explore",label:"Explore your tree",heading:link.name,detail:link.relation,
    action:"Explore family tree",href:"/tree?personId="+encodeURIComponent(link.id)});
  const order=plan?.order||[];
  const chosen=order.flatMap(key=>all.filter(c=>c.kind===key));
  const cards=[...new Set([...chosen,...all])].filter(c=>!(enabled&&skip.includes(c.kind)));
  const status=!enabled?"":!plan?"Personalizing Home…":plan.ai?"Personalized with OpenAI":"Using local suggestions · AI unavailable";
  return {cards,all,briefing:plan?.briefing,enabled,status,ready,reset,less,visit,question:plan?.question};
}
