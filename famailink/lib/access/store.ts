import "server-only";

import { modelFromRows, type Model, type Inheritance } from "./family-rules";
import { randomUUID } from "node:crypto";
import oracledb from "oracledb";
import {
  isSideSpecificCategory,
  mergeWithSystemShareDefaults,
  mergeWithSystemSubscriptionDefaults,
} from "@/lib/access/defaults";
import { withConnection } from "@/lib/oci/client";
import type {
  AccessDerivedSummary,
  AccessRecomputeJob,
  AccessRecomputeRun,
  DefaultLineageSelection,
  ProfileSubscriptionMapRow,
  ProfileVisibilityMapRow,
  ShareDefaultRule,
  SharePersonException,
  SubscriptionDefaultRule,
  SubscriptionPersonException,
} from "@/lib/access/types";
import type { EffectType, RelationshipCategory } from "@/lib/model/relationships";

const OUT_FORMAT = { outFormat: oracledb.OUT_FORMAT_OBJECT };

let schemaEnsured = false;

function normalize(value?: string) {
  return String(value ?? "").trim();
}

function normalizeLower(value?: string) {
  return normalize(value).toLowerCase();
}

function nowIso() {
  return new Date().toISOString();
}

function asBool(value?: string) {
  const normalized = normalizeLower(value);
  return normalized === "y" || normalized === "yes" || normalized === "true" || normalized === "1";
}

function asNullableBool(value?: string) {
  const normalized = normalizeLower(value);
  if (!normalized) return null;
  return normalized === "y" || normalized === "yes" || normalized === "true" || normalized === "1";
}

function toDbBool(value: boolean) {
  return value ? "Y" : "N";
}

function toDbNullableBool(value: boolean | null) {
  if (value === null) return "";
  return value ? "Y" : "N";
}

