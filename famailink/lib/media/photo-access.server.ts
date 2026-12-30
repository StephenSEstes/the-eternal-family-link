import "server-only";
import {homeProfiles} from "@/lib/access/preview";
import {withConnection} from "@/lib/oci/client";

export const photoId=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export type PhotoRef={owner:string;id:string};
export type LibraryPhoto=PhotoRef & {caption:string; shared:boolean; author:string; place:string;activity:string;date:string;photographer:string};
export async function mediaOwners(viewer:string){
  const people=await homeProfiles(viewer);
  const owners=new Map([[viewer,"You"]]);
  for(const p of people)if(p.canMedia&&p.id!==viewer)owners.set(p.id,p.name);
  return owners;
}

// Resolve the uploader's outbound media rule, never the viewer's subscription.
// Explicitly select the fields readers may see. No face records or private notes.
export async function libraryPhotos(viewer:string,owners:Map<string,string>,options:{
  person?:string;offset?:number;limit?:number;one?:PhotoRef;sharedOnly?:boolean;refs?:PhotoRef[]
}={}):Promise<LibraryPhoto[]>{
  const {person,one,offset=0,limit=25,refs}=options;
  if(one&&(!photoId.test(one.id)||!owners.has(one.owner)))return [];
  const ids=one?[one.owner]:[...owners.keys()];
  if(!ids.length||refs?.length===0)return [];
  const binds:Record<string,string|number>={skip:offset,amount:limit,viewer};
  const names=ids.map((owner,i)=>{binds['o'+i]=owner;return ':o'+i});
  const clauses:string[]=[];
  for(let i=0;i<names.length;i+=900)clauses.push('person_id IN ('+names.slice(i,i+900).join(',')+')');
  let extra='';
  if(person){
    binds.person=person;
    extra+=" AND (person_id=:person OR collection_person_id=:person OR (person_id=:viewer AND json_exists(details_json, '$.faces[*]?(@.personId == $who)' PASSING :person AS \"who\")))";
  }
  if(one){binds.photo=one.id;extra+=' AND photo_id=:photo'}
  if(refs){
    extra+=' AND ('+refs.map(({id,owner},i)=>{
      binds['p'+i]=id;binds['u'+i]=owner;
      return '(photo_id=:p'+i+' AND person_id=:u'+i+')';
    }).join(' OR ')+')';
  }
  if(options.sharedOnly)extra+=" AND media_scope='preferences'";
  const data=await withConnection(async db=>db.execute(`SELECT person_id,photo_id,caption,media_scope,
    json_value(details_json,'$.place'),json_value(details_json,'$.activity'),
    json_value(details_json,'$.date'),json_value(details_json,'$.photographer')
    FROM famailink_private_photos WHERE (${clauses.join(' OR ')})
    AND (person_id=:viewer OR media_scope='preferences') ${extra}
    ORDER BY created_at DESC,person_id,photo_id OFFSET :skip ROWS FETCH NEXT :amount ROWS ONLY`,binds));
  return data.rows.map(([owner,id,caption,scope,place,activity,date,photographer]:string[])=>({
    owner,id,caption:caption||'',shared:scope==='preferences',author:owners.get(owner)||'',
    place:place||'',activity:activity||'',date:date||'',photographer:photographer||''
  }));
}
