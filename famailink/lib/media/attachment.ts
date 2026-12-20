import { DEFAULT_MAX_MEDIA_BYTES, MAX_VIDEO_BYTES, inferMediaKindFromMimeTypeOrFileName } from "./upload";
import type { DirectUploadJob } from "./direct-upload.client";
import type { AlbumPosition } from "./album";

export type Attachment = {
  id: string;
  file: File;
  album?: AlbumPosition;
  job?: DirectUploadJob;
  progress?: string;
  error?: string;
};

export function attachmentError(file: File) {
  const kind = inferMediaKindFromMimeTypeOrFileName(file.type, file.name);
  if (!file.size) return "Empty file";
  if (kind === "unknown") return "Unsupported file type";
  const max = kind === "video" ? MAX_VIDEO_BYTES : DEFAULT_MAX_MEDIA_BYTES;
  return file.size > max ? `Exceeds ${max / 1024 / 1024} MiB limit` : "";
}
