import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { parseDraft, validCursor } from "@/lib/suggestions";
import { readSuggestions, saveSuggestion } from "@/lib/suggestions.server";

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function suggestions(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  try {
    if (request.method === "GET") {
      const before = request.nextUrl.searchParams.get("before") ?? "";
      if (before && !validCursor(before)) return reply({ error: "invalid_cursor" }, 400);
      const page = await readSuggestions(session.personId, before);
      return page ? reply(page) : reply({ error: "forbidden" }, 403);
    }
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
      return reply({ error: "invalid_content_type" }, 415);
    }
    const draft = parseDraft(await request.json().catch(() => null));
    if (!draft) return reply({ error: "invalid_submission" }, 400);
    const result = await saveSuggestion(session.personId, draft);
    if (result === "forbidden") return reply({ error: result }, 403);
    if (result === "conflict") return reply({ error: result }, 409);
    return reply({ ok: true }, result === "saved" ? 201 : 200);
  } catch (error) {
    console.error("Suggestion request failed", (error as {code?: string}).code);
    return reply({ error: "unavailable" }, 503);
  }
}

export { suggestions as GET, suggestions as POST };
