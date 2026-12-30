import "server-only";
import { withConnection } from "@/lib/oci/client";
import { query, type Connection } from "@/lib/family/network.server";
import { invitationConfig } from "./passkey-config";
import { noticeTarget } from "./pilot-invitation";
import { registrationMessage } from "./pilot-mail";
import { sendPlainTextEmail } from "./email";

export async function deliveryStatus(){
  if(!invitationConfig()) return [];
  return withConnection(async (db:Connection)=>query(db,`SELECT n.invite_id,n.recipient,n.delivery_state,n.attempted_at,p.display_name FROM famailink_passkey_notices n JOIN invites i ON i.invite_id=n.invite_id JOIN people p ON p.person_id=i.person_id WHERE i.created_by_person_id=:sender ORDER BY n.registered_at DESC`,{sender:invitationConfig()!.coordinator}));
}

export async function dispatchRegistrationNotices(){
  if(!invitationConfig()) return;
  const jobs=await withConnection(async (db:Connection)=>query(db,`SELECT invite_id,recipient,registered_at,attempts
    FROM famailink_passkey_notices WHERE delivery_state='pending'`));
  for(const job of jobs){
    const recipient=job.RECIPIENT;
    if(recipient!=="member" && recipient!=="coordinator") continue;
    const key={inviteId:job.INVITE_ID,audience:recipient};
    const claimed=await withConnection(async (db:Connection)=>{
      const result=await db.execute(`UPDATE famailink_passkey_notices SET delivery_state='sending',
        attempts=attempts+1,attempted_at=:stamp WHERE invite_id=:inviteId AND recipient=:audience
        AND delivery_state='pending' AND attempts=:expectedAttempts`,{...key,stamp:new Date().toISOString(),expectedAttempts:Number(job.ATTEMPTS)});
      await db.commit();
      return result.rowsAffected===1;
    });
    if(!claimed) continue;
    let outcome="sent";
    try{
      const {contacts,names}=await withConnection(db=>noticeTarget(db,job.INVITE_ID));
      await sendPlainTextEmail({to:contacts[recipient],...registrationMessage(recipient,job.REGISTERED_AT,names)});
    }catch{
      outcome=Number(job.ATTEMPTS)>=2?"review":"pending";
    }
    // A crash after sending leaves 'sending' for manual reconciliation, never auto-resend it.
    await withConnection(async (db:Connection)=>{
      await db.execute(`UPDATE famailink_passkey_notices SET delivery_state=:outcome
        WHERE invite_id=:inviteId AND recipient=:audience AND delivery_state='sending'`,{...key,outcome});
      await db.commit();
    });
  }
}
