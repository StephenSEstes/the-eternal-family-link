import { cache } from "react";
import "server-only";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";

export const listBlockedPersonIds = cache(async function listBlockedPersonIds(personId: string): Promise<string[]> {
  return withConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT blocked_person_id AS person_id FROM famailink_person_blocks WHERE blocker_person_id = :personId
       UNION SELECT blocker_person_id AS person_id FROM famailink_person_blocks WHERE blocked_person_id = :personId`,
      { personId }, { outFormat: oracledb.OUT_FORMAT_OBJECT },
    );
    return (result.rows ?? []).map((row: { PERSON_ID: string }) => row.PERSON_ID.trim());
  });
});

export async function listOwnBlocks(personId: string) {
  return withConnection(async (connection) => {
    const result = await connection.execute(`SELECT b.blocked_person_id, COALESCE(p.display_name, p.person_id) AS display_name
      FROM famailink_person_blocks b INNER JOIN people p ON p.person_id = b.blocked_person_id
      WHERE b.blocker_person_id = :personId ORDER BY display_name`, { personId }, { outFormat: oracledb.OUT_FORMAT_OBJECT });
    return (result.rows ?? []).map((row: { BLOCKED_PERSON_ID: string; DISPLAY_NAME: string }) => ({ personId: row.BLOCKED_PERSON_ID, displayName: row.DISPLAY_NAME }));
  });
}

export async function setPersonBlock(actorPersonId: string, targetPersonId: string, blocked: boolean) {
  if (!targetPersonId || actorPersonId === targetPersonId) throw new Error("invalid_block_target");
  return withConnection(async (connection) => {
    try {
      const person = await connection.execute("SELECT person_id FROM people WHERE person_id = :targetPersonId", { targetPersonId });
      if (!person.rows?.length) throw new Error("person_not_found");
      if (blocked) {
        await connection.execute(`MERGE INTO famailink_person_blocks b
          USING (SELECT :actorPersonId AS blocker_person_id, :targetPersonId AS blocked_person_id FROM dual) s
          ON (b.blocker_person_id = s.blocker_person_id AND b.blocked_person_id = s.blocked_person_id)
          WHEN NOT MATCHED THEN INSERT (blocker_person_id, blocked_person_id, created_at)
          VALUES (s.blocker_person_id, s.blocked_person_id, :createdAt)`,
        { actorPersonId, targetPersonId, createdAt: new Date().toISOString() }, { autoCommit: false });
      } else {
        await connection.execute("DELETE FROM famailink_person_blocks WHERE blocker_person_id = :actorPersonId AND blocked_person_id = :targetPersonId",
          { actorPersonId, targetPersonId }, { autoCommit: false });
      }
      await connection.execute(`DELETE FROM profile_visibility_map WHERE
        (viewer_person_id = :actorPersonId AND target_person_id = :targetPersonId)
        OR (viewer_person_id = :targetPersonId AND target_person_id = :actorPersonId)`, { actorPersonId, targetPersonId }, { autoCommit: false });
      await connection.commit();
    } catch (error) { await connection.rollback(); throw error; }
  });
}
