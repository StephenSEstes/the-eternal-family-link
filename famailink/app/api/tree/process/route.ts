import { processDue } from "@/lib/family/changes.server";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function GET(request: Request) {
  const token = process.env.CRON_SECRET;
  if (!token || request.headers.get("authorization") !== "Bearer " + token)
    return new Response(null, { status: 401 });
  const result = await processDue();
  return Response.json(result, { status: result.failed ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
