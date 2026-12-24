import "server-only";

import { createHash, randomUUID } from "node:crypto";
import oracledb from "oracledb";
import { getConversationCircleForPerson, getNotificationConversation, listConversationNotificationRecipients } from "@/lib/conversations/store";
import { withConnection } from "@/lib/oci/client";
import {
  getWebPushPublicKey,
  isExpiredPushSubscriptionError,
  isWebPushConfigured,
  sendWebPushMessage,
  summarizePushError,
  type PushPayload,
} from "@/lib/notifications/webpush";

const OUT_FORMAT = { outFormat: oracledb.OUT_FORMAT_OBJECT };
const FAMAILINK_SHARE_KEY = "famailink-person";
const DEFAULT_RETRY_SECONDS = 3;

let notificationTablesEnsured = false;

type DbConnection = {
  execute: (
    sql: string,
    binds?: Record<string, unknown>,
    options?: Record<string, unknown>,
  ) => Promise<{ rows?: Record<string, unknown>[]; rowsAffected?: number }>;
  commit: () => Promise<void>;
};

type SessionActor = {
  personId: string;
  username: string;
  userEmail: string;
};

type PushSubscriptionRow = {
  subscriptionId: string;
  familyGroupKey: string;
  personId: string;
  userEmail: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  deviceLabel: string;
  userAgent: string;
  lastSeenAt: string;
  createdAt: string;
  isActive: boolean;
};

type NotificationOutboxRow = {
  notificationId: string;
  familyGroupKey: string;
  personId: string;
  userEmail: string;
  channel: string;
  eventType: string;
  entityType: string;
  entityId: string;
  payloadJson: string;
  status: string;
  attemptCount: number;
  nextAttemptAt: string;
  lastError: string;
  createdAt: string;
  sentAt: string;
};

function normalize(value?: unknown) {
  return String(value ?? "").trim();
}

function normalizeLower(value?: unknown) {
  return normalize(value).toLowerCase();
}

function getCell(row: Record<string, unknown>, key: string) {
  const value = row[key];
  return value === undefined || value === null ? "" : String(value).trim();
}

