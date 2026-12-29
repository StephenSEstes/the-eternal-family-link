import { redirect } from "next/navigation";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { MemoriesClient } from "@/components/MemoriesClient";
import "./history.css";

export default async function MemoriesPage({searchParams}:{searchParams:Promise<{post?:string;reply?:string}>}){
  const session=await getSessionFromCookieStore();
  if(!session)redirect("/login");
  const {post,reply}=await searchParams;
  const ref=post||reply?{post:String(post??""),reply:String(reply??"")}:undefined;
  return <MemoriesClient key={JSON.stringify([session.personId,ref])} viewer={session.personId}
    username={session.username} initial={ref}/>;
}
