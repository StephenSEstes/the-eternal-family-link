import "server-only";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";
import { nearbyCity } from "./photo-location.server";

export function landmarkEnabled() {
  return Boolean(process.env.FAMAILINK_GOOGLE_VISION_KEY?.trim());
}

// A dedicated row serializes the UTC rollover and enforces the cap across instances.
// Do not refund uncertain sends. An unavailable counter disables external calls.
export async function reserveLandmark() {
  return withConnection(async (db) => {
    try {
      const row = (
        await db.execute(
          "SELECT month_utc,operations FROM famailink_landmark_budget WHERE budget_id=1 FOR UPDATE WAIT 5",
          {},
          { outFormat: oracledb.OUT_FORMAT_OBJECT },
        )
      ).rows[0];
      const month = new Date().toISOString().slice(0, 7);
      if (
        !row ||
        !/^\d{4}-(0[1-9]|1[0-2])$/.test(row.MONTH_UTC) ||
        row.MONTH_UTC > month ||
        !Number.isSafeInteger(row.OPERATIONS) ||
        row.OPERATIONS < 0
      )
        throw Error("budget_unavailable");
      const used = row.MONTH_UTC === month ? row.OPERATIONS : 0;
      if (used >= 900) {
        await db.rollback();
        return false;
      }
      const result = await db.execute(
        "UPDATE famailink_landmark_budget SET month_utc=:monthUtc,operations=:total WHERE budget_id=1",
        { monthUtc: month, total: used + 1 },
      );
      if (result.rowsAffected !== 1) throw Error("budget_unavailable");
      await db.commit();
      return true;
    } catch (error) {
      await db.rollback();
      throw error;
    }
  });
}

export async function findLandmark(prepared: Buffer) {
  const key = process.env.FAMAILINK_GOOGLE_VISION_KEY?.trim();
  if (!key) return { notice: "Landmark recognition is disabled." };
  if (!(await reserveLandmark())) return { notice: "The monthly landmark limit has been reached." };
  const response = await fetch("https://vision.googleapis.com/v1/images:annotate", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key },
    body: JSON.stringify({
      requests: [
        {
          image: { content: prepared.toString("base64") },
          features: [{ type: "LANDMARK_DETECTION", maxResults: 5 }],
        },
      ],
    }),
  });
  if (!response.ok) throw Error("landmark_unavailable");
  const result = (await response.json())?.responses?.[0];
  if (!result || result.error) throw Error("landmark_unavailable");
  type Match = {
    description: string; score: number;
    locations?: { latLng?: { latitude?: number; longitude?: number } }[];
  };
  const matches: Match[] = Array.isArray(result.landmarkAnnotations)
    ? result.landmarkAnnotations.slice(0, 5).filter((item: Match) =>
        typeof item?.description === "string" && item.description.trim() &&
        item.description.length <= 160 && !/\p{Cc}/u.test(item.description) &&
        Number.isFinite(item.score) && item.score >= 0.65 && item.score <= 1
      ).sort((a: Match, b: Match) => b.score - a.score)
    : [];
  const top = matches[0];
  if (!top) return { notice: "No clear visual match. Check other clues or enter a place." };
  const point = top.locations?.[0]?.latLng;
  const location = await nearbyCity(point?.latitude, point?.longitude).catch(() => undefined);
  return { landmark: top.description.trim(), names: matches.map((m) => m.description.trim()), location, point };
}
