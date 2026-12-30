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
import { hashPassword } from "./password";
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

async function contactsFor(db:Connection, personId:string, coordinator:string) {
  const site=invitationConfig();
  if(!site || !personId || personId===coordinator) unavailable();
  const rows=await query(db,`SELECT p.person_id,u.user_email,p.email,p.first_name,p.display_name,u.username
    FROM people p LEFT JOIN user_access u ON p.person_id=u.person_id
    WHERE p.person_id IN (:personId,:coordinator)`,{personId,coordinator});
  const memberRow=rows.find(r=>r.PERSON_ID===personId);
  const hostRow=rows.find(r=>r.PERSON_ID===coordinator);
  if(rows.length!==2 || !memberRow || !hostRow) unavailable();
  const member=memberRow.EMAIL?.trim().toLowerCase();
  const host=hostRow.USER_EMAIL?.trim().toLowerCase();
  if(!member || !host || !validEmail(member) || !validEmail(host) || member===host ||
     (memberRow.USERNAME && memberRow.USER_EMAIL?.trim().toLowerCase()!==member) ||
     hostRow.EMAIL?.trim().toLowerCase()!==host) unavailable();
  const shared=await query(db,`SELECT person_id FROM user_access WHERE person_id<>:personId AND LOWER(TRIM(user_email))=:address
    UNION ALL SELECT person_id FROM people WHERE person_id<>:personId AND LOWER(TRIM(email))=:address`,{personId,address:member});
  if(shared.length) unavailable();
  const contactHash=digest(JSON.stringify([personId,member,coordinator,host]));
  if(personId===site.personId && (coordinator!==site.coordinator || contactHash!==site.contactHash)) unavailable();
  return {config:{...site,personId,coordinator,contactHash},
    contacts:{member,coordinator:host},names:{firstName:memberRow.FIRST_NAME||"there",coordinator:hostRow.DISPLAY_NAME||hostRow.FIRST_NAME||"your relative"}};
}

export async function noticeTarget(db:Connection,inviteId:string){
  const [row]=await query(db,`SELECT person_id,created_by_person_id,invite_email,created_by_email FROM invites
    WHERE invite_id=:inviteId AND family_group_key='famailink' AND status='accepted'`,{inviteId});
  if(!row || !inviteId.startsWith("pk-")) unavailable();
  const target=await contactsFor(db,row.PERSON_ID,row.CREATED_BY_PERSON_ID);
  if(target.contacts.member!==row.INVITE_EMAIL || target.contacts.coordinator!==row.CREATED_BY_EMAIL) unavailable();
  return target;
}

async function eligible(db:Connection,personId:string,coordinator:string){
  const site=invitationConfig();
  if(!site) unavailable();
  const {family,admin}=await memberTarget(db,coordinator,personId);
  if((coordinator===site.coordinator && !admin) || family.hidden.has(personId) ||
    !computeRelativeHitsForViewer(coordinator,family.graph).has(personId)) unavailable();
  const rows=await query(db,`SELECT username,user_email,password_hash FROM user_access
    WHERE person_id=:personId FOR UPDATE`,{personId});
  const user=rows[0];
  if(rows.length>1 || (user && (!user.USERNAME?.trim() || !user.PASSWORD_HASH?.trim())) ||
    (!user && personId===site.personId)) unavailable();
  const target=await contactsFor(db,personId,coordinator);
  if((await query(db,"SELECT person_id FROM famailink_passkeys WHERE person_id=:personId",{personId})).length) unavailable();
  const session=user ? await buildSession({personId,username:user.USERNAME.trim(),userEmail:user.USER_EMAIL.trim(),passwordHash:user.PASSWORD_HASH.trim()}) :
    {personId,username:"fl-"+digest(personId).slice(0,20),userEmail:target.contacts.member,credentialVersion:"new-account",expiresAt:""};
  return {...target,session,newAccount:!user};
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

export async function sendFirstInvitation(actor:FamailinkSession, recipient?:string, message="") {
  const site=invitationConfig();
  if(!site || !isGmailSendingConfigured() || message.length>350) unavailable();
  const personId=recipient ?? site.personId;
  if(personId===site.personId && (actor.personId!==site.coordinator || actor.passkeyId)) unavailable();
  const verifiedAt=actor.passkeyId?actor.passkeyVerifiedAt:actor.passwordVerifiedAt;
  if(!verifiedAt || Date.now()-verifiedAt>300000)
    throw new LinkError("reauthenticate");
  const secret=randomBytes(32).toString("base64url");
  const tokenHash=invitationDigest(secret);
  const delivery=await transaction(async db=>{
    const target=await eligible(db,personId,actor.personId);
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
    return {inviteId,to:contacts.member,origin:config.origin,names:target.names};
  });
  try {
    await sendPlainTextEmail({to:delivery.to,...invitationMessage(delivery.origin+"/welcome#"+secret,delivery.names,message)});
  } catch {
    await withdrawInvite(actor.personId,delivery.inviteId,true);
    throw new LinkError("delivery");
  }
}

async function lookup(db:Connection,hash:string,lock=false){
  const config=invitationConfig();
  if(!config) unavailable();
  const [row]=await query(db,`SELECT invite_id,invite_email,created_by_email,status,expires_at,person_id,created_by_person_id FROM invites
    WHERE family_group_key='famailink' AND auth_mode='local' AND role='USER'
    AND token_hash=:hash${lock?" FOR UPDATE":""}`,
    {hash});
  if(!row || !row.INVITE_ID?.startsWith("pk-")) unavailable();
  if(row.STATUS==="accepted") throw new LinkError("used");
  if(row.STATUS!=="pending") unavailable();
  if(!(Date.parse(row.EXPIRES_AT)>Date.now())) throw new LinkError("expired");
  return row;
}

async function verifyTarget(db:Connection,hash:string,lock=false){
  const row=await lookup(db,hash,lock);
  const target=await eligible(db,row.PERSON_ID,row.CREATED_BY_PERSON_ID);
  if(row.INVITE_ID!==boundId(target,hash,row.EXPIRES_AT) || row.INVITE_EMAIL!==target.contacts.member ||
     row.CREATED_BY_EMAIL!==target.contacts.coordinator) unavailable();
  return {row,...target};
}

export async function checkFirstInvitation(hash:string,forSetup:boolean) {
  return withConnection(async (db:Connection)=>{
    const target=await verifyTarget(db,hash);
    return forSetup ? undefined : target.names;
  });
}

export async function completeFirstInvitation(hash:string,expires:number,credential:WebAuthnCredential,handle:string){
  return transaction(async db=>{
    const target=await verifyTarget(db,hash,true);
    const {row,config,contacts}=target;
    let session=target.session;
    if(target.newAccount){
      const {personId,username,userEmail}=session;
      if((await query(db,"SELECT person_id FROM user_access WHERE LOWER(TRIM(username))=:username",{username})).length) unavailable();
      // No password is issued. Keep the same account version and recovery machinery.
      const passwordHash=hashPassword(randomBytes(32).toString("base64url"));
      await db.execute(`INSERT INTO user_access (person_id, role, user_email, username, google_access, local_access, is_enabled, password_hash,
        failed_attempts, locked_until, must_change_password, last_login_at)
        VALUES (:personId,'USER',:userEmail,:username,'','TRUE','TRUE',:passwordHash,'0','','FALSE','')`,
        {personId,username,userEmail,passwordHash});
      session=await buildSession({personId,username,userEmail,passwordHash});
    }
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
    return {...session,passkeyId:credential.id,passkeyVerifiedAt:Date.now()};
  });
}
