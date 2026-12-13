import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { changeGroupMembership, type MemberAction } from "@/lib/conversations/membership";

export async function POST(request: NextRequest, context: { params: Promise<{ circleId: string }> }) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  const body = await request.json().catch(() => null);
  if (!body || !["leave", "remove", "transfer", "mute", "unmute"].includes(body.action)
    || (body.targetPersonId !== undefined && typeof body.targetPersonId !== "string")) {
    return NextResponse.json({ error: "invalid_member_action" }, { status: 400 });
  }
  try {
    return NextResponse.json(await changeGroupMembership({ actorPersonId: session.personId,
      circleId: (await context.params).circleId, action: body.action as MemberAction, targetPersonId: body.targetPersonId }));
  } catch (error) {
    const message = error instanceof Error ? error.message : "membership_change_failed";
    const status = message === "group_owner_required" ? 403 : message.endsWith("not_found") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
