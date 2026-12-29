import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { SupportedMediaKind } from "./upload";

export type UploadTicket = {
  audience?: string;
  version: 1; personId: string; credentialVersion: string; circleId: string; conversationId: string;
  fileId: string; fileName: string; size: number; sha256: string; mimeType: string; mediaKind: SupportedMediaKind;
  caption: string; stagingKey: string; originalKey: string; thumbnailKey: string; grantId: string; replyToPostId?: string;
  createdAt: string; expiresAt: number;
};
function signature(payload: string) {
  const secret = (process.env.FAMAILINK_SESSION_SECRET || process.env.UNIT1_SESSION_SECRET || "").trim();
  if (!secret) throw new Error("upload_signing_unavailable");
  return createHmac("sha256", secret).update(`famailink-upload-v1:${payload}`).digest();
}
export function signUploadTicket(ticket: UploadTicket) {
  const payload = Buffer.from(JSON.stringify(ticket)).toString("base64url");
  return `${payload}.${signature(payload).toString("base64url")}`;
}
export function verifyUploadTicket(token: unknown, scope: Pick<UploadTicket, "personId" | "credentialVersion" | "circleId" | "conversationId">): UploadTicket {
  if (typeof token !== "string" || token.length > 32768) throw new Error("invalid_upload_ticket");
  const [payload, mac, extra] = token.split(".");
  if (!payload || !mac || extra !== undefined) throw new Error("invalid_upload_ticket");
  const expected = signature(payload), actual = Buffer.from(mac, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(expected, actual)) throw new Error("invalid_upload_ticket");
  const ticket = JSON.parse(Buffer.from(payload, "base64url").toString()) as UploadTicket;
  if (ticket.version !== 1 || Object.entries(scope).some(([key, value]) => ticket[key as keyof UploadTicket] !== value)) throw new Error("invalid_upload_ticket");
  if (!Number.isFinite(ticket.expiresAt) || ticket.expiresAt <= Date.now()) throw new Error("upload_ticket_expired");
  return ticket;
}
