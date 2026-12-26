import { startAuthentication, startRegistration } from "@simplewebauthn/browser";

const hint = "famailink-passkey";
export function hasPasskeyHint() {
  try { return localStorage.getItem(hint) === "1"; }
  catch { return false; }
}

async function send(action: string, credential?: unknown, secret?:string) {
  const response = await fetch("/api/auth/passkey", {
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action,credential,secret}),
    referrerPolicy:"no-referrer",
  });
  const data = await response.json().catch(()=>null);
  if (!response.ok || !(data?.options || data?.ok)) throw new Error(data?.error || "restart");
  return action==="first-check"?data:data.options;
}

export function checkInvitation(secret:string) {
  return send("first-check",undefined,secret);
}

export async function runPasskeyAction(action: "login" | "enroll" | "remove" | "first",secret?:string) {
  if (action==="remove") {
    await send(action);
  } else {
    const optionsJSON = await send(action+"-options",undefined,secret);
    const credential = action==="login"
      ? await startAuthentication({optionsJSON})
      : await startRegistration({optionsJSON});
    await send(action,credential,secret);
  }
  try {
    if (action==="remove") localStorage.removeItem(hint);
    else localStorage.setItem(hint,"1");
  } catch { /* The hint only controls the shortcut, never authorization. */ }
}
