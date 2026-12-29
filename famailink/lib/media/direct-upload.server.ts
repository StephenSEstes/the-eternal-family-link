import "server-only";
import { createHash } from "node:crypto";
import type { FamailinkSession } from "@/lib/auth/session";
import { actorFromSession } from "@/lib/conversations/route-helpers";
import { createConversationPost, findConversationUploadPost, upsertConversationMediaAsset } from "@/lib/conversations/store";
import { buildMediaFileId, buildMediaId } from "./ids";
import { albumPath } from "./album";
import { createImageThumbnailVariant } from "./thumbnail.server";
import { sanitizeUploadFileName, validateUploadInput } from "./upload";
import { signUploadTicket, verifyUploadTicket, type UploadTicket } from "./upload-ticket";
import { createOciStagingUpload, deleteOciStagingObject, getOciObjectStorageLocation, putOciImmutableObject, readOciUploadObject, revokeOciStagingUpload } from "@/lib/oci/object-storage";

type Scope = { session: FamailinkSession; circleId: string; conversationId: string };
const segment = (value: string) => encodeURIComponent(value);

export async function prepareDirectUpload(scope: Scope, input: Record<string, unknown>) {
  let audience:string|undefined;
  if(input.recipients!==undefined||input.replyToPostId!==undefined||input.viewer!==undefined){
    if(input.viewer!==scope.session.personId||!Array.isArray(input.recipients)||!input.recipients.includes(input.viewer)||
      !input.recipients.every(id=>typeof id==="string"&&id.trim()))throw Error("audience_changed");
    audience=createHash("sha256").update(JSON.stringify([...new Set(input.recipients)].sort())).digest("hex");
  }
  if(input.replyToPostId!==undefined&&(typeof input.replyToPostId!=="string"||!input.replyToPostId.trim()||input.replyToPostId.length>128))throw Error("invalid_upload_metadata");
  if (!Number.isSafeInteger(input.size) || typeof input.fileName !== "string" || input.fileName.length > 256 || typeof input.mimeType !== "string" || input.mimeType.length > 128 || typeof input.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(input.sha256) || typeof input.caption !== "string" || input.caption.length > 4000) throw new Error("invalid_upload_metadata");
  const validated = validateUploadInput({ direct: true, byteLength: input.size as number, mimeType: input.mimeType, fileName: input.fileName });
  if (!validated.ok) throw new Error("invalid_upload_metadata");
  const location = getOciObjectStorageLocation();
  if (!location) throw new Error("storage_not_configured");
  const fileId = buildMediaFileId();
  const fileName = sanitizeUploadFileName(input.fileName, `${fileId}.bin`);
  const suffix = `${segment(scope.circleId)}/${segment(scope.conversationId)}/${albumPath(input.album)}${fileId}/${fileName}`;
  const base = `${location.objectPrefix}/famailink/share`;
  const stagingKey = `${base}/staging/${suffix}`;
  const createdAt = new Date().toISOString();
  const grant = await createOciStagingUpload(stagingKey);
  try {
    const ticket = signUploadTicket({ version: 1, personId: scope.session.personId, credentialVersion: scope.session.credentialVersion,
      circleId: scope.circleId, conversationId: scope.conversationId, fileId, fileName, size: input.size as number,
      sha256: input.sha256, mimeType: validated.mimeType, mediaKind: validated.mediaKind, caption: input.caption.trim(),
      audience,replyToPostId:typeof input.replyToPostId==="string"?input.replyToPostId:undefined,
      stagingKey, originalKey: `${base}/original/${suffix}`, thumbnailKey: `${base}/thumb/${suffix}-thumb.jpg`,
      grantId: grant.grantId, createdAt, expiresAt: Date.now() + 60 * 60_000 });
    return { ticket, uploadUrl: grant.uploadUrl, expiresAt: grant.expiresAt };
  } catch (error) { await revokeOciStagingUpload(grant.grantId); throw error; }
}

