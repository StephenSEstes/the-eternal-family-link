import { announcementDirectory } from "@/lib/home/announcements.server";
import { after, NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { measureRequest } from "@/lib/oci/client";
import { runViewerRecompute } from "@/lib/access/recompute";
import { parseItem, todayInZone } from "@/lib/home/calendar";
import { publishHomeItem, readHome, updateHomeSubscriptions } from "@/lib/home/store";

function respond(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function home(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  const viewer = session.personId;
  let today: string;
  try {
    today = todayInZone(request.nextUrl.searchParams.get("zone") || "UTC");
  } catch {
    return respond({ error: "invalid_zone" }, 400);
  }
  try {
    if (request.method === "GET" && request.nextUrl.searchParams.get("audience")==="1") return respond(await announcementDirectory(viewer));
    if (request.method === "GET") return respond(await readHome(viewer, today));
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
      return respond({ error: "invalid_content_type" }, 415);
    }
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return respond({ error: "invalid_input" }, 400);
    if (request.method === "PATCH") {
      if (!await updateHomeSubscriptions(viewer, body.changes)) return respond({ error: "invalid_subscriptions" }, 400);
      // The Home read checks live rules. Refresh the diagnostic maps separately.
      after(async () => {
        try { await runViewerRecompute({ viewerPersonId: viewer, reason: "home_subscriptions_saved" }); }
        catch { console.error("Home subscription map refresh failed"); }
      });
      return respond({ ok: true });
    }
    const item = parseItem(body, today);
    if (!item) return respond({ error: "invalid_item" }, 400);
    if (!await publishHomeItem(viewer, item)) return item.kind==="announcement"?respond({error:"audience_changed"},409):respond({ error: "group_unavailable" }, 404);
    return respond({ ok: true });
  } catch (error) {
    console.error("Home request failed", (error as { code?: string }).code);
    return respond({ error: "home_unavailable" }, 503);
  }
}
export async function GET(request: NextRequest) {
  return measureRequest("home", () => home(request));
}
export { home as POST, home as PATCH };
