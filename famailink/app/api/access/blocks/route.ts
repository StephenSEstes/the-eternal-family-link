import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { listOwnBlocks, setPersonBlock } from "@/lib/access/blocks";
export async function GET(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  return NextResponse.json({ people: await listOwnBlocks(session.personId) });
}
export async function PUT(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  const body = await request.json().catch(() => null);
  if (!body || typeof body.personId !== "string" || typeof body.blocked !== "boolean") {
    return NextResponse.json({ error: "invalid_block" }, { status: 400 });
  }
  try {
    await setPersonBlock(session.personId, body.personId.trim(), body.blocked);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "block_failed" }, { status: 400 });
  }
}
