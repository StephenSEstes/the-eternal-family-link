"use client";
import { useEffect, useRef, useState } from "react";

const sections = [
  { title: "Home", path: "/", tips: [
    ['[aria-label="Upcoming dates"]', "Your next 30 days", "Open a birthday, anniversary or event to see the details. If your calendar is empty, check back as relatives add dates."],
    ['[aria-label="Announcements"]', "Family news", "Read announcements from relatives you follow. Use the plus button when you want to post your own."],
    [".h-foot", "Choose whose updates you see", "Open Manage subscriptions to follow or pause a relative’s updates. This won’t change what you share with them."],
  ] },
  { title: "Share", path: "/conversations", tips: [
    [".chat-members, .inbox-members, .inbox-actions", "Who’s in the group?", "Select the member count or initials to check who can see your posts. If you have no groups yet, choose Add Group to get started."],
    [".inbox-open, .fl-chat, .inbox-actions", "Find a conversation", "Choose a group and then a topic. You can also start a new topic in that group."],
    [".chat-compose, .fl-chat, .share-inbox", "Reply or add a photo", "In a topic, write a reply or open attachments. Everyone in the conversation can see what you send. Only press Send if you want to post to the group."],
  ] },
  { title: "Family Tree", path: "/tree", tips: [
    [".family-tree-search", "Find a relative", "Type a name in Find someone or choose a person on the map. Use Me to return to your own branch."],
    ["[data-tour=profile], .tree-map", "Explore a profile", "Choose View Profile to see shared details, photos and stories. You can also adjust updates and sharing for that person."],
    ["[data-tour=members], .family-tree-toolbar", "Find family members", "Open Members to see who has joined. Inviting relatives is optional."],
  ] },
];
const lesson = (index:number, single=false, end=false) =>
  sections[index].path + "?tour=" + (single ? "section" : "all") + (end ? "&last=1" : "");

export function WelcomeChoices() {
  return <div className="fl-welcome">
    <h2>Welcome to Famailink!</h2>
    <p>Check <strong>Home</strong> for birthdays, events and family news.</p>
    <p>Use <strong>Share</strong> to chat and send photos and videos to family groups.</p>
    <p>Explore your <strong>Family Tree</strong> to see how you’re related.</p>
    <strong>How would you like to get started?</strong>
    <a className="primary-button" href={lesson(0)}>Take a quick tutorial</a>
    <button className="secondary-button" onClick={()=>window.location.assign("/?tour=hint")}>Explore on my own</button>
  </div>;
}

export function Tutorials() {
  return <div className="fl-welcome">
    <p>Try one section or replay the whole tour. You can stop at any time.</p>
    <a className="primary-button" href={lesson(0)}>Start full tour</a>
    {sections.map((s,i)=><a className="secondary-button" key={s.path} href={lesson(i,true)}>{s.title}</a>)}
  </div>;
}

export function Tutorial({page}:{page:string}) {
  const index=["home","conversations","tree"].indexOf(page);
  const [mode,setMode]=useState("");
  const [step,setStep]=useState(0);
  const [reply,setReply]=useState("");
  const panel=useRef<HTMLElement>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const tip=sections[index]?.tips[step];
  useEffect(()=>{
    if(index<0) return;
    const url=new URL(window.location.href);
    const tour=url.searchParams.get("tour");
    if(!tour) return;
    setMode(tour);
    if(url.searchParams.get("last")==="1") setStep(sections[index].tips.length-1);
    url.searchParams.delete("tour");
    url.searchParams.delete("last");
    window.history.replaceState(window.history.state,"",url);
  },[index]);

  const guiding=mode==="all" || mode==="section";
  useEffect(()=>{
    if(mode==="welcome") dialog.current?.showModal();
    if(!guiding && mode!=="hint") return;
    const selector=mode==="hint"?".account-trigger":tip[0];
    let focus:Element | null=null;
    function highlight(){
      const target=document.querySelector(selector);
      if(!target || target===focus) return;
      focus?.classList.remove("tour-focus");
      focus=target;
      target.classList.add("tour-focus");
      target.scrollIntoView?.({block:"center"});
    }
    panel.current?.focus({preventScroll:true});
    highlight();
    const observer=new MutationObserver(highlight);
    observer.observe(document.body,{childList:true,subtree:true});
    function dismiss(){setMode("");}
    if(mode==="hint") document.addEventListener("click",dismiss);
    return ()=>{
      observer.disconnect();
      document.removeEventListener("click",dismiss);
      focus?.classList.remove("tour-focus");
    };
  },[guiding,mode,tip]);
  if(mode==="welcome" && index===0) return <dialog ref={dialog} aria-label="Welcome to Famailink" className="fl-dialog" onCancel={()=>setMode("hint")}><WelcomeChoices/></dialog>;
  if(mode==="hint" && index===0) return <aside className="tour-panel tour-hint" ref={panel} tabIndex={-1}>
    Tap your initials in the top right and choose <strong>Start tutorial</strong> anytime.
    <button className="secondary-button" onClick={()=>setMode("")}>Got it</button>
  </aside>;
  if(!guiding || !tip) return null;
  const single=mode==="section";
  const last=step===sections[index].tips.length-1;
  const done=last && (single || index===sections.length-1);
  function move(by:number) {
    if(single && last && by>0) { setMode(""); return; }
    if(by>0 && done) {window.location.assign("/");return;}
    if((by>0 && last) || (by<0 && !step)) window.location.assign(lesson(index+by,false,by<0));
    else setStep(step+by);
  }
  return <aside className="tour-panel" aria-label="Tutorial" tabIndex={-1} ref={panel}>
    <small>{sections[index].title} · {step+1} of {sections[index].tips.length}</small>
    <h2>{tip[1]}</h2><p>{tip[2]}</p>
    {index===1 && last && <input className="input" aria-label="Practice reply" value={reply} onChange={e=>setReply(e.target.value)} placeholder="Practice here · nothing is sent"/>}
    <div className="tour-actions">
      {single?<button onClick={()=>setMode("")}>End tour</button>:<button onClick={()=>window.location.assign("/?tour=hint")}>Skip tour</button>}
      {(step>0 || (!single && index>0)) && <button className="secondary-button" onClick={()=>move(-1)}>Back</button>}
      <button className="primary-button" onClick={()=>move(1)}>{done?(single?"Finish":"Finish on Home"):"Next"}</button>
    </div>
  </aside>;
}
