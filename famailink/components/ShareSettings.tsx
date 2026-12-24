"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PushNotificationsControl } from "./PushNotificationsControl";
import { ActionFeedback } from "./ActionFeedback";

type Group = {circleId:string; title:string; mutedUntil?:string};
export function ShareSettings({circles, onChanged}: {circles: Group[]; onChanged?:()=>Promise<void>}) {
  const router = useRouter();
  const [pending,setPending] = useState("");
  const [error,setError] = useState("");
  const [restored,setRestored] = useState<string[]>([]);
  const muted = circles.filter(c=>!restored.includes(c.circleId) && c.mutedUntil && Date.parse(c.mutedUntil)>Date.now());
  async function unmute(circle: Group) {
    if (pending) return;
    setError("");
    setPending(circle.title);
    try {
      const result=await fetch("/api/conversations/circles/"+encodeURIComponent(circle.circleId)+"/members", {
        method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"unmute"}),
      });
      if (!result.ok) throw Error();
      setRestored(ids=>[...ids,circle.circleId]);
      if (onChanged) await onChanged().catch(()=>setError("Group unmuted. Refresh to update the list."));
      else router.refresh();
    } catch { setError("Couldn’t unmute this group. Try again."); }
    finally { setPending(""); }
  }
  return <div className="share-settings">
    <PushNotificationsControl />
    <details>
      <summary>Muted groups ({muted.length})</summary>
      {muted.length===0 && <p className="conversation-meta">Mute a group from its ⋯ menu. Unread counts stay visible.</p>}
      {muted.map(c=><div key={c.circleId}><span>{c.title}</span>
        <button type="button" disabled={!!pending} className="secondary-button" onClick={()=>void unmute(c)}>Unmute</button></div>)}
      <ActionFeedback pending={pending?"Unmuting "+pending+"…":""} message={error} error={!!error} />
    </details>
  </div>;
}
