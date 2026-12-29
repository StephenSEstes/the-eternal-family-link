import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { dayHint, navigationDay } from "@/lib/home/navigation-day";
import { readHome } from "@/lib/home/store";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { measureRequest } from "@/lib/oci/client";
import { HomeClient } from "@/components/HomeClient";
import { FamilyNotices } from "@/components/FamilyNotices";
import { Suspense } from "react";
import "./home.css";

export default async function HomePage() {
  const session = await measureRequest("home-session", getSessionFromCookieStore);
  if (!session) redirect("/login");
  const day = navigationDay((await cookies()).get(dayHint)?.value);
  const initialData = day
    ? await measureRequest("home", () => readHome(session.personId, day)).catch(() => undefined)
    : undefined;
  return (
    <HomeClient
      key={session.personId}
      username={session.username}
      personId={session.personId}
      initialData={initialData}
      notices={
        <Suspense fallback={null}>
          <FamilyNotices viewer={session.personId} />
        </Suspense>
      }
    />
  );
}
