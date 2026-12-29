import {it,expect,vi,beforeEach} from "vitest";
import {NextRequest} from "next/server";
import sharp from "sharp";
import {GET,POST} from "@/app/api/welcome/photos/route";
import {withConnection} from "@/lib/oci/client";
import {photoTitle} from "@/lib/media/photo-title";
vi.mock("@/lib/auth/guards",()=>({requireRouteSession:async()=>({session:{personId:"owner"}})}));
vi.mock("@/lib/oci/client",()=>({withConnection:vi.fn()}));
const execute=vi.fn();
const id=crypto.randomUUID(),path="https://example.org/api/welcome/photos";
beforeEach(()=>{
  vi.resetAllMocks();
  withConnection.mockImplementation(fn=>fn({execute}));
});
function upload(bytes){
  const body=new FormData();
  body.append("photo",new Blob([bytes],{type:"image/jpeg"}),"IMG_999.jpeg");
  body.append("id",id);
  return POST(new NextRequest(path,{method:"POST",headers:{"x-photo-viewer":"owner"},body}));
}
it("keeps authored photo titles and hides filenames",()=>{
  expect(photoTitle("Sunset at the lake","IMG_99.jpeg")).toBe("Sunset at the lake");
  expect(photoTitle("IMG_99.jpeg")).toBe("");
  expect(photoTitle("camera-code","camera-code")).toBe("");
});
it("scopes private photos to the signed-in owner",async()=>{
  expect((await GET(new NextRequest(path+"?viewer=other&id="+id))).status).toBe(403);
  execute.mockResolvedValueOnce({rows:[]});
  expect((await GET(new NextRequest(path+"?viewer=owner&id="+id))).status).toBe(404);
  expect(execute.mock.calls[0][0]).toContain("person_id=:viewer AND photo_id=:id");
  expect(execute.mock.calls[0][1]).toEqual({viewer:"owner",id});
});
it("denies unenrolled accounts and invalid images",async()=>{
  execute.mockResolvedValueOnce({rows:[]}).mockResolvedValueOnce({rows:[[1]]});
  expect((await upload("invalid")).status).toBe(403);
  expect((await upload("invalid")).status).toBe(400);
  expect(execute).toHaveBeenCalledTimes(2);
});
it("saves a captionless image with no camera metadata or filename",async()=>{
  execute.mockResolvedValueOnce({rows:[[1]]}).mockResolvedValueOnce({rowsAffected:1});
  const bytes=await sharp({create:{width:800,height:600,channels:3,background:"blue"}}).jpeg().withMetadata().toBuffer();
  expect((await upload(bytes)).status).toBe(201);
  const binds=execute.mock.calls[1][1];
  expect(binds.caption).toBe("");
  expect(binds.viewer).toBe("owner");
  expect(binds.fileName).toBeUndefined();
  expect((await sharp(binds.picture.val).metadata()).exif).toBeUndefined();
  expect((await sharp(binds.thumbnail.val).metadata()).width).toBe(360);
});