function getNumber(row: Record<string, unknown>, key: string) {
  const parsed = Number.parseInt(getCell(row, key), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function nowIso() {
  return new Date().toISOString();
}

function newId(prefix: string) {
  return `${prefix}-${randomUUID().replace(/-/g, "").slice(0, 18)}`;
}

function buildSubscriptionId(endpoint: string, personId: string) {
  const seed = `${normalizeLower(endpoint)}|${normalizeLower(personId)}`;
  return `psub-${createHash("sha1").update(seed).digest("hex").slice(0, 24)}`;
}

function buildNotificationUrl(circleId: string, conversationId: string) {
  const params = new URLSearchParams();
  if (normalize(circleId)) params.set("circleId", normalize(circleId));
  if (normalize(circleId) && normalize(conversationId)) params.set("conversationId", normalize(conversationId));
  const query = params.toString();
  return query ? `/conversations?${query}` : "/conversations";
}

function truncateForNotification(value: string, max = 140) {
  const normalized = normalize(value).replace(/\s+/g, " ");
  if (!normalized) return "";
  return normalized.length <= max ? normalized : `${normalized.slice(0, max - 1)}…`;
}

function nextAttemptIso(delaySeconds = DEFAULT_RETRY_SECONDS) {
  return new Date(Date.now() + delaySeconds * 1000).toISOString();
}

function isCompatibleDdlError(message: string) {
  return /ORA-00955|ORA-01408|ORA-01430|ORA-01442|name is already used|such column list already indexed/i.test(message);
}

function isColumnAlreadyCompatibleError(message: string) {
  return /ORA-01430|ORA-01442|duplicate column name|column already exists/i.test(message);
}

async function tryExecuteDdl(connection: DbConnection, sql: string) {
  try {
    await connection.execute(sql);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!isCompatibleDdlError(message)) throw error;
  }
}

async function ensureNotificationTables(connection: DbConnection) {
  if (notificationTablesEnsured) return;

  await tryExecuteDdl(
    connection,
    `CREATE TABLE push_subscriptions (
       subscription_id VARCHAR2(128) PRIMARY KEY,
       family_group_key VARCHAR2(128) NOT NULL,
       person_id VARCHAR2(128) NOT NULL,
       user_email VARCHAR2(320),
       endpoint VARCHAR2(2000) NOT NULL,
       p256dh VARCHAR2(2000),
       auth VARCHAR2(1024),
       device_label VARCHAR2(256),
       user_agent VARCHAR2(2000),
       last_seen_at VARCHAR2(64),
       created_at VARCHAR2(64),
       is_active VARCHAR2(8)
     )`,
  );

  for (const columnSql of [
    "family_group_key VARCHAR2(128)",
    "person_id VARCHAR2(128)",
    "user_email VARCHAR2(320)",
    "endpoint VARCHAR2(2000)",
    "p256dh VARCHAR2(2000)",
    "auth VARCHAR2(1024)",
    "device_label VARCHAR2(256)",
    "user_agent VARCHAR2(2000)",
    "last_seen_at VARCHAR2(64)",
    "created_at VARCHAR2(64)",
    "is_active VARCHAR2(8)",
  ]) {
    try {
      await connection.execute(`ALTER TABLE push_subscriptions ADD (${columnSql})`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!isColumnAlreadyCompatibleError(message)) throw error;
    }
  }

  await tryExecuteDdl(connection, "CREATE UNIQUE INDEX ux_push_subscriptions_endpoint ON push_subscriptions(endpoint)");
  await tryExecuteDdl(connection, "CREATE INDEX ix_push_subscriptions_person ON push_subscriptions(family_group_key, person_id, is_active)");

  await tryExecuteDdl(
    connection,
    `CREATE TABLE notification_outbox (
       notification_id VARCHAR2(128) PRIMARY KEY,
       family_group_key VARCHAR2(128) NOT NULL,
       person_id VARCHAR2(128) NOT NULL,
       user_email VARCHAR2(320),
       channel VARCHAR2(32),
       event_type VARCHAR2(64),
       entity_type VARCHAR2(64),
       entity_id VARCHAR2(256),
       payload_json CLOB,
       status VARCHAR2(32),
       attempt_count NUMBER,
       next_attempt_at VARCHAR2(64),
       last_error VARCHAR2(2000),
       created_at VARCHAR2(64),
       sent_at VARCHAR2(64)
     )`,
  );

  for (const columnSql of [
    "family_group_key VARCHAR2(128)",
    "person_id VARCHAR2(128)",
    "user_email VARCHAR2(320)",
    "channel VARCHAR2(32)",
    "event_type VARCHAR2(64)",
    "entity_type VARCHAR2(64)",
    "entity_id VARCHAR2(256)",
    "payload_json CLOB",
    "status VARCHAR2(32)",
    "attempt_count NUMBER",
    "next_attempt_at VARCHAR2(64)",
    "last_error VARCHAR2(2000)",
    "created_at VARCHAR2(64)",
    "sent_at VARCHAR2(64)",
  ]) {
    try {
      await connection.execute(`ALTER TABLE notification_outbox ADD (${columnSql})`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!isColumnAlreadyCompatibleError(message)) throw error;
    }
  }

  await tryExecuteDdl(connection, "CREATE INDEX ix_notification_outbox_status ON notification_outbox(status, next_attempt_at, created_at)");
  await tryExecuteDdl(connection, "CREATE INDEX ix_notification_outbox_person ON notification_outbox(family_group_key, person_id, created_at)");

  await connection.commit();
  notificationTablesEnsured = true;
}

function mapPushSubscription(row: Record<string, unknown>): PushSubscriptionRow {
  return {
    subscriptionId: getCell(row, "SUBSCRIPTION_ID"),
    familyGroupKey: getCell(row, "FAMILY_GROUP_KEY"),
    personId: getCell(row, "PERSON_ID"),
    userEmail: getCell(row, "USER_EMAIL"),
    endpoint: getCell(row, "ENDPOINT"),
    p256dh: getCell(row, "P256DH"),
    auth: getCell(row, "AUTH"),
    deviceLabel: getCell(row, "DEVICE_LABEL"),
    userAgent: getCell(row, "USER_AGENT"),
    lastSeenAt: getCell(row, "LAST_SEEN_AT"),
    createdAt: getCell(row, "CREATED_AT"),
    isActive: normalizeLower(getCell(row, "IS_ACTIVE")) !== "false",
  };
}

function mapNotificationOutbox(row: Record<string, unknown>): NotificationOutboxRow {
  return {
    notificationId: getCell(row, "NOTIFICATION_ID"),
    familyGroupKey: getCell(row, "FAMILY_GROUP_KEY"),
    personId: getCell(row, "PERSON_ID"),
    userEmail: getCell(row, "USER_EMAIL"),
    channel: getCell(row, "CHANNEL"),
    eventType: getCell(row, "EVENT_TYPE"),
    entityType: getCell(row, "ENTITY_TYPE"),
    entityId: getCell(row, "ENTITY_ID"),
    payloadJson: getCell(row, "PAYLOAD_JSON"),
    status: getCell(row, "STATUS"),
    attemptCount: getNumber(row, "ATTEMPT_COUNT"),
    nextAttemptAt: getCell(row, "NEXT_ATTEMPT_AT"),
    lastError: getCell(row, "LAST_ERROR"),
    createdAt: getCell(row, "CREATED_AT"),
    sentAt: getCell(row, "SENT_AT"),
  };
}

export function getPushSupportStatus() {
  const publicKey = getWebPushPublicKey();
  return {
    supported: Boolean(publicKey && isWebPushConfigured()),
    publicKey,
  };
}

export async function listActivePushSubscriptionsForPerson(personId: string) {
  const normalizedPersonId = normalize(personId);
  if (!normalizedPersonId) return [] as PushSubscriptionRow[];
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureNotificationTables(connection);
    const result = await connection.execute(
      `SELECT
         subscription_id,
         family_group_key,
         person_id,
         user_email,
         endpoint,
         p256dh,
         auth,
         device_label,
         user_agent,
         last_seen_at,
         created_at,
         is_active
       FROM push_subscriptions
       WHERE LOWER(TRIM(family_group_key)) = :familyGroupKey
         AND TRIM(person_id) = :personId
         AND LOWER(TRIM(NVL(is_active, 'TRUE'))) <> 'false'
       ORDER BY created_at DESC`,
      {
        familyGroupKey: FAMAILINK_SHARE_KEY,
        personId: normalizedPersonId,
      },
      OUT_FORMAT,
    );
    return (result.rows ?? []).map(mapPushSubscription);
  });
}

