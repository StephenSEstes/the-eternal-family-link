import "server-only";
import { cache } from "react";
import { computeDerivedMapsForViewer } from "@/lib/access/preview";

// React cache deduplicates server-component reads within one render, never across users/requests.
// Persisted derived maps are diagnostics only, not an authorization boundary.
export const getCurrentViewerAccess = cache(async (viewerPersonId: string) => {
  const maps = await computeDerivedMapsForViewer(viewerPersonId);
  return {
    visibilityRows: maps.visibilityRows.map((row) => ({ ...row, mapId: `${maps.mapVersion}:${row.targetPersonId}` })),
    subscriptionRows: maps.subscriptionRows.map((row) => ({ ...row, mapId: `${maps.mapVersion}:${row.targetPersonId}` })),
  };
});
