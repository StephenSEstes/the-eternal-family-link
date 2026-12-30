import {NextRequest,NextResponse} from "next/server";
import oracledb from "oracledb";
import {requireRouteSession} from "@/lib/auth/guards";
import {homeProfiles} from "@/lib/access/preview";
import {withConnection} from "@/lib/oci/client";
import {validReview,validDate,precisionLabels,type Face} from "@/lib/media/memories";
import {analyzePrivatePhoto,measureConfirmed} from "@/lib/media/memory-analysis.server";
import {
  addExample,faceKey,plainFace,privateLibrary,readDetails,unchanged,type PrivateHistory,
} from "@/lib/media/private-face-library.server";

const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const binary={fetchInfo:{PICTURE:{type:oracledb.BUFFER}}};

// Fetch tag records only. Never reload a gallery of image BLOBs. A few older
// reviewed images can join the library on each explicitly requested analysis.
async function history(viewer:string,id:string,allowed:Set<string>,key:Buffer) {
  const rows:[string,number,string][]=await withConnection(async db=>(await db.execute(
    `SELECT photo_id,review_revision,details_json FROM famailink_private_photos
     WHERE person_id=:viewer AND photo_id<>:id AND json_exists(details_json,'$.faces[0]')
     ORDER BY created_at DESC,photo_id`,{viewer,id})).rows);
  const examples:PrivateHistory=new Map();
  let remaining=3;
  for(const [photo,revision,raw] of rows){
    const library=privateLibrary(key,viewer,photo,revision);
    const details=readDetails(raw);
    const visible=details.faces.filter(f=>allowed.has(f.personId));
    const pending=visible.filter(library.needsCheck);
    if(pending.length && remaining>0){
      remaining--;
      const bytes=await withConnection(async db=>(await db.execute(
        `SELECT picture FROM famailink_private_photos
         WHERE person_id=:viewer AND photo_id=:photo AND review_revision=:revision`,
        {viewer,photo,revision},binary)).rows[0]?.[0]);
      if(!bytes)continue;
      // A limited or unavailable reference check must not suppress already
      // confirmed examples. Leave the failed photo eligible for another try.
      const vectors=await measureConfirmed(viewer,{bytes,faces:pending}).catch(()=>undefined);
      if(!vectors)remaining=0;
      else {
        pending.forEach((face,i)=>Object.assign(face,library.enroll(face,vectors[i])));
        const affected=await withConnection(async db=>(await db.execute(
          `UPDATE famailink_private_photos SET details_json=:details,review_revision=review_revision+1
           WHERE person_id=:viewer AND photo_id=:photo AND review_revision=:revision`,
          {viewer,photo,revision,details:{type:oracledb.CLOB,val:JSON.stringify(details)}},{autoCommit:true})).rowsAffected);
        if(affected!==1)continue;
      }
    }
    for(const tag of visible){
      const vector=library.example(tag);
      if(vector)addExample(examples,tag.personId,vector);
    }
  }
  return examples;
}

