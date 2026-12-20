import "server-only";
import { createHash } from "node:crypto";
import { Readable } from "node:stream";

import { models as ObjectStorageModels, ObjectStorageClient } from "oci-objectstorage";
import { getOciAuthenticationProvider } from "@/lib/oci/auth";

type OciObjectConfig = {
  region: string;
  namespace: string;
  bucketName: string;
};

type PutObjectInput = {
  objectKey: string;
  data: Buffer | Uint8Array;
  mimeType?: string;
};

let cachedClient: ObjectStorageClient | null = null;
let cachedConfigKey = "";

function readOptionalEnv(name: string) {
  const value = String(process.env[name] ?? "").trim();
  return value || "";
}

function buildObjectStorageEndpoint(region: string) {
  return `https://objectstorage.${region}.oraclecloud.com`;
}

function readConfig(): OciObjectConfig | null {
  const region = readOptionalEnv("OCI_REGION");
  const namespace = readOptionalEnv("OCI_OBJECT_NAMESPACE");
  const bucketName = readOptionalEnv("OCI_OBJECT_BUCKET");
  if (!region || !namespace || !bucketName) {
    return null;
  }
  return { region, namespace, bucketName };
}

function getClient(config: OciObjectConfig) {
  const auth = getOciAuthenticationProvider();
  const cacheKey = `${config.region}|${config.namespace}|${config.bucketName}|${auth.cacheKey}`;
  if (cachedClient && cachedConfigKey === cacheKey) {
    return cachedClient;
  }
  const client = new ObjectStorageClient({ authenticationDetailsProvider: auth.provider });
  client.endpoint = buildObjectStorageEndpoint(config.region);
  cachedClient = client;
  cachedConfigKey = cacheKey;
  return client;
}

export function isOciObjectStorageConfigured() {
  return readConfig() != null;
}

export function getOciObjectStorageLocation() {
  const config = readConfig();
  if (!config) {
    return null;
  }
  return {
    region: config.region,
    namespace: config.namespace,
    bucketName: config.bucketName,
    objectPrefix: readOptionalEnv("OCI_OBJECT_MEDIA_PREFIX") || "efl-media",
  };
}

// Payloads carry only an application URL. Authorization runs again when the URL is requested.
export function mediaObjectUrl(objectKey: string) {
  const key = String(objectKey ?? "").trim();
  return key ? `/api/media/object?key=${encodeURIComponent(key)}` : "";
}

export async function getOciDirectObjectUrlFactory() {
  return mediaObjectUrl;
}

// Call only after checking current access to the canonical asset.
export async function createOciObjectReadUrl(objectKey: string): Promise<string> {
  const config = readConfig();
  const key = String(objectKey ?? "").trim();
  if (!config || !key) throw new Error("media_storage_unavailable");
  const response = await getClient(config).createPreauthenticatedRequest({
    namespaceName: config.namespace,
    bucketName: config.bucketName,
    createPreauthenticatedRequestDetails: {
      name: `famailink-object-read-${Date.now()}`,
      accessType: ObjectStorageModels.CreatePreauthenticatedRequestDetails.AccessType.ObjectRead,
      objectName: key,
      timeExpires: new Date(Date.now() + 60_000),
    },
  });
  const accessUri = response.preauthenticatedRequest?.accessUri;
  if (!accessUri || !accessUri.startsWith("/")) throw new Error("media_url_unavailable");
  return `${buildObjectStorageEndpoint(config.region)}${accessUri}`;
}

export async function putOciObjectByKey(input: PutObjectInput): Promise<void> {
  const config = readConfig();
  if (!config) {
    throw new Error("OCI object storage is not configured for runtime writes.");
  }
  const key = String(input.objectKey ?? "").trim();
  if (!key) {
    throw new Error("Object key is required.");
  }
  const bytes = Buffer.isBuffer(input.data) ? input.data : Buffer.from(input.data);
  const client = getClient(config);
  await client.putObject({
    namespaceName: config.namespace,
    bucketName: config.bucketName,
    objectName: key,
    putObjectBody: bytes,
    contentType: String(input.mimeType ?? "").trim() || "application/octet-stream",
    contentLength: bytes.length,
  });
}

