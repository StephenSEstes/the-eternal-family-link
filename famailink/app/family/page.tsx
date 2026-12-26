import { redirect } from "next/navigation";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { FamailinkChrome } from "@/components/FamailinkChrome";
import { FamilyAdministration } from "@/components/FamilyAdministration";
import "./family.css";

export default async function FamilyPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; prompt?: string }>;
}) {
  const session = await getSessionFromCookieStore();
  if (!session) redirect("/login");
  const { tab, prompt } = await searchParams;
  return (
    <main className="shell">
      <FamailinkChrome active="tree" username={session.username} personId={session.personId} />
      <FamilyAdministration viewer={session.personId} key={session.personId} tab={tab} prompt={prompt} />
    </main>
  );
}
