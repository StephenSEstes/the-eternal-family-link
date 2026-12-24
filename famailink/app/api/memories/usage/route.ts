import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { canAdministerInvites } from "@/lib/invite/store";
import { approveVision, visionUsage } from "@/lib/media/vision-budget.server";

function respond(value: unknown, status = 200) {
  return NextResponse.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function usage(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  try {
    if (!await canAdministerInvites(session.personId)) return respond({ error: "admin_required" }, 403);
    if (request.method === "GET") return respond(await visionUsage());
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
      return respond({ error: "invalid_type" }, 415);
    const body = await request.json().catch(() => null);
    if (typeof body?.personId !== "string" || !body.personId || body.personId.length > 512 ||
        typeof body.day !== "string" || !Number.isSafeInteger(body.extra) || body.extra < 0)
      return respond({ error: "invalid_approval" }, 400);
    const approved = await approveVision(session.personId, body.personId, body.day, body.extra);
    return approved ? respond({ ok: true }) : respond({ error: "refresh_required" }, 409);
  } catch {
    return respond({ error: "usage_unavailable" }, 503);
  }
}
export { usage as GET, usage as PUT };