export async function finalizeDirectUpload(scope: Scope, token: unknown) {
  const ticket = verifyUploadTicket(token, { personId: scope.session.personId, credentialVersion: scope.session.credentialVersion, circleId: scope.circleId, conversationId: scope.conversationId });
  const validated = validateUploadInput({ direct: true, byteLength: ticket.size, mimeType: ticket.mimeType, fileName: ticket.fileName });
  if (!validated.ok) throw new Error("invalid_upload_metadata");
  const existing = await findConversationUploadPost({ fileId: ticket.fileId, circleId: scope.circleId, conversationId: scope.conversationId, personId: scope.session.personId });
  if (existing) return { post: { ...existing, replayed: true }, ...(ticket.mediaKind === "image" && !existing.media?.thumbnailObjectKey ? { warning: "thumbnail_unavailable" } : {}) };
  await saveVerifiedAsset(ticket);
  const post = await createConversationPost({ actor: actorFromSession(scope.session), circleId: scope.circleId,
    conversationId: scope.conversationId, audience:ticket.audience, replyToPostId:ticket.replyToPostId, caption: ticket.caption, fileId: ticket.fileId, deduplicateFile: true });
  await deleteOciStagingObject(ticket.stagingKey).catch(() => {});
  return { post, ...(ticket.mediaKind === "image" && !post.media?.thumbnailObjectKey ? { warning: "thumbnail_unavailable" } : {}) };
}

// No post, unread activity or notification until the full import is committed.
export async function finalizeImportAsset(scope: Scope, token: unknown) {
  if (!scope.conversationId.startsWith("wa-stage-")) throw new Error("invalid_upload_ticket");
  const ticket = verifyUploadTicket(token, { personId: scope.session.personId, credentialVersion: scope.session.credentialVersion,
    circleId: scope.circleId, conversationId: scope.conversationId });
  if (!validateUploadInput({ direct:true, byteLength:ticket.size, mimeType:ticket.mimeType, fileName:ticket.fileName }).ok) {
    throw new Error("invalid_upload_metadata");
  }
  await saveVerifiedAsset(ticket);
  await deleteOciStagingObject(ticket.stagingKey).catch(() => {});
  return { fileId:ticket.fileId };
}

async function saveVerifiedAsset(ticket: UploadTicket) {
  // Canonical bytes are immutable; retries can resume after staging cleanup or a lost response.
  let bytes = await readOciUploadObject(ticket.originalKey, ticket.size);
  if (!bytes) {
    try { bytes = await readOciUploadObject(ticket.stagingKey, ticket.size); }
    catch (error) {
      if (error instanceof Error && error.message === "upload_size_mismatch") {
        await revokeOciStagingUpload(ticket.grantId);
        await deleteOciStagingObject(ticket.stagingKey);
      }
      throw error;
    }
    if (!bytes) throw new Error("upload_not_received");
    await revokeOciStagingUpload(ticket.grantId);
    // The fetched snapshot is verified before publication. Any in-flight staging overwrite
    // after revocation cannot change this buffer or the immutable canonical object.
    if (createHash("sha256").update(bytes).digest("hex") !== ticket.sha256) {
      await deleteOciStagingObject(ticket.stagingKey);
      throw new Error("upload_checksum_mismatch");
    }
    await putOciImmutableObject({ objectKey: ticket.originalKey, data: bytes, mimeType: ticket.mimeType });
  } else if (createHash("sha256").update(bytes).digest("hex") !== ticket.sha256) {
    throw new Error("upload_checksum_mismatch");
  }
  let thumbnailObjectKey = "";
  if (ticket.mediaKind === "image") {
    try {
      const thumbnail = await createImageThumbnailVariant({ source: bytes, mimeType: ticket.mimeType });
      if (thumbnail) {
        await putOciImmutableObject({ objectKey: ticket.thumbnailKey, data: thumbnail.buffer, mimeType: thumbnail.mimeType });
        thumbnailObjectKey = ticket.thumbnailKey;
      }
    } catch { /* The verified original remains available if thumbnail processing fails. */ }
  }
  const asset = { insertOnly: true, mediaId: buildMediaId(ticket.fileId), fileId: ticket.fileId,
    mediaKind: ticket.mediaKind, label: ticket.fileName, description: ticket.caption, photoDate: "", sourceProvider: "oci_object",
    sourceFileId: ticket.fileId, originalObjectKey: ticket.originalKey, thumbnailObjectKey, checksumSha256: ticket.sha256,
    mimeType: ticket.mimeType, fileName: ticket.fileName, fileSizeBytes: String(bytes.length), createdAt: ticket.createdAt };
  // Concurrent insert-only MERGEs can race on the unique key; retry once after the winner commits.
  await upsertConversationMediaAsset(asset).catch(async (error) => {
    if ((error as { errorNum?: number }).errorNum !== 1) throw error;
    await upsertConversationMediaAsset(asset);
  });
}
