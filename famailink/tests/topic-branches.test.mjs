import {readFileSync} from "node:fs";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {fixtureDb} from "./sqlite-fixture.mjs";
import {changeTopic} from "@/lib/conversations/branches";
import {withConnection} from "@/lib/oci/client";
vi.mock("@/lib/oci/client",()=>({withConnection:vi.fn()}));
let db;
const call=(body,id="parent")=>changeTopic("a","g",id,{viewer:"a",recipients:["a","b","c"],...body});
const branch={action:"branch",post:"boat",original:"Lake. Tooth!",title:"First tooth",start:6,end:12,
  posts:["message"],replies:["r1","r3"]};
beforeEach(()=>{
  const fx=fixtureDb();db=fx.db;
  for(const file of ["navigation-baseline","share-branches"])
    db.exec(readFileSync(new URL("../migrations/2026-12-28-"+file+".sql",import.meta.url),"utf8"));
  db.function("SYS_GUID",()=>crypto.randomUUID());
  db.function("RAWTOHEX",value=>value);
  db.exec(`CREATE TABLE dual (x);INSERT INTO dual VALUES(1);
    CREATE TABLE people(person_id,display_name);
    CREATE TABLE famailink_person_blocks(blocker_person_id,blocked_person_id);
    INSERT INTO people VALUES('a','Alex'),('b','Jamie'),('c','Sam');
    INSERT INTO share_threads(thread_id,family_group_key,audience_key,thread_status,audience_type,audience_label)
      VALUES('g','famailink-person','g','active','person_group','Family');
    INSERT INTO share_thread_members(thread_member_id,thread_id,family_group_key,person_id,is_active)
      SELECT person_id,'g','famailink-person',person_id,'TRUE' FROM people;
    INSERT INTO share_conversations(conversation_id,thread_id,family_group_key,title,conversation_kind,conversation_status)
      VALUES('parent','g','famailink-person','Weekend news','topic','active');
    INSERT INTO share_conversation_members(conversation_member_id,thread_id,conversation_id,family_group_key,person_id,is_active)
      SELECT person_id,'g','parent','famailink-person',person_id,'TRUE' FROM people;
    INSERT INTO share_posts(post_id,thread_id,conversation_id,family_group_key,caption_text,author_person_id)
      VALUES ('boat','g','parent','famailink-person','Lake. Tooth!','b'),('message','g','parent','famailink-person','Wonderful','c');
    INSERT INTO share_post_comments(comment_id,post_id,thread_id,family_group_key,author_person_id,comment_text)
      VALUES ('r1','boat','g','famailink-person','c','Photo?'),('r2','boat','g','famailink-person','a','When do we launch?'),
        ('r3','boat','g','famailink-person','b','So grown up!');`);
  withConnection.mockImplementation(fn=>{db.exec("BEGIN");return fn(fx.connection);});
});
afterEach(()=>db.close());
it("preserves attribution and closes a branch only after counting later messages",async()=>{
  const {topic}=await call(branch);
  expect(db.prepare("SELECT comment_id FROM share_branch_replies ORDER BY comment_id").all().map(r=>r.comment_id)).toEqual(["r1","r3"]);
  expect(db.prepare("SELECT passage_start FROM share_topic_branches").get().passage_start).toBe(6);
  const old=await call({action:"preview"},topic);
  expect(old.total).toBe(3);
  db.prepare("INSERT INTO share_posts(post_id,thread_id,conversation_id,family_group_key,caption_text,author_person_id) VALUES('later','g',?,'famailink-person','One more','a')").run(topic);
  await expect(call({action:"undo",...old},topic)).rejects.toThrow();
  const current=await call({action:"preview"},topic);
  expect(current.total).toBe(4);
  await call({action:"undo",...current},topic);
  expect(db.prepare("SELECT * FROM share_branch_replies").all()).toHaveLength(0);
  expect(db.prepare("SELECT * FROM share_posts WHERE conversation_id='parent'").all()).toHaveLength(3);
  expect(db.prepare("SELECT * FROM share_post_comments WHERE post_id='boat' AND author_person_id='c'").get().comment_id).toBe("r1");
  await expect(call({action:"undo",...current},topic)).rejects.toThrow();
});
it("denies audience changes, foreign IDs, mismatched viewers, stale passages and other authors’ edits",async()=>{
  for(const invalid of [{viewer:"c"},{recipients:["a","b"]},{posts:["unknown"]},{original:"old"},{end:18},{replies:["r1","foreign"]}]){
    await expect(call({...branch,...invalid})).rejects.toThrow();
  }
  expect(db.prepare("SELECT * FROM share_conversations").all()).toHaveLength(1);
  await expect(call({...branch,action:"edit",text:"changed"})).rejects.toThrow();
  await call({action:"edit",post:"boat",comment:"r2",original:"When do we launch?",text:"When?"});
  expect(db.prepare("SELECT comment_text FROM share_post_comments WHERE comment_id='r2'").get().comment_text).toBe("When?");
  db.exec("UPDATE share_conversations SET conversation_kind='direct'");
  await expect(call(branch)).rejects.toThrow();
});
