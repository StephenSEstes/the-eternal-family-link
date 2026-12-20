import {beforeEach,expect,it,vi} from 'vitest';
import {createHash} from 'node:crypto';
import {Readable} from 'node:stream';
import {putOciImmutableObject,readOciUploadObject} from '@/lib/oci/object-storage';
const mocks=vi.hoisted(()=>({head:vi.fn(),put:vi.fn(),get:vi.fn()}));
vi.mock('@/lib/oci/auth',()=>({getOciAuthenticationProvider:()=>({provider:{},cacheKey:'storage-test'})}));
vi.mock('oci-objectstorage',()=>({models:{},ObjectStorageClient:class {headObject=mocks.head;putObject=mocks.put;getObject=mocks.get;}}));
const bytes=Buffer.from('original');
const hash=createHash('sha256').update(bytes).digest('hex');
beforeEach(()=>{process.env.OCI_REGION='test';process.env.OCI_OBJECT_NAMESPACE='n';process.env.OCI_OBJECT_BUCKET='b';});
it('recognizes OCI SDK prefixed metadata on an identical retry without overwriting',async()=>{
 mocks.head.mockResolvedValue({contentLength:bytes.length,opcMeta:{'opc-meta-sha256':hash}});
 await putOciImmutableObject({objectKey:'canonical',data:bytes});expect(mocks.put).not.toHaveBeenCalled();
 await expect(putOciImmutableObject({objectKey:'canonical',data:Buffer.from('changed!')})).rejects.toThrow('upload_object_conflict');
});
it('uses a create-only write and validates a concurrent winner',async()=>{
 mocks.head.mockRejectedValueOnce({statusCode:404}).mockResolvedValue({contentLength:bytes.length,opcMeta:{'opc-meta-sha256':hash}});
 mocks.put.mockRejectedValueOnce({statusCode:412});
 await putOciImmutableObject({objectKey:'canonical',data:bytes});
 expect(mocks.put).toHaveBeenCalledWith(expect.objectContaining({ifNoneMatch:'*',opcMeta:{sha256:hash}}));
});
it('bounds the stream and requests the exact inspected object version',async()=>{
 mocks.head.mockResolvedValue({contentLength:3,eTag:'version'});
 const stream=Readable.from([Buffer.from('too large')]);mocks.get.mockResolvedValue({value:stream});
 await expect(readOciUploadObject('stage',3)).rejects.toThrow('upload_size_mismatch');
 expect(mocks.get).toHaveBeenCalledWith(expect.objectContaining({ifMatch:'version'}));expect(stream.destroyed).toBe(true);
});
it("joins multiple chunks exactly and discards truncated reads", async () => {
  mocks.head.mockResolvedValue({ contentLength: bytes.length, eTag: "version" });
  mocks.get.mockResolvedValueOnce({ value: Readable.from([bytes.subarray(0, 3), bytes.subarray(3)]) });
  expect(await readOciUploadObject("stage", bytes.length)).toEqual(bytes);
  mocks.get.mockResolvedValueOnce({ value: Readable.from([bytes.subarray(0, 3)]) });
  await expect(readOciUploadObject("stage", bytes.length)).rejects.toThrow("upload_size_mismatch");
});