function getCell(row: Record<string, unknown>, key: string) {
  const value = row[key];
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

function sortByUpdatedDesc<T extends { updatedAt: string; createdAt: string }>(rows: T[]) {
  return rows.slice().sort((left, right) => {
    const leftTs = Date.parse(left.updatedAt || left.createdAt || "");
    const rightTs = Date.parse(right.updatedAt || right.createdAt || "");
    return rightTs - leftTs;
  });
}

function storedFallbackLineageSelectionForCategory(
  relationshipCategory: RelationshipCategory,
): DefaultLineageSelection {
  return isSideSpecificCategory(relationshipCategory) ? "none" : "not_applicable";
}

function normalizeStoredLineageSelection(
  relationshipCategory: RelationshipCategory,
  rawLineageSide: string,
): DefaultLineageSelection {
  const normalized = normalizeLower(rawLineageSide);
  if (normalized === "none") return "none";
  if (!isSideSpecificCategory(relationshipCategory)) {
    return normalized === "none" ? "none" : "not_applicable";
  }
  // Preserve older broad rows from before some in-law categories became side-aware.
  if (normalized === "not_applicable") {
    return "both";
  }
  if (normalized === "both" || normalized === "maternal" || normalized === "paternal") {
    return normalized;
  }
  return storedFallbackLineageSelectionForCategory(relationshipCategory);
}

async function safeExecute(connection: any, sql: string) {
  try {
    await connection.execute(sql);
  } catch (error) {
    const message = (error as Error).message ?? "";
    if (!/ORA-00955|ORA-01408|ORA-01430|ORA-01442|already exists|already used/i.test(message)) {
      throw error;
    }
  }
}

async function ensureSchema() {
  if (schemaEnsured) return;

  await withConnection(async (connection) => {
    const statements = [
      `CREATE TABLE subscription_default_rules (
         rule_id VARCHAR2(128) PRIMARY KEY,
         viewer_person_id VARCHAR2(128) NOT NULL,
         relationship_category VARCHAR2(64) NOT NULL,
         lineage_side VARCHAR2(24) NOT NULL,
         is_subscribed VARCHAR2(8) NOT NULL,
         is_active VARCHAR2(8) NOT NULL,
         created_at VARCHAR2(64),
         updated_at VARCHAR2(64)
       )`,
      "CREATE UNIQUE INDEX ux_subscription_default_rules_scope ON subscription_default_rules(viewer_person_id, relationship_category, lineage_side)",
      "CREATE INDEX ix_subscription_default_rules_viewer ON subscription_default_rules(viewer_person_id, is_active)",
      `CREATE TABLE subscription_person_exceptions (
         exception_id VARCHAR2(128) PRIMARY KEY,
         viewer_person_id VARCHAR2(128) NOT NULL,
         target_person_id VARCHAR2(128) NOT NULL,
         effect VARCHAR2(16) NOT NULL,
         created_at VARCHAR2(64),
         updated_at VARCHAR2(64)
       )`,
      "CREATE UNIQUE INDEX ux_subscription_person_exceptions_scope ON subscription_person_exceptions(viewer_person_id, target_person_id)",
      "CREATE INDEX ix_subscription_person_exceptions_viewer ON subscription_person_exceptions(viewer_person_id)",
      `CREATE TABLE owner_share_default_rules (
         rule_id VARCHAR2(128) PRIMARY KEY,
         owner_person_id VARCHAR2(128) NOT NULL,
         relationship_category VARCHAR2(64) NOT NULL,
         lineage_side VARCHAR2(24) NOT NULL,
         share_vitals VARCHAR2(8) NOT NULL,
         share_stories VARCHAR2(8) NOT NULL,
         share_media VARCHAR2(8) NOT NULL,
         share_conversations VARCHAR2(8) NOT NULL,
         is_active VARCHAR2(8) NOT NULL,
         created_at VARCHAR2(64),
         updated_at VARCHAR2(64)
       )`,
      "CREATE UNIQUE INDEX ux_owner_share_default_rules_scope ON owner_share_default_rules(owner_person_id, relationship_category, lineage_side)",
      "CREATE INDEX ix_owner_share_default_rules_owner ON owner_share_default_rules(owner_person_id, is_active)",
      `CREATE TABLE owner_share_person_exceptions (
         exception_id VARCHAR2(128) PRIMARY KEY,
         owner_person_id VARCHAR2(128) NOT NULL,
         target_person_id VARCHAR2(128) NOT NULL,
         effect VARCHAR2(16) NOT NULL,
         share_vitals VARCHAR2(8),
         share_stories VARCHAR2(8),
         share_media VARCHAR2(8),
         share_conversations VARCHAR2(8),
         created_at VARCHAR2(64),
         updated_at VARCHAR2(64)
       )`,
      "CREATE UNIQUE INDEX ux_owner_share_person_exceptions_scope ON owner_share_person_exceptions(owner_person_id, target_person_id)",
      "CREATE INDEX ix_owner_share_person_exceptions_owner ON owner_share_person_exceptions(owner_person_id)",
      `CREATE TABLE profile_visibility_map (
         map_id VARCHAR2(128) PRIMARY KEY,
         viewer_person_id VARCHAR2(128) NOT NULL,
         target_person_id VARCHAR2(128) NOT NULL,
         tree_visible VARCHAR2(8) NOT NULL,
         can_vitals VARCHAR2(8) NOT NULL,
         can_stories VARCHAR2(8) NOT NULL,
         can_media VARCHAR2(8) NOT NULL,
         can_conversations VARCHAR2(8) NOT NULL,
         placeholder_only VARCHAR2(8) NOT NULL,
         reason_code VARCHAR2(4000),
         map_version VARCHAR2(64),
         computed_at VARCHAR2(64)
       )`,
      "CREATE UNIQUE INDEX ux_profile_visibility_map_scope ON profile_visibility_map(viewer_person_id, target_person_id)",
      "CREATE INDEX ix_profile_visibility_map_viewer ON profile_visibility_map(viewer_person_id, computed_at)",
      `CREATE TABLE profile_subscription_map (
         map_id VARCHAR2(128) PRIMARY KEY,
         viewer_person_id VARCHAR2(128) NOT NULL,
         target_person_id VARCHAR2(128) NOT NULL,
         is_subscribed VARCHAR2(8) NOT NULL,
         reason_code VARCHAR2(4000),
         map_version VARCHAR2(64),
         computed_at VARCHAR2(64)
       )`,
      "CREATE UNIQUE INDEX ux_profile_subscription_map_scope ON profile_subscription_map(viewer_person_id, target_person_id)",
      "CREATE INDEX ix_profile_subscription_map_viewer ON profile_subscription_map(viewer_person_id, computed_at)",
      `CREATE TABLE access_recompute_jobs (
         job_id VARCHAR2(128) PRIMARY KEY,
         viewer_person_id VARCHAR2(128) NOT NULL,
         reason VARCHAR2(64) NOT NULL,
         status VARCHAR2(24) NOT NULL,
         dedupe_key VARCHAR2(256),
         requested_at VARCHAR2(64),
         started_at VARCHAR2(64),
         completed_at VARCHAR2(64),
         error_message VARCHAR2(4000)
       )`,
      "CREATE INDEX ix_access_recompute_jobs_viewer ON access_recompute_jobs(viewer_person_id, status)",
      `CREATE TABLE access_recompute_runs (
         run_id VARCHAR2(128) PRIMARY KEY,
         job_id VARCHAR2(128),
         viewer_person_id VARCHAR2(128) NOT NULL,
         status VARCHAR2(24) NOT NULL,
         started_at VARCHAR2(64),
         completed_at VARCHAR2(64),
         processed_count VARCHAR2(32),
         changed_count VARCHAR2(32),
         error_message VARCHAR2(4000)
       )`,
      "CREATE INDEX ix_access_recompute_runs_viewer ON access_recompute_runs(viewer_person_id, started_at)",
    ];

    for (const statement of statements) {
      await safeExecute(connection, statement);
    }
    await connection.commit();
  });

  schemaEnsured = true;
}

type RawSubscriptionDefaultRule = {
  ruleId: string;
  viewerPersonId: string;
  relationshipCategory: RelationshipCategory;
  lineageSelection: DefaultLineageSelection;
  isSubscribed: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

type RawShareDefaultRule = {
  ruleId: string;
  ownerPersonId: string;
  relationshipCategory: RelationshipCategory;
  lineageSelection: DefaultLineageSelection;
  shareVitals: boolean;
  shareStories: boolean;
  shareMedia: boolean;
  shareConversations: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

function normalizeSubscriptionDefaults(rows: RawSubscriptionDefaultRule[]): SubscriptionDefaultRule[] {
  const byCategory = new Map<RelationshipCategory, RawSubscriptionDefaultRule[]>();
  for (const row of rows) {
    const current = byCategory.get(row.relationshipCategory) ?? [];
    current.push(row);
    byCategory.set(row.relationshipCategory, current);
  }

  const normalized: SubscriptionDefaultRule[] = [];
  for (const [relationshipCategory, group] of byCategory.entries()) {
    const latest = sortByUpdatedDesc(group)[0];
    const activeRows = group.filter((row) => row.isActive);
    const subscribedRows = activeRows.filter((row) => row.isSubscribed);

    let lineageSelection = storedFallbackLineageSelectionForCategory(relationshipCategory);
    if (!subscribedRows.length) {
      lineageSelection = "none";
    } else if (!isSideSpecificCategory(relationshipCategory)) {
      lineageSelection = "not_applicable";
    } else {
      const selectedSides = new Set(subscribedRows.map((row) => row.lineageSelection));
      if (selectedSides.has("both") || (selectedSides.has("maternal") && selectedSides.has("paternal"))) {
        lineageSelection = "both";
      } else if (selectedSides.has("maternal")) {
        lineageSelection = "maternal";
      } else if (selectedSides.has("paternal")) {
        lineageSelection = "paternal";
      } else {
        lineageSelection = "none";
      }
    }

    normalized.push({
      ruleId: latest.ruleId,
      viewerPersonId: latest.viewerPersonId,
      relationshipCategory,
      lineageSelection,
      createdAt: latest.createdAt,
      updatedAt: latest.updatedAt,
    });
  }

  return sortByUpdatedDesc(normalized);
}

function normalizeShareDefaults(rows: RawShareDefaultRule[]): ShareDefaultRule[] {
  const byScope = new Map<string, RawShareDefaultRule[]>();
  for (const row of rows) {
    const key = `${row.ownerPersonId}:${row.relationshipCategory}`;
    const current = byScope.get(key) ?? [];
    current.push(row);
    byScope.set(key, current);
  }

  const normalized: ShareDefaultRule[] = [];
  for (const group of byScope.values()) {
    const latest = sortByUpdatedDesc(group)[0];
    const activeRows = group.filter((row) => row.isActive);
    const rowsWithAnyShare = activeRows.filter(
      (row) => row.shareVitals || row.shareStories || row.shareMedia || row.shareConversations,
    );

    let lineageSelection = storedFallbackLineageSelectionForCategory(latest.relationshipCategory);
    if (!rowsWithAnyShare.length) {
      lineageSelection = "none";
    } else if (!isSideSpecificCategory(latest.relationshipCategory)) {
      lineageSelection = "not_applicable";
    } else {
      const selectedSides = new Set(rowsWithAnyShare.map((row) => row.lineageSelection));
      if (selectedSides.has("both") || (selectedSides.has("maternal") && selectedSides.has("paternal"))) {
        lineageSelection = "both";
      } else if (selectedSides.has("maternal")) {
        lineageSelection = "maternal";
      } else if (selectedSides.has("paternal")) {
        lineageSelection = "paternal";
      } else {
        lineageSelection = "none";
      }
    }

    normalized.push({
      ruleId: latest.ruleId,
      ownerPersonId: latest.ownerPersonId,
      relationshipCategory: latest.relationshipCategory,
      lineageSelection,
      shareVitals: rowsWithAnyShare.some((row) => row.shareVitals),
      shareStories: rowsWithAnyShare.some((row) => row.shareStories),
      shareMedia: rowsWithAnyShare.some((row) => row.shareMedia),
      shareConversations: rowsWithAnyShare.some((row) => row.shareConversations),
      createdAt: latest.createdAt,
      updatedAt: latest.updatedAt,
    });
  }

  return sortByUpdatedDesc(normalized);
}

export async function listSubscriptionDefaults(viewerPersonId: string): Promise<SubscriptionDefaultRule[]> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT rule_id, viewer_person_id, relationship_category, lineage_side, is_subscribed, is_active, created_at, updated_at
         FROM subscription_default_rules
        WHERE viewer_person_id = :viewerPersonId
        ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST`,
      { viewerPersonId: normalize(viewerPersonId) },
      OUT_FORMAT,
      );
    return subscriptionRules(viewerPersonId,result.rows ?? []);
  });
}

export function subscriptionRules(viewerPersonId:string, rows:Record<string, unknown>[]) {
  return mergeWithSystemSubscriptionDefaults(
    normalize(viewerPersonId),
    normalizeSubscriptionDefaults(
      rows.map((row) => ({
        ruleId: getCell(row, "RULE_ID"),
        viewerPersonId: getCell(row, "VIEWER_PERSON_ID"),
        relationshipCategory: getCell(row, "RELATIONSHIP_CATEGORY") as RelationshipCategory,
        lineageSelection: normalizeStoredLineageSelection(
          getCell(row, "RELATIONSHIP_CATEGORY") as RelationshipCategory,
          getCell(row, "LINEAGE_SIDE"),
        ),
        isSubscribed: asBool(getCell(row, "IS_SUBSCRIBED")),
        isActive: asBool(getCell(row, "IS_ACTIVE")),
        createdAt: getCell(row, "CREATED_AT"),
        updatedAt: getCell(row, "UPDATED_AT"),
      })),
    ),
  );
}

export async function replaceSubscriptionDefaults(
  viewerPersonId: string,
  rows: Array<{
    relationshipCategory: RelationshipCategory;
    lineageSelection: DefaultLineageSelection;
  }>,
) {
  await ensureSchema();

  await withConnection(async connection=>{
    await writeSubscriptionDefaults(connection,viewerPersonId,rows);
    await connection.commit();
  });
}

async function writeSubscriptionDefaults(connection:any,viewerPersonId:string,rows:Parameters<typeof replaceSubscriptionDefaults>[1]) {
  const timestamp = nowIso();
  const normalizedViewer = normalize(viewerPersonId);
    await connection.execute(
      "DELETE FROM subscription_default_rules WHERE viewer_person_id = :viewerPersonId",
      { viewerPersonId: normalizedViewer },
      { autoCommit: false },
    );

    for (const row of rows) {
      await connection.execute(
        `INSERT INTO subscription_default_rules (
           rule_id, viewer_person_id, relationship_category, lineage_side, is_subscribed, is_active, created_at, updated_at
         ) VALUES (
           :ruleId, :viewerPersonId, :relationshipCategory, :lineageSide, :isSubscribed, :isActive, :createdAt, :updatedAt
         )`,
        {
          ruleId: `fm-sub-default-${randomUUID()}`,
          viewerPersonId: normalizedViewer,
          relationshipCategory: row.relationshipCategory,
          lineageSide: row.lineageSelection,
          isSubscribed: toDbBool(row.lineageSelection !== "none"),
          isActive: toDbBool(true),
          createdAt: timestamp,
          updatedAt: timestamp,
        },
        { autoCommit: false },
      );
    }


}

export async function listSubscriptionPersonExceptions(
  viewerPersonId: string,
): Promise<SubscriptionPersonException[]> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT exception_id, viewer_person_id, target_person_id, effect, created_at, updated_at
         FROM subscription_person_exceptions
        WHERE viewer_person_id = :viewerPersonId
        ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST`,
      { viewerPersonId: normalize(viewerPersonId) },
      OUT_FORMAT,
    );
    const rows = (result.rows ?? []) as Record<string, unknown>[];
    return sortByUpdatedDesc(
      rows.map((row) => ({
        exceptionId: getCell(row, "EXCEPTION_ID"),
        viewerPersonId: getCell(row, "VIEWER_PERSON_ID"),
        targetPersonId: getCell(row, "TARGET_PERSON_ID"),
        effect: getCell(row, "EFFECT") as EffectType,
        createdAt: getCell(row, "CREATED_AT"),
        updatedAt: getCell(row, "UPDATED_AT"),
      })),
    );
  });
}

