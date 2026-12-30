import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import type { Face, Region } from "./memories";

// A new model or alignment convention needs a different version.
const version = "sface-2021dec-v1";
const lifetime = 15 * 60 * 1000;
type StoredFace = Face & { measurement?: string; checked?: string };
export type PrivateDetails = {
  faces: StoredFace[];
  date?: string;
  datePrecision?:string;
  photographer?: string;
  place?: string;
  activity?: string;
  story?: string;
};
export type PrivateHistory = Map<string, number[][]>;

export function faceKey() {
  const raw = process.env.FAMAILINK_PRIVATE_FACE_KEY?.trim();
  if (!raw || !/^[A-Za-z0-9+/]{43}=$/.test(raw)) return;
  const key = Buffer.from(raw, "base64");
  if (key.toString("base64") === raw && key.length === 32) return key;
}

export function readDetails(raw: string | null): PrivateDetails {
  return raw ? JSON.parse(raw) : { faces: [] };
}

// Whitelist both directions. Neither saved ciphertext nor a client-supplied
// measurement belongs in the editable review.
export function plainFace({ personId, x, y, width, height }: Face): Face {
  return { personId, x, y, width, height };
}

function coords({ x, y, width, height }: Region) {
  return [x, y, width, height];
}

function seal(key: Buffer, aad: unknown[], vector: number[]) {
  if (vector.length !== 128 || !vector.every(Number.isFinite)) throw Error("invalid_face_output");
  const bytes = Buffer.alloc(512);
  vector.forEach((n, i) => bytes.writeFloatLE(n, 4 * i));
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(JSON.stringify([version, ...aad])));
  const data = Buffer.concat([cipher.update(bytes), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

function open(key: Buffer, aad: unknown[], value: string) {
  if (typeof value !== "string" || value.length !== 720) return;
  try {
    const raw = Buffer.from(value, "base64url");
    if (raw.length !== 540 || raw.toString("base64url") !== value) return;
    const cipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12), { authTagLength: 16 });
    cipher.setAAD(Buffer.from(JSON.stringify([version, ...aad])));
    cipher.setAuthTag(raw.subarray(12, 28));
    const bytes = Buffer.concat([cipher.update(raw.subarray(28)), cipher.final()]);
    const vector = Array.from({ length: 128 }, (_, i) => bytes.readFloatLE(i * 4));
    if (vector.every(Number.isFinite)) return vector;
  } catch {
    // Unreadable or swapped records cannot contribute a name.
  }
}

export function addExample(history: PrivateHistory, id: string, vector: number[]) {
  const examples = history.get(id);
  if (examples) examples.push(vector);
  else history.set(id, [vector]);
}

export function privateLibrary(key: Buffer, owner: string, photo: string, revision: number) {
  const pending = (face: Region, expires: number) =>
    ["pending", owner, photo, revision, ...coords(face), expires];
  const saved = (face: Face) => ["confirmed", owner, photo, face.personId, ...coords(face)];
  function enroll(face: Face, vector?: number[]): StoredFace {
    return { ...plainFace(face), checked: version,
      ...(vector ? { measurement: seal(key, saved(face), vector) } : {}) };
  }
  return {
    enroll,
    needsCheck: (face: StoredFace) => face.checked !== version,
    example: (face: StoredFace) => face.checked === version && face.measurement
      ? open(key, saved(face), face.measurement) : undefined,
    // Opaque in-memory receipt, never stored as a pending tag. A successful
    // save increments the photo revision and invalidates every old receipt.
    receipt(face: Region, vector: number[]) {
      const expires = Date.now() + lifetime;
      return expires + "." + seal(key, pending(face, expires), vector);
    },
    confirm(face: Face, receipt: string) {
      if (typeof receipt !== "string" || receipt.length > 750) return;
      const [stamp, value, extra] = receipt.split(".");
      const expires = Number(stamp);
      if (extra !== undefined || !Number.isSafeInteger(expires) || expires <= Date.now()) return;
      const vector = open(key, pending(face, expires), value);
      if (vector) return enroll(face, vector);
    },
  };
}

export function topicLibrary(key:Buffer,thread:string,topic:string,file:string,revision:number){
  return privateLibrary(key,JSON.stringify(["topic",thread,topic]),file,revision);
}

export function unchanged(face: Face, previous: PrivateDetails): StoredFace {
  return previous.faces.find(old => old.personId === face.personId &&
    coords(face).every((n, i) => n === coords(old)[i])) ?? plainFace(face);
}
