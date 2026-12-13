import "server-only";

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