function uploadStorage() {
  const config = readConfig();
  if (!config) throw new Error("storage_not_configured");
  return { client: getClient(config), namespaceName: config.namespace, bucketName: config.bucketName, region: config.region };
}

function statusCode(error: unknown) {
  return (error as { statusCode?: number })?.statusCode;
}

export async function createOciStagingUpload(objectKey: string) {
  if (!objectKey.includes("/famailink/share/staging/")) throw new Error("invalid_staging_key");
  const { client, region, ...location } = uploadStorage();
  const expiresAt = new Date(Date.now() + 10 * 60_000);
  const response = await client.createPreauthenticatedRequest({ ...location,
    createPreauthenticatedRequestDetails: {
      name: `famailink-upload-${Date.now()}`, objectName: objectKey,
      accessType: ObjectStorageModels.CreatePreauthenticatedRequestDetails.AccessType.ObjectWrite,
      timeExpires: expiresAt,
    },
  });
  const grant = response.preauthenticatedRequest;
  if (!grant?.id || !grant.accessUri?.startsWith("/")) throw new Error("upload_grant_unavailable");
  return { grantId: grant.id, uploadUrl: `${buildObjectStorageEndpoint(region)}${grant.accessUri}`, expiresAt: expiresAt.toISOString() };
}

export async function revokeOciStagingUpload(grantId: string) {
  const { client, namespaceName, bucketName } = uploadStorage();
  try { await client.deletePreauthenticatedRequest({ namespaceName, bucketName, parId: grantId }); }
  catch (error) { if (statusCode(error) !== 404) throw error; }
}

export async function readOciUploadObject(objectKey: string, expectedSize: number): Promise<Buffer | null> {
  const { client, namespaceName, bucketName } = uploadStorage();
  const request = { namespaceName, bucketName, objectName: objectKey };
  let head;
  try { head = await client.headObject(request); }
  catch (error) { if (statusCode(error) === 404) return null; throw error; }
  if (head.contentLength !== expectedSize) throw new Error("upload_size_mismatch");
  const response = await client.getObject({ ...request, ifMatch: head.eTag });
  const stream = response.value instanceof Readable ? response.value : Readable.fromWeb(response.value as import("node:stream/web").ReadableStream);
  const data = Buffer.allocUnsafe(expectedSize);
  let size = 0;
  try {
    for await (const chunk of stream) {
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      if (size + bytes.length > expectedSize) throw new Error("upload_size_mismatch");
      bytes.copy(data, size);
      size += bytes.length;
    }
  } finally { stream.destroy(); }
  if (size !== expectedSize) throw new Error("upload_size_mismatch");
  return data;
}

export async function putOciImmutableObject(input: PutObjectInput) {
  const { client, namespaceName, bucketName } = uploadStorage();
  const bytes = Buffer.isBuffer(input.data) ? input.data : Buffer.from(input.data);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  async function existingMatches() {
    let head;
    try { head = await client.headObject({ namespaceName, bucketName, objectName: input.objectKey }); }
    catch (error) { if (statusCode(error) === 404) return false; throw error; }
    // These keys have never had client write grants: metadata is written by this helper.
    if (head.contentLength !== bytes.length || head.opcMeta?.["opc-meta-sha256"] !== sha256) throw new Error("upload_object_conflict");
    return true;
  }
  if (await existingMatches()) return;
  try {
    await client.putObject({ namespaceName, bucketName, objectName: input.objectKey,
      putObjectBody: bytes, contentLength: bytes.length, contentType: input.mimeType, ifNoneMatch: "*", opcMeta: { sha256 } });
  } catch (error) {
    if (statusCode(error) !== 412) throw error;
    if (!await existingMatches()) throw new Error("upload_object_conflict");
  }
}

export async function deleteOciStagingObject(objectKey: string) {
  if (!objectKey.includes("/famailink/share/staging/")) throw new Error("invalid_staging_key");
  const { client, namespaceName, bucketName } = uploadStorage();
  try { await client.deleteObject({ namespaceName, bucketName, objectName: objectKey }); }
  catch (error) { if (statusCode(error) !== 404) throw error; }
}
