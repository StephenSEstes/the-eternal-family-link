import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { NextRequest } from "next/server";
import { fixtureDb } from "./sqlite-fixture.mjs";
import { withConnection } from "@/lib/oci/client";
import { getSessionFromRequest } from "@/lib/auth/session";
import { saveVerified } from "@/lib/auth/passkey-store";
import { hashPassword } from "@/lib/auth/password";
import { POST as passwordLogin } from "@/app/api/auth/login/route";
import { POST } from "@/app/api/auth/passkey/route";

vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
const site = "https://family.example.test";
const password = "Sample-password-987";
let fixture;
const headers = { origin: site, "content-type": "application/json" };
const request = (action, cookie = "", credential, origin = site) => new NextRequest(site + "/api/auth/passkey", {
  method: "POST", headers: { ...headers, origin, cookie }, body: JSON.stringify({ action, credential }),
});
const firstCookie = response => response.headers.get("set-cookie").split(";")[0];
async function signIn() {
  const response = await passwordLogin(new Request(site + "/api/auth/login", {
    method: "POST", headers, body: JSON.stringify({ username: "Test Member", password }),
  }));
  expect(response.status).toBe(200);
  return firstCookie(response);
}
beforeEach(() => {
  vi.stubEnv("FAMAILINK_PASSKEY_PERSON_ID","member");
  vi.stubEnv("FAMAILINK_PASSKEY_ORIGIN",site);
  vi.stubEnv("FAMAILINK_SESSION_SECRET","isolated-test-secret");
  fixture = fixtureDb();
  fixture.db.exec(readFileSync("migrations/2026-12-26-passkeys.sql","utf8").replace(/VARCHAR2\(\d+ BYTE\)/g,"TEXT"));
  fixture.db.exec(`CREATE TABLE user_access(person_id TEXT, username TEXT, user_email TEXT, password_hash TEXT, local_access TEXT, is_enabled TEXT);
    CREATE TABLE famailink_app_access(person_id TEXT, is_enabled TEXT);
    INSERT INTO famailink_app_access VALUES ('member','TRUE');`);
  fixture.db.prepare("INSERT INTO user_access VALUES ('member','Test Member','member@example.test',?,'TRUE','TRUE')").run(hashPassword(password));
  withConnection.mockImplementation(async fn => {
    fixture.db.exec("BEGIN");
    try { return await fn(fixture.connection); }
    finally { if (fixture.db.isTransaction) fixture.db.exec("ROLLBACK"); }
  });
});
afterEach(() => {fixture.db.close();vi.unstubAllEnvs();vi.restoreAllMocks();});

it("requires the configured HTTPS site and fresh password proof from the pilot account", async () => {
  const cookie = await signIn();
  expect((await POST(request("login-options","","","https://other.example.test"))).status).toBe(403);
  expect((await POST(request("enroll-options"))).status).toBe(403);
  const start = await POST(request("enroll-options",cookie));
  expect(start.status).toBe(200);
  expect((await start.json()).options).toMatchObject({rp:{id:"family.example.test"},authenticatorSelection:{residentKey:"required",userVerification:"required"}});
  expect(firstCookie(start)).toContain("__Host-");
  expect((await POST(request("enroll",cookie,{}))).status).toBe(400);
  vi.stubEnv("FAMAILINK_PASSKEY_PERSON_ID","someone-else");
  expect((await POST(request("enroll-options",cookie))).status).toBe(403);
  vi.stubEnv("FAMAILINK_PASSKEY_PERSON_ID","member");
  vi.spyOn(Date,"now").mockReturnValue(Date.now()+301000);
  expect((await POST(request("remove",cookie))).status).toBe(403);
  vi.stubEnv("FAMAILINK_PASSKEY_ORIGIN","");
  expect((await POST(request("login-options"))).status).toBe(403);
});

