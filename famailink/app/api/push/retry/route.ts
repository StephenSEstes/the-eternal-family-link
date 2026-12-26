import { dispatchPendingPushNotifications } from "@/lib/notifications/store";
import { dispatchRegistrationNotices } from "@/lib/auth/pilot-delivery";

export const dynamic="force-dynamic";
export const maxDuration=30;

export async function GET(request:Request) {
  const token=process.env.CRON_SECRET;
  if (!token || request.headers.get("authorization")!=="Bearer "+token) return new Response(null,{status:401});
  await dispatchRegistrationNotices().catch(()=>console.error("Registration notice retry needs review"));
  return Response.json(await dispatchPendingPushNotifications(50),{headers:{"cache-control":"no-store"}});
}
