// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {it,expect,vi} from "vitest";
import {ConversationPicker} from "@/components/ConversationPicker";
import {ShareInbox} from "@/components/ShareInbox";
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const person=personId=>({personId,displayName:"Person "+personId});
const people=["me","a","b","c","d"].map(person);
const group={circleId:"g",title:"Trip",members:["b","me","a"].map(person),unreadCount:0};
const options=[
  {key:"siblings",label:"Siblings",personIds:["me","a","d"],supportsSides:false},
  {key:"cousins",label:"Cousins",personIds:["a","b","c"],supportsSides:true,maternalPersonIds:["b","a"],paternalPersonIds:["c"]},
];
it("combines relationship categories, removes an individual and reuses an exact audience",async()=>{
  const host=document.createElement("div"),root=createRoot(host),submit=vi.fn();
  const click=text=>act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes(text)).click());
  await act(()=>root.render(<ConversationPicker people={people} options={options} groups={[group]} viewer="me" locked={[]} submit={submit}/>));
  await click("Add by relationship");
  await act(()=>host.querySelector('.relationship-row input').click());
  const side=host.querySelector('select');
  await act(()=>{side.value="maternal";side.dispatchEvent(new Event("change",{bubbles:true}));});
  await click("Add 3 people");
  expect(host.querySelectorAll(".recipient-chips button")).toHaveLength(3);
  await act(()=>host.querySelector('[aria-label="Remove Person d"]').click());
  await click("Continue");
  expect(submit.mock.calls[0][0]).toMatchObject({ids:["a","b"],existing:"g"});
  await act(()=>host.querySelector('[aria-label="Remove Person b"]').click());
  await click("Start");
  expect(submit.mock.calls[1][0]).toMatchObject({ids:["a"],existing:undefined});
  await act(()=>root.unmount());
});
it("orders unread conversations ahead of newer read ones and opens the verified direct thread",async()=>{
  const host=document.createElement("div"),root=createRoot(host),open=vi.fn();
  const dm={...group,circleId:"dm",members:["a","me"].map(person),directTopic:"direct",lastActivityAt:"2026-12-24",unreadCount:1};
  await act(()=>root.render(<ShareInbox groups={[{...group,lastActivityAt:"2026-12-29"},dm]} viewer="me" drafts={{}} date={()=>""} open={open}/>));
  await act(()=>host.querySelector('.inbox-open').click());
  expect(open).toHaveBeenCalledWith("dm","direct");
  await act(()=>root.unmount());
});
