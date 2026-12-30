// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {beforeEach,afterEach,expect,it,vi} from "vitest";
import {PhotoViewer} from "@/components/PhotoMemories";

let root, calls;
const photo={owner:"owner",id:"photo",author:"Uploader",shared:true,caption:"Seaside",place:"Pier"};
const topic={postId:"post",fileId:"file"};
const library={library:{viewer:"owner",photo,src:"/protected"}};
const view=async props=>act(async()=>root.render(<PhotoViewer {...props} close={vi.fn()}/>));
const button=name=>[...document.querySelectorAll("button")].find(b=>b.textContent.trim()===name);
const press=async name=>act(async()=>button(name).click());
const type=async text=>act(async()=>{
  const input=document.querySelector('[aria-label="New story"]');
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(input,text);
  input.dispatchEvent(new Event("input",{bubbles:true}));
});

beforeEach(()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  root=createRoot(document.createElement("div"));
  calls=[];
  const notes=[{kind:"comment",text:"Great view",id:"one",author:"Relative"}];
  vi.stubGlobal("fetch",vi.fn(async(url,options)=>{
    const body=JSON.parse(options.body||"{}");
    calls.push(body.op||url);
    if(body.op==="addNote")notes.push({...body,id:"two",author:"You"});
    const record=url==="/api/photo-collections"?{notes:[...notes]}:body.op==="read"?
      {...photo,people:[],faces:[],revision:1,canRemember:true}:
      {...topic,viewer:"owner",url:"/photo",caption:"",label:"Seaside",description:"",photoDate:"",
       review:{precision:"unknown",source:"unknown",faces:[],revision:1},taggedPeople:[],people:[],replies:[]};
    return {ok:true,json:async()=>record};
  }));
});
afterEach(async()=>{await act(async()=>root.unmount());sessionStorage.clear();vi.unstubAllGlobals();});

for(const [source,props] of Object.entries({topic,library})){
  it(source+" opens new uploads directly in the same editor without running analysis",async()=>{
    await view({...props,fresh:true});
    expect(button("Edit")).toBeUndefined();
    expect([...document.querySelectorAll(".pm-tabs button")].map(b=>b.textContent)).toEqual(["People","Context","Stories","Comments"]);
    expect(button("Analyze photo")).toBeDefined();
    expect(calls).toHaveLength(1);
    await press("Cancel");
    expect(button("Edit")).toBeDefined();
    expect(document.body.textContent).toContain("Seaside");
  });

  it(source+" shows known facts, keeps a story draft across tabs and returns to the saved story",async()=>{
    await view({...props,inherited:{title:"Summer",place:"Bay",story:"Family reunion"}});
    expect(document.body.textContent).toContain("Great view");
    expect(document.body.textContent).toContain("Family reunion");
    expect(button("Analyze photo")).toBeUndefined();
    await press("Edit");await press("Stories");await type("We walked home");
    await press("Comments");await press("Stories");
    expect(document.querySelector('[aria-label="New story"]').value).toBe("We walked home");
    await press("Save story");await press("Cancel");
    expect(document.body.textContent).toContain("We walked home");
    expect(calls.filter(op=>op==="addNote")).toHaveLength(1);
    expect(calls).not.toContain("save");
  });
}
it("lets a recipient contribute without exposing uploader controls or calling owner review",async()=>{
  await view({library:{...library.library,viewer:"reader"}});
  expect(document.body.textContent).toContain("Pier");
  expect(button("Edit")).toBeUndefined();
  await press("Add a story");
  expect(button("Context")).toBeUndefined();
  expect(button("Analyze photo")).toBeUndefined();
  expect(calls.every(op=>op==="notes")).toBe(true);
});
