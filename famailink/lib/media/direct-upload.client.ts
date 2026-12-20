export type DirectUploadJob = { ticket: string; uploadUrl: string; expiresAt: string };

const messages: Record<string, string> = {
  invalid_upload_metadata: "This file is empty, unsupported, or larger than the upload limit.",
  invalid_upload_ticket: "This upload no longer matches your account or conversation. Remove the attachment and select it again.",
  upload_ticket_expired: "The upload session expired. Refresh to check whether the photo was sent before selecting it again.",
  upload_transfer_expired: "The upload link expired before the file arrived. Remove the attachment and select it again.",
  upload_size_mismatch: "The uploaded file size did not match. Remove the attachment and select it again.",
  upload_checksum_mismatch: "The uploaded file did not pass its integrity check. Remove the attachment and select it again.",
  upload_post_removed: "This photo post was already deleted. Remove the attachment to start a new post.",
  conversation_not_found: "Your access to this conversation has changed. Your photo has not been published.",
  upload_finalize_failed: "The send could not be confirmed. Your draft is retained; press Send to retry the same upload.",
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
    xhr.timeout = 5 * 60_000;
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) progress(`Uploading attachment… ${Math.round(event.loaded / event.total * 100)}%`);
    };
    xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new UploadError("upload_transfer_failed"));
    xhr.onerror = xhr.ontimeout = xhr.onabort = () => reject(new UploadError("upload_transfer_failed"));
    xhr.send(file);
  });
}

export async function sendDirectUpload<T>(input: {
  file: File; caption: string; url: string; job: DirectUploadJob | null;
  onPrepared: (job: DirectUploadJob) => void; onProgress: (message: string) => void;
}): Promise<T> {
  let job = input.job;
  if (job) {
    input.onProgress("Checking the previous upload…");
    try { return await request<T>(input.url, { action: "finalize", ticket: job.ticket }); }
    catch (error) { if (!(error instanceof UploadError) || error.code !== "upload_not_received") throw error; }
    if (Date.parse(job.expiresAt) <= Date.now()) throw new UploadError("upload_transfer_expired");
  } else {
    if (!input.file.size || input.file.size > 40 * 1024 * 1024) throw new UploadError("invalid_upload_metadata");
    input.onProgress("Preparing attachment…");
    const digest = await crypto.subtle.digest("SHA-256", await input.file.arrayBuffer());
    const sha256 = Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
    job = await request<DirectUploadJob>(input.url, { action: "prepare", fileName: input.file.name, mimeType: input.file.type || "application/octet-stream", size: input.file.size, sha256, caption: input.caption });
    input.onPrepared(job);
  }
  input.onProgress("Uploading attachment… 0%");
  await putOriginal(input.file, job.uploadUrl, input.onProgress);
  input.onProgress("Verifying and saving attachment…");
  return request<T>(input.url, { action: "finalize", ticket: job.ticket });
}
