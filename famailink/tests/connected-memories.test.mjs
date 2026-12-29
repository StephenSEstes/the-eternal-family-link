import { afterEach,beforeEach,expect,it,vi } from "vitest";
import { fixtureDb } from "./sqlite-fixture.mjs";
import { withConnection } from "@/lib/oci/client";
import { memories, latestPhotoReply } from "@/lib/media/history.server";
import { shareSource } from "@/lib/media/history";
vi.mock("@/lib/oci/client",()=>({withConnection:vi.fn()}));
vi.mock("@/lib/oci/object-storage",()=>({mediaObjectUrl:key=>"/api/media/object?key="+key}));
const ref={post:"p",reply:"r"};
const read=(viewer="alex",query="")=>memories(viewer,query,0);
let db;
beforeEach(()=>{
  const fx=fixtureDb();db=fx.db;
  db.exec("CREATE TABLE share_branch_replies(comment_id,conversation_id)");
  db.exec(`CREATE TABLE people(person_id,first_name,last_name,display_name);
    CREATE TABLE famailink_person_blocks(blocker_person_id,blocked_person_id);
    CREATE TABLE share_threads(thread_id,family_group_key,audience_type,thread_status,audience_label);
    CREATE TABLE share_thread_members(thread_id,person_id,group_display_name,is_active,muted_until);
    CREATE TABLE share_conversation_members(thread_id,conversation_id,person_id,is_active);
    CREATE TABLE share_conversations(thread_id,conversation_id,conversation_kind,title,conversation_status,family_group_key);
    CREATE TABLE share_posts(post_id,thread_id,conversation_id,file_id,author_display_name,author_person_id,post_status,caption_text,family_group_key);
    CREATE TABLE share_post_comments(post_id,thread_id,comment_id,author_display_name,author_person_id,comment_text,comment_status,created_at,family_group_key);
    CREATE TABLE media_assets(file_id,original_object_key,thumbnail_object_key,label,media_kind,photo_date);
    CREATE TABLE famailink_photo_reviews(file_id,date_precision,details_json);
    INSERT INTO people(person_id,display_name) VALUES ('alex','Alex'),('rose','Rose'),('emma','Emma'),('outsider','Someone else');
    INSERT INTO share_threads VALUES ('g','famailink-person','person_group','active','Family album');
    INSERT INTO share_thread_members SELECT 'g',person_id,NULL,'TRUE',NULL FROM people WHERE person_id<>'outsider';
    INSERT INTO share_conversation_members SELECT 'g','t',person_id,'TRUE' FROM share_thread_members;
    INSERT INTO share_conversations VALUES ('g','t','topic','Lake','active','famailink-person');
    INSERT INTO share_posts VALUES ('p','g','t','photo','Emma','emma','active','A red boat','famailink-person');
    INSERT INTO share_post_comments VALUES ('p','g','r','Rose','rose','First anniversary','active','2025','famailink-person');
    INSERT INTO media_assets VALUES ('photo','original','thumb','Summer','image','1976');
    INSERT INTO famailink_photo_reviews VALUES ('photo','year','{"location":"Utah"}');`);
  const execute=async(sql,binds)=>fx.connection.execute(sql
    .replace(/ FOR UPDATE OF [\w.,]+/g,"")
    .replaceAll("JSON_VALUE(","json_extract(").replaceAll(" NULL ON ERROR","")
    .replace("OFFSET :skip ROWS FETCH NEXT 13 ROWS ONLY","LIMIT 13 OFFSET :skip"),binds);
  withConnection.mockImplementation(fn=>fn({execute}));
});
afterEach(()=>db.close());
it("finds the exact older answer by phrase, contributor, place and date with no read receipt",async()=>{
  for(let n=0;n<16;n++)db.exec(`INSERT INTO share_post_comments VALUES ('p','g','item${n}','Rose','rose','Another note','active','2026','famailink-person')`);
  expect((await read()).more).toBe(true);
  for(const q of ["anniversary","Utah","1976","Rose","Emma"])expect((await read("alex",q)).items.length).toBeGreaterThan(0);
  const original=(await memories("alex","",0,ref)).items[0];
  expect(original.words).toBe("First anniversary");
  expect(shareSource(original)).toBe("/conversations?circleId=g&conversationId=t&postId=p&commentId=r");
  expect((await memories("alex","",0,{post:"other",reply:"r"})).items).toEqual([]);
  expect((await read("outsider")).items).toEqual([]);
});
it("returns only a minimal reminder and honors mute, blocks and current membership",async()=>{
  expect(await latestPhotoReply("alex")).toEqual({post:"p",reply:"r",by:"Rose",photo:"/api/media/object?key=thumb",excerpt:"First anniversary"});
  db.exec("ALTER TABLE share_posts ADD created_at TEXT;UPDATE share_posts SET created_at='2024'");
  expect(await latestPhotoReply("alex","wrong","2025")).toBeNull();
  expect(await latestPhotoReply("alex","t","2025")).toMatchObject({by:"Rose"});
  expect(await latestPhotoReply("alex","t","2026")).toMatchObject({by:"Rose"});
  expect(await latestPhotoReply("alex","t","2024")).toMatchObject({by:"Emma",excerpt:"A red boat"});
  expect(await latestPhotoReply("outsider","t","2024")).toBeNull();
  expect(await latestPhotoReply("rose")).toBeNull();
  db.exec("UPDATE share_thread_members SET muted_until='9999'");
  expect(await latestPhotoReply("alex")).toBeNull();
});
it.each(["UPDATE share_conversations SET conversation_kind='direct'","UPDATE share_threads SET thread_status='archived'",
 "UPDATE share_posts SET post_status='deleted'","UPDATE share_post_comments SET comment_status='deleted'",
 "UPDATE share_thread_members SET is_active='FALSE' WHERE person_id='alex'",
 "UPDATE share_conversation_members SET is_active='FALSE' WHERE person_id='alex'",
 "INSERT INTO famailink_person_blocks VALUES ('rose','alex')","INSERT INTO famailink_person_blocks VALUES ('alex','emma')",
 "DELETE FROM share_thread_members WHERE person_id='emma'"])("denies search, old links and reminders after %s",async sql=>{
  db.exec(sql);expect((await read()).items).toEqual([]);
  expect((await memories("alex","",0,ref)).items).toEqual([]);
  expect(await latestPhotoReply("alex")).toBeNull();
});
