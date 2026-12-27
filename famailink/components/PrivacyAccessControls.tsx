"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
type Person = { personId: string; displayName: string };
export function PrivacyAccessControls({ accounts, viewerPersonId }: {
  accounts: (Person & { role: string; enabled: boolean })[]; viewerPersonId: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function change(path: string, body: object, confirmation: string) {
    if (!window.confirm(confirmation)) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(path, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Access update failed.");
      router.refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Access update failed."); }
    finally { setBusy(false); }
  }
  return <section className="conversation-modal-section">
    {error ? <p role="alert">{error}</p> : null}
    {accounts.length ? <><h2>Administration: app access</h2><p>These controls affect Famailink only. Disabling access takes effect on the next request. New approvals are granted through Invite User.</p>
      <ul>{accounts.map((person) => <li key={person.personId}>{person.displayName} ({person.role.toLowerCase()}) — {person.enabled ? "Enabled" : "Disabled"}{" "}
        {person.personId !== viewerPersonId ? <button className="secondary-button" type="button" disabled={busy} onClick={() => void change("/api/access/accounts", { personId: person.personId, enabled: !person.enabled }, `${person.enabled ? "Disable" : "Enable"} Famailink access for ${person.displayName}?`)}>{person.enabled ? "Disable" : "Enable"} {person.displayName}</button> : null}
      </li>)}</ul></> : null}
  </section>;
}
