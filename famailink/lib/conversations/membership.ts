import "server-only";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";

export type MemberAction = "leave" | "remove" | "transfer" | "mute" | "unmute";

export async function changeGroupMembership(input: { actorPersonId: string; circleId: string; action: MemberAction; targetPersonId?: string }) {
  return withConnection(async (connection) => {
    try {
      // Serialize ownership/membership edits so two owners cannot be elected or the last owner removed.
      const group = await connection.execute(
        `SELECT owner_person_id FROM share_threads WHERE TRIM(thread_id) = :circleId
          AND family_group_key = 'famailink-person'
          AND LOWER(TRIM(NVL(thread_status, 'active'))) <> 'archived' FOR UPDATE`,
        { circleId: input.circleId }, { outFormat: oracledb.OUT_FORMAT_OBJECT },
      );
      if (!group.rows?.length) throw new Error("group_not_found");
      const owner = String(group.rows[0].OWNER_PERSON_ID ?? "").trim();
      const result = await connection.execute(
        `SELECT person_id FROM share_thread_members WHERE TRIM(thread_id) = :circleId
          AND LOWER(TRIM(NVL(is_active, 'TRUE'))) <> 'false'`,
        { circleId: input.circleId }, { outFormat: oracledb.OUT_FORMAT_OBJECT },
      );
      const members = (result.rows ?? []).map((row: { PERSON_ID: string }) => row.PERSON_ID.trim());
      if (!members.includes(input.actorPersonId)) throw new Error("group_not_found");
      const target = input.action === "leave" || input.action === "mute" || input.action === "unmute"
        ? input.actorPersonId : input.targetPersonId?.trim() ?? "";
      if (!members.includes(target)) throw new Error("member_not_found");
      if ((input.action === "remove" || input.action === "transfer") && owner !== input.actorPersonId) {
        throw new Error("group_owner_required");
      }
      const binds = { circleId: input.circleId, personId: target };
      const timestamp = new Date().toISOString();
      if (input.action === "mute" || input.action === "unmute") {
        await connection.execute(`UPDATE share_thread_members SET muted_until = :mutedUntil
          WHERE TRIM(thread_id) = :circleId AND TRIM(person_id) = :personId`,
        { ...binds, mutedUntil: input.action === "mute" ? "9999-01-01T00:00:00.000Z" : null }, { autoCommit: false });
      } else if (input.action === "transfer") {
        if (target === input.actorPersonId) throw new Error("choose_another_member");
        await connection.execute(`UPDATE share_threads SET owner_person_id = :personId, updated_at = :updatedAt
          WHERE TRIM(thread_id) = :circleId`, { ...binds, updatedAt: timestamp }, { autoCommit: false });
        await connection.execute(`UPDATE share_thread_members SET member_role = CASE WHEN TRIM(person_id) = :personId THEN 'owner' ELSE 'member' END
          WHERE TRIM(thread_id) = :circleId`, binds, { autoCommit: false });
      } else {
        if (target === owner && members.length > 1) throw new Error("transfer_ownership_before_leaving");
        if (input.action === "remove" && target === owner) throw new Error("use_leave_group");
        await connection.execute(`UPDATE share_thread_members SET is_active = 'FALSE'
          WHERE TRIM(thread_id) = :circleId AND TRIM(person_id) = :personId`, binds, { autoCommit: false });
        await connection.execute(`UPDATE share_conversation_members SET is_active = 'FALSE'
          WHERE TRIM(thread_id) = :circleId AND TRIM(person_id) = :personId`, binds, { autoCommit: false });
        // Preserve distinct histories even if removal makes two groups' member sets equal.
        await connection.execute(`UPDATE share_threads SET audience_key = :audienceKey, updated_at = :updatedAt,
          thread_status = :threadStatus WHERE TRIM(thread_id) = :circleId`,
        { circleId: input.circleId, audienceKey: `managed:${input.circleId}`, updatedAt: timestamp, threadStatus: members.length === 1 ? "archived" : "active" }, { autoCommit: false });
      }
      await connection.commit();
      return { ok: true };
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  });
}
