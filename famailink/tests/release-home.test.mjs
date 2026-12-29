import {it,expect} from "vitest";
import {agenda,noticeKey} from "@/lib/home/deck";

const now=Date.parse("2026-12-20T12:00:00");
const day="2026-12-20";
const birthday=(id,info,date)=>({kind:"birthday",date,info,people:[{id,name:id}]});
it("prioritizes simultaneous birthdays without losing another relative on the same date",()=>{
  const first=birthday("a","Mother · Turns 60",day);
  const other=birthday("b","Sister · Turns 32",day);
  const data={today:day,milestones:[first,other,birthday("c","Father","2026-12-27"),birthday("d","Cousin","2026-12-23")],
    items:[{kind:"event",id:"e",date:day,time:"15:00"}]};
  const deck=agenda(data,new Set(),now);
  expect(deck.banner.map(v=>v.people?.[0].id||v.id)).toEqual(["a","b","c","e"]);
  expect(agenda(data,new Set([noticeKey(first)]),now).banner[0]).toBe(other);
  expect(deck.dates).toHaveLength(5);
});
it("expires news after seven days or on review and keeps reviewed events highlighted until they pass",()=>{
  const item={kind:"event",date:day,time:"15:00",id:"1"};
  const note={kind:"announcement",createdAt:new Date(now-7*86400000+1).toISOString(),id:"2"};
  const data={today:day,items:[item,note],milestones:[]};
  expect(agenda(data,new Set(),now).count).toBe(2);
  expect(agenda(data,new Set(),now+1).banner).toEqual([item]);
  const seen=new Set([noticeKey(item),noticeKey(note)]);
  expect(agenda(data,seen,now)).toMatchObject({count:0,banner:[item]});
  expect(agenda(data,seen,now+4*3600000).banner).toEqual([]);
});
