"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/FamailinkChrome";
import type { InvitePresentation } from "@/lib/invite/types";

type InviteAcceptClientProps = {
  token: string;
  initialInvite: InvitePresentation;
  pilot?: boolean;
};

function formatExpiry(value: string) {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return value;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(parsed));
}

export function InviteAcceptClient({ token, initialInvite, pilot }: InviteAcceptClientProps) {
  const [invite, setInvite] = useState(initialInvite);
  const [username, setUsername] = useState(initialInvite.localUsername);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const inviteHeadline = useMemo(() => {
    if (invite.status === "accepted") return "Invite Already Used";
    if (invite.status === "expired") return "Invite Expired";
    if (invite.status === "revoked") return "Invite Not Available";
    return pilot ? "Welcome to Famailink" : "Activate Famailink Access";
  }, [invite.status,pilot]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!invite.requiresExistingLogin && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/invite/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "accept_local",
          username,
          password,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        invite?: InvitePresentation;
        redirectPath?: string;
      };
      if (!response.ok || !payload.ok || !payload.redirectPath) {
        setError(String(payload.message ?? `Invite acceptance failed (${response.status}).`));
        if (payload.invite) setInvite(payload.invite);
        return;
      }
      if (payload.invite) setInvite(payload.invite);
      window.location.replace(payload.redirectPath);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Invite acceptance failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="login-card invite-accept-card">
      <div className="login-brand">
        <BrandMark />
        <span>
          <strong>The Eternal Family Link</strong>
          <small>Famailink Invite</small>
        </span>
      </div>

      <h1 className="title">{inviteHeadline}</h1>

      {invite.status === "pending" ? (
        <>
          <p className="lead">
            This invite is for <strong>{invite.personDisplayName}</strong>. {invite.requiresExistingLogin
              ? pilot ? "Enter your password for The Eternal Family Link once. Then you can set up a passkey for future visits." : "Enter your existing local username and password to approve Famailink access. Your password and other app access will not change."
              : "Choose a username and password to activate Famailink access."}
          </p>

          <div className="invite-summary-list">
            <div className="invite-summary-row">
              <span>Invite Email</span>
              <strong>{invite.inviteEmail}</strong>
            </div>
            <div className="invite-summary-row">
              <span>Expires</span>
              <strong>{formatExpiry(invite.expiresAt)}</strong>
            </div>
          </div>

          <Link className="secondary-button" href="/login" replace>This isn’t me</Link>
          <form className="login-form invite-accept-form" onSubmit={onSubmit}>
            <label className="field">
              <span className="field-label">Username</span>
              <input
                className="input"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">{invite.requiresExistingLogin ? "Existing Password" : "Choose Password"}</span>
              <input
                className="input"
                type="password"
                autoComplete={invite.requiresExistingLogin ? "current-password" : "new-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {!invite.requiresExistingLogin ? <label className="field">
              <span className="field-label">Confirm Password</span>
              <input
                className="input"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </label> : null}
            <button className="primary-button" type="submit" disabled={busy}>
              {busy ? "Activating..." : pilot ? "Continue" : "Activate And Open Famailink"}
            </button>
          </form>

          {pilot && invite.requiresExistingLogin ? (
            <details className="login-note">
              <summary>Forgot your password?</summary>
              <p>Reset it in The Eternal Family Link using the email above. Then return to this invitation with your new password.</p>
              <a href="https://the-eternal-family-link.vercel.app/forgot-password" target="_blank" rel="noopener noreferrer">Reset password in a new tab</a>
            </details>
          ) : <div className="invite-access-list">
            <h2>Included Access</h2>
            <p className="muted" style={{ margin: "8px 0 0" }}>
              This invite activates your Famailink login. After sign-in, Famailink uses the relationships already linked
              to your profile for tree, sharing, and subscription defaults.
            </p>
          </div>}
        </>
      ) : invite.status === "accepted" ? (
        <>
          <p className="lead">
            This invite has already been accepted for <strong>{invite.personDisplayName}</strong>.
          </p>
          <div className="invite-summary-list">
            {invite.localUsername && <div className="invite-summary-row">
              <span>Username</span>
              <strong>{invite.localUsername}</strong>
            </div>}
            <div className="invite-summary-row">
              <span>Accepted</span>
              <strong>{invite.acceptedAt ? formatExpiry(invite.acceptedAt) : "Already accepted"}</strong>
            </div>
          </div>
          <div className="invite-action-row">
            <Link className="primary-button" href="/login">
              Sign In
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="lead">
            This invitation is no longer active. Ask a family member to send a new invitation.
          </p>
          <div className="invite-summary-list">
            <div className="invite-summary-row">
              <span>Status</span>
              <strong>{invite.status}</strong>
            </div>
            <div className="invite-summary-row">
              <span>Invite Email</span>
              <strong>{invite.inviteEmail}</strong>
            </div>
          </div>
          <div className="invite-action-row">
            <Link className="secondary-button" href="/login">
              Go To Sign In
            </Link>
          </div>
        </>
      )}

      {error ? <p className="error-text">{error}</p> : null}
    </section>
  );
}
