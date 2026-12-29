import { redirect } from "next/navigation";
import { measureRequest } from "@/lib/oci/client";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { listConversationCirclesForPerson } from "@/lib/conversations/store";
import { ConversationsClient } from "@/components/ConversationsClient";

type ConversationsPageProps = {
  searchParams: Promise<{
    circleId?: string;
    conversationId?: string;
    postId?: string;
    commentId?: string;
  }>;
};

function normalize(value?: string) {
  return String(value ?? "").trim();
}

export default async function ConversationsPage(props: ConversationsPageProps) {
  return measureRequest("share", () => loadShare(props));
}

async function loadShare({ searchParams }: ConversationsPageProps) {
  const session = await getSessionFromCookieStore();
  const params = await searchParams;
  if (!session) {
    const circleId = normalize(params.circleId);
    const conversationId = normalize(params.conversationId);
    redirect(circleId && conversationId ? "/login?" + new URLSearchParams({ circleId, conversationId }) : "/login");
  }
  const circles = await listConversationCirclesForPerson(session.personId);
  return (
    <ConversationsClient
      key={session.personId}
      session={{
        username: session.username,
        personId: session.personId,
      }}
      initialCircles={circles}
      initialCircleId={normalize(params.circleId)}
      initialConversationId={normalize(params.conversationId)}
      sourcePost={normalize(params.postId)}
      sourceReply={normalize(params.commentId)}
    />
  );
}
