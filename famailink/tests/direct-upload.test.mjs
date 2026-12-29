import {beforeEach,expect,it,vi} from 'vitest';
import {createHash} from 'node:crypto';
import { albumOf } from '@/lib/media/album';
import {after} from 'next/server';
import {prepareDirectUpload,finalizeDirectUpload,finalizeImportAsset} from '@/lib/media/direct-upload.server';
import * as storage from '@/lib/oci/object-storage';
import {createConversationPost,findConversationUploadPost,upsertConversationMediaAsset,canAccessConversation} from '@/lib/conversations/store';
import {requireRouteSession} from '@/lib/auth/guards';
import {POST} from '@/app/api/conversations/circles/[circleId]/conversations/[conversationId]/posts/upload/direct/route';
vi.mock('next/server',()=>({NextResponse:Response,after:vi.fn()}));
vi.mock('@/lib/auth/guards',()=>({requireRouteSession:vi.fn()}));
vi.mock('@/lib/notifications/store',()=>({dispatchPendingPushNotifications:vi.fn(),queueConversationActivityNotifications:vi.fn()}));
vi.mock('@/lib/conversations/store',()=>({createConversationPost:vi.fn(),findConversationUploadPost:vi.fn(),upsertConversationMediaAsset:vi.fn(),canAccessConversation:vi.fn(async()=>true)}));
vi.mock('@/lib/media/thumbnail.server',()=>({createImageThumbnailVariant:vi.fn(async()=>({buffer:Buffer.from('thumb'),mimeType:'image/jpeg'}))}));
vi.mock('@/lib/oci/object-storage',()=>({getOciObjectStorageLocation:()=>({objectPrefix:'private'}),createOciStagingUpload:vi.fn(),revokeOciStagingUpload:vi.fn(),readOciUploadObject:vi.fn(),putOciImmutableObject:vi.fn(),deleteOciStagingObject:vi.fn()}));
const scope={session:{personId:'alice',credentialVersion:'v',username:'alice'},circleId:'g',conversationId:'t'};
const bytes=Buffer.alloc(13*1024*1024,3);
const metadata={size:bytes.length,fileName:'camera.jpg',mimeType:'image/jpeg',caption:'Photo',sha256:createHash('sha256').update(bytes).digest('hex')};
let objects;
it("binds the media reply and the reviewed audience to the signed upload",async()=>{
 const payload={...metadata,viewer:"alice",recipients:["bob","alice"],replyToPostId:"parent"};
 await expect(prepareDirectUpload(scope,{...payload,viewer:"bob"})).rejects.toThrow("audience_changed");
 const job=await prepareDirectUpload(scope,payload);
 const ticket=JSON.parse(Buffer.from(job.ticket.split(".")[0],"base64url"));
 objects.set(ticket.stagingKey,bytes);
 await finalizeDirectUpload(scope,job.ticket);
 expect(createConversationPost).toHaveBeenCalledWith(expect.objectContaining({
   replyToPostId:"parent",audience:createHash("sha256").update(JSON.stringify(["alice","bob"])).digest("hex")
 }));
});
beforeEach(()=>{
 process.env.FAMAILINK_SESSION_SECRET='test-only';objects=new Map();
 requireRouteSession.mockResolvedValue({session:scope.session});upsertConversationMediaAsset.mockResolvedValue(true);findConversationUploadPost.mockResolvedValue(null);
 storage.createOciStagingUpload.mockResolvedValue({grantId:'grant',uploadUrl:'https://storage.test/one-object',expiresAt:'later'});
 storage.readOciUploadObject.mockImplementation(async(key,size)=>{const b=objects.get(key);if(b&&b.length!==size)throw Error('upload_size_mismatch');return b??null;});
 storage.putOciImmutableObject.mockImplementation(async({objectKey,data})=>objects.set(objectKey,data));
 storage.deleteOciStagingObject.mockImplementation(async key=>objects.delete(key));
 createConversationPost.mockResolvedValue({postId:'post',media:{thumbnailObjectKey:'thumb'}});
});
async function prepared(){const result=await prepareDirectUpload(scope,metadata);const ticket=JSON.parse(Buffer.from(result.ticket.split('.')[0],'base64url').toString());return {...result,details:ticket};}
it('verifies an import asset without posting and binds it to the reviewed scope',async()=>{
 const dest={...scope,conversationId:"wa-stage-a"};
 const job=await prepareDirectUpload(dest,metadata);
 const ticket=JSON.parse(Buffer.from(job.ticket.split('.')[0],'base64url').toString());
 objects.set(ticket.stagingKey,bytes);
 await expect(finalizeImportAsset({...dest,conversationId:"wa-stage-b"},job.ticket)).rejects.toThrow("invalid_upload_ticket");
 expect(await finalizeImportAsset(dest,job.ticket)).toEqual({fileId:ticket.fileId});
 expect(upsertConversationMediaAsset).toHaveBeenCalledOnce();
 expect(createConversationPost).not.toHaveBeenCalled();
 expect(objects.has(ticket.stagingKey)).toBe(false);
});
it('publishes a large original only after integrity checks and revocation',async()=>{
 const job=await prepared();objects.set(job.details.stagingKey,bytes);
 const result=await finalizeDirectUpload(scope,job.ticket);
 expect(result.post.postId).toBe('post');expect(createHash('sha256').update(objects.get(job.details.originalKey)).digest('hex')).toBe(metadata.sha256);
 expect(storage.revokeOciStagingUpload.mock.invocationCallOrder[0]).toBeLessThan(storage.putOciImmutableObject.mock.invocationCallOrder[0]);
 expect(upsertConversationMediaAsset).toHaveBeenCalledWith(expect.objectContaining({insertOnly:true,checksumSha256:metadata.sha256,fileSizeBytes:String(bytes.length)}));
 expect(createConversationPost).toHaveBeenCalledWith(expect.objectContaining({deduplicateFile:true}));
 expect(objects.has(job.details.stagingKey)).toBe(false);
});
it.each(['size','checksum'])('rejects %s mismatch before canonical writes and revokes the staging grant',async(kind)=>{
 const job=await prepared();objects.set(job.details.stagingKey,kind==='size'?Buffer.from('bad'):Buffer.alloc(bytes.length,7));
 await expect(finalizeDirectUpload(scope,job.ticket)).rejects.toThrow('upload_'+kind+'_mismatch');
 expect(storage.putOciImmutableObject).not.toHaveBeenCalled();expect(upsertConversationMediaAsset).not.toHaveBeenCalled();
 expect(storage.revokeOciStagingUpload).toHaveBeenCalled();expect(objects.has(job.details.stagingKey)).toBe(false);
});
it('leaves an unreceived grant usable so interrupted uploads can retry',async()=>{
 const job=await prepared();await expect(finalizeDirectUpload(scope,job.ticket)).rejects.toThrow('upload_not_received');
 expect(storage.revokeOciStagingUpload).not.toHaveBeenCalled();
});
it('retries publication from immutable bytes after staging cleanup',async()=>{
 const job=await prepared();objects.set(job.details.originalKey,bytes);
 createConversationPost.mockResolvedValueOnce({postId:'post',replayed:true,media:{thumbnailObjectKey:'thumb'}});
 expect((await finalizeDirectUpload(scope,job.ticket)).post.replayed).toBe(true);
 expect(storage.createOciStagingUpload).toHaveBeenCalledOnce();
});
it('rejects invalid preparation before issuing a grant',async()=>{
 await expect(prepareDirectUpload(scope,{...metadata,size:41*1024*1024})).rejects.toThrow('invalid_upload_metadata');
 expect(storage.createOciStagingUpload).not.toHaveBeenCalled();
});
it('checks current membership before reading prepare/finalize request bodies',async()=>{
 canAccessConversation.mockResolvedValueOnce(false);
 const req={json:vi.fn()};const response=await POST(req,{params:Promise.resolve({circleId:'g',conversationId:'t'})});
 expect(response.status).toBe(404);expect(req.json).not.toHaveBeenCalled();expect(storage.createOciStagingUpload).not.toHaveBeenCalled();
});
it('rejects missing login before storage work',async()=>{
 requireRouteSession.mockResolvedValueOnce({session:null,unauthorized:new Response(null,{status:401})});
 expect((await POST({},{params:Promise.resolve({circleId:'g',conversationId:'t'})})).status).toBe(401);
 expect(storage.readOciUploadObject).not.toHaveBeenCalled();
});


