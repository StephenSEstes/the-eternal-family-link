"use client";


import {useEffect,useRef,useState,useImperativeHandle,type Ref} from "react";
import {activityKey} from "@/lib/home/discover";
import {aiNoticeVersion,homeNotice,actions,direction,goals,interests,type Action,type Answers,type Visit,type Photo} from "@/lib/home/welcome";
import "./personal-welcome.css";

type Step="hello"|"interests"|"work"|"goals"|"now"|"ideas"|"photos"|"write"|"review"|"saved";
const retention="OpenAI may keep what you send and its response in abuse-monitoring logs for up to 30 days, or longer if required for safety or by law.";
const empty:Answers={interests:[],work:"",goals:[],now:""};
const labels={photos:"Find family photos",reflect:"Write a memory",message:"Send a message",tree:"Explore the family tree",calendar:"See upcoming dates"};
async function request(viewer:string,op:string,body:object={},signal?:AbortSignal){
  const response=await fetch("/api/welcome",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({viewer,op,...body}),signal,cache:"no-store"});
  if(!response.ok)throw Error(String(response.status));
  return response.json();
}
function Picture({photo}:{photo:Photo}){
  const [broken,setBroken]=useState(false);
  return <span>{broken?<small>Photo unavailable</small>:
    /* eslint-disable-next-line @next/next/no-img-element */
    <img src={photo.url} alt={"Family photo linked to "+photo.name} loading="lazy" onError={()=>setBroken(true)}/>}
    {photo.name}</span>;
}

