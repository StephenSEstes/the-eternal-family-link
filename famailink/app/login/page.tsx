"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { BrandMark } from "@/components/FamailinkChrome";
import { InstallFamailink } from "@/components/InstallFamailink";
import { loginDestination } from "@/lib/auth/landing";
import { hasPasskeyHint, runPasskeyAction } from "@/lib/auth/passkey-client";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [device, setDevice] = useState(false);
  const [usingKey, setUsingKey] = useState(false);
  const [manage, setManage] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const management = params.get("managePasskey")==="1";
    setManage(management);
    setDevice(!management && !!window.PublicKeyCredential && !!navigator.credentials
      && (hasPasskeyHint() || params.get("passkey")==="1"));
  }, []);

  async function signInWithPasskey() {
    setUsingKey(true);
    setError("");
    try {
      await runPasskeyAction("login");
      window.location.href = loginDestination(window.location.search);
    } catch {
      setError("Passkey sign-in wasn’t completed. Try again or use your username and password.");
    } finally {
      setUsingKey(false);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || usingKey) return;
    setError("");
    try {
      setBusy(true);
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      if (!response.ok) {
        setError(String(payload.error ?? "Login failed."));
        return;
      }
      window.location.href = manage && payload.passkeyPilot ? "/passkeys" : loginDestination(window.location.search);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Login failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="login-brand">
          <BrandMark />
          <span>
            <strong>Eternal Family Link</strong>
            <small>Famailink MVP</small>
          </span>
        </div>
        <h1 className="title">{manage ? "Confirm your password" : device ? "Welcome back" : "Local Sign In"}</h1>
        {device ? <div className="login-form">
          <button className="primary-button" disabled={busy || usingKey} onClick={signInWithPasskey}>
            {usingKey ? "Waiting for your device…" : "Sign in with a passkey"}
          </button>
          <p className="muted">Or sign in with your password</p>
        </div> : <p className="lead">
          Use your username and password to sign in to your Famailink tree and preferences.
        </p>}
        <form className="login-form" onSubmit={onSubmit}>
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
            <span className="field-label">Password</span>
            <input
              className="input"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <label className="scope-toggle">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(event) => setShowPassword(event.target.checked)}
            />
            Show password
          </label>
          <button className={device?"secondary-button":"primary-button"} type="submit" disabled={busy || usingKey}>
            {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>
        {error ? <p className="error-text" role="alert">{error}</p> : null}
        <p className="login-note">
          <Link href="/forgot-password">Forgot Password?</Link>
        </p>
        <InstallFamailink />
      </section>
    </main>
  );
}
