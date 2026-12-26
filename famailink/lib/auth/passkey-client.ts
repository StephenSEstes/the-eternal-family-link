import { startAuthentication, startRegistration } from "@simplewebauthn/browser";

const hint = "famailink-passkey";
export function hasPasskeyHint() {
  try { return localStorage.getItem(hint) === "1"; }
  catch { return false; }
}

async function send(action: string, credential?: unknown) {
  const response = await fetch("/api/auth/passkey", {
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action,credential}),
  });
  const data = await response.json().catch(()=>null);
  if (!response.ok || !(data?.options || data?.ok)) throw new Error(data?.error || "restart");
  return data.options;
}

export async function runPasskeyAction(action: "login" | "enroll" | "remove") {
  if (action==="remove") {
    await send(action);
  } else {
    const optionsJSON = await send(action+"-options");
    const credential = action==="login"
      ? await startAuthentication({optionsJSON})
      : await startRegistration({optionsJSON});
    await send(action,credential);
  }
  try {
    if (action==="remove") localStorage.removeItem(hint);
    else localStorage.setItem(hint,"1");
  } catch { /* The hint only controls the shortcut, never authorization. */ }
}
