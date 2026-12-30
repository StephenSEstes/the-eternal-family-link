import "server-only";

import { listBlockedPersonIds } from "@/lib/access/blocks";
import { randomUUID } from "node:crypto";
import { mergeWithSystemShareDefaults } from "@/lib/access/defaults";
import {
  buildFamilyGraph,
  computeRelativeHitsForViewer,
  computeTreeHitsForViewer,
  listPeopleLite,
  listRelationshipsLite,
  serializeRelationshipHitMap,
} from "@/lib/family/store";
import {
  listAllShareDefaults,
  listViewerShareExceptions,
  listSubscriptionDefaults,
  listSubscriptionPersonExceptions,
} from "@/lib/access/store";
import type {
  AccessCatalogPayload,
  AccessPreview,
  DefaultLineageSelection,
  PreviewScopeKey,
  PreviewScopeResult,
  ProfileSubscriptionMapRow,
  ProfileVisibilityMapRow,
  ShareDefaultRule,
  SharePersonException,
  SubscriptionDefaultRule,
  SubscriptionPersonException,
} from "@/lib/access/types";
import { RELATIONSHIP_LABELS, type LineageSide, type RelationshipCategory } from "@/lib/model/relationships";
import type { Profile } from "@/lib/home/calendar";
import { familyConnections } from "@/lib/home/connections";

type HitMap = Map<RelationshipCategory, Set<LineageSide>>;

type ComputationState = {
  blockedPersonIds: Set<string>;
  graph: ReturnType<typeof buildFamilyGraph>;
  viewerHits: Map<string, HitMap>;
  subscriptionDefaults: SubscriptionDefaultRule[];
  subscriptionPersonExceptions: SubscriptionPersonException[];
  ownerDefaultsByOwner: Map<string, ShareDefaultRule[]>;
  ownerExceptionsByOwner: Map<string, SharePersonException[]>;
};

type ComputedTargetAccess = {
  preview: AccessPreview;
  visibilityRow: Omit<ProfileVisibilityMapRow, "mapId">;
  subscriptionRow: Omit<ProfileSubscriptionMapRow, "mapId">;
};

export type ComputedViewerMaps = {
  visibilityRows: Array<Omit<ProfileVisibilityMapRow, "mapId">>;
  subscriptionRows: Array<Omit<ProfileSubscriptionMapRow, "mapId">>;
  mapVersion: string;
  computedAt: string;
};

function normalize(value?: string) {
  return String(value ?? "").trim();
}

function nowIso() {
  return new Date().toISOString();
}

function sideMatches(selection: DefaultLineageSelection, sides: Set<LineageSide>) {
  if (selection === "none") return false;
  if (selection === "both") return sides.has("both") || sides.has("maternal") || sides.has("paternal");
  if (selection === "not_applicable") return sides.has("not_applicable");
  if (sides.has("both")) return true;
  return sides.has(selection);
}

export function evaluateSubscriptionDefault(
  rules: SubscriptionDefaultRule[],
  targetHits: HitMap | undefined,
): PreviewScopeResult {
  if (!targetHits) {
    return { allowed: false, source: "not_visible_in_tree" };
  }

  const matchedRules = rules.filter((rule) => {
    const sides = targetHits.get(rule.relationshipCategory);
    if (!sides) return false;
    return sideMatches(rule.lineageSelection, sides);
  });

  if (!matchedRules.length) {
    return { allowed: false, source: "no_matching_subscription_rule" };
  }

  return { allowed: true, source: "subscription_default_allow" };
}

function readExceptionScope(row: SharePersonException, scope: PreviewScopeKey) {
  if (scope === "vitals") return row.shareVitals;
  if (scope === "stories") return row.shareStories;
  if (scope === "media") return row.shareMedia;
  return row.shareConversations;
}

function hasScopedShareException(row: SharePersonException) {
  return (
    row.shareVitals !== null ||
    row.shareStories !== null ||
    row.shareMedia !== null ||
    row.shareConversations !== null
  );
}

