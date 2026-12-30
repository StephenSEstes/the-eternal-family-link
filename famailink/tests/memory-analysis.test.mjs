import { it, expect, vi, afterEach } from "vitest";
import sharp from "sharp";
import {topicLibrary} from "@/lib/media/private-face-library.server";
import { faceVectors } from "@/lib/media/face-comparison.server";
import { analyzeMemory, analyzePrivatePhoto, privateSuggestions } from "@/lib/media/memory-analysis.server";
import { readOciUploadObject } from "@/lib/oci/object-storage";
import { landmarkReplies, photoPeople, referencePhotos, memorySource } from "@/lib/media/memories.server";
import { withConnection } from "@/lib/oci/client";
import { nearbyCity } from "@/lib/media/photo-location.server";
import { landmarkOptions } from "@/lib/media/landmark-options.server";
vi.mock("@/lib/oci/client",()=>({withConnection:vi.fn()}));
import { reserveVision } from "@/lib/media/vision-budget.server";
vi.mock("@/lib/media/vision-budget.server", () => ({ reserveVision: vi.fn(async () => "ok") }));

vi.mock("@/lib/media/face-comparison.server",()=>({faceVectors:vi.fn(async(_bytes,faces)=>faces.map(()=>[1,0,0]))}));
const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/oci/object-storage", () => ({ readOciUploadObject: vi.fn() }));
vi.mock("@/lib/oci/auth", () => ({ getOciAuthenticationProvider: () => ({ provider: {} }) }));
vi.mock("@/lib/media/memories.server", () => ({ landmarkReplies:vi.fn(async()=>[]),memorySource:vi.fn(),photoPeople: vi.fn(), referencePhotos: vi.fn() }));
vi.mock("oci-aivision", () => ({ AIServiceVisionClient: class { endpoint="https://example.test"; } }));
vi.mock("oci-common", () => ({
  DefaultRequestSigner: class {},
  FetchHttpClient: class { send=send; },
  composeRequest: options=>options
}));
const row={ FILE_NAME:"scan-2024-07-06.jpg", FILE_SIZE_BYTES:"800", ORIGINAL_OBJECT_KEY:"private", THREAD_ID:"g" };
const fixture=()=>sharp({create:{width:30,height:30,channels:3,background:"green"}})
  .withExif({IFD2:{DateTimeOriginal:"1987:07:04 10:05:03"}}).jpeg().toBuffer();
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();vi.resetAllMocks();});

it("uses multiple examples per person and reserves a name for the clearest detection regardless of order",()=>{
  const scored=n=>[n,Math.sqrt(1-n*n)];
  for(const examples of [[[0,-1],[1,0]],[[1,0],[0,-1]]]){
    const history=new Map([["known",examples]]);
    expect(privateSuggestions([scored(.73),scored(.95)],history)).toEqual([undefined,"known"]);
    expect(privateSuggestions([scored(.95),scored(.73)],history)).toEqual(["known",undefined]);
    expect(privateSuggestions([scored(.95),scored(.95)],history)).toEqual([undefined,undefined]);
    expect(privateSuggestions([scored(.68)],history)).toEqual([undefined]);
    history.set("sibling",[[1,0]]);
    expect(privateSuggestions([scored(.95)],history)).toEqual([undefined]);
  }
});

it("runs only one Vision call and seals the new face even with no prior example",async()=>{
  vi.stubEnv("OCI_REGION","region");vi.stubEnv("OCI_VISION_COMPARTMENT_OCID","compartment");
  const bytes=await fixture();
  const detection={boundingPolygon:{normalizedVertices:[{x:.1,y:.1},{x:.3,y:.3}]}};
  send.mockResolvedValue({ok:true,json:async()=>({detectedFaces:[detection]})});
  const candidates=new Map();
  const reuse={history:async()=>candidates,receipt:vi.fn(()=>"opaque")};
  const first=await analyzePrivatePhoto("owner",bytes,[],reuse);
  expect(first.faces[0].receipt).toBe("opaque");
  expect(first.faces[0].suggestion).toBeUndefined();
  candidates.set("known",[[0,1,0],[1,0,0]]);
  const next=await analyzePrivatePhoto("owner",bytes,[],reuse);
  expect(next.faces[0]).toMatchObject({receipt:"opaque",suggestion:"known"});
  expect(JSON.stringify(next)).not.toMatch(/embeddings|\[1,0,0\]/);
  expect(send).toHaveBeenCalledTimes(2);
  expect(reserveVision.mock.calls).toEqual([["owner",1,true],["owner",1,true]]);
});

