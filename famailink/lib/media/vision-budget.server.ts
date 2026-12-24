import "server-only";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";

const daily = 25;
const format = { outFormat: oracledb.OUT_FORMAT_OBJECT };
const today = () => new Date().toISOString().slice(0, 10);

export function monthlyLimit() {
  const raw = process.env.FAMAILINK_VISION_MONTHLY_LIMIT?.trim() ?? "4500";
  return /^\d+$/.test(raw) ? Math.min(Number(raw), 4500) : 0;
}

type Budget = { MONTH_UTC: string; OPERATIONS: number };
type Daily = { PERSON_ID: string; DAY_UTC: string; ATTEMPTS: number; EXTRA_ATTEMPTS: number };

// All writers take the same lock, including on the first request of a new day.
// Release it before any network request. Ambiguous failures still consume the reservation.
export async function reserveVision(personId: string, operations: number, primary: boolean) {
  const cap = monthlyLimit();
  if (!Number.isSafeInteger(operations) || operations < 1 || operations > cap) return "monthly";
  return withConnection(async (db) => {
    try {
      const budget = (await db.execute(
        "SELECT month_utc, operations FROM famailink_vision_budget WHERE budget_id=1 FOR UPDATE WAIT 5",
        {}, format,
      )).rows[0] as Budget;
      const day = today(), month = day.slice(0, 7);
      if (!budget || budget.MONTH_UTC > month) throw Error("invalid_vision_budget");
      const total = (budget.MONTH_UTC === month ? budget.OPERATIONS : 0) + operations;
      if (total > cap) {
        await db.rollback();
        return "monthly";
      }
      if (primary) {
        const row = (await db.execute(
          "SELECT day_utc, attempts, extra_attempts FROM famailink_vision_daily WHERE person_id=:personId",
          { personId }, format,
        )).rows[0] as Daily | undefined;
        if (row && row.DAY_UTC > day) throw Error("invalid_vision_day");
        if (!row) {
          await db.execute("INSERT INTO famailink_vision_daily(person_id,day_utc,attempts) VALUES(:personId,:dayUtc,1)",
            { personId, dayUtc: day });
        } else if (row.DAY_UTC !== day) {
          await db.execute(`UPDATE famailink_vision_daily SET day_utc=:dayUtc, attempts=1,
            extra_attempts=0, approved_by=NULL WHERE person_id=:personId`, { personId, dayUtc: day });
        } else if (row.ATTEMPTS >= daily + row.EXTRA_ATTEMPTS) {
          await db.rollback();
          return "daily";
        } else {
          await db.execute("UPDATE famailink_vision_daily SET attempts=attempts+1 WHERE person_id=:personId", { personId });
        }
      }
      await db.execute("UPDATE famailink_vision_budget SET month_utc=:monthUtc, operations=:total WHERE budget_id=1",
        { monthUtc: month, total });
      await db.commit();
      return "ok";
    } catch (error) {
      await db.rollback();
      throw error;
    }
  });
}

export async function visionUsage() {
  return withConnection(async (db) => {
    const day = today();
    const budget = (await db.execute(
      "SELECT month_utc, operations FROM famailink_vision_budget WHERE budget_id=1", {}, format,
    )).rows[0] as Budget;
    const rows = (await db.execute(
      "SELECT person_id, attempts, extra_attempts FROM famailink_vision_daily WHERE day_utc=:dayUtc",
      { dayUtc: day }, format,
    )).rows as Daily[];
    return {
      day, daily, cap: monthlyLimit(), used: budget.MONTH_UTC === day.slice(0, 7) ? budget.OPERATIONS : 0,
      members: rows.map(r => ({ personId: r.PERSON_ID, attempts: r.ATTEMPTS, extra: r.EXTRA_ATTEMPTS })),
    };
  });
}

export async function approveVision(admin: string, personId: string, day: string, extra: number) {
  if (today() !== day || !Number.isSafeInteger(extra) || extra < 0 || extra > 4500) return false;
  return withConnection(async (db) => {
    try {
      // Same lock order as reservations. A stale view or repeated click cannot grant twice.
      const locked = await db.execute(
        "SELECT budget_id FROM famailink_vision_budget WHERE budget_id=1 FOR UPDATE WAIT 5",
      );
      if (!locked.rows.length || today() !== day) {
        await db.rollback();
        return false;
      }
      const result = await db.execute(`UPDATE famailink_vision_daily SET
          extra_attempts=extra_attempts+:batch, approved_by=:actor
        WHERE person_id=:target AND day_utc=:dayUtc AND extra_attempts=:previous
          AND attempts>=extra_attempts+:batch
          AND EXISTS (SELECT 1 FROM famailink_app_access a JOIN user_access u ON u.person_id=a.person_id
            WHERE a.person_id=:actor AND a.is_enabled='TRUE' AND a.app_role='ADMIN'
              AND LOWER(TRIM(NVL(u.is_enabled,'TRUE'))) IN ('true','1','yes','y'))
          AND EXISTS (SELECT 1 FROM famailink_app_access WHERE person_id=:target AND is_enabled='TRUE')`,
        { actor: admin, target: personId, dayUtc: day, previous: extra, batch: daily });
      await db.commit();
      return result.rowsAffected === 1;
    } catch (error) {
      await db.rollback();
      throw error;
    }
  });
}
