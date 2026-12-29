import { redirect } from "next/navigation";
import { measureRequest } from "@/lib/oci/client";
import { getCurrentViewerAccess } from "@/lib/access/current";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { buildTreeLabSnapshot } from "@/lib/family/store";
import { TreeClient } from "@/components/TreeClient";
import { loadNetwork } from "@/lib/family/network.server";
import { listBlockedPersonIds } from "@/lib/access/blocks";
import "./tree.css";

type TreePageProps = {
  searchParams: Promise<{ personId?: string; focus?: string; welcome?: string; addParent?: string }>;
};

export default async function TreePage(props: TreePageProps) {
  return measureRequest("tree", () => loadTree(props));
}

async function loadTree({ searchParams }: TreePageProps) {
  const session = await getSessionFromCookieStore();
  if (!session) redirect("/login");

  const { personId: target, focus, addParent, welcome } = await searchParams;
  if (welcome === "1") redirect("/?tour=welcome");
  const [snapshot, { visibilityRows, subscriptionRows }, network, blocked] = await Promise.all([
    buildTreeLabSnapshot(session.personId),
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
      visibilityRows={visibilityRows}
      subscriptionRows={subscriptionRows}
    />
  );
}
