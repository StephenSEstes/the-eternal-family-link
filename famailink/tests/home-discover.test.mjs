import {beforeEach,expect,it,vi} from "vitest";
import {POST} from "@/app/api/home/discover/route";
import {POST as welcome} from "@/app/api/welcome/route";
import {visit,saveVisit,profilePhotos} from "@/lib/home/welcome.server";
import {homeProfiles} from "@/lib/access/preview";
import {askOpenAI} from "@/lib/home/openai.server";
import {homeNotice} from "@/lib/home/welcome";
import {libraryPhotos} from "@/lib/media/photo-access.server";
import {chooseHome} from "@/lib/home/discover.server";
vi.mock("@/lib/auth/guards",()=>({requireRouteSession:async()=>({session:{personId:"viewer"}})}));
vi.mock("@/lib/home/welcome.server",()=>({visit:vi.fn(),saveVisit:vi.fn(),profilePhotos:vi.fn()}));
vi.mock("@/lib/home/reflection.server",()=>({reflection:vi.fn()}));
vi.mock("@/lib/home/openai.server",()=>({askOpenAI:vi.fn()}));
vi.mock("@/lib/access/preview",()=>({homeProfiles:vi.fn()}));
vi.mock("@/lib/media/photo-access.server",()=>({libraryPhotos:vi.fn()}));

const answers={work:"Secret work",now:"Secret hobby",interests:["Travel","Secret interest"],goals:["Private goal"]};
const send=(body={},route=POST)=>route(new Request("https://example.org",{method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({viewer:"viewer",revision:2,...body})}));
beforeEach(()=>{
  vi.resetAllMocks();
  visit.mockImplementation(async()=>({revision:2,interview:{...answers,homeAI:homeNotice},memories:[]}));
  saveVisit.mockResolvedValue(true);
  homeProfiles.mockResolvedValue([]);
  profilePhotos.mockResolvedValue([]);
  libraryPhotos.mockResolvedValue([]);
});
it("denies a changed viewer, an old consent or no member without AI or family reads",async()=>{
  expect((await send({viewer:"other"})).status).toBe(403);
  visit.mockResolvedValueOnce({interview:{...answers,homeAI:"old"}});
  expect((await send()).status).toBe(403);
  visit.mockResolvedValueOnce(null);
  expect((await send()).status).toBe(403);
  expect(homeProfiles).not.toHaveBeenCalled();
  expect(askOpenAI).not.toHaveBeenCalled();
});
it("requires a separate, versioned, revision-checked choice and supports withdrawal",async()=>{
  const consent={op:"homeAI",enabled:true,notice:homeNotice};
  expect((await send({...consent,notice:"old"},welcome)).status).toBe(400);
  expect((await send({...consent,revision:1},welcome)).status).toBe(409);
  visit.mockResolvedValueOnce({revision:2,interview:answers,memories:[]});
  expect((await (await send({op:"finish",answers:{...answers,homeAI:homeNotice}},welcome)).json()).interview.homeAI).toBeUndefined();
  expect((await (await send(consent,welcome)).json()).interview.homeAI).toBe(homeNotice);
  expect((await (await send({...consent,enabled:false},welcome)).json()).interview.homeAI).toBeUndefined();
  expect(askOpenAI).not.toHaveBeenCalled();
});
it("sends only categories, selects real permitted photos and discards invented choices",async()=>{
  const person={id:"private-id",name:"Private name",canVitals:true,canMedia:true,subscribed:true,birthDate:"1970"+new Date().toISOString().slice(4,10)};
  homeProfiles.mockResolvedValue([person,{...person,id:"blocked",canMedia:false},{...person,id:"unfollowed",subscribed:false}]);
  profilePhotos.mockResolvedValue([{name:person.name,person:person.id,url:"private-url",label:"Private caption"}]);
  askOpenAI.mockResolvedValue(JSON.stringify({order:["birthday-photo","made-up","birthday-photo","reflect"],question:"Which trail would you walk again?"}));
  const result=await (await send({recent:["quiz","Private name"],less:["Private goal"]})).json();
  expect(result.order).toEqual(["birthday-photo","reflect"]);
  expect(result.ai).toBe(true);
  expect(result.photos[0].birthday).toBeTruthy();
  expect(profilePhotos.mock.calls[0][0]).toEqual([person]);
  expect([...libraryPhotos.mock.calls[0][1].keys()]).toEqual(["viewer",person.id]);
  const input=askOpenAI.mock.calls[0][1];
  expect(input).not.toMatch(/secret|private|viewer|\d{4}/i);
  expect(JSON.parse(input)).toMatchObject({interests:["Travel"],enjoyed:["quiz"],fewer:[]});
});
it("uses local suggestions on failure and filters invalid generated questions",async()=>{
  askOpenAI.mockResolvedValueOnce(null).mockResolvedValueOnce("bad JSON").mockResolvedValueOnce('{"order":["quiz"],"question":"Visit www.example.org?"}');
  for(let i=0;i<2;i++)expect(await chooseHome(answers,["quiz"],[],[])).toEqual({order:["quiz"],ai:false});
  expect((await chooseHome(answers,["quiz"],[],[])).question).toBeUndefined();
});
