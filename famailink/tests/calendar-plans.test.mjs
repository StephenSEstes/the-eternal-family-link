import {expect,it} from "vitest";
import {agenda,activeItem,reminderDue,noticeKey} from "@/lib/home/deck";
import {upcoming} from "@/lib/home/briefing";
import {milestonesFor} from "@/lib/home/calendar";
import {projectPlans} from "@/lib/home/plans.server";
const today="2026-12-30",now=Date.parse(today+"T14:00");
const event={kind:"event",id:"i",date:"2027-05-31",time:"13:00",plan:{announced:false,revision:1}};
const data={today,milestones:[],items:[event]};
it("keeps long range plans out of the default window, allowing a single event announcement and revised details",()=>{
  expect(upcoming(data,now)).toEqual([]);
  expect(agenda(data,new Set(),now).banner).toEqual([]);
  const announced={...event,plan:{...event.plan,announced:true}};
  expect(agenda({...data,items:[announced]},new Set(),now).banner).toEqual([announced]);
  expect(noticeKey(announced)).not.toBe(noticeKey({...announced,plan:{...announced.plan,revision:2}}));
  expect(activeItem({...announced,date:today},today,now)).toBe(false);
  expect(activeItem({...announced,date:today,time:""},today,now)).toBe(true);
});
it("includes the last day of a long month and leap February",()=>{
  const dates=(start,end,birthDate)=>milestonesFor(start,"me",[{id:"p",subscribed:true,canVitals:true,birthDate}],[],new Set(),end);
  expect(dates("2027-05-01","2027-05-31","2000-05-31")[0].date).toBe("2027-05-31");
  expect(dates("2028-02-01","2028-02-29","2000-02-29")[0].date).toBe("2028-02-29");
});
it("explicit expiry replaces the default week, and reminders are opt-in",()=>{
  const n={kind:"announcement",createdAt:"2026-12-10T12:00:00Z",plan:{through:today}};
  expect(activeItem(n,today,now)).toBe(true);
  expect(activeItem(n,"2026-12-31",now)).toBe(false);
  expect(activeItem({...n,plan:undefined},today,now)).toBe(false);
  expect(reminderDue(event,event.date)).toBe(false);
  const upcoming={...event,date:"2027-01-01",plan:{reminder:"1"}};
  expect(reminderDue(upcoming,today)).toBe(false);
  expect(reminderDue(upcoming,"2026-12-31")).toBe(true);
  expect(agenda({...data,items:[upcoming],today:"2026-12-31"},new Set(),now).banner).toHaveLength(1);
});
it("honors live story grants and subscriptions, independently of photo permissions",()=>{
  const row={AUTHOR_ID:"sender",ITEM_ID:"i",ITEM_KIND:"event",PHOTO_ID:"ref",REVISION:1};
  const read=p=>projectPlans([row],"member",[{id:"sender",...p}]);
  expect(read({canStories:true,subscribed:false})).toEqual([]);
  expect(read({canMedia:true,subscribed:true})).toEqual([]);
  const item=read({canStories:true,subscribed:true})[0];
  expect(item.plan.photo).toBeUndefined();
  expect(JSON.stringify(item)).not.toContain("ref");
  expect(read({canStories:true,subscribed:true,canMedia:true})[0].plan.photo).toContain("owner=sender");
});
