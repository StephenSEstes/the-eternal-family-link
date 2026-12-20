"use client";
import { useRef, useState } from "react";
import { ActionFeedback } from "@/components/ActionFeedback";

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
  const [message, setMessage] = useState("");
  const actionLock = useRef(false);
  const muted = Boolean(circle.mutedUntil && Date.parse(circle.mutedUntil) > Date.now());
  async function change(action: string, target?: Member) {
    if (actionLock.current) return;
    const confirmation = action === "leave" ? "Leave this group? You will lose access to its conversations and photos. Remaining members keep the history."
      : action === "remove" ? `Remove ${target?.displayName}? They will lose access to this group's conversations and photos.`
      : action === "transfer" ? `Make ${target?.displayName} the group owner? You will become a regular member.` : "";
    if (confirmation && !window.confirm(confirmation)) return;
    actionLock.current = true;
    setBusy(true); setError("");
    setMessage(action === "mute" ? "Muting group…" : action === "unmute" ? "Unmuting group…" : "Updating group access…");
    let saved = false;
    try {
      const response = await fetch(`/api/conversations/circles/${encodeURIComponent(circle.circleId)}/members`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, targetPersonId: target?.personId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(messages[result.error] ?? result.error ?? "Could not update group access.");
      saved = true;
      await onChanged();
      setMessage(action === "mute" ? "Group muted." : action === "unmute" ? "Group unmuted." : "Group access updated.");
    } catch (failure) {
      setMessage("");
      setError(saved ? "Group settings saved. Refresh Share to see the updated settings." : failure instanceof Error ? failure.message : "Could not update group access.");
    }
    finally { actionLock.current = false; setBusy(false); }
  }
  return <details className="conversation-modal-section">
    <summary>Group access and notifications</summary>
    <p className="conversation-meta">Photos stay within this group and their conversation. Tagging someone does not invite them.</p>
    <ActionFeedback pending={busy ? message : ""} message={error || message} error={Boolean(error)} />
    <button className="secondary-button" type="button" disabled={busy} onClick={() => void change(muted ? "unmute" : "mute")}>{muted ? "Unmute group" : "Mute group"}</button>{" "}
    <button className="secondary-button" type="button" disabled={busy} onClick={() => void change("leave")}>Leave group</button>
    {circle.canDelete ? <ul>{circle.members.filter((member) => member.personId !== personId).map((member) => <li key={member.personId}>
      {member.displayName}{" "}
      <button className="secondary-button" type="button" disabled={busy} onClick={() => void change("remove", member)}>Remove {member.displayName}</button>{" "}
      <button className="secondary-button" type="button" disabled={busy} onClick={() => void change("transfer", member)}>Make {member.displayName} owner</button>
    </li>)}</ul> : null}
  </details>;
}
