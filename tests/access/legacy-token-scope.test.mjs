import { createHash } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { getInvitePresentationByToken } from '@/lib/invite/store';
import { getPasswordResetPresentationByToken } from '@/lib/auth/password-reset';
import { getTableRecords } from '@/lib/data/runtime';
vi.mock('@/lib/data/runtime', () => ({ getTableRecords: vi.fn() }));
vi.mock('@/lib/auth/local-users', () => ({}));
vi.mock('@/lib/family-group/context', () => ({}));
vi.mock('@/lib/oci/tables', () => ({}));
vi.mock('@/lib/security/password', () => ({}));
vi.mock('@/lib/google/gmail', () => ({}));
it.each([
  ['invite', getInvitePresentationByToken],
  ['password reset', getPasswordResetPresentationByToken],
])('does not accept a Famailink %s token through legacy EFL', async (_kind, read) => {
  getTableRecords.mockResolvedValue([{ data: {
    token_hash: createHash('sha256').update('secret-token').digest('hex'),
    family_group_key: 'famailink', status: 'pending',
    expires_at: new Date(Date.now() + 3600000).toISOString(),
  } }]);
  expect(await read('secret-token')).toBeNull();
});
