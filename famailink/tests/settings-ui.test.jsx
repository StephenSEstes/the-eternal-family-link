// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {beforeEach,afterEach,expect,it,vi} from "vitest";
import {Blocked} from "@/components/SettingsControls";
import {FeatureProgress,master} from "@/components/FeatureProgress";
import {Sharing} from "@/components/Sharing";
import {modelFromRows} from "@/lib/access/family-rules";
import {buildSystemShareDefaults,buildSystemSubscriptionDefaults} from "@/lib/access/defaults";
vi.mock("next/navigation",()=>({useRouter:()=>({refresh:vi.fn()})}));
let host,root;
const render=view=>act(async()=>root.render(view));
const button=text=>[...host.querySelectorAll("button")].find(b=>b.textContent===text);
const click=el=>act(async()=>el.click());
const type=async text=>act(async()=>{
  const input=host.querySelector("input[type=search]");
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,text);
  input.dispatchEvent(new Event("input",{bubbles:true}));
});
const person={personId:"1",displayName:"Álex Doe",relation:"Brother-in-law",relationships:[{category:"siblings_in_law"}],gender:"male"};
beforeEach(()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  vi.stubGlobal("fetch",vi.fn());
  HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  HTMLDialogElement.prototype.close=function(){this.open=false;};
  host=document.createElement("div");document.body.appendChild(host);root=createRoot(host);
});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();history.replaceState(null,"","/");});
it("requires explicit selection before blocking and clears a stale selection on edit",async()=>{
  await render(<Blocked people={[person,{...person,personId:"2"}]} blocked={[{personId:"2",displayName:"Another"}]}/>);
  await click(button("Block a person"));
  expect(button("Block person").disabled).toBe(true);
  await type("brother in law");
  expect(host.querySelectorAll('[role=option]')).toHaveLength(1);
  await act(async()=>host.querySelector("input").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true})));
  expect(button("Block person").disabled).toBe(false);
  await type("Alex");
  expect(button("Block person").disabled).toBe(true);
  await click(button("Cancel"));
  expect(fetch).not.toHaveBeenCalled();
});
it("reviews and saves updates for just one person without rewriting profile preferences",async()=>{
  const model=modelFromRows(buildSystemSubscriptionDefaults("me"),buildSystemShareDefaults("me"));
  const responses={model,version:"v",people:[person],rows:[],sharingDefaults:model.base,subscriptionRow:{isSubscribed:true},subscriptionException:null,shareException:null};
  fetch.mockImplementation(async path=>({ok:true,json:async()=>path.endsWith("blocks")?{people:[]}:{...responses,state:responses}}));
  await render(<Sharing view="review"/>);
  await type("doe");await click(host.querySelector('[role=option]'));
  await click(button("Edit preferences for Álex Doe"));
  await act(async()=>{const input=host.querySelector("select");input.value="deny";input.dispatchEvent(new Event("change",{bubbles:true}));});
  await click(button("Save preferences"));
  const writes=fetch.mock.calls.filter(([,opts])=>opts.method==="PUT");
  expect(writes).toHaveLength(1);
  expect(JSON.parse(writes[0][1].body)).toEqual({targetPersonId:"1",subscriptionException:{effect:"deny"}});
});
it("retires only the used feature and lets a member reset it independently",async()=>{
  localStorage.clear();
  master("alex","Read a message");
  await render(<FeatureProgress viewer="alex"/>);
  const enabled=name=>[...host.querySelectorAll("label")].find(l=>l.textContent.trim()===name).querySelector("input").checked;
  expect(enabled("Read a message")).toBe(false);
  expect(enabled("Play")).toBe(true);
  await click(button("Reset all features"));
  expect(enabled("Read a message")).toBe(true);
  expect(fetch).not.toHaveBeenCalled();
});
