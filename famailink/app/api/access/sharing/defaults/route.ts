import { NextRequest, NextResponse } from "next/server";
import { runViewerRecompute } from "@/lib/access/recompute";
import { listShareDefaults, replaceShareDefaults } from "@/lib/access/store";
import { parseShareDefaultRows } from "@/lib/access/validation";
import { requireRouteSession } from "@/lib/auth/guards";

export async function GET(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;

  const rows = await listShareDefaults(session.personId);
  return NextResponse.json({ rows });
}

export async function PUT(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;

  const payload = await request.json().catch(() => null);
  let rows: ReturnType<typeof parseShareDefaultRows>;
  try {
    rows = parseShareDefaultRows(payload);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "invalid_payload" },
      { status: 400 },
    );
  }

  try {
    await replaceShareDefaults(session.personId, rows);
    const recompute = await runViewerRecompute({
      viewerPersonId: session.personId,
      reason: "sharing_defaults_saved",
    });
    return NextResponse.json({ ok: true, recompute });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "save_failed" },
      { status: 500 },
    );
  }
}
