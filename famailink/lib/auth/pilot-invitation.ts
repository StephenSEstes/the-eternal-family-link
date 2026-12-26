import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { WebAuthnCredential } from "@simplewebauthn/server";
import { withConnection } from "@/lib/oci/client";
import { query, validEmail, type Connection } from "@/lib/family/network.server";
import { computeRelativeHitsForViewer } from "@/lib/family/store";
import { memberTarget, writeInvite, withdrawInvite } from "@/lib/invite/store";
import { buildSession, signPasskeyChallenge, type FamailinkSession } from "./session";
import { invitationConfig } from "./passkey-config";
import { insertFirstKey } from "./passkey-store";
import { isGmailSendingConfigured, sendPlainTextEmail } from "./email";
import { invitationMessage } from "./pilot-mail";

const digest=(value:string)=>createHash("sha256").update(value).digest("hex");
const lifetime=30*60_000;
export class LinkError extends Error {}
function unavailable():never { throw new LinkError("unavailable"); }

export function invitationDigest(secret:unknown) {
  if(typeof secret!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(secret)) unavailable();
  // Different namespace from the ordinary password-based invitation endpoint.
  return "first:"+digest(secret);
}

export async function pinnedContacts(db:Connection) {
  const config=invitationConfig();
  if(!config) unavailable();
  const {personId,coordinator,contactHash}=config;
  const rows=await query(db,`SELECT u.person_id,u.user_email,p.email,p.first_name
    FROM user_access u JOIN people p ON p.person_id=u.person_id
    WHERE u.person_id IN (:personId,:coordinator)`,{personId,coordinator});
  function address(id:string){
    const row=rows.find(r=>r.PERSON_ID===id);
    const email=row?.USER_EMAIL?.trim().toLowerCase() || "";
    if(!validEmail(email) || row?.EMAIL?.trim().toLowerCase()!==email) unavailable();
    return email;
  }
  const member=address(personId), host=address(coordinator);
  if(rows.length!==2 || member===host || digest(JSON.stringify([personId,member,coordinator,host]))!==contactHash) unavailable();
  return {member,coordinator:host};
}

// Called inside the same transaction as either issuing or accepting the invitation.
async function eligible(db:Connection){
  const config=invitationConfig();
  if(!config) unavailable();
  const {personId,coordinator}=config;
  const {family,admin}=await memberTarget(db,coordinator,personId);
  if(!admin || family.hidden.has(personId) || !computeRelativeHitsForViewer(coordinator,family.graph).has(personId)) unavailable();
  const rows=await query(db,`SELECT username,user_email,password_hash FROM user_access
    WHERE person_id=:personId FOR UPDATE`,{personId});
  const user=rows[0];
  if(rows.length!==1 || !user.USERNAME?.trim() || !user.PASSWORD_HASH?.trim()) unavailable();
  const contacts=await pinnedContacts(db);
  if((await query(db,"SELECT person_id FROM famailink_passkeys WHERE person_id=:personId",{personId})).length) unavailable();
  const session=await buildSession({personId,username:user.USERNAME.trim(),userEmail:user.USER_EMAIL.trim(),passwordHash:user.PASSWORD_HASH.trim()});
  return {config,contacts,session};
}

type Target=Awaited<ReturnType<typeof eligible>>;
function boundId(target:Target,hash:string,expires:string){
  const {personId,coordinator,contactHash,origin}=target.config;
  return "pk-"+signPasskeyChallenge(JSON.stringify(["first",origin,personId,coordinator,contactHash,"USER",target.session.credentialVersion,hash,expires]));
}

async function transaction<T>(work:(db:Connection)=>Promise<T>){
  return withConnection(async (db:Connection)=>{
    try {
      await db.execute("LOCK TABLE famailink_tree_changes IN EXCLUSIVE MODE");
      await db.execute("LOCK TABLE user_access IN SHARE ROW EXCLUSIVE MODE");
      const result=await work(db);
      await db.commit();
      return result;
    } catch(error){await db.rollback();throw error;}
  });
}

