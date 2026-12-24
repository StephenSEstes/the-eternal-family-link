import { DatabaseSync } from "node:sqlite";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { memorySource, referencePhotos } from "@/lib/media/memories.server";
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
    CREATE TABLE famailink_photo_faces(file_id,person_id,center_x,center_y,face_width,face_height);
    CREATE TABLE media_links(media_id,entity_type,entity_id,family_group_key,usage_type);
    INSERT INTO share_threads VALUES('g','famailink-person','person_group','active','Family');
    INSERT INTO share_conversations VALUES('c','g','active','Lake');
    INSERT INTO share_thread_members VALUES('g','me','TRUE',NULL);
    INSERT INTO share_conversation_members VALUES('g','c','me','TRUE');
    INSERT INTO share_posts VALUES('p','g','c','f','famailink-person','active',2),('old','g','c','old','famailink-person','active',1);
    INSERT INTO media_assets VALUES('f','m','Title',NULL,'img.jpg',NULL,'private',888,'image'),('old','o','Earlier',NULL,'pic.jpg',NULL,'older',555,'image');
    INSERT INTO famailink_photo_reviews VALUES('old','unknown','unknown',1);
    INSERT INTO famailink_photo_faces VALUES('old','relative',.5,.6,.1,.1);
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
