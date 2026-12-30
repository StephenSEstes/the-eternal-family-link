import {validDay,type HomeData} from "./calendar";
import type {GamePhoto} from "./play-photos";

export type Question={
  key:string;kind:string;title:string;answer:string;choices:string[];hint:string;why:string;
  picture?:string;after?:string;portraits?:Record<string,string>;
};
export type Progress={round:number;skill:number;recent:string[];lastHelp?:string;previousPhoto?:string};
// Keep opaque rotation tokens on this device, never family content or scores by name.
export function token(value:string){
  let hash=2166136261;
  for(const c of value)hash=Math.imul(hash^c.charCodeAt(0),16777619);
  return (hash>>>0).toString(36);
}
function order<T>(items:T[],seed:string){
  return [...items].sort((a,b)=>token(JSON.stringify(a)+seed).localeCompare(token(JSON.stringify(b)+seed)));
}
const date=(d:string)=>new Date(d+"T12:00:00").toLocaleDateString("en-US",{month:"long",day:"numeric"});
export function roundFor(data:HomeData,photos:GamePhoto[],progress:Progress):Question[]{
  const seed=data.today+"-"+progress.round;
  const count=progress.skill>=4?4:progress.skill<0?2:3;
  const pool:Question[]=[];
  function add(kind:string,title:string,answer:string,options:string[],hint:string,why:string,extras:Partial<Question>={}){
    const key=token(JSON.stringify([kind,title,answer,extras.picture]));
    const others=order([...new Set(options.filter(s=>s&&s!==answer))],seed+key).slice(0,count-1);
    if(answer&&others.length&&!pool.some(q=>q.key===key))pool.push({kind,title,answer,
      choices:order([answer,...others],key+seed),hint,why,key,...extras});
  }
  const dates=data.milestones.filter(m=>m.kind==="birthday"&&validDay(m.date)&&m.people.length===1);
  const names=data.people.filter(p=>p.subscribed).map(p=>p.name);
  const initials=(name:string)=>"Look for a name beginning with "+name.charAt(0)+".";
  const born:{name:string;year:number}[]=[];
  for(const d of dates){
    const name=d.people[0].name;
    const same=dates.filter(b=>b.date===d.date);
    const when=date(d.date);
    if(same.length===1){
      const others=names.filter(n=>!same.some(b=>b.people[0].name===n));
      add("Birthday detective","Whose birthday is "+when+"?",name,others,initials(name),d.title+" falls on "+when+".");
    }else if(same[0]===d){
      const who=same.map(b=>b.people[0].name).join(" & ");
      add("Shared birthdays","Which day do "+who+" share?",when,dates.map(b=>date(b.date)),
        "Both the month and day match.","They share a birthday on "+when+".");
    }
    const years=Number(d.info.match(/\bTurns (\d+)$/)?.[1]);
    if(years)born.push({name,year:Number(d.date.slice(0,4))-years});
    if(d.photo?.headshot)add("Who am I?","Whose profile photo is this?",name,names,
      "Their birthday is "+when+".",name+" · "+when,{picture:d.photo.url});
    const path=d.connection||[];
    if(path.length>1){
      const before=path.at(-2)!,last=path.at(-1)!;
      const choices=["son","daughter","father","mother","wife","husband","child","parent","spouse"];
      const familyOf=(s:string)=>["son","daughter","child"].includes(s)?"child":["mother","father","parent"].includes(s)?"parent":"spouse";
      const options=choices.filter(c=>familyOf(c)!==familyOf(last.relationship)&&!["child","parent","spouse"].includes(c));
      add("Family connections","How is "+name+" connected to "+before.name+"?",last.relationship,options,
        "Think of the last step from you through "+before.name+".",
        name+" is "+before.name+"’s "+last.relationship+". "+["You",...path.map(p=>p.name)].join(" → "));
    }
  }
  if(born.length>1){
    const people=order(born,seed).slice(0,count).sort((a,b)=>a.year-b.year);
    if(people[0].year!==people[1].year&&new Set(people.map(p=>p.name)).size===people.length)
      add("Family timeline","Which of these relatives was born first?",people[0].name,people.map(p=>p.name),
        "The earliest year is "+people[0].year+".",people.map(p=>p.name+" · "+p.year).join("  /  "));
  }
  for(const p of photos){
    if(p.year&&p.year<=Number(data.today.slice(0,4))){
      const y=p.year;
      add("Time machine","What year was this photo taken?",String(y),[y-1,y-6,y+2,y-12,y+8].filter(n=>n<=Number(data.today.slice(0,4))).map(String),
        "Think back to the "+Math.floor(y/10)*10+"s.","The confirmed photo date is in "+y+".",{picture:p.url});
    }
    if(!p.name||p.subject===undefined)continue;
    const name=p.name;
    const later=photos.filter(other=>other.name&&other.year&&p.year&&other.year>=p.year+2&&other.url!==p.url);
    const match=later.find(other=>other.subject===p.subject);
    const decoys=later.filter(o=>o.subject!==p.subject&&o.name!==name);
    if(match&&decoys.length){
      const portraits=Object.fromEntries([...decoys,match].map(o=>[o.name!,o.url]));
      add("Then & now","Which later photo also features this relative?",name,Object.keys(portraits),
        "Look for the same smile.",name+" is tagged in both photos, from "+p.year+" and "+match.year+".",{picture:p.url,after:match.url,portraits});
    }else add("Who am I?","Who’s tagged in this photo?",name,names,initials(name),name+" has a confirmed tag here.",{picture:p.url});
  }
  for(const m of data.milestones.filter(m=>m.kind==="anniversary")){
    add("Family celebrations","When is "+m.title+"?",date(m.date),data.milestones.map(d=>date(d.date)),
      "It’s within the next 30 days.",m.title+" · "+date(m.date));
  }
  // Pick distinct formats first and avoid questions already seen on this device.
  const choices=order(pool,seed).sort((a,b)=>progress.recent.lastIndexOf(a.key)-progress.recent.lastIndexOf(b.key));
  const round:Question[]=[];
  for(const q of choices)if(!round.some(o=>o.kind===q.kind)&&round.length<3)round.push(q);
  for(const q of choices)if(round.length<3&&!round.includes(q))round.push(q);
  return round;
}