export async function upsertPushSubscription(input: {
  personId: string;
  userEmail?: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  deviceLabel?: string;
  userAgent?: string;
}) {
  const personId = normalize(input.personId);
  const endpoint = normalize(input.endpoint);
  if (!personId || !endpoint) {
    throw new Error("person_id_and_endpoint_required");
  }

  const now = nowIso();
  const subscriptionId = buildSubscriptionId(endpoint, personId);
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureNotificationTables(connection);
    await connection.execute(
      `MERGE INTO push_subscriptions target
       USING (
         SELECT
           :subscriptionId AS subscription_id,
           :familyGroupKey AS family_group_key,
           :personId AS person_id,
           :userEmail AS user_email,
           :endpoint AS endpoint,
           :p256dh AS p256dh,
           :auth AS auth,
           :deviceLabel AS device_label,
           :userAgent AS user_agent,
           :lastSeenAt AS last_seen_at,
           :createdAt AS created_at,
           :isActive AS is_active
         FROM dual
       ) source
       ON (TRIM(target.endpoint) = TRIM(source.endpoint))
       WHEN MATCHED THEN UPDATE SET
         target.family_group_key = source.family_group_key,
         target.person_id = source.person_id,
         target.user_email = source.user_email,
         target.p256dh = source.p256dh,
         target.auth = source.auth,
         target.device_label = source.device_label,
         target.user_agent = source.user_agent,
         target.last_seen_at = source.last_seen_at,
         target.is_active = source.is_active
       WHEN NOT MATCHED THEN INSERT (
         subscription_id,
         family_group_key,
         person_id,
         user_email,
         endpoint,
         p256dh,
         auth,
         device_label,
         user_agent,
         last_seen_at,
         created_at,
         is_active
       ) VALUES (
         source.subscription_id,
         source.family_group_key,
         source.person_id,
         source.user_email,
         source.endpoint,
         source.p256dh,
         source.auth,
         source.device_label,
         source.user_agent,
         source.last_seen_at,
         source.created_at,
         source.is_active
       )`,
      {
        subscriptionId,
        familyGroupKey: FAMAILINK_SHARE_KEY,
        personId,
        userEmail: normalizeLower(input.userEmail) || null,
        endpoint,
        p256dh: normalize(input.p256dh) || null,
        auth: normalize(input.auth) || null,
        deviceLabel: normalize(input.deviceLabel) || null,
        userAgent: normalize(input.userAgent) || null,
        lastSeenAt: now,
        createdAt: now,
        isActive: "TRUE",
      },
      { autoCommit: true },
    );

    const subscriptions = await listActivePushSubscriptionsForPerson(personId);
    const saved = subscriptions.find((entry) => entry.endpoint === endpoint);
    if (!saved) throw new Error("push_subscription_save_failed");
    return saved;
  });
}

