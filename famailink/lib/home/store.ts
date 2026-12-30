import "server-only";
import {planRows,projectPlans} from "./plans.server";
import { homeInbox, inboxSql, memberGroups } from "./inbox.server";
import { enabled as enabledMembersSql, personalAnnouncements, publishAnnouncement } from "./announcements.server";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";
import { homeProfiles } from "@/lib/access/preview";
import { saveSubscriptionChanges } from "@/lib/access/store";
import { nonConversationMediaSql } from "@/lib/media/audience";
import { mediaObjectUrl } from "@/lib/oci/object-storage";
import { addDays, milestonesFor, type GroupItem, type HomeData, type HomeGroup, type parseItem } from "./calendar";

const format = { outFormat: oracledb.OUT_FORMAT_OBJECT };
type Row = Record<string, string | null>;
type Item = NonNullable<ReturnType<typeof parseItem>>;

// Keep the membership predicate in the data statements, including the INSERT.
const membership = `FROM share_threads t
  JOIN share_thread_members m ON m.thread_id = t.thread_id
  WHERE m.person_id = :viewer
    AND t.family_group_key = 'famailink-person'
    AND LOWER(TRIM(NVL(t.audience_type, 'person_group'))) IN ('person_group', 'person_circle')
    AND LOWER(TRIM(NVL(t.thread_status, 'active'))) <> 'archived'
    AND LOWER(TRIM(NVL(m.is_active, 'TRUE'))) <> 'false'`;

// One round trip for the independent calendar inputs. Only the authorized projection leaves the server.
async function calendarInputs(viewer: string) {
  return withConnection(async connection => {
    const result = await connection.execute(
      `SELECT 'couple' AS row_kind, TRIM(husband_person_id) AS first_id, TRIM(wife_person_id) AS second_id,
              TRIM(married_date) AS wedding, household_id AS tie_breaker
         FROM households WHERE TRIM(married_date) IS NOT NULL
       UNION ALL
       SELECT DISTINCT 'death', TRIM(entity_id), NULL, NULL, NULL FROM attributes
         WHERE LOWER(TRIM(entity_type)) = 'person'
           AND (LOWER(TRIM(attribute_type)) IN ('death','died') OR LOWER(TRIM(attribute_type_category)) = 'death')
       UNION ALL
       SELECT 'active', person_id, NULL, NULL, NULL FROM (${enabledMembersSql})
       UNION ALL
       SELECT 'welcome', person_id, NULL, NULL, NULL FROM famailink_welcome WHERE person_id=:viewer
       ORDER BY wedding, tie_breaker`, {viewer}, { ...format, prefetchRows: 256, fetchArraySize: 256 });
    const rows = result.rows as Row[];
    const couples = rows.filter(r => r.ROW_KIND === "couple")
      .map(r => ({ first: r.FIRST_ID ?? "", second: r.SECOND_ID ?? "", date: r.WEDDING ?? "" }));
    const ids = (kind: string) => new Set(rows.filter(r => r.ROW_KIND === kind).map(r => r.FIRST_ID ?? ""));
    return { welcome: ids("welcome").has(viewer), couples, deceased: ids("death"), active: ids("active") };
  });
}