it("claims a successful challenge only once even with a zero-counter key", async () => {
  const session=await getSessionFromRequest(request("enroll",await signIn()));
  const expires=Date.now()+120000;
  await saveVerified(session,"setup",expires,{kind:"enroll",credential:{id:"fixture",publicKey:new Uint8Array(32),counter:0},handle:"user"});
  const login={kind:"login",id:"fixture",previous:0,next:0};
  await saveVerified(session,"login",expires,login);
  await expect(saveVerified(session,"login",expires,login)).rejects.toThrow();
  await expect(saveVerified(session,"old",Date.now()-1000,login)).rejects.toThrow();
  await expect(saveVerified(session,"wrong",expires,{...login,id:"changed"})).rejects.toThrow();
  expect(fixture.db.prepare("SELECT count(*) n FROM famailink_passkey_receipts").get().n).toBe(2);
});

// Optional real WebAuthn ceremony. A browser with a virtual device never touches a live site.
it.skipIf(!process.env.FAMAILINK_TEST_PLAYWRIGHT)("enrolls, signs in and revokes using a Chromium virtual authenticator", async () => {
  const {chromium}=createRequire(import.meta.url)(process.env.FAMAILINK_TEST_PLAYWRIGHT);
  const browser=await chromium.launch({headless:true,executablePath:process.env.FAMAILINK_TEST_CHROMIUM || undefined});
  try {
    const page=await browser.newPage();
    await page.route("**/*",r=>r.fulfill({contentType:"text/html",body:"<title>Test</title>"}));
    await page.goto(site);
    const client=await page.context().newCDPSession(page);
    await client.send("WebAuthn.enable");
    await client.send("WebAuthn.addVirtualAuthenticator",{options:{
      protocol:"ctap2",transport:"internal",hasResidentKey:true,hasUserVerification:true,
      isUserVerified:true,automaticPresenceSimulation:true,
    }});
    await page.addScriptTag({path:"node_modules/@simplewebauthn/browser/dist/bundle/index.umd.min.js"});
    const passwordCookie=await signIn();
    const start=await POST(request("enroll-options",passwordCookie));
    const enrollment=await page.evaluate(optionsJSON=>window.SimpleWebAuthnBrowser.startRegistration({optionsJSON}),(await start.json()).options);
    const proof=passwordCookie+"; "+firstCookie(start);
    expect((await POST(request("enroll",proof,enrollment))).status).toBe(200);
    expect((await POST(request("enroll",proof,enrollment))).status).toBe(400);
    expect((await POST(request("enroll-options",passwordCookie))).status).toBe(409);
    async function assertion() {
      const auth=await POST(request("login-options"));
      const credential=await page.evaluate(optionsJSON=>window.SimpleWebAuthnBrowser.startAuthentication({optionsJSON}),(await auth.json()).options);
      return {cookie:firstCookie(auth),credential};
    }
    const {cookie,credential}=await assertion();
    expect((await POST(request("login",cookie,{...credential,response:{...credential.response,userHandle:"other"}}))).status).toBe(400);
    const signed=await POST(request("login",cookie,credential));
    expect(signed.status).toBe(200);
    const keyCookie="famailink_session="+signed.cookies.get("famailink_session").value;
    const session=()=>getSessionFromRequest(request("login",keyCookie));
    expect(await session()).toMatchObject({personId:"member",username:"Test Member",passkeyId:credential.id});
    expect((await POST(request("login",cookie,credential))).status).toBe(400);
    expect((await POST(request("remove",keyCookie))).status).toBe(403);
    fixture.db.exec("UPDATE famailink_app_access SET is_enabled='FALSE'");
    expect(await session()).toBeNull();
    fixture.db.exec("UPDATE famailink_app_access SET is_enabled='TRUE'");
    const original=fixture.db.prepare("SELECT password_hash FROM user_access").get().password_hash;
    fixture.db.exec("UPDATE user_access SET password_hash='changed'");
    expect(await session()).toBeNull();
    const afterReset=await assertion();
    expect((await POST(request("login",afterReset.cookie,afterReset.credential))).status).toBe(400);
    fixture.db.prepare("UPDATE user_access SET password_hash=?").run(original);
    expect((await POST(request("remove",passwordCookie))).status).toBe(200);
    expect(await session()).toBeNull();
    expect(await signIn()).toContain("famailink_session");
  } finally {await browser.close();}
},30000);