export async function getSubscriptionPersonException(
  viewerPersonId: string,
  targetPersonId: string,
): Promise<SubscriptionPersonException | null> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT exception_id, viewer_person_id, target_person_id, effect, created_at, updated_at
         FROM subscription_person_exceptions
        WHERE viewer_person_id = :viewerPersonId
          AND target_person_id = :targetPersonId
        ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST
        FETCH FIRST 1 ROW ONLY`,
      {
        viewerPersonId: normalize(viewerPersonId),
        targetPersonId: normalize(targetPersonId),
      },
      OUT_FORMAT,
    );
    const row = ((result.rows ?? []) as Record<string, unknown>[])[0];
    if (!row) return null;
    return {
      exceptionId: getCell(row, "EXCEPTION_ID"),
      viewerPersonId: getCell(row, "VIEWER_PERSON_ID"),
      targetPersonId: getCell(row, "TARGET_PERSON_ID"),
      effect: getCell(row, "EFFECT") as EffectType,
      createdAt: getCell(row, "CREATED_AT"),
      updatedAt: getCell(row, "UPDATED_AT"),
    };
  });
}

export async function saveSubscriptionPersonExceptionForTarget(
  viewerPersonId: string,
  targetPersonId: string,
  row: { effect: EffectType } | null,
) {
  return saveSubscriptionChanges(viewerPersonId, [{ targetPersonId: normalize(targetPersonId), effect: row?.effect ?? null }]);
}

export async function saveSubscriptionChanges(
  viewerPersonId: string,
  changes: { targetPersonId: string; effect: EffectType | null }[],
) {
  if (!changes.length) return;
  await ensureSchema();
  const timestamp = nowIso();
  const normalizedViewer = normalize(viewerPersonId);
  await withConnection(async (connection) => {
    try {
      for (const { targetPersonId, effect } of changes) {
        await connection.execute(
          `DELETE FROM subscription_person_exceptions
            WHERE viewer_person_id = :viewerPersonId
              AND target_person_id = :targetPersonId`,
          {
            viewerPersonId: normalizedViewer,
            targetPersonId,
          },
          { autoCommit: false },
        );

        if (effect) {
          await connection.execute(
            `INSERT INTO subscription_person_exceptions (
               exception_id, viewer_person_id, target_person_id, effect, created_at, updated_at
             ) VALUES (
               :exceptionId, :viewerPersonId, :targetPersonId, :effect, :createdAt, :updatedAt
             )`,
            {
              exceptionId: `fm-sub-person-${randomUUID()}`,
              viewerPersonId: normalizedViewer,
              targetPersonId,
              effect,
              createdAt: timestamp,
              updatedAt: timestamp,
            },
            { autoCommit: false },
          );
        }
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  });
}

export async function replaceSubscriptionPersonExceptions(
  viewerPersonId: string,
  rows: Array<{ targetPersonId: string; effect: EffectType }>,
) {
  await ensureSchema();

  const timestamp = nowIso();
  const normalizedViewer = normalize(viewerPersonId);
  await withConnection(async (connection) => {
    await connection.execute(
      "DELETE FROM subscription_person_exceptions WHERE viewer_person_id = :viewerPersonId",
      { viewerPersonId: normalizedViewer },
      { autoCommit: false },
    );

    for (const row of rows) {
      await connection.execute(
        `INSERT INTO subscription_person_exceptions (
           exception_id, viewer_person_id, target_person_id, effect, created_at, updated_at
         ) VALUES (
           :exceptionId, :viewerPersonId, :targetPersonId, :effect, :createdAt, :updatedAt
         )`,
        {
          exceptionId: `fm-sub-person-${randomUUID()}`,
          viewerPersonId: normalizedViewer,
          targetPersonId: normalize(row.targetPersonId),
          effect: row.effect,
          createdAt: timestamp,
          updatedAt: timestamp,
        },
        { autoCommit: false },
      );
    }

    await connection.commit();
  });
}

export async function listShareDefaults(ownerPersonId: string): Promise<ShareDefaultRule[]> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT rule_id, owner_person_id, relationship_category, lineage_side, share_vitals, share_stories, share_media, share_conversations, is_active, created_at, updated_at
         FROM owner_share_default_rules
        WHERE owner_person_id = :ownerPersonId
        ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST`,
      { ownerPersonId: normalize(ownerPersonId) },
      OUT_FORMAT,
      );
      const rows = (result.rows ?? []) as Record<string, unknown>[];
      return mergeWithSystemShareDefaults(
        normalize(ownerPersonId),
        normalizeShareDefaults(
          rows.map((row) => ({
            ruleId: getCell(row, "RULE_ID"),
            ownerPersonId: getCell(row, "OWNER_PERSON_ID"),
            relationshipCategory: getCell(row, "RELATIONSHIP_CATEGORY") as RelationshipCategory,
            lineageSelection: normalizeStoredLineageSelection(
              getCell(row, "RELATIONSHIP_CATEGORY") as RelationshipCategory,
              getCell(row, "LINEAGE_SIDE"),
            ),
            shareVitals: asBool(getCell(row, "SHARE_VITALS")),
            shareStories: asBool(getCell(row, "SHARE_STORIES")),
            shareMedia: asBool(getCell(row, "SHARE_MEDIA")),
            shareConversations: asBool(getCell(row, "SHARE_CONVERSATIONS")),
            isActive: asBool(getCell(row, "IS_ACTIVE")),
            createdAt: getCell(row, "CREATED_AT"),
            updatedAt: getCell(row, "UPDATED_AT"),
          })),
        ),
      );
    });
  }

