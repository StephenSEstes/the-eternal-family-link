import {vi,it,expect,beforeEach} from "vitest";
import {NextRequest} from "next/server";
import {POST} from "@/app/api/welcome/photos/review/route";
import {withConnection} from "@/lib/oci/client";
import {analyzePrivatePhoto,measureConfirmed} from "@/lib/media/memory-analysis.server";
import {faceKey,privateLibrary} from "@/lib/media/private-face-library.server";
vi.mock("@/lib/auth/guards",()=>({requireRouteSession:async()=>({session:{personId:"owner"}})}));
vi.mock("@/lib/access/preview",()=>({homeProfiles:async()=>[{id:"relative",name:"Person"}]}));
vi.mock("@/lib/oci/client",()=>({withConnection:vi.fn()}));
vi.mock("@/lib/media/memory-analysis.server",()=>({analyzePrivatePhoto:vi.fn(),measureConfirmed:vi.fn()}));
const execute=vi.fn(),id=crypto.randomUUID();
const face={personId:"relative",x:.2,y:.3,width:.3,height:.3};
const send=(op,fields={})=>POST(new NextRequest("https://test.example/review",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({viewer:"owner",id,op,...fields})}));
beforeEach(()=>{
  vi.resetAllMocks();
  vi.stubEnv("FAMAILINK_PRIVATE_FACE_KEY",undefined);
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
  execute.mockResolvedValueOnce({rowsAffected:0}).mockResolvedValueOnce({rows:[[null]]}).mockResolvedValueOnce({rowsAffected:1});
  expect((await save([])).status).toBe(409);
  expect((await save([{...face,suggestion:"other"}])).status).toBe(200);
  expect(JSON.parse(execute.mock.calls[2][1].details.val).faces).toEqual([face]);
});

const enable=()=>vi.stubEnv("FAMAILINK_PRIVATE_FACE_KEY",Buffer.alloc(32,7).toString("base64"));
const vector=Array.from({length:128},(_,i)=>i/128);
const analyze=()=>send("analyze",{consent:true,remember:true,revision:0});
const save=(faces,remember=true)=>send("save",{revision:0,place:"",story:"",activity:"",caption:"",faces,remember});
const row={rows:[[0,null,null,"new photo"]]};

it("requires a key, consent and current revision before accessing reusable history",async()=>{
  expect((await analyze()).status).toBe(503);
  vi.stubEnv("FAMAILINK_PRIVATE_FACE_KEY","bad");
  expect((await analyze()).status).toBe(503);
  enable();
  expect((await send("analyze",{remember:true})).status).toBe(403);
  expect(execute).not.toHaveBeenCalled();
  execute.mockResolvedValueOnce(row);
  expect((await send("analyze",{remember:true,consent:true,revision:1})).status).toBe(409);
  expect(analyzePrivatePhoto).not.toHaveBeenCalled();
});

it("binds encrypted references to the owner, photo, person, region and key",()=>{
  enable();
  const lib=privateLibrary(faceKey(),"owner",id,0);
  const stored=lib.enroll(face,vector);
  expect(lib.example(stored)).toEqual(vector);
  expect(lib.enroll(face,vector).measurement).not.toBe(stored.measurement);
  expect(lib.example({...stored,personId:"other"})).toBeUndefined();
  expect(lib.example({...stored,x:.1})).toBeUndefined();
  expect(lib.example({...stored,measurement:"X"+stored.measurement.slice(2)})).toBeUndefined();
  expect(privateLibrary(faceKey(),"other",id,0).example(stored)).toBeUndefined();
  expect(privateLibrary(faceKey(),"owner","other",0).example(stored)).toBeUndefined();
  expect(privateLibrary(Buffer.alloc(32,8),"owner",id,0).example(stored)).toBeUndefined();
  const receipt=lib.receipt(face,vector);
  expect(privateLibrary(faceKey(),"owner",id,1).confirm(face,receipt)).toBeUndefined();
  expect(lib.confirm({...face,x:.4},receipt)).toBeUndefined();
  expect(lib.confirm(face,stored.measurement)).toBeUndefined();
  const clock=vi.spyOn(Date,"now").mockReturnValue(Date.now()+16*60*1000);
  try{expect(lib.confirm(face,receipt)).toBeUndefined();}finally{clock.mockRestore();}
});

