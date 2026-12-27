"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ActionFeedback } from "@/components/ActionFeedback";
import { FamailinkChrome } from "@/components/FamailinkChrome";
import { Sharing } from "./Sharing";
import type { AccessCatalogPayload, AccessPreview, AccessRecomputeStatus } from "@/lib/access/types";
import { LINEAGE_LABELS, RELATIONSHIP_LABELS, type RelationshipHit } from "@/lib/model/relationships";
type SessionInfo = {
  username: string;
  personId: string;
};
async function fetchJson(url: string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
    credentials: "same-origin",
  });
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    throw new Error(String(payload.error ?? `Request failed: ${response.status}`));
  }
  return payload;
}

function renderRelationshipHit(hit: RelationshipHit) {
  const sideLabel = hit.lineageSides.map((lineageSide) => LINEAGE_LABELS[lineageSide]).join(" / ");
  return `${RELATIONSHIP_LABELS[hit.category]}${sideLabel === LINEAGE_LABELS.not_applicable ? "" : ` - ${sideLabel}`}`;
}

function RelationshipList({ hits }: { hits: RelationshipHit[] }) {
  if (!hits.length) {
    return <p className="empty-state">No supported relationship hit.</p>;
  }

  return (
    <div className="chip-wrap">
      {hits.map((hit) => (
        <span key={`${hit.category}:${hit.lineageSides.join("-")}`} className="badge side">
          {renderRelationshipHit(hit)}
        </span>
      ))}
    </div>
  );
}