export async function listAllShareDefaults(): Promise<ShareDefaultRule[]> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT rule_id, owner_person_id, relationship_category, lineage_side, share_vitals, share_stories, share_media, share_conversations, is_active, created_at, updated_at
              , i.choices
         FROM owner_share_default_rules d LEFT JOIN famailink_rule_inheritance i ON i.person_id=d.owner_person_id`,
      {},
      OUT_FORMAT,
    );
    const rows = (result.rows ?? []) as Record<string, unknown>[];
    const saved = new Map<string, Inheritance>();
    for(const row of rows) {
      const owner=getCell(row,"OWNER_PERSON_ID");
      if(!saved.has(owner) && row.CHOICES) saved.set(owner,JSON.parse(String(row.CHOICES)));
    }
    return normalizeShareDefaults(
      rows.map((row) => ({
        ruleId: getCell(row, "RULE_ID"),
        ownerPersonId: getCell(row, "OWNER_PERSON_ID"),
        relationshipCategory: getCell(row, "RELATIONSHIP_CATEGORY") as RelationshipCategory,
        lineageSelection: normalizeStoredLineageSelection(
          getCell(row, "RELATIONSHIP_CATEGORY") as RelationshipCategory,
          getCell(row, "LINEAGE_SIDE"),
        ),
        shareVitals: asBool(getCell(row, "SHARE_VITALS")),
        shareStories: asBool(getCell(row, "SHARE_STORIES")),
        shareMedia: asBool(getCell(row, "SHARE_MEDIA")),
        shareConversations: asBool(getCell(row, "SHARE_CONVERSATIONS")),
        isActive: asBool(getCell(row, "IS_ACTIVE")),
        createdAt: getCell(row, "CREATED_AT"),
        updatedAt: getCell(row, "UPDATED_AT"),
      })),
    ).map(rule=>({...rule,conversationSide:saved.get(rule.ownerPersonId)?.conversations?.[rule.relationshipCategory]}));
  });
}

export async function replaceShareDefaults(
  ownerPersonId: string,
  rows: Array<{
    relationshipCategory: RelationshipCategory;
    lineageSelection: DefaultLineageSelection;
    shareVitals: boolean;
    shareStories: boolean;
    shareMedia: boolean;
    shareConversations: boolean;
  }>,
) {
  await ensureSchema();

  await withConnection(async connection=>{
    await writeShareDefaults(connection,ownerPersonId,rows);
    await connection.commit();
  });
}

async function writeShareDefaults(connection:any,ownerPersonId:string,rows:Parameters<typeof replaceShareDefaults>[1],preserveConversations=false) {
  const timestamp = nowIso();
  const normalizedOwner = normalize(ownerPersonId);
    await connection.execute(
      "DELETE FROM owner_share_default_rules WHERE owner_person_id = :ownerPersonId",
      { ownerPersonId: normalizedOwner },
      { autoCommit: false },
    );

    for (const row of rows) {
      const isDisabled = row.lineageSelection === "none";
      await connection.execute(
        `INSERT INTO owner_share_default_rules (
           rule_id, owner_person_id, relationship_category, lineage_side,
           share_vitals, share_stories, share_media, share_conversations,
           is_active, created_at, updated_at
         ) VALUES (
           :ruleId, :ownerPersonId, :relationshipCategory, :lineageSide,
           :shareVitals, :shareStories, :shareMedia, :shareConversations,
           :isActive, :createdAt, :updatedAt
         )`,
        {
          ruleId: `fm-share-default-${randomUUID()}`,
          ownerPersonId: normalizedOwner,
          relationshipCategory: row.relationshipCategory,
          lineageSide: row.lineageSelection,
          shareVitals: toDbBool(!isDisabled && Boolean(row.shareVitals)),
          shareStories: toDbBool(!isDisabled && Boolean(row.shareStories)),
          shareMedia: toDbBool(!isDisabled && Boolean(row.shareMedia)),
          shareConversations: toDbBool(Boolean(row.shareConversations) && (!isDisabled || preserveConversations)),
          isActive: toDbBool(true),
          createdAt: timestamp,
          updatedAt: timestamp,
        },
        { autoCommit: false },
      );
    }

    // Outgoing owner rules affect recipients viewing this owner, not the owner's incoming map.
    await connection.execute(
      "DELETE FROM profile_visibility_map WHERE target_person_id = :ownerPersonId",
      { ownerPersonId: normalizedOwner },
      { autoCommit: false },
    );

}

export async function listSharePersonExceptions(ownerPersonId: string): Promise<SharePersonException[]> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT exception_id, owner_person_id, target_person_id, effect, share_vitals, share_stories, share_media, share_conversations, created_at, updated_at
         FROM owner_share_person_exceptions
        WHERE owner_person_id = :ownerPersonId
        ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST`,
      { ownerPersonId: normalize(ownerPersonId) },
      OUT_FORMAT,
    );
    const rows = (result.rows ?? []) as Record<string, unknown>[];
    return sortByUpdatedDesc(
      rows.map((row) => ({
        exceptionId: getCell(row, "EXCEPTION_ID"),
        ownerPersonId: getCell(row, "OWNER_PERSON_ID"),
        targetPersonId: getCell(row, "TARGET_PERSON_ID"),
        effect: getCell(row, "EFFECT") as EffectType,
        shareVitals: asNullableBool(getCell(row, "SHARE_VITALS")),
        shareStories: asNullableBool(getCell(row, "SHARE_STORIES")),
        shareMedia: asNullableBool(getCell(row, "SHARE_MEDIA")),
        shareConversations: asNullableBool(getCell(row, "SHARE_CONVERSATIONS")),
        createdAt: getCell(row, "CREATED_AT"),
        updatedAt: getCell(row, "UPDATED_AT"),
      })),
    );
  });
}

