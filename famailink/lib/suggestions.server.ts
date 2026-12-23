import "server-only";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";
import type { Draft, Suggestions, Submission } from "./suggestions";

const format = { outFormat: oracledb.OUT_FORMAT_OBJECT };
const access = `a.person_id = :viewer AND a.is_enabled = 'TRUE'
  AND EXISTS (SELECT 1 FROM user_access u WHERE u.person_id = a.person_id
    AND LOWER(TRIM(NVL(u.is_enabled,'TRUE'))) IN ('true','1','y','yes'))`;

export async function readSuggestions(viewer: string, before: string): Promise<Suggestions | null> {
  return withConnection(async db => {
    // Keep the grant and row visibility test in the same query. A left join
    // distinguishes an authorized empty inbox from a revoked grant.
    const result = await db.execute(`SELECT a.app_role, s.suggestion_id, s.suggestion_kind,
        s.message_text, s.created_at,
        COALESCE(TRIM(p.display_name), TRIM(p.first_name || ' ' || p.last_name), 'Member') AS author_name
      FROM famailink_app_access a
      LEFT JOIN famailink_suggestions s ON (s.author_person_id = a.person_id OR a.app_role = 'ADMIN')
        ${before ? "AND (s.created_at < :stamp OR (s.created_at = :stamp AND s.suggestion_id < :lastId))" : ""}
      LEFT JOIN people p ON p.person_id = s.author_person_id
      WHERE ${access}
      ORDER BY s.created_at DESC, s.suggestion_id DESC FETCH FIRST 21 ROWS ONLY`,
      before ? { viewer, stamp: before.slice(0,24), lastId: before.slice(24) } : { viewer }, format);
    const rows = result.rows as Record<string, string>[];
    if (!rows.length) return null;
    const items = rows.slice(0,20).filter(row => row.SUGGESTION_ID).map((row): Submission => ({
      id: row.SUGGESTION_ID, kind: row.SUGGESTION_KIND as Draft["kind"], message: row.MESSAGE_TEXT,
      author: row.AUTHOR_NAME, createdAt: row.CREATED_AT,
    }));
    const last = items.at(-1);
    return { admin: rows[0].APP_ROLE === "ADMIN", items,
      next: rows.length > 20 && last ? last.createdAt + last.id : null };
  });
}

export async function saveSuggestion(viewer: string, draft: Draft) {
  return withConnection(async db => {
    try {
      const result = await db.execute(`INSERT INTO famailink_suggestions
        (suggestion_id, author_person_id, suggestion_kind, message_text, created_at)
        SELECT :id, a.person_id, :kind, :message, :stamp FROM famailink_app_access a WHERE ${access}`,
        { ...draft, viewer, stamp: new Date().toISOString() }, { autoCommit: true });
      return result.rowsAffected === 1 ? "saved" : "forbidden";
    } catch (error) {
      if ((error as {errorNum?: number}).errorNum !== 1) throw error;
      const prior = await db.execute(`SELECT s.suggestion_kind, s.message_text
        FROM famailink_suggestions s JOIN famailink_app_access a ON a.person_id = s.author_person_id
        WHERE s.suggestion_id = :id AND ${access}`, { viewer, id: draft.id }, format);
      const row = prior.rows[0];
      return row?.SUGGESTION_KIND === draft.kind && row.MESSAGE_TEXT === draft.message ? "replayed" : "conflict";
    }
  });
}
