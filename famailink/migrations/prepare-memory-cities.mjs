// Rebuild from https://download.geonames.org/export/dump/cities5000.zip
// GeoNames CC BY 4.0. Retain populated places, name, country, region and city center only.
import { readFile, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { ZipReader, Uint8ArrayReader, TextWriter } from "@zip.js/zip.js";

const reader = new ZipReader(new Uint8ArrayReader(await readFile(process.argv[2])));
const entry = (await reader.getEntries()).find((item) => item.filename === "cities5000.txt");
if (!entry || entry.uncompressedSize > 50_000_000) throw Error("Expected cities5000.txt");
const source = await entry.getData(new TextWriter());
await reader.close();
const rows = [];
for (const line of source.split("\n")) {
  const [, name, , , lat, lon, kind, type, country, , region] = line.split("\t");
  if (kind !== "P" || !/^PPL(A[1-5]?|C)?$/.test(type) || !/^[A-Z]{2}$/.test(country)) continue;
  rows.push([lat, lon, country, region, name].join("\t"));
}
if (rows.length < 25000) throw Error("Incomplete city data");
await writeFile(
  new URL("../lib/media/cities.tsv.gz", import.meta.url),
  gzipSync(rows.join("\n"), { level: 9 }),
);
console.log("Prepared", rows.length, "city names.");
