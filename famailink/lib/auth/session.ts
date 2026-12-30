import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { listLocalUsersByUsername } from "@/lib/family/store";

export type FamailinkSession = {
  userEmail: string;
  username: string;
  personId: string;
  expiresAt: string;
  credentialVersion: string;
  passwordVerifiedAt?: number;
  passkeyId?: string;
  passkeyVerifiedAt?: number;
};

const COOKIE_NAME = "famailink_session";
const TTL_SECONDS = 60 * 60 * 8;

function base64UrlEncode(input: Buffer | string) {
  return Buffer.from(input).toString("base64url");
}

function base64UrlDecode(input: string) {
  return Buffer.from(input, "base64url");
}

function signingSecret() {
  const secret = (process.env.FAMAILINK_SESSION_SECRET ?? process.env.UNIT1_SESSION_SECRET ?? "").trim();
  if (!secret) {
    throw new Error("FAMAILINK_SESSION_SECRET or UNIT1_SESSION_SECRET is required.");
  }
  return secret;
}

function signPayload(payloadPart: string) {
  return createHmac("sha256", signingSecret()).update(payloadPart).digest("base64url");
}

// Separate purpose from login cookies. This cookie cannot create a session.
export function signPasskeyChallenge(payload: string) {
  return signPayload("famailink-webauthn:" + payload);
}

function encodeSessionPayload(payload: FamailinkSession) {
  const payloadPart = base64UrlEncode(JSON.stringify(payload));
  const signature = signPayload(payloadPart);
  return `${payloadPart}.${signature}`;
}

function decodeSessionPayload(token: string): FamailinkSession | null {
  const [payloadPart, signature, extra] = token.split(".");
  if (!payloadPart || !signature || extra !== undefined) return null;
  const expected = signPayload(payloadPart);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    return null;
  }
  try {
    const payload = JSON.parse(base64UrlDecode(payloadPart).toString("utf8")) as FamailinkSession;
    if (![payload.personId, payload.username, payload.userEmail, payload.expiresAt, payload.credentialVersion]
      .every((value) => typeof value === "string" && value.length > 0)) return null;
    const expiresAt = Date.parse(payload.expiresAt);
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function credentialVersion(user: { userEmail: string; username: string; personId: string; passwordHash: string }) {
  return createHmac("sha256", signingSecret())
    .update(JSON.stringify([user.personId, user.username, user.userEmail, user.passwordHash]))
    .digest("base64url");
}

export async function buildSession(user: { userEmail: string; username: string; personId: string; passwordHash?: string }): Promise<FamailinkSession> {
  const account = user.passwordHash ? { ...user, passwordHash: user.passwordHash }
    : (await listLocalUsersByUsername(user.username)).find((row) => row.personId === user.personId && row.userEmail === user.userEmail);
  if (!account) throw new Error("account_unavailable");
  const expiresAt = new Date(Date.now() + TTL_SECONDS * 1000).toISOString();
  return {
    userEmail: user.userEmail,
    username: user.username,
    personId: user.personId,
    expiresAt,
    credentialVersion: credentialVersion(account),
  };
}

export function setSessionCookie(response: NextResponse, session: FamailinkSession) {
  const token = encodeSessionPayload(session);
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: TTL_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

async function validateSession(token: string) {
  const session = decodeSessionPayload(token);
  if (!session) return null;
  if (session.passkeyId) {
    const { activePasskey } = await import("./passkey-store");
    if (!await activePasskey(session)) return null;
  }
  // Read current enabled/local credentials on every request. Never cache authorization across requests.
  const accounts = await listLocalUsersByUsername(session.username);
  return accounts.some((account) => account.personId === session.personId
    && account.userEmail === session.userEmail
    && credentialVersion(account) === session.credentialVersion) ? session : null;
}

export async function getSessionFromRequest(request: NextRequest) {
  const raw = request.cookies.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  return validateSession(raw);
}

export async function getSessionFromCookieStore() {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  return validateSession(raw);
}
