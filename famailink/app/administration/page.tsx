import { listOwnBlocks } from "@/lib/access/blocks";
import { listAppAccounts } from "@/lib/access/accounts";
import { listRelatedFamilyPeople } from "@/lib/family/store";
import { listConversationCirclesForPerson } from "@/lib/conversations/store";
import { PrivacyAccessControls } from "@/components/PrivacyAccessControls";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FamailinkChrome } from "@/components/FamailinkChrome";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { canAdministerInvites } from "@/lib/invite/store";

export default async function AdministrationPage() {
  const session = await getSessionFromCookieStore();
  if (!session) {
    redirect("/login");
  }
  const inviteAdmin = await canAdministerInvites(session.personId);

  const [related, circles, blocked, accounts] = await Promise.all([
    listRelatedFamilyPeople(session.personId), listConversationCirclesForPerson(session.personId),
    listOwnBlocks(session.personId), inviteAdmin ? listAppAccounts() : Promise.resolve([]),
  ]);
  const choices = Array.from(new Map([...related, ...circles.flatMap((circle) => circle.members)]
    .map((person) => [person.personId, { personId: person.personId, displayName: person.displayName }])).values());
  return (
    <main className="shell">
      <FamailinkChrome active="administration" username={session.username} personId={session.personId} />
      <section className="masthead admin-masthead">
        <div>
          <p className="eyebrow">Your account</p>
          <h1 className="title">Privacy & Notifications</h1>
          <p className="lead">
            Use these tools for broad relationship defaults and diagnostics. Person-specific inclusion and exclusion
            belongs on the Family Tree person detail.
          </p>
        </div>
      </section>

      <PrivacyAccessControls choices={choices} blocked={blocked} accounts={accounts} viewerPersonId={session.personId} />
      <section className="admin-option-grid">
        <Link className="admin-option-card" href="/rules-tree">
          <span className="admin-option-kicker">Default Rules</span>
          <strong>Rules Tree</strong>
          <span>Graphical relationship defaults for subscriptions and sharing.</span>
        </Link>
        <Link className="admin-option-card" href="/preferences">
          <span className="admin-option-kicker">Diagnostics</span>
          <strong>Full Preferences</strong>
          <span>Table fallback, preview, recompute status, and detailed exception tables.</span>
        </Link>
        {inviteAdmin ? (
          <Link className="admin-option-card" href="/administration/invite">
            <span className="admin-option-kicker">Administration</span>
            <strong>Invite User</strong>
            <span>Create local Famailink invites and optionally send the invite email directly.</span>
          </Link>
        ) : null}
      </section>
    </main>
  );
}
