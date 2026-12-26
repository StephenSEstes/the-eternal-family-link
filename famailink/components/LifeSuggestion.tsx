"use client";
import "./life.css";
import { useState, useRef } from "react";
import { recognizeLife, suggestedDate, type LifeSource, type LifePrompt } from "@/lib/family/life";

export function useLifeSuggestion(personId: string) {
  const [item, setItem] = useState<LifePrompt | null>(null);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const latest = useRef("");
  const retryAction = useRef("create");
  async function save(p: LifePrompt, action: string) {
    latest.current = p.id;
    retryAction.current = action;
    setSaving(true);
    setError(false);
    setItem(p);
    try {
      const result = await fetch("/api/tree/life", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...p, personId, action }),
      });
      if (!result.ok) throw new Error();
      if (latest.current === p.id && action !== "create") setItem(null);
    } catch {
      if (latest.current === p.id) setError(true);
    } finally {
      if (latest.current === p.id) setSaving(false);
    }
  }
  function suggest(text: string, source: LifeSource, explicit = "", id?: string) {
    const kind = recognizeLife(text, explicit);
    if (!kind) return;
    void save(
      {
        id: id || crypto.randomUUID(),
        kind,
        source,
        manual: !!explicit,
        date: suggestedDate(text),
        later: false,
        created: new Date().toISOString(),
      },
      "create",
    );
  }
  const panel = item ? (
    <aside aria-live="polite" className="life-nudge">
      <small>
        Only you · {item.manual ? "Selected" : "Suggested"} · {item.kind}
      </small>
      {saving ? (
        <span>Saving private suggestion…</span>
      ) : error ? (
        <>
          <span>Your post was sent. Couldn’t update the suggestion.</span>
          <button type="button" onClick={() => void save(item, retryAction.current)}>
            Retry
          </button>
        </>
      ) : (
        <>
          <a href={"/family?prompt=" + encodeURIComponent(item.id)}>Review life event</a>
          <button type="button" onClick={() => void save(item, "later")}>
            Later
          </button>
          <button type="button" onClick={() => void save(item, "dismiss")}>
            Dismiss
          </button>
        </>
      )}
    </aside>
  ) : null;
  return { panel, suggest };
}
