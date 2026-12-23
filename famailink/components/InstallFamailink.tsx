"use client";

import { useEffect, useRef, useState } from "react";
import { installState, isAppleMobile, promptForInstall, standaloneQuery } from "@/lib/install";

type Status = "idle" | "manual" | "pending" | "accepted" | "installed" | "dismissed" | "failed";

function Instructions() {
  const apple = isAppleMobile();
  const android = /android/i.test(navigator.userAgent);
  const [copy, setCopy] = useState("");
  // Never include the current path, invite token or sign-in parameters.
  const home = window.location.origin + "/";
  return <>
    {apple ? <ol>
      <li>Open Famailink in <strong>Safari</strong>.</li>
      <li>Tap <strong>Share</strong> (the square with an arrow). Look in the page menu if needed.</li>
      <li>Choose <strong>Add to Home Screen</strong>. If missing, scroll to <strong>Edit Actions</strong>.</li>
      <li>Turn on <strong>Open as Web App</strong> if shown, then tap <strong>Add</strong>.</li>
    </ol> : android ? <ol>
      <li>Open Famailink in <strong>Chrome</strong>.</li>
      <li>Tap the three dots and choose <strong>Install and create shortcut</strong> or <strong>Add to Home screen</strong>.</li>
      <li>Choose <strong>Install</strong> and confirm. If only a shortcut is offered, choose <strong>Create shortcut</strong>.</li>
    </ol> : <p>In Chrome or Edge, look for the install icon in the address bar or the install option in the browser menu.
      To install on a phone, open the link below in Chrome on Android or Safari on iPhone.</p>}
    <div className="install-address">
      <span>{home}</span>
      <button className="secondary-button" type="button" onClick={async () => {
        setCopy("Copying…");
        try {
          await navigator.clipboard.writeText(home);
          setCopy("Link copied.");
        } catch {
          setCopy("Select the address above to copy it manually.");
        }
      }}>Copy app link</button>
      <small role="status">{copy}</small>
    </div>
    <p>If your browser warns that the site or certificate is unsafe, stop and contact your family administrator.</p>
  </>;
}

export function InstallFamailink() {
  const [mode, setMode] = useState<ReturnType<typeof installState>>();
  const [status, setStatus] = useState<Status>("idle");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const display = window.matchMedia?.(standaloneQuery);
    const sync = () => {
      const current = installState();
      setMode(current);
      if (current === "installed") setStatus(s => s === "idle" ? s : "installed");
    };
    sync();
    window.addEventListener("beforeinstallprompt", sync);
    window.addEventListener("appinstalled", sync);
    display?.addEventListener?.("change", sync);
    // Registration prepares the app shell without requesting notification permission.
    // Some embedded browsers throw on access to serviceWorker itself.
    void Promise.resolve().then(() => navigator.serviceWorker?.register("/sw.js")).catch(() => {
      console.warn("Famailink service worker registration unavailable");
    });
    return () => {
      window.removeEventListener("beforeinstallprompt", sync);
      window.removeEventListener("appinstalled", sync);
      display?.removeEventListener?.("change", sync);
    };
  }, []);

  const open = status !== "idle";
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  async function install() {
    if (status === "pending") return;
    if (installState() !== "ready") {
      setStatus("manual");
      return;
    }
    setStatus("pending");
    try {
      const result = await promptForInstall();
      setStatus(s => s === "pending" ? result : s);
    } catch {
      setStatus(s => s === "pending" ? "failed" : s);
    } finally {
      setMode(installState());
    }
  }

  const manual = status === "manual" || status === "dismissed" || status === "failed";
  if (!mode || (mode === "installed" && !open)) return null;
  return <>
    <button type="button" className="secondary-button install-button" aria-haspopup="dialog" onClick={install}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
      </svg>
      Install Famailink
    </button>
    {open && <dialog className="install-dialog" ref={dialog} aria-labelledby="install-title" onClose={() => setStatus("idle")}>
      <h2 id="install-title">{status === "installed" ? "Famailink installed" : "Install Famailink"}</h2>
      <div role="status">
        {status === "pending" && "Confirm installation in your browser."}
        {status === "accepted" && "Installation accepted. Look for the Famailink icon when your browser finishes."}
        {status === "dismissed" && "Installation canceled. You can install later from the browser menu."}
        {status === "failed" && "The install prompt couldn’t open. Try the steps below."}
      </div>
      {manual && <Instructions />}
      {status !== "pending" && <p>For alerts, open the Famailink icon and sign in. Go to <strong>Share</strong> and
        tap <strong>Enable Alerts</strong> above the group list, then choose <strong>Allow</strong>.</p>}
      <div className="install-actions">
        <button className="secondary-button" type="button" onClick={() => dialog.current?.close()}>Close</button>
        {manual && mode === "ready" && <button className="primary-button" type="button" onClick={install}>Install now</button>}
      </div>
    </dialog>}
  </>;
}
