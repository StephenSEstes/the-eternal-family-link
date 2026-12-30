import {NextResponse,type NextRequest} from "next/server";
import {requireRouteSession} from "@/lib/auth/guards";
import {homeProfiles} from "@/lib/access/preview";
import {listBlockedPersonIds} from "@/lib/access/blocks";
import {playPhotoRows} from "@/lib/media/memories.server";
import {selectPlayPhotos} from "@/lib/home/play-photos";

export async function GET(request:NextRequest){
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session)return unauthorized;
  const viewer=session.personId;
  const headers={"Cache-Control":"private, no-store"};
  if(request.nextUrl.searchParams.get("viewer")!==viewer)return NextResponse.json({},{status:403,headers});
  try{
    const rows=await playPhotoRows(viewer);
    if(!rows.length)return NextResponse.json({photos:[]},{headers});
    const profiles=await homeProfiles(viewer);
    const blocked=await listBlockedPersonIds(viewer);
    return NextResponse.json(selectPlayPhotos(viewer,profiles,rows,blocked),{headers});
  }catch{return NextResponse.json({},{status:503,headers});}
}
