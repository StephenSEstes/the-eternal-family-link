import {it,expect,vi,beforeEach} from "vitest";
import {aiNoticeVersion,direction} from "@/lib/home/welcome";
import {POST} from "@/app/api/welcome/route";
import {visit,pictures,saveVisit,recommend} from "@/lib/home/welcome.server";
import {reflection} from "@/lib/home/reflection.server";
vi.mock("@/lib/auth/guards",()=>({requireRouteSession:async()=>({session:{personId:"a"}})}));
vi.mock("@/lib/home/welcome.server",()=>({visit:vi.fn(),pictures:vi.fn(),saveVisit:vi.fn(),recommend:vi.fn()}));
vi.mock("@/lib/home/reflection.server",()=>({reflection:vi.fn()}));
const answers={interests:["Cooking"],goals:["Remember birthdays"],now:"Skiing lately",work:"Teacher"};
const send=(body={})=>POST(new Request("https://example.org/api/welcome",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({viewer:"a",revision:2,...body})}));
beforeEach(()=>{
  vi.clearAllMocks();
  visit.mockImplementation(async()=>({revision:2,interview:null,memories:[]}));
  saveVisit.mockResolvedValue(true);
});
it("prioritizes present intent and changes the reflection",()=>{
  expect(direction(answers).action).toBe("photos");
  expect(direction({...answers,now:"cook"}).prompt).toContain("tip");
  expect(direction({...answers,now:"send a message"}).action).toBe("message");
});
it("rejects mismatched, unenrolled and stale visits",async()=>{
  expect((await send({viewer:"b"})).status).toBe(403);
  visit.mockResolvedValueOnce(null);
  expect((await send({op:"load"})).status).toBe(404);
  expect((await send({op:"finish",revision:1,answers})).status).toBe(409);
  expect(saveVisit).not.toHaveBeenCalled();
});
it("saves private answers without contacting AI by default",async()=>{
  expect((await (await send({op:"finish",answers})).json()).interview).toEqual(answers);
  expect(recommend).not.toHaveBeenCalled();
});
it("allows a permitted photo without a story but rejects an empty memory",async()=>{
  expect((await send({op:"remember",text:""})).status).toBe(400);
  pictures.mockResolvedValueOnce([{id:"one"}]);
  expect((await send({op:"remember",text:"",ids:["one"]})).status).toBe(200);
});
it("never attaches an inaccessible photo",async()=>{
  pictures.mockResolvedValueOnce([]);
  expect((await send({op:"remember",text:"hi",ids:["other"]})).status).toBe(403);
  expect(saveVisit).not.toHaveBeenCalled();
});
it("requires approval per reflection and sends only selected inputs",async()=>{
  const body={op:"question",text:"hello",ids:["one"],name:"Test"};
  expect((await send(body)).status).toBe(400);
  expect(reflection).not.toHaveBeenCalled();
  expect((await send({...body,approved:true})).status).toBe(400);
  await send({op:"finish",ai:true,answers});
  expect(recommend).not.toHaveBeenCalled();
  reflection.mockResolvedValueOnce("When?");
  await send({...body,approved:true,answers,notice:aiNoticeVersion});
  expect(reflection).toHaveBeenCalledWith("a","hello","one","Test");
});
