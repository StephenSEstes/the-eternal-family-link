import {withConnection} from "@/lib/oci/client";
import { redirect } from "next/navigation";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { MemoriesClient } from "@/components/MemoriesClient";
import "./history.css";

export default async function MemoriesPage({searchParams}:{searchParams:Promise<{post?:string;reply?:string}>}){
  const session=await getSessionFromCookieStore();
  if(!session)redirect("/login");
  const {post,reply}=await searchParams;
  const ref=post||reply?{post:String(post??""),reply:String(reply??"")}:undefined;
  const welcome=await withConnection(async db=>(await db.execute(
    "SELECT 1 FROM famailink_welcome WHERE person_id=:viewer",{viewer:session.personId})).rows.length===1).catch(()=>false);
  return <MemoriesClient welcome={welcome} key={JSON.stringify([session.personId,ref])} viewer={session.personId}
    username={session.username} initial={ref}/>;
}
