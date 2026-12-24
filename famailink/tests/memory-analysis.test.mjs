import { it, expect, vi, afterEach } from "vitest";
import sharp from "sharp";
import { analyzeMemory } from "@/lib/media/memory-analysis.server";
import { readOciUploadObject } from "@/lib/oci/object-storage";
import { photoPeople, referencePhotos } from "@/lib/media/memories.server";
import { reserveVision } from "@/lib/media/vision-budget.server";
vi.mock("@/lib/media/vision-budget.server", () => ({ reserveVision: vi.fn(async () => "ok") }));

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/oci/object-storage", () => ({ readOciUploadObject: vi.fn() }));
vi.mock("@/lib/oci/auth", () => ({ getOciAuthenticationProvider: () => ({ provider: {} }) }));
vi.mock("@/lib/media/memories.server", () => ({ photoPeople: vi.fn(), referencePhotos: vi.fn() }));
vi.mock("oci-aivision", () => ({ AIServiceVisionClient: class { endpoint="https://example.test"; } }));
vi.mock("oci-common", () => ({
  DefaultRequestSigner: class {},
  FetchHttpClient: class { send=send; },
  composeRequest: options=>options
}));
const row={ FILE_NAME:"scan-2024-07-06.jpg", FILE_SIZE_BYTES:"800", ORIGINAL_OBJECT_KEY:"private", THREAD_ID:"g" };
const fixture=()=>sharp({create:{width:30,height:30,channels:3,background:"green"}})
  .withExif({IFD2:{DateTimeOriginal:"1987:07:04 10:05:03"}}).jpeg().toBuffer();
afterEach(()=>{vi.unstubAllEnvs();vi.resetAllMocks();});

it("retains camera data without Vision, without comparing any reference photos",async()=>{
  vi.stubEnv("OCI_REGION","");
  readOciUploadObject.mockResolvedValue(await fixture());
  expect(await analyzeMemory("me",row,false)).toMatchObject({
    date:"1987-07-04",source:"camera",notice:expect.stringContaining("unavailable"),faces:[]
  });
  expect(send).not.toHaveBeenCalled();
  expect(referencePhotos).not.toHaveBeenCalled();
});

it("requires opt-in for name suggestions and strips metadata and embeddings from outputs", async()=>{
  vi.stubEnv("OCI_REGION","region");vi.stubEnv("OCI_VISION_COMPARTMENT_OCID","private-compartment");
  const face={boundingPolygon:{normalizedVertices:[{x:.4,y:.4},{x:.6,y:.6}]},embeddings:[1,0,0]};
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
  expect(reserveVision.mock.calls).toEqual([["me",3,true],["me",3,true],["me",1,false],["me",1,false]]);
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