export async function POST(request:NextRequest){
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session)return unauthorized;
  const viewer=session.personId;
  if(request.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({},415);
  const data=await request.json().catch(()=>null);
  if(data?.viewer!==viewer)return reply({},403);
  const {id,op,revision,faces,place,activity,story,caption,date='',photographer=''}=data;
  if(typeof id!=="string"||!/^[a-f0-9-]{36}$/i.test(id)||!["read","save","analyze","publish","hide"].includes(op))return reply({},400);
  const analyze=op==="analyze";
  if(analyze&&data.consent!==true)return reply({},403);
  const key=faceKey();
  const remember=data.remember===true;
  if(remember&&!key)return reply({},503);
  try{
    const profiles=await homeProfiles(viewer);
    const people=[{id:viewer,name:"Me"},...profiles.filter(p=>p.id!==viewer).map(({id,name})=>({id,name}))];
    const allowed=people.map(p=>p.id);
    if(op==="publish"||op==="hide"){
      if(!Number.isSafeInteger(revision)||revision<0)return reply({},400);
      const result=await withConnection(async db=>db.execute(
        "UPDATE famailink_private_photos SET media_scope=:scope,review_revision=review_revision+1 WHERE person_id=:viewer AND photo_id=:id AND review_revision=:revision",
        {scope:op==="publish"?"preferences":"owner",viewer,id,revision},{autoCommit:true}));
      return result.rowsAffected===1?reply({revision:revision+1,shared:op==="publish"}):reply({},409);
    }
    if(op==="save"){
      const datePrecision=data.datePrecision;
      if(datePrecision!==undefined&&(!Object.hasOwn(precisionLabels,datePrecision)||typeof date!=="string"||!validDate(date,datePrecision)))return reply({},400);
      if(!validReview({revision,faces,precision:"unknown",source:"unknown"},allowed,"")||
        ![place,activity,story,caption,date,photographer].every(v=>typeof v==="string"&&v.length<=400))return reply({},400);
      const previous=faces.length?await withConnection(async db=>(await db.execute(
        `SELECT details_json FROM famailink_private_photos
         WHERE person_id=:viewer AND photo_id=:id AND review_revision=:revision`,
        {viewer,id,revision})).rows[0]):[null];
      if(!previous)return reply({},409);
      const old=readDetails(previous[0]);
      const library=remember&&key?privateLibrary(key,viewer,id,revision):undefined;
      const confirmed=[];
      for(const tag of faces as (Face & {receipt?:string})[]){
        if(library&&tag.receipt){
          const enrolled=library.confirm(tag,tag.receipt);
          if(!enrolled)return reply({error:"expired_review"},422);
          confirmed.push(enrolled);
        }else confirmed.push(unchanged(tag,old));
      }
      const details=JSON.stringify({place,activity,story,...(date?{date,datePrecision}:{}),...(photographer?{photographer}:{}),faces:confirmed});
      const affected=await withConnection(async db=>(await db.execute(
        `UPDATE famailink_private_photos SET caption=:caption,details_json=:details,review_revision=review_revision+1
         WHERE person_id=:viewer AND photo_id=:id AND review_revision=:revision`,
        {viewer,id,revision,caption,details:{type:oracledb.CLOB,val:details}},{autoCommit:true})).rowsAffected);
      return affected===1?reply({revision:revision+1}):reply({},409);
    }
    function visible(raw:string|null){
      const {place="",activity="",story="",date="",datePrecision,photographer="",faces}=readDetails(raw);
      return {place,activity,story,date,datePrecision,photographer,faces:faces.filter(f=>allowed.includes(f.personId)).map(plainFace)};
    }
    const row=await withConnection(async db=>(await db.execute(
      `SELECT review_revision,caption,details_json${analyze?",picture":",media_scope"} FROM famailink_private_photos
       WHERE person_id=:viewer AND photo_id=:id`,{viewer,id},analyze?binary:{})).rows[0]);
    if(!row)return reply({},404);
    if(!analyze)return reply({people,revision:row[0],caption:row[1]||"",shared:row[3]==='preferences',canRemember:!!key,...visible(row[2])});
    if(data.match===false)return reply(await analyzePrivatePhoto(viewer,row[3],[]));
    if(remember&&key){
      if(revision!==row[0])return reply({},409);
      const library=privateLibrary(key,viewer,id,revision);
      return reply(await analyzePrivatePhoto(viewer,row[3],[],{
        receipt:library.receipt,history:()=>history(viewer,id,new Set(allowed),key),
      }));
    }
    const refs=await withConnection(async db=>(await db.execute(
      `SELECT picture,details_json FROM famailink_private_photos WHERE person_id=:viewer AND photo_id<>:id
       AND json_exists(details_json,'$.faces[0]') ORDER BY created_at DESC FETCH FIRST 3 ROWS ONLY`,
      {viewer,id},binary)).rows.map(([bytes,raw]:[Buffer,string])=>({bytes,faces:visible(raw).faces})));
    return reply(await analyzePrivatePhoto(viewer,row[3],refs));
  }catch{return reply({},503);}
}
