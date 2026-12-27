"use client";

import { useEffect, useState } from "react";
import { BrandMark } from "@/components/FamailinkChrome";
import { runPasskeyAction } from "@/lib/auth/passkey-client";

type Props={username:string;welcome:boolean;recent:boolean;unavailable:boolean;registered:boolean};

export function PasskeySetup({username,welcome,recent,unavailable,registered}:Props) {
  const [supported,setSupported]=useState<boolean|null>(null);
  const [busy,setBusy]=useState(false);
  const [confirm,setConfirm]=useState(false);
  const [verify,setVerify]=useState(!recent);
  const [error,setError]=useState("");
  const [result,setResult]=useState("");
  useEffect(()=>setSupported(window.isSecureContext && !!window.PublicKeyCredential && !!navigator.credentials),[]);
  const next=welcome?"/?tour=welcome":"/administration";

  async function update() {
    if (busy) return;
    if (registered&&!confirm) {setConfirm(true);return;}
    setBusy(true);
    setError("");
    try {
      await runPasskeyAction(registered?"remove":"enroll");
      setResult(registered?"Passkey removed":"Passkey ready");
    } catch (e) {
      if (e instanceof Error && e.message==="reauthenticate") setVerify(true);
      else setError(registered?"Removal could not be confirmed. Refresh to check its status.":"Setup wasn’t confirmed. You can try again or keep using your password.");
    } finally {setBusy(false);}
  }

  return <main className="login-shell"><section className="login-card">
    <div className="login-brand"><BrandMark /><strong>Famailink</strong></div>
    <p className="eyebrow">Signed in as {username}</p>
    <h1 className="title">{result || (registered?"Manage your passkey":"Make sign-in easier")}</h1>
    <div className="login-form">
      {result ? <p role="status">{registered?"Use your password next time. You can delete the saved passkey from your device’s password manager.":"Next time, choose Sign in with a passkey. Your password still works."}</p>
        : unavailable ? <p>Passkeys are temporarily unavailable. You can still use your password.</p>
        : verify ? <><p>To change your passkey, confirm your password again.</p><a className="primary-button" href="/login?managePasskey=1">Confirm password</a></>
        : !registered && !supported ? <p role="status">{supported===null?"Checking device support…":"This browser cannot create a passkey. You can continue with your password."}</p>
        : <>
          <p>{registered ? (confirm?"Removing the passkey will end sign-ins using it. Your password will continue to work.":"You have a passkey for Famailink. To switch to another one, remove this one first.") : "Use your face, fingerprint or device PIN next time. Your device keeps your biometric information private."}</p>
          {!registered && <small>Only set this up on a device or password manager you control. You can also do this later in Settings.</small>}
          <button className={registered?"secondary-button":"primary-button"} disabled={busy} onClick={update}>
            {busy?"Please wait…":registered?(confirm?"Confirm removal":"Remove passkey"):"Set up a passkey"}
          </button>
          {confirm && <button className="secondary-button" disabled={busy} onClick={()=>setConfirm(false)}>Cancel</button>}
        </>}
      {error&&<p className="error-text" role="alert">{error}</p>}
      <button className={result?"primary-button":"secondary-button"} disabled={busy} onClick={()=>window.location.replace(next)}>
        {welcome?(result?"Continue to Famailink":"Continue without setup"):"Back to Settings"}
      </button>
    </div>
  </section></main>;
}
