import { redirect } from "next/navigation";
import { FamailinkChrome } from "@/components/FamailinkChrome";
import { Suggestions } from "@/components/Suggestions";
import { getSessionFromCookieStore } from "@/lib/auth/session";

export const metadata = { title: "Coming · Famailink" };

export default async function ComingPage() {
  const session = await getSessionFromCookieStore();
  if (!session) redirect("/login");

  return (
    <main className="shell">
      <FamailinkChrome active="coming" username={session.username} personId={session.personId} />
      <section className="panel coming-panel">
        <p className="eyebrow">Coming</p>
        <h1 className="title">What I’d like to add to Famailink</h1>
        <ul>
          <li>Sharing and using family recipes</li>
          <li>Family games</li>
          <li>A shared family calendar</li>
          <li>Phone controls and help</li>
          <li>AI history builder exports</li>
        </ul>
        <Suggestions key={session.personId} />
      </section>
    </main>
  );
}