it("retains private detections when matching fails and only suggests reviewed references",async()=>{
  vi.stubEnv("OCI_REGION","region");vi.stubEnv("OCI_VISION_COMPARTMENT_OCID","compartment");
  const bytes=await fixture();
  const detected={boundingPolygon:{normalizedVertices:[{x:.1,y:.1},{x:.3,y:.3}]}};
  const response=()=>({ok:true,json:async()=>({detectedFaces:[detected]})});
  const refs=[{bytes,faces:[{personId:"known",x:.2,y:.2,width:.2,height:.2}]}];
  send.mockResolvedValueOnce(response()).mockResolvedValueOnce({ok:false});
  const failed=await analyzePrivatePhoto("owner",bytes,refs);
  expect(failed.faces).toHaveLength(1);
  expect(failed.notice).toContain("unavailable");
  send.mockResolvedValueOnce(response()).mockResolvedValueOnce(response());
  const result=await analyzePrivatePhoto("owner",bytes,refs);
  expect(result.faces[0].suggestion).toBe("known");
  expect(JSON.stringify(result)).not.toContain("embeddings");
  expect(referencePhotos).not.toHaveBeenCalled();
  expect(reserveVision).toHaveBeenCalledWith("owner",1,true);
});

it("keeps ambiguous, unrelated and unreviewed faces unnamed",async()=>{
  vi.stubEnv("OCI_REGION","region");vi.stubEnv("OCI_VISION_COMPARTMENT_OCID","compartment");
  const bytes=await fixture();
  const detection={boundingPolygon:{normalizedVertices:[{x:.1,y:.1},{x:.3,y:.3}]}};
  send.mockResolvedValue({ok:true,json:async()=>({detectedFaces:[detection]})});
  const refs=["a","b"].map(personId=>({bytes,faces:[{personId,x:.2,y:.2,width:.2,height:.2}]}));
  const first=await analyzePrivatePhoto("owner",bytes,[]);
  expect(first.faces[0].suggestion).toBeUndefined();
  expect(faceVectors).not.toHaveBeenCalled();
  const tied=await analyzePrivatePhoto("owner",bytes,refs);
  expect(tied.faces[0].suggestion).toBeUndefined();
  faceVectors.mockResolvedValueOnce([[0,1,0]]);
  const unrelated=await analyzePrivatePhoto("owner",bytes,refs.slice(0,1));
  expect(unrelated.faces[0].suggestion).toBeUndefined();
});

