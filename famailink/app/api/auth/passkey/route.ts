import { timingSafeEqual } from "node:crypto";
import { after, NextRequest, NextResponse } from "next/server";
import { checkFirstInvitation, completeFirstInvitation, invitationDigest, LinkError } from "@/lib/auth/pilot-invitation";
import { dispatchRegistrationNotices } from "@/lib/auth/pilot-delivery";
import {
  generateAuthenticationOptions, generateRegistrationOptions,
  verifyAuthenticationResponse, verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { buildSession, getSessionFromRequest, setSessionCookie, signPasskeyChallenge } from "@/lib/auth/session";
import { pilotConfig, inPasskeyPilot } from "@/lib/auth/passkey-config";
import { credentialOwner, pilotIdentity, readPasskey, removePasskey, saveVerified } from "@/lib/auth/passkey-store";

const cookie = "__Host-famailink-ceremony";
const lifetime = 120;
const flags = {httpOnly:true, secure:true, sameSite:"strict" as const, path:"/"};
type Ceremony = {
  challenge: string;
  action: "enroll" | "login" | "first";
  expires: number;
  origin: string;
  pilot: string;
  handle?: string;
  sessionId?: string;
};

function reply(data: object, status=200) {
  return NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
}

function challengeResponse(options: {challenge:string}, details: Omit<Ceremony,"challenge"|"expires">) {
  const response = reply({options});
  const payload = Buffer.from(JSON.stringify({
    ...details, challenge:options.challenge, expires:Date.now()+lifetime*1000,
  })).toString("base64url");
  response.cookies.set(cookie,payload+"."+signPasskeyChallenge(payload),{...flags,maxAge:lifetime});
  return response;
}

function pending(request: NextRequest) {
  const [payload,sig,extra] = (request.cookies.get(cookie)?.value ?? "").split(".");
  if (!payload || !sig || extra !== undefined) throw new Error("missing_challenge");
  const expected = Buffer.from(signPasskeyChallenge(payload));
  const actual = Buffer.from(sig);
  if (actual.length!==expected.length || !timingSafeEqual(actual,expected)) throw new Error("invalid_challenge");
  return JSON.parse(Buffer.from(payload,"base64url").toString("utf8")) as Ceremony;
}

export async function POST(request: NextRequest) {
  const config = pilotConfig();
  if (!config || request.headers.get("origin") !== config.origin || request.nextUrl.origin !== config.origin
      || request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return reply({error:"unavailable"},403);
  }
  const {origin,rpID,personId} = config;
  // Keep the pilot identifier out of public sign-in options and cookies.
  const pilot = signPasskeyChallenge("pilot:"+personId);
  try {
    const {action,credential,secret} = await request.json();
    if(action==="first-check" || action==="first-options" || action==="first"){
      const hash=invitationDigest(secret);
      const sessionId=signPasskeyChallenge("invitation:"+hash);
      if(action!=="first"){
        const names=await checkFirstInvitation(hash,action==="first-options");
        if(action==="first-check") return reply({ok:true,...names});
        const options=await generateRegistrationOptions({
          rpID,rpName:"Famailink",userName:"Famailink member",timeout:90000,attestationType:"none",
          authenticatorSelection:{residentKey:"required",requireResidentKey:true,userVerification:"required"},
        });
        return challengeResponse(options,{action:"first",origin,pilot,handle:options.user.id,sessionId});
      }
      const c=pending(request);
      if(c.action!=="first" || c.origin!==origin || c.pilot!==pilot || c.sessionId!==sessionId ||
        !c.handle || c.expires<=Date.now()) return reply({error:"restart"},400);
      const result=await verifyRegistrationResponse({
        response:credential,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,
      });
      if(!result.verified || !result.registrationInfo.userVerified) return reply({error:"restart"},400);
      const session=await completeFirstInvitation(hash,c.expires,result.registrationInfo.credential,c.handle);
      const response=reply({ok:true});
      response.cookies.set(cookie,"",{...flags,maxAge:0});
      setSessionCookie(response,session);
      after(()=>dispatchRegistrationNotices().catch(()=>console.error("Registration notices need review")));
      return response;
    }
    if (action==="login-options") {
      const options = await generateAuthenticationOptions({rpID,userVerification:"required",timeout:90000});
      return challengeResponse(options,{action:"login",origin,pilot});
    }
    if (action==="enroll-options" || action==="enroll" || action==="remove") {
      const session = await getSessionFromRequest(request);
      if (!session || !inPasskeyPilot(session.personId) || session.passkeyId || !session.passwordVerifiedAt
          || Date.now()-session.passwordVerifiedAt > 5*60_000) return reply({error:"reauthenticate"},403);
      if (action==="remove") {
        await removePasskey(session);
        const response=reply({ok:true});
        response.cookies.set(cookie,"",{...flags,maxAge:0});
        return response;
      }
      const sessionId = signPasskeyChallenge("session:"+JSON.stringify(session));
      if (action==="enroll-options") {
        const key=await readPasskey(session.personId);
        if (key?.ACCOUNT_VERSION===session.credentialVersion) return reply({error:"already_enrolled"},409);
        const options=await generateRegistrationOptions({
          rpID,rpName:"Famailink",userName:session.username,timeout:90000,attestationType:"none",
          authenticatorSelection:{residentKey:"required",requireResidentKey:true,userVerification:"required"},
        });
        return challengeResponse(options,{action:"enroll",origin,pilot,handle:options.user.id,sessionId});
      }
      const c=pending(request);
      if (c.action!=="enroll" || c.origin!==origin || c.pilot!==pilot || c.sessionId!==sessionId || !c.handle || c.expires<=Date.now()) {
        return reply({error:"restart"},400);
      }
      const result=await verifyRegistrationResponse({
        response:credential,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,
      });
      if (!result.verified || !result.registrationInfo.userVerified) return reply({error:"restart"},400);
      await saveVerified(session,c.challenge,c.expires,{kind:"enroll",credential:result.registrationInfo.credential,handle:c.handle});
      const response=reply({ok:true});
      response.cookies.set(cookie,"",{...flags,maxAge:0});
      return response;
    }
    if (action!=="login") return reply({error:"invalid_action"},400);
    const c=pending(request);
    if (c.action!=="login" || c.origin!==origin || c.pilot!==pilot || c.expires<=Date.now()) return reply({error:"restart"},400);
    const owner=await credentialOwner(credential?.id);
    const key=await readPasskey(owner);
    if (!key || credential?.id!==key.CREDENTIAL_ID || credential.response?.userHandle!==key.USER_HANDLE) {
      return reply({error:"restart"},400);
    }
    const result=await verifyAuthenticationResponse({
      response:credential,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,
      credential:{id:key.CREDENTIAL_ID,publicKey:new Uint8Array(Buffer.from(key.PUBLIC_KEY_B64,"base64url")),counter:key.SIGN_COUNT},
    });
    if (!result.verified || !result.authenticationInfo.userVerified) return reply({error:"restart"},400);
    // Resolve the account from the stored credential, never from client-supplied names.
    const session=await buildSession(await pilotIdentity(owner));
    if (session.credentialVersion!==key.ACCOUNT_VERSION) return reply({error:"restart"},400);
    await saveVerified(session,c.challenge,c.expires,{
      kind:"login",id:key.CREDENTIAL_ID,previous:key.SIGN_COUNT,next:result.authenticationInfo.newCounter,
    });
    const response=reply({ok:true});
    response.cookies.set(cookie,"",{...flags,maxAge:0});
    setSessionCookie(response,{...session,passkeyId:key.CREDENTIAL_ID,passkeyVerifiedAt:Date.now()});
    return response;
  } catch (error) {
    if(error instanceof LinkError) return reply({error:error.message},400);
    // Avoid account, database or authenticator details in public errors.
    return reply({error:"restart"},400);
  }
}
