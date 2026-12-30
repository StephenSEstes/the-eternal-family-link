import Link from "next/link";
import { redirect } from "next/navigation";
import { FamailinkChrome } from "@/components/FamailinkChrome";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { canAdministerInvites } from "@/lib/invite/store";
import { inPasskeyPilot } from "@/lib/auth/passkey-config";
import { listOwnBlocks } from "@/lib/access/blocks";
import { listAppAccounts } from "@/lib/access/accounts";
import { buildAccessCatalog } from "@/lib/access/preview";
import { listConversationCirclesForPerson } from "@/lib/conversations/store";
import { PrivacyAccessControls } from "@/components/PrivacyAccessControls";
import { PushNotificationsControl } from "@/components/PushNotificationsControl";
import { VisionUsage } from "@/components/VisionUsage";
import { InstallFamailink } from "@/components/InstallFamailink";
import { PersonalWelcome } from "@/components/PersonalWelcome";
import { FeatureProgress } from "@/components/FeatureProgress";
import { Blocked, MutedGroups } from "@/components/SettingsControls";
import { Sharing } from "@/components/Sharing";
import { relation } from "@/lib/access/relation";

const titles={settings:"Settings",home:"Home personalization",access:"Access & Sharing",family:"Family Sharing Preferences",review:"Review my sharing",
  blocked:"Blocked people",muted:"Muted groups",notifications:"Notifications",security:"Sign-in & Security",tutorials:"Tutorials",admin:"Administration"};
type Section=keyof typeof titles;

function row(section:Section,detail:string){
  return <Link className="fl-option" href={"/administration?section="+section} prefetch={false}>
    <strong>{titles[section]}</strong><small>{detail}</small></Link>;
}
export default async function AdministrationPage({searchParams}:{searchParams:Promise<{section?:string}>}) {
  const session=await getSessionFromCookieStore();
  if(!session)redirect("/login");
  const {personId,username}=session;
  const query=(await searchParams).section;
  const section:Section=query && Object.hasOwn(titles,query)?query as Section:"settings";
  const admin=(section==="settings" || section==="admin") && await canAdministerInvites(personId);
  if(section==="admin" && !admin) redirect("/administration");
  const pilot=inPasskeyPilot(personId);
  const child=["family","review","blocked","muted"].includes(section);
  async function screen(){
    switch(section){
      case "settings":return <>
        <div className="fl-banner">{username}</div>
        {row("access","Manage sharing rules, personal exceptions, blocks and muted groups.")}
        {row("notifications","Choose which alerts and previews appear on this device.")}
        {row("home","Manage AI recommendations, interests and recent activity on Home.")}
        {row("security",pilot?"Manage your passkey and sign-in options.":"View your sign-in details and password help.")}
        {row("tutorials","Manage tutorial mode for each feature on this device.")}
        <InstallFamailink/>
        {admin && row("admin","Manage accounts, usage, imports and invitations.")}
      </>;
      case "access":return <>
        {row("family","Set family defaults and make exceptions for relationships or people.")}
        {row("review","Find a relative to review or change what you receive and share.")}
        {row("blocked","Manage your blocked list.")}
        {row("muted","Silence group alerts without leaving a conversation.")}
        <details><summary>Advanced</summary>
          <Link className="fl-option" href="/rules-tree"><strong>Rules Tree</strong><small>Compare and edit relationship defaults by generation.</small></Link>
          <Link className="fl-option" href="/preferences"><strong>Full Preferences</strong><small>Review the table, exceptions and diagnostics.</small></Link>
        </details>
      </>;
      case "home":return <PersonalWelcome viewer={personId} settings/>;
      case "notifications":return <PushNotificationsControl/>;
      case "security":return <>
        <p>Signed in as <strong>{username}</strong></p>
        {pilot && <Link className="fl-option" href="/passkeys">Manage passkey</Link>}
        <Link className="fl-option" href="/forgot-password">Password help</Link>
      </>;
      case "tutorials":return <FeatureProgress viewer={personId}/>;
      case "admin":{
        const accounts=await listAppAccounts();
        return <>
          <Link className="fl-option" href="/administration/invite">Invite User</Link>
          <Link className="fl-option" href="/administration/whatsapp">Import from WhatsApp</Link>
          <PrivacyAccessControls accounts={accounts} viewerPersonId={personId}/>
          <VisionUsage accounts={accounts}/>
        </>;
      }
      case "muted":{
        const groups=await listConversationCirclesForPerson(personId);
        return <MutedGroups groups={groups.map(({circleId,title,mutedUntil})=>({circleId,title,mutedUntil}))}/>;
      }
      case "blocked":{
        const [{people},groups,blocked]=await Promise.all([buildAccessCatalog(personId),listConversationCirclesForPerson(personId),listOwnBlocks(personId)]);
        const choices=new Map(groups.flatMap(group=>group.members).filter(p=>p.personId!==personId)
          .map(({personId,displayName})=>[personId,{personId,displayName,relation:"Group member"}]));
        for(const p of people)choices.set(p.personId,{personId:p.personId,displayName:p.displayName,relation:relation(p)});
        return <Blocked people={Array.from(choices.values())} blocked={blocked}/>;
      }
      default:return <Sharing view={section}/>;
    }
  }
  return <main className="shell">
    <FamailinkChrome active="administration" username={username} personId={personId}/>
    <section className="fl-settings">
      {section!=="settings" && <Link className="fl-return" href={child?"/administration?section=access":"/administration"}>‹ {child?"Access & Sharing":"Settings"}</Link>}
      <h1>{titles[section]}</h1>
      {await screen()}
    </section>
  </main>;
}