function evaluateShareDefaultScope(
  rules: ShareDefaultRule[],
  viewerHitsFromOwner: HitMap | undefined,
  scope: PreviewScopeKey,
  ownerIsExtended: boolean,
): PreviewScopeResult {
  if (!viewerHitsFromOwner) {
    return { allowed: false, source: "not_visible_to_owner" };
  }
  // A connection can have a named category in only one direction. Preserve the
  // previous content boundary in both directions, except for personal details.
  if (viewerHitsFromOwner.has("extended_family")) {
    return { allowed: scope === "vitals", source: "extended_family_default" };
  }
  if (ownerIsExtended && scope !== "vitals") {
    return { allowed: false, source: "extended_family_default" };
  }

  const matchedRules = rules.filter((rule) => {
    const sides = viewerHitsFromOwner.get(rule.relationshipCategory);
    if (!sides) return false;
    return sideMatches(scope === "conversations" ? rule.conversationSide ?? rule.lineageSelection : rule.lineageSelection, sides);
  });

  if (!matchedRules.length) {
    return { allowed: false, source: "no_matching_share_rule" };
  }

  const allowed = matchedRules.some((rule) => {
    if (scope === "vitals") return rule.shareVitals;
    if (scope === "stories") return rule.shareStories;
    if (scope === "media") return rule.shareMedia;
    return rule.shareConversations;
  });

  return {
    allowed,
    source: allowed ? "share_default_allow" : "share_default_deny",
  };
}

export function evaluateSharingScopes(input: {
  viewerPersonId: string;
  ownerPersonId: string;
  ownerDefaults: ShareDefaultRule[];
  ownerPersonExceptions: SharePersonException[];
  viewerHitsFromOwner: HitMap | undefined;
  ownerIsExtended: boolean;
}): Record<PreviewScopeKey, PreviewScopeResult> {
  const personExceptions = input.ownerPersonExceptions.filter(
    (row) => normalize(row.targetPersonId) === normalize(input.viewerPersonId),
  );
  const effectiveOwnerDefaults = mergeWithSystemShareDefaults(input.ownerPersonId, input.ownerDefaults);

  const scopes: PreviewScopeKey[] = ["vitals", "stories", "media", "conversations"];
  const out = {} as Record<PreviewScopeKey, PreviewScopeResult>;
  for (const scope of scopes) {
    const scopedException = personExceptions.find((row) => readExceptionScope(row, scope) !== null);
    if (scopedException) {
      const allowed = readExceptionScope(scopedException, scope) === true;
      out[scope] = {
        allowed,
        source: allowed ? "share_person_exception_allow" : "share_person_exception_deny",
      };
      continue;
    }

    const denied = personExceptions.some((row) => row.effect === "deny" && !hasScopedShareException(row));
    if (denied) {
      out[scope] = { allowed: false, source: "share_person_exception_deny" };
      continue;
    }

    const allowed = personExceptions.some((row) => row.effect === "allow" && !hasScopedShareException(row));
    if (allowed) {
      out[scope] = { allowed: true, source: "share_person_exception_allow" };
      continue;
    }

    out[scope] = evaluateShareDefaultScope(effectiveOwnerDefaults, input.viewerHitsFromOwner, scope, input.ownerIsExtended);
  }

  return out;
}

function buildState(input: {
  blockedPersonIds: string[];
  people: Awaited<ReturnType<typeof listPeopleLite>>;
  relationships: Awaited<ReturnType<typeof listRelationshipsLite>>;
  subscriptionDefaults: SubscriptionDefaultRule[];
  subscriptionPersonExceptions: SubscriptionPersonException[];
  shareDefaults: ShareDefaultRule[];
  sharePersonExceptions: SharePersonException[];
  viewerPersonId: string;
}): ComputationState {
  const graph = buildFamilyGraph(input.people, input.relationships);
  const ownerDefaultsByOwner = new Map<string, ShareDefaultRule[]>();
  for (const row of input.shareDefaults) {
    const ownerPersonId = normalize(row.ownerPersonId);
    const current = ownerDefaultsByOwner.get(ownerPersonId) ?? [];
    current.push(row);
    ownerDefaultsByOwner.set(ownerPersonId, current);
  }

  const ownerExceptionsByOwner = new Map<string, SharePersonException[]>();
  for (const row of input.sharePersonExceptions) {
    const ownerPersonId = normalize(row.ownerPersonId);
    const current = ownerExceptionsByOwner.get(ownerPersonId) ?? [];
    current.push(row);
    ownerExceptionsByOwner.set(ownerPersonId, current);
  }

  return {
    blockedPersonIds: new Set(input.blockedPersonIds),
    graph,
    viewerHits: computeTreeHitsForViewer(input.viewerPersonId, graph),
    subscriptionDefaults: input.subscriptionDefaults,
    subscriptionPersonExceptions: input.subscriptionPersonExceptions,
    ownerDefaultsByOwner,
    ownerExceptionsByOwner,
  };
}

