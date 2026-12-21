// Only carry the two known conversation identifiers through sign-in.
export function loginDestination(search: string) {
  const params = new URLSearchParams(search);
  const circleId = params.get("circleId")?.trim();
  const conversationId = params.get("conversationId")?.trim();
  return circleId && conversationId
    ? "/conversations?" + new URLSearchParams({ circleId, conversationId })
    : "/";
}
