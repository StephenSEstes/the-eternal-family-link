import "server-only";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";

export async function listAppAccounts() {
  return withConnection(async (connection) => {
    const result = await connection.execute(`SELECT a.person_id, a.app_role, a.is_enabled,
      COALESCE(p.display_name, p.person_id) AS display_name FROM famailink_app_access a
      INNER JOIN people p ON p.person_id = a.person_id ORDER BY display_name`, {}, { outFormat: oracledb.OUT_FORMAT_OBJECT });
    return (result.rows ?? []).map((row: Record<string, string>) => ({ personId: row.PERSON_ID, displayName: row.DISPLAY_NAME,
      role: row.APP_ROLE, enabled: row.IS_ENABLED === "TRUE" }));
  });
}

export async function setAppAccountEnabled(actorPersonId: string, targetPersonId: string, enabled: boolean) {
  if (actorPersonId === targetPersonId) throw new Error("cannot_change_own_access");
  return withConnection(async (connection) => {
    try {
      // Lock admin grants before checking authority so concurrent revocations cannot remove every admin.
      const admins = await connection.execute(`SELECT person_id, is_enabled FROM famailink_app_access
        WHERE app_role = 'ADMIN' ORDER BY person_id FOR UPDATE`, {}, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      if (!(admins.rows ?? []).some((row: Record<string, string>) => row.PERSON_ID === actorPersonId && row.IS_ENABLED === "TRUE")) {
        throw new Error("admin_required");
      }
      const result = await connection.execute(`UPDATE famailink_app_access SET is_enabled = :isEnabled WHERE person_id = :targetPersonId`,
        { isEnabled: enabled ? "TRUE" : "FALSE", targetPersonId }, { autoCommit: false });
      if (!result.rowsAffected) throw new Error("account_not_found");
      await connection.commit();
    } catch (error) { await connection.rollback(); throw error; }
  });
}
