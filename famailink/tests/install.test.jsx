// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { InstallFamailink } from "@/components/InstallFamailink";
import { PushNotificationsControl } from "@/components/PushNotificationsControl";
import LoginPage from "@/app/login/page";
import { listenForInstall } from "@/lib/install";

vi.mock("next/image", () => ({ default: () => null }));
let host, root, stop, display, register, writeText;
const render = (view = <InstallFamailink />) => act(async () => root.render(view));
const click = (name = "Install Famailink") => act(async () =>
  [...host.querySelectorAll("button")].find(b => b.textContent.trim() === name).click());
const fire = (event) => act(async () => { window.dispatchEvent(event); });
function offer(outcome = "accepted") {
  const event = new Event("beforeinstallprompt", { cancelable: true });
  event.prompt = vi.fn().mockResolvedValue(undefined);
  event.userChoice = Promise.resolve({ outcome });
  return event;
}
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  display = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal("matchMedia", () => display);
  register = vi.fn().mockResolvedValue({});
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { register } });
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event("close")); };
  host = document.createElement("div");
  root = createRoot(host);
  stop = listenForInstall();
});
afterEach(async () => {
  await act(async () => root.unmount());
  stop();
  delete navigator.serviceWorker;
  delete navigator.clipboard;
  delete navigator.standalone;
  delete HTMLDialogElement.prototype.showModal;
  delete HTMLDialogElement.prototype.close;
  history.replaceState(null, "", "/");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("captures an early offer, requires a tap and waits for installation confirmation", async () => {
  const e = offer();
  await fire(e);
  await render();
  expect(register).toHaveBeenCalledWith("/sw.js");
  expect(e.defaultPrevented).toBe(true);
  expect(e.prompt).not.toHaveBeenCalled();
  await click();
  expect(e.prompt).toHaveBeenCalledTimes(1);
  expect(host.textContent).toContain("Installation accepted");
  expect(host.textContent).not.toContain("Famailink installed");
  await fire(new Event("appinstalled"));
  expect(host.textContent).toContain("Famailink installed");
  await click("Close");
  expect(host.querySelector("button")).toBeNull();
});

it("keeps sign-in separate, gives Android steps and copies only the site root", async () => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Android");
  history.replaceState(null, "", "/login?conversationId=private#secret");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  await render(<LoginPage />);
  await click();
  expect(host.querySelector("dialog[open]").textContent).toContain("Chrome");
  await click("Copy app link");
  expect(writeText).toHaveBeenCalledWith(location.origin + "/");
  expect(host.textContent).toContain("Link copied");
  expect(fetch).not.toHaveBeenCalled();
});

it("does not reuse a dismissed offer and can take a new offer with help open", async () => {
  await render();
  const first = offer("dismissed");
  await fire(first);
  await click();
  expect(host.textContent).toContain("Installation canceled");
  await click("Close");
  await click();
  expect(first.prompt).toHaveBeenCalledTimes(1);
  const second = offer();
  second.prompt.mockResolvedValue({ outcome: "accepted" });
  await fire(second);
  await click("Install now");
  expect(second.prompt).toHaveBeenCalledTimes(1);
  expect(host.textContent).toContain("Installation accepted");
});

it("provides manual recovery when the prompt and clipboard are unavailable", async () => {
  await render();
  const e = offer();
  e.prompt.mockRejectedValue(new Error("Unavailable"));
  await fire(e);
  await click();
  expect(host.textContent).toContain("couldn’t open");
  writeText.mockRejectedValue(new Error("Blocked"));
  await click("Copy app link");
  expect(host.textContent).toContain("copy it manually");
});

it("offers iPhone installation in Share before push APIs are available", async () => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue("iPhone");
  const permission = vi.fn();
  vi.stubGlobal("Notification", { requestPermission: permission });
  await render(<PushNotificationsControl />);
  await click();
  expect(host.textContent).toContain("Safari");
  expect(host.textContent).toContain("Add to Home Screen");
  expect(host.textContent).toContain("Enable Alerts");
  expect(permission).not.toHaveBeenCalled();
});

it("hides the action in standalone mode and follows display changes", async () => {
  display.matches = true;
  await render();
  expect(host.querySelector("button")).toBeNull();
  display.matches = false;
  await act(async () => { display.dispatchEvent(new Event("change")); });
  expect(host.textContent).toContain("Install Famailink");
  Object.defineProperty(navigator, "standalone", { configurable: true, value: true });
  await act(async () => { display.dispatchEvent(new Event("change")); });
  expect(host.querySelector("button")).toBeNull();
});

it("retains installation help and sign-in when embedded browsers block service workers", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, get() { throw new DOMException("Blocked"); } });
  await render(<LoginPage />);
  await click();
  expect(warn).toHaveBeenCalledWith("Famailink service worker registration unavailable");
  expect(host.querySelector("form button").textContent).toBe("Sign in");
  expect(host.querySelector("dialog[open]")).toBeTruthy();
});
