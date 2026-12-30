import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { sendFirstInvitation, invitationDigest, completeFirstInvitation } from "@/lib/auth/pilot-invitation";
import { dispatchRegistrationNotices } from "@/lib/auth/pilot-delivery";
import { sendPlainTextEmail } from "@/lib/auth/email";
import { NextRequest } from "next/server";
import { fixtureDb } from "./sqlite-fixture.mjs";
import { withConnection } from "@/lib/oci/client";
import { getSessionFromRequest } from "@/lib/auth/session";
import { saveVerified } from "@/lib/auth/passkey-store";
import { hashPassword } from "@/lib/auth/password";
import { POST as passwordLogin } from "@/app/api/auth/login/route";
import { POST } from "@/app/api/auth/passkey/route";

vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
vi.mock("@/lib/auth/email",()=>({sendPlainTextEmail:vi.fn(),isGmailSendingConfigured:()=>true}));
vi.mock("next/server",async original=>({...await original(),after:vi.fn()}));
const site = "https://family.example.test";
const password = "Sample-password-987";
let fixture;
const headers = { origin: site, "content-type": "application/json" };
const request = (action, cookie = "", credential, origin = site, secret) => new NextRequest(site + "/api/auth/passkey", {
  method: "POST", headers: { ...headers, origin, cookie }, body: JSON.stringify({ action, credential, secret }),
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

const actor=()=>({personId:"host",userEmail:"host@example.test",passwordVerifiedAt:Date.now()});
function prepareInvite(){
  const pin=createHash("sha256").update(JSON.stringify(["member","member@example.test","host","host@example.test"])).digest("hex");
  vi.stubEnv("FAMAILINK_PILOT_CONTACTS","host:"+pin);
  fixture.db.exec(readFileSync("migrations/2026-12-26-passkey-notices.sql","utf8").replace(/VARCHAR2\(\d+ BYTE\)/g,"TEXT"));
  fixture.db.exec(`DELETE FROM famailink_app_access;
    ALTER TABLE famailink_app_access ADD app_role TEXT;
    ALTER TABLE famailink_app_access ADD granted_at TEXT;
    ALTER TABLE famailink_app_access ADD granted_by_person_id TEXT;
    INSERT INTO famailink_app_access VALUES('host','TRUE','ADMIN','','');
    INSERT INTO user_access VALUES ('host','Admin','host@example.test','hash','TRUE','TRUE');
    CREATE TABLE people(person_id TEXT,display_name TEXT,first_name TEXT,middle_name TEXT,last_name TEXT,gender TEXT,birth_date TEXT,email TEXT);
    INSERT INTO people(person_id,first_name,email) VALUES ('member','Sample','member@example.test'),('host','Host','host@example.test');
    CREATE TABLE relationships(from_person_id TEXT,to_person_id TEXT,rel_type TEXT);
    INSERT INTO relationships VALUES ('host','member','parent');
    CREATE TABLE famailink_person_blocks(blocker_person_id TEXT,blocked_person_id TEXT);
    CREATE TABLE famailink_family_admins(unit_key TEXT,person_id TEXT);
    CREATE TABLE attributes(entity_id TEXT,entity_type TEXT,attribute_type TEXT,attribute_type_category TEXT);
    CREATE TABLE invites(invite_id TEXT PRIMARY KEY,family_group_key TEXT,person_id TEXT,invite_email TEXT,auth_mode TEXT,role TEXT,
      local_username TEXT,family_groups_json TEXT,status TEXT,token_hash TEXT,expires_at TEXT,accepted_at TEXT,accepted_by_email TEXT,
      accepted_auth_mode TEXT,created_at TEXT,created_by_email TEXT,created_by_person_id TEXT);
    INSERT INTO invites(invite_id,family_group_key,person_id,status) VALUES('old','famailink','member','pending');`);
}
const one=sql=>fixture.db.prepare(sql).get();
const complete=token=>completeFirstInvitation(invitationDigest(token),Date.now()+90000,{id:"fixture",publicKey:new Uint8Array(32),counter:0},"handle");
async function issue(){
  prepareInvite();
  await sendFirstInvitation(actor());
  const message=sendPlainTextEmail.mock.calls[0][0];
  expect(message.to).toBe("member@example.test");
  expect(message.html.match(/href=/g)).toHaveLength(1);
  const link=message.html.match(/href="([^"]+)"/)[1];
  expect(message.text).toContain(link);
  expect(link.startsWith(site+"/welcome#")).toBe(true);
  const secret=link.split("#")[1];
  expect(one("SELECT status FROM invites WHERE invite_id='old'").status).toBe("revoked");
  expect(JSON.stringify(one("SELECT * FROM invites WHERE status='pending'"))).not.toContain(secret);
  return secret;
}
it("restricts issuance to the recently verified coordinator and confirmed addresses",async()=>{
  prepareInvite();
  for(const change of [{personId:"other"},{passwordVerifiedAt:1},{passkeyId:"id"}]){
    await expect(sendFirstInvitation({...actor(),...change})).rejects.toThrow();
  }
  fixture.db.exec("UPDATE people SET email='changed@example.test' WHERE person_id='member'");
  await expect(sendFirstInvitation(actor())).rejects.toThrow();
  expect(sendPlainTextEmail).not.toHaveBeenCalled();
  expect(one("SELECT status FROM invites").status).toBe("pending");
});
it("opening a link is read-only and 30 minutes is a hard deadline",async()=>{
  const token=await issue();
  for(const action of ["first-check","first-options","first-check"]){
    const response=await POST(request(action,"",null,site,token));
    expect(response.status).toBe(200);
    expect(response.cookies.get("famailink_session")).toBeUndefined();
    expect(JSON.stringify(await response.json())).not.toContain(token);
  }
  expect((await POST(request("first-options","",null,site,"x".repeat(43)))).status).toBe(400);
  await expect(sendFirstInvitation(actor())).rejects.toThrow("pending");
  vi.spyOn(Date,"now").mockReturnValue(Date.now()+1800001);
  await expect(complete(token)).rejects.toThrow("expired");
  expect(sendPlainTextEmail).toHaveBeenCalledTimes(1);
});
it.each([
  "UPDATE user_access SET password_hash='different' WHERE person_id='member'",
  "UPDATE user_access SET is_enabled='FALSE' WHERE person_id='member'",
  "UPDATE user_access SET user_email='other@example.test' WHERE person_id='host'",
  "UPDATE famailink_app_access SET app_role='USER'",
  "DELETE FROM relationships",
  "INSERT INTO famailink_person_blocks VALUES('member','host')",
  "UPDATE invites SET status='revoked'",
  "UPDATE invites SET role='ADMIN'",
  "UPDATE invites SET expires_at='2999-01-01T00:00:00Z'",
  "INSERT INTO famailink_passkeys VALUES('member','old','handle','key',0,'v','today')",
  "CREATE TRIGGER reject_notice BEFORE INSERT ON famailink_passkey_notices WHEN NEW.recipient='coordinator' BEGIN SELECT RAISE(ABORT,'failure'); END",
])("rechecks conditions and rolls back partial activation for %s",async sql=>{
  const token=await issue();
  fixture.db.exec(sql);
  await expect(complete(token)).rejects.toThrow();
  for(const table of ["famailink_passkey_notices","famailink_passkeys WHERE credential_id='fixture'","famailink_app_access WHERE person_id='member'","invites WHERE status='accepted'"]){
    expect(one("SELECT count(*) n FROM "+table).n).toBe(0);
  }
});
it("retries only the failed private notice and never includes the link",async()=>{
  const token=await issue();
  await complete(token);
  // SQLite accepts :prior, but Oracle rejects the reserved bind before either email can send.
  const execute=fixture.connection.execute;
  fixture.connection.execute=async(sql,binds)=>{
    if (/:prior\b/i.test(sql)) throw new Error("ORA-01745: invalid host/bind variable name");
    return execute(sql,binds);
  };
  sendPlainTextEmail.mockRejectedValueOnce(new Error("offline"));
  await dispatchRegistrationNotices();
  expect(one("SELECT count(*) n FROM famailink_passkey_notices WHERE delivery_state='pending'").n).toBe(1);
  await dispatchRegistrationNotices();
  await dispatchRegistrationNotices();
  const sent=sendPlainTextEmail.mock.calls.slice(1).map(([msg])=>msg);
  expect(sent).toHaveLength(3);
  expect(sent[2].to).toBe(sent[0].to);
  expect(new Set(sent.map(m=>m.to)).size).toBe(2);
  for(const msg of sent)expect(msg.text).not.toMatch(/@|https:|welcome#/);
});

it("issues a separate member link without changing any existing password",async()=>{
  prepareInvite();
  fixture.db.exec(`INSERT INTO people(person_id,first_name,email) VALUES('next','Next','next@example.test');
    INSERT INTO user_access VALUES('next','Another Member','next@example.test','unchanged','TRUE','TRUE');
    INSERT INTO relationships VALUES ('host','next','parent');`);
  await sendFirstInvitation(actor(),"next","Test note <b>hello</b>");
  const message=sendPlainTextEmail.mock.calls[0][0];
  expect(message.to).toBe("next@example.test");
  expect(message.html).toContain("&lt;b&gt;");
  expect(message.text).toContain("New conversation");
  const token=message.html.match(/welcome#([^"]+)/)[1];
  expect(await (await POST(request("first-check","",null,site,token))).json()).toMatchObject({firstName:"Next",coordinator:"Host"});
  await expect(sendFirstInvitation(actor(),"next")).rejects.toThrow("pending");
  expect((await complete(token)).personId).toBe("next");
  expect(one("SELECT password_hash FROM user_access WHERE person_id='next'").password_hash).toBe("unchanged");
  await dispatchRegistrationNotices();
  expect(sendPlainTextEmail.mock.calls.slice(1).map(([msg])=>msg.to).sort()).toEqual(["host@example.test","next@example.test"]);
});
it("creates a new account only when device setup completes and rejects an email change",async()=>{
  prepareInvite();
  fixture.db.exec(`INSERT INTO people(person_id,first_name,email) VALUES ('new','New','new@example.test');
    INSERT INTO relationships VALUES ('host','new','parent');
    ALTER TABLE user_access ADD role TEXT;
    ALTER TABLE user_access ADD google_access TEXT;
    ALTER TABLE user_access ADD failed_attempts TEXT;
    ALTER TABLE user_access ADD locked_until TEXT;
    ALTER TABLE user_access ADD must_change_password TEXT;
    ALTER TABLE user_access ADD last_login_at TEXT;`);
  await sendFirstInvitation(actor(),"new");
  const token=sendPlainTextEmail.mock.calls[0][0].html.match(/welcome#([^"]+)/)[1];
  fixture.db.exec("UPDATE people SET email='swapped@example.test' WHERE person_id='new'");
  await expect(complete(token)).rejects.toThrow();
  expect(one("SELECT count(*) n FROM user_access WHERE person_id='new'").n).toBe(0);
  fixture.db.exec("UPDATE people SET email='new@example.test' WHERE person_id='new'");
  expect((await complete(token)).personId).toBe("new");
  expect(one("SELECT role FROM user_access WHERE person_id='new'").role).toBe("USER");
});
it("rejects a shared address and refuses a changed recipient",async()=>{
  prepareInvite();
  fixture.db.exec("INSERT INTO people(person_id,email) VALUES('other','member@example.test')");
  await expect(sendFirstInvitation(actor())).rejects.toThrow();
  expect(sendPlainTextEmail).not.toHaveBeenCalled();
});

// Optional real WebAuthn ceremony. A browser with a virtual device never touches a live site.
it.skipIf(!process.env.FAMAILINK_TEST_PLAYWRIGHT).each([false,true,"additional"])("virtual device enrollment, sign-in and removal, single-use link %s", async first => {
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
    const token=first?await issue():undefined;
    if(first==="additional")vi.stubEnv("FAMAILINK_PASSKEY_PERSON_ID","different");
    let passwordCookie=first?"":await signIn();
    const start=await POST(request(first?"first-options":"enroll-options",passwordCookie,null,site,token));
    const enrollment=await page.evaluate(optionsJSON=>window.SimpleWebAuthnBrowser.startRegistration({optionsJSON}),(await start.json()).options);
    const proof=first?firstCookie(start):passwordCookie+"; "+firstCookie(start);
    const finish=()=>POST(request(first?"first":"enroll",proof,enrollment,site,token));
    if(first)expect((await POST(request("first",proof,enrollment,site,"z".repeat(43)))).status).toBe(400);
    const completed=await finish();
    expect(completed.status).toBe(200);
    expect((await finish()).status).toBe(400);
    if(first){
      const cookie="famailink_session="+completed.cookies.get("famailink_session").value;
      expect(await getSessionFromRequest(request("login",cookie))).toMatchObject({personId:"member",passkeyId:enrollment.id});
      expect(one("SELECT count(*) n FROM famailink_passkey_notices").n).toBe(2);
      passwordCookie=await signIn();
    }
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
    const original=fixture.db.prepare("SELECT password_hash FROM user_access WHERE person_id='member'").get().password_hash;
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
