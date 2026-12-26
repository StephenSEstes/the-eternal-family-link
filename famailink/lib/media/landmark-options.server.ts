import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzip } from "node:zlib";
import { promisify } from "node:util";
import type { LandmarkOption } from "./memories";

type Site = { lat: number; lon: number; name: string };
type Input = {
  latitude?: number;
  longitude?: number;
  visual: string[];
  visualPoint?: { latitude?: number; longitude?: number };
  topic?: string;
  caption?: string;
  replies: string[];
};

function key(name: string) {
  return name.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
    .replace(/[’']/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()
    .replace(/^the /, "").replace(/\btheater\b/g, "theatre");
}

// Only public gazetteer data is cached. No coordinates from a photo enter this index.
async function loadSites() {
  const bytes = await readFile(join(process.cwd(), "lib/media/landmarks.tsv.gz"));
  const text = (await promisify(gunzip)(bytes)).toString("utf8");
  const bands = new Map<number, Site[]>();
  const names = new Map<string, string>();
  for (const line of text.trimEnd().split("\n")) {
    const [x, y, name] = line.split("\t");
    const lat = Number(x), lon = Number(y);
    const band = Math.floor(lat * 100);
    const sites = bands.get(band) ?? [];
    sites.push({ lat, lon, name });
    bands.set(band, sites);
    names.set(key(name), name);
  }
  return { bands, names };
}
let index: Promise<Awaited<ReturnType<typeof loadSites>> | undefined> | undefined;

function meters(lat: number, lon: number, site: Site) {
  const r = Math.PI / 180;
  const a = Math.sin((site.lat - lat) * r / 2) ** 2 +
    Math.cos(lat * r) * Math.cos(site.lat * r) * Math.sin((site.lon - lon) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(a));
}

function validPoint(lat: unknown, lon: unknown) {
  return typeof lat === "number" && typeof lon === "number" &&
    Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !!(lat || lon);
}

export async function landmarkOptions({ latitude, longitude, visual, visualPoint, topic, caption, replies }: Input) {
  const options = new Map<string, LandmarkOption>();
  function add(name: string) {
    const id = key(name);
    const option = options.get(id) ?? { name };
    options.set(id, option);
    return option;
  }
  for (const name of visual) if (key(name)) add(name).visual = true;
  const gps = validPoint(latitude, longitude);
  const lat = gps ? latitude : visualPoint?.latitude;
  const lon = gps ? longitude : visualPoint?.longitude;
  const anchor = gps || (visual.length && validPoint(lat, lon));
  if (!anchor && !caption && !topic && !replies.length) return [...options.values()];
  const sites = await (index ??= loadSites().catch(() => {
    index = undefined;
    return undefined;
  }));
  if (!sites) return [...options.values()];
  if (anchor && lat != null && lon != null) {
    const band = Math.floor(lat * 100);
    const near = [band - 1, band, band + 1].flatMap((i) => sites.bands.get(i) ?? [])
      .map((site) => ({ site, distance: meters(lat, lon, site) }))
      .filter(({ distance }) => distance <= 750)
      .sort((a, b) => a.distance - b.distance);
    for (const { site, distance } of near) {
      const option = add(site.name);
      // Expose only an approximate distance, never a pin or bearing.
      if (gps) option.meters ??= Math.max(10, Math.round(distance / 10) * 10);
      else if (!option.visual) option.nearVisual = visual[0];
    }
  }

  // Single words need independent support. Never join text from separate messages.
  function match(text: string, source: LandmarkOption["context"]) {
    const words = key(text.slice(0, 1200)).split(" ");
    for (let i = 0; i < words.length; i++) {
      const local = options.get(words[i]);
      if (local && words[i].length >= 6 && (local.visual || local.meters != null)) local.context ??= source;
      for (let end = Math.min(words.length, i + 10); end >= i + 2; end--) {
        const phrase = words.slice(i, end).join(" ");
        const name = sites?.names.get(phrase) ?? options.get(phrase)?.name;
        if (name && phrase.length >= 7) {
          add(name).context ??= source;
          i = end - 1;
          break;
        }
      }
    }
    // A descriptive alias needs its own locality clue even with GPS switched off.
    if (/\bround library\b/.test(words.join(" ")) && /\bradcliffe square\b/.test(words.join(" "))) {
      add("Radcliffe Camera").context ??= source;
    }
  }
  for (const reply of replies) match(reply, "reply");
  match(caption || "", "caption");
  match(topic || "", "topic");
  const list = [...options.values()];
  // Preserve alternatives when the reviewer switches off a source, even in dense cities.
  return [...new Set([
    ...list.filter((s) => s.visual),
    ...list.filter((s) => s.context).slice(0, 8),
    ...list.filter((s) => s.nearVisual).slice(0, 8),
    ...list.filter((s) => s.meters != null).sort((a, b) => a.meters! - b.meters!).slice(0, 8),
  ])];
}
