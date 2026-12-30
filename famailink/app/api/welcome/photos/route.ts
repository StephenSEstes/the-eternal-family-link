import {NextRequest,NextResponse} from "next/server";
import oracledb from "oracledb";
import {homeProfiles} from "@/lib/access/preview";
import sharp from "sharp";
import {requireRouteSession} from "@/lib/auth/guards";
import {withConnection} from "@/lib/oci/client";
import {libraryPhotos,mediaOwners} from "@/lib/media/photo-access.server";

const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",Vary:"Cookie"};
const reply=(data:unknown,status=200)=>NextResponse.json(data,{headers,status});
const validId=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

async function canCollect(viewer:string,person:string){
  return !person || person===viewer || (await homeProfiles(viewer)).some(p=>p.id===person && p.canMedia);
}

export async function GET(request:NextRequest){
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session)return unauthorized;
  const viewer=session.personId;
  const params=request.nextUrl.searchParams;
  if(params.get("viewer")!==viewer)return reply({},403);
  const person=params.get("person")||"";
  const id=params.get("id");
  if(id!==null&&!validId.test(id))return reply({},400);
  const offset=Number(params.get("offset")||0);
  if(!Number.isSafeInteger(offset)||offset<0)return reply({},400);
  try{
    if(!await canCollect(viewer,person))return reply({},403);
    const owner=params.get("owner")||viewer;
    if(id&&owner!==viewer){
      if(!(await mediaOwners(viewer)).has(owner))return reply({},404);
      const column=params.get("small")==="1"?"thumbnail":"picture";
      const bytes=await withConnection(async db=>(await db.execute(`SELECT ${column} AS image_bytes
        FROM famailink_private_photos WHERE person_id=:owner AND photo_id=:id AND media_scope='preferences'`,
        {owner,id},{fetchInfo:{IMAGE_BYTES:{type:oracledb.BUFFER}}})).rows[0]?.[0]);
      if(!bytes)return reply({},404);
      return new NextResponse(new Uint8Array(bytes),{headers:{...headers,"Content-Type":"image/jpeg"}});
    }
    if(!id&&params.get("family")==="1"){
      const photos=await libraryPhotos(viewer,await mediaOwners(viewer),{person,offset});
      return reply({photos:photos.slice(0,24),more:photos.length>24});
    }
    if(params.has("check")){
      const eligible=await withConnection(async db=>(await db.execute(
        "SELECT 1 FROM famailink_welcome WHERE person_id=:viewer",{viewer})).rows.length>0);
      return reply({eligible});
    }
    return await withConnection(async db=>{
      if(id){
        const column=params.get("small")==="1"?"thumbnail":"picture";
        const result=await db.execute(`SELECT ${column} AS image_bytes FROM famailink_private_photos
          WHERE person_id=:viewer AND photo_id=:id`,{viewer,id},{fetchInfo:{IMAGE_BYTES:{type:oracledb.BUFFER}}});
        const bytes=result.rows[0]?.[0];
        if(!bytes)return reply({},404);
        return new NextResponse(new Uint8Array(bytes),{headers:{...headers,"Content-Type":"image/jpeg"}});
      }
      const result=await db.execute(`SELECT photo_id,caption FROM famailink_private_photos WHERE person_id=:viewer
        ${person?"AND (collection_person_id=:person OR json_exists(details_json, '$.faces[*]?(@.personId == $who)' PASSING :person AS \"who\"))":""}
        ORDER BY created_at DESC,photo_id OFFSET :skip ROWS FETCH NEXT 25 ROWS ONLY`,{viewer,skip:offset,...(person?{person}:{})});
      return reply({more:result.rows.length>24,photos:result.rows.slice(0,24).map(([id,caption]:[string,string|null])=>({id,caption:caption||""}))});
    });
  }catch{return reply({},503);}
}

export async function POST(request:NextRequest){
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session)return unauthorized;
  const viewer=session.personId;
  if(request.headers.get("x-photo-viewer")!==encodeURIComponent(viewer))return reply({},403);
  if(Number(request.headers.get("content-length"))>4200000)return reply({},413);
  const form=await request.formData().catch(()=>null);
  const person=form?.get("person")??"";
  if(typeof person!=="string")return reply({},400);
  const file=form?.get("photo"),caption=form?.get("caption")??"",id=form?.get("id");
  if(!(file instanceof File)||file.type!=="image/jpeg"||!file.size||file.size>4000000||
    typeof id!=="string"||!validId.test(id)||typeof caption!=="string"||caption.length>400)return reply({},400);
  try{
    const enrolled=await withConnection(async db=>(await db.execute(
      "SELECT 1 FROM famailink_welcome WHERE person_id=:viewer",{viewer})).rows.length);
    if(!enrolled||!await canCollect(viewer,person))return reply({},403);
    let picture:Buffer,thumbnail:Buffer;
    try{
      const image=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:5000000});
      if((await image.metadata()).format!=="jpeg")return reply({},400);
      picture=await image.rotate().resize(2048,2048,{fit:"inside",withoutEnlargement:true}).jpeg({quality:90}).toBuffer();
      thumbnail=await sharp(picture).resize(360,360,{fit:"inside",withoutEnlargement:true}).jpeg().toBuffer();
    }catch{return reply({},400);}
    await withConnection(db=>db.execute(
      `INSERT INTO famailink_private_photos(person_id,photo_id,caption,picture,thumbnail,collection_person_id,media_scope)
       VALUES (:viewer,:id,:caption,:picture,:thumbnail,:person,:scope)`,
      {viewer,id,person,scope:form?.get("scope")==="preferences"?"preferences":"owner",caption:caption.trim(),picture:{val:picture,type:oracledb.BLOB},thumbnail:{val:thumbnail,type:oracledb.BLOB}},
      {autoCommit:true}));
    return reply({id},201);
  }catch(error){
    if((error as {code?:string}).code==="ORA-00001")return reply({id});
    return reply({},503);
  }
}