const oxford={...row, FILE_ID:"sample",POST_ID:"post",HAS_FACES:0,CAPTION_TEXT:"private caption",AUTHOR_DISPLAY_NAME:"Amy Estes"};
async function preparePlace(){
  vi.stubEnv("OCI_REGION","region");vi.stubEnv("OCI_VISION_COMPARTMENT_OCID","private-compartment");
  vi.stubEnv("FAMAILINK_GOOGLE_VISION_KEY","test-key");
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue({ok:true,json:async()=>({responses:[{
    landmarkAnnotations:[{description:"Radcliffe Camera",score:0.99,locations:[{latLng:{latitude:51.75,longitude:-1.25}}]}]
  }]})}));
  memorySource.mockResolvedValue(oxford);
  withConnection.mockResolvedValue(true);
  const bytes=await sharp({create:{width:1800,height:100,channels:3,background:"blue"}})
    .withExif({IFD0:{Make:"Apple",Model:"iPhone 16 Pro"},IFD2:{DateTimeOriginal:"2025:12:22 23:35:04"},
      IFD3:{GPSLatitudeRef:"N",GPSLongitudeRef:"W",GPSLatitude:"51/1 45/1 12/1",GPSLongitude:"1/1 15/1 14/1"}})
    .jpeg().toBuffer();
  readOciUploadObject.mockResolvedValue(bytes);
  send.mockResolvedValue({ok:true,json:async()=>({detectedFaces:null,faceDetectionModelVersion:"2.0.13",errors:[]})});
}
it("resolves the camera date and city locally, sends only resized pixels after consent",async()=>{
  await preparePlace();
  const basic=await analyzeMemory("me",oxford,false);
  expect(basic).toMatchObject({date:"2025-12-22",source:"camera",place:{camera:"Apple iPhone 16 Pro",location:"Oxford, England",locationSource:"gps"}});
  expect(fetch).not.toHaveBeenCalled();
  const result=await analyzeMemory("me",oxford,false,true);
  expect(result.place.landmark).toBe("Radcliffe Camera");
  expect(fetch).toHaveBeenCalledOnce();
  const [url,request]=fetch.mock.calls[0];
  expect(url).toBe("https://vision.googleapis.com/v1/images:annotate");
  const payload=JSON.parse(request.body);
  const bytes=Buffer.from(payload.requests[0].image.content,"base64");
  expect(payload).toEqual({requests:[{image:{content:expect.any(String)},features:[{type:"LANDMARK_DETECTION",maxResults:5}]}]});
  const metadata=await sharp(bytes).metadata();
  expect(metadata.exif).toBeUndefined();expect(metadata.width).toBe(1600);
  expect(JSON.stringify(result)).not.toMatch(/private caption|Estes|test-key|51\.75|latitude|longitude/i);
  expect(await nearbyCity(0,0)).toBeUndefined();expect(await nearbyCity(95,-1)).toBeUndefined();
});
it("offers competing Oxford buildings and local family clues from one consented image", async () => {
  await preparePlace();
  landmarkReplies.mockResolvedValueOnce(["We also went to the Bodleian Library with Grandma."]);
  fetch.mockResolvedValueOnce({ok:true,json:async()=>({responses:[{landmarkAnnotations:[
    {description:"The Sheldonian Theatre",score:0.91},
    {description:"Sheldonian Theater",score:0.87},
    {description:"Radcliffe Camera",score:0.40},
    {description:"Radcliffe Square",score:0.72},
    {description:"Invalid",score:2}
  ]}]})});
  const result=await analyzeMemory("me",{...oxford,CAPTION_TEXT:"Grandma loved the round library in Radcliffe Square."},false,true);
  const options=result.place.options;
  expect(options.filter(s=>s.visual).map(s=>s.name)).toEqual(["The Sheldonian Theatre","Radcliffe Square"]);
  expect(options.find(s=>s.name==="Radcliffe Camera")).toEqual({name:"Radcliffe Camera",context:"caption",meters:10});
  expect(options.find(s=>s.name==="Bodleian Library")).toMatchObject({context:"reply",meters:expect.any(Number)});
  expect(options.some(s=>s.name==="University Church of St Mary the Virgin")).toBe(true);
  expect(fetch).toHaveBeenCalledOnce();
  expect(JSON.stringify([result,fetch.mock.calls])).not.toMatch(/Grandma|round library|latitude|longitude|51\.75/);
});
it("recognizes named sites outside Oxford with and without GPS and keeps messages separate", async()=>{
  const paris = await landmarkOptions({ latitude:48.8583,longitude:2.295,visual:[],topic:"Our Eiffel Tower trip",replies:[] });
  expect(paris.find(s=>s.name==="Eiffel Tower")).toMatchObject({meters:expect.any(Number),context:"topic"});
  const noGPS = await landmarkOptions({latitude:0,longitude:0,visual:[],replies:["The Statue of Liberty!"]});
  expect(noGPS).toEqual([{name:"Statue of Liberty",context:"reply"}]);
  const missing = await landmarkOptions({latitude:-100,longitude:2.295,visual:[],caption:"Eiffel",replies:["Tower"]});
  expect(missing).toEqual([]);
});
it("keeps offline landmark choices without consent and during a service failure", async () => {
  await preparePlace();
  const basic=await analyzeMemory("me",oxford,false);
  expect(basic.place.options.length).toBeGreaterThan(2);
  expect(fetch).not.toHaveBeenCalled();
  send.mockRejectedValueOnce(Error("unavailable"));
  const fallback=await analyzeMemory("me",oxford,false,true);
  expect(fallback.place.options).toEqual(basic.place.options);
  expect(fetch).not.toHaveBeenCalled();
});
it("labels sites near a visual guess separately when the camera has no GPS", async () => {
  await preparePlace();
  readOciUploadObject.mockResolvedValue(await fixture());
  fetch.mockResolvedValueOnce({ok:true,json:async()=>({responses:[{landmarkAnnotations:[
    {description:"Sheldonian Theatre",score:0.9,locations:[{latLng:{latitude:51.7544, longitude:-1.25507}}]}
  ]}]})});
  const result=await analyzeMemory("me",oxford,false,true);
  expect(result.place.options.find(s=>s.name==="Radcliffe Camera")).toEqual({
    name:"Radcliffe Camera",nearVisual:"Sheldonian Theatre"
  });
  expect(JSON.stringify(result)).not.toMatch(/meters|latitude|longitude|51\.75/);
});
it("never exports on absent detection, errors, detected or reviewed faces, lost access or disabled configuration",async()=>{
  await preparePlace();
  const clear={detectedFaces:null,faceDetectionModelVersion:"2.0.13",errors:[]};
  for(const scene of [{},{detectedFaces:null},{...clear,errors:[{}]},{...clear,detectedFaces:[{}]},
    {...clear,detectedFaces:undefined},{...clear,faceDetectionModelVersion:null},{...clear,errors:null}]){
    send.mockResolvedValueOnce({ok:true,json:async()=>scene});
    await analyzeMemory("me",oxford,false,true);
  }
  await analyzeMemory("me",{...oxford,HAS_FACES:1},false,true);
  memorySource.mockResolvedValueOnce(undefined);
  await analyzeMemory("me",oxford,false,true);
  vi.stubEnv("FAMAILINK_GOOGLE_VISION_KEY","");
  await analyzeMemory("me",oxford,false,true);
  expect(fetch).not.toHaveBeenCalled();
  expect(withConnection).not.toHaveBeenCalled();
});
it("retains local evidence through provider failures and resolves a landmark city without EXIF GPS",async()=>{
  await preparePlace();
  fetch.mockRejectedValueOnce(Error("unavailable"));
  expect(await analyzeMemory("me",oxford,false,true)).toMatchObject({place:{location:"Oxford, England"},notice:expect.stringContaining("unavailable")});
  readOciUploadObject.mockResolvedValue(await fixture());
  expect((await analyzeMemory("me",oxford,false,true)).place).toMatchObject({location:"Oxford, England",locationSource:"landmark"});
});

