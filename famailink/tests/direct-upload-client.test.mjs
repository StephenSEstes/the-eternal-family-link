import {beforeEach,afterEach,expect,it,vi} from 'vitest';
import {sendDirectUpload} from '@/lib/media/direct-upload.client';
let requests,puts,job,failFinalize,progress;
beforeEach(()=>{
 requests=[];puts=[];job=null;failFinalize=false;progress=vi.fn();
 vi.stubGlobal('XMLHttpRequest',class{upload={};open(method,url){this.url=url;}setRequestHeader(){}send(file){puts.push(file);this.upload.onprogress({lengthComputable:true,loaded:file.size,total:file.size});this.status=200;this.onload();}});
 vi.stubGlobal('fetch',vi.fn(async(url,opts)=>{const body=JSON.parse(opts.body);requests.push(body);if(body.action==='prepare')return{ok:true,json:async()=>({ticket:'signed',uploadUrl:'https://storage.test/object'})};if(failFinalize)throw Error('Connection lost');return{ok:true,json:async()=>({post:{postId:'p'}})};}));
});
afterEach(()=>vi.unstubAllGlobals());
const file=new File([new Uint8Array(13*1024*1024)],'large.jpg',{type:'image/jpeg'});
const input=()=>({file,caption:'Photo',url:'/upload/direct',job,onPrepared:j=>{job=j;},onProgress:progress});
it('sends bytes to storage and only metadata/ticket to the application, with progress',async()=>{
 expect((await sendDirectUpload(input())).post.postId).toBe('p');
 expect(puts).toEqual([file]);expect(requests.map(x=>x.action)).toEqual(['prepare','finalize']);
 expect(JSON.stringify(requests).length).toBeLessThan(1000);
 expect(progress).toHaveBeenCalledWith('Uploading attachment… 100%');
});
it('retains the prepared ticket and retries finalization after a lost response without uploading again',async()=>{
 failFinalize=true;await expect(sendDirectUpload(input())).rejects.toThrow('could not be confirmed');expect(job.ticket).toBe('signed');
 failFinalize=false;await sendDirectUpload(input());
 expect(puts).toHaveLength(1);expect(requests.filter(x=>x.action==='prepare')).toHaveLength(1);
});
