import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fixtureDb } from './sqlite-fixture.mjs';
import { listBlockedPersonIds, setPersonBlock } from '@/lib/access/blocks';
import { listConversationNotificationRecipients } from '@/lib/conversations/store';
import { withConnection } from '@/lib/oci/client';
vi.mock('@/lib/oci/client', () => ({ withConnection: vi.fn() }));
let fixture;
const recipients = () => listConversationNotificationRecipients({ circleId: 'group', conversationId: 'topic', actorPersonId: 'alice' });
beforeEach(() => {
  fixture = fixtureDb();
  fixture.db.exec(`CREATE TABLE people(person_id TEXT);
    CREATE TABLE famailink_person_blocks(blocker_person_id TEXT, blocked_person_id TEXT, created_at TEXT);
    CREATE TABLE profile_visibility_map(viewer_person_id TEXT, target_person_id TEXT);
    CREATE TABLE share_threads(thread_id TEXT, family_group_key TEXT, thread_status TEXT);
    CREATE TABLE share_conversations(conversation_id TEXT, thread_id TEXT, conversation_status TEXT);
    CREATE TABLE share_thread_members(thread_id TEXT, person_id TEXT, is_active TEXT, muted_until TEXT);
    CREATE TABLE share_conversation_members(conversation_id TEXT, person_id TEXT, is_active TEXT);
    CREATE TABLE user_access(person_id TEXT, is_enabled TEXT, local_access TEXT);
    CREATE TABLE famailink_app_access(person_id TEXT, is_enabled TEXT);
    INSERT INTO people VALUES ('alice'),('bob');
    INSERT INTO share_threads VALUES ('group','famailink-person','active');
    INSERT INTO share_conversations VALUES ('topic','group','active');
    INSERT INTO share_thread_members VALUES ('group','bob','TRUE',NULL);
    INSERT INTO share_conversation_members VALUES ('topic','bob','TRUE');
    INSERT INTO user_access VALUES ('bob','TRUE','TRUE');
    INSERT INTO famailink_app_access VALUES ('bob','TRUE');`);
  withConnection.mockImplementation(async (fn) => {
    fixture.db.exec('BEGIN');
    try { return await fn(fixture.connection); }
    finally { if (fixture.db.isTransaction) fixture.db.exec('ROLLBACK'); }
  });
});
afterEach(() => fixture.db.close());
it.each([['alice','bob'],['bob','alice']])('suppresses notifications for blocks from %s to %s', async (blocker, blocked) => {
  expect(await recipients()).toEqual(['bob']);
  fixture.db.prepare('INSERT INTO famailink_person_blocks VALUES (?, ?, ?)').run(blocker, blocked, 'now');
  expect(await listBlockedPersonIds('alice')).toEqual(['bob']);
  expect(await listBlockedPersonIds('bob')).toEqual(['alice']);
  expect(await recipients()).toEqual([]);
  expect(fixture.db.prepare('SELECT is_active FROM share_thread_members').get().is_active).toBe('TRUE');
});
it('allows only the person who created a block to remove it', async () => {
  fixture.db.exec("INSERT INTO famailink_person_blocks VALUES ('alice','bob','now')");
  await setPersonBlock('bob', 'alice', false);
  expect(await recipients()).toEqual([]);
  await setPersonBlock('alice', 'bob', false);
  expect(await recipients()).toEqual(['bob']);
});
it('rechecks app approval even when shared credentials and group memberships remain active', async () => {
  expect(await recipients()).toEqual(['bob']);
  fixture.db.exec("UPDATE famailink_app_access SET is_enabled='FALSE'");
  expect(await recipients()).toEqual([]);
});
it('honors mute expiry and denies stale topic-only memberships', async () => {
  fixture.db.exec("UPDATE share_thread_members SET muted_until='9999-01-01T00:00:00Z'");
  expect(await recipients()).toEqual([]);
  fixture.db.exec("UPDATE share_thread_members SET muted_until='2000-01-01T00:00:00Z'");
  expect(await recipients()).toEqual(['bob']);
  fixture.db.exec("UPDATE share_thread_members SET is_active='FALSE'");
  expect(await recipients()).toEqual([]);
});
