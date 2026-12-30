import "server-only";
import { faceVectors, type Landmark } from "./face-comparison.server";
import { withConnection } from "@/lib/oci/client";
import { addExample, faceKey, topicLibrary, type PrivateHistory } from "./private-face-library.server";
import sharp from "sharp";
import exifr from "exifr";
import { composeRequest, DefaultRequestSigner, FetchHttpClient } from "oci-common";
import { AIServiceVisionClient } from "oci-aivision";
import { getOciAuthenticationProvider } from "@/lib/oci/auth";
import { readOciUploadObject } from "@/lib/oci/object-storage";
import { captureDate, type Region, type Suggestions } from "./memories";
import { landmarkReplies, memorySource, photoPeople, referencePhotos } from "./memories.server";
import { landmarkOptions } from "./landmark-options.server";
import { findLandmark, landmarkEnabled } from "./landmarks.server";
import { nearbyCity } from "./photo-location.server";
import { reserveVision } from "./vision-budget.server";

type Row = Record<string, string>;
type Detection = {
  boundingPolygon?: { normalizedVertices?: { x: number; y: number }[] };
  landmarks?: Landmark[];
  embeddings?: number[];
};
type Label = { name: string; confidence: number };
type Insight = {
  detectedFaces?: Detection[] | null;
  faceDetectionModelVersion?: string;
  labels?: Label[];
  imageObjects?: Label[];
  errors?: unknown[];
};

// OCI Phoenix returns explicit null for zero faces. A missing field or model
// version is inconclusive, as is any partial failure or malformed face.
function noFaces(scene: Insight) {
  return (
    typeof scene.faceDetectionModelVersion === "string" &&
    !!scene.faceDetectionModelVersion.trim() &&
    Array.isArray(scene.errors) &&
    scene.errors.length === 0 &&
    (scene.detectedFaces === null || (Array.isArray(scene.detectedFaces) && scene.detectedFaces.length === 0))
  );
}
class VisionLimit extends Error {}
async function vision(viewer: string, bytes: Buffer, reference = false, facesOnly = false): Promise<Insight> {
  const region = process.env.OCI_REGION?.trim();
  const compartmentId =
    process.env.OCI_VISION_COMPARTMENT_OCID?.trim() || process.env.OCI_TENANCY_OCID?.trim();
  if (!region || !compartmentId) throw Error("vision_config");
  const { provider } = getOciAuthenticationProvider();
  const httpClient = new FetchHttpClient(new DefaultRequestSigner(provider), undefined, {
    signal: AbortSignal.timeout(8500),
  });
  const service = new AIServiceVisionClient({ httpClient });
  service.regionId = region;
  const detect = { featureType: "FACE_DETECTION", maxResults: 20, shouldReturnLandmarks: true };
  const features = reference || facesOnly ? [detect]
    : [
        detect,
        { featureType: "IMAGE_CLASSIFICATION", maxResults: 8 },
        { featureType: "OBJECT_DETECTION", maxResults: 8 },
      ];
  const request = await composeRequest({
    method: "POST",
    baseEndpoint: service.endpoint,
    path: "/actions/analyzeImage",
    defaultHeaders: {},
    headerParams: { "Content-Type": "application/json" },
    bodyContent: JSON.stringify({
      compartmentId,
      image: { source: "INLINE", data: bytes.toString("base64") },
      features,
    }),
  });
  const permission = await reserveVision(viewer, features.length, !reference);
  if (permission !== "ok") {
    throw new VisionLimit(
      permission === "daily"
        ? "You’ve reached today’s analysis limit. Ask an administrator for 25 more or wait until midnight UTC. You can still tag people manually."
        : "The monthly photo analysis limit has been reached. You can still tag people manually.",
    );
  }
  const response = await httpClient.send(request);
  if (!response.ok) throw Error("vision_unavailable");
  return response.json();
}
async function original(row: Row) {
  const size = Number(row.FILE_SIZE_BYTES);
  if (!Number.isSafeInteger(size) || size <= 0 || size > 40 * 1024 * 1024) throw Error("invalid_photo_size");
  const data = await readOciUploadObject(row.ORIGINAL_OBJECT_KEY, size);
  if (!data) throw Error("photo_unavailable");
  return data;
}
const prepare = (data: Buffer) =>
  sharp(data, { limitInputPixels: 80000000 })
    .rotate()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 82 })
    .toBuffer();