export async function getSharePersonException(
  ownerPersonId: string,
  targetPersonId: string,
): Promise<SharePersonException | null> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT exception_id, owner_person_id, target_person_id, effect, share_vitals, share_stories, share_media, share_conversations, created_at, updated_at
         FROM owner_share_person_exceptions
        WHERE owner_person_id = :ownerPersonId
          AND target_person_id = :targetPersonId
        ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST
        FETCH FIRST 1 ROW ONLY`,
      {
        ownerPersonId: normalize(ownerPersonId),
        targetPersonId: normalize(targetPersonId),
      },
      OUT_FORMAT,
    );
    const row = ((result.rows ?? []) as Record<string, unknown>[])[0];
    if (!row) return null;
    return {
      exceptionId: getCell(row, "EXCEPTION_ID"),
      ownerPersonId: getCell(row, "OWNER_PERSON_ID"),
      targetPersonId: getCell(row, "TARGET_PERSON_ID"),
      effect: getCell(row, "EFFECT") as EffectType,
      shareVitals: asNullableBool(getCell(row, "SHARE_VITALS")),
      shareStories: asNullableBool(getCell(row, "SHARE_STORIES")),
      shareMedia: asNullableBool(getCell(row, "SHARE_MEDIA")),
      shareConversations: asNullableBool(getCell(row, "SHARE_CONVERSATIONS")),
      createdAt: getCell(row, "CREATED_AT"),
      updatedAt: getCell(row, "UPDATED_AT"),
    };
  });
}

export async function saveSharePersonExceptionForTarget(
  ownerPersonId: string,
  targetPersonId: string,
  row: {
    effect: EffectType;
    shareVitals: boolean | null;
    shareStories: boolean | null;
    shareMedia: boolean | null;
    shareConversations: boolean | null;
  } | null,
) {
  await ensureSchema();

  const timestamp = nowIso();
  const normalizedOwner = normalize(ownerPersonId);
  const normalizedTarget = normalize(targetPersonId);
  await withConnection(async (connection) => {
    await connection.execute(
      `DELETE FROM owner_share_person_exceptions
        WHERE owner_person_id = :ownerPersonId
          AND target_person_id = :targetPersonId`,
      {
        ownerPersonId: normalizedOwner,
        targetPersonId: normalizedTarget,
      },
      { autoCommit: false },
    );

    if (row) {
      await connection.execute(
        `INSERT INTO owner_share_person_exceptions (
           exception_id, owner_person_id, target_person_id, effect,
           share_vitals, share_stories, share_media, share_conversations,
           created_at, updated_at
         ) VALUES (
           :exceptionId, :ownerPersonId, :targetPersonId, :effect,
           :shareVitals, :shareStories, :shareMedia, :shareConversations,
           :createdAt, :updatedAt
         )`,
        {
          exceptionId: `fm-share-person-${randomUUID()}`,
          ownerPersonId: normalizedOwner,
          targetPersonId: normalizedTarget,
          effect: row.effect,
          shareVitals: toDbNullableBool(row.shareVitals),
          shareStories: toDbNullableBool(row.shareStories),
          shareMedia: toDbNullableBool(row.shareMedia),
          shareConversations: toDbNullableBool(row.shareConversations),
          createdAt: timestamp,
          updatedAt: timestamp,
        },
        { autoCommit: false },
      );
    }

    // Outgoing owner rules affect recipients viewing this owner, not the owner's incoming map.
    await connection.execute(
      "DELETE FROM profile_visibility_map WHERE target_person_id = :ownerPersonId",
      { ownerPersonId: normalizedOwner },
      { autoCommit: false },
    );
    await connection.commit();
  });
}

export async function listAllSharePersonExceptions(): Promise<SharePersonException[]> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT exception_id, owner_person_id, target_person_id, effect, share_vitals, share_stories, share_media, share_conversations, created_at, updated_at
         FROM owner_share_person_exceptions`,
      {},
      OUT_FORMAT,
    );
    const rows = (result.rows ?? []) as Record<string, unknown>[];
    return sortByUpdatedDesc(
      rows.map((row) => ({
        exceptionId: getCell(row, "EXCEPTION_ID"),
        ownerPersonId: getCell(row, "OWNER_PERSON_ID"),
        targetPersonId: getCell(row, "TARGET_PERSON_ID"),
        effect: getCell(row, "EFFECT") as EffectType,
        shareVitals: asNullableBool(getCell(row, "SHARE_VITALS")),
        shareStories: asNullableBool(getCell(row, "SHARE_STORIES")),
        shareMedia: asNullableBool(getCell(row, "SHARE_MEDIA")),
        shareConversations: asNullableBool(getCell(row, "SHARE_CONVERSATIONS")),
        createdAt: getCell(row, "CREATED_AT"),
        updatedAt: getCell(row, "UPDATED_AT"),
      })),
    );
  });
}

