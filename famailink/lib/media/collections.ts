export const types=["Event","Period of life","Recurring occasion","Person","Place","Activity","Milestone","Theme","Custom"];
export const timing=["No dates","One day","Date range","Every year"];
export const emptyCollection={
  title:"",type:types[0],timing:timing[0],start:"",end:"",subject:"",place:"",occasion:"",story:"",refs:[] as string[]
};
export type CollectionData=typeof emptyCollection;
export type Album=CollectionData & {id:string;revision:number;editable:boolean;thread:string;topic:string};
export type Item={
  ref:string;src:string;caption:string;date:string;place:string;story:string;source:string;
  thread?:string;topic?:string;post?:string;file?:string;bookmarked?:boolean;activity?:string;
  photo?:import("./photo-access.server").LibraryPhoto;
};
export type Gallery={items:Item[];albums:Album[]};
export function collection(raw:Partial<CollectionData>|null,allowed:Set<string>){
  if(!raw||!Array.isArray(raw.refs)||!raw.refs.length||raw.refs.length>1000||
    raw.refs.some(ref=>!allowed.has(ref))||new Set(raw.refs).size!==raw.refs.length)return;
  const clean={...emptyCollection,refs:raw.refs};
  for(const field of Object.keys(emptyCollection) as (keyof CollectionData)[]){
    if(field==="refs")continue;
    const value=raw[field];
    if(typeof value!=="string"||value.length>(field==="story"?6000:200))return;
    clean[field]=value.trim();
  }
  if(!clean.title||!types.includes(clean.type)||!timing.includes(clean.timing))return;
  const date=(v:string)=>/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v);
  if(clean.timing==="No dates")clean.start="";
  else if(clean.timing==="Every year"){if(!date("2000-"+clean.start))return;}
  else if(!date(clean.start))return;
  if(clean.timing!=="Date range")clean.end="";
  else if(!date(clean.end)||clean.end<clean.start)return;
  return clean;
}
