import { after, NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { createConversationPost, listConversationPosts } from "@/lib/conversations/store";
import { actorFromSession, isRecord, jsonError, normalize, sendReview } from "@/lib/conversations/route-helpers";
import { dispatchPendingPushNotifications, queueConversationActivityNotifications } from "@/lib/notifications/store";
import { PILOT_ID } from "@/lib/whatsapp/transcript";

type RouteContext = {
  params: Promise<{ circleId: string; conversationId: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;

  const { circleId, conversationId } = await context.params;
  try {
    const beforeImport = conversationId === PILOT_ID ? request.nextUrl.searchParams.get("beforeImport") || undefined : undefined;
    const since = request.nextUrl.searchParams.get("since");
    if (since && (!Number.isFinite(Date.parse(since)) || new Date(since).toISOString()!==since)) {
      return NextResponse.json({error:"invalid_since"},{status:400});
    }
    const posts = await listConversationPosts({
      circleId,
      conversationId,
      personId: session.personId,
      beforeImport,
      since: since || undefined,
    });
    if (conversationId === PILOT_ID && !since) {
      const history = posts.filter(p=>p.postId.startsWith("wa-"));
      if (history.length > 100) {
        return NextResponse.json({ posts: posts.filter(p=>p !== history[0]), older:history[1].postId });
      }
    }
    return NextResponse.json({ posts });
  } catch (error) {
    return jsonError(error, "load_posts_failed");
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;

  const { circleId, conversationId } = await context.params;
  const payload = await request.json().catch(() => null);
  if (!isRecord(payload)) {
    return NextResponse.json({ error: "payload_must_be_object" }, { status: 400 });
  }

  try {
    const actor = actorFromSession(session);
    const post = await createConversationPost({
      actor,
      review:sendReview(payload,session.personId),
      circleId,
      conversationId,
      caption: normalize(payload.caption),
    });
    if(!post.replayed)after(async () => {
      try {
        await queueConversationActivityNotifications({
          actor,
          circleId,
          conversationId,
          eventType: "message_posted",
          entityType: "share_post",
          entityId: post.postId,
          previewText: post.caption,
        });
        await dispatchPendingPushNotifications(25);
      } catch {
        // Best-effort background delivery only.
      }
    });
    return NextResponse.json({ post });
  } catch (error) {
    return jsonError(error, "create_post_failed", 400);
  }
}