export async function deactivatePushSubscriptionByEndpoint(input: { personId: string; endpoint: string }) {
  const personId = normalize(input.personId);
  const endpoint = normalize(input.endpoint);
  if (!personId || !endpoint) return false;
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureNotificationTables(connection);
    const result = await connection.execute(
      `UPDATE push_subscriptions
       SET is_active = 'FALSE'
       WHERE LOWER(TRIM(family_group_key)) = :familyGroupKey
         AND TRIM(person_id) = :personId
         AND TRIM(endpoint) = :endpoint`,
      {
        familyGroupKey: FAMAILINK_SHARE_KEY,
        personId,
        endpoint,
      },
      { autoCommit: true },
    );
    return Boolean(result.rowsAffected);
  });
}

async function createNotificationOutboxEntries(input: Array<{
  notificationId: string;
  personId: string;
  userEmail?: string;
  eventType: string;
  entityType: string;
  entityId: string;
  payloadJson: string;
  createdAt: string;
}>) {
  if (!input.length) return 0;
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureNotificationTables(connection);
    let inserted = 0;
    for (const item of input) {
      try {
        await connection.execute(
          `INSERT INTO notification_outbox (
             notification_id,
             family_group_key,
             person_id,
             user_email,
             channel,
             event_type,
             entity_type,
             entity_id,
             payload_json,
             status,
             attempt_count,
             next_attempt_at,
             last_error,
             created_at,
             sent_at
           ) VALUES (
             :notificationId,
             :familyGroupKey,
             :personId,
             :userEmail,
             :channel,
             :eventType,
             :entityType,
             :entityId,
             :payloadJson,
             :status,
             :attemptCount,
             :nextAttemptAt,
             :lastError,
             :createdAt,
             :sentAt
           )`,
          {
            notificationId: normalize(item.notificationId),
            familyGroupKey: FAMAILINK_SHARE_KEY,
            personId: normalize(item.personId),
            userEmail: normalizeLower(item.userEmail) || null,
            channel: "webpush",
            eventType: normalizeLower(item.eventType) || "share_update",
            entityType: normalizeLower(item.entityType) || "share_post",
            entityId: normalize(item.entityId),
            payloadJson: normalize(item.payloadJson) || "{}",
            status: "pending",
            attemptCount: 0,
            nextAttemptAt: null,
            lastError: null,
            createdAt: normalize(item.createdAt) || nowIso(),
            sentAt: null,
          },
          { autoCommit: false },
        );
        inserted += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!/ORA-00001/i.test(message)) throw error;
      }
    }
    await connection.commit();
    return inserted;
  });
}