async function readCalendar(viewer: string, today: string,end:string,history:boolean) {
  const [profiles, { welcome, couples, deceased, active }] = await Promise.all([homeProfiles(viewer), calendarInputs(viewer)]);
  const viewerName = profiles.find(p => p.id === viewer)?.name ?? "";
  const people = profiles.filter(p => p.id !== viewer).map(({ id, name, subscribed, relation }) =>
    ({ id, name, subscribed, relation })).sort((a,b) => a.name.localeCompare(b.name));
  const directRecipients = new Set<string>();
  const dates = milestonesFor(today, viewer, profiles, couples, deceased,end);
  for (const p of profiles) {
    if (p.inShareDirectory && p.id !== viewer && active.has(p.id) && !deceased.has(p.id)) directRecipients.add(p.id);
  }
  for (const date of dates) {
    const id = date.people[0].id;
    if (date.kind === "birthday" && directRecipients.has(id)) date.directRecipientId = id;
  }
  const allowed = new Set(profiles.filter(p => p.canMedia).map(p => p.id));
  const birthdays = new Map(dates.filter(m => m.kind === "birthday" && allowed.has(m.people[0].id))
    .map(m => [m.people[0].id, m]));
  const datesPromise = !birthdays.size ? dates : withConnection(async connection => {
    // One metadata lookup for eligible birthdays. Load the protected image
    // only when its dialog opens, and never use a group post as a portrait.
    const binds = Object.fromEntries([...birthdays.keys()].map((id, i) => [`person${i}`, id]));
    try {
      const photos = await connection.execute(
        `SELECT person_id, object_key, headshot FROM (
           SELECT TRIM(p.person_id) AS person_id,
             COALESCE(TRIM(a.thumbnail_object_key), TRIM(a.original_object_key)) AS object_key,
             CASE WHEN TRIM(a.file_id) = TRIM(p.photo_file_id) THEN 'Y' ELSE 'N' END AS headshot,
             ROW_NUMBER() OVER (PARTITION BY p.person_id ORDER BY
               CASE WHEN TRIM(a.file_id) = TRIM(p.photo_file_id) THEN 0 ELSE 1 END,
               a.photo_date DESC NULLS LAST, a.created_at DESC NULLS LAST, a.media_id) AS photo_rank
           FROM people p JOIN media_links l ON TRIM(l.entity_id) = TRIM(p.person_id)
           JOIN media_assets a ON TRIM(a.media_id) = TRIM(l.media_id)
           WHERE TRIM(p.person_id) IN (${Object.keys(binds).map(key => ":" + key).join(",")})
             AND LOWER(TRIM(l.entity_type)) = 'person'
             AND LOWER(TRIM(NVL(l.usage_type,'media'))) <> 'share'
             AND LOWER(TRIM(a.media_kind)) = 'image'
             AND COALESCE(TRIM(a.thumbnail_object_key), TRIM(a.original_object_key)) IS NOT NULL
             AND ${nonConversationMediaSql()}
         ) WHERE photo_rank = 1`, binds, format);
      for (const row of photos.rows as Row[]) {
        const birthday = birthdays.get(row.PERSON_ID!);
        if (birthday && row.OBJECT_KEY) birthday.photo = { url: mediaObjectUrl(row.OBJECT_KEY), headshot: row.HEADSHOT === "Y" };
      }
    } catch (error) {
      console.error("Birthday photos unavailable", (error as { code?: string }).code);
    }
    return dates;
  });
  const [milestones, notices] = await Promise.all([datesPromise, personalAnnouncements(viewer, people,history)]);
  return { ...(welcome ? {welcome} : {}), viewerName, people, milestones, profiles,directRecipients, notices };
}

async function readGroups(viewer: string, today: string,lastDay:string,history:boolean) {
  return withConnection(async connection => {
    const result = await connection.execute(
      `WITH ${memberGroups}, ${inboxSql}, visible_items AS (
        SELECT i.*, ROW_NUMBER() OVER (PARTITION BY i.item_kind ORDER BY i.created_at DESC, i.item_id) AS position_no
        FROM famailink_home_items i JOIN member_groups g ON g.thread_id = i.thread_id
        WHERE i.item_kind = 'announcement' OR i.event_day BETWEEN :today AND :lastDay
      ), feed AS (
        SELECT thread_id,item_id,NULL AS conversation_id FROM visible_items
        ${history?"":"WHERE item_kind='event' OR position_no<=20"}
        UNION ALL
        SELECT thread_id,NULL,conversation_id FROM unread_topics
      )
      SELECT g.thread_id AS group_id, g.group_name, g.member_count, i.item_id, i.item_kind,
        g.muted_until,u.conversation_id,u.title AS topic_title,u.conversation_kind,u.sender,
        u.created_at AS activity_at,u.unread_count,u.blocked,u.photo_key,
        i.title, i.body_text, i.event_day, i.event_time, i.location_label, i.created_at, i.author_person_id,
        COALESCE(TRIM(p.display_name),TRIM(p.first_name || ' ' || p.last_name),'Group member') AS author_name
      FROM member_groups g
      LEFT JOIN feed f ON f.thread_id=g.thread_id
      LEFT JOIN visible_items i ON i.item_id=f.item_id AND i.thread_id=g.thread_id
      LEFT JOIN unread_topics u ON u.conversation_id=f.conversation_id AND u.thread_id=g.thread_id
      LEFT JOIN people p ON p.person_id = i.author_person_id
      ORDER BY i.created_at DESC, i.item_id`, { viewer, today, lastDay }, format);
    const groups = new Map<string, HomeGroup>();
    const items: GroupItem[] = [];
    for (const row of result.rows as Row[]) {
      const groupId = row.GROUP_ID!;
      groups.set(groupId,{ id: groupId, name: row.GROUP_NAME!, size: Number(row.MEMBER_COUNT) });
      if (!row.ITEM_ID) continue;
      const base = { id: row.ITEM_ID, groupId, title: row.TITLE!, text: row.BODY_TEXT ?? "",
        author: row.AUTHOR_NAME!, createdAt: row.CREATED_AT! };
      if (row.ITEM_KIND === "announcement") items.push({ ...base, kind: "announcement" });
      else items.push({ ...base, kind: "event", directRecipientId: row.AUTHOR_PERSON_ID ?? undefined,
        date: row.EVENT_DAY!, time: row.EVENT_TIME ?? "", location: row.LOCATION_LABEL ?? "" });
    }
    const plans=await planRows(connection,viewer);
    return {plans, inbox:homeInbox(result.rows as Row[]), items, groups: [...groups.values()].sort((a,b) => a.name.localeCompare(b.name)) };
  });
}

