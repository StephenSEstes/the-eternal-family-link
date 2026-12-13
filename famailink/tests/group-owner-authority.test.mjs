import { expect, it, vi } from 'vitest';
import { deleteConversationCircle } from '@/lib/conversations/store';
import { withConnection } from '@/lib/oci/client';
vi.mock('@/lib/oci/client', () => ({ withConnection: vi.fn() }));
it('does not let an old owner role override the current group owner when archiving', async () => {
  const execute = vi.fn(async (sql) => ({ rows: sql.includes('AS viewer_role')
    ? [{ THREAD_ID: 'group', OWNER_PERSON_ID: 'new-owner', VIEWER_ROLE: 'owner' }] : [] }));
  withConnection.mockImplementation((fn) => fn({ execute, commit: vi.fn(), rollback: vi.fn() }));
  await expect(deleteConversationCircle({ actor: { personId: 'former-owner' }, circleId: 'group' })).rejects.toThrow('group_delete_requires_owner');
  expect(execute.mock.calls.some(([sql]) => sql.includes('SET thread_status'))).toBe(false);
});
