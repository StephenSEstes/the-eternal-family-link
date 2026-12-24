"use client";

import { useState } from "react";
import type { visionUsage } from "@/lib/media/vision-budget.server";

type Usage = Awaited<ReturnType<typeof visionUsage>>;
type Account = { personId: string; displayName: string; enabled: boolean };
const endpoint = "/api/memories/usage";

export function VisionUsage({ accounts }: { accounts: Account[] }) {
  const [data, setData] = useState<Usage>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState("");

  async function refresh(grant?: { personId: string; extra: number; name: string }) {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    setConfirm("");
    try {
      if (grant && data) {
        const res = await fetch(endpoint, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ personId: grant.personId, extra: grant.extra, day: data.day }),
        });
        if (!res.ok) throw Error("Couldn’t confirm approval. Refresh usage to check the current allowance.");
        setMessage(`Approved ${data.daily} more analyses for ${grant.name} until midnight UTC.`);
      }
      const res = await fetch(endpoint, { cache: "no-store" });
      if (!res.ok) throw Error("Couldn’t load usage. Try again.");
      setData(await res.json());
    } catch (err) {
      setData(undefined);
      setError(err instanceof Error ? err.message : "Refresh usage to check the current allowance.");
    } finally {
      setBusy(false);
    }
  }

  const members = data?.members.flatMap(row => {
    const account = accounts.find(a => a.personId === row.personId && a.enabled);
    return account ? [{ ...row, name: account.displayName }] : [];
  }) ?? [];
  return <section className="conversation-modal-section" aria-label="Photo analysis limits">
    <h2>Photo analysis limits</h2>
    <p>Each photo uses 3 to 7 Vision operations. Manual tagging is always available.</p>
    <button className="secondary-button" disabled={busy} onClick={() => void refresh()}>
      {busy ? "Checking usage…" : data || error ? "Refresh usage" : "View usage"}
    </button>
    {error && <p role="alert">{error}</p>}
    {message && <p role="status">{message}</p>}
    {data && <>
      <p><strong>{data.used.toLocaleString("en-US")} of {data.cap.toLocaleString("en-US")} operations</strong> this month</p>
      <progress style={{ width: "100%" }} aria-label="Monthly Vision operations" max={data.cap || 1} value={Math.min(data.used, data.cap)} />
      <p>Each person gets {data.daily} analyses a day. Approvals expire at midnight UTC and keep the monthly limit in place.</p>
      {data.cap - data.used < 3 && <p role="status">Monthly limit reached. Photo analysis is paused.</p>}
      {!members.length && <p>No analyses today.</p>}
      {members.map(m => <div key={m.personId}>
        <p><strong>{m.name}</strong> · {m.attempts} of {data.daily + m.extra} today</p>
        {m.attempts >= data.daily + m.extra && data.cap - data.used >= 3 && (confirm === m.personId ?
          <div>
            <p>Allow {m.name} to analyze {data.daily} more photos today?</p>
            <button className="primary-button" disabled={busy} onClick={() => void refresh(m)}>Confirm approval</button>{" "}
            <button className="secondary-button" disabled={busy} onClick={() => setConfirm("")}>Cancel</button>
          </div> :
          <button className="secondary-button" disabled={busy} onClick={() => setConfirm(m.personId)}>
            Approve {data.daily} more for {m.name}
          </button>)}
      </div>)}
    </>}
  </section>;
}
