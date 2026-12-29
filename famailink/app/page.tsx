import { redirect } from "next/navigation";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { measureRequest } from "@/lib/oci/client";
import { HomeClient } from "@/components/HomeClient";
import { FamilyNotices } from "@/components/FamilyNotices";
import { Suspense } from "react";
import "./home.css";

export default async function HomePage() {
  const session = await measureRequest("home-session", getSessionFromCookieStore);
  if (!session) redirect("/login");
  return (
    <HomeClient
      key={session.personId}
      username={session.username}
      personId={session.personId}
      notices={
        <Suspense fallback={null}>
          <FamilyNotices viewer={session.personId} />
        </Suspense>
      }
    />
  );
}
