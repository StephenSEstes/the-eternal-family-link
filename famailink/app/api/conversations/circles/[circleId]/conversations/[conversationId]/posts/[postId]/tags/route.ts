import { validReview } from "@/lib/media/memories";
import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { replaceConversationPostTags } from "@/lib/conversations/store";
import { actorFromSession, isRecord, normalize, readStringArray } from "@/lib/conversations/route-helpers";

type RouteContext = {
  params: Promise<{ circleId: string; conversationId: string; postId: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;

  const payload: unknown = await request.json().catch(() => null);
  // The store replaces the entire form, including person links. Only explicit empties may clear it.
  if (!isRecord(payload) || !Array.isArray(payload.personIds)
    || !payload.personIds.every((id) => typeof id === "string" && id.trim())
    || typeof payload.label !== "string" || typeof payload.description !== "string" || typeof payload.photoDate !== "string") {
    return NextResponse.json({ error: "A complete photo details form is required. Reopen the photo and try again." }, { status: 400 });
  }
  const ids=readStringArray(payload.personIds);
  const review=payload.review;
  if(ids.length>500||payload.label.length>512||payload.description.length>12000||
    (review!==undefined&&!validReview(review,ids,payload.photoDate.trim()))) {
    return NextResponse.json({error:"Invalid photo details. Check the date and people."},{status:400});
  }
  const { circleId, conversationId, postId } = await context.params;
  try {
    const result = await replaceConversationPostTags({
      actor: actorFromSession(session),
      circleId,
      conversationId,
      postId,
      personIds: ids, review,
      label: normalize(payload.label),
      description: normalize(payload.description),
      photoDate: normalize(payload.photoDate),
    });
    return NextResponse.json(result);
  } catch (error) {
    if(error instanceof Error && error.message==="stale_photo")return NextResponse.json({error:"This photo changed. Reopen it to review the latest details."},{status:409});
    return NextResponse.json({error:"Unable to save. Check access and try again."},{status:400});
  }
}
