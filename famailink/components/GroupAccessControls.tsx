"use client";
import { useState } from "react";

type Member = { personId: string; displayName: string };
type Props = {
  circle: { circleId: string; canDelete: boolean; members: Member[]; mutedUntil?: string };
  personId: string;
  onChanged: () => Promise<void>;
};
const messages: Record<string, string> = {
  transfer_ownership_before_leaving: "Choose Make owner for another member before leaving this group.",
  group_owner_required: "Only the group owner can change other members.",
  group_not_found: "Your access to this group has changed. Refresh Share.",
};
export function GroupAccessControls({ circle, personId, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const muted = Boolean(circle.mutedUntil && Date.parse(circle.mutedUntil) > Date.now());
  async function change(action: string, target?: Member) {
    const confirmation = action === "leave" ? "Leave this group? You will lose access to its conversations and photos. Remaining members keep the history."
      : action === "remove" ? `Remove ${target?.displayName}? They will lose access to this group's conversations and photos.`
      : action === "transfer" ? `Make ${target?.displayName} the group owner? You will become a regular member.` : "";
    if (confirmation && !window.confirm(confirmation)) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/conversations/circles/${encodeURIComponent(circle.circleId)}/members`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, targetPersonId: target?.personId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(messages[result.error] ?? result.error ?? "Could not update group access.");
      await onChanged();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Could not update group access."); }
    finally { setBusy(false); }
  }
  return <details className="conversation-modal-section">
    <summary>Group access and notifications</summary>
    <p className="conversation-meta">Photos stay within this group and their conversation. Tagging someone does not invite them.</p>
    {error ? <p role="alert">{error}</p> : null}
    <button className="secondary-button" type="button" disabled={busy} onClick={() => void change(muted ? "unmute" : "mute")}>{muted ? "Unmute group" : "Mute group"}</button>{" "}
    <button className="secondary-button" type="button" disabled={busy} onClick={() => void change("leave")}>Leave group</button>
    {circle.canDelete ? <ul>{circle.members.filter((member) => member.personId !== personId).map((member) => <li key={member.personId}>
      {member.displayName}{" "}
      <button className="secondary-button" type="button" disabled={busy} onClick={() => void change("remove", member)}>Remove {member.displayName}</button>{" "}
      <button className="secondary-button" type="button" disabled={busy} onClick={() => void change("transfer", member)}>Make {member.displayName} owner</button>
    </li>)}</ul> : null}
  </details>;
}
