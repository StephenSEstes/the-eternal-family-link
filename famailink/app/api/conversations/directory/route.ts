import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { CATEGORY_LABELS, CATEGORY_ORDER, listRelatedFamilyPeople } from "@/lib/family/store";
import { measureRequest } from "@/lib/oci/client";

function addToSet(map: Map<string, Set<string>>, key: string, personId: string) {
  const current = map.get(key) ?? new Set<string>();
  current.add(personId);
  map.set(key, current);
}

async function directory(viewerPersonId: string) {
  const people = await listRelatedFamilyPeople(viewerPersonId);
  const allByRelationship = new Map<string, Set<string>>();
  const maternalByRelationship = new Map<string, Set<string>>();
  const paternalByRelationship = new Map<string, Set<string>>();
  for (const person of people) {
    for (const relationship of person.relationships) {
      addToSet(allByRelationship, relationship.category, person.personId);
      if (relationship.lineageSides.includes("maternal") || relationship.lineageSides.includes("both")) {
        addToSet(maternalByRelationship, relationship.category, person.personId);
      }
      if (relationship.lineageSides.includes("paternal") || relationship.lineageSides.includes("both")) {
        addToSet(paternalByRelationship, relationship.category, person.personId);
      }
    }
  }
  const relationshipOptions = [
    {
      key: "everyone",
      label: "Everyone",
      personIds: people.filter((person) => person.personId !== viewerPersonId).map((person) => person.personId),
      maternalPersonIds: [] as string[],
      paternalPersonIds: [] as string[],
      supportsSides: false,
    },
    ...CATEGORY_ORDER.filter((category) => category !== "self").map((category) => ({
      key: category,
      label: CATEGORY_LABELS[category],
      personIds: Array.from(allByRelationship.get(category) ?? []),
      maternalPersonIds: Array.from(maternalByRelationship.get(category) ?? []),
      paternalPersonIds: Array.from(paternalByRelationship.get(category) ?? []),
      supportsSides:
        (maternalByRelationship.get(category)?.size ?? 0) > 0 || (paternalByRelationship.get(category)?.size ?? 0) > 0,
    })),
  ].filter((option) => option.personIds.length > 0);
  return {
    people: people.map(({ personId, displayName }) => ({ personId, displayName })),
    relationshipOptions,
  };
}

export async function GET(request: NextRequest) {
  return measureRequest("group-directory", async () => {
    const { session, unauthorized } = await requireRouteSession(request);
    if (!session) return unauthorized;
    const headers = { "Cache-Control": "private, no-store" };
    try {
      return NextResponse.json(await directory(session.personId), { headers });
    } catch {
      return NextResponse.json({ error: "directory_unavailable" }, { status: 503, headers });
    }
  });
}