function buildSelfSharingScopes(): Record<PreviewScopeKey, PreviewScopeResult> {
  return {
    vitals: { allowed: true, source: "self" },
    stories: { allowed: true, source: "self" },
    media: { allowed: true, source: "self" },
    conversations: { allowed: true, source: "self" },
  };
}

function computeTargetAccess(input: {
  viewerPersonId: string;
  targetPersonId: string;
  state: ComputationState;
  computedAt: string;
  mapVersion: string;
}): ComputedTargetAccess {
  const viewerId = normalize(input.viewerPersonId);
  const targetId = normalize(input.targetPersonId);
  const targetPerson = input.state.graph.peopleById.get(targetId);
  const forward = input.state.viewerHits.get(targetId);
  const reverse = computeRelativeHitsForViewer(targetId, input.state.graph).get(viewerId);
  // The component is undirected. No second traversal is needed for the reverse fallback.
  const ownerHits: HitMap | undefined = reverse ?? (forward
    ? new Map([["extended_family", new Set<LineageSide>(["not_applicable"])]])
    : undefined);
  const viewerToTargetRelationships = serializeRelationshipHitMap(forward);
  const targetToViewerRelationships = serializeRelationshipHitMap(ownerHits);
  const visibleByNameAndRelationship = targetId === viewerId || viewerToTargetRelationships.length > 0;

  let subscription = evaluateSubscriptionDefault(input.state.subscriptionDefaults, input.state.viewerHits.get(targetId));
  const subscriptionException = input.state.subscriptionPersonExceptions.find(
    (row) => normalize(row.targetPersonId) === targetId,
  );
  if (targetId === viewerId) {
    subscription = { allowed: true, source: "self" };
  } else if (subscriptionException?.effect === "allow") {
    subscription = { allowed: true, source: "subscription_person_exception_allow" };
  } else if (subscriptionException?.effect === "deny") {
    subscription = { allowed: false, source: "subscription_person_exception_deny" };
  }

  const sharingScopes =
    targetId === viewerId
      ? buildSelfSharingScopes()
      : evaluateSharingScopes({
          viewerPersonId: viewerId,
          ownerPersonId: targetId,
          ownerDefaults: input.state.ownerDefaultsByOwner.get(targetId) ?? [],
          ownerPersonExceptions: input.state.ownerExceptionsByOwner.get(targetId) ?? [],
          viewerHitsFromOwner: ownerHits,
          ownerIsExtended: Boolean(forward?.has("extended_family")),
        });

  if (!visibleByNameAndRelationship) {
    for (const scope of ["vitals", "stories", "media", "conversations"] as const) {
      sharingScopes[scope] = { allowed: false, source: "not_visible_in_tree" };
    }
    subscription = { allowed: false, source: "not_visible_in_tree" };
  } else if (targetId !== viewerId && input.state.blockedPersonIds.has(targetId)) {
    for (const scope of ["vitals", "stories", "media", "conversations"] as const) {
      sharingScopes[scope] = { allowed: false, source: "person_block" };
    }
    subscription = { allowed: false, source: "person_block" };
  }
  const anyShared = Object.values(sharingScopes).some((scope) => scope.allowed);
  const placeholderOnly = visibleByNameAndRelationship && !anyShared;
  const sharingReason = Object.entries(sharingScopes)
    .map(([scope, result]) => `${scope}:${result.source}`)
    .join("|");

  const preview: AccessPreview = {
    viewerPersonId: viewerId,
    targetPersonId: targetId,
    targetDisplayName: targetPerson?.displayName ?? targetId,
    tree: {
      visibleByNameAndRelationship,
      source: visibleByNameAndRelationship ? "relationship_graph" : "not_supported_relative",
    },
    viewerToTargetRelationships,
    targetToViewerRelationships,
    subscription: {
      isSubscribed: subscription.allowed,
      source: subscription.source,
    },
    sharing: {
      anyShared,
      placeholderOnly,
      scopes: sharingScopes,
    },
  };

  return {
    preview,
    visibilityRow: {
      viewerPersonId: viewerId,
      targetPersonId: targetId,
      treeVisible: visibleByNameAndRelationship,
      canVitals: sharingScopes.vitals.allowed,
      canStories: sharingScopes.stories.allowed,
      canMedia: sharingScopes.media.allowed,
      canConversations: sharingScopes.conversations.allowed,
      placeholderOnly,
      reasonCode: `tree:${preview.tree.source}|${sharingReason}`,
      mapVersion: input.mapVersion,
      computedAt: input.computedAt,
    },
    subscriptionRow: {
      viewerPersonId: viewerId,
      targetPersonId: targetId,
      isSubscribed: subscription.allowed,
      reasonCode: `subscription:${subscription.source}`,
      mapVersion: input.mapVersion,
      computedAt: input.computedAt,
    },
  };
}

