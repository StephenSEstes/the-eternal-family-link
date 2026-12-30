import {randomUUID} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import oracledb from "oracledb";
import {requireRouteSession} from "@/lib/auth/guards";
import {withConnection} from "@/lib/oci/client";
import {libraryPhotos,mediaOwners,photoId} from "@/lib/media/photo-access.server";
import {topicPhotos,topicText} from "@/lib/media/memories.server";
import {collection,type Album,type CollectionData,type Item} from "@/lib/media/collections";

const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const write=(sql:string,params:object)=>withConnection(async db=>db.execute(sql,params,{autoCommit:true}));
const string=(v:unknown):v is string=>typeof v==="string"&&v.length<=512;

async function gallery(viewer:string,thread:string,topic:string){
  const owners=thread?new Map<string,string>():await mediaOwners(viewer);
  const items:Item[]=await topicPhotos(viewer,thread,topic);
  if(!thread){
    const photos=await libraryPhotos(viewer,owners,{sharedOnly:true,limit:10000});
    for(const photo of photos)items.push({
      photo,ref:"p:"+photo.owner+":"+photo.id,source:photo.author,caption:photo.caption,date:photo.date,story:"",
      place:photo.place,activity:photo.activity,src:"/api/welcome/photos?"+new URLSearchParams({viewer,owner:photo.owner,id:photo.id})
    });
  }
  const byRef=new Map(items.map(i=>[i.ref,i]));
  const result=await withConnection(async db=>db.execute(`SELECT collection_id,owner_id,thread_id,topic_id,revision,data_json
    FROM famailink_collections ${thread?"WHERE thread_id=:thread AND topic_id=:topic":""} ORDER BY updated_at DESC`,
    thread?{thread,topic}:{}));
  const albums:Album[]=[];
  for(const [id,owner,g,t,revision,raw] of result.rows){
    if(g?!items.some(p=>p.thread===g&&p.topic===t):!owners.has(owner))continue;
    const data:CollectionData=JSON.parse(raw);
    const refs=data.refs.filter(ref=>{
      const item=byRef.get(ref);
      return item&&(!g||(item.thread===g&&item.topic===t));
    });
    if(!refs.length&&owner!==viewer)continue;
    albums.push({...data,refs,id,revision,editable:viewer===owner,thread:g||"",topic:t||""});
  }
  return {albums,items};
}

