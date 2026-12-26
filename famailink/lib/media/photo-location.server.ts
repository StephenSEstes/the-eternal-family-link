import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

// GeoNames cities5000 (CC BY 4.0). Index by latitude to bound work for each lookup.
type City = { lat: number; lon: number; name: string; region: string; country: string };
const countries = new Intl.DisplayNames(["en"], { type: "region" });
const nations: Record<string, string> = {
  ENG: "England",
  WLS: "Wales",
  SCT: "Scotland",
  NIR: "Northern Ireland",
};
let index: Promise<Map<number, City[]>> | undefined;
async function readCities() {
  const data = await readFile(join(process.cwd(), "lib/media/cities.tsv.gz"));
  const bands = new Map<number, City[]>();
  for (const row of gunzipSync(data).toString("utf8").split("\n")) {
    const [lat, lon, country, region, name] = row.split("\t");
    const key = Math.floor(Number(lat));
    const cities = bands.get(key) ?? [];
    cities.push({ lat: Number(lat), lon: Number(lon), name, region, country });
    bands.set(key, cities);
  }
  return bands;
}

export async function nearbyCity(latitude: unknown, longitude: unknown) {
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180 ||
    (!latitude && !longitude)
  )
    return;
  const bands = await (index ??= readCities().catch((error) => {
    index = undefined;
    throw error;
  }));
  const rad = Math.PI / 180;
  let best: City | undefined;
  // Nearest city center within 20 km. This is a clue, never a street address.
  let distance = Math.sin(20 / (2 * 6371)) ** 2;
  for (let band = Math.floor(latitude) - 1; band <= Math.floor(latitude) + 1; band++) {
    for (const city of bands.get(band) ?? []) {
      const a =
        Math.sin(((city.lat - latitude) * rad) / 2) ** 2 +
        Math.cos(latitude * rad) *
          Math.cos(city.lat * rad) *
          Math.sin(((city.lon - longitude) * rad) / 2) ** 2;
      if (a < distance) {
        distance = a;
        best = city;
      }
    }
  }
  if (!best) return;
  const { name, country, region } = best;
  const area = (country === "GB" && nations[region]) || (country === "US" && region) || countries.of(country);
  return [name, area].filter(Boolean).join(", ").slice(0, 160).trim();
}
