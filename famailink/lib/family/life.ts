export const lifeTypes = [
  "Birth",
  "Death or remembrance",
  "Birthday",
  "Marriage",
  "Engagement",
  "Graduation",
  "Anniversary",
  "Other milestone",
] as const;
export type LifeKind = (typeof lifeTypes)[number];
export const sources = ["Announcement", "Conversation", "Photo caption", "Reply"] as const;
export type LifeSource = (typeof sources)[number];
export type LifePrompt = {
  id: string;
  kind: LifeKind;
  source: LifeSource;
  manual: boolean;
  created: string;
  later: boolean;
  date: string;
};
export function isKind(v: unknown): v is LifeKind {
  return typeof v === "string" && lifeTypes.some((k) => k === v);
}
// Only run on a member's successful outgoing text. Never scan the thread, quoted posts or image pixels.
export function recognizeLife(text: string, selected?: unknown): LifeKind | null {
  if (isKind(selected)) return selected;
  const t = text.toLowerCase().replaceAll("’", "'");
  if (
    /\b(passed away|died|funeral|in memory of|obituary|rest in peace|memorial service|lost our (mother|father|grandmother|grandfather))\b/.test(
      t,
    )
  )
    return "Death or remembrance";
  if (/\b(birthday|happy bday)\b/.test(t)) return "Birthday";
  if (/\b(anniversary|anniversaries)\b/.test(t)) return "Anniversary";
  if (
    /\b(newborn|new baby|our baby|baby (girl|boy)|gave birth|was born|welcomed (our |a |their )?(new |first |beautiful )?(son|daughter|baby|grandson|granddaughter)|welcome to the world)\b/.test(
      t,
    )
  )
    return "Birth";
  if (/\b(got married|just married|wedding|tied the knot)\b/.test(t)) return "Marriage";
  if (/\b(engagement|got engaged|we're engaged|we are engaged)\b/.test(t)) return "Engagement";
  if (/\b(graduate[ds]?|graduation)\b/.test(t)) return "Graduation";
  return null;
}

export function suggestedDate(text: string, now = new Date()) {
  const match = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (match && validDay(match[1])) return match[1];
  if (!/\b(today|yesterday)\b/i.test(text)) return "";
  const d = new Date(now);
  if (/\byesterday\b/i.test(text)) d.setDate(d.getDate() - 1);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join(
    "-",
  );
}
export function validDay(day: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day &&
    day <= new Date().toISOString().slice(0, 10)
  );
}