export async function sendFirstInvitation(actor:FamailinkSession) {
  if(!isGmailSendingConfigured() || actor.personId!==invitationConfig()?.coordinator ||
      !actor.passwordVerifiedAt || actor.passkeyId || Date.now()-actor.passwordVerifiedAt>300000) unavailable();
  const secret=randomBytes(32).toString("base64url");
  const tokenHash=invitationDigest(secret);
  const delivery=await transaction(async db=>{
    const target=await eligible(db);
    const {config,contacts,session}=target;
    if(actor.userEmail.toLowerCase()!==contacts.coordinator) unavailable();
    const now=Date.now(),createdAt=new Date(now).toISOString(),expiresAt=new Date(now+lifetime).toISOString();
    const inviteId=boundId(target,tokenHash,expiresAt);
    const prior=await query(db,`SELECT invite_id FROM invites WHERE family_group_key='famailink'
      AND person_id=:id AND status='pending' AND invite_id LIKE 'pk-%' AND expires_at>:stamp`,{id:config.personId,stamp:createdAt});
    if(prior.length) throw new LinkError("pending");
    await db.execute(`UPDATE invites SET status='revoked' WHERE family_group_key='famailink'
      AND person_id=:id AND status='pending'`,{id:config.personId});
    await writeInvite(db,{inviteId,tokenHash,createdAt,expiresAt,personId:config.personId,
      familyGroupKey:"famailink",role:"USER",authMode:"local",localUsername:session.username,
      inviteEmail:contacts.member,status:"pending",createdByEmail:contacts.coordinator,createdByPersonId:config.coordinator,
      acceptedAt:"",acceptedByEmail:"",acceptedAuthMode:""});
    return {inviteId,to:contacts.member,origin:config.origin};
  });
  try {
    await sendPlainTextEmail({to:delivery.to,...invitationMessage(delivery.origin+"/welcome#"+secret)});
  } catch {
    await withdrawInvite(actor.personId,delivery.inviteId,true);
    throw new LinkError("delivery");
  }
}

async function lookup(db:Connection,hash:string,lock=false){
  const config=invitationConfig();
  if(!config) unavailable();
  const [row]=await query(db,`SELECT invite_id,invite_email,created_by_email,status,expires_at FROM invites
    WHERE family_group_key='famailink' AND auth_mode='local' AND role='USER'
    AND person_id=:personId AND created_by_person_id=:coordinator AND token_hash=:hash${lock?" FOR UPDATE":""}`,
    {personId:config.personId,coordinator:config.coordinator,hash});
  if(!row || !row.INVITE_ID?.startsWith("pk-")) unavailable();
  if(row.STATUS==="accepted") throw new LinkError("used");
  if(row.STATUS!=="pending") unavailable();
  if(!(Date.parse(row.EXPIRES_AT)>Date.now())) throw new LinkError("expired");
  return row;
}

async function verifyTarget(db:Connection,hash:string,lock=false){
  const row=await lookup(db,hash,lock);
  const target=await eligible(db);
  if(row.INVITE_ID!==boundId(target,hash,row.EXPIRES_AT) || row.INVITE_EMAIL!==target.contacts.member ||
     row.CREATED_BY_EMAIL!==target.contacts.coordinator) unavailable();
  return {row,...target};
}

export async function checkFirstInvitation(hash:string,forSetup:boolean) {
  return withConnection(async (db:Connection)=>{
    if(forSetup) await verifyTarget(db,hash);
    else await lookup(db,hash);
  });
}

export async function completeFirstInvitation(hash:string,expires:number,credential:WebAuthnCredential,handle:string){
  return transaction(async db=>{
    const {row,session,config,contacts}=await verifyTarget(db,hash,true);
    const inviteId=row.INVITE_ID;
    const stamp=new Date().toISOString();
    if(Date.now()>=expires || Date.parse(row.EXPIRES_AT)<=Date.now()) throw new LinkError("expired");
    // The invitation itself is the single-use receipt, even with parallel ceremonies.
    const result=await db.execute(`UPDATE invites SET status='accepted',accepted_at=:stamp,
      accepted_by_email=:email,accepted_auth_mode='local' WHERE invite_id=:inviteId AND status='pending'
      AND token_hash=:hash AND expires_at>:stamp`,{stamp,email:contacts.member,inviteId,hash});
    if(result.rowsAffected!==1) unavailable();
    await db.execute(`INSERT INTO famailink_app_access (person_id,app_role,is_enabled,granted_at,granted_by_person_id)
      VALUES (:personId,'USER','TRUE',:stamp,:coordinator)`,{personId:session.personId,stamp,coordinator:config.coordinator});
    await insertFirstKey(db,session,credential,handle,stamp);
    for(const audience of ["member","coordinator"]){
      await db.execute(`INSERT INTO famailink_passkey_notices (invite_id,recipient,registered_at,delivery_state)
        VALUES (:inviteId,:audience,:stamp,'pending')`,{inviteId,audience,stamp});
    }
    return {...session,passkeyId:credential.id};
  });
}
