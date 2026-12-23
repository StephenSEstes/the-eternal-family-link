import Link from "next/link";
import { redirect } from "next/navigation";
import { FamailinkChrome } from "@/components/FamailinkChrome";
import { WhatsAppImport } from "@/components/WhatsAppImport";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { canAdministerInvites } from "@/lib/invite/store";
import { listConversationCirclesForPerson } from "@/lib/conversations/store";
import { existingPilot } from "@/lib/whatsapp/store";
import { PILOT_ID } from "@/lib/whatsapp/transcript";
import "./import.css";

export default async function ImportPage() {
  const session = await getSessionFromCookieStore();
  if (!session) redirect("/login");
  if (!await canAdministerInvites(session.personId)) redirect("/administration");
  const circles = await listConversationCirclesForPerson(session.personId);
  const groups = circles.map(({circleId,title,members}) => ({circleId,title,
    members:members.map(({personId,displayName}) => ({personId,displayName}))}));
  const pilot = await existingPilot();
  return <main className="shell">
    <FamailinkChrome active="administration" username={session.username} personId={session.personId} />
    <section className="wa-import">
      <Link href="/administration">← Privacy &amp; Notifications</Link>
      <h1>Import from WhatsApp</h1>
      {pilot ? <section>
        <h2>The pilot import is complete</h2>
        <p>One conversation has already been imported. No more histories can be added during this pilot.</p>
        {!pilot.archived && groups.some(g=>g.circleId === pilot.circleId) &&
          <Link href={"/conversations?" + new URLSearchParams({circleId:pilot.circleId,conversationId:PILOT_ID})}>Open imported conversation</Link>}
      </section> : groups.length ? <WhatsAppImport groups={groups} /> :
        <p>You need to belong to a group first. <Link href="/conversations">Open Share to create a group</Link>.</p>}
    </section>
  </main>;
}