it('returns an already published post without repeating transfer, processing or writes',async()=>{
 const job=await prepared();findConversationUploadPost.mockResolvedValueOnce({postId:'existing',media:{thumbnailObjectKey:'thumb'}});
 const result=await finalizeDirectUpload(scope,job.ticket);expect(result.post.replayed).toBe(true);
 expect(storage.readOciUploadObject).not.toHaveBeenCalled();expect(upsertConversationMediaAsset).not.toHaveBeenCalled();
});
it('schedules notification delivery only for the first successful publication',async()=>{
 const job=await prepared();objects.set(job.details.stagingKey,bytes);
 const context={params:Promise.resolve({circleId:'g',conversationId:'t'})};
 const request={json:async()=>({action:'finalize',ticket:job.ticket})};
 expect((await POST(request,context)).status).toBe(200);
 findConversationUploadPost.mockResolvedValueOnce({postId:'post',media:{thumbnailObjectKey:'thumb'}});
 expect((await POST(request,context)).status).toBe(200);
 expect(after).toHaveBeenCalledOnce();
});
it("binds a large video to the selected album position in the signed keys", async () => {
  const album = { id: crypto.randomUUID(), index: 19 };
  const input = { ...metadata, fileName: "movie.mp4", mimeType: "video/mp4", size: 80 * 1024 * 1024 };
  await expect(prepareDirectUpload(scope, { ...input, album: { ...album, index: 20 } })).rejects.toThrow("invalid_upload_metadata");
  expect(storage.createOciStagingUpload).not.toHaveBeenCalled();
  const { ticket } = await prepareDirectUpload(scope, { ...input, album });
  const details = JSON.parse(Buffer.from(ticket.split(".")[0], "base64url").toString());
  expect(details.stagingKey).toContain("/staging/g/t/album-" + album.id + "/19/");
  expect(albumOf({ authorPersonId: "alice", caption: "Photo", media: { originalObjectKey: details.originalKey } })?.index).toBe(19);
});
it("publishes a 100 MiB video unchanged and without a photo thumbnail", async () => {
  const movie = Buffer.alloc(100 * 1024 * 1024, 7);
  const album = { id: crypto.randomUUID(), index: 0 };
  const prepared = await prepareDirectUpload(scope, { ...metadata, album, fileName: "big.mp4", mimeType: "video/mp4",
    size: movie.length, sha256: createHash("sha256").update(movie).digest("hex") });
  const details = JSON.parse(Buffer.from(prepared.ticket.split(".")[0], "base64url").toString());
  objects.set(details.stagingKey, movie);
  await finalizeDirectUpload(scope, prepared.ticket);
  expect(objects.get(details.originalKey)).toBe(movie);
  expect(storage.putOciImmutableObject).toHaveBeenCalledOnce();
  expect(upsertConversationMediaAsset).toHaveBeenCalledWith(expect.objectContaining({
    mediaKind: "video", thumbnailObjectKey: "", fileSizeBytes: String(movie.length),
  }));
}, 15000);
it("does not schedule another alert for later files in an album", async () => {
  const job = await prepared();
  objects.set(job.details.stagingKey, bytes);
  createConversationPost.mockResolvedValueOnce({ postId: "second", albumContinuation: true, media: { thumbnailObjectKey: "thumb" } });
  const request = { json: async () => ({ action: "finalize", ticket: job.ticket }) };
  expect((await POST(request, { params: Promise.resolve({ circleId: "g", conversationId: "t" }) })).status).toBe(200);
  expect(after).not.toHaveBeenCalled();
});
