import { after, NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { createCircleConversation, listCircleConversations } from "@/lib/conversations/store";
import { actorFromSession, isRecord, jsonError, normalize, readStringArray } from "@/lib/conversations/route-helpers";
import { dispatchPendingPushNotifications, queueConversationActivityNotifications } from "@/lib/notifications/store";

type RouteContext = {
  params: Promise<{ circleId: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;

  const { circleId } = await context.params;
  try {
    const conversations = await listCircleConversations({
      circleId,
      personId: session.personId,
    });
    return NextResponse.json({ conversations });
  } catch (error) {
    return jsonError(error, "load_conversations_failed");
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;

  const { circleId } = await context.params;
  const payload = await request.json().catch(() => null);
  if (!isRecord(payload) || (payload.viewer!==undefined && payload.viewer!==session.personId)) {
    return NextResponse.json({ error: "payload_must_be_object" }, { status: 400 });
  }

  try {
    const actor = actorFromSession(session);
    const requestId=normalize(payload.requestId);
    const preparePhoto=payload.preparePhoto===true && !!requestId && !!normalize(payload.directRecipient)
      && normalize(payload.title)==="Photo" && !normalize(payload.initialMessage);
    const prepareDraft=payload.prepareDraft===true&&!!requestId&&!normalize(payload.initialMessage)
      && normalize(payload.title)===(normalize(payload.directRecipient)?"Private messages":"General");
    if((payload.viewer!==undefined||payload.directRecipient!==undefined||payload.recipients!==undefined||requestId)
       && (payload.viewer!==session.personId||!/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/i.test(requestId)
         || !Array.isArray(payload.recipients)||(!preparePhoto&&!prepareDraft&&!normalize(payload.initialMessage)))){
      return NextResponse.json({error:"review_required"},{status:400});
    }
    const conversation = await createCircleConversation({
      actor,
      circleId,
      title: normalize(payload.title),
      initialMessage: normalize(payload.initialMessage),
      ...(requestId?{review:{requestId,recipients:readStringArray(payload.recipients),direct:normalize(payload.directRecipient)}}:{}),
    });
    if(!preparePhoto&&!prepareDraft&&!conversation.replayed)after(async () => {
      try {
        await queueConversationActivityNotifications({
          actor,
          circleId,
          conversationId: conversation.conversationId,
          eventType: conversation.appendedPost?"message_posted":"conversation_created",
          entityType: conversation.appendedPost?"share_post":"share_conversation",
          entityId: conversation.appendedPost||conversation.conversationId,
          previewText: normalize(payload.initialMessage) || conversation.title,
        });
        await dispatchPendingPushNotifications(25);
      } catch {
        // Best-effort background delivery only.
      }
    });
    return NextResponse.json({ conversation });
  } catch (error) {
    return jsonError(error, "create_conversation_failed", 400);
  }
}
