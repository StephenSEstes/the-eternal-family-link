import {addDays,type HomeData,type Milestone,type GroupItem} from "./calendar";

export type Entry=Milestone|Extract<GroupItem,{kind:"event"}>;
export const focuses=["birthday","anniversary","event","milestone","same-day","busy-time","quiet"] as const;
export type Focus=typeof focuses[number];
export type Briefing={focus:Focus;tip:string};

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
export function brief(items:Entry[],ai?:Briefing){
  const flags=signals(items);
  const focus=ai&&flags.includes(ai.focus)?ai.focus:flags.includes("busy-time")?"busy-time":
    flags.includes("milestone")?"milestone":flags.includes("same-day")?"same-day":flags[0];
  const important=items.find(i=>focus==="milestone"?milestone(i):
    focus==="same-day"||focus==="busy-time"?shared(items,i,focus==="busy-time"):i.kind===focus);
  const picks=new Set(items.slice(0,1).map(i=>i.date));
  if(important)picks.add(important.date);
  for(const item of items)if(picks.size<3)picks.add(item.date);
  const rows=[...picks].sort().map(date=>{
    const group=items.filter(i=>i.date===date);
    const labels=group.slice(0,2).map(i=>i.kind==="birthday"&&i.info.includes("Turns ")?
      i.people[0].name+" turns "+i.info.split("Turns ").pop():i.kind==="event"&&i.time?i.time+" · "+i.title:i.title);
    return {date,group,text:labels.join(" · ")+(group.length>2?" · +"+(group.length-2):"")};
  });
  const headline=(["birthday","anniversary","event"] as const).flatMap((kind,i)=>{
    const n=items.filter(item=>item.kind===kind).length;
    return n?[n+" "+(n===1?kind:["birthdays","anniversaries","events"][i])]:[];
  }).join(" · ");
  const tip=ai&&ai.focus===focus?ai.tip:focus==="busy-time"?"Two events start at the same time. Check the details before you plan.":
    focus==="quiet"?"Have a date in mind? Add it to your calendar.":focus==="same-day"?"There’s more than one occasion on the same day.":"";
  return {rows,headline:headline||"Your next 30 days are clear",tip,focus};
}
