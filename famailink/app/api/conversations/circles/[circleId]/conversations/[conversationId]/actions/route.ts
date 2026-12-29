import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { changeTopic } from "@/lib/conversations/branches";
import { isRecord } from "@/lib/conversations/route-helpers";

export async function POST(request: NextRequest, context:{params:Promise<{circleId:string;conversationId:string}>}){
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session)return unauthorized;
  const {circleId,conversationId}=await context.params;
  const body=await request.json().catch(()=>null);
  if(!isRecord(body))return NextResponse.json({error:"Invalid request"},{status:400});
  try{
    return NextResponse.json(await changeTopic(session.personId,circleId,conversationId,body),
      {headers:{"Cache-Control":"private, no-store"}});
  }catch(error){
    const code=(error as {code?:string}).code;
    if(code)console.error("Share topic transaction",code);
    return NextResponse.json({error:"Conversation changed or unavailable. Refresh and try again."},{status:409});
  }
}
