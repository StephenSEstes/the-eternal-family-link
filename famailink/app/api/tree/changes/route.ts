import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { Duplicate, familyBoard, processDue, saveChange } from "@/lib/family/changes.server";
import { FamilyError } from "@/lib/family/network";

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
export async function GET(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  try {
    await processDue();
    return reply(await familyBoard(session.personId));
  } catch {
    return reply({ message: "Could not load family activity." }, 503);
  }
}

export async function POST(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  try {
    return reply(await saveChange(session.personId, await request.json()));
  } catch (e) {
    if (e instanceof Duplicate) return reply({ message: e.message, matches: e.ids, exact: e.exact }, 409);
    if (e instanceof FamilyError) return reply({ message: e.message }, 400);
    return reply({ message: "Could not finish. Retry or check family activity." }, 503);
  }
}
