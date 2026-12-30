import "server-only";
import path from "node:path";
import sharp from "sharp";
import type { InferenceSession } from "onnxruntime-node";

export type Landmark = { type: string; x: number; y: number };
type Point = {x: number; y: number};
let model: Promise<InferenceSession> | undefined;

// SFace's canonical 112px five-point alignment, in image order.
const target = [[38.2946,51.6963],[73.5318,51.5014],[56.0252,71.7366],[41.5493,92.3655],[70.7299,92.2041]];
const side = 112, plane = side*side;

function align(rgb: Buffer, width: number, height: number, marks: Landmark[]) {
  const points: Point[] = [];
  for (const type of ["LEFT_EYE","RIGHT_EYE","NOSE_TIP","LEFT_EDGE_OF_MOUTH","RIGHT_EDGE_OF_MOUTH"]) {
    const p = marks.find(m => m.type === type);
    if (!p || ![p.x,p.y].every(n => Number.isFinite(n) && n >= 0 && n <= 1)) return;
    points.push({x:p.x*width,y:p.y*height});
  }
  if (points[0].x > points[1].x) [points[0],points[1]] = [points[1],points[0]];
  if (points[3].x > points[4].x) [points[3],points[4]] = [points[4],points[3]];
  if (points[1].x - points[0].x < 8 || points[4].y + points[3].y <= points[0].y + points[1].y) return;

  // Least-squares similarity transform from output pixels into the source.
  const cx = points.reduce((s,p)=>s+p.x,0)/5, cy = points.reduce((s,p)=>s+p.y,0)/5;
  const tx = target.reduce((s,p)=>s+p[0],0)/5, ty = target.reduce((s,p)=>s+p[1],0)/5;
  let dot = 0, cross = 0, norm = 0;
  for (const [i,p] of points.entries()) {
    const u = target[i][0]-tx, v = target[i][1]-ty;
    dot += u*(p.x-cx)+v*(p.y-cy);
    cross += u*(p.y-cy)-v*(p.x-cx);
    norm += u*u+v*v;
  }
  const a = dot/norm, b = cross/norm;
  const pixels = new Float32Array(3*plane);
  for (let y=0;y<side;y++) for (let x=0;x<side;x++) {
    const sx = cx+a*(x-tx)-b*(y-ty), sy = cy+b*(x-tx)+a*(y-ty);
    const i = Math.floor(sx), j = Math.floor(sy);
    if (i<0 || j<0 || i+1>=width || j+1>=height) continue;
    const dx = sx-i, dy = sy-j;
    for (let c=0;c<3;c++) {
      const k = (j*width+i)*3+c, next = k+width*3;
      pixels[c*plane+y*side+x] = (1-dy)*((1-dx)*rgb[k]+dx*rgb[k+3])+
        dy*((1-dx)*rgb[next]+dx*rgb[next+3]);
    }
  }
  return pixels;
}

// Only the CPU session survives a request. Never cache images or descriptors.
export async function faceVectors(bytes: Buffer, landmarks: Landmark[][]) {
  const {data,info} = await sharp(bytes).removeAlpha().toColourspace("srgb").raw().toBuffer({resolveWithObject:true});
  const vectors: (number[] | undefined)[] = [];
  for (const marks of landmarks) {
    const pixels = align(data, info.width, info.height, marks);
    if (!pixels) { vectors.push(undefined); continue; }
    const {InferenceSession,Tensor} = await import("onnxruntime-node");
    model ??= InferenceSession.create(path.join(process.cwd(),"lib/media/sface/sface.onnx"),{
      executionProviders:["cpu"], intraOpNumThreads:1, interOpNumThreads:1, logSeverityLevel:3,
    }).catch(error=>{model=undefined;throw error;});
    const session = await model;
    const result = await session.run({data:new Tensor("float32",pixels,[1,3,side,side])});
    const values = result.fc1.data;
    if (!(values instanceof Float32Array) || values.length!==128 || !values.every(Number.isFinite))
      throw Error("invalid_face_output");
    vectors.push(Array.from(values));
  }
  return vectors;
}
