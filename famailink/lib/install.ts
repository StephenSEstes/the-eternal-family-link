type Choice = { outcome: "accepted" | "dismissed" };
type InstallPrompt = Event & {
  prompt: () => Promise<Choice | void>;
  userChoice: Promise<Choice>;
};

let offer: InstallPrompt | undefined;
let installed = false;

export function listenForInstall() {
  function capture(event: Event) {
    if (typeof (event as InstallPrompt).prompt !== "function") return;
    event.preventDefault();
    offer = event as InstallPrompt;
    installed = false;
  }
  function finish() {
    installed = true;
    offer = undefined;
  }
  window.addEventListener("beforeinstallprompt", capture);
  window.addEventListener("appinstalled", finish);
  return () => {
    window.removeEventListener("beforeinstallprompt", capture);
    window.removeEventListener("appinstalled", finish);
    offer = undefined;
    installed = false;
  };
}

export const standaloneQuery = "(display-mode: standalone)";

export function isStandalone() {
  return Boolean(window.matchMedia?.(standaloneQuery).matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone);
}

export function isAppleMobile() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function installState() {
  if (isStandalone() || installed) return "installed";
  return offer ? "ready" : "manual";
}

// Call directly in the user gesture. A dismissed prompt cannot be reused.
export async function promptForInstall() {
  const event = offer;
  if (!event) return "manual";
  offer = undefined;
  const result = await event.prompt() ?? await event.userChoice;
  return result.outcome;
}
