import "server-only";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";
import {
  buildFamilyGraph,
  computeTreeHitsForViewer,
  listPeopleLite,
  listRelationshipsLite,
} from "@/lib/family/store";
import { listBlockedPersonIds } from "@/lib/access/blocks";
import { listShareDefaults,listSharePersonExceptions,subscriptionRules } from "@/lib/access/store";
import { evaluateSharingScopes,evaluateSubscriptionDefault } from "@/lib/access/preview";
import { buildDirectory, recipients, type Selection } from "./audience";
import type { GroupItem, HomePerson } from "./calendar";

const format = { outFormat: oracledb.OUT_FORMAT_OBJECT };
export const enabled = `SELECT a.person_id FROM famailink_app_access a WHERE a.is_enabled='TRUE'
  AND EXISTS (SELECT 1 FROM user_access u WHERE u.person_id=a.person_id
    AND LOWER(TRIM(NVL(u.is_enabled,'TRUE'))) IN ('true','1','y','yes'))`;

export async function announcementDirectory(author: string, preferences=false) {
  const [people, edges, blocked, rows] = await Promise.all([
    listPeopleLite(),
    listRelationshipsLite(),
    listBlockedPersonIds(author),
    withConnection(
      async (db) =>
        (
          await db.execute(
            `WITH enabled AS (${enabled})
      SELECT a.person_id AS subscriber, x.effect, r.*
      FROM enabled a LEFT JOIN subscription_default_rules r ON r.viewer_person_id=a.person_id
      LEFT JOIN subscription_person_exceptions x ON x.viewer_person_id=a.person_id AND x.target_person_id=:author
      WHERE EXISTS (SELECT 1 FROM enabled WHERE person_id=:author)
      ORDER BY r.updated_at DESC NULLS LAST, r.created_at DESC NULLS LAST`,
            { author },
            format,
          )
        ).rows as Record<string, string>[],
    ),
  ]);
  const graph = buildFamilyGraph(people, edges);
  const byViewer = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = byViewer.get(row.SUBSCRIBER) ?? [];
    list.push(row);
    byViewer.set(row.SUBSCRIBER, list);
  }
  const [ownerDefaults,ownerPersonExceptions]=preferences?
    await Promise.all([listShareDefaults(author),listSharePersonExceptions(author)]):[[],[]];
  const forward=preferences?computeTreeHitsForViewer(author,graph):null;
  const eligible = new Set<string>();
  for (const [viewer, rules] of byViewer) {
    if (viewer === author || blocked.includes(viewer)) continue;
    const hits = computeTreeHitsForViewer(viewer, graph).get(author);
    if(preferences&&!evaluateSharingScopes({ownerPersonId:author,viewerPersonId:viewer,ownerDefaults,ownerPersonExceptions,
      viewerHitsFromOwner:forward?.get(viewer),ownerIsExtended:!!hits?.has("extended_family")}).stories.allowed)continue;
    const exception = rules[0].EFFECT?.toLowerCase();
    if (
      hits &&
      (exception
        ? exception === "allow"
        : evaluateSubscriptionDefault(
            subscriptionRules(
              viewer,
              rules.filter((r) => r.RULE_ID),
            ),
            hits,
          ).allowed)
    )
      eligible.add(viewer);
  }
  return buildDirectory(author, graph, eligible, new Set(blocked));
}

