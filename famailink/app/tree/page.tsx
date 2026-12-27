import { redirect } from "next/navigation";
import { getRecomputeStatus } from "@/lib/access/recompute";
import { getCurrentViewerAccess } from "@/lib/access/current";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { buildPersonContentForAccess, buildTreeLabSnapshot } from "@/lib/family/store";
import { TreeClient } from "@/components/TreeClient";
import { loadNetwork } from "@/lib/family/network.server";
import { listBlockedPersonIds } from "@/lib/access/blocks";
import "./tree.css";

export default async function TreePage({
  searchParams,
}: {
  searchParams: Promise<{ personId?: string; focus?: string; welcome?: string; addParent?: string }>;
}) {
  const session = await getSessionFromCookieStore();
  if (!session) redirect("/login");

  if ((await searchParams).welcome === "1") redirect("/?tour=welcome");
  const [snapshot, recomputeStatus, { visibilityRows, subscriptionRows }, network, blocked] = await Promise.all([
    buildTreeLabSnapshot(session.personId),
    getRecomputeStatus(session.personId),
    getCurrentViewerAccess(session.personId),
    loadNetwork(session.personId).catch(() => undefined),
    listBlockedPersonIds(session.personId),
  ]);
  const personIds = Array.from(
    new Set([
      snapshot.viewer.personId,
      ...Object.values(snapshot.buckets).flatMap((people) => people.map((person) => person.personId)),
    ]),
  );
  const personContentById = await buildPersonContentForAccess({
    viewerPersonId: session.personId,
    personIds,
  });

  const { personId: target, focus, addParent } = await searchParams;
  const initialPersonId = target && personIds.includes(target) ? target : undefined;
  return (
    <TreeClient
      key={initialPersonId || focus}
      addParent={!!focus && personIds.includes(focus) && addParent === "1"}
      initialPersonId={initialPersonId}
      initialFocus={focus && personIds.includes(focus) ? focus : undefined}
      pathIds={personIds.filter((id) => !blocked.includes(id))}
      network={network}
      session={{
        username: session.username,
        personId: session.personId,
      }}
      snapshot={snapshot}
      recomputeStatus={recomputeStatus}
      visibilityRows={visibilityRows}
      subscriptionRows={subscriptionRows}
      personContentById={personContentById}
    />
  );
}
