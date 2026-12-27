import "server-only";
import { withConnection } from "@/lib/oci/client";
import { query, type Connection } from "@/lib/family/network.server";
import { invitationConfig } from "./passkey-config";
import { pinnedContacts } from "./pilot-invitation";
import { registrationMessage } from "./pilot-mail";
import { sendPlainTextEmail } from "./email";

export async function deliveryStatus(){
  if(!invitationConfig()) return [];
  return withConnection(async (db:Connection)=>query(db,`SELECT recipient,delivery_state,attempted_at
    FROM famailink_passkey_notices ORDER BY registered_at DESC`));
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
      const contacts=await withConnection(pinnedContacts);
      await sendPlainTextEmail({to:contacts[recipient],...registrationMessage(recipient,job.REGISTERED_AT)});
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
