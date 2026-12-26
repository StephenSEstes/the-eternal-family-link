import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { FamilyError } from "@/lib/family/network";
import { updatePrompt } from "@/lib/family/life.server";

export async function POST(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  const body = await request.json().catch(() => null);
  if (!body || body.personId !== session.personId)
    return NextResponse.json({ message: "Refresh your session." }, { status: 400 });
  try {
    await updatePrompt(session.personId, body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof FamilyError ? error.message : "Could not save suggestion." },
      { status: error instanceof FamilyError ? 400 : 503 },
    );
  }
}
