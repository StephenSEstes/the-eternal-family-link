import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { reflection } from "@/lib/home/reflection.server";
import { aiNoticeVersion, homeNotice, parseAnswers } from "@/lib/home/welcome";
import { pictures, recommend, saveVisit, visit } from "@/lib/home/welcome.server";

const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const invalid=()=>reply({},400);

export async function POST(request:NextRequest){
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session)return unauthorized;
  const viewer=session.personId;
  if(!request.headers.get("content-type")?.startsWith("application/json"))return invalid();
  const body=await request.json().catch(()=>null);
  if(body?.viewer!==viewer)return reply({},403);
  try{
    const state=await visit(viewer);
    if(!state)return reply({},404);
    if(body.op==="load")return reply(state);
    if(body.revision!==state.revision)return reply({},409);
    const ids=body.ids??[];
    if(!Array.isArray(ids)||ids.length>6||new Set(ids).size!==ids.length||
        !ids.every(id=>typeof id==="string"&&id.length>0&&id.length<=128))return invalid();
    if(body.op==="photos"){
      if(typeof body.query!=="string"||body.query.length>80)return invalid();
      return reply(await pictures(viewer,body.query.trim(),ids));
    }
    if(body.op==="question"){
      if(body.notice!==aiNoticeVersion||body.approved!==true||typeof body.text!=="string"||body.text.length>2000||ids.length>1||
        (!ids.length&&!body.text.trim())||(body.name!==undefined&&(!ids.length||typeof body.name!=="string")))return invalid();
      const question=await reflection(viewer,body.text,ids[0],ids.length?body.name:undefined).catch(()=>null);
      return reply({question});
    }
    if(body.op==="homeAI"){
      if(!state.interview||typeof body.enabled!=="boolean"||body.notice!==homeNotice)return invalid();
      if(body.enabled)state.interview.homeAI=homeNotice;
      else delete state.interview.homeAI;
    }else if(body.op==="finish"){
      const answers=parseAnswers(body.answers);
      if(!answers)return invalid();
      // An interview cannot grant consent for ongoing Home recommendations.
      if(state.interview?.homeAI===homeNotice)answers.homeAI=homeNotice;
      state.interview=answers;
    }else if(body.op==="remember"){
      if(typeof body.text!=="string"||(!body.text.trim()&&!ids.length)||body.text.length>2000)return invalid();
      if(ids.length&&(await pictures(viewer,"",ids)).length!==ids.length)return reply({},403);
      state.memories.unshift({text:body.text.trim(),ids});
    }else return invalid();
    if(!await saveVisit(viewer,state))return reply({},409);
    const suggestion=body.op==="finish"&&body.ai===true&&body.notice===aiNoticeVersion&&state.interview?await recommend(state.interview):null;
    return reply({...state,revision:state.revision+1,suggestion});
  }catch{return reply({},503);}
}