type Notice = { id: string; title: string; text: string; selection: Selection; recipientIds: string[] };
export async function publishAnnouncement(viewer: string, item: Notice) {
  const directory = await announcementDirectory(viewer);
  const ids = recipients(directory, item.selection)
    .map((p) => p.id)
    .sort();
  const reviewed = [...item.recipientIds].sort();
  if (!ids.length || ids.length !== reviewed.length || ids.some((id, i) => id !== reviewed[i])) return false;
  const audience = item.selection.side === "everyone" ? "subscribers" : "family";
  return withConnection(async (db) => {
    try {
      const inserted = await db.execute(
        `INSERT INTO famailink_home_items
        (item_id,author_person_id,item_kind,audience_type,title,body_text,created_at)
        SELECT :id,:viewer,'announcement',:audience,:title,:body,:stamp FROM (${enabled}) WHERE person_id=:viewer`,
        {
          viewer,
          id: item.id,
          audience,
          title: item.title,
          body: item.text,
          stamp: new Date().toISOString(),
        },
        { autoCommit: false },
      );
      if (inserted.rowsAffected !== 1) {
        await db.rollback();
        return false;
      }
      const saved = await db.executeMany(
        `INSERT INTO famailink_announcement_recipients(item_id,person_id)
        SELECT :id,:target FROM (${enabled}) WHERE person_id=:target
        AND NOT EXISTS (SELECT 1 FROM famailink_person_blocks WHERE
          (blocker_person_id=:viewer AND blocked_person_id=:target) OR
          (blocker_person_id=:target AND blocked_person_id=:viewer))`,
        ids.map((target) => ({ id: item.id, target, viewer })),
        { autoCommit: false },
      );
      if (saved.rowsAffected !== ids.length) {
        await db.rollback();
        return false;
      }
      await db.commit();
      return true;
    } catch (error) {
      await db.rollback();
      if ((error as { errorNum?: number }).errorNum !== 1) throw error;
      const prior = await db.execute(
        `SELECT r.person_id FROM famailink_home_items i
        JOIN famailink_announcement_recipients r ON i.item_id=r.item_id
        WHERE i.item_id=:id AND i.author_person_id=:viewer AND i.title=:title AND i.body_text=:body AND i.audience_type=:audience`,
        { id: item.id, viewer, title: item.title, body: item.text, audience },
        format,
      );
      const original = (prior.rows as { PERSON_ID: string }[]).map((r) => r.PERSON_ID).sort();
      return original.length === ids.length && ids.every((id, i) => original[i] === id);
    }
  });
}

export async function personalAnnouncements(viewer: string, people: HomePerson[], history=false): Promise<GroupItem[]> {
  // Only current, unblocked subscriptions from the live Home read may qualify.
  const followed = people.filter((p) => p.subscribed).map((p) => p.id);
  const binds: Record<string, string> = { viewer };
  const predicates: string[] = [];
  for (let i = 0; i < followed.length; i += 900) {
    const names = followed.slice(i, i + 900).map((id, j) => {
      const key = "p" + (i + j);
      binds[key] = id;
      return ":" + key;
    });
    predicates.push("i.author_person_id IN (" + names.join(",") + ")");
  }
  return withConnection(async (db) => {
    const result = await db.execute(
      `WITH enabled AS (${enabled}), notices AS (
      SELECT i.*, ROW_NUMBER() OVER (ORDER BY i.created_at DESC,i.item_id) AS rn
      FROM famailink_home_items i JOIN enabled a ON a.person_id=i.author_person_id
      WHERE i.item_kind='announcement' AND i.thread_id IS NULL AND i.audience_type IN ('family','subscribers')
        AND EXISTS (SELECT 1 FROM enabled WHERE person_id=:viewer)
        AND (i.author_person_id=:viewer OR ((${predicates.join(" OR ") || "1=0"})
          AND EXISTS (SELECT 1 FROM famailink_announcement_recipients r WHERE r.item_id=i.item_id AND r.person_id=:viewer)
          AND NOT EXISTS (SELECT 1 FROM famailink_person_blocks b WHERE
            (b.blocker_person_id=:viewer AND b.blocked_person_id=i.author_person_id) OR
            (b.blocker_person_id=i.author_person_id AND b.blocked_person_id=:viewer)))))
      SELECT n.*, COALESCE(author.display_name,author.first_name,'Family member') AS author_name,
        COALESCE(p.display_name,p.first_name,r.person_id) AS recipient
      FROM notices n JOIN people author ON author.person_id=n.author_person_id
      LEFT JOIN famailink_announcement_recipients r ON n.author_person_id=:viewer AND r.item_id=n.item_id
      LEFT JOIN people p ON p.person_id=r.person_id ${history?"":"WHERE n.rn<=20"} ORDER BY n.rn,recipient`,
      binds,
      format,
    );
    const out = new Map<string, Extract<GroupItem, { kind: "announcement" }>>();
    for (const row of result.rows as Record<string, string>[]) {
      const item = out.get(row.ITEM_ID) ?? {
        id: row.ITEM_ID,
        groupId: "",
        kind: "announcement" as const,
        title: row.TITLE,
        author: row.AUTHOR_NAME,
        text: row.BODY_TEXT,
        createdAt: row.CREATED_AT,
        ...(row.AUTHOR_PERSON_ID === viewer ? { recipients: [] as string[] } : {}),
      };
      if (row.RECIPIENT) item.recipients?.push(row.RECIPIENT);
      out.set(row.ITEM_ID, item);
    }
    return [...out.values()];
  });
}
