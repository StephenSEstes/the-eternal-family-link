import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { listActivePushSubscriptionsForPerson } from "@/lib/notifications/store";
import { sendWebPushMessage } from "@/lib/notifications/webpush";

export async function POST(request:NextRequest) {
  const {session,unauthorized}=await requireRouteSession(request);
  if (!session) return unauthorized;
  if (!request.headers.get("content-type")?.startsWith("application/json")) return new Response(null,{status:415});
  const input=await request.json().catch(()=>null);
  const registered=await listActivePushSubscriptionsForPerson(session.personId);
  const device=registered.find(s=>s.endpoint===input?.endpoint);
  if (!device) return NextResponse.json({error:"device_not_registered"},{status:404});
  try {
    await sendWebPushMessage(device,{title:"Famailink",body:"Test notification received on this device.",url:"/administration",tag:"famailink-test"});
    return NextResponse.json({accepted:true});
  } catch { return NextResponse.json({error:"test_failed"},{status:502}); }
}
