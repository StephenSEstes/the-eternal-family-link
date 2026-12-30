import type {Profile} from "./calendar";

export type GamePhoto={url:string;name?:string;year?:number;subject?:number};
export type Mystery={postId:string;fileId:string;url:string;reason:string;gap:"names"|"date"};
export type PlayPhotos={photos:GamePhoto[];mystery?:Mystery};
type Row={postId:string;fileId:string;author:string;person?:string;tags:number;dated:boolean;
  reviewed:boolean;replied:boolean;year?:number;url:string};

export function selectPlayPhotos(viewer:string,profiles:Profile[],rows:Row[],blocked:string[]):PlayPhotos{
  const allowed=new Map(profiles.filter(p=>p.subscribed&&p.canMedia&&!blocked.includes(p.id)).map(p=>[p.id,p]));
  const subjects=[...allowed.keys()];
  const photos:GamePhoto[]=[];
  let best=0,mystery:Mystery|undefined;
  for(const row of rows){
    if(blocked.includes(row.author)||!row.url)continue;
    const person=row.person?allowed.get(row.person):undefined;
    const own=row.author===viewer;
    const close=person&&(person.connection?.length===1||/^siblings?$/i.test(person.relation));
    const tagged=row.person===viewer;
    // An unreviewed upload may be a landscape. Never tell someone a face was detected.
    const missingNames=!row.reviewed&&!row.tags&&!row.person;
    const missingDate=!row.dated&&!!row.person;
    const reason=own?"You shared this photo.":tagged?"You’re tagged in this photo.":
      close?"You’re closely related to "+person.name+", who’s tagged here.":
      row.replied?"You replied to this photo.":"";
    const score=own?4:tagged?3:close?2:row.replied?1:0;
    if(reason&&score>best&&(missingNames||missingDate)){
      best=score;
      mystery={postId:row.postId,fileId:row.fileId,url:row.url,reason,gap:missingNames?"names":"date"};
    }
    if((person||own||tagged||row.replied)&&(person||row.year)&&photos.length<16){
      photos.push({subject:person?subjects.indexOf(person.id):undefined,name:person?.name,year:row.year,url:row.url});
    }
  }
  return {photos,mystery};
}
