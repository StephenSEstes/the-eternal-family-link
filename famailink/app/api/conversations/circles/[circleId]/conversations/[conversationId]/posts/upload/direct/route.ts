import { after, NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { canAccessConversation } from "@/lib/conversations/store";
import { actorFromSession, isRecord } from "@/lib/conversations/route-helpers";
import { finalizeDirectUpload, prepareDirectUpload } from "@/lib/media/direct-upload.server";
import { dispatchPendingPushNotifications, queueConversationActivityNotifications } from "@/lib/notifications/store";

export const maxDuration = 120;
type Context = { params: Promise<{ circleId: string; conversationId: string }> };
export async function POST(request: NextRequest, context: Context) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  const { circleId, conversationId } = await context.params;
  if (!await canAccessConversation({ circleId, conversationId, personId: session.personId })) return NextResponse.json({ error: "conversation_not_found" }, { status: 404 });
  const body = await request.json().catch(() => null);
  if (!isRecord(body)) return NextResponse.json({ error: "invalid_upload_metadata" }, { status: 400 });
  try {
    const scope = { session, circleId, conversationId };
    if (body.action === "prepare") return NextResponse.json(await prepareDirectUpload(scope, body), { headers: { "Cache-Control": "no-store" } });
    if (body.action !== "finalize") return NextResponse.json({ error: "invalid_upload_action" }, { status: 400 });
    const result = await finalizeDirectUpload(scope, body.ticket);
    if (!result.post.replayed && !("albumContinuation" in result.post && result.post.albumContinuation)) after(async () => {
      try {
        await queueConversationActivityNotifications({ actor: actorFromSession(session), circleId, conversationId,
          eventType: "message_posted", entityType: "share_post", entityId: result.post.postId,
          previewText: result.post.caption || result.post.media?.fileName || "Photo" });
        await dispatchPendingPushNotifications(25);
      } catch { /* Delivery stays best-effort after publication. */ }
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const known = new Set(["audience_changed","reply_unavailable","invalid_upload_metadata", "invalid_upload_ticket", "upload_ticket_expired", "upload_not_received", "upload_size_mismatch", "upload_checksum_mismatch", "upload_object_conflict", "upload_post_removed", "upload_scope_mismatch"]);
    const code = error instanceof Error && known.has(error.message) ? error.message : "upload_finalize_failed";
    return NextResponse.json({ error: code }, { status: code === "upload_finalize_failed" ? 503 : code === "upload_not_received" ? 409 : 400 });
  }
}
