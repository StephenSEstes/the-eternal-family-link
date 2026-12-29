import type { AlbumPosition } from "./album";
import { DEFAULT_MAX_MEDIA_BYTES } from "./upload";
import { attachmentError } from "./attachment";

export type DirectUploadJob = { ticket: string; uploadUrl: string; expiresAt: string };

const messages: Record<string, string> = {
  import_forbidden: "Your administrator or group access changed. Refresh before importing.",
  reply_unavailable: "The original message is unavailable. Remove the attachment and choose another message.",
  audience_changed: "Group membership changed. Refresh and review the audience again.",
  pilot_exists: "The pilot conversation already exists. Refresh to check its status.",
  invalid_upload_metadata: "This file is empty, unsupported, or larger than the upload limit.",
  invalid_upload_ticket: "This upload no longer matches your account or conversation. Remove the attachment and select it again.",
  upload_ticket_expired: "The upload session expired. Refresh to check whether the file was sent before selecting it again.",
  upload_size_mismatch: "The uploaded file size did not match. Remove the attachment and select it again.",
  upload_checksum_mismatch: "The uploaded file did not pass its integrity check. Remove the attachment and select it again.",
  upload_post_removed: "This post was already deleted. Remove the attachment to start a new post.",
  conversation_not_found: "Your access to this conversation has changed. This upload could not be confirmed.",
  upload_finalize_failed: "The send could not be confirmed. Retry to check this upload.",
  upload_transfer_failed: "Transfer interrupted. Retry to continue.",
};

class UploadError extends Error {
  constructor(readonly code: string) { super(messages[code] || "The upload could not be confirmed. Press Send to retry; your draft is retained."); }
}
async function request<T>(url: string, body: object): Promise<T> {
  let response: Response;
  try { response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin", cache: "no-store", body: JSON.stringify(body) }); }
  catch { throw new UploadError("upload_finalize_failed"); }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new UploadError(result.error);
  return result as T;
}
function putOriginal(file: File, url: string, progress: (message: string) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.timeout = 10 * 60_000;
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) progress(`Uploading attachment… ${Math.round(event.loaded / event.total * 100)}%`);
    };
    xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new UploadError("upload_transfer_failed"));
    xhr.onerror = xhr.ontimeout = xhr.onabort = () => reject(new UploadError("upload_transfer_failed"));
    xhr.send(file);
  });
}

async function fileDigest(file: File, progress: (message: string) => void) {
  if (file.size <= DEFAULT_MAX_MEDIA_BYTES) {
    return new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()));
  }
  // Keep only a small slice resident while hashing a large recording. Yield between slices.
  const { sha256 } = await import("@noble/hashes/sha2.js");
  const hash = sha256.create();
  const step = 1024 * 1024;
  for (let offset = 0; offset < file.size; offset += step) {
    const end = Math.min(offset + step, file.size);
    hash.update(new Uint8Array(await file.slice(offset, end).arrayBuffer()));
    progress(`Preparing video… ${Math.floor(100 * end / file.size)}%`);
  }
  return hash.digest();
}

export async function sendDirectUpload<T>(input: {
  viewer?: string; recipients?: string[];
  importScope?: import("@/lib/whatsapp/transcript").Audience;
  album?: AlbumPosition;
  file: File; caption: string; url: string; job: DirectUploadJob | null; replyToPostId?: string;
  onPrepared: (job: DirectUploadJob) => void; onProgress: (message: string) => void;
}): Promise<T> {
  let job = input.job;
  if (job) {
    input.onProgress("Checking the previous upload…");
    try { return await request<T>(input.url, { action: "finalize", ticket: job.ticket, importScope: input.importScope }); }
    catch (error) { if (!(error instanceof UploadError) || error.code !== "upload_not_received") throw error; }
    // Only replace an expired grant after the server confirms no bytes arrived.
    if (Date.parse(job.expiresAt) <= Date.now()) job = null;
  }
  if (!job) {
    const error = attachmentError(input.file);
    if (error) throw new Error(error);
    input.onProgress("Preparing attachment…");
    const digest = await fileDigest(input.file, input.onProgress);
    const sha256 = Array.from(digest, (value) => value.toString(16).padStart(2, "0")).join("");
    job = await request<DirectUploadJob>(input.url, { action: "prepare", importScope: input.importScope, viewer:input.viewer, recipients:input.recipients, replyToPostId:input.replyToPostId, album: input.album, fileName: input.file.name, mimeType: input.file.type || "application/octet-stream", size: input.file.size, sha256, caption: input.caption });
    if (!job?.ticket || !job.uploadUrl) throw new UploadError("upload_finalize_failed");
    input.onPrepared(job);
  }
  input.onProgress("Uploading attachment… 0%");
  await putOriginal(input.file, job.uploadUrl, input.onProgress);
  input.onProgress("Verifying and saving attachment…");
  return request<T>(input.url, { action: "finalize", ticket: job.ticket, importScope: input.importScope });
}
