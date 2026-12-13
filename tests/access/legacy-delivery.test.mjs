import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getOciDirectObjectUrlFactory, getOciObjectContentByKey } from "@/lib/oci/object-storage";
import { resolvePhotoContentAcrossFamilies } from "@/lib/google/photo-resolver";
import { assertOciLegacyMediaReadable, getOciMediaAssetByFileId } from "@/lib/oci/tables";
import { getPhotoContent } from "@/lib/google/drive";
const mocks = vi.hoisted(() => ({ getObject: vi.fn(async () => ({ value: Buffer.from('image'), contentType: 'image/jpeg' })) }));
vi.mock("@/lib/oci/auth", () => ({ getOciAuthenticationProvider: () => ({ cacheKey: 'test', provider: {} }) }));
vi.mock("oci-objectstorage", () => ({ ObjectStorageClient: class { getObject = mocks.getObject; } }));
vi.mock("@/lib/oci/tables", () => ({
  assertOciLegacyMediaReadable: vi.fn(),
  getOciMediaAssetByFileId: vi.fn(), updateOciMediaAssetThumbnailObjectKey: vi.fn(),
}));
vi.mock("@/lib/google/drive", () => ({ getPhotoContent: vi.fn(async () => ({ data: new ArrayBuffer(1), mimeType: 'image/jpeg' })) }));
vi.mock("@/lib/data/runtime", () => ({ getTableRecords: vi.fn(async () => []), getTenantConfig: vi.fn(async () => ({ photosFolderId: 'folder' })) }));
vi.mock("@/lib/media/thumbnail.server", () => ({ createImageThumbnailVariant: vi.fn(async () => null) }));
beforeEach(() => {
  vi.stubEnv('OCI_REGION', 'test'); vi.stubEnv('OCI_OBJECT_NAMESPACE', 'test'); vi.stubEnv('OCI_OBJECT_BUCKET', 'test');
  assertOciLegacyMediaReadable.mockResolvedValue(undefined);
  getOciMediaAssetByFileId.mockResolvedValue({ originalObjectKey: 'archive/original.jpg', thumbnailObjectKey: 'archive/thumb.jpg', mimeType: 'image/jpeg' });
});
afterEach(() => vi.unstubAllEnvs());
it('never returns a public-base URL even when the legacy setting is enabled', async () => {
  vi.stubEnv('OCI_OBJECT_PUBLIC_BASE_URL', 'https://example.invalid/public');
  expect(await getOciDirectObjectUrlFactory()).toBeNull();
});
it('rechecks private-file exclusion before cached keys or Drive fallback', async () => {
  await resolvePhotoContentAcrossFamilies('file', 'family');
  mocks.getObject.mockClear();
  assertOciLegacyMediaReadable.mockRejectedValue(new Error('Media not available in EFL.'));
  await expect(resolvePhotoContentAcrossFamilies('file', 'family')).rejects.toThrow('not available');
  expect(mocks.getObject).not.toHaveBeenCalled(); expect(getPhotoContent).not.toHaveBeenCalled();
});
it('rejects a private object key before making an OCI read', async () => {
  assertOciLegacyMediaReadable.mockRejectedValue(new Error('Media not available in EFL.'));
  await expect(getOciObjectContentByKey('archive/private.jpg')).rejects.toThrow('not available');
  expect(mocks.getObject).not.toHaveBeenCalled();
});
it('keeps ordinary EFL image delivery working', async () => {
  expect((await resolvePhotoContentAcrossFamilies('ordinary', 'family')).mimeType).toBe('image/jpeg');
  expect(mocks.getObject).toHaveBeenCalledWith(expect.objectContaining({ objectName: 'archive/original.jpg' }));
});
