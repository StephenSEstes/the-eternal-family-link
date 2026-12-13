import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { canAdministerInvites } from "@/lib/invite/store";
import { setAppAccountEnabled } from "@/lib/access/accounts";
export async function PUT(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  if (!await canAdministerInvites(session.personId)) return NextResponse.json({ error: "admin_required" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.personId !== "string" || typeof body.enabled !== "boolean") return NextResponse.json({ error: "invalid_account_change" }, { status: 400 });
  try {
    await setAppAccountEnabled(session.personId, body.personId, body.enabled);
    return NextResponse.json({ ok: true });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "account_change_failed" }, { status: 400 }); }
}