it("retains camera data without Vision, without comparing any reference photos",async()=>{
  vi.stubEnv("OCI_REGION","");
  readOciUploadObject.mockResolvedValue(await fixture());
  expect(await analyzeMemory("me",row,false)).toMatchObject({
    date:"1987-07-04",source:"camera",notice:expect.stringContaining("unavailable"),faces:[]
  });
  expect(send).not.toHaveBeenCalled();
  expect(referencePhotos).not.toHaveBeenCalled();
});

it("keeps a new measurement without suggesting anyone if reference access fails",async()=>{
  vi.stubEnv("FAMAILINK_PRIVATE_FACE_KEY",Buffer.alloc(32,2).toString("base64"));
  vi.stubEnv("OCI_REGION","region");vi.stubEnv("OCI_VISION_COMPARTMENT_OCID","demo");
  const face={boundingPolygon:{normalizedVertices:[{x:.4,y:.4},{x:.6,y:.6}]}};
  send.mockResolvedValue({ok:true,json:async()=>({detectedFaces:[face]})});
  readOciUploadObject.mockResolvedValue(await fixture());
  faceVectors.mockResolvedValueOnce([Array.from({length:128},(_,i)=>Number(i===0))]);
  referencePhotos.mockRejectedValueOnce(Error("unavailable"));
  const result=await analyzeMemory("me",{...row,CONVERSATION_ID:"topic",FILE_ID:"new"},true,false,true);
  expect(result.faces[0].receipt).toBeTruthy();
  expect(result.faces[0].suggestion).toBeUndefined();
  expect(result.notice).toContain("unavailable");
  expect(photoPeople).not.toHaveBeenCalled();
});

