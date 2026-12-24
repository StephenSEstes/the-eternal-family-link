"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ActionFeedback } from "@/components/ActionFeedback";
import { InstallFamailink } from "@/components/InstallFamailink";
import { isAppleMobile, isStandalone } from "@/lib/install";

type PushSupportResponse = {
  supported?: boolean;
  publicKey?: string;
};

type ControlState = "loading" | "ready" | "enabled" | "unsupported" | "install_required" | "blocked" | "error";

function normalize(value?: unknown) {
  return String(value ?? "").trim();
}

function deviceLabelFromUserAgent() {
  const userAgent = typeof navigator === "undefined" ? "" : navigator.userAgent.toLowerCase();
  if (userAgent.includes("iphone")) return "iPhone";
  if (userAgent.includes("ipad")) return "iPad";
  if (userAgent.includes("android")) return "Android device";
  return "This device";
}

function base64UrlToUint8Array(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index);
  }
  return output;
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    throw new Error("service_worker_not_supported");
  }
  return navigator.serviceWorker.register("/sw.js");
}

export function PushNotificationsControl() {
  const [state, setState] = useState<ControlState>("loading");
  const [message, setMessage] = useState("Checking notification support...");
  const [busy, setBusy] = useState(false);
  const [publicKey, setPublicKey] = useState("");
  const [failedAction, setFailedAction] = useState<"enable" | "disable" | null>(null);
  const [pendingMessage, setPendingMessage] = useState("");
  const [preview, setPreview] = useState<boolean | null>(null);
  const [feedback,setFeedback] = useState("");
  const [preferenceError,setPreferenceError] = useState("");
  useEffect(()=>{
    if (state!=="enabled" || !("caches" in window)) return;
    void caches.open("famailink-alerts").then(cache=>cache.match("/hide-share-previews"))
      .then(hidden=>setPreview(!hidden)).catch(()=>setPreferenceError("Couldn’t check device preview settings."));
  },[state]);
  async function updateDevice(show?:boolean) {
    if (actionLock.current) return;
    actionLock.current=true;
    setBusy(true); setPreferenceError(""); setFeedback("");
    setPendingMessage(show===undefined?"Sending test notification…":"Saving preview setting…");
    try {
      if (show===undefined) {
        const worker=await registerServiceWorker();
        const subscription=await worker.pushManager.getSubscription();
        if (!subscription) throw Error();
        const response=await fetch("/api/push/test",{method:"POST",headers:{"content-type":"application/json"},
          body:JSON.stringify({endpoint:subscription.endpoint})});
        if (!response.ok) throw Error();
        setFeedback("Test accepted by the push service. Check this device for the notification.");
      } else {
        const cache=await caches.open("famailink-alerts");
        if (show) await cache.delete("/hide-share-previews");
        else await cache.put("/hide-share-previews",new Response("hidden"));
        setPreview(show);
        setFeedback(show?"Message previews are on.":"Future alerts will hide names and messages.");
      }
    } catch {
      setPreferenceError(show===undefined?"Couldn’t send the test. Check alerts and try again.":"Couldn’t save previews. Try again.");
    } finally { setBusy(false); setPendingMessage(""); actionLock.current=false; }
  }
  const actionLock = useRef(false);

  const refreshState = useCallback(async () => {
    if (typeof window === "undefined") return;
    if (isAppleMobile() && !isStandalone()) {
      setState("install_required");
      setMessage("To receive alerts, install Famailink from Safari and open it from your Home Screen.");
      return;
    }
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      setState("unsupported");
      setMessage("This browser does not support web push notifications.");
      return;
    }

    try {
      const supportResponse = await fetch("/api/push/public-key", { cache: "no-store" });
      const supportBody = (await supportResponse.json().catch(() => null)) as PushSupportResponse | null;
      const nextPublicKey = normalize(supportBody?.publicKey);
      if (!supportResponse.ok || !supportBody?.supported || !nextPublicKey) {
        setPublicKey("");
        setState("unsupported");
        setMessage("Notifications are not configured on the server yet.");
        return;
      }

      setPublicKey(nextPublicKey);

      if (Notification.permission === "denied") {
        setState("blocked");
        setMessage("Notifications are blocked for this app in browser settings.");
        return;
      }

      const registration = await registerServiceWorker();
      const existingSubscription = await registration.pushManager.getSubscription();
      if (existingSubscription) {
        const response = await fetch("/api/push/subscriptions", { cache: "no-store" });
        if (!response.ok) throw new Error("Could not verify alerts for this account. Please try again.");
        const body = await response.json() as { subscriptions?: { endpoint: string }[] };
        const registered = body.subscriptions?.some((item) => item.endpoint === existingSubscription.endpoint);
        setState(registered ? "enabled" : "ready");
        setMessage(registered ? "Notifications are on for this device." : "Enable alerts to connect this device to your current account.");
        return;
      }

      setState("ready");
      setMessage("Get alerts for new Group messages and comments on this device.");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "Unable to check notification support.");
    }
  }, []);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  async function enableNotifications() {
    if (actionLock.current) return;
    actionLock.current = true;
    setFailedAction(null);
    setBusy(true);
    setPendingMessage("Enabling alerts… Check for a browser permission prompt.");
    try {
      if (!publicKey) {
        throw new Error("Notifications are not configured on the server yet.");
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "blocked" : "ready");
        setMessage(permission === "denied" ? "Notifications are blocked for this app in browser settings." : "Notification permission was not granted.");
        return;
      }

      const registration = await registerServiceWorker();
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlToUint8Array(publicKey),
        });
      }

      const json = subscription.toJSON();
      const saveResponse = await fetch("/api/push/subscriptions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          endpoint: normalize(subscription.endpoint),
          keys: {
            p256dh: normalize(json.keys?.p256dh),
            auth: normalize(json.keys?.auth),
          },
          deviceLabel: deviceLabelFromUserAgent(),
          userAgent: typeof navigator === "undefined" ? "" : navigator.userAgent,
        }),
      });
      const saveBody = (await saveResponse.json().catch(() => null)) as { error?: string } | null;
      if (!saveResponse.ok) {
        throw new Error(normalize(saveBody?.error) || "Failed to save the push subscription.");
      }

      setState("enabled");
      setMessage("Notifications are on for this device.");
    } catch (error) {
      setFailedAction("enable");
      setState("error");
      setMessage(error instanceof Error ? error.message : "Unable to enable notifications.");
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  async function disableNotifications() {
    if (actionLock.current) return;
    actionLock.current = true;
    setFailedAction(null);
    setBusy(true);
    setPendingMessage("Turning off alerts…");
    try {
      const registration = await registerServiceWorker();
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        const response = await fetch("/api/push/subscriptions", {
          method: "DELETE",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ endpoint: normalize(subscription.endpoint) }),
        });
        if (!response.ok) throw new Error("Could not turn off alerts on the server. Please try Turn Off Alerts again.");
        const removed = await subscription.unsubscribe();
        if (!removed && await registration.pushManager.getSubscription()) {
          throw new Error("Alerts were removed from your account, but this browser could not finish turning them off. Please try Turn Off Alerts again.");
        }
      }
      setState("ready");
      setMessage("Notifications are off for this device.");
    } catch (error) {
      setFailedAction("disable");
      setState("error");
      setMessage(error instanceof Error ? error.message : "Unable to disable notifications.");
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  const canEnable = state === "ready" || (state === "error" && failedAction !== "disable");
  const canDisable = state === "enabled" || failedAction === "disable";
  const buttonLabel = canDisable ? "Turn Off Alerts" : "Enable Alerts";

  return (
    <div className="conversation-push-card">
      <div className="conversation-push-copy">
        <strong>Notifications</strong>
        <p className="conversation-meta">Get alerts for new Group messages and comments on this device.</p>
        <ActionFeedback pending={busy ? pendingMessage : state === "loading" ? message : ""} message={message} error={state === "error"} />
      </div>
      <div className="conversation-push-actions">
        {state === "install_required" ? <InstallFamailink /> : <button
          className="secondary-button"
          type="button"
          disabled={busy || (!canEnable && !canDisable)}
          onClick={() => {
            if (canDisable) {
              void disableNotifications();
              return;
            }
            void enableNotifications();
          }}
        >
          {busy ? "Working..." : buttonLabel}
        </button>}
        {state==="enabled" && <>
          <button type="button" className="secondary-button" disabled={busy} onClick={()=>void updateDevice()}>Send test notification</button>
          {preview!==null && <label><input type="checkbox" checked={preview} disabled={busy}
            onChange={e=>void updateDevice(e.target.checked)} />Show message previews on this device</label>}
          {!busy && (feedback || preferenceError) && <ActionFeedback message={preferenceError || feedback} error={!!preferenceError} />}
        </>}
      </div>
    </div>
  );
}