export function AccessPreferencesClient({ session }: { session: SessionInfo }) {
  const [catalog, setCatalog] = useState<AccessCatalogPayload | null>(null);
  const [previewTarget, setPreviewTarget] = useState("");
  const [preview, setPreview] = useState<AccessPreview | null>(null);
  const [recomputeStatus, setRecomputeStatus] = useState<AccessRecomputeStatus | null>(null);
  const [loadVersion, setLoadVersion] = useState(0);
  const [busy, setBusy] = useState(true);
  const actionLock = useRef(true);
  const [pendingAction, setPendingAction] = useState("Loading preferences...");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let isActive = true;

    void (async () => {
      actionLock.current = true;
      setPendingAction("Loading preferences...");
      setBusy(true);
      setError("");
      try {
        const [catalogPayload,statusPayload]=await Promise.all([fetchJson("/api/access/catalog"),fetchJson("/api/access/recompute/status")]);
        if(!isActive)return;
        const nextCatalog=catalogPayload as AccessCatalogPayload;
        setCatalog(nextCatalog);
        setRecomputeStatus((statusPayload.status as AccessRecomputeStatus | undefined) ?? null);
        setPreviewTarget((current) => current || nextCatalog.people[0]?.personId || "");
      } catch (loadError) {
        if (isActive) {
          setError(loadError instanceof Error ? loadError.message : "Failed to load preferences.");
        }
      } finally {
        if (isActive) {
          actionLock.current = false;
          setBusy(false);
        }
      }
    })();

    return () => {
      isActive = false;
    };
  }, [loadVersion]);

  async function runPreview() {
    if (actionLock.current) return;
    if (!previewTarget.trim()) {
      setError("Choose a family member first.");
      return;
    }

    actionLock.current = true;
    setPendingAction("Checking access...");
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const payload = await fetchJson("/api/access/preview", {
        method: "POST",
        body: JSON.stringify({ targetPersonId: previewTarget }),
      });
      setPreview((payload.preview as AccessPreview | undefined) ?? null);
      setMessage("Access preview ready.");
    } catch (previewError) {
      setError(previewError instanceof Error ? previewError.message : "Preview failed.");
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  async function runRecompute() {
    if (actionLock.current) return;
    actionLock.current = true;
    setPendingAction("Applying access rules...");
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fetchJson("/api/access/recompute", {
        method: "POST",
        body: JSON.stringify({ reason: "manual" }),
      });
      setMessage("Recompute completed.");
      setLoadVersion((current) => current + 1);
    } catch (recomputeError) {
      setError(recomputeError instanceof Error ? recomputeError.message : "Recompute failed.");
      actionLock.current = false;
      setBusy(false);
    }
  }

  return (
    <main className="shell">
      <FamailinkChrome active="administration" username={session.username} personId={session.personId} />
      <header className="masthead">
        <div>
          <p className="eyebrow">Administration</p>
          <h1 className="title">Full Preferences</h1>
          <p className="lead">
            Use this page to control update subscriptions and profile sharing by relationship without changing who
            appears in your tree.
          </p>
          <p className="muted">
            Signed in as <strong>{session.username}</strong> on <code>{session.personId}</code>.
          </p>
        </div>
        <div className="masthead-actions">
          <Link className="secondary-button" href="/administration?section=access">
            Access &amp; Sharing
          </Link>
          <Link className="secondary-button" href="/rules-tree">
            Rules Tree
          </Link>
          <button
            className="secondary-button"
            type="button"
            onClick={() => setLoadVersion((current) => current + 1)}
            disabled={busy}
          >
            Reload
          </button>
          <button className="secondary-button" type="button" onClick={() => (window.location.href = "/api/auth/logout")}>
            Sign out
          </button>
        </div>
      </header>

      <ActionFeedback floating pending={busy ? pendingAction : ""} message={error || message} error={Boolean(error)} />

      <div className="fl-settings"><Sharing key={loadVersion} view="table"/></div>
      <section className="preferences-grid">
        <section className="panel">
          <div className="section-head">
            <div>
              <h2>Recompute Status</h2>
              <p className="muted">
                Saving now applies automatically, but you can still run a full recompute to refresh every saved
                subscription and sharing row for this signed-in viewer.
              </p>
            </div>
            <div className="row-actions">
              <button className="secondary-button" type="button" onClick={() => setLoadVersion((current) => current + 1)} disabled={busy}>
                Refresh Status
              </button>
              <button className="primary-button" type="button" onClick={() => void runRecompute()} disabled={busy}>
                Run Recompute
              </button>
            </div>
          </div>

          <div className="preview-grid">
            <article className="stat-card">
              <p className="stat-label">Latest Job</p>
              <p className="stat-value">{recomputeStatus?.latestJob?.status ?? "Not Run"}</p>
              <p className="muted">{recomputeStatus?.latestJob?.requestedAt || "No recompute job recorded yet."}</p>
            </article>
            <article className="stat-card">
              <p className="stat-label">Latest Run</p>
              <p className="stat-value">{recomputeStatus?.latestRun?.status ?? "Not Run"}</p>
              <p className="muted">{recomputeStatus?.latestRun?.completedAt || "No recompute run completed yet."}</p>
            </article>
            <article className="stat-card">
              <p className="stat-label">Processed Targets</p>
              <p className="stat-value">{recomputeStatus?.latestRun?.processedCount ?? 0}</p>
              <p className="muted">Changed targets: {recomputeStatus?.latestRun?.changedCount ?? 0}</p>
            </article>
            <article className="stat-card">
              <p className="stat-label">Latest Map Version</p>
              <p className="stat-value recompute-version">
                {recomputeStatus?.summary?.mapVersion ? recomputeStatus.summary.mapVersion.slice(0, 12) : "None"}
              </p>
              <p className="muted">{recomputeStatus?.summary?.lastComputedAt || "No derived map written yet."}</p>
            </article>
          </div>

          {recomputeStatus?.summary ? (
            <div className="summary-strip recompute-summary">
              <div className="stat-grid">
                <article className="stat-card">
                  <p className="stat-label">Visibility Rows</p>
                  <p className="stat-value">{recomputeStatus.summary.visibilityRowCount}</p>
                </article>
                <article className="stat-card">
                  <p className="stat-label">Subscription Rows</p>
                  <p className="stat-value">{recomputeStatus.summary.subscriptionRowCount}</p>
                </article>
                <article className="stat-card">
                  <p className="stat-label">Subscribed</p>
                  <p className="stat-value">{recomputeStatus.summary.subscribedCount}</p>
                </article>
                <article className="stat-card">
                  <p className="stat-label">Shared Content</p>
                  <p className="stat-value">{recomputeStatus.summary.sharedCount}</p>
                </article>
                <article className="stat-card">
                  <p className="stat-label">Tree only</p>
                  <p className="stat-value">{recomputeStatus.summary.placeholderOnlyCount}</p>
                </article>
              </div>
            </div>
          ) : (
            <p className="empty-state">No persisted derived map has been written yet.</p>
          )}
        </section>

        <section className="panel preview-panel">
          <div className="section-head">
            <div>
              <h2>Preview One Relative</h2>
              <p className="muted">
                Preview shows how one relative is treated by the current relationship, subscription, and sharing rules.
              </p>
            </div>
            <div className="row-actions">
              <select className="input" value={previewTarget} onChange={(event) => setPreviewTarget(event.target.value)}>
                <option value="">Choose family member</option>
                {catalog?.people.map((person) => (
                  <option key={person.personId} value={person.personId}>
                    {person.displayName}
                  </option>
                ))}
              </select>
              <button className="primary-button" type="button" onClick={() => void runPreview()} disabled={busy}>
                Preview
              </button>
            </div>
          </div>

          {preview ? (
            <div className="preview-grid">
              <article className="stat-card">
                <p className="stat-label">Target Person</p>
                <p className="stat-value">{preview.targetDisplayName}</p>
                <p className="catalog-id">{preview.targetPersonId}</p>
              </article>
              <article className="stat-card">
                <p className="stat-label">Tree Visibility</p>
                <p className="stat-value">{preview.tree.visibleByNameAndRelationship ? "Visible" : "Hidden"}</p>
                <p className="muted">Source: {preview.tree.source}</p>
              </article>
              <article className="stat-card">
                <p className="stat-label">Subscription</p>
                <p className="stat-value">{preview.subscription.isSubscribed ? "Subscribed" : "Not Subscribed"}</p>
                <p className="muted">Source: {preview.subscription.source}</p>
              </article>
              <article className="stat-card">
                <p className="stat-label">Content Visibility</p>
                <p className="stat-value">
                  {preview.sharing.placeholderOnly ? "Tree only" : preview.sharing.anyShared ? "Shared" : "No Content"}
                </p>
                <p className="muted">Placeholder only: {preview.sharing.placeholderOnly ? "Yes" : "No"}</p>
              </article>

              <article className="panel inset-panel">
                <h3>Viewer to Target</h3>
                <RelationshipList hits={preview.viewerToTargetRelationships} />
              </article>
              <article className="panel inset-panel">
                <h3>Target to Viewer</h3>
                <RelationshipList hits={preview.targetToViewerRelationships} />
              </article>

              <article className="panel inset-panel scope-results">
                <h3>Sharing Scope Results</h3>
                <div className="scope-results-grid">
                  {(Object.entries(preview.sharing.scopes) as Array<[string, { allowed: boolean; source: string }]>).map(
                    ([scope, result]) => (
                      <div key={scope} className="scope-result-card">
                        <p className="scope-name">{scope}</p>
                        <p className="scope-value">{result.allowed ? "Visible" : "Hidden"}</p>
                        <p className="muted">{result.source}</p>
                      </div>
                    ),
                  )}
                </div>
              </article>
            </div>
          ) : (
            <p className="empty-state">Choose a supported family member and run preview.</p>
          )}
        </section>
      </section>
    </main>
  );
}
