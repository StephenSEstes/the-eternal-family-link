import {vi,it,expect,beforeEach} from "vitest";
import {NextRequest} from "next/server";
import {POST} from "@/app/api/welcome/photos/review/route";
import {withConnection} from "@/lib/oci/client";
import {analyzePrivatePhoto} from "@/lib/media/memory-analysis.server";
vi.mock("@/lib/auth/guards",()=>({requireRouteSession:async()=>({session:{personId:"owner"}})}));
vi.mock("@/lib/access/preview",()=>({homeProfiles:async()=>[{id:"relative",name:"Person"}]}));
vi.mock("@/lib/oci/client",()=>({withConnection:vi.fn()}));
vi.mock("@/lib/media/memory-analysis.server",()=>({analyzePrivatePhoto:vi.fn()}));
const execute=vi.fn(),id=crypto.randomUUID();
const face={personId:"relative",x:.2,y:.3,width:.3,height:.3};
const send=(op,fields={})=>POST(new NextRequest("https://test.example/review",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({viewer:"owner",id,op,...fields})}));
beforeEach(()=>{
  vi.resetAllMocks();
  withConnection.mockImplementation(fn=>fn({execute}));
});
it("requires consent and ownership for Vision",async()=>{
  expect((await send("analyze")).status).toBe(403);
  expect((await send("analyze",{viewer:"other",consent:true})).status).toBe(403);
  execute.mockResolvedValueOnce({rows:[]});
  expect((await send("analyze",{consent:true})).status).toBe(404);
  expect(analyzePrivatePhoto).not.toHaveBeenCalled();
});
it("restricts references to the owner's other confirmed and currently visible faces",async()=>{
  execute.mockResolvedValueOnce({rows:[[0,null,null,"photo"]]}).mockResolvedValueOnce({
    rows:[["ref",JSON.stringify({faces:[face,{...face,personId:"hidden"}]})]]});
  analyzePrivatePhoto.mockResolvedValue({faces:[]});
  expect((await send("analyze",{consent:true})).status).toBe(200);
  expect(execute.mock.calls[1][0]).toContain("person_id=:viewer AND photo_id<>:id");
  expect(analyzePrivatePhoto).toHaveBeenCalledWith("owner","photo",[{bytes:"ref",faces:[face]}]);
});
it("rejects stale, duplicate and unauthorized edits and strips suggestions",async()=>{
  const save=faces=>send("save",{revision:0,place:"",story:"",activity:"",caption:"",faces});
  for(const faces of [[face,face],[{...face,x:4}],[{...face,personId:"hidden"}]])
    expect((await save(faces)).status).toBe(400);
  execute.mockResolvedValueOnce({rowsAffected:0}).mockResolvedValueOnce({rowsAffected:1});
  expect((await save([])).status).toBe(409);
  expect((await save([{...face,suggestion:"other"}])).status).toBe(200);
  expect(JSON.parse(execute.mock.calls[1][1].details.val).faces).toEqual([face]);
});
