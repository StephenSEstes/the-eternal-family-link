import { expect, it, vi } from "vitest";
import { createOciObjectReadUrl, getOciDirectObjectUrlFactory } from "@/lib/oci/object-storage";
const { createPar } = vi.hoisted(() => ({ createPar: vi.fn(async () => ({ preauthenticatedRequest: { accessUri: "/p/token/n/namespace/b/bucket/o/photo.jpg" } })) }));
vi.mock("@/lib/oci/auth", () => ({ getOciAuthenticationProvider: () => ({ provider: {}, cacheKey: "test" }) }));
vi.mock("oci-objectstorage", () => ({
  models: { CreatePreauthenticatedRequestDetails: { AccessType: { ObjectRead: "ObjectRead" } } },
  ObjectStorageClient: class { createPreauthenticatedRequest = createPar; },
}));
it("issues only a 60-second single-object grant and ignores public/bucket-wide delivery settings", async () => {
  process.env.OCI_REGION = "us-test-1";
  process.env.OCI_OBJECT_NAMESPACE = "namespace";
  process.env.OCI_OBJECT_BUCKET = "bucket";
  process.env.OCI_OBJECT_PUBLIC_BASE_URL = "https://public.test";
  process.env.OCI_OBJECT_DIRECT_URL_TTL_SECONDS = "604800";
  const factory = await getOciDirectObjectUrlFactory();
  expect(factory("photo.jpg")).toBe("/api/media/object?key=photo.jpg");
  expect(createPar).not.toHaveBeenCalled();
  const before = Date.now();
  expect(await createOciObjectReadUrl("photo.jpg")).toBe("https://objectstorage.us-test-1.oraclecloud.com/p/token/n/namespace/b/bucket/o/photo.jpg");
  const grant = createPar.mock.calls[0][0].createPreauthenticatedRequestDetails;
  expect(grant.accessType).toBe("ObjectRead");
  expect(grant.objectName).toBe("photo.jpg");
  expect(grant.timeExpires.getTime() - before).toBeGreaterThanOrEqual(60_000);
  expect(grant.timeExpires.getTime() - Date.now()).toBeLessThanOrEqual(60_000);
});
