// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {WhatsAppImport} from "@/components/WhatsAppImport";
import {sendDirectUpload} from "@/lib/media/direct-upload.client";
import {PILOT_ID} from "@/lib/whatsapp/transcript";

vi.mock("next/link",()=>({default:({children,href})=><a href={href}>{children}</a>}));
vi.mock("@/lib/media/direct-upload.client",()=>({sendDirectUpload:vi.fn()}));
vi.mock("@/lib/whatsapp/files",async importOriginal=>({
  ...await importOriginal(),openExport:vi.fn(async()=>({
    text:"12/13/25, 9:04 AM - Alex: Hi\n12/13/25, 9:05 AM - Alex: photo.jpg (file attached)",
    source:"a".repeat(64),files:new Map([["photo.jpg",{name:"photo.jpg",size:7,read:async()=>new File(["fixture"],"photo.jpg")}]]),
  })),
}));
const members=[{personId:"alex",displayName:"Alex Test"},{personId:"me",displayName:"Morgan Test"}];
const groups=[{circleId:"g",title:"Family",members},{circleId:"g2",title:"Other group",members}];
let host,root,requests;
const change=async (element,value)=>act(async()=>{
  element.value=value;
  element.dispatchEvent(new Event("change",{bubbles:true}));
});
const click=async node=>act(async()=>node.click());
beforeEach(async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  requests=[];
  vi.stubGlobal("fetch",vi.fn(async(url,{body})=>{
    const data=JSON.parse(body);
    requests.push(data);
    return {ok:true,json:async()=>data.action==="check"?{count:2}:{conversationId:PILOT_ID}};
  }));
  sendDirectUpload.mockResolvedValue({fileId:"file"});
  host=document.createElement("div");
  root=createRoot(host);
  await act(async()=>root.render(<WhatsAppImport groups={groups}/>));
  await change(host.querySelector("select"),"g");
  const file=host.querySelector("input[type=file]");
  Object.defineProperty(file,"files",{value:[new File(["fixture"],"export.zip")]});
  await change(file,"");
});
afterEach(async()=>{await act(async()=>root.unmount());vi.unstubAllGlobals();});
it("keeps preview local and requires a fresh confirmation after remapping or changing group",async()=>{
  const submit=host.querySelector(".primary-button");
  expect(submit.disabled).toBe(true);
  expect(host.textContent).toContain("Alex Test");
  expect(host.textContent).toContain("Hi");
  const approve=host.querySelector("input[type=checkbox]");
  await click(approve);
  expect(submit.disabled).toBe(false);
  await change(host.querySelector("label.wa-fields select"),"alex");
  expect(submit.disabled).toBe(true);
  await click(approve);
  await change(host.querySelector("select"),"g2");
  expect(submit.disabled).toBe(true);
  expect(requests).toEqual([]);
  expect(sendDirectUpload).not.toHaveBeenCalled();
});
it("retries failed publication without resending a verified file",async()=>{
  await change(host.querySelector("label.wa-fields select"),"alex");
  await click(host.querySelector("input[type=checkbox]"));
  const actual=fetch;
  let fail=true;
  vi.stubGlobal("fetch",async (url,opts)=>{
    if(JSON.parse(opts.body).action==="publish"&&fail){fail=false;throw new TypeError("offline");}
    return actual(url,opts);
  });
  await click(host.querySelector(".primary-button"));
  expect(host.textContent).toContain("Retry import");
  await click(host.querySelector(".primary-button"));
  expect(sendDirectUpload).toHaveBeenCalledTimes(1);
  expect(requests.at(-1)).toMatchObject({action:"publish",matches:[["Alex","alex"]],files:[["photo.jpg","file"]]});
  expect(host.textContent).toContain("Import complete");
  expect(host.querySelector("a").getAttribute("href")).toContain(PILOT_ID);
});