it("uses 300 protected same-topic faces without reopening any of the old images",async()=>{
  const key=Buffer.alloc(32,1);
  vi.stubEnv("FAMAILINK_PRIVATE_FACE_KEY",key.toString("base64"));
  vi.stubEnv("OCI_REGION","region");vi.stubEnv("OCI_VISION_COMPARTMENT_OCID","demo");
  const face={boundingPolygon:{normalizedVertices:[{x:.4,y:.4},{x:.6,y:.6}]}};
  send.mockResolvedValue({ok:true,json:async()=>({detectedFaces:[face]})});
  readOciUploadObject.mockResolvedValue(await fixture());
  photoPeople.mockResolvedValue([{personId:"sam"}]);
  const v=Array.from({length:128},(_,i)=>Number(i===0));
  faceVectors.mockResolvedValueOnce([v]);
  referencePhotos.mockResolvedValue(Array.from({length:300},(_,index)=>{
    const file="file"+index;
    const record=topicLibrary(key,"g","topic",file,1).enroll({personId:"sam",x:.5,y:.5,width:.25,height:.25},v);
    return {FILE_ID:file,PERSON_ID:"sam",CENTER_X:.5,CENTER_Y:.5,FACE_WIDTH:.25,FACE_HEIGHT:.25,FACE_RECORD:JSON.stringify(record),REVISION:2};
  }));
  const result=await analyzeMemory("me",{...row,CONVERSATION_ID:"topic",FILE_ID:"new"},true,false,true);
  expect(result.faces[0]).toMatchObject({suggestion:"sam",receipt:expect.any(String)});
  expect(result.faces[0]).not.toHaveProperty("measurement");
  const tag={...result.faces[0],personId:"sam"};
  expect(topicLibrary(key,"g","other","new",0).confirm(tag,tag.receipt)).toBeUndefined();
  expect(topicLibrary(key,"g","topic","new",0).confirm(tag,tag.receipt).measurement).toHaveLength(720);
  expect(readOciUploadObject).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledTimes(1);
});

it("requires opt-in for name suggestions and strips metadata and embeddings from outputs", async()=>{
  vi.stubEnv("OCI_REGION","region");vi.stubEnv("OCI_VISION_COMPARTMENT_OCID","private-compartment");
  const face={boundingPolygon:{normalizedVertices:[{x:.4,y:.4},{x:.6,y:.6}]}};
  send.mockResolvedValue({ok:true,json:async()=>({detectedFaces:[face],labels:[{name:"Lake",confidence:.93}]})});
  readOciUploadObject.mockResolvedValue(await fixture());
  photoPeople.mockResolvedValue([{personId:"sam"}]);
  referencePhotos.mockResolvedValue([{...row,FILE_ID:"previous",PERSON_ID:"sam",CENTER_X:.5,CENTER_Y:.5,FACE_WIDTH:.3,FACE_HEIGHT:.3}]);
  const basic=await analyzeMemory("me",row,false);
  expect(basic.faces[0]).not.toHaveProperty("suggestion");
  expect(basic.description).toContain("lake");
  expect(referencePhotos).not.toHaveBeenCalled();
  const request=JSON.parse(send.mock.calls[0][0].bodyContent);
  expect((await sharp(Buffer.from(request.image.data,"base64")).metadata()).exif).toBeUndefined();
  const review=await analyzeMemory("me",row,true);
  expect(review.faces[0]).toMatchObject({x:.5,y:.5,suggestion:"sam"});
  expect(reserveVision.mock.calls).toEqual([["me",3,true],["me",3,true],["me",1,false]]);
  for(const [request] of send.mock.calls){
    const detection=JSON.parse(request.bodyContent).features[0];
    expect(detection).toMatchObject({featureType:"FACE_DETECTION",shouldReturnLandmarks:true});
  }
  expect(JSON.stringify(review)).not.toMatch(/embeddings|private-compartment/);
});

it.each(["monthly","daily","outage"])("keeps camera dates and sends nothing on %s",async(reason)=>{
  vi.stubEnv("OCI_REGION","region");vi.stubEnv("OCI_VISION_COMPARTMENT_OCID","private-compartment");
  readOciUploadObject.mockResolvedValue(await fixture());
  if(reason==="outage")reserveVision.mockRejectedValueOnce(Error("offline"));
  else reserveVision.mockResolvedValueOnce(reason);
  const result=await analyzeMemory("me",row,true);
  expect(result.date).toBe("1987-07-04");
  expect(result.notice).toMatch(reason==="outage"?/unavailable/:reason==="daily"?/administrator/:/monthly/);
  expect(send).not.toHaveBeenCalled();
});
