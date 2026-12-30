import { NextRequest,NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { inboxActivity } from "@/lib/conversations/store";

export async function POST(request:NextRequest){
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session)return unauthorized;
  const input=await request.json().catch(()=>null);
  if(input?.viewer!==session.personId)return NextResponse.json({error:"Refresh Share."},{status:403});
  try{
    const query=typeof input.search==="string"?input.search.trim().slice(0,100):"";
    const items=await inboxActivity(session.personId,query,input.unread===true);
    return NextResponse.json({items},{headers:{"Cache-Control":"private, no-store"}});
  }catch{return NextResponse.json({error:"Could not load messages."},{status:503});}
}
