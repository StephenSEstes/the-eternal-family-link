import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { buildSession, getSessionFromRequest, setSessionCookie } from "@/lib/auth/session";
import { listLocalUsersByUsername } from "@/lib/family/store";

vi.mock("@/lib/family/store", () => ({ listLocalUsersByUsername: vi.fn() }));
const user = { personId: "alice", username: "alice", userEmail: "alice@local", passwordHash: "stored-credential-hash" };
function request(token) {
  return new NextRequest("https://example.test/api", { headers: { cookie: `famailink_session=${token}` } });
}
function sign(payload) {
  const part = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${part}.${createHmac("sha256", process.env.FAMAILINK_SESSION_SECRET).update(part).digest("base64url")}`;
}
beforeEach(() => {
  process.env.FAMAILINK_SESSION_SECRET = "disposable-test-secret";
  listLocalUsersByUsername.mockResolvedValue([user]);
});
describe("session revocation", () => {
  it("accepts a current signed session and excludes password material from the cookie", async () => {
    const response = NextResponse.json({});
    setSessionCookie(response, await buildSession(user));
    const token = response.cookies.get("famailink_session").value;
    expect(await getSessionFromRequest(request(token))).toMatchObject({ personId: "alice" });
    expect(Buffer.from(token.split(".")[0], "base64url").toString()).not.toContain(user.passwordHash);
  });
  it("rejects the same cookie after account disablement or local access removal", async () => {
    const token = sign(await buildSession(user));
    expect(await getSessionFromRequest(request(token))).not.toBeNull();
    listLocalUsersByUsername.mockResolvedValue([]);
    expect(await getSessionFromRequest(request(token))).toBeNull();
  });
  it("rejects the same cookie after a password reset", async () => {
    const token = sign(await buildSession(user));
    listLocalUsersByUsername.mockResolvedValue([{ ...user, passwordHash: "new-hash" }]);
    expect(await getSessionFromRequest(request(token))).toBeNull();
  });
  it.each(["yesterday", "2000-01-01T00:00:00Z"])("rejects invalid or expired expiry %s", async (expiresAt) => {
    expect(await getSessionFromRequest(request(sign({ ...await buildSession(user), expiresAt })))).toBeNull();
    expect(listLocalUsersByUsername).not.toHaveBeenCalled();
  });
  it("rejects legacy cookies, extra token segments and changed signatures", async () => {
    const session = await buildSession(user);
    expect(await getSessionFromRequest(request(sign({ ...session, credentialVersion: undefined })))).toBeNull();
    expect(await getSessionFromRequest(request(`${sign(session)}.extra`))).toBeNull();
    expect(await getSessionFromRequest(request(`${sign(session)}x`))).toBeNull();
  });
});