export async function buildAccessCatalog(viewerPersonId: string): Promise<AccessCatalogPayload> {
  const [people, relationships] = await Promise.all([listPeopleLite(), listRelationshipsLite()]);
  const graph = buildFamilyGraph(people, relationships);
  const viewerHits = computeTreeHitsForViewer(viewerPersonId, graph);
  const viewerId = normalize(viewerPersonId);
  const viewer = people.find((person) => normalize(person.personId) === viewerId);

  const relatedPeople = Array.from(viewerHits.entries())
    .filter(([personId]) => personId !== viewerId)
    .map(([personId, hits]) => {
      const person = people.find((row) => normalize(row.personId) === personId);
      return {
        personId,
        displayName: person?.displayName ?? personId,
        gender: person?.gender,
        relationships: serializeRelationshipHitMap(hits),
      };
    })
    .sort((left, right) => left.displayName.localeCompare(right.displayName, undefined, { sensitivity: "base" }));

  return {
    viewerPersonId: viewerId,
    viewerDisplayName: viewer?.displayName ?? viewerId,
    people: relatedPeople,
  };
}

async function loadComputationState(viewerPersonId: string) {
  const [people, relationships, subscriptionDefaults, subscriptionPersonExceptions, shareDefaults, sharePersonExceptions, blockedPersonIds] =
    await Promise.all([
      listPeopleLite(),
      listRelationshipsLite(),
      listSubscriptionDefaults(viewerPersonId),
      listSubscriptionPersonExceptions(viewerPersonId),
      listAllShareDefaults(),
      listViewerShareExceptions(viewerPersonId),
      listBlockedPersonIds(viewerPersonId),
    ]);

  return buildState({
    blockedPersonIds,
    people,
    relationships,
    subscriptionDefaults,
    subscriptionPersonExceptions,
    shareDefaults,
    sharePersonExceptions,
    viewerPersonId,
  });
}

// Reuse the live access calculation without sending raw dates to the subscription picker.
export async function homeProfiles(viewerPersonId: string): Promise<Profile[]> {
  const state = await loadComputationState(viewerPersonId);
  const computedAt = nowIso();
  const rows: Profile[] = [];
  for (const [targetPersonId, hits] of state.viewerHits) {
    const person = state.graph.peopleById.get(targetPersonId);
    if (!person || state.blockedPersonIds.has(targetPersonId)) continue;
    const { preview } = computeTargetAccess({ viewerPersonId, targetPersonId, state, computedAt, mapVersion: "home" });
    if (!preview.tree.visibleByNameAndRelationship) continue;
    const canVitals = preview.sharing.scopes.vitals.allowed;
    const category = preview.viewerToTargetRelationships[0]?.category;
    rows.push({
      id: targetPersonId, name: person.displayName, relation: category ? RELATIONSHIP_LABELS[category] : "",
      inShareDirectory: targetPersonId !== viewerPersonId && !hits.has("extended_family"),
      subscribed: preview.subscription.isSubscribed,
      defaultSubscribed: evaluateSubscriptionDefault(state.subscriptionDefaults, hits).allowed,
      canVitals, birthDate: canVitals ? person.birthDate : "",
      canMedia: preview.sharing.scopes.media.allowed, canStories:preview.sharing.scopes.stories.allowed,
    });
  }
  const connection = familyConnections(viewerPersonId, state.graph, new Set(rows.map(p => p.id)));
  for (const p of rows) {
    if (p.subscribed && p.birthDate) p.connection = connection(p.id);
  }
  return rows;
}