export async function replaceSharePersonExceptions(
  ownerPersonId: string,
  rows: Array<{
    targetPersonId: string;
    effect: EffectType;
    shareVitals: boolean | null;
    shareStories: boolean | null;
    shareMedia: boolean | null;
    shareConversations: boolean | null;
  }>,
) {
  await ensureSchema();

  const timestamp = nowIso();
  const normalizedOwner = normalize(ownerPersonId);
  await withConnection(async (connection) => {
    await connection.execute(
      "DELETE FROM owner_share_person_exceptions WHERE owner_person_id = :ownerPersonId",
      { ownerPersonId: normalizedOwner },
      { autoCommit: false },
    );

    for (const row of rows) {
      await connection.execute(
        `INSERT INTO owner_share_person_exceptions (
           exception_id, owner_person_id, target_person_id, effect,
           share_vitals, share_stories, share_media, share_conversations,
           created_at, updated_at
         ) VALUES (
           :exceptionId, :ownerPersonId, :targetPersonId, :effect,
           :shareVitals, :shareStories, :shareMedia, :shareConversations,
           :createdAt, :updatedAt
         )`,
        {
          exceptionId: `fm-share-person-${randomUUID()}`,
          ownerPersonId: normalizedOwner,
          targetPersonId: normalize(row.targetPersonId),
          effect: row.effect,
          shareVitals: toDbNullableBool(row.shareVitals),
          shareStories: toDbNullableBool(row.shareStories),
          shareMedia: toDbNullableBool(row.shareMedia),
          shareConversations: toDbNullableBool(row.shareConversations),
          createdAt: timestamp,
          updatedAt: timestamp,
        },
        { autoCommit: false },
      );
    }

    // Outgoing owner rules affect recipients viewing this owner, not the owner's incoming map.
    await connection.execute(
      "DELETE FROM profile_visibility_map WHERE target_person_id = :ownerPersonId",
      { ownerPersonId: normalizedOwner },
      { autoCommit: false },
    );
    await connection.commit();
  });
}

export async function listProfileVisibilityMap(viewerPersonId: string): Promise<ProfileVisibilityMapRow[]> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT map_id, viewer_person_id, target_person_id, tree_visible, can_vitals, can_stories, can_media, can_conversations, placeholder_only, reason_code, map_version, computed_at
         FROM profile_visibility_map
        WHERE viewer_person_id = :viewerPersonId
        ORDER BY target_person_id`,
      { viewerPersonId: normalize(viewerPersonId) },
      OUT_FORMAT,
    );
    const rows = (result.rows ?? []) as Record<string, unknown>[];
    return rows.map((row) => ({
      mapId: getCell(row, "MAP_ID"),
      viewerPersonId: getCell(row, "VIEWER_PERSON_ID"),
      targetPersonId: getCell(row, "TARGET_PERSON_ID"),
      treeVisible: asBool(getCell(row, "TREE_VISIBLE")),
      canVitals: asBool(getCell(row, "CAN_VITALS")),
      canStories: asBool(getCell(row, "CAN_STORIES")),
      canMedia: asBool(getCell(row, "CAN_MEDIA")),
      canConversations: asBool(getCell(row, "CAN_CONVERSATIONS")),
      placeholderOnly: asBool(getCell(row, "PLACEHOLDER_ONLY")),
      reasonCode: getCell(row, "REASON_CODE"),
      mapVersion: getCell(row, "MAP_VERSION"),
      computedAt: getCell(row, "COMPUTED_AT"),
    }));
  });
}

export async function getProfileVisibilityMapForTarget(
  viewerPersonId: string,
  targetPersonId: string,
): Promise<ProfileVisibilityMapRow | null> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT map_id, viewer_person_id, target_person_id, tree_visible, can_vitals, can_stories, can_media, can_conversations, placeholder_only, reason_code, map_version, computed_at
         FROM profile_visibility_map
        WHERE viewer_person_id = :viewerPersonId
          AND target_person_id = :targetPersonId
        FETCH FIRST 1 ROW ONLY`,
      {
        viewerPersonId: normalize(viewerPersonId),
        targetPersonId: normalize(targetPersonId),
      },
      OUT_FORMAT,
    );
    const row = ((result.rows ?? []) as Record<string, unknown>[])[0];
    if (!row) return null;
    return {
      mapId: getCell(row, "MAP_ID"),
      viewerPersonId: getCell(row, "VIEWER_PERSON_ID"),
      targetPersonId: getCell(row, "TARGET_PERSON_ID"),
      treeVisible: asBool(getCell(row, "TREE_VISIBLE")),
      canVitals: asBool(getCell(row, "CAN_VITALS")),
      canStories: asBool(getCell(row, "CAN_STORIES")),
      canMedia: asBool(getCell(row, "CAN_MEDIA")),
      canConversations: asBool(getCell(row, "CAN_CONVERSATIONS")),
      placeholderOnly: asBool(getCell(row, "PLACEHOLDER_ONLY")),
      reasonCode: getCell(row, "REASON_CODE"),
      mapVersion: getCell(row, "MAP_VERSION"),
      computedAt: getCell(row, "COMPUTED_AT"),
    };
  });
}

export async function replaceProfileVisibilityMap(
  viewerPersonId: string,
  rows: Array<Omit<ProfileVisibilityMapRow, "mapId">>,
) {
  await ensureSchema();

  const normalizedViewer = normalize(viewerPersonId);
  await withConnection(async (connection) => {
    await connection.execute(
      "DELETE FROM profile_visibility_map WHERE viewer_person_id = :viewerPersonId",
      { viewerPersonId: normalizedViewer },
      { autoCommit: false },
    );

    for (const row of rows) {
      await connection.execute(
        `INSERT INTO profile_visibility_map (
           map_id, viewer_person_id, target_person_id, tree_visible, can_vitals, can_stories, can_media, can_conversations, placeholder_only, reason_code, map_version, computed_at
         ) VALUES (
           :mapId, :viewerPersonId, :targetPersonId, :treeVisible, :canVitals, :canStories, :canMedia, :canConversations, :placeholderOnly, :reasonCode, :mapVersion, :computedAt
         )`,
        {
          mapId: `fm-vis-map-${randomUUID()}`,
          viewerPersonId: normalizedViewer,
          targetPersonId: normalize(row.targetPersonId),
          treeVisible: toDbBool(Boolean(row.treeVisible)),
          canVitals: toDbBool(Boolean(row.canVitals)),
          canStories: toDbBool(Boolean(row.canStories)),
          canMedia: toDbBool(Boolean(row.canMedia)),
          canConversations: toDbBool(Boolean(row.canConversations)),
          placeholderOnly: toDbBool(Boolean(row.placeholderOnly)),
          reasonCode: normalize(row.reasonCode),
          mapVersion: normalize(row.mapVersion),
          computedAt: normalize(row.computedAt),
        },
        { autoCommit: false },
      );
    }

    await connection.commit();
  });
}

