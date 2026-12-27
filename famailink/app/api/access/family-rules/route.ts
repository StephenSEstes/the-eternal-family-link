import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { runViewerRecompute } from "@/lib/access/recompute";
import { changeRules } from "@/lib/access/family-rules";
import { readFamilyRules, saveFamilyRules } from "@/lib/access/store";

export async function GET(request:NextRequest) {
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session) return unauthorized;
  const {model,version}=await readFamilyRules(session.personId);
  return NextResponse.json({model,version});
}
export async function PUT(request:NextRequest) {
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session) return unauthorized;
  const body=await request.json().catch(()=>null);
  const current=await readFamilyRules(session.personId);
  const stale=()=>NextResponse.json({error:"Your rules changed. Reload this page to see the latest choices."},{status:409});
  if(body?.version!==current.version) return stale();
  let model;
  try {model=changeRules(current.model,body.change);}
  catch {return NextResponse.json({error:"Choose a valid rule."},{status:400});}
  const saved=await saveFamilyRules(session.personId,current,model);
  if(!saved)return stale();
  const refreshed=await runViewerRecompute({viewerPersonId:session.personId,reason:"family_preferences_saved"}).then(()=>true,()=>false);
  return NextResponse.json({ok:true,refreshed});
}
