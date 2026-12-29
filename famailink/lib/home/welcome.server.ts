import "server-only";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";
import { homeProfiles } from "@/lib/access/preview";
import { nonConversationMediaSql } from "@/lib/media/audience";
import { mediaObjectUrl } from "@/lib/oci/object-storage";
import { actions, direction, type Answers, type Photo, type Visit } from "./welcome";

export async function visit(viewer:string):Promise<Visit|null>{
  return withConnection(async db=>{
    const [row]=(await db.execute("SELECT revision,interview,memories FROM famailink_welcome WHERE person_id=:viewer",{viewer})).rows;
    return row?{revision:row[0],interview:JSON.parse(row[1]||"null"),memories:JSON.parse(row[2]||"[]")}:null;
  });
}

export async function saveVisit(viewer:string,state:Visit){
  return withConnection(async db=>{
    const result=await db.execute(
      `UPDATE famailink_welcome SET interview=:answers, memories=:stories, revision=revision+1
        WHERE person_id=:viewer AND revision=:revision`,
      {viewer,revision:state.revision,answers:{val:JSON.stringify(state.interview),type:oracledb.CLOB},
        stories:{val:JSON.stringify(state.memories),type:oracledb.CLOB}},{autoCommit:true});
    return result.rowsAffected===1;
  });
}

// Resolve references from scratch on every view, including saved memories.
export async function pictures(viewer:string,query:string,ids:string[]=[]):Promise<Photo[]>{
  const profiles=(await homeProfiles(viewer)).filter(p=>p.canMedia||p.id===viewer);
  if(!profiles.length)return [];
  const people=new Map(profiles.map(p=>[p.id,p.name]));
  const binds:Record<string,string>={};
  function groups(values:string[],column:string){
    const parts=[];
    for(let i=0;i<values.length;i+=900){
      const keys=values.slice(i,i+900).map(v=>{
        const k="v"+Object.keys(binds).length;
        binds[k]=v;
        return ":"+k;
      });
      parts.push(column+" IN ("+keys.join(",")+")");
    }
    return "("+parts.join(" OR ")+")";
  }
  const scope=groups([...people.keys()],"TRIM(l.entity_id)");
  const filter=ids.length?groups(ids,"TRIM(a.media_id)"):"1=1";
  if(query)binds.term=query.toLowerCase();
  return withConnection(async db=>{
    const rows=(await db.execute(
      `SELECT TRIM(a.media_id),TRIM(l.entity_id),COALESCE(TRIM(a.thumbnail_object_key),TRIM(a.original_object_key)),
        CASE WHEN a.photo_date IS NULL THEN 1 ELSE 0 END
       FROM media_assets a JOIN media_links l ON TRIM(l.media_id)=TRIM(a.media_id)
       JOIN people p ON TRIM(p.person_id)=TRIM(l.entity_id)
       WHERE ${scope} AND ${filter}
         AND LOWER(TRIM(l.entity_type))='person'
         AND LOWER(TRIM(NVL(l.usage_type,'media')))<>'share'
         AND LOWER(TRIM(a.media_kind))='image'
         AND COALESCE(TRIM(a.thumbnail_object_key),TRIM(a.original_object_key)) IS NOT NULL
         AND ${nonConversationMediaSql()}
         ${query?"AND (INSTR(LOWER(a.description),:term)>0 OR INSTR(LOWER(a.file_name),:term)>0 OR INSTR(LOWER(p.display_name),:term)>0)":""}
       ORDER BY a.photo_date DESC NULLS LAST,a.created_at DESC NULLS LAST,a.media_id
       ${ids.length?"":"FETCH FIRST 96 ROWS ONLY"}`,binds)).rows as [string,string,string,number][];
    const unique=new Map<string,Photo>();
    for(const [id,person,key,missing] of rows){
      if(!unique.has(id))unique.set(id,{id,url:mediaObjectUrl(key),name:people.get(person)??"",undated:!!missing});
      if(unique.size===18)break;
    }
    return [...unique.values()];
  });
}

export async function recommend(answers:Answers){
  const {category,action}=direction(answers);
  const token=process.env.AI_GATEWAY_API_KEY||process.env.VERCEL_OIDC_TOKEN;
  if(token)try{
    const response=await fetch("https://ai-gateway.vercel.sh/v1/chat/completions",{
      method:"POST",signal:AbortSignal.timeout(5000),cache:"no-store",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
      body:JSON.stringify({model:"openai/gpt-4.1-mini",max_tokens:12,messages:[
        {role:"system",content:"Select the next step in a family app. Honor explicit tasks. For hobbies consider a reflection question or photos. Return one word only: "+actions.join(", ")},
        {role:"user",content:JSON.stringify({category,action})}
      ]})
    });
    if(response.ok){
      const choice=(await response.json()).choices?.[0]?.message?.content?.trim();
      if(actions.includes(choice))return {action:choice,ai:true};
    }
  }catch{/* Continue with the local suggestion. */}
  return {action,ai:false};
}