async function getPendingNotificationOutbox(limit = 50) {
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureNotificationTables(connection);
    const result = await connection.execute(
      `SELECT * FROM (
         SELECT
           notification_id,
           family_group_key,
           person_id,
           user_email,
           channel,
           event_type,
           entity_type,
           entity_id,
           payload_json,
           status,
           attempt_count,
           next_attempt_at,
           last_error,
           created_at,
           sent_at
         FROM notification_outbox
         WHERE LOWER(TRIM(NVL(status, 'pending'))) = 'pending'
           AND LOWER(TRIM(NVL(channel, 'webpush'))) = 'webpush'
           AND LOWER(TRIM(family_group_key)) = :familyGroupKey
           AND (
             NULLIF(TRIM(next_attempt_at), '') IS NULL
             OR TRIM(next_attempt_at) <= :nowIso
           )
         ORDER BY created_at, notification_id
       )
       WHERE ROWNUM <= :limit`,
      {
        familyGroupKey: FAMAILINK_SHARE_KEY,
        nowIso: nowIso(),
        limit: Math.max(1, Math.min(200, Math.trunc(limit))),
      },
      OUT_FORMAT,
    );
    return (result.rows ?? []).map(mapNotificationOutbox);
  });
}

async function markNotificationOutboxSent(notificationId: string) {
  const normalized = normalize(notificationId);
  if (!normalized) return false;
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureNotificationTables(connection);
    const result = await connection.execute(
      `UPDATE notification_outbox
       SET status = 'sent',
           sent_at = :sentAt,
           last_error = NULL
       WHERE TRIM(notification_id) = :notificationId`,
      {
        notificationId: normalized,
        sentAt: nowIso(),
      },
      { autoCommit: true },
    );
    return Boolean(result.rowsAffected);
  });
}

async function markNotificationOutboxFailed(entry:NotificationOutboxRow, errorMessage: string, payloadJson:string) {
  const normalized = normalize(entry.notificationId);
  if (!normalized) return false;
  return withConnection(async (rawConnection) => {
    const connection = rawConnection as DbConnection;
    await ensureNotificationTables(connection);
    const result = await connection.execute(
      `UPDATE notification_outbox
       SET status = 'pending',
           attempt_count = NVL(attempt_count, 0) + 1,
           payload_json = :payloadJson,
           next_attempt_at = :nextAttemptAt,
           last_error = :lastError
       WHERE TRIM(notification_id) = :notificationId`,
      {
        notificationId: normalized,
        payloadJson,
        nextAttemptAt: nextAttemptIso([DEFAULT_RETRY_SECONDS,30,120][entry.attemptCount] ?? 300),
        lastError: truncateForNotification(errorMessage, 1800),
      },
      { autoCommit: true },
    );
    return Boolean(result.rowsAffected);
  });
}

function buildConversationNotificationPayload(input: {
  actor: SessionActor;
  circleTitle: string;
  conversationTitle: string;
  circleId: string;
  conversationId: string;
  eventType: string;
  previewText: string;
  notificationId: string;
}): PushPayload {
  const actorName = normalize(input.actor.username) || "Someone";
  const conversationTitle = normalize(input.conversationTitle) || "Conversation";
  const circleTitle = normalize(input.circleTitle) || "Family Group";
  const preview = truncateForNotification(input.previewText);
  if (input.eventType === "conversation_created") {
    return {
      title: `${conversationTitle} · ${circleTitle}`,
      body: preview ? `${actorName} started a conversation: ${preview}` : `${actorName} started a new conversation.`,
      url: buildNotificationUrl(input.circleId, input.conversationId),
      tag: `conversation:${input.conversationId}`,
      notificationId: input.notificationId,
    };
  }
  if (input.eventType === "comment_posted") {
    return {
      title: `${conversationTitle} · ${circleTitle}`,
      body: preview ? `${actorName} commented: ${preview}` : `${actorName} added a comment.`,
      url: buildNotificationUrl(input.circleId, input.conversationId),
      tag: `conversation:${input.conversationId}`,
      notificationId: input.notificationId,
    };
  }
  return {
    title: `${conversationTitle} · ${circleTitle}`,
    body: preview ? `${actorName}: ${preview}` : `${actorName} posted a new message.`,
    url: buildNotificationUrl(input.circleId, input.conversationId),
    tag: `conversation:${input.conversationId}`,
    notificationId: input.notificationId,
  };
}

