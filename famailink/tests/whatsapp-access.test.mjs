import { beforeEach, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { POST } from "@/app/api/administration/whatsapp/route";
import { requireRouteSession } from "@/lib/auth/guards";
import { canAdministerInvites } from "@/lib/invite/store";
import { getConversationCircleForPerson } from "@/lib/conversations/store";
import { withConnection } from "@/lib/oci/client";
import { prepareDirectUpload, finalizeImportAsset } from "@/lib/media/direct-upload.server";
import { stagingTopic } from "@/lib/whatsapp/store";
import { PILOT_ID } from "@/lib/whatsapp/transcript";

vi.mock("@/lib/auth/guards",()=>({requireRouteSession:vi.fn()}));
vi.mock("@/lib/invite/store",()=>({canAdministerInvites:vi.fn()}));
vi.mock("@/lib/conversations/store",()=>({getConversationCircleForPerson:vi.fn()}));
vi.mock("@/lib/oci/client",()=>({withConnection:vi.fn()}));
vi.mock("@/lib/oci/object-storage",()=>({getOciObjectStorageLocation:()=>({objectPrefix:"private"})}));
vi.mock("@/lib/media/direct-upload.server",()=>({prepareDirectUpload:vi.fn(),finalizeImportAsset:vi.fn()}));
const session={personId:"admin",username:"Admin",credentialVersion:"v",userEmail:"admin@local"};
const members=["admin","lee"];
const text="1/2/24, 9:02 AM - Pat: 1.jpg (file attached)\n1/2/24, 9:00 AM - Liz: First\n1/2/24, 9:00 AM - Liz: Second";
const source=createHash("sha256").update(text).digest("hex");
const scope={circleId:"family",members,source};
const fileId="mfile-1234567890abcdef";
const call=(body={})=>POST(new Request("https://example.org/api/administration/whatsapp",{
  method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"publish",importScope:scope,
    text,title:"Family",confirmed:true,zone:"UTC",order:"MDY",matches:[["Liz","lee"],["Pat",""]],files:[],...body})}));
let db, active, admin, pilot, key, batches;
beforeEach(()=>{
  requireRouteSession.mockResolvedValue({session});
  canAdministerInvites.mockResolvedValue(true);
  getConversationCircleForPerson.mockResolvedValue({circleId:"family",members:members.map(personId=>({personId}))});
  active=members; admin=true; pilot=false; batches=[];
  key="private/famailink/share/original/family/"+stagingTopic(session,scope)+"/"+fileId+"/1.jpg";
  db={commit:vi.fn(),rollback:vi.fn(),execute:vi.fn(async sql=>{
    if(sql.includes("SELECT thread_id, conversation_status"))return {rows:pilot?[{THREAD_ID:"family"}]:[]};
    if(sql.includes("FROM share_threads"))return {rows:[{}]};
    if(sql.includes("FROM famailink_app_access"))return {rows:admin?[{}]:[]};
    if(sql.includes("FROM share_thread_members"))return {rows:active.map(PERSON_ID=>({PERSON_ID}))};
    if(sql.includes("FROM media_assets"))return {rows:[{FILE_ID:fileId,ORIGINAL_OBJECT_KEY:key}]};
    if(sql.includes("INSERT INTO share_conversations"))return {};
    throw new Error("Unexpected operation");
  }),executeMany:vi.fn(async (sql,rows)=>{batches.push({sql,rows});})};
  withConnection.mockImplementation(work=>work(db));
});
it("requires sign-in and a current Famailink administrator for all four operations",async()=>{
  requireRouteSession.mockResolvedValueOnce({unauthorized:new Response(null,{status:401})});
  expect((await call()).status).toBe(401);
  canAdministerInvites.mockResolvedValue(false);
  for(const action of ["prepare","check","finalize","publish"])expect((await call({action})).status).toBe(403);
  expect(getConversationCircleForPerson).not.toHaveBeenCalled();
  expect(prepareDirectUpload).not.toHaveBeenCalled();
  expect(finalizeImportAsset).not.toHaveBeenCalled();
  expect(withConnection).not.toHaveBeenCalled();
});
it("denies nonmembers, changed audiences, forged matches and unconfirmed or altered histories",async()=>{
  getConversationCircleForPerson.mockResolvedValueOnce(null);
  expect((await call()).status).toBe(403);
  expect((await call({importScope:{...scope,members:["admin","admin"]}})).status).toBe(409);
  expect((await call({matches:[["Liz","other"],["Pat",""]]})).status).toBe(400);
  expect((await call({confirmed:false})).status).toBe(400);
  expect((await call({text:text+"!"})).status).toBe(400);
  expect(db.executeMany).not.toHaveBeenCalled();
});
it("rechecks the audience and admin inside the final transaction",async()=>{
  active=[...members,"unexpected"];
  expect((await call()).status).toBe(409);
  active=members;admin=false;
  expect((await call()).status).toBe(403);
  expect(db.rollback).toHaveBeenCalledTimes(2);
  expect(db.commit).not.toHaveBeenCalled();
});
it("previews without publication and rejects unrelated or cross-scope media",async()=>{
  expect((await call({action:"check"})).status).toBe(200);
  expect(db.executeMany).not.toHaveBeenCalled();
  expect((await call({files:[["other.jpg",fileId]]})).status).toBe(400);
  key=key.replace("family","other");
  expect((await call({files:[["1.jpg",fileId]]})).status).toBe(400);
  expect(db.commit).not.toHaveBeenCalled();
});
it("publishes ordered history, preserves ties, binds verified files, sets read receipts and blocks repeats",async()=>{
  const res=await call({files:[["1.jpg",fileId]]});
  expect(res.status).toBe(201);
  expect(await res.json()).toEqual({conversationId:PILOT_ID,count:3,files:1});
  expect(batches[0].sql).toContain("last_read_at");
  expect(batches[0].rows.map(r=>r.id)).toEqual(members);
  const rows=batches[1].rows;
  expect(rows.map(r=>r.caption)).toEqual(["First","Second",""]);
  expect(rows[0]).toMatchObject({actor:"lee",sender:"Liz",atTime:"2024-01-02T09:00:00.000Z"});
  expect(rows[0].postId<rows[1].postId).toBe(true);
  expect(rows[2]).toMatchObject({actor:"",sender:"Pat",fileId});
  expect(db.commit).toHaveBeenCalledTimes(1);
  pilot=true;
  expect((await call()).status).toBe(409);
  expect(db.commit).toHaveBeenCalledTimes(1);
});
it("rolls back if another import wins the unique key",async()=>{
  db.executeMany.mockRejectedValueOnce({errorNum:1});
  expect((await call()).status).toBe(409);
  expect(db.rollback).toHaveBeenCalled();
  expect(db.commit).not.toHaveBeenCalled();
});
