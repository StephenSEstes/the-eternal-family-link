import {addDays,type HomeData,type Milestone,type GroupItem} from "./calendar";

export type Notice=Milestone|GroupItem;
export function activeItem(i:GroupItem,today:string,now:number){
  if(i.kind==="event")return i.date>today||i.date===today&&(!i.time||Date.parse(today+"T"+i.time)>now);
  return i.plan?.through?i.plan.through>=today:Date.parse(i.createdAt)+7*86400000>now;
}
export function reminderDue(i:Notice,today:string){
  if(i.kind!=="event"||!i.plan?.reminder)return false;
  return addDays(i.date,-Number(i.plan.reminder))<=today&&today<=i.date;
}
export function noticeKey(item:Notice){
  if("id" in item)return item.kind+":"+item.id+(item.plan?":"+item.plan.revision:"");
  // Store a comparison token only, never a relative's ID, name or birthday.
  let token=2166136261;
  for(const char of JSON.stringify([item.kind,item.date,...item.people.map(p=>p.id)]))
    token=Math.imul(token^char.charCodeAt(0),16777619);
  return item.kind+":"+(token>>>0).toString(36);
}
export function agenda(data:HomeData,seen:Set<string>,now:number){
  const {today}=data;
  const dates=[...data.milestones,...data.items.filter(i=>i.kind==="event")].sort((a,b)=>
    a.date.localeCompare(b.date)||Number(b.kind==="birthday")-Number(a.kind==="birthday"));
  const announcements=data.items.filter(i=>i.kind==="announcement"&&activeItem(i,today,now));
  const due=dates.filter(i=>{
    if(i.date<today)return false;
    if(i.kind==="event")return activeItem(i,today,now)&&(i.date<=addDays(today,29)||i.plan?.announced||reminderDue(i,today));
    const close=i.connection?.length===1||/^(mother|father|parent|son|daughter|child|wife|husband|spouse|partner|brother|sister|sibling)\b/i.test(i.info);
    return i.date<=addDays(today,close?7:2);
  });
  const unread=(i:Notice)=>!seen.has(noticeKey(i));
  const reminders=due.filter(i=>reminderDue(i,today));
  const banner=[...reminders,...due.filter(i=>i.kind==="birthday"&&unread(i)),...announcements.filter(unread),
    ...due.filter(i=>i.kind==="event"&&!reminders.includes(i)||i.kind==="anniversary"&&unread(i))];
  return {dates,announcements,banner,count:banner.filter(unread).length};
}
// Only opaque identifiers and expiry dates, never announcement text or names.
export function viewed(viewer:string,add?:Notice){
  const key="fl.agenda."+encodeURIComponent(viewer);
  let list:Record<string,number>={};
  try{
    const saved=JSON.parse(localStorage.getItem(key)||"{}");
    list=Object.fromEntries(Object.entries(saved).filter(([,expiry])=>Number(expiry)>Date.now())) as Record<string,number>;
    if(add){
      list[noticeKey(add)]=Date.now()+31*86400000;
      localStorage.setItem(key,JSON.stringify(list));
    }
  }catch{/* Use the current view when storage is unavailable. */}
  return new Set(Object.keys(list));
}
