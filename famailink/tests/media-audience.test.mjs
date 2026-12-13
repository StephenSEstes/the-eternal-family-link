import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fixtureDb } from "./sqlite-fixture.mjs";
import { canReadMediaObject } from "@/lib/media/access";
import { conversationMediaAudienceSql } from "@/lib/media/audience";
import { withConnection } from "@/lib/oci/client";
import { getCurrentViewerAccess } from "@/lib/access/current";
vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
vi.mock("@/lib/access/current", () => ({ getCurrentViewerAccess: vi.fn(async () => ({ visibilityRows: [{ targetPersonId: 'tagged', canMedia: true }] })) }));
let fixture;
beforeEach(() => {
  fixture = fixtureDb();
  fixture.db.exec(`CREATE TABLE media_assets(media_id TEXT, file_id TEXT, original_object_key TEXT, thumbnail_object_key TEXT);
    CREATE TABLE media_links(media_id TEXT, entity_id TEXT, entity_type TEXT, usage_type TEXT);
    CREATE TABLE share_posts(file_id TEXT, conversation_id TEXT, thread_id TEXT, family_group_key TEXT, post_status TEXT);
    CREATE TABLE share_threads(thread_id TEXT, family_group_key TEXT, thread_status TEXT);
    CREATE TABLE share_conversations(conversation_id TEXT, thread_id TEXT, conversation_status TEXT);
    CREATE TABLE share_thread_members(thread_id TEXT, person_id TEXT, is_active TEXT);
    CREATE TABLE share_conversation_members(conversation_id TEXT, person_id TEXT, is_active TEXT);
    INSERT INTO media_assets VALUES ('media','file','prefix/famailink/share/original/photo.jpg','thumb.jpg');
    INSERT INTO media_links VALUES ('media','tagged','person','media');
    INSERT INTO share_posts VALUES ('file','topic','group','famailink-person','active');
    INSERT INTO share_threads VALUES ('group','famailink-person','active');
    INSERT INTO share_conversations VALUES ('topic','group','active');
    INSERT INTO share_thread_members VALUES ('group','member','TRUE');
    INSERT INTO share_conversation_members VALUES ('topic','member','TRUE'),('topic','removed','TRUE');`);
  withConnection.mockImplementation((fn) => fn(fixture.connection));
});
afterEach(() => fixture.db.close());
it("does not let a tag grant access to the tagged person or their profile audience", async () => {
  expect(await canReadMediaObject("tagged", "thumb.jpg")).toBe(false);
  expect(await canReadMediaObject("outsider", "thumb.jpg")).toBe(false);
  expect(getCurrentViewerAccess).not.toHaveBeenCalled();
});
it("allows current members and denies stale topic-only memberships", async () => {
  expect(await canReadMediaObject("member", "thumb.jpg")).toBe(true);
  expect(await canReadMediaObject("removed", "thumb.jpg")).toBe(false);
});
it.each([['share_posts','post_status','deleted'],['share_conversations','conversation_status','archived'],['share_threads','thread_status','archived']])("denies access after %s is withdrawn", async (table, column, value) => {
  fixture.db.exec(`UPDATE ${table} SET ${column}='${value}'`);
  expect(await canReadMediaObject("member", "thumb.jpg")).toBe(false);
});
it("applies the same predicate to profile photo listings, including orphaned uploads", async () => {
  const list = (viewerPersonId) => fixture.connection.execute(`SELECT a.file_id FROM media_assets a WHERE ${conversationMediaAudienceSql()}`, { viewerPersonId });
  expect((await list("tagged")).rows).toEqual([]);
  expect((await list("member")).rows).toHaveLength(1);
  fixture.db.exec("DELETE FROM share_posts");
  expect((await list("member")).rows).toEqual([]);
});