export function region(face: Detection): Region | null {
  const points = face.boundingPolygon?.normalizedVertices;
  if (!points?.length) return null;
  const xs = points.map((p) => p.x ?? 0),
    ys = points.map((p) => p.y ?? 0);
  const left = Math.max(0, Math.min(...xs)),
    top = Math.max(0, Math.min(...ys));
  const width = Math.min(1, Math.max(...xs)) - left,
    height = Math.min(1, Math.max(...ys)) - top;
  return width > 0 && height > 0 ? { x: left + width / 2, y: top + height / 2, width, height } : null;
}
export function similarity(a: number[], b: number[]) {
  if (!a.length || a.length !== b.length) return 0;
  const dot = (x: number[], y: number[]) => x.reduce((sum, v, i) => sum + v * y[i], 0);
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b)) || 0;
}
function at(box: Region, faces: Detection[]) {
  const inside = faces.filter((f) => {
    const r = region(f);
    return (
      r &&
      f.embeddings?.length &&
      Math.abs(r.x - box.x) < box.width / 2 &&
      Math.abs(r.y - box.y) < box.height / 2
    );
  });
  return inside.length === 1 ? inside[0].embeddings : undefined;
}
async function describe(bytes: Buffer, detections: Detection[], tags?: Region[]) {
  const selected = detections.filter(face => {
    const r = region(face);
    return r && (!tags || tags.some(t => Math.abs(t.x-r.x)<t.width/2 && Math.abs(t.y-r.y)<t.height/2));
  });
  const vectors = await faceVectors(bytes, selected.map(face=>face.landmarks ?? []));
  return selected.map((face,i)=>({...face,embeddings:vectors[i]}));
}

async function referenceFaces(viewer: string, bytes: Buffer, tags: Region[], requireResult = false) {
  const image = await prepare(bytes);
  const scene = await vision(viewer, image, true);
  if (scene.errors?.length || (requireResult && !("detectedFaces" in scene))) throw Error("reference_detection_failed");
  return describe(image, scene.detectedFaces ?? [], tags);
}

async function reuseTopic(viewer:string,row:Row,bytes:Buffer,faces:Suggestions["faces"],detections:Detection[],key:Buffer){
  const detected=await describe(bytes,detections);
  const library=(ref:Row)=>topicLibrary(key,row.THREAD_ID,row.CONVERSATION_ID,ref.FILE_ID,Number(ref.REVISION||0));
  const current=library(row);
  const vectors=faces.map(face=>at(face,detected));
  vectors.forEach((v,i)=>{if(v)faces[i].receipt=current.receipt(faces[i],v);});
  // Seal the current detection independently of optional history. The route
  // rechecks membership before returning, and tags are revalidated at save.
  const refs=await referencePhotos(viewer,row);
  if(!refs.length)return;
  const people=await photoPeople(viewer,row.THREAD_ID);
  const allowed=new Set(people.map(p=>p.personId));
  const history:PrivateHistory=new Map();
  const pending=new Map<string,Row[]>();
  const box=(r:Row)=>({personId:r.PERSON_ID,x:Number(r.CENTER_X),y:Number(r.CENTER_Y),width:Number(r.FACE_WIDTH),height:Number(r.FACE_HEIGHT)});
  for(const ref of refs){
    if(!allowed.has(ref.PERSON_ID))continue;
    const lib=library(ref);
    let record;
    try{record=JSON.parse(ref.FACE_RECORD||"{}");}catch{continue;}
    const tag={...record,...box(ref)};
    const saved=lib.example(tag);
    if(saved)addExample(history,tag.personId,saved);
    else if(lib.needsCheck(tag)&&(pending.has(ref.FILE_ID)||pending.size<3)){
      const group=pending.get(ref.FILE_ID)??[];
      if(!group.some(r=>r.PERSON_ID===ref.PERSON_ID))group.push(ref);
      pending.set(ref.FILE_ID,group);
    }
  }
  for(const [fileId,group] of pending){
    const ref=group[0],lib=library(ref),tags=group.map(box);
    try{
      const examples=await measureConfirmed(viewer,{bytes:await original(ref),faces:tags});
      for(const [i,tag] of tags.entries()){
        const {checked,measurement}=lib.enroll(tag,examples[i]);
        const result=await withConnection(async db=>db.execute(
          `UPDATE famailink_photo_faces SET face_record=:record WHERE file_id=:fileId AND person_id=:person
            AND EXISTS (SELECT 1 FROM famailink_photo_reviews WHERE file_id=:fileId AND revision=:rev)`,
          {record:JSON.stringify({checked,measurement}),fileId,person:tag.personId,rev:Number(ref.REVISION)},{autoCommit:true}));
        const vector=examples[i];
        if(result.rowsAffected===1&&vector)addExample(history,tag.personId,vector);
      }
    }catch{break;}
  }
  privateSuggestions(vectors,history).forEach((person,i)=>{if(person)faces[i].suggestion=person;});
}

