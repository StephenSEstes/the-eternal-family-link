import { redirect } from "next/navigation";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { invitationConfig } from "@/lib/auth/passkey-config";
import { canAdministerInvites } from "@/lib/invite/store";
import { invitationMessage } from "@/lib/auth/pilot-mail";
import { deliveryStatus } from "@/lib/auth/pilot-delivery";
import { LinkError, sendFirstInvitation } from "@/lib/auth/pilot-invitation";

async function coordinator(){
  const session=await getSessionFromCookieStore();
  if(!session || session.personId!==invitationConfig()?.coordinator || !await canAdministerInvites(session.personId)) redirect("/login");
  return session;
}

async function issue(form:FormData){
  "use server";
  const session=await coordinator();
  if(form.get("approve")!=="send-once")return;
  let result="sent";
  try{await sendFirstInvitation(session);}
  catch(error){result=error instanceof LinkError && error.message==="pending"?"pending":"failed";}
  redirect("/administration/invite/passkey?result="+result);
}

export default async function Review({searchParams}:{searchParams:Promise<{result?:string}>}){
  const session=await coordinator();
  const recent=session.passwordVerifiedAt && !session.passkeyId && Date.now()-session.passwordVerifiedAt<=300000;
  const {result}=await searchParams;
  const sample=invitationMessage("[Private link]");
  const notices=await deliveryStatus();
  return <main className="login-shell"><section className="login-card">
    <p className="eyebrow">Administrator · Private invitation</p>
    {notices.length ? <>
      <h1 className="title">Registration notices</h1>
      {notices.map(row=><p key={row.RECIPIENT}>{row.RECIPIENT==="member"?"Ruth":"Steve"} — {
        row.DELIVERY_STATE==="review" || (row.DELIVERY_STATE==="sending" && Date.parse(row.ATTEMPTED_AT)<Date.now()-300000)
          ?"Check delivery before retrying":row.DELIVERY_STATE}</p>)}
    </> : <>
      <h1 className="title">{sample.subject}</h1>
      <div style={{whiteSpace:"pre-line"}}>{sample.text}</div>
      {result==="sent" || result==="pending" ? <p role="status">{result==="sent"?"Invitation sent.":"An invitation is already active."}</p> :
        !recent ? <p>Sign in again with your password, then return here within five minutes. <a href="/login">Sign in</a></p> :
        <form className="login-form" action={issue}>
          {result==="failed" && <p role="alert">Delivery could not be confirmed. Check the invitation before retrying.</p>}
          <label><input type="checkbox" name="approve" value="send-once" required/> I approve sending this email to Ruth and replacing her previous invitation.</label>
          <button className="primary-button" type="submit">Send invitation to Ruth</button>
        </form>}
    </>}
    <a href="/administration/invite">Back to invitations</a>
  </section></main>;
}
