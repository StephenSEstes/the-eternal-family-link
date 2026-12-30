"use client";
import Link from "next/link";

import { useEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/FamailinkChrome";
import { checkInvitation, runPasskeyAction } from "@/lib/auth/passkey-client";

const messages={
  checking:["Opening your invitation","Checking your link…"],
  unavailable:["Invitation unavailable","Open the original email on your phone. If the link still doesn’t work, ask the sender for a new invitation."],
  expired:["This link has expired","Ask the sender for a new invitation. You can close this page."],
  used:["Invitation already used","If you set up your passkey, sign in to continue. If you didn’t, call the sender right away."],
  unsupported:["Try another device","Open the original email in a recent browser on a phone or computer you control."],
  ready:["Welcome","Set up a passkey to sign in with your face, fingerprint or device PIN. Use a device you control."],
  busy:["Confirm on your device","Follow the prompts to save your Famailink passkey."],
  retry:["Setup wasn’t confirmed","Try again while your link is valid. If your device saved a passkey, you can also try signing in."],
  saved:["Your passkey is ready","You can now sign in with your passkey. You and the sender will each get a confirmation email."],
};
type Step=keyof typeof messages;
function failure(error:unknown):Step{
  const reason=error instanceof Error ? error.message : "";
  return reason==="used" || reason==="expired" || reason==="unavailable" ? reason : "retry";
}

export function FirstPasskey(){
  const token=useRef("");
  const [step,setStep]=useState<Step>("checking");
  const [names,setNames]=useState({firstName:"",coordinator:"the sender"});
  useEffect(()=>{
    let active=true;
    if(location.hash){
      token.current=location.hash.slice(1);
      history.replaceState(history.state,"",location.pathname);
    }
    if(!/^[\w-]{43}$/.test(token.current)){setStep("unavailable");return;}
    checkInvitation(token.current).then(data=>{
      if(active){
        setNames({firstName:data.firstName,coordinator:data.coordinator});
        setStep(window.PublicKeyCredential && navigator.credentials?"ready":"unsupported");
      }
    }).catch(error=>{if(active){const next=failure(error);setStep(next==="retry"?"unavailable":next);}});
    return ()=>{active=false;};
  },[]);
  async function register(){
    setStep("busy");
    try{
      await runPasskeyAction("first",token.current);
      token.current="";
      setStep("saved");
    }catch(error){setStep(failure(error));}
  }
  const [title,message]=messages[step];
  return <main className="login-shell"><section className="login-card">
    <div className="login-brand"><BrandMark/><strong>Famailink</strong></div>
    <div className="login-form" aria-live="polite">
      <h1 className="title">{step==="ready" ? `Welcome, ${names.firstName}!` : title}</h1><p>{message.replace("the sender",names.coordinator)}</p>
      {(step==="ready" || step==="retry") && <>
        <button className="primary-button" onClick={register}>{step==="ready"?"Set up my passkey":"Try again"}</button>
        <small>Your biometric information stays on your device. We’ll email you and {names.coordinator} when setup is complete.</small>
      </>}
      {step==="saved" && <><p>To message {names.coordinator}, open Share, tap New conversation, find {names.coordinator} and tap Send when you’re ready.</p>
        <Link className="primary-button" href="/?tour=welcome">Go to Home</Link>
        <Link className="secondary-button" href="/conversations">Open Share</Link>
        <a className="secondary-button" href="/administration?section=tutorials">Tutorial mode</a></>}
      {(step==="used" || step==="retry" || step==="unsupported") &&
        <a className="secondary-button" href="/login?passkey=1">Go to sign-in</a>}
    </div>
  </section></main>;
}