async function matchNames(viewer: string, row: Row, bytes: Buffer, faces: Suggestions["faces"], detections: Detection[]) {
  const [people, refs] = await Promise.all([
    photoPeople(viewer, row.THREAD_ID),
    referencePhotos(viewer, row),
  ]);
  const allowed = new Set(people.map((p) => p.personId));
  const candidates = new Map<string, number[]>();
  const files = new Set<string>();
  // Embeddings live only for this request. Do not use unrelated profiles or another topic.
  for (const ref of refs) {
    if (files.size >= 3) break;
    if (files.has(ref.FILE_ID) || !allowed.has(ref.PERSON_ID)) continue;
    files.add(ref.FILE_ID);
    const samples = refs.filter(r => r.FILE_ID === ref.FILE_ID && allowed.has(r.PERSON_ID));
    const boxes = samples.map(sample => ({
          x: Number(sample.CENTER_X),
          y: Number(sample.CENTER_Y),
          width: Number(sample.FACE_WIDTH),
          height: Number(sample.FACE_HEIGHT),
    }));
    const detected = await referenceFaces(viewer, await original(ref), boxes);
    for (const [i,sample] of samples.entries()) {
      const vector = at(boxes[i], detected);
      if (vector) candidates.set(sample.PERSON_ID, vector);
    }
  }
  if (!candidates.size) return;
  const found = await describe(bytes, detections);
  suggest(faces, found, candidates);
}

function suggest(faces: Suggestions["faces"], found: Detection[], candidates: Map<string, number[]>) {
  if (!candidates.size) return;
  for (const face of faces) {
    const vector = at(face, found);
    if (!vector) continue;
    const scores = Array.from(candidates, ([id, v]) => ({ id, score: similarity(v, vector) })).sort(
      (a, b) => b.score - a.score,
    );
    if (
      scores[0].score >= 0.72 &&
      scores[0].score - (scores[1]?.score ?? 0) > 0.08 &&
      !faces.some((f) => f.suggestion === scores[0].id)
    )
      face.suggestion = scores[0].id;
  }
}

type PrivateReference = { bytes: Buffer; faces: import("./memories").Face[] };
type PrivateMatch = {
  history: () => Promise<PrivateHistory>;
  receipt: (box: Region, vector: number[]) => string;
};

export async function measureConfirmed(viewer: string, ref: PrivateReference) {
  const detected = await referenceFaces(viewer, ref.bytes, ref.faces, true);
  const vectors = ref.faces.map(tag => at(tag, detected));
  // Two overlapping manual tags must not enroll one detection as two people.
  return vectors.map(vector => vector && vectors.indexOf(vector) === vectors.lastIndexOf(vector)
    ? vector : undefined);
}

