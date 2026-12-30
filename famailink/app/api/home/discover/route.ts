import {NextResponse,type NextRequest} from "next/server";
import {requireRouteSession} from "@/lib/auth/guards";
import {homeProfiles} from "@/lib/access/preview";
import {addDays,milestonesFor,todayInZone,validDay,type Profile} from "@/lib/home/calendar";
import {homeNotice} from "@/lib/home/welcome";
import {profilePhotos,visit} from "@/lib/home/welcome.server";
import {chooseHome} from "@/lib/home/discover.server";
import type {Activity,Discovery} from "@/lib/home/discover";
import {libraryPhotos} from "@/lib/media/photo-access.server";

const reply=(value:object,status=200)=>NextResponse.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
async function discoveries(viewer:string,today:string,profiles:Profile[]){
  const media=profiles.filter(p=>(p.canMedia&&p.subscribed)||p.id===viewer);
  const recent=milestonesFor(addDays(today,-7),viewer,profiles,[],new Set()).filter(m=>m.kind==="birthday"&&m.date<=today);
  const birthdays=new Map(recent.map(m=>[m.people[0].id,m.date]));
  const special=media.filter(p=>birthdays.has(p.id));
  const [linked,library]=await Promise.all([
    (async()=>{
      const highlighted=special.length?await profilePhotos(special,"",[],true):[];
      return highlighted.length?highlighted:profilePhotos(media,"",[],true);
    })().catch(()=>[]),
    libraryPhotos(viewer,new Map([[viewer,"You"],...media.filter(p=>p.id!==viewer).map(p=>[p.id,p.name] as const)]),{limit:8}).catch(()=>[])
  ]);
  const photos:Discovery["photos"]=[];
  const offset=Math.floor(Date.parse(today)/86400000);
  const titled=linked.filter(p=>p.label&&!/^media$/i.test(p.label));
  const pool=titled.length?titled:linked;
  const p=pool[offset%pool.length];
  if(p)photos.push({name:p.name,title:p.label&&!/^media$/i.test(p.label)?p.label:"A family photograph",date:validDay(p.date||"")?p.date!:"",
    birthday:birthdays.get(p.person||""),url:p.url,full:p.full||p.url});
  const l=library[offset%library.length];
  if(l){
    const full="/api/welcome/photos?"+new URLSearchParams({viewer,owner:l.owner,id:l.id});
    photos.push({name:l.author,title:l.caption||"From your family photos",url:full+"&small=1",full,date:l.date,library:l});
  }
  return photos;
}
export async function POST(request:NextRequest){
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session)return unauthorized;
  const viewer=session.personId;
  if(request.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({},400);
  const body=await request.json().catch(()=>null);
  if(body?.viewer!==viewer)return reply({},403);
  let today:string;
  try{today=todayInZone(body.zone||"UTC");}catch{return reply({},400);}
  try{
    const state=await visit(viewer);
    if(state?.interview?.homeAI!==homeNotice)return reply({},403);
    const profiles=await homeProfiles(viewer);
    const dates=milestonesFor(today,viewer,profiles,[],new Set());
    const photos=await discoveries(viewer,today,profiles);
    const available:Activity[]=[];
    if(photos.some(p=>p.birthday))available.push("birthday-photo");
    if(photos.some(p=>!p.birthday))available.push("photo");
    if(dates.length)available.push("birthdays");
    if(dates.some((d,i)=>i>0&&dates[i-1].date===d.date))available.push("shared-birthday");
    if(dates.some(d=>d.connection&&d.connection.length>1))available.push("connection");
    if(state.memories.length)available.push("saved-story");
    if(dates.length)available.push("quiz");
    available.push("explore","reflect");
    const plan=await chooseHome(state.interview,available,body.recent,body.less,body.calendar);
    return reply({...plan,photos});
  }catch{return reply({},503);}
}
