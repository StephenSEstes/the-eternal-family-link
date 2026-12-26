import "server-only";
import { withConnection } from "@/lib/oci/client";
import { FamilyError } from "./network";
import { checkMember, query, type Connection } from "./network.server";
import { isKind, sources, validDay, type LifePrompt } from "./life";

export async function listPrompts(db: Connection, actor: string): Promise<LifePrompt[]> {
  const items = await query(
    db,
    `SELECT prompt_id,event_kind,origin,selected_type,suggested_day,created_at,state
    FROM famailink_life_prompts WHERE author_id=:actor AND state IN ('new','later') ORDER BY created_at DESC`,
    { actor },
  );
  return items.map((row) => ({
    id: row.PROMPT_ID,
    kind: row.EVENT_KIND as LifePrompt["kind"],
    source: row.ORIGIN as LifePrompt["source"],
    manual: row.SELECTED_TYPE === "Y",
    date: row.SUGGESTED_DAY || "",
    created: row.CREATED_AT,
    later: row.STATE === "later",
  }));
}
export async function consumePrompt(db: Connection, actor: string, id: string) {
  const result = await db.execute(
    `UPDATE famailink_life_prompts SET state='confirmed' WHERE prompt_id=:id AND author_id=:actor AND state IN ('new','later')`,
    { id, actor },
  );
  if (result.rowsAffected !== 1) throw new FamilyError("This suggestion is no longer available.");
}
export async function updatePrompt(actor: string, body: Partial<LifePrompt> & { action?: string }) {
  const id = body?.id;
  if (typeof id !== "string" || !/^[\da-f-]{36}$/i.test(id)) throw new FamilyError("Invalid suggestion.");
  return withConnection(async (db: Connection) => {
    try {
      await checkMember(db, actor, true);
      if (body.action === "create") {
        if (
          !isKind(body.kind) ||
          !body.source ||
          !sources.includes(body.source) ||
          typeof body.date !== "string" ||
          (body.date && !validDay(body.date))
        )
          throw new FamilyError("Check this suggestion.");
        const existing = await query(
          db,
          "SELECT prompt_id FROM famailink_life_prompts WHERE author_id=:actor AND prompt_id=:id",
          { id, actor },
        );
        if (!existing.length)
          await db.execute(
            `INSERT INTO famailink_life_prompts
          (prompt_id,author_id,event_kind,origin,selected_type,suggested_day,created_at,state)
          VALUES(:id,:actor,:kind,:origin,:manual,:suggested,:stamp,'new')`,
            {
              id,
              actor,
              kind: body.kind,
              origin: body.source,
              manual: body.manual === true ? "Y" : "N",
              suggested: body.date,
              stamp: new Date().toISOString(),
            },
          );
      } else if (body.action === "later" || body.action === "dismiss") {
        const result = await db.execute(
          `UPDATE famailink_life_prompts SET state=:outcome WHERE prompt_id=:id AND author_id=:actor AND state IN ('new','later')`,
          { outcome: body.action, id, actor },
        );
        if (!result.rowsAffected) throw new FamilyError("Suggestion unavailable.");
      } else throw new FamilyError("Unsupported action.");
      await db.commit();
    } catch (e) {
      await db.rollback();
      throw e;
    }
  });
}
