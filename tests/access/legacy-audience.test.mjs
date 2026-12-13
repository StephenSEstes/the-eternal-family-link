import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fixtureDb } from "../../famailink/tests/sqlite-fixture.mjs";
import { legacyMediaAudienceSql } from "@/lib/media/legacy-access";
import { assertOciLegacyMediaReadable } from "@/lib/oci/tables";
const mocks = vi.hoisted(() => ({ getConnection: vi.fn() }));
vi.mock('oracledb', () => ({ default: { createPool: vi.fn(async () => mocks), OUT_FORMAT_OBJECT: 1 } }));
let fixture;
beforeEach(() => {
  fixture = fixtureDb();
  fixture.db.exec(`CREATE TABLE media_assets(file_id TEXT, original_object_key TEXT, thumbnail_object_key TEXT);
    CREATE TABLE share_posts(file_id TEXT, family_group_key TEXT, post_status TEXT);
    INSERT INTO media_assets VALUES ('private','archive/source.jpg','archive/thumb.jpg'),
      ('orphan','prefix/famailink/share/orphan.jpg','thumb.jpg'),('ordinary','archive/family.jpg','archive/family-thumb.jpg');
    INSERT INTO share_posts VALUES ('private','famailink-person','deleted');`);
  mocks.getConnection.mockResolvedValue({ ...fixture.connection, close: async () => {} });
});
afterEach(() => fixture.db.close());
it('excludes source-linked and orphan private photos from legacy listings even after deletion', async () => {
  const result = await fixture.connection.execute(`SELECT a.file_id FROM media_assets a WHERE ${legacyMediaAudienceSql()}`);
  expect(result.rows).toEqual([{ FILE_ID: 'ordinary' }]);
});
it('rejects original, thumbnail, and file IDs regardless of person tags', async () => {
  await expect(assertOciLegacyMediaReadable({ fileId: 'private' })).rejects.toThrow('not available');
  await expect(assertOciLegacyMediaReadable({ objectKey: 'archive/source.jpg' })).rejects.toThrow('not available');
  await expect(assertOciLegacyMediaReadable({ objectKey: 'archive/thumb.jpg' })).rejects.toThrow('not available');
  await expect(assertOciLegacyMediaReadable({ objectKey: 'prefix/famailink/share/unregistered.jpg' })).rejects.toThrow('not available');
  await expect(assertOciLegacyMediaReadable({ fileId: 'ordinary' })).resolves.toBeUndefined();
});
it('denies a private source even if its asset row is absent', async () => {
  fixture.db.exec("DELETE FROM media_assets WHERE file_id='private'");
  await expect(assertOciLegacyMediaReadable({ fileId: 'private' })).rejects.toThrow('not available');
});
it('fails closed when the shared registry is unavailable', async () => {
  fixture.db.exec('DROP TABLE share_posts');
  await expect(assertOciLegacyMediaReadable({ fileId: 'ordinary' })).rejects.toThrow();
});
