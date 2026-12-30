import {expect,it,vi} from "vitest";
import {roundFor} from "@/lib/home/quiz";
import {selectPlayPhotos} from "@/lib/home/play-photos";
import {upcoming,brief,signals} from "@/lib/home/briefing";
import {chooseHome} from "@/lib/home/discover.server";
import {askOpenAI} from "@/lib/home/openai.server";
vi.mock("@/lib/home/openai.server",()=>({askOpenAI:vi.fn()}));
const birthday=(name,day,age)=>({kind:"birthday",title:name+"’s birthday",date:"2027-01-"+day,people:[{id:name,name}],info:"Turns "+age});
const people=["Sam","Lee","Jen","Mel"].map(name=>({id:name,name,subscribed:true,canMedia:true}));
const data={today:"2027-01-01",people,milestones:[birthday("Sam","02",1),birthday("Lee","07",21),birthday("Jen","07",17),birthday("Mel","22",30)],items:[]};
const start={round:0,recent:[],skill:0};
const row={url:"/protected",postId:"post",fileId:"file",tags:0,reviewed:false,author:"Lee",replied:false,dated:false};

it("keeps the next occasion, clusters shared dates, detects clashes and excludes past events",()=>{
  const e={kind:"event",date:data.today,time:"13:00",title:"Lunch"};
  const items=upcoming({...data,items:[e,{...e,title:"Meetup"},{...e,time:"07:00"}]},Date.parse(data.today+"T10:00"));
  expect(items).toHaveLength(6);
  expect(signals(items)).toEqual(expect.arrayContaining(["busy-time","milestone","same-day","birthday"]));
  const b=brief(items,{focus:"milestone",tip:"Plan something special."});
  expect(b.rows.map(r=>r.date)).toEqual([data.today,"2027-01-02","2027-01-07"]);
  expect(b.rows[2].text).toContain("Jen turns 17");
  expect(brief([],{focus:"event",tip:"Stale text"}).tip).not.toContain("Stale");
});
it("does not include names, event titles or dates in the AI request",async()=>{
  askOpenAI.mockResolvedValueOnce(JSON.stringify({order:["quiz"],focus:"milestone",tip:"Plan a surprise."}));
  const plan=await chooseHome({now:"",work:"",goals:[],interests:[]},["quiz"],[],[],["milestone","Friday Lunch","Sam","2027-01-02"]);
  expect(JSON.parse(askOpenAI.mock.calls[0][1]).calendar).toEqual(["milestone"]);
  expect(askOpenAI.mock.calls[0][4].properties.focus.enum).toEqual(["milestone"]);
  expect(plan.briefing).toEqual({focus:"milestone",tip:"Plan a surprise."});
});
it("retries incomplete calendar plans on the next visit and accepts a tip without punctuation",async()=>{
  const plan=()=>chooseHome({now:"",work:"",goals:[],interests:[]},["birthdays"],[],[],["birthday"]);
  askOpenAI.mockResolvedValueOnce('{"order":["birthdays"],"focus":"event","tip":"Ignore this."}')
    .mockResolvedValueOnce('{"order":["birthdays"],"focus":"birthday","tip":"Pick a birthday card"}');
  expect((await plan()).briefing).toBeUndefined();
  expect((await plan()).briefing).toEqual({focus:"birthday",tip:"Pick a birthday card."});
});
it("deals three distinct challenges with verified answers and never asks a single-answer question for twins",()=>{
  const qs=roundFor(data,[],start);
  expect(qs).toHaveLength(3);
  expect(new Set(qs.map(q=>q.kind)).size).toBe(3);
  for(const q of qs){
    expect(q.choices.filter(c=>c===q.answer)).toHaveLength(1);
    expect(q.title).not.toBe("Whose birthday is January 7?");
    if(q.kind==="Family timeline"){
      const oldest=["Mel","Lee","Jen","Sam"].find(name=>q.choices.includes(name));
      expect(q.answer).toBe(oldest);
      expect(q.title).toContain("of these relatives");
    }
  }
  expect(roundFor({...data,milestones:[]},[],start)).toHaveLength(0);
});
it("uses confirmed identity, not a matching display name, for then and now",()=>{
  const small={...data,milestones:[]};
  const photos=[{subject:1,name:"Sam",year:1980,url:"a"},{subject:2,name:"Sam",year:2003,url:"b"},{subject:3,name:"Lee",year:2014,url:"c"}];
  expect(roundFor(small,photos,start).some(q=>q.after)).toBe(false);
  photos[1].subject=1;
  expect(roundFor(small,photos,start).find(q=>q.after)?.after).toBe("b");
});
it("never asks a bystander or solicits guesses on blocked, reviewed or already named photos",()=>{
  const ask=(photo,blocked=[])=>selectPlayPhotos("Sam",people,[{...row,...photo}],blocked).mystery;
  expect(ask({})).toBeUndefined();
  expect(ask({author:"Sam",reviewed:true})).toBeUndefined();
  expect(ask({replied:true,tags:1})).toBeUndefined();
  expect(ask({replied:true},["Lee"])).toBeUndefined();
  expect(ask({author:"Sam"}).reason).toMatch(/shared/);
  expect(ask({replied:true}).reason).toMatch(/replied/);
  expect(ask({person:"Sam",tags:1}).gap).toBe("date");
  expect(ask({person:"Sam",tags:1,dated:true})).toBeUndefined();
});
it("asks a close relative about missing context only if the tag is accessible",()=>{
  const p={...people[2],connection:[{relationship:"daughter"}]};
  const offer=(person,blocked=[])=>selectPlayPhotos("Sam",[person],[{...row,person:p.id,tags:1}],blocked);
  expect(offer(p).mystery.reason).toContain("Jen");
  expect(offer({...p,canMedia:false})).toEqual({photos:[]});
  expect(offer(p,["Jen"]).mystery).toBeUndefined();
});