export async function readHome(viewer: string, today: string, end=addDays(today,29),history=false): Promise<HomeData> {
  const [{ directRecipients, notices,profiles, ...calendar }, {plans,...groups}] = await Promise.all([readCalendar(viewer,today,end,history),readGroups(viewer,history?"0001-01-01":today,end,history)]);
  for (const item of groups.items) {
    if (item.kind === "event" && item.directRecipientId && !directRecipients.has(item.directRecipientId)) {
      delete item.directRecipientId;
    }
  }
  const items = [...groups.items.filter(i=>i.kind==="event"), ...[...notices,...groups.items.filter(i=>i.kind==="announcement")]
    .sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||a.id.localeCompare(b.id)).slice(0,history?undefined:20),...projectPlans(plans,viewer,profiles)];
  return { today, ...calendar, ...groups, items };
}

export async function publishHomeItem(viewer: string, item: Item) {
  if(item.kind==="announcement")return item.selection && item.recipientIds ? publishAnnouncement(viewer,item) : false;
  return withConnection(async connection => {
    try {
      const result = await connection.execute(
        `INSERT INTO famailink_home_items (item_id, thread_id, author_person_id, item_kind, title, body_text,
           event_day, event_time, location_label, created_at)
         SELECT :id, t.thread_id, :viewer, :kind, :title, :bodyText, :eventDay, :eventTime, :place, :stamp
         ${membership} AND t.thread_id = :groupId`,
        { viewer, groupId: item.groupId, id: item.id, kind: item.kind, title: item.title, bodyText: item.text,
          eventDay: item.date, eventTime: item.time, place: item.location, stamp: new Date().toISOString() },
        { autoCommit: true });
      return result.rowsAffected === 1;
    } catch (error) {
      if ((error as { errorNum?: number }).errorNum !== 1) throw error;
      // A retry after a lost response may confirm only the sender's identical, still-visible item.
      const prior = await connection.execute(
        `SELECT i.* FROM famailink_home_items i WHERE i.item_id = :id AND i.author_person_id = :viewer
         AND i.thread_id = :groupId AND EXISTS (SELECT 1 ${membership} AND t.thread_id = i.thread_id)`,
        { viewer, id: item.id, groupId: item.groupId }, format);
      const row = prior.rows[0] as Row | undefined;
      return row?.ITEM_KIND === item.kind && row.TITLE === item.title && (row.BODY_TEXT ?? "") === item.text
        && (row.EVENT_DAY ?? "") === item.date && (row.EVENT_TIME ?? "") === item.time && (row.LOCATION_LABEL ?? "") === item.location;
    }
  });
}

export async function updateHomeSubscriptions(viewer: string, requested: unknown) {
  if (!Array.isArray(requested) || !requested.length) return false;
  const profiles = new Map((await homeProfiles(viewer)).map(p => [p.id, p]));
  const changes = [];
  for (const entry of requested) {
    const target = profiles.get(entry?.id);
    if (!target || target.id === viewer || typeof entry.subscribed !== "boolean") return false;
    profiles.delete(target.id);
    const effect = entry.subscribed === target.defaultSubscribed ? null : entry.subscribed ? "allow" as const : "deny" as const;
    changes.push({ targetPersonId: target.id, effect });
  }
  await saveSubscriptionChanges(viewer, changes);
  return true;
}
