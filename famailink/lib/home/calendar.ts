import { parseSelection } from "./audience";
import type { ConnectionStep } from "./connections";

export type HomePerson = { id: string; name: string; relation: string; subscribed: boolean };
export type Profile = HomePerson & {
  inShareDirectory: boolean;
  canVitals: boolean; canMedia: boolean; canStories?:boolean; birthDate: string; defaultSubscribed: boolean;
  connection?: ConnectionStep[];
};
export type Couple = { first: string; second: string; date: string };
export type HomeGroup = { id: string; name: string; size: number };
export type GroupItem = {
  plan?:{mine:boolean;revision:number;updated:string;topic:string;through:string;announced:boolean;rsvp:boolean;
    response:string;reminder:string;photo?:string;photoId?:string};
  id: string; groupId: string; title: string; text: string; author: string; createdAt: string;
} & ({ kind: "event"; date: string; time: string; location: string; directRecipientId?: string } | { kind: "announcement"; recipients?: string[] });
export type Milestone = {
  kind: "birthday" | "anniversary"; date: string; title: string; info: string;
  people: { id: string; name: string }[];
  directRecipientId?: string;
  connection?: ConnectionStep[];
  photo?: { url: string; headshot: boolean };
};
export type HomeChat = { group:string; topic:string; direct:boolean; count:number; label:string; title:string; time:string; photo?:string };
export type HomeInbox = { unread:number; chats:HomeChat[] };
export type HomeData = {
  welcome?: boolean;
  inbox?: HomeInbox;
  today: string; viewerName: string; people: HomePerson[]; milestones: Milestone[];
  groups: HomeGroup[]; items: GroupItem[];
};

export function todayInZone(zone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  return ["year","month","day"].map(type => parts.find(p => p.type === type)!.value).join("-");
}

export function addDays(day: string, count: number) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + count);
  return d.toISOString().slice(0, 10);
}

export function validDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day.startsWith("0000")) return false;
  const d = new Date(day + "T00:00:00Z");
  return Number.isFinite(d.valueOf()) && d.toISOString().startsWith(day);
}

export function milestonesFor(today: string, viewer: string, profiles: Profile[], couples: Couple[], deceased: Set<string>, end=addDays(today,29)) {
  const rows: Milestone[] = [];
  const permitted = new Map(profiles.filter(p => p.canVitals).map(p => [p.id, p]));
  function occurrence(original: string) {
    if (!validDay(original) || original > today) return null;
    const monthDay = original.slice(4);
    const date = (monthDay < today.slice(4) ? end : today).slice(0, 4) + monthDay;
    if (!validDay(date) || date < today || date > end) return null;
    return { date, years: Number(date.slice(0, 4)) - Number(original.slice(0, 4)) };
  }
  const follows = (p: Profile) => p.id !== viewer && p.subscribed;
  const link = ({ id, name }: Profile) => ({ id, name });
  for (const person of permitted.values()) {
    if (!follows(person)) continue;
    const next = occurrence(person.birthDate);
    if (!next) continue;
    const age = !deceased.has(person.id) && next.years > 0 ? `Turns ${next.years}` : "";
    rows.push({ kind: "birthday", title: `${person.name}’s birthday`, date: next.date,
      info: [person.relation, age].filter(Boolean).join(" · "), people: [link(person)], connection: person.connection });
  }
  const seen = new Set<string>();
  for (const pair of couples) {
    const a = permitted.get(pair.first), b = permitted.get(pair.second);
    if (!a || !b || a === b || !(follows(a) || follows(b))) continue;
    const next = occurrence(pair.date);
    const key = JSON.stringify([a.id,b.id].sort());
    if (!next || !next.years || seen.has(key)) continue;
    seen.add(key);
    const info = deceased.has(a.id) || deceased.has(b.id)
      ? "Wedding anniversary" : `${next.years} ${next.years === 1 ? "year" : "years"} together`;
    rows.push({ kind: "anniversary", title: `${a.name} & ${b.name}’s anniversary`,
      date: next.date, info, people: [link(a),link(b)] });
  }
  return rows.sort((a,b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

export function parseItem(body: Record<string, unknown>, today: string) {
  const { kind, id } = body;
  const field = (key: string) => typeof body[key] === "string" ? body[key].trim() : "";
  const groupId = field("groupId"), title = field("title"), text = field("text");
  if (typeof id !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)
    || groupId.length > 128 || !title || title.length > 80 || text.length > 500) return null;
  const base = { id, groupId, title, text };
  if (kind === "announcement" && text && !groupId) {
    const selection=parseSelection(body.selection);
    const ids=body.recipientIds;
    if(!selection||!Array.isArray(ids)||!ids.length||ids.length>5000||new Set(ids).size!==ids.length||
      ids.some(id=>typeof id!=="string"||!id||id.length>512))return null;
    return { ...base, kind:"announcement" as const, selection, recipientIds:ids as string[], date:"", time:"", location:"" };
  }
  const date = field("date"), time = field("time"), location = field("location");
  if (kind !== "event" || !groupId || !validDay(date) || date < today
    || (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) || location.length > 90) return null;
  return { ...base, kind:"event" as const, date, time, location };
}
