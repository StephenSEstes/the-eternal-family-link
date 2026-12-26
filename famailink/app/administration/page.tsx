import { listOwnBlocks } from "@/lib/access/blocks";
import { listAppAccounts } from "@/lib/access/accounts";
import { buildAccessCatalog } from "@/lib/access/preview";
import { listConversationCirclesForPerson } from "@/lib/conversations/store";
import { PrivacyAccessControls } from "@/components/PrivacyAccessControls";
import { ShareSettings } from "@/components/ShareSettings";
import { VisionUsage } from "@/components/VisionUsage";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FamailinkChrome } from "@/components/FamailinkChrome";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { canAdministerInvites } from "@/lib/invite/store";
import { inPasskeyPilot } from "@/lib/auth/passkey-config";

export default async function AdministrationPage() {
  const session = await getSessionFromCookieStore();
  if (!session) {
    redirect("/login");
  }
  const inviteAdmin = await canAdministerInvites(session.personId);

  const [{ people: related }, circles, blocked, accounts] = await Promise.all([
    buildAccessCatalog(session.personId), listConversationCirclesForPerson(session.personId),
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
          <h1 className="title">Settings</h1>
          <ShareSettings circles={circles.map(({circleId,title,mutedUntil})=>({circleId,title,mutedUntil}))} />
          <p className="lead">
            Your connected family can see your name, gender and relationships. Personal details are shared by default.
            Change your sharing rules here or open a relative in Family Tree to restrict what you share with that person.
          </p>
        </div>
      </section>

      <PrivacyAccessControls choices={choices} blocked={blocked} accounts={accounts} viewerPersonId={session.personId} />
      {inviteAdmin && <VisionUsage accounts={accounts} />}
      <section className="admin-option-grid">
        {inPasskeyPilot(session.personId) && <Link className="admin-option-card" href="/passkeys">
          <span className="admin-option-kicker">Sign-in</span>
          <strong>Manage passkey</strong>
          <span>Use your device’s face, fingerprint or screen lock to sign in.</span>
        </Link>}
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
        {inviteAdmin && <Link className="admin-option-card" href="/administration/whatsapp">
          <span className="admin-option-kicker">Administration</span>
          <strong>Import from WhatsApp</strong>
          <span>Preview one family chat and its attachments before sharing with a group.</span>
        </Link>}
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
