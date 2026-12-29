import {NextRequest,NextResponse} from "next/server";
import {requireRouteSession} from "@/lib/auth/guards";
import {familyBoard} from "@/lib/family/changes.server";
import {reviewPhotos} from "@/lib/media/history.server";

export async function GET(request:NextRequest){
  const {session,unauthorized}=await requireRouteSession(request);
  if(!session)return unauthorized;
  const viewer=session.personId;
  const [photos,tree]=await Promise.all([
    reviewPhotos(viewer).catch(()=>[]),
    request.nextUrl.searchParams.get("home")==="1"?null:
      familyBoard(viewer).then(board=>board.items.filter(i=>i.canReview||i.canObject).length).catch(()=>null)
  ]);
  return NextResponse.json({viewer,photos,tree},{headers:{"Cache-Control":"private, no-store"}});
}