export async function listProfileSubscriptionMap(viewerPersonId: string): Promise<ProfileSubscriptionMapRow[]> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT map_id, viewer_person_id, target_person_id, is_subscribed, reason_code, map_version, computed_at
         FROM profile_subscription_map
        WHERE viewer_person_id = :viewerPersonId
        ORDER BY target_person_id`,
      { viewerPersonId: normalize(viewerPersonId) },
      OUT_FORMAT,
    );
    const rows = (result.rows ?? []) as Record<string, unknown>[];
    return rows.map((row) => ({
      mapId: getCell(row, "MAP_ID"),
      viewerPersonId: getCell(row, "VIEWER_PERSON_ID"),
      targetPersonId: getCell(row, "TARGET_PERSON_ID"),
      isSubscribed: asBool(getCell(row, "IS_SUBSCRIBED")),
      reasonCode: getCell(row, "REASON_CODE"),
      mapVersion: getCell(row, "MAP_VERSION"),
      computedAt: getCell(row, "COMPUTED_AT"),
    }));
  });
}

export async function getProfileSubscriptionMapForTarget(
  viewerPersonId: string,
  targetPersonId: string,
): Promise<ProfileSubscriptionMapRow | null> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT map_id, viewer_person_id, target_person_id, is_subscribed, reason_code, map_version, computed_at
         FROM profile_subscription_map
        WHERE viewer_person_id = :viewerPersonId
          AND target_person_id = :targetPersonId
        FETCH FIRST 1 ROW ONLY`,
      {
        viewerPersonId: normalize(viewerPersonId),
        targetPersonId: normalize(targetPersonId),
      },
      OUT_FORMAT,
    );
    const row = ((result.rows ?? []) as Record<string, unknown>[])[0];
    if (!row) return null;
    return {
      mapId: getCell(row, "MAP_ID"),
      viewerPersonId: getCell(row, "VIEWER_PERSON_ID"),
      targetPersonId: getCell(row, "TARGET_PERSON_ID"),
      isSubscribed: asBool(getCell(row, "IS_SUBSCRIBED")),
      reasonCode: getCell(row, "REASON_CODE"),
      mapVersion: getCell(row, "MAP_VERSION"),
      computedAt: getCell(row, "COMPUTED_AT"),
    };
  });
}

export async function replaceProfileSubscriptionMap(
  viewerPersonId: string,
  rows: Array<Omit<ProfileSubscriptionMapRow, "mapId">>,
) {
  await ensureSchema();

  const normalizedViewer = normalize(viewerPersonId);
  await withConnection(async (connection) => {
    await connection.execute(
      "DELETE FROM profile_subscription_map WHERE viewer_person_id = :viewerPersonId",
      { viewerPersonId: normalizedViewer },
      { autoCommit: false },
    );

    for (const row of rows) {
      await connection.execute(
        `INSERT INTO profile_subscription_map (
           map_id, viewer_person_id, target_person_id, is_subscribed, reason_code, map_version, computed_at
         ) VALUES (
           :mapId, :viewerPersonId, :targetPersonId, :isSubscribed, :reasonCode, :mapVersion, :computedAt
         )`,
        {
          mapId: `fm-sub-map-${randomUUID()}`,
          viewerPersonId: normalizedViewer,
          targetPersonId: normalize(row.targetPersonId),
          isSubscribed: toDbBool(Boolean(row.isSubscribed)),
          reasonCode: normalize(row.reasonCode),
          mapVersion: normalize(row.mapVersion),
          computedAt: normalize(row.computedAt),
        },
        { autoCommit: false },
      );
    }

    await connection.commit();
  });
}

export async function listRecomputeJobs(viewerPersonId: string): Promise<AccessRecomputeJob[]> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT job_id, viewer_person_id, reason, status, dedupe_key, requested_at, started_at, completed_at, error_message
         FROM access_recompute_jobs
        WHERE viewer_person_id = :viewerPersonId
        ORDER BY requested_at DESC`,
      { viewerPersonId: normalize(viewerPersonId) },
      OUT_FORMAT,
    );
    const rows = (result.rows ?? []) as Record<string, unknown>[];
    return rows.map((row) => ({
      jobId: getCell(row, "JOB_ID"),
      viewerPersonId: getCell(row, "VIEWER_PERSON_ID"),
      reason: getCell(row, "REASON"),
      status: getCell(row, "STATUS") as AccessRecomputeJob["status"],
      dedupeKey: getCell(row, "DEDUPE_KEY"),
      requestedAt: getCell(row, "REQUESTED_AT"),
      startedAt: getCell(row, "STARTED_AT"),
      completedAt: getCell(row, "COMPLETED_AT"),
      errorMessage: getCell(row, "ERROR_MESSAGE"),
    }));
  });
}

export async function enqueueRecomputeJob(input: {
  viewerPersonId: string;
  reason: string;
  dedupeKey?: string;
}) {
  await ensureSchema();

  const viewerPersonId = normalize(input.viewerPersonId);
  const reason = normalize(input.reason) || "manual";
  const dedupeKey = normalize(input.dedupeKey) || `${viewerPersonId}:${normalizeLower(reason)}`;
  const existing = await listRecomputeJobs(viewerPersonId);
  const pending = existing.find((job) => {
    const sameStatus = job.status === "queued" || job.status === "running";
    return sameStatus && normalize(job.dedupeKey) === dedupeKey;
  });
  if (pending) return pending;

  const job: AccessRecomputeJob = {
    jobId: `fm-job-${randomUUID()}`,
    viewerPersonId,
    reason,
    status: "queued",
    dedupeKey,
    requestedAt: nowIso(),
    startedAt: "",
    completedAt: "",
    errorMessage: "",
  };

  await withConnection(async (connection) => {
    await connection.execute(
      `INSERT INTO access_recompute_jobs (
         job_id, viewer_person_id, reason, status, dedupe_key, requested_at, started_at, completed_at, error_message
       ) VALUES (
         :jobId, :viewerPersonId, :reason, :status, :dedupeKey, :requestedAt, :startedAt, :completedAt, :errorMessage
       )`,
      {
        jobId: job.jobId,
        viewerPersonId: job.viewerPersonId,
        reason: job.reason,
        status: job.status,
        dedupeKey: job.dedupeKey,
        requestedAt: job.requestedAt,
        startedAt: "",
        completedAt: "",
        errorMessage: "",
      },
      { autoCommit: true },
    );
  });

  return job;
}

export async function updateRecomputeJob(jobId: string, patch: Partial<AccessRecomputeJob>) {
  await ensureSchema();

  await withConnection(async (connection) => {
    await connection.execute(
      `UPDATE access_recompute_jobs
          SET status = COALESCE(:status, status),
              started_at = COALESCE(:startedAt, started_at),
              completed_at = COALESCE(:completedAt, completed_at),
              error_message = COALESCE(:errorMessage, error_message)
        WHERE job_id = :jobId`,
      {
        status: patch.status ? normalize(patch.status) : null,
        startedAt: patch.startedAt ? normalize(patch.startedAt) : null,
        completedAt: patch.completedAt ? normalize(patch.completedAt) : null,
        errorMessage: patch.errorMessage ? normalize(patch.errorMessage) : null,
        jobId: normalize(jobId),
      },
      { autoCommit: true },
    );
  });
}

export async function listRecomputeRuns(viewerPersonId: string): Promise<AccessRecomputeRun[]> {
  await ensureSchema();

  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT run_id, job_id, viewer_person_id, status, started_at, completed_at, processed_count, changed_count, error_message
         FROM access_recompute_runs
        WHERE viewer_person_id = :viewerPersonId
        ORDER BY started_at DESC`,
      { viewerPersonId: normalize(viewerPersonId) },
      OUT_FORMAT,
    );
    const rows = (result.rows ?? []) as Record<string, unknown>[];
    return rows.map((row) => ({
      runId: getCell(row, "RUN_ID"),
      jobId: getCell(row, "JOB_ID"),
      viewerPersonId: getCell(row, "VIEWER_PERSON_ID"),
      status: getCell(row, "STATUS") as AccessRecomputeRun["status"],
      startedAt: getCell(row, "STARTED_AT"),
      completedAt: getCell(row, "COMPLETED_AT"),
      processedCount: Number.parseInt(getCell(row, "PROCESSED_COUNT") || "0", 10) || 0,
      changedCount: Number.parseInt(getCell(row, "CHANGED_COUNT") || "0", 10) || 0,
      errorMessage: getCell(row, "ERROR_MESSAGE"),
    }));
  });
}