export type WelcomeActions={open:(to:"ideas"|"write"|"saved"|"photos")=>void};
export function PersonalWelcome({viewer,name="",compose,ref,ready,question:homeQuestion,settings=false}:{
  viewer:string;name?:string;compose?:(text:string)=>void;ref?:Ref<WelcomeActions>;
  ready?:(value:Visit)=>void;question?:string;settings?:boolean;
}){
  const [visit,setVisit]=useState<Visit>();
  const [answers,setAnswers]=useState(empty);
  const [feedback,notify]=useState("");
  function reset(){
    const key=activityKey(viewer);
    try{
      localStorage.removeItem(key);localStorage.removeItem(key+".less");
      notify("Activity preferences reset on this device.");
    }catch{notify("Couldn’t reset activity on this device.");}
  }
  const [step,show]=useState<Step>();
  const [ai,setAI]=useState(false);
  const [choice,setChoice]=useState<{action:Action;ai:boolean}|null>(null);
  const [includePhoto,setIncludePhoto]=useState(false);
  const [includeName,setIncludeName]=useState(false);
  const [includeText,setIncludeText]=useState(false);
  const [question,ask]=useState("");
  const [text,setText]=useState("");
  const [term,search]=useState("");
  const [photos,setPhotos]=useState<Photo[]>([]);
  const [selected,pick]=useState<Photo[]>([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [attempt,retry]=useState(0);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const controller=new AbortController();
    request(viewer,"load",{},controller.signal).then((v:Visit)=>{
      if(controller.signal.aborted)return;
      setVisit(v); setAnswers(v.interview??empty);show(v.interview||settings?undefined:"hello");
    }).catch(e=>{if(!controller.signal.aborted)setError(settings?
      (e.message==="404"?"Home personalization isn’t available for this account.":"Your preferences couldn’t load."):"Your welcome couldn’t load.");});
    return ()=>controller.abort();
  },[viewer,attempt,settings]);
  useEffect(()=>{
    setIncludePhoto(false);setIncludeName(false);setIncludeText(false);
    const el=dialog.current;
    if(!el||!step)return;
    if(!el.open)el.showModal();
    el.scrollTop=0;
    el.querySelector("h2")?.focus();
  },[step]);

  useEffect(()=>{if(visit)ready?.(visit);},[visit,ready]);
  useImperativeHandle(ref,()=>({open(to){
    if(!visit)return;
    setError("");ask("");
    if(!visit.interview){show("hello");return;}
    if(to==="write"){pick([]);show("write");}
    else if(to==="photos")void find("");
    else show(to);
  }}));
  if(!visit)return settings&&!error?<p role="status">Loading preferences…</p>:error?<button onClick={()=>{setError("");retry(attempt+1);}}>{error} Try again</button>:null;
  const {action,category,prompt}=direction(answers);
  const first=choice?.action??action;
  const title={
    hello:"Welcome"+(name?", "+name.split(/\s+/)[0]:"")+"!",
    interests:"What do you enjoy?",work:"What do you do for work?",goals:"What would you like to do here?",
    now:"What’s on your mind today?",ideas:"Where would you like to start?",photos:"Which photos take you back?",
    write:selected.length?(selected.some(p=>p.undated)?"One photo has no date. When was it taken?":"What’s happening here that the photo doesn’t show?"):homeQuestion||prompt,
    review:"How does this look?",saved:"Your private memories"
  };
  const call=async(op:string,body:object,done:(result:Visit&{suggestion:typeof choice})=>void)=>{
    setBusy(true);setError("");
    try{done(await request(viewer,op,{revision:visit.revision,...body}));}
    catch(e){setError(e instanceof Error&&e.message==="409"?settings?"Your preferences changed elsewhere. Reload Settings and try again.":"This visit changed. Copy any writing you want to keep, then reload Home.":"Couldn’t save. Check your connection or remove unavailable photos and try again.");}
    finally{setBusy(false);}
  };
  function finish(value:Answers){
    void call("finish",{answers:value,ai:ai&&step==="now",notice:aiNoticeVersion},result=>{
      setVisit(result);setAnswers(value);setChoice(result.suggestion);show(settings?undefined:"ideas");
      if(settings)notify("Interests and goals saved.");
    });
  }
  async function find(query:string,ids:string[]=[]){
    setBusy(true);setError("");
    try{
      const matches:Photo[]=await request(viewer,"photos",{revision:visit!.revision,query,ids});
      if(ids.length){pick(matches);show("review");if(matches.length<ids.length)setError("Some photos are no longer available.");}
      else{setPhotos(matches);search(query);show("photos");}
    }catch{setError("Couldn’t load photos. Please try again.");}
    finally{setBusy(false);}
  }
  async function guide(){
    setBusy(true);setError("");ask("");
    const photo=includePhoto?selected[0]:undefined;
    try{
      const result=await request(viewer,"question",{revision:visit!.revision,approved:true,notice:aiNoticeVersion,text:includeText?text:"",
        ids:photo?[photo.id]:[],name:includeName?photo?.name:undefined});
      if(!result.question)throw Error();
      ask(result.question);setIncludePhoto(false);setIncludeName(false);setIncludeText(false);
    }catch{setError("AI is unavailable. Try this instead. What made you smile that day?");}
    finally{setBusy(false);}
  }
  function start(a:Action){
    ask("");
    if(a==="tree"){window.location.assign("/tree");return;}
    if(a==="message"){show(undefined);compose?.("");return;}
    if(a==="calendar"){
      show(undefined);
      document.querySelector<HTMLButtonElement>('.home-paths [aria-label="Plan"]')?.click();
      return;
    }
    if(a==="photos")void find(category==="winter sports"?"ski":"");
    else show("write");
  }
  function options(field:"interests"|"goals",list:string[],next:Step){
    const values=answers[field];
    return <>
      <p>Choose as many as you like.</p>
      <div className="pw-options">{list.map(item=><button key={item} aria-pressed={values.includes(item)}
        onClick={()=>setAnswers({...answers,[field]:values.includes(item)?values.filter(v=>v!==item):[...values,item]})}>{item}</button>)}</div>
      <button className="pw-primary" onClick={()=>show(next)}>{values.length?"Continue":"Skip for now"}</button>
    </>;
  }
  const back:Partial<Record<Step,Step>>={interests:"hello",work:"interests",goals:"work",now:"goals",photos:"ideas",write:selected.length?"photos":"ideas",review:"write",saved:"ideas"};
  const gallery=<div className="pw-photos">{selected.map(photo=><Picture key={photo.id} photo={photo}/>)}</div>;
  return <section className="pw">
    {!settings&&!visit.interview&&<button onClick={()=>show("hello")}>Get to know Famailink</button>}
    {settings&&<div className="fl-card">
      <h2>AI for Home</h2>
      {visit.interview?<><strong role="status">{visit.interview.homeAI===homeNotice?"On":"Off"}</strong>
        <p>OpenAI can prioritize calendar highlights and activities and suggest a reflection question using broad categories, your interests and recent choices. Names, dates, messages, photos and family records stay in Famailink.</p>
        <small>{retention}</small>
        <div className="pw-options">
          <button className="pw-primary" disabled={busy} onClick={()=>{notify("");void call("homeAI",{enabled:visit.interview?.homeAI!==homeNotice,notice:homeNotice},next=>{
            setVisit(next);setAnswers(next.interview??empty);reset();
          });}}>{visit.interview.homeAI===homeNotice?"Turn off AI for Home":"Turn on AI for Home"}</button>
          {visit.interview.homeAI===homeNotice&&<button disabled={busy} onClick={reset}>Reset activity preferences</button>}
        </div></>:<p>Set up your interests or skip the questions before choosing whether to enable AI.</p>}
      <button disabled={busy} onClick={()=>{setAnswers(visit.interview??empty);notify("");setError("");setAI(false);show("interests");}}>My interests and goals</button>
      {!step&&feedback&&<small role="status">{feedback}</small>}
      {!step&&error&&<small role="alert">{error}</small>}
    </div>}

    {step&&<dialog ref={dialog} aria-labelledby="pw-title" onCancel={e=>{e.preventDefault();if(!busy)show(undefined);}}>
      <fieldset disabled={busy}>
        <header>{back[step]&&!(settings&&step==="interests")?<button onClick={()=>{setError("");show(back[step]);}}>‹ Back</button>:<small>FAMAILINK</small>}
          <button onClick={()=>show(undefined)}>{settings?"Cancel":"Go to Home"}</button></header>
        <h2 id="pw-title" tabIndex={-1}>{title[step]}</h2>

        {step==="hello"&&<>
          <p>Your family is already here. Let’s find a photo, a story or someone you’d love to catch up with.</p>
          <p>A few questions will help us get started. You can skip any of them. Your answers are private.</p>
          <button className="pw-primary" onClick={()=>show("interests")}>Let’s get started</button>
          <button onClick={()=>finish(empty)}>Skip the questions</button>
        </>}
        {step==="interests"&&options("interests",interests,"work")}
        {step==="work"&&<>
          <p>A job, a past career, caring for someone or whatever fills your days.</p>
          <input aria-label="Occupation" maxLength={100} value={answers.work} onChange={e=>setAnswers({...answers,work:e.target.value})}/>
          <button className="pw-primary" onClick={()=>show("goals")}>{answers.work?"Continue":"Skip for now"}</button>
        </>}
        {step==="goals"&&options("goals",goals,"now")}
        {step==="now"&&<>
          <p>Something you want to get done, or something you’ve been enjoying lately?</p>
          <textarea aria-label="On my mind" maxLength={300} value={answers.now} onChange={e=>setAnswers({...answers,now:e.target.value})}/>
          {!settings&&<label><input type="checkbox" checked={ai} onChange={e=>setAI(e.target.checked)}/> Ask OpenAI to suggest a next step using only broad interest and activity categories.</label>}
          {ai&&<small>{retention}</small>}
          <button className="pw-primary" onClick={()=>finish(answers)}>{settings?"Save preferences":answers.now?"Find my next step":"Use my other answers"}</button>
        </>}
        {step==="ideas"&&<>
          {answers.now&&<p>“{answers.now}”</p>}
          {choice&&<small>{choice.ai?"AI suggestion":"AI unavailable · Using your answers instead"}</small>}
          {first==="reflect"&&<p>{prompt}</p>}
          <button className="pw-primary" onClick={()=>start(first)}>{labels[first]}</button>
          <div className="pw-options">{actions.filter(a=>a!==first).map(a=><button key={a} onClick={()=>start(a)}>{labels[a]}</button>)}</div>
          {!!visit.memories.length&&<button onClick={()=>show("saved")}>My private memories ({visit.memories.length})</button>}
          <button onClick={()=>{setAI(false);show("now");}}>Something else is on my mind</button>
        </>}
        {step==="photos"&&<>
          <form onSubmit={e=>{e.preventDefault();void find(term);}}>
            <input type="search" placeholder="Name or keyword" aria-label="Find photos" maxLength={80} value={term} onChange={e=>search(e.target.value)}/>
            <button>Search</button>
          </form>
          {!photos.length&&<p>No matching family photos. Try a name or write down the moment while it’s fresh.</p>}
          <button onClick={()=>find("")}>Browse recent photos</button>
          <div className="pw-photos">{photos.map(photo=>{
            const active=selected.some(p=>p.id===photo.id);
            return <button key={photo.id} aria-pressed={active} disabled={!active&&selected.length>=6}
              onClick={()=>pick(active?selected.filter(p=>p.id!==photo.id):[...selected,photo])}><Picture photo={photo}/>{active?"✓ Selected":""}</button>;
          })}</div>
          <button className="pw-primary" onClick={()=>{ask("");show("write");}}>{selected.length?"Continue · "+selected.length+" of 6":"Write without photos"}</button>
        </>}
        {step==="write"&&<>
          {gallery}
          {answers.now&&<p>{answers.now}</p>}
          {question&&<strong role="status">AI · {question}</strong>}
          <textarea aria-label="Memory" placeholder={selected.length?"Add a story (optional)":undefined} rows={5} maxLength={2000} value={text} onChange={e=>setText(e.target.value)}/>
          {(!!selected.length||!!text.trim())&&<details>
            <summary>Ask OpenAI for a question about this moment</summary>
            <p>Choose what to send to OpenAI for one follow-up question.</p>
            {selected[0]&&<>
              <div className="pw-photos"><Picture photo={selected[0]}/></div>
              <label><input type="checkbox" checked={includePhoto} onChange={e=>{setIncludePhoto(e.target.checked);setIncludeName(false);}}/> Include this photo</label>
              {includePhoto&&selected[0].name&&<div><label><input type="checkbox" checked={includeName} onChange={e=>setIncludeName(e.target.checked)}/> Include the name {selected[0].name}</label></div>}
            </>}
            {!!text.trim()&&<div>
              <label><input type="checkbox" checked={includeText} onChange={e=>setIncludeText(e.target.checked)}/> Include this text</label>
              <p className="pw-story">{text}</p>
            </div>}
            <p><small>{retention}</small></p>
            <button disabled={!(includePhoto&&selected.length)&&!(includeText&&text.trim())} onClick={guide}>Send this to OpenAI</button>
          </details>}
          <button disabled={!text.trim()&&!selected.length} className="pw-primary" onClick={()=>show("review")}>{!text.trim()&&selected.length?"Review photos":"Review memory"}</button>
          <button onClick={()=>{pick([]);show("ideas");}}>Other ideas</button>
        </>}
        {step==="review"&&<>
          {gallery}<p className="pw-story">{text}</p><small>Only you can see this memory. The original photos keep their existing permissions.</small>
          <button className="pw-primary" disabled={!text.trim()&&!selected.length} onClick={()=>call("remember",{text,ids:selected.map(p=>p.id)},result=>{
            setVisit(result);setText("");pick([]);show("saved");
          })}>Save privately</button>
        </>}
        {step==="saved"&&<>
          {visit.memories.map((memory,i)=><article key={i}>
            {memory.text&&<p className="pw-story">{memory.text}</p>}
            {!!memory.ids.length&&<button onClick={()=>{ask("");setText(memory.text);void find("",memory.ids);}}>View photos &amp; make a copy</button>}
            {memory.text&&compose&&<button onClick={()=>{show(undefined);compose(memory.text);}}>Share text · Choose recipients</button>}
          </article>)}
          <button onClick={()=>{pick([]);setText("");show("ideas");}}>Explore more</button>
        </>}
      </fieldset>
      {busy&&<p role="status">One moment…</p>}
      {error&&<p role="alert">{error}</p>}
    </dialog>}
  </section>;
}
