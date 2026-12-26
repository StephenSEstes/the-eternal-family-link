import { redirect } from "next/navigation";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { inPasskeyPilot } from "@/lib/auth/passkey-config";
import { readPasskey } from "@/lib/auth/passkey-store";
import { PasskeySetup } from "@/components/PasskeySetup";

export default async function Passkeys({searchParams}:{searchParams:Promise<{welcome?:string}>}) {
  const session=await getSessionFromCookieStore();
  if (!session) redirect("/login?managePasskey=1");
  if (!inPasskeyPilot(session.personId)) redirect("/");
  const welcome=(await searchParams).welcome==="1";
  const key=await readPasskey(session.personId).catch(()=>undefined);
  const recent=Boolean(session.passwordVerifiedAt && !session.passkeyId && Date.now()-session.passwordVerifiedAt<300000);
  return <PasskeySetup welcome={welcome} username={session.username} recent={recent}
    unavailable={key===undefined} registered={key?.ACCOUNT_VERSION===session.credentialVersion}/>;
}
