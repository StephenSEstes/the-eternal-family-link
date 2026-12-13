"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
type Person = { personId: string; displayName: string };
export function PrivacyAccessControls({ choices, blocked, accounts, viewerPersonId }: {
  choices: Person[]; blocked: Person[]; accounts: (Person & { role: string; enabled: boolean })[]; viewerPersonId: string;
}) {
  const router = useRouter();
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function change(path: string, body: object, confirmation: string) {
    if (!window.confirm(confirmation)) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(path, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Access update failed.");
      setTarget(""); router.refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Access update failed."); }
    finally { setBusy(false); }
  }
  return <section className="conversation-modal-section">
    {error ? <p role="alert">{error}</p> : null}
    <h2>Blocked people</h2>
    <p>Blocking hides profile content from each other, prevents new groups together, and stops notifications between you. Existing shared-group history remains available to current members. Use Share to leave a group or remove a member.</p>
    <label className="field"><span>Person to block</span><select className="input" value={target} onChange={(event) => setTarget(event.target.value)}>
      <option value="">Choose a person</option>
      {choices.filter((person) => person.personId !== viewerPersonId && !blocked.some((row) => row.personId === person.personId)).map((person) => <option key={person.personId} value={person.personId}>{person.displayName}</option>)}
    </select></label>
    <button className="secondary-button" type="button" disabled={busy || !target} onClick={() => void change("/api/access/blocks", { personId: target, blocked: true }, "Block this person? Existing group history remains available to current members.")}>Block person</button>
    {blocked.length ? <ul>{blocked.map((person) => <li key={person.personId}>{person.displayName}{" "}<button className="secondary-button" disabled={busy} type="button"
      onClick={() => void change("/api/access/blocks", { personId: person.personId, blocked: false }, `Unblock ${person.displayName}? Your normal sharing rules will apply again.`)}>Unblock {person.displayName}</button></li>)}</ul> : <p>No people blocked.</p>}
    {accounts.length ? <><h2>Administration: app access</h2><p>These controls affect Famailink only. Disabling access takes effect on the next request. New approvals are granted through Invite User.</p>
      <ul>{accounts.map((person) => <li key={person.personId}>{person.displayName} ({person.role.toLowerCase()}) — {person.enabled ? "Enabled" : "Disabled"}{" "}
        {person.personId !== viewerPersonId ? <button className="secondary-button" type="button" disabled={busy} onClick={() => void change("/api/access/accounts", { personId: person.personId, enabled: !person.enabled }, `${person.enabled ? "Disable" : "Enable"} Famailink access for ${person.displayName}?`)}>{person.enabled ? "Disable" : "Enable"} {person.displayName}</button> : null}
      </li>)}</ul></> : null}
  </section>;
}
