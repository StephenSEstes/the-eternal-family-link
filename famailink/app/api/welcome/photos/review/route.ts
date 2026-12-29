import {NextRequest,NextResponse} from "next/server";
import oracledb from "oracledb";
import {requireRouteSession} from "@/lib/auth/guards";
import {homeProfiles} from "@/lib/access/preview";
import {withConnection} from "@/lib/oci/client";
import {validReview,type Face} from "@/lib/media/memories";
import {analyzePrivatePhoto} from "@/lib/media/memory-analysis.server";

const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const binary={fetchInfo:{PICTURE:{type:oracledb.BUFFER}}};

export async function POST(request:NextRequest){
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session)return unauthorized;
  const viewer=session.personId;
  if(request.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({},415);
  const data=await request.json().catch(()=>null);
  if(data?.viewer!==viewer)return reply({},403);
  const {id,op,revision,faces,place,activity,story,caption}=data;
  if(typeof id!=="string"||!/^[a-f0-9-]{36}$/i.test(id)||!["read","save","analyze"].includes(op))return reply({},400);
  const analyze=op==="analyze";
  if(analyze&&data.consent!==true)return reply({},403);
  try{
    const profiles=await homeProfiles(viewer);
    const people=[{id:viewer,name:"Me"},...profiles.filter(p=>p.id!==viewer).map(({id,name})=>({id,name}))];
    const allowed=people.map(p=>p.id);
    if(op==="save"){
      if(!validReview({revision,faces,precision:"unknown",source:"unknown"},allowed,"")||
        ![place,activity,story,caption].every(v=>typeof v==="string"&&v.length<=400))return reply({},400);
      const details=JSON.stringify({place,activity,story,faces:faces.map(({personId,x,y,width,height}:Face)=>({personId,x,y,width,height}))});
      const affected=await withConnection(async db=>(await db.execute(
        `UPDATE famailink_private_photos SET caption=:caption,details_json=:details,review_revision=review_revision+1
         WHERE person_id=:viewer AND photo_id=:id AND review_revision=:revision`,
        {viewer,id,revision,caption,details:{type:oracledb.CLOB,val:details}},{autoCommit:true})).rowsAffected);
      return affected===1?reply({revision:revision+1}):reply({},409);
    }
    function visible(raw:string|null){
      const parsed=JSON.parse(raw||'{"faces":[]}');
      return {...parsed,faces:(parsed.faces as Face[]).filter(f=>allowed.includes(f.personId))};
    }
    const row=await withConnection(async db=>(await db.execute(
      `SELECT review_revision,caption,details_json${analyze?",picture":""} FROM famailink_private_photos
       WHERE person_id=:viewer AND photo_id=:id`,{viewer,id},analyze?binary:{})).rows[0]);
    if(!row)return reply({},404);
    if(!analyze)return reply({people,revision:row[0],caption:row[1]||"",place:"",activity:"",story:"",...visible(row[2])});
    const refs=await withConnection(async db=>(await db.execute(
      `SELECT picture,details_json FROM famailink_private_photos WHERE person_id=:viewer AND photo_id<>:id
       AND json_exists(details_json,'$.faces[0]') ORDER BY created_at DESC FETCH FIRST 3 ROWS ONLY`,
      {viewer,id},binary)).rows.map(([bytes,raw]:[Buffer,string])=>({bytes,faces:visible(raw).faces})));
    return reply(await analyzePrivatePhoto(viewer,row[3],refs));
  }catch{return reply({},503);}
}
