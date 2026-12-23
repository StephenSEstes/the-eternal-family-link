"use client";

import { useRef, useState, type FormEvent } from "react";
import { ActionFeedback } from "./ActionFeedback";
import { categories, messageLimit, type Draft, type Suggestions as Page } from "@/lib/suggestions";

export function Suggestions() {
  const [kind, setKind] = useState<Draft["kind"]>("idea");
  const [message, setMessage] = useState("");
  const [page, setPage] = useState<Page | null>(null);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const draftId = useRef("");
  const busy = useRef(false);
  const historyButton = useRef<HTMLButtonElement>(null);

  function edit() {
    draftId.current = "";
    setNotice("");
    setError("");
  }

  async function request(send: boolean, before = "") {
    if (busy.current) return;
    busy.current = true;
    setPending(send ? "Sending your suggestion…" : "Loading submissions…");
    if (!send && page) historyButton.current?.focus();
    setNotice("");
    setError("");
    try {
      if (send && !draftId.current) draftId.current = crypto.randomUUID();
      const response = await fetch("/api/suggestions" + (before ? "?before=" + encodeURIComponent(before) : ""),
        send ? {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: draftId.current, kind, message: message.trim() }),
        } : { cache: "no-store" });
      if (response.status === 401 || response.status === 403) {
        setPage(null);
        setError("Access unavailable. Please sign in again.");
        return;
      }
      if (send && response.status === 409) {
        draftId.current = "";
        setError("This submission couldn’t be confirmed. Check your submissions before sending again.");
        return;
      }
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (send) {
        if (!data.ok) throw new Error();
        draftId.current = "";
        setMessage("");
        setPage(null);
        setNotice("Thanks! Your suggestion was saved for Famailink administrators.");
      } else {
        setPage(data);
      }
    } catch {
      setError(send ? "Couldn’t confirm delivery. Your draft is still here. Try sending again."
        : "Couldn’t load submissions. Please try again.");
    } finally {
      busy.current = false;
      setPending("");
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (message.trim()) void request(true);
  }

  return <section className="suggestions" aria-labelledby="suggest-title">
    <h2 id="suggest-title">What would you like to see?</h2>
    <p id="suggest-audience">Only you and Famailink administrators can see your name and suggestion.</p>
    <form onSubmit={submit}>
      <fieldset disabled={!!pending}>
        <legend className="field-label">Suggestion type</legend>
        {(["idea", "improvement"] as const).map(value => <label key={value}>
          <input type="radio" name="kind" value={value} checked={kind === value}
            onChange={() => { edit(); setKind(value); }} /> {categories[value]}
        </label>)}
      </fieldset>
      <label className="field">
        <span className="field-label">Your suggestion</span>
        <textarea className="input" rows={4} required maxLength={messageLimit} disabled={!!pending}
          aria-describedby="suggest-audience" value={message}
          onChange={event => { edit(); setMessage(event.target.value); }} />
      </label>
      <div className="suggest-actions">
        <button className="primary-button" type="submit" disabled={!!pending || !message.trim()}>Send suggestion</button>
        <span className="muted">{message.length} / {messageLimit}</span>
      </div>
    </form>
    <ActionFeedback pending={pending} error={!!error} message={error || notice} />
    <button ref={historyButton} type="button" className="secondary-button" disabled={!!pending} aria-expanded={!!page}
      onClick={() => { if (page) { setPage(null); setError(""); } else void request(false); }}>
      {page ? "Hide submissions" : "View submissions"}
    </button>
    {page && <div className="suggest-history">
      <h3>{page.admin ? "All submissions" : "Your submissions"}</h3>
      {!page.items.length && <p>No suggestions yet.</p>}
      {page.items.map(item => <article key={item.id}>
        <strong>{categories[item.kind]} · {item.author}</strong>{" "}
        <time className="muted" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
        <p>{item.message}</p>
      </article>)}
      <div className="suggest-actions">
        <button type="button" className="secondary-button" disabled={!!pending} onClick={() => request(false)}>Show latest</button>
        {page.next && <button type="button" className="secondary-button" disabled={!!pending}
          onClick={() => request(false, page.next!)}>Older submissions</button>}
      </div>
    </div>}
  </section>;
}
