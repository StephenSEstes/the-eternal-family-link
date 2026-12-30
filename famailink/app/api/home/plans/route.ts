import {NextRequest,NextResponse} from "next/server";
import {requireRouteSession} from "@/lib/auth/guards";
import {addDays,todayInZone,validDay} from "@/lib/home/calendar";
import {readHome} from "@/lib/home/store";
import {currentPlan,discussion,myPhotos,planDirectory,writePlan} from "@/lib/home/plans.server";

const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
async function handle(request:NextRequest){
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session)return unauthorized;
  const viewer=session.personId,p=request.nextUrl.searchParams;
  let today:string;
  try{today=todayInZone(p.get("zone")||"UTC");}catch{return reply({},400);}
  try{
    if(request.method==="POST"){
      if(request.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({},415);
      const body=await request.json().catch(()=>null);
      if(!body||body.viewer!==viewer)return reply({},403);
      const status=await writePlan(viewer,body,today);
      return reply({ok:status===200},status);
    }
    const thread=p.get("thread")||"",topic=p.get("topic")||"";
    if(p.has("audience")){
      const directory=await planDirectory(viewer,thread,topic);
      return directory?reply(directory):reply({},403);
    }
    if(p.has("photos")){
      const offset=Number(p.get("photos"));
      if(!Number.isSafeInteger(offset)||offset<0)return reply({},400);
      const photos=await myPhotos(viewer,offset);
      return reply({photos:photos.map(({id,caption})=>({id,caption}))});
    }
    if(p.has("id")){
      const item=await currentPlan(viewer,p.get("id")||"");
      return item?reply(await discussion(viewer,item)):reply({},404);
    }
    const month=p.get("month"),history=p.has("history");
    if(!history&&(!month||!validDay(month)||!month.endsWith("-01")))return reply({},400);
    const start=history?today:month!;
    const end=history?today:addDays(start,new Date(Date.UTC(Number(start.slice(0,4)),Number(start.slice(5,7)),0)).getUTCDate()-1);
    const {milestones,items}=await readHome(viewer,start,end,history);
    return reply({milestones:history?[]:milestones,items:history?items:items.filter(i=>i.kind==="event"&&i.date>=start&&i.date<=end)});
  }catch(error){
    console.error("Calendar request failed",(error as {code?:string}).code);
    return reply({},503);
  }
}
export {handle as GET,handle as POST};
