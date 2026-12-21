import { redirect } from "next/navigation";
import { getRecomputeStatus } from "@/lib/access/recompute";
import { getCurrentViewerAccess } from "@/lib/access/current";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { buildPersonContentForAccess, buildTreeLabSnapshot } from "@/lib/family/store";
import { TreeClient } from "@/components/TreeClient";

export default async function TreePage({ searchParams }: { searchParams: Promise<{ personId?: string }> }) {
  const session = await getSessionFromCookieStore();
  if (!session) redirect("/login");

  const [snapshot, recomputeStatus, { visibilityRows, subscriptionRows }] = await Promise.all([
    buildTreeLabSnapshot(session.personId),
    getRecomputeStatus(session.personId),
    getCurrentViewerAccess(session.personId),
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

  const target = (await searchParams).personId;
  const initialPersonId = target && personIds.includes(target) ? target : undefined;
  return (
    <TreeClient
      key={initialPersonId}
      initialPersonId={initialPersonId}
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
