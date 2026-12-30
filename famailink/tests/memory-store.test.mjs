import { DatabaseSync } from "node:sqlite";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { landmarkReplies, loadMemory, memorySource, referencePhotos } from "@/lib/media/memories.server";
vi.mock("@/lib/oci/object-storage",()=>({mediaObjectUrl:()=>"/private"}));
vi.mock("@/lib/access/blocks",()=>({listBlockedPersonIds:async()=>[]}));
vi.mock("@/lib/family/store",()=>({
  listPeopleLite:async()=>[],listRelationshipsLite:async()=>[],
  buildFamilyGraph:()=>({peopleById:new Map()}),computeTreeHitsForViewer:()=>new Map()
}));
import { withConnection } from "@/lib/oci/client";
vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
let db;
beforeEach(() => {
  db = new DatabaseSync(":memory:");
  db.function("nvl", (a, b) => a ?? b);
  db.exec(`CREATE TABLE share_posts(post_id,thread_id,conversation_id,file_id,family_group_key,post_status,created_at);
    CREATE TABLE media_assets(file_id,media_id,label,description,file_name,photo_date,original_object_key,file_size_bytes,media_kind);
    CREATE TABLE share_threads(thread_id,family_group_key,audience_type,thread_status,audience_label);
    CREATE TABLE share_conversations(conversation_id,thread_id,conversation_status,title);
    CREATE TABLE share_thread_members(thread_id,person_id,is_active,group_display_name);
    CREATE TABLE share_conversation_members(thread_id,conversation_id,person_id,is_active);
    CREATE TABLE famailink_photo_reviews(file_id,date_precision,date_source,revision);
    CREATE TABLE famailink_photo_faces(file_id,person_id,center_x,center_y,face_width,face_height,face_record);
    CREATE TABLE media_links(media_id,entity_type,entity_id,family_group_key,usage_type);
    INSERT INTO share_threads VALUES('g','famailink-person','person_group','active','Family');
    INSERT INTO share_conversations VALUES('c','g','active','Lake');
    INSERT INTO share_thread_members VALUES('g','me','TRUE',NULL);
    INSERT INTO share_conversation_members VALUES('g','c','me','TRUE');
    INSERT INTO share_posts VALUES('p','g','c','f','famailink-person','active',2),('old','g','c','old','famailink-person','active',1);
    INSERT INTO media_assets VALUES('f','m','Title',NULL,'img.jpg',NULL,'private',888,'image'),('old','o','Earlier',NULL,'pic.jpg',NULL,'older',555,'image');
    INSERT INTO famailink_photo_reviews VALUES('old','unknown','unknown',1);
    ALTER TABLE share_posts ADD author_display_name;
    ALTER TABLE share_posts ADD caption_text;
    ALTER TABLE famailink_photo_reviews ADD details_json;
    CREATE TABLE share_post_comments(post_id,author_display_name,comment_text,comment_status,created_at);
    CREATE TABLE people(person_id,display_name,first_name,last_name);
    INSERT INTO famailink_photo_faces VALUES('old','relative',.5,.6,.1,.1,NULL);
    INSERT INTO media_links VALUES('o','person','relative','famailink-person','media');`);
  withConnection.mockImplementation((fn) =>
    fn({
      execute: async (sql, binds) => ({
        rows: db
          .prepare(sql.replace(/FETCH FIRST (\d+) ROWS ONLY/g, "LIMIT $1"))
          .all(binds)
          .map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k.toUpperCase(), v]))),
      }),
    }),
  );
});
afterEach(() => db.close());
it("loads a legacy review and returns only the current post's clues alongside saved details",async()=>{
  const prior=await memorySource("me","old","old");
  expect((await loadMemory("me",prior)).review.details).toBeUndefined();
  const details={landmark:"Radcliffe Camera",location:"Oxford, England",camera:"iPhone",photographer:"",
    evidence:{landmark:"landmark",location:"gps",camera:"camera"}};
  db.prepare("INSERT INTO famailink_photo_reviews VALUES('f','unknown','unknown',1,?)").run(JSON.stringify(details));
  db.exec("UPDATE share_posts SET caption_text='Only this caption',author_display_name='Amy' WHERE post_id='p'");
  db.exec("INSERT INTO share_post_comments VALUES('old','Sam','Other photo','active',1),('p','Amy','Walking','active',1)");
  const current=await memorySource("me","f","p");
  const result=await loadMemory("me",current);
  expect(result).toMatchObject({contributor:"Amy",caption:"Only this caption",review:{details,revision:1}});
  expect(result.replies).toEqual([{author:"Amy",text:"Walking"}]);
  db.exec("INSERT INTO share_post_comments VALUES('p','Amy','Hidden place','deleted',2)");
  expect(await landmarkReplies(current)).toEqual(["Walking"]);
  expect(current.HAS_FACES).toBe(0);
  expect(prior.HAS_FACES).toBe(1);
});
it("links the exact source, skips reviewed photos on Home and never looks through a removed link", async () => {
  const source = await memorySource("me", "", "");
  expect(source.FILE_ID).toBe("f");
  expect(await memorySource("me", "f", "old")).toBeUndefined();
  expect(await memorySource("relative", "old", "old")).toBeUndefined();
  expect(await referencePhotos("me", source)).toHaveLength(1);
  db.exec("DELETE FROM media_links; DELETE FROM share_posts WHERE post_id='p'");
  expect(await referencePhotos("me", source)).toHaveLength(0);
  expect(await memorySource("me", "", "")).toBeUndefined();
  expect(await memorySource("me", "old", "old")).toBeTruthy();
});
it.each([
  "UPDATE share_threads SET thread_status='archived'",
  "UPDATE share_conversations SET conversation_status='archived'",
  "UPDATE share_thread_members SET is_active='FALSE'",
  "UPDATE share_conversation_members SET is_active='FALSE'",
  "UPDATE share_posts SET post_status='deleted'",
])("denies analysis and references after %s", async (sql) => {
  const row = await memorySource("me", "f", "p");
  db.exec(sql);
  expect(await memorySource("me", "f", "p")).toBeUndefined();
  expect(await referencePhotos("me", row)).toEqual([]);
});