export async function createRecomputeRun(run: AccessRecomputeRun) {
  await ensureSchema();

  await withConnection(async (connection) => {
    await connection.execute(
      `INSERT INTO access_recompute_runs (
         run_id, job_id, viewer_person_id, status, started_at, completed_at, processed_count, changed_count, error_message
       ) VALUES (
         :runId, :jobId, :viewerPersonId, :status, :startedAt, :completedAt, :processedCount, :changedCount, :errorMessage
       )`,
      {
        runId: run.runId,
        jobId: run.jobId,
        viewerPersonId: run.viewerPersonId,
        status: run.status,
        startedAt: run.startedAt,
        completedAt: run.completedAt,
        processedCount: String(run.processedCount),
        changedCount: String(run.changedCount),
        errorMessage: run.errorMessage,
      },
      { autoCommit: true },
    );
  });
}

export async function buildDerivedSummary(viewerPersonId: string): Promise<AccessDerivedSummary | null> {
  const [visibilityRows, subscriptionRows] = await Promise.all([
    listProfileVisibilityMap(viewerPersonId),
    listProfileSubscriptionMap(viewerPersonId),
  ]);

  if (!visibilityRows.length && !subscriptionRows.length) {
    return null;
  }

  const mostRecentVisibility = visibilityRows.reduce(
    (current, row) => (Date.parse(row.computedAt || "") > Date.parse(current.computedAt || "") ? row : current),
    visibilityRows[0],
  );
  const mostRecentSubscription = subscriptionRows.reduce(
    (current, row) => (Date.parse(row.computedAt || "") > Date.parse(current.computedAt || "") ? row : current),
    subscriptionRows[0],
  );
  const latestComputedAt = [mostRecentVisibility?.computedAt ?? "", mostRecentSubscription?.computedAt ?? ""]
    .filter(Boolean)
    .sort((left, right) => Date.parse(right) - Date.parse(left))[0] ?? "";
  const mapVersion =
    (mostRecentVisibility && Date.parse(mostRecentVisibility.computedAt || "") >= Date.parse(mostRecentSubscription?.computedAt || "")
      ? mostRecentVisibility.mapVersion
      : mostRecentSubscription?.mapVersion) || "";
  const sharedCount = visibilityRows.filter((row) => row.canVitals || row.canStories || row.canMedia || row.canConversations).length;
  const placeholderOnlyCount = visibilityRows.filter((row) => row.placeholderOnly).length;
  const subscribedCount = subscriptionRows.filter((row) => row.isSubscribed).length;

  return {
    visibilityRowCount: visibilityRows.length,
    subscriptionRowCount: subscriptionRows.length,
    subscribedCount,
    sharedCount,
    placeholderOnlyCount,
    lastComputedAt: latestComputedAt,
    mapVersion,
  };
}

/** Keep inheritance separate from the effective rules read by Home and profile access. */
export async function readFamilyRules(personId:string) {
  const [record,subs,shares]=await Promise.all([
    withConnection(async connection=>{
      const result=await connection.execute("SELECT revision, choices FROM famailink_rule_inheritance WHERE person_id=:personId",{personId},OUT_FORMAT);
      return result.rows?.[0] as {REVISION:string;CHOICES:string}|undefined;
    }),
    listSubscriptionDefaults(personId),listShareDefaults(personId)
  ]);
  const inheritance=record?JSON.parse(record.CHOICES) as Inheritance:undefined;
  const model=modelFromRows(subs,shares,inheritance);
  const revision=record?.REVISION??"";
  const version=[revision,...subs.map(r=>r.ruleId),...shares.map(r=>r.ruleId)].join("|");
  return {version,revision,model,subs,shares,inheritance};
}
export async function saveFamilyRules(personId:string,current:Awaited<ReturnType<typeof readFamilyRules>>,model:Model) {
  const {base,pins,rules}=model;
  // The previous combined rule used the same family side for every scope. Keep
  // conversation summaries on their original side when the profile side changes.
  const sides:Inheritance['sides']={}, conversations:Inheritance['conversations']={};
  for(const row of current.shares){
    const c=row.relationshipCategory;
    sides[c]=rules[c].sharing;
    if(row.shareConversations) conversations[c]=current.inheritance?.conversations?.[c]??row.lineageSelection;
  }
  const bind={personId,revision:randomUUID(),choices:JSON.stringify({base,pins,sides,conversations})};
  return withConnection(async connection=>{
    try {
      const result=current.revision
        ?await connection.execute(`UPDATE famailink_rule_inheritance SET revision=:revision,choices=:choices
          WHERE person_id=:personId AND revision=:previous`,{...bind,previous:current.revision},{autoCommit:false})
        :await connection.execute(`INSERT INTO famailink_rule_inheritance (person_id,revision,choices) VALUES (:personId,:revision,:choices)`,bind,{autoCommit:false});
      if(result.rowsAffected!==1) return false;
      const changed=current.subs.filter(r=>rules[r.relationshipCategory].updates!==r.lineageSelection);
      if(changed.length) await writeSubscriptionDefaults(connection,personId,current.subs.map(({relationshipCategory:c})=>({
        relationshipCategory:c,lineageSelection:rules[c].updates
      })));
      const next=current.shares.map(row=>{
        const c=row.relationshipCategory;
        const rule=rules[c];
        const before=current.model.rules[c];
        if(rule.sharing===before.sharing && rule.shareVitals===before.shareVitals && rule.shareMedia===before.shareMedia && rule.shareStories===before.shareStories) return row;
        return {...row,lineageSelection:rule.sharing,shareVitals:rule.shareVitals,shareMedia:rule.shareMedia,shareStories:rule.shareStories};
      });
      if(next.some((row,i)=>row!==current.shares[i])) await writeShareDefaults(connection,personId,next,true);
      await connection.commit();
      return true;
    } catch(error) {
      await connection.rollback();
      if((error as {errorNum?:number}).errorNum===1) return false;
      throw error;
    }
  });
}
