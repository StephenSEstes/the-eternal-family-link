import {afterEach,beforeEach,expect,it} from 'vitest';
import {fixtureDb} from './sqlite-fixture.mjs';
import {lockUploadPublication} from '@/lib/conversations/upload-publication';
let fixture;const input={fileId:'f',circleId:'g',conversationId:'t',personId:'alice'};
beforeEach(()=>{fixture=fixtureDb();fixture.db.exec("CREATE TABLE media_assets(file_id TEXT PRIMARY KEY); CREATE TABLE share_posts(post_id TEXT, file_id TEXT, thread_id TEXT, conversation_id TEXT, author_person_id TEXT, post_status TEXT); INSERT INTO media_assets VALUES ('f');");});
afterEach(()=>fixture.db.close());
it('allows initial publication and returns the existing post on replay',async()=>{
 expect(await lockUploadPublication(fixture.connection,input,{})).toBe('');
 fixture.db.exec("INSERT INTO share_posts VALUES ('p','f','g','t','alice','active')");
 expect(await lockUploadPublication(fixture.connection,input,{})).toBe('p');
});
it('rejects missing assets, cross-scope posts and deleted post resurrection',async()=>{
 await expect(lockUploadPublication(fixture.connection,{...input,fileId:'missing'},{})).rejects.toThrow('upload_asset_missing');
 fixture.db.exec("INSERT INTO share_posts VALUES ('p','f','g','t','alice','active')");
 await expect(lockUploadPublication(fixture.connection,{...input,personId:'bob'},{})).rejects.toThrow('upload_scope_mismatch');
 fixture.db.exec("UPDATE share_posts SET post_status='deleted'");
 await expect(lockUploadPublication(fixture.connection,input,{})).rejects.toThrow('upload_post_removed');
});
