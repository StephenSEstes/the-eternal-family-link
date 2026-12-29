import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {recommend} from "@/lib/home/welcome.server";
import {reflection} from "@/lib/home/reflection.server";
import {canReadMediaObject} from "@/lib/media/access";
import {homeProfiles} from "@/lib/access/preview";
import sharp from "sharp";
vi.mock("@/lib/access/preview",()=>({homeProfiles:vi.fn()}));
vi.mock("@/lib/media/access",()=>({canReadMediaObject:vi.fn()}));
vi.mock("@/lib/oci/object-storage",()=>({mediaObjectUrl:()=>"/api/media/object?key=private",createOciObjectReadUrl:async()=>"https://storage.invalid/file"}));
vi.mock("@/lib/oci/client",()=>({withConnection:fn=>fn({execute:async()=>({rows:[["one","a","private",0]]})})}));
const answers={interests:["Cooking"],goals:[],now:"Skiing with Aunt Rose",work:"Private"};
beforeEach(()=>{
  vi.stubEnv("OPENAI_API_KEY","fixture");
  vi.stubGlobal("fetch",vi.fn());
  homeProfiles.mockResolvedValue([{id:"a",name:"Rose",canMedia:true}]);
});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();vi.clearAllMocks();});
const response=content=>Response.json({choices:[{message:{content}}]});
it("uses direct server calls without storing responses or sending raw answers",async()=>{
  fetch.mockResolvedValueOnce(response("photos"));
  expect(await recommend(answers)).toEqual({action:"photos",ai:true});
  const [url,opts]=fetch.mock.calls[0];
  expect(url).toBe("https://api.openai.com/v1/chat/completions");
  expect(JSON.parse(opts.body).store).toBe(false);
  expect(JSON.parse(opts.body).messages[1].content).toBe('{"category":"winter sports","action":"photos"}');
});
it("keeps the local suggestion when offline or missing credentials",async()=>{
  fetch.mockRejectedValueOnce(Error("offline"));
  expect((await recommend(answers)).ai).toBe(false);
  vi.stubEnv("OPENAI_API_KEY","");
  expect(await reflection("a","Hello")).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("blocks stale media access or changed names before any fetch",async()=>{
  canReadMediaObject.mockResolvedValue(false);
  expect(await reflection("a","","one")).toBeNull();
  expect(await reflection("a","","one","Different")).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});
it("sends only a re-encoded image when the name and writing are omitted",async()=>{
  canReadMediaObject.mockResolvedValue(true);
  const image=await sharp({create:{width:600,height:400,channels:3,background:"blue"}}).png().toBuffer();
  fetch.mockResolvedValueOnce(new Response(image)).mockResolvedValueOnce(response("Where was this?"));
  expect(await reflection("a","","one")).toBe("Where was this?");
  const {messages,store}=JSON.parse(fetch.mock.calls[1][1].body);
  expect(store).toBe(false);
  expect(messages[1].content[0].text).toBe('{"story":""}');
  expect(messages[1].content[1].image_url.url).toMatch(/^data:image\/jpeg;base64,/);
  expect(JSON.stringify(messages)).not.toMatch(/Rose|storage.invalid|private/);
});
