import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { loadMemory, memorySource } from "@/lib/media/memories.server";
import { analyzeMemory } from "@/lib/media/memory-analysis.server";

export const maxDuration = 60;
function respond(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}
async function memories(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  const viewer = session.personId;
  const fileId = request.nextUrl.searchParams.get("fileId")?.trim() || "";
  const postId = request.nextUrl.searchParams.get("postId")?.trim() || "";
  const analyze = request.method === "POST";
  if (fileId.length > 512 || postId.length > 128 || (analyze && (!fileId || !postId)))
    return respond({ error: "invalid_photo" }, 400);
  try {
    const row = await memorySource(viewer, fileId, postId);
    if (!row) return respond({ error: "unavailable" }, 404);
    if (!analyze) return respond(await loadMemory(viewer, row));
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
      return respond({ error: "invalid_type" }, 415);
    const body = await request.json().catch(() => null);
    if (
      typeof body?.match !== "boolean" ||
      (body.landmarks !== undefined && typeof body.landmarks !== "boolean")
    )
      return respond({ error: "invalid_request" }, 400);
    const result = await analyzeMemory(viewer, row, body.match, body.landmarks === true, body.remember === true);
    if (!(await memorySource(viewer, fileId, postId))) return respond({ error: "unavailable" }, 404);
    return respond(result);
  } catch (error) {
    console.error("Photo Memories unavailable", (error as { code?: string }).code);
    return respond({ error: "unavailable" }, 503);
  }
}
export { memories as GET, memories as POST };