export async function POST(request:NextRequest){
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session)return unauthorized;
  const viewer=session.personId;
  if(request.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({},415);
  const body=await request.json().catch(()=>null);
  if(body?.viewer!==viewer)return reply({},403);
  const {op,thread="",topic="",id="",revision,photo,post=""}=body;
  if(![thread,topic,id,post].every(string)||!!thread!==!!topic||(id&&!photoId.test(id)))return reply({},400);
  try{
    if(op==="bookmark"){
      if(!Array.isArray(body.posts)||!body.posts.length||body.posts.length>100||typeof body.save!=="boolean"
        ||body.posts.some((p:unknown)=>!string(p)||!p))return reply({},400);
      const photos=await topicPhotos(viewer,thread,topic);
      const posts:string[]=Array.from(new Set<string>(body.posts));
      if(posts.some(p=>!photos.some(i=>i.post===p)))return reply({},404);
      await withConnection(async db=>{
        for(const post of posts)await db.execute(body.save?
          `MERGE INTO famailink_saved_photos s USING (SELECT :viewer AS pid,:post AS photo FROM dual) x
           ON (s.person_id=x.pid AND s.post_id=x.photo)
           WHEN NOT MATCHED THEN INSERT(person_id,post_id) VALUES (x.pid,x.photo)`:
          "DELETE FROM famailink_saved_photos WHERE person_id=:viewer AND post_id=:post",{viewer,post});
        await db.commit();
      });
      return reply({saved:body.save});
    }
    if(op==="status"&&thread){
      const items=await topicPhotos(viewer,thread,topic);
      const existing=items.length===1&&(await withConnection(async db=>db.execute(
        "SELECT 1 FROM famailink_collections WHERE thread_id=:thread AND topic_id=:topic FETCH FIRST 1 ROWS ONLY",{thread,topic}))).rows.length;
      return reply({show:items.length>=2||!!existing,saved:items.filter(p=>p.bookmarked).map(p=>p.post)});
    }
    if(op==="notes"||op==="addNote"){
      let target="";
      if(photo&&string(photo.id)&&string(photo.owner)){
        if((await libraryPhotos(viewer,await mediaOwners(viewer),{one:photo,sharedOnly:true})).length)target="p:"+photo.owner+":"+photo.id;
      }else if(post){
        if((await topicPhotos(viewer,thread,topic,post)).length)target="s:"+post;
      }else if(id){
        const album=(await gallery(viewer,thread,topic)).albums.find(a=>a.id===id);
        if(album)target="c:"+id;
      }
      if(!target)return reply({},404);
      if(op==="addNote"){
        const {kind,text}=body;
        if(!["story","comment"].includes(kind)||typeof text!=="string"||!text.trim()||text.length>6000)return reply({},400);
        await write("INSERT INTO famailink_photo_notes(note_id,target_id,author_id,kind,body) VALUES (:noteId,:target,:viewer,:kind,:words)",
          {noteId:randomUUID(),target,viewer,kind,words:{val:text.trim(),type:oracledb.CLOB}});
      }
      const notes=await withConnection(async db=>db.execute(`SELECT n.note_id,COALESCE(p.display_name,p.first_name,'Family'),n.kind,n.body
        FROM famailink_photo_notes n JOIN people p ON p.person_id=n.author_id WHERE n.target_id=:target ORDER BY n.created_at`,{target}));
      return reply({notes:notes.rows.map(([id,author,kind,text]:string[])=>({id,author,kind,text}))});
    }
    if(!["list","save","delete","sources"].includes(op))return reply({},400);
    const data=await gallery(viewer,thread,topic);
    if(op==="list")return reply(data);
    const current=data.albums.find(a=>a.id===id);
    if(op==="sources"){
      if(!current?.thread)return reply({},404);
      return reply({text:await topicText(viewer,current.thread,current.topic)});
    }
    if(id&&(!current?.editable||current.thread!==thread||current.topic!==topic))return reply({},404);
    if(id&&current?.revision!==revision)return reply({},409);
    if(op==="delete"){
      if(!id)return reply({},400);
      const removed=await withConnection(async db=>{
        const result=await db.execute("DELETE FROM famailink_collections WHERE collection_id=:id AND owner_id=:viewer AND revision=:revision",{viewer,id,revision});
        if(result.rowsAffected!==1)return false;
        await db.execute("DELETE FROM famailink_photo_notes WHERE target_id=:target",{target:"c:"+id});
        await db.commit();return true;
      });
      return removed?reply({deleted:true}):reply({},409);
    }
    const clean=collection(body.data,new Set(data.items.map(i=>i.ref)));
    if(!clean)return reply({},400);
    const document={type:oracledb.CLOB,val:JSON.stringify(clean)};
    const key=id||randomUUID();
    const result=id?await write(`UPDATE famailink_collections SET data_json=:document,revision=revision+1,
      updated_at=SYS_EXTRACT_UTC(SYSTIMESTAMP) WHERE collection_id=:id AND owner_id=:viewer AND revision=:revision`,
      {document,id,viewer,revision}):await write(`INSERT INTO famailink_collections(collection_id,owner_id,thread_id,topic_id,data_json)
        VALUES (:id,:viewer,:thread,:topic,:document)`,{id:key,viewer,thread,topic,document});
    return result.rowsAffected===1?reply({id:key,revision:id?revision+1:1}):reply({},409);
  }catch(error){
    console.error("Photo collections unavailable",(error as {code?:string}).code);
    return reply({},503);
  }
}
