export const precisionLabels = {
  unknown: "Unknown",
  exact: "Exact date",
  month: "Month and year",
  year: "Year only",
  estimate: "Estimated month",
  approx: "Estimated year",
};
export type Precision = keyof typeof precisionLabels;
export type Region = { x: number; y: number; width: number; height: number };
export type Face = Region & { personId: string };
export type Review = {
  faces: Face[];
  precision: Precision;
  source: "manual" | "camera" | "filename" | "unknown";
  revision: number;
};
export type MemoryPerson = { personId: string; displayName: string };
export type MemoryData = {
  fileId: string;
  postId: string;
  circleId: string;
  conversationId: string;
  group: string;
  topic: string;
  url: string;
  label: string;
  description: string;
  photoDate: string;
  review: Review;
  taggedPeople: MemoryPerson[];
  people: MemoryPerson[];
  replies: { author: string; text: string }[];
};
export type Suggestions = {
  faces: (Region & { suggestion?: string })[];
  label: string;
  description: string;
  date: string;
  source: Review["source"];
  notice: string;
};
export function validDate(value: string, precision: Precision) {
  if (precision === "unknown") return !value;
  if (precision === "approx" || precision === "year") return /^[1-9]\d{3}$/.test(value);
  if (precision === "estimate" || precision === "month") return /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value);
  const d = new Date(value + "T00:00:00Z");
  return (
    /^[1-9]\d{3}-\d\d-\d\d$/.test(value) && Number.isFinite(+d) && d.toISOString().slice(0, 10) === value
  );
}
export function photoDateLabel(value: string, precision?: string) {
  return value && (precision === "approx" || precision === "estimate") ? "Around " + value : value;
}
export function validReview(raw: unknown, ids: string[], date: string): raw is Review {
  const r = raw as Review;
  if (
    !r ||
    !Number.isSafeInteger(r.revision) ||
    r.revision < 0 ||
    typeof r.precision !== "string" ||
    !Object.hasOwn(precisionLabels, r.precision) ||
    !validDate(date, r.precision) ||
    !["manual", "camera", "filename", "unknown"].includes(r.source) ||
    (r.source === "unknown") !== !date ||
    !Array.isArray(r.faces) ||
    r.faces.length > 100
  )
    return false;
  const used = new Set<string>();
  for (const face of r.faces) {
    if (!face || !ids.includes(face.personId) || used.has(face.personId)) return false;
    if (
      ![face.x, face.y, face.width, face.height].every((v) => Number.isFinite(v) && v >= 0 && v <= 1) ||
      !face.width ||
      !face.height
    )
      return false;
    used.add(face.personId);
  }
  return true;
}
export function pointAt(
  left: number,
  top: number,
  box: { left: number; top: number; width: number; height: number },
): Region {
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  return {
    x: clamp((left - box.left) / box.width),
    y: clamp((top - box.top) / box.height),
    width: Math.min(0.2, (0.19 * box.height) / box.width),
    height: Math.min(0.24, (0.24 * box.width) / box.height),
  };
}
export function captureDate(original: unknown, fileName: string) {
  const exif = typeof original === "string" ? original.match(/^(\d{4}):(\d\d):(\d\d)\b/) : null;
  const file = fileName.match(/(?:^|[^0-9])((?:19|20)\d\d)[-_]?(\d\d)[-_]?(\d\d)(?!\d)/);
  for (const [match, source] of [
    [exif, "camera"],
    [file, "filename"],
  ] as const) {
    if (!match) continue;
    const date = match.slice(1, 4).join("-");
    if (validDate(date, "exact")) return { date, source };
  }
  return { date: "", source: "unknown" as const };
}
