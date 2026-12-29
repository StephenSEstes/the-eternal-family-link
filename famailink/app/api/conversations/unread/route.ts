import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { countUnreadForPerson } from "@/lib/conversations/store";
import { refreshInbox } from "@/lib/home/inbox.server";
import { measureRequest } from "@/lib/oci/client";

export async function GET(request: NextRequest) {
  return measureRequest("unread", async () => {
    const { session, unauthorized } = await requireRouteSession(request);
    if (!session) return unauthorized;
    const headers = { "Cache-Control": "private, no-store" };
    try {
      if (request.nextUrl?.searchParams.get("home") === "1") {
        const inbox = await refreshInbox(session.personId);
        return NextResponse.json({ ...inbox, viewer: session.personId }, { headers });
      }
      const unread = await countUnreadForPerson(session.personId);
      return NextResponse.json({ unread }, { headers });
    } catch {
      return NextResponse.json({ error: "unread_unavailable" }, { status: 503, headers });
    }
  });
}
