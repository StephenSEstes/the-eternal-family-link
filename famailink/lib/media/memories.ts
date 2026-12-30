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
export type Face = Region & { personId: string; receipt?: string };
export const detailLabels = {
  landmark: "Landmark",
  location: "Location",
  camera: "Camera",
  photographer: "Photographer",
};
export type DetailKey = keyof typeof detailLabels;
export const detailKeys = Object.keys(detailLabels) as DetailKey[];
export const evidenceLabels = {
  landmark: "Landmark recognition",
  nearby: "Nearby landmark",
  gps: "Near photo GPS · GeoNames",
  camera: "Camera metadata",
  contributor: "Confirmed by family",
  share: "Photo caption or topic",
  reply: "Family reply",
  manual: "Entered by family",
};
export type Evidence = keyof typeof evidenceLabels;
export type PhotoDetails = Record<DetailKey, string> & {
  occasion?:string;
  evidence: Partial<Record<DetailKey | "story", Evidence>>;
};
export function emptyDetails(): PhotoDetails {
  return { landmark: "", location: "", camera: "", photographer: "", evidence: {} };
}
const sources: Record<DetailKey | "story", Evidence[]> = {
  landmark: ["landmark", "nearby", "share", "manual", "reply"],
  location: ["gps", "landmark", "manual", "reply"],
  camera: ["camera", "manual", "reply"],
  photographer: ["contributor", "manual", "reply"],
  story: ["share", "manual", "reply"],
};
export function validDetails(value: unknown): value is PhotoDetails {
  const d = value as PhotoDetails;
  if (
    !d ||
    typeof d !== "object" ||
    Array.isArray(d) ||
    (d.occasion!==undefined&&(typeof d.occasion!=="string"||d.occasion.length>400)) ||
    Object.keys(d).some((k) => k !== "evidence" && k!=="occasion" && !Object.hasOwn(detailLabels, k)) ||
    !d.evidence ||
    typeof d.evidence !== "object" ||
    Array.isArray(d.evidence)
  )
    return false;
  return (
    detailKeys.every(
      (k) =>
        typeof d[k] === "string" &&
        d[k].length <= 160 &&
        d[k] === d[k].trim() &&
        !/[\u0000-\u001f]/.test(d[k]) &&
        !!d[k] === Object.hasOwn(d.evidence, k),
    ) &&
    Object.entries(d.evidence).every(
      ([k, v]) => Object.hasOwn(sources, k) && sources[k as keyof typeof sources].includes(v as Evidence),
    )
  );
}
export type Review = {
  details?: PhotoDetails;
  faces: Face[];
  precision: Precision;
  source: "manual" | "camera" | "filename" | "reply" | "unknown";
  revision: number;
};
export type MemoryPerson = { personId: string; displayName: string };
export type MemoryData = {
  viewer?:string;
  contributor: string;
  caption: string;
  landmarkEnabled: boolean;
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
export type LandmarkOption = {
  name: string;
  meters?: number;
  visual?: boolean;
  nearVisual?: string;
  context?: "caption" | "topic" | "reply";
};
export type Suggestions = {
  place?: {
    location?: string; camera?: string; landmark?: string; locationSource?: "gps" | "landmark";
    options?: LandmarkOption[];
  };
  faces: (Region & { suggestion?: string; receipt?: string })[];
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
    !["manual", "camera", "filename", "reply", "unknown"].includes(r.source) ||
    (r.details !== undefined && !validDetails(r.details)) ||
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
