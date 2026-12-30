import {addDays,type HomeData,type Milestone,type GroupItem} from "./calendar";

export type Entry=Milestone|Extract<GroupItem,{kind:"event"}>;
export const focuses=["birthday","anniversary","event","milestone","same-day","busy-time","quiet"] as const;
export type Focus=typeof focuses[number];
export type Briefing={focus:Focus};

export function daysAhead(today:string,date:string){
  const n=Math.round((Date.parse(date)-Date.parse(today))/86400000);
  return n===0?"Today":n===1?"Tomorrow":"In "+n+" days";
}
export function upcoming(data:HomeData,now:number){
  return [...data.milestones,...data.items.filter(i=>i.kind==="event")]
    .filter(i=>i.date>=data.today&&i.date<=addDays(data.today,29)&&
      (i.kind!=="event"||!i.time||i.date!==data.today||Date.parse(i.date+"T"+i.time)>=now))
    .sort((a,b)=>a.date.localeCompare(b.date)||Number(b.kind==="birthday")-Number(a.kind==="birthday"));
}
function milestone(item:Entry){
  return item.kind==="birthday"&&/\bTurns (1|10|13|16|18|21|[2-9]0|100)$/.test(item.info);
}
function shared(items:Entry[],item:Entry,exact:boolean){
  return items.some(other=>other!==item&&other.date===item.date&&(!exact||
    (item.kind==="event"&&other.kind==="event"&&!!item.time&&item.time===other.time)));
}
export function signals(items:Entry[]):Focus[]{
  if(!items.length)return ["quiet"];
  const keys=new Set<Focus>();
  for(const item of items){
    keys.add(item.kind);
    if(milestone(item))keys.add("milestone");
    if(shared(items,item,false))keys.add("same-day");
    if(shared(items,item,true))keys.add("busy-time");
  }
  return [...keys];
}
function describe(group:Entry[],today:string,short:(m:Milestone)=>string){
  const date=group[0].date;
  const day=new Date(date+"T12:00:00");
  const when=date===today?"today":date===addDays(today,1)?"tomorrow":
    "on "+day.toLocaleDateString("en-US",date<addDays(today,7)?{weekday:"long"}:{month:"long",day:"numeric"});
  const events=group.filter(i=>i.kind==="event");
  const clash=events.find(e=>shared(events,e,true));
  if(clash){
    const same=events.filter(e=>e.time===clash.time);
    const time=new Date(date+"T"+clash.time).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
    return (same.length===2?same.map(e=>e.title).join(" and ")+" both":same.length+" events")+" start at "+time+" "+when+".";
  }
  const birthdays=group.filter((i):i is Milestone=>i.kind==="birthday");
  if(birthdays.length>2)return birthdays.length+" birthdays fall "+when+".";
  const parts=group.slice(0,2).map(i=>{
    if(i.kind!=="birthday")return i.title+" is";
    const age=i.info.match(/\bTurns (\d+)$/)?.[1];
    return age&&age!=="1"?short(i)+" turns "+age:short(i)+"’s "+(age?"first ":"")+"birthday is";
  });
  return parts.join(" and ")+" "+when+".";
}
export function brief(items:Entry[],today:string,ai?:Briefing){
  const flags=signals(items);
  const focus=ai&&flags.includes(ai.focus)?ai.focus:flags.includes("busy-time")?"busy-time":
    flags.includes("milestone")?"milestone":flags.includes("same-day")?"same-day":flags[0];
  // Always include the next day with plans and any conflict. Use the selected priority for the remaining space.
  const picks=new Set(items.slice(0,1).map(i=>i.date));
  function include(matches:(i:Entry)=>boolean){
    const item=items.find(i=>!picks.has(i.date)&&matches(i));
    if(item&&picks.size<3)picks.add(item.date);
  }
  include(i=>shared(items,i,true));
  const matchesFocus=(i:Entry)=>focus==="milestone"?milestone(i):focus==="same-day"?shared(items,i,false):i.kind===focus;
  if(!items.some(i=>picks.has(i.date)&&matchesFocus(i)))include(matchesFocus);
  include(i=>milestone(i)&&shared(items,i,false));
  include(i=>i.kind==="birthday"&&/\bTurns 1$/.test(i.info));
  include(milestone);
  include(i=>shared(items,i,false));
  for(const item of items)if(picks.size<3)picks.add(item.date);
  const first=(m:Milestone)=>m.people[0].name.split(/\s+/)[0];
  const names=items.filter((i):i is Milestone=>i.kind==="birthday").map(first);
  const short=(m:Milestone)=>names.filter(n=>n===first(m)).length===1?first(m):m.people[0].name;
  const rows=[...picks].sort().map(date=>{
    const group=items.filter(i=>i.date===date);
    const priority=(i:Entry)=>shared(group,i,true)?3:milestone(i)?2:i.kind===focus?1:0;
    group.sort((a,b)=>priority(b)-priority(a));
    const labels=group.slice(0,2).map(i=>i.kind==="birthday"&&i.info.includes("Turns ")?
      i.people[0].name+" turns "+i.info.split("Turns ").pop():i.kind==="event"&&i.time?i.time+" · "+i.title:i.title);
    return {date,group,text:labels.join(" · ")+(group.length>2?" · +"+(group.length-2):"")};
  });
  const headline=(["birthday","anniversary","event"] as const).flatMap((kind,i)=>{
    const n=items.filter(item=>item.kind===kind).length;
    return n?[n+" "+(n===1?kind:["birthdays","anniversaries","events"][i])]:[];
  }).join(" · ");
  const summary=rows.map(r=>describe(r.group,today,short)).join(" ");
  return {rows,headline:headline||"Your next 30 days are clear",summary,focus};
}
