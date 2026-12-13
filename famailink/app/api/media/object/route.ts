import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { canReadMediaObject } from "@/lib/media/access";
import { createOciObjectReadUrl } from "@/lib/oci/object-storage";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", Vary: "Cookie" };
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) {
    Object.entries(headers).forEach(([key, value]) => unauthorized.headers.set(key, value));
    return unauthorized;
  }
  const key = request.nextUrl.searchParams.get("key")?.trim() ?? "";
  if (!key || !await canReadMediaObject(session.personId, key)) {
    return NextResponse.json({ error: "not_found" }, { status: 404, headers });
  }
  try {
    return new NextResponse(null, { status: 307, headers: { ...headers, Location: await createOciObjectReadUrl(key) } });
  } catch {
    return NextResponse.json({ error: "media_unavailable" }, { status: 503, headers });
  }
}