export async function buildAccessPreview(viewerPersonId: string, targetPersonId: string): Promise<AccessPreview | null> {
  const viewerId = normalize(viewerPersonId);
  const targetId = normalize(targetPersonId);
  if (!viewerId || !targetId) return null;

  const state = await loadComputationState(viewerId);
  const computed = computeTargetAccess({
    viewerPersonId: viewerId,
    targetPersonId: targetId,
    state,
    computedAt: nowIso(),
    mapVersion: `fm-live-${randomUUID()}`,
  });
  return computed.preview;
}

// The editor needs the signed-in person's outbound defaults, which can differ
// from what the selected relative shares with them.
export async function personSettingsAccess(viewerPersonId: string, targetPersonId: string) {
  const state = await loadComputationState(viewerPersonId);
  const hits = state.viewerHits.get(targetPersonId);
  if (!hits) return null;
  const mapVersion = `fm-live-${randomUUID()}`;
  const { preview, visibilityRow, subscriptionRow } = computeTargetAccess({
    viewerPersonId, targetPersonId, state, computedAt: nowIso(), mapVersion,
  });
  const outbound = evaluateSharingScopes({
    viewerPersonId: targetPersonId, ownerPersonId: viewerPersonId,
    ownerDefaults: state.ownerDefaultsByOwner.get(viewerPersonId) ?? [],
    ownerPersonExceptions: [], viewerHitsFromOwner: hits,
    ownerIsExtended: preview.targetToViewerRelationships.some(hit => hit.category === "extended_family"),
  });
  const mapId = `${mapVersion}:${targetPersonId}`;
  return {
    targetPersonId,
    subscriptionException: state.subscriptionPersonExceptions.find(row => row.targetPersonId === targetPersonId) ?? null,
    // Only the viewer's outbound exception belongs in the editor.
    shareException: state.ownerExceptionsByOwner.get(viewerPersonId)?.find(row => row.targetPersonId === targetPersonId) ?? null,
    visibilityRow: { ...visibilityRow, mapId },
    subscriptionRow: { ...subscriptionRow, mapId },
    sharingDefaults: {
      shareVitals: outbound.vitals.allowed, shareStories: outbound.stories.allowed,
      shareMedia: outbound.media.allowed, shareConversations: outbound.conversations.allowed,
    },
  };
}

export async function computeDerivedMapsForViewer(viewerPersonId: string): Promise<ComputedViewerMaps> {
  const viewerId = normalize(viewerPersonId);
  const state = await loadComputationState(viewerId);
  const computedAt = nowIso();
  const mapVersion = `fm-map-${randomUUID()}`;

  const targetIds = Array.from(state.viewerHits.keys()).sort((left, right) => left.localeCompare(right));
  const visibilityRows: Array<Omit<ProfileVisibilityMapRow, "mapId">> = [];
  const subscriptionRows: Array<Omit<ProfileSubscriptionMapRow, "mapId">> = [];

  for (const targetPersonId of targetIds) {
    const computed = computeTargetAccess({
      viewerPersonId: viewerId,
      targetPersonId,
      state,
      computedAt,
      mapVersion,
    });
    visibilityRows.push(computed.visibilityRow);
    subscriptionRows.push(computed.subscriptionRow);
  }

  return {
    visibilityRows,
    subscriptionRows,
    mapVersion,
    computedAt,
  };
}