export async function queueConversationActivityNotifications(input: {
  actor: SessionActor;
  circleId: string;
  conversationId: string;
  eventType: "conversation_created" | "message_posted" | "comment_posted";
  entityType: "share_conversation" | "share_post" | "share_comment";
  entityId: string;
  previewText: string;
}) {
  const circle = await getConversationCircleForPerson(input.circleId, input.actor.personId);
  if (!circle) return 0;
  const conversation = await getNotificationConversation({
    circleId: input.circleId, personId:input.actor.personId, conversationId:input.conversationId,
  });
  if (!conversation) return 0;

  const createdAt = nowIso();
  const recipients = await listConversationNotificationRecipients({ circleId: input.circleId, conversationId: input.conversationId, actorPersonId: input.actor.personId });
  const entries = recipients
    .filter((personId) => personId !== normalize(input.actor.personId))
    .map((personId) => {
      const notificationId = newId("notif");
      const payload = buildConversationNotificationPayload({
        actor: input.actor,
        circleTitle: circle.title,
        conversationTitle: conversation.title,
        circleId: circle.circleId,
        conversationId: conversation.conversationId,
        eventType: input.eventType,
        previewText: input.previewText,
        notificationId,
      });
      return {
        notificationId,
        personId,
        eventType: input.eventType,
        entityType: input.entityType,
        entityId: input.entityId,
        payloadJson: JSON.stringify(payload),
        createdAt,
      };
    });

  return createNotificationOutboxEntries(entries);
}

async function getNotificationActor(entry: NotificationOutboxRow, circleId: string, conversationId: string): Promise<string> {
  const source = entry.entityType === "share_post"
    ? "SELECT p.author_person_id AS actor_person_id FROM share_posts p WHERE p.post_id = :entityId AND p.thread_id = :circleId AND p.conversation_id = :conversationId AND NVL(p.post_status, 'active') <> 'deleted'"
    : entry.entityType === "share_comment"
      ? "SELECT sc.author_person_id AS actor_person_id FROM share_post_comments sc INNER JOIN share_posts p ON p.post_id = sc.post_id WHERE sc.comment_id = :entityId AND p.thread_id = :circleId AND p.conversation_id = :conversationId AND NVL(p.post_status, 'active') <> 'deleted' AND NVL(sc.comment_status, 'active') <> 'deleted'"
      : entry.entityType === "share_conversation"
        ? "SELECT created_by_person_id AS actor_person_id FROM share_conversations WHERE conversation_id = :entityId AND thread_id = :circleId AND conversation_id = :conversationId AND NVL(conversation_status, 'active') <> 'archived'" : "";
  if (!source) return "";
  return withConnection(async (connection) => {
    const result = await connection.execute(source, { entityId: entry.entityId, circleId, conversationId }, OUT_FORMAT);
    return getCell(result.rows?.[0] ?? {}, "ACTOR_PERSON_ID");
  });
}