// Rank people, not examples. A second view of the same person is never a
// competing identity. Resolve competition between detections before naming any.
export function privateSuggestions(vectors: (number[] | undefined)[], history: PrivateHistory) {
  const winners = new Map<string, { index: number; best: number; second: number }>();
  const result: (string | undefined)[] = vectors.map(() => undefined);
  vectors.forEach((vector, index) => {
    if (!vector) return;
    let first = "", best = 0, second = 0;
    for (const [id, examples] of history) {
      let score = 0;
      for (const example of examples) score = Math.max(score, similarity(example, vector));
      if (score > best) { second = best; best = score; first = id; }
      else second = Math.max(second, score);
    }
    if (best < 0.72 || best - second <= 0.08) return;
    const existing = winners.get(first);
    if (!existing || best > existing.best)
      winners.set(first, { index, best, second: existing?.best ?? 0 });
    else existing.second = Math.max(existing.second, best);
  });
  for (const [id, winner] of winners)
    if (winner.best - winner.second > 0.08) result[winner.index] = id;
  return result;
}

export async function analyzePrivatePhoto(viewer: string, bytes: Buffer, refs: PrivateReference[], reuse?: PrivateMatch) {
  const faces: (Region & { suggestion?: string; receipt?: string })[] = [];
  try {
    const prepared = await prepare(bytes);
    const scene = await vision(viewer, prepared, false, true);
    if (scene.errors?.length || !("detectedFaces" in scene)) throw Error();
    for (const detection of scene.detectedFaces ?? []) {
      const box = region(detection);
      if (box) faces.push(box);
    }
    if (!faces.length) return { faces, notice: "No faces found. Tap a face to add someone." };
    if (!reuse && !refs.some(ref => ref.faces.length)) return { faces, notice: "Choose a name for each face you know. Only confirmed names help with future photos." };
    const found = await describe(prepared, scene.detectedFaces ?? []);
    if (!found.some(f => f.embeddings?.length)) throw Error();
    const vectors = faces.map(face => at(face, found));
    if (reuse) faces.forEach((face, i) => {
      const vector = vectors[i];
      if (vector) face.receipt = reuse.receipt(face, vector);
    });
    const candidates: PrivateHistory = reuse ? await reuse.history() : new Map();
    for (const ref of refs) {
      if (!ref.faces.length) continue;
      const sample = await measureConfirmed(viewer, ref);
      sample.forEach((vector, i) => {
        if (vector) addExample(candidates, ref.faces[i].personId, vector);
      });
    }
    privateSuggestions(vectors, candidates).forEach((id, i) => {
      if (id) faces[i].suggestion = id;
    });
    return { faces, notice: faces.some(f => f.suggestion)
      ? "Check each suggestion before saving."
      : "No confident matches yet. Choose names to help with future photos." };
  } catch (error) {
    return { faces, notice: error instanceof VisionLimit ? error.message :
      faces.length ? "Automatic matching is unavailable. Choose a name for each face you know." :
      "Suggestions are unavailable. Tap a face to choose someone." };
  }
}

