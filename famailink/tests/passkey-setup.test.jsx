// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {beforeEach,afterEach,expect,it,vi} from "vitest";
import {PasskeySetup} from "@/components/PasskeySetup";
import {InviteAcceptClient} from "@/components/InviteAcceptClient";
import {runPasskeyAction,checkInvitation} from "@/lib/auth/passkey-client";
import {FirstPasskey} from "@/components/FirstPasskey";

vi.mock("next/image",()=>({default:()=>null}));
vi.mock("@/lib/auth/passkey-client",()=>({runPasskeyAction:vi.fn(),checkInvitation:vi.fn()}));
let host,root;
const render=view=>act(async()=>root.render(view));
const button=text=>[...host.querySelectorAll("button")].find(b=>b.textContent===text);
const setup=<PasskeySetup recent welcome username="Test Member" registered={false} unavailable={false}/>;
beforeEach(()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  vi.stubGlobal("isSecureContext",true);
  vi.stubGlobal("PublicKeyCredential",class {});
  Object.defineProperty(navigator,"credentials",{configurable:true,value:{}});
  host=document.createElement("div");
  root=createRoot(host);
});
afterEach(async()=>{
  await act(async()=>root.unmount());
  delete navigator.credentials;
  vi.unstubAllGlobals();
});
it("clears the fragment, waits for a deliberate tap and permits cancellation before registration",async()=>{
  const secret="a".repeat(43);
  history.replaceState(null,"","/welcome#"+secret);
  checkInvitation.mockResolvedValue({firstName:"Sample",coordinator:"Alex"});
  runPasskeyAction.mockRejectedValueOnce(new Error("cancel")).mockResolvedValueOnce(undefined);
  await render(<FirstPasskey/>);
  expect(location.hash).toBe("");
  expect(host.textContent).toContain("Welcome, Sample!");
  expect(host.querySelector("input")).toBeNull();
  expect(runPasskeyAction).not.toHaveBeenCalled();
  await act(async()=>button("Set up my passkey").click());
  expect(host.textContent).toContain("wasn’t confirmed");
  await act(async()=>button("Try again").click());
  expect(runPasskeyAction).toHaveBeenLastCalledWith("first",secret);
  expect(host.textContent).toContain("You and Alex");
  expect(host.querySelector("a").getAttribute("href")).toBe("/?tour=welcome");
  expect(host.textContent).toContain("find Alex");
  expect(host.querySelector('a[href="/administration?section=tutorials"]')).toBeTruthy();
});
it.each(["used","expired","unavailable"])("does not offer enrollment on a %s invitation",async reason=>{
  history.replaceState(null,"","/welcome#"+"b".repeat(43));
  checkInvitation.mockRejectedValueOnce(new Error(reason));
  await render(<FirstPasskey/>);
  expect(host.textContent).toContain(reason);
  expect(host.querySelector("button")).toBeNull();
  expect(runPasskeyAction).not.toHaveBeenCalled();
});
it("prefills the shared username and keeps invitation recovery separate from setup",async()=>{
  await render(<InviteAcceptClient pilot token="fake" initialInvite={{
    status:"pending",personDisplayName:"Test Member",localUsername:"Test Member",
    requiresExistingLogin:true,expiresAt:"2030-03-01T00:00:00Z",inviteEmail:"member@example.test",
  }}/>);
  expect(host.querySelector('[autocomplete="username"]').value).toBe("Test Member");
  expect(host.querySelectorAll('[type="password"]')).toHaveLength(1);
  expect(host.querySelector("details a").rel).toContain("noreferrer");
  expect(button("Continue")).toBeTruthy();
  expect(runPasskeyAction).not.toHaveBeenCalled();
});
it("allows skipping and retrying when device authorization is canceled",async()=>{
  await render(setup);
  expect(runPasskeyAction).not.toHaveBeenCalled();
  runPasskeyAction.mockRejectedValueOnce(new Error("canceled")).mockResolvedValueOnce(undefined);
  await act(async()=>button("Set up a passkey").click());
  expect(host.querySelector('[role="alert"]').textContent).toContain("try again");
  expect(button("Continue without setup").disabled).toBe(false);
  await act(async()=>button("Set up a passkey").click());
  expect(button("Continue to Famailink")).toBeTruthy();
});
it("retains the welcome path when WebAuthn is unavailable",async()=>{
  vi.stubGlobal("PublicKeyCredential",undefined);
  await render(setup);
  expect(button("Set up a passkey")).toBeUndefined();
  expect(button("Continue without setup")).toBeTruthy();
});
it("requires recent password confirmation before removal",async()=>{
  await render(<PasskeySetup recent={false} registered username="Test Member"/>);
  expect(button("Remove passkey")).toBeUndefined();
  expect(host.querySelector("a").getAttribute("href")).toBe("/login?managePasskey=1");
});