// Reserve a due recipient before calling the provider. Overlapping sends must
// not deliver the same row twice. A stopped function releases its lease by expiry.
async function reserve(entry:NotificationOutboxRow) {
  return withConnection(async connection=>{
    const result=await connection.execute(
      `UPDATE notification_outbox SET next_attempt_at=:lease
        WHERE notification_id=:id AND family_group_key=:familyGroupKey AND status='pending'
          AND NVL(attempt_count,0)=:attempt AND (next_attempt_at IS NULL OR next_attempt_at<=:nowIso)`,
      {id:entry.notificationId,familyGroupKey:FAMAILINK_SHARE_KEY,attempt:entry.attemptCount,
        lease:nextAttemptIso(90),nowIso:nowIso()}, {autoCommit:true});
    return result.rowsAffected===1;
  });
}

async function deliver(entry:NotificationOutboxRow) {
  const {notificationId:id,personId}=entry;
  // Avoid a stale phone alert in the daily recovery pass. The unread message remains in Share.
  if (Date.parse(entry.createdAt)<Date.now()-3600000) {
    await markNotificationOutboxSent(id);
    return "skipped";
  }
  const {retryDevices,...payload}=JSON.parse(entry.payloadJson) as PushPayload & {retryDevices?:string[]};
  const destination = new URL(payload.url,"https://famailink.invalid");
  const circleId=destination.searchParams.get("circleId") || "";
  const conversationId=destination.searchParams.get("conversationId") || "";
  // Removal, mute, blocks, account changes and source deletion also apply on retry.
  const actorPersonId=await getNotificationActor(entry,circleId,conversationId);
  const recipients = actorPersonId && actorPersonId!==personId && circleId && conversationId &&
    payload.title && payload.body && destination.origin==="https://famailink.invalid" && destination.pathname==="/conversations"
    ? await listConversationNotificationRecipients({circleId,conversationId,actorPersonId}) : [];
  const subscriptions=recipients.includes(personId)
    ? (await listActivePushSubscriptionsForPerson(personId)).filter(device=>!retryDevices || retryDevices.includes(device.subscriptionId)) : [];
  const retry:string[]=[];
  let delivered=false;
  for (let i=0;i<subscriptions.length;i+=2) {
    await Promise.all(subscriptions.slice(i,i+2).map(async device=>{
      try {
        await sendWebPushMessage(device,payload);
        delivered=true;
      } catch (error) {
        if (isExpiredPushSubscriptionError(error)) {
          await deactivatePushSubscriptionByEndpoint({personId,endpoint:device.endpoint});
        } else retry.push(device.subscriptionId);
      }
    }));
  }
  if (retry.length) {
    // Keep device IDs in the outbox only. Never repeat a successful device when a sibling failed.
    await markNotificationOutboxFailed(entry,"temporary_push_failure",JSON.stringify({...payload,retryDevices:retry}));
    return "failed";
  }
  await markNotificationOutboxSent(id);
  return delivered ? "sent" : "skipped";
}

export async function dispatchPendingPushNotifications(limit = 50) {
  if (!isWebPushConfigured()) return {configured:false,processed:0,sent:0,failed:0};
  const totals={configured:true,processed:0,sent:0,failed:0};
  const deadline=Date.now()+16000;
  // Bound concurrency to the OCI pool size. The first retry runs in the same
  // background job even when this was the family's last message of the day.
  for (let pass=0;pass<4 && Date.now()<deadline;pass++) {
    const pending=await getPendingNotificationOutbox(limit);
    let retrySoon=false;
    for (let i=0;i<pending.length && Date.now()<deadline;i+=4) {
      await Promise.all(pending.slice(i,i+4).map(async entry=>{
        if (!await reserve(entry)) return;
        totals.processed++;
        let outcome;
        try { outcome=await deliver(entry); }
        catch (error) {
          await markNotificationOutboxFailed(entry,summarizePushError(error),entry.payloadJson);
          outcome="failed";
        }
        if (outcome==="sent") totals.sent++;
        if (outcome==="failed") {
          totals.failed++;
          if (!entry.attemptCount) retrySoon=true;
        }
      }));
    }
    if (retrySoon && pass<3) await new Promise(resolve=>setTimeout(resolve,3100));
    else if (pending.length<limit) break;
  }
  return totals;
}
