import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { memories,latestPhotoReply } from "@/lib/media/history.server";

const respond=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
// Keep search phrases out of URLs, logs and link previews.
export async function POST(request:NextRequest){
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session)return unauthorized;
  const body=await request.json().catch(()=>null);
  if(body?.viewer===session.personId&&body.latest===true){
    if(body.topic!==undefined&&(typeof body.topic!=="string"||body.topic.length>128||
      typeof body.activity!=="string"||body.activity.length>64))return respond({error:"invalid_topic"},400);
    try{return respond(await latestPhotoReply(session.personId,body.topic,body.activity));}
    catch{return respond({error:"history_unavailable"},503);}
  }
  if(!body||body.viewer!==session.personId||typeof body.query!=="string"||body.query.length>120||
    !Number.isSafeInteger(body.offset)||body.offset<0||body.offset>1000000||
    (body.exact!==undefined&&![body.exact?.post,body.exact?.reply].every(v=>typeof v==="string"&&!!v.trim()&&v.length<=128)))
    return respond({error:"invalid_search"},400);
  try{return respond(await memories(session.personId,body.query.trim(),body.offset,body.exact));}
  catch{return respond({error:"history_unavailable"},503);}
}
