import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { markConversationRead } from "@/lib/conversations/store";
import { jsonError } from "@/lib/conversations/route-helpers";

type RouteContext = {
  params: Promise<{ circleId: string; conversationId: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;

  const { circleId, conversationId } = await context.params;
  try {
    const body = await request.json().catch(()=>null);
    const through = body?.through;
    if (through && (typeof through!=="string" || !Number.isFinite(Date.parse(through)) || new Date(through).toISOString()!==through)) {
      return NextResponse.json({error:"invalid_read_time"},{status:400});
    }
    const ok = await markConversationRead({
      through: through || undefined,
      circleId,
      conversationId,
      personId: session.personId,
    });
    return NextResponse.json({ ok });
  } catch (error) {
    return jsonError(error, "mark_read_failed");
  }
}
