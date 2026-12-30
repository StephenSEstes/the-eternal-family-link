export type MessageTarget = { kind: "private"; id: string; name: string } | { kind: "group"; id: string; name: string; size: number };

export async function sendCalendarMessage(target: MessageTarget, viewer: string, viewerName: string, title: string, text: string, requestId:string, recipients:string[], preparePhoto?:true) {
  async function post(url: string, body: object) {
    const response = await fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({...body,viewer}),
    });
    if (response.status === 401) throw new Error("Your session ended. Sign in again to send.");
    if (response.status === 400 || response.status === 404) {
      throw new Error("Couldn’t send to this recipient. Check your access in Share.");
    }
    if (!response.ok) throw new TypeError();
    return response.json();
  }

  const circles = "/api/conversations/circles";
  let groupId = target.id;
  if (target.kind === "private") {
    const { circle } = await post(circles, {
      memberPersonIds: [target.id], title: [viewerName, target.name].filter(Boolean).join(" & "),
    });
    const members = new Set(circle?.members?.map((p: { personId: string }) => p.personId));
    if (!circle?.circleId || members.size !== 2 || !members.has(viewer) || !members.has(target.id)) {
      throw new Error("Couldn’t confirm the private recipients. Nothing was sent.");
    }
    groupId = circle.circleId;
  }
  const { conversation } = await post(`${circles}/${encodeURIComponent(groupId)}/conversations`, {
    title, initialMessage: text, requestId, recipients,
    preparePhoto,
    prepareDraft: !text && !preparePhoto && target.kind==="private" && title==="Private messages" || undefined,
    directRecipient:target.kind==="private"?target.id:undefined,
  });
  if (!conversation?.conversationId) throw new TypeError();
  return {groupId,topic:conversation.conversationId as string};
}
