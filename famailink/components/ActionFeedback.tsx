"use client";

import { useEffect, useState } from "react";

export function ActionFeedback({ pending = "", message = "", error = false, floating = false }: {
  pending?: string;
  message?: string;
  error?: boolean;
  floating?: boolean;
}) {
  const [slow, setSlow] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!pending) return;
    const timer = window.setTimeout(() => setSlow(true), 8000);
    return () => window.clearTimeout(timer);
  }, [pending]);
  useEffect(() => {
    setDismissed(false);
    if (!floating || pending || error || !message) return;
    const timer = window.setTimeout(() => setDismissed(true), 6000);
    return () => window.clearTimeout(timer);
  }, [pending, message, error, floating]);
  if ((!pending && !message) || (dismissed && !pending)) return null;
  return (
    <div className={`action-feedback${floating ? " is-floating" : ""}${error && !pending ? " is-error" : ""}`}
      role={error && !pending ? "alert" : "status"} aria-atomic="true">
      {pending ? <span className="activity-indicator" aria-hidden="true" /> : null}
      <span>{pending || message}{pending && slow ? <small>Still waiting for a response. Please keep this page open.</small> : null}</span>
      {floating && !pending ? <button type="button" aria-label="Dismiss message" onClick={() => setDismissed(true)}>×</button> : null}
    </div>
  );
}
