import { redirect } from "next/navigation";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { invitationConfig } from "@/lib/auth/passkey-config";
import { canAdministerInvites } from "@/lib/invite/store";

import { deliveryStatus } from "@/lib/auth/pilot-delivery";


async function coordinator(){
  const session=await getSessionFromCookieStore();
  if(!session || session.personId!==invitationConfig()?.coordinator || !await canAdministerInvites(session.personId)) redirect("/login");
  return session;
}

export default async function Review(){
  await coordinator();
  const notices=await deliveryStatus();
  return <main className="login-shell"><section className="login-card">
    <h1 className="title">Registration notices</h1>
    {!notices.length && <p>No passkeys registered by invitation yet.</p>}
    {notices.map(row=><p key={row.INVITE_ID+row.RECIPIENT}>{row.DISPLAY_NAME} · {row.RECIPIENT==="member"?"Member":"Your copy"} — {
        row.DELIVERY_STATE==="review" || (row.DELIVERY_STATE==="sending" && Date.parse(row.ATTEMPTED_AT)<Date.now()-300000)
          ?"Check delivery before retrying":row.DELIVERY_STATE}</p>)}
    <a href="/administration/invite">Back to invitations</a>
  </section></main>;
}