it("persists only confirmed evidence, redacts reads, preserves edits and removes old identities",async()=>{
  enable();
  const lib=privateLibrary(faceKey(),"owner",id,0);
  const receipt=lib.receipt(face,vector);
  execute.mockResolvedValueOnce({rows:[[null]]});
  expect((await save([{...face,receipt:"invalid"}])).status).toBe(422);
  expect(execute).toHaveBeenCalledTimes(1);
  execute.mockResolvedValueOnce({rows:[[null]]}).mockResolvedValueOnce({rowsAffected:1});
  expect((await save([{...face,receipt,measurement:"untrusted",suggestion:"ignore"}])).status).toBe(200);
  const raw=execute.mock.calls.at(-1)[1].details.val;
  expect(raw).not.toContain(receipt);
  const stored=JSON.parse(raw).faces[0];
  expect(lib.example(stored)).toEqual(vector);
  execute.mockResolvedValueOnce({rows:[[1,null,raw]]});
  const read=await (await send("read")).json();
  expect(read.faces).toEqual([face]);
  expect(JSON.stringify(read)).not.toContain(stored.measurement);
  for(const next of [face,{...face,personId:"owner"},{...face,x:.5}]){
    execute.mockResolvedValueOnce({rows:[[raw]]}).mockResolvedValueOnce({rowsAffected:1});
    expect((await save([next],false)).status).toBe(200);
    expect(JSON.parse(execute.mock.calls.at(-1)[1].details.val).faces).toEqual([next===face?stored:next]);
  }
  execute.mockResolvedValueOnce({rowsAffected:1});
  expect((await save([],false)).status).toBe(200);
  expect(JSON.parse(execute.mock.calls.at(-1)[1].details.val).faces).toEqual([]);
});

it("reuses older confirmed records, converts only three eligible photos at a time and skips hidden tags",async()=>{
  enable();
  const older=privateLibrary(faceKey(),"owner","old",1).enroll(face,vector);
  const rows=["a","b","c","d","old","hidden"].map(photo=>[photo,1,JSON.stringify({
    faces:[photo==="old"?older:photo==="hidden"?{...face,personId:"other"}:face]})]);
  const reads=[];
  execute.mockImplementation(async(sql,binds)=>{
    expect(binds.viewer).toBe("owner");
    if(sql.includes("SELECT review_revision"))return row;
    if(sql.includes("SELECT photo_id")){
      expect(sql).toContain("photo_id<>:id");
      expect(sql).not.toContain("picture");
      return {rows};
    }
    expect(sql).toContain("review_revision=:revision");
    if(sql.includes("SELECT picture")){reads.push(binds.photo);return {rows:[["bytes"]]};}
    const old=rows.find(r=>r[0]===binds.photo);
    old[2]=binds.details.val;
    old[1]++;
    return {rowsAffected:1};
  });
  measureConfirmed.mockResolvedValue([vector]);
  const counts=[];
  analyzePrivatePhoto.mockImplementation(async(_viewer,_bytes,_refs,options)=>{
    const examples=await options.history();
    expect([...examples.keys()]).toEqual(["relative"]);
    counts.push(examples.get("relative").length);
    return {faces:[]};
  });
  for(let i=0;i<3;i++)expect((await analyze()).status).toBe(200);
  expect(counts).toEqual([4,5,5]);
  expect(reads).toEqual(["a","b","c","d"]);
  expect(measureConfirmed).toHaveBeenCalledTimes(4);
  rows.unshift(["late",1,JSON.stringify({faces:[face]})]);
  measureConfirmed.mockRejectedValueOnce(Error("limited"));
  expect((await analyze()).status).toBe(200);
  expect(counts.at(-1)).toBe(5);
  expect((await analyze()).status).toBe(200);
  expect(counts.at(-1)).toBe(6);
});