export async function analyzeMemory(
  viewer: string,
  row: Row,
  match: boolean,
  landmarks = false,
  remember = false,
): Promise<Suggestions> {
  const data = await original(row);
  const exif = await exifr
    .parse(data, {
      pick: [
        "DateTimeOriginal",
        "Make",
        "Model",
        "GPSLatitude",
        "GPSLatitudeRef",
        "GPSLongitude",
        "GPSLongitudeRef",
      ],
      reviveValues: false,
    })
    .catch(() => null);
  const camera = [exif?.Make, exif?.Model]
    .filter((v): v is string => typeof v === "string" && !!v.trim())
    .map((v) => v.trim())
    .join(" ")
    .replace(/\p{Cc}/gu, "")
    .slice(0, 160)
    .trim();
  const gps = /^[NS]$/.test(exif?.GPSLatitudeRef) && /^[EW]$/.test(exif?.GPSLongitudeRef)
    ? { latitude: exif.latitude, longitude: exif.longitude } : {};
  const location = await nearbyCity(gps.latitude, gps.longitude).catch(() => undefined);
  let visual: string[] = [];
  let visualPoint: { latitude?: number; longitude?: number } | undefined;
  let allowOffline = Number(row.HAS_FACES) === 0;
  const result: Suggestions = {
    ...captureDate(exif?.DateTimeOriginal, row.FILE_NAME || ""),
    faces: [],
    label: "",
    description: "",
    notice: "",
    place: { camera, ...(location ? { location, locationSource: "gps" } : {}) },
  };
  try {
    const bytes = await prepare(data);
    const scene = await vision(viewer, bytes);
    if (scene.detectedFaces?.length) allowOffline = false;
    for (const face of scene.detectedFaces ?? []) {
      const r = region(face);
      if (r) result.faces.push(r);
    }
    const labels = [
      ...new Set(
        [...(scene.labels ?? []), ...(scene.imageObjects ?? [])]
          .filter(
            (l) =>
              l.confidence >= 0.8 &&
              l.name &&
              !/^(people|person|man|woman|human|face|male|female|photo|photograph|image|portrait)$/i.test(
                l.name,
              ),
          )
          .map((l) => l.name.toLowerCase()),
      ),
    ].slice(0, 3);
    const count = result.faces.length;
    const subject = count > 1 ? count + " people" : count === 1 ? "One person" : "A scene";
    result.label = labels.length
      ? labels[0][0].toUpperCase() + labels[0].slice(1)
      : count > 1
        ? "Group photo"
        : count
          ? "Portrait"
          : "";
    result.description = labels.length
      ? subject + " with " + new Intl.ListFormat("en").format(labels) + "."
      : count
        ? subject + " in the photo."
        : "";
    if (scene.errors?.length)
      result.notice = "Some suggestions are unavailable. Tap the photo to identify anyone missed.";
    if (landmarks && !count && landmarkEnabled()) {
      if (!noFaces(scene) || Number(row.HAS_FACES) !== 0) {
        result.notice = "Landmark search skipped. We couldn’t confirm a face-free photo.";
      } else {
        try {
          const current = await memorySource(viewer, row.FILE_ID, row.POST_ID);
          if (
            !current ||
            Number(current.HAS_FACES) !== 0 ||
            current.ORIGINAL_OBJECT_KEY !== row.ORIGINAL_OBJECT_KEY
          )
            throw Error("photo_changed");
          const hint = await findLandmark(bytes);
          visual = hint.names ?? [];
          visualPoint = hint.point;
          if (hint.notice) result.notice = hint.notice;
          if (hint.landmark) {
            result.place = {
              ...result.place,
              landmark: hint.landmark,
              ...(!location && hint.location ? { location: hint.location, locationSource: "landmark" } : {}),
            };
          }
        } catch {
          result.notice = "Landmark search unavailable. You can still enter a place.";
        }
      }
    }
    if (match && count) {
      try {
        const key=remember&&faceKey();
        if(remember&&!key)throw Error("face_storage_unavailable");
        if(key)await reuseTopic(viewer,row,bytes,result.faces,scene.detectedFaces??[],key);
        else await matchNames(viewer, row, bytes, result.faces, scene.detectedFaces ?? []);
        if (!result.faces.some((f) => f.suggestion))
          result.notice = "No clear name matches in the reviewed photos in this conversation.";
      } catch (error) {
        const code=(error as {code?:string})?.code;
        if(!(error instanceof VisionLimit))console.warn("Share face matching unavailable",
          typeof code==="string"&&/^(ORA|NJS|DPI)-\d+$/.test(code)?code:"analysis");
        result.notice =
          error instanceof VisionLimit
            ? error.message
            : "Name matching is unavailable. Tap a face to identify it.";
      }
    }
  } catch (error) {
    result.notice =
      error instanceof VisionLimit
        ? error.message
        : "Vision is unavailable. Review camera clues or enter details manually.";
  }
  if (allowOffline && !result.faces.length && result.place) {
    const replies = await landmarkReplies(row).catch(() => []);
    result.place.options = await landmarkOptions({
      ...gps, visual, visualPoint, replies, caption: row.CAPTION_TEXT, topic: row.TOPIC,
    });
  }
  return result;
}
