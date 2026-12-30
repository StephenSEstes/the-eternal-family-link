/* eslint-disable @next/next/no-img-element -- Private session URLs and device previews. */
"use client";
import {useEffect,useRef,useState} from "react";
import {pointAt,type Region} from "@/lib/media/memories";
import {sendCalendarMessage} from "@/lib/conversations/compose";
import {sendDirectUpload,type DirectUploadJob} from "@/lib/media/direct-upload.client";

type Person={id:string;name:string};
type Tag=Region & {personId?:string;suggestion?:string;receipt?:string};
type Review={people:Person[];faces:Tag[];revision:number;caption:string;place:string;activity:string;story:string;canRemember?:boolean};
type Props={viewer:string;id:string;src:string;preview?:string;close:()=>void;back?:()=>void;wait:(message:string)=>void};
type Delivery={requestId:string;job:DirectUploadJob|null;sent?:boolean;url?:string};
const fields={place:"Place",activity:"Activity",story:"Story",caption:"Caption"};

async function request(viewer:string,id:string,op:string,extra:object={}){
  const response=await fetch("/api/welcome/photos/review",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({viewer,id,op,...extra})});
  if(response.status===409)throw Error("This photo changed. Reopen it to see the latest details.");
  if(response.status===422)throw Error("Face matching expired. Try again or save just the names.");
  if(!response.ok)throw Error("Couldn’t load or save details. Please try again.");
  return response.json();
}

export function PrivatePhotoReview({viewer,id,src,preview,close,back,wait}:Props){
  const [page,show]=useState<"photo"|"faces"|"details"|"people"|"send"|"sent">("photo");
  const [review,set]=useState<Review>();
  const [draft,edit]=useState<Review>();
  const [field,focus]=useState<keyof typeof fields>("place");
  const [index,select]=useState(-1);
  const [error,report]=useState("");
  const [notice,hint]=useState("");
  const [retry,reset]=useState(0);
  const [contacts,directory]=useState<Person[]>([]);
  const [targets,choose]=useState<Person[]>([]);
  const [message,write]=useState("");
  const deliveries=useRef(new Map<string,Delivery>());
  const [locked,lock]=useState(false);
  useEffect(()=>{
    let live=true;
    request(viewer,id,"read").then(r=>{if(live)set(r);}).catch(()=>{if(live)report("Couldn’t load details.");});
    return ()=>{live=false;};
  },[viewer,id,retry]);
  const name=(personId?:string)=>review?.people.find(p=>p.id===personId)?.name;
  const names=review?.faces.map(f=>name(f.personId)).join(", ");
  const summary=[names,review?.caption,review?.place,review?.activity,review?.story].filter(Boolean).join("\n");
  function cancel(){show("photo");report("");select(-1);hint("");}
  async function run(status:string,fn:()=>Promise<void>){
    wait(status);report("");
    try{await fn();}catch(e){report(e instanceof Error?e.message:"Please try again.");}
    finally{wait("");}
  }
  function analyze(r:Review){
    void run("Looking for faces…",async()=>{
      const result=await request(viewer,id,"analyze",{consent:true,remember:!!r.canRemember,revision:r.revision});
      const known=r.faces.filter(f=>f.personId);
      const inside=(k:Tag,f:Tag)=>Math.abs(k.x-f.x)<k.width/2&&Math.abs(k.y-f.y)<k.height/2;
      const detected:Tag[]=result.faces;
      const reviewed=known.map(k=>{
        const matches=detected.filter(f=>inside(k,f));
        const match=matches[0];
        if(matches.length!==1||!match.receipt||known.filter(other=>inside(other,match)).length!==1)return k;
        return {...match,personId:k.personId,suggestion:undefined};
      });
      const fresh=detected.filter(f=>!known.some(k=>inside(k,f)));
      edit({...r,faces:[...reviewed,...fresh.map(f=>known.some(k=>k.personId===f.suggestion)?{...f,suggestion:undefined}:f)]});
      select(-1);hint(result.notice);
    });
  }
  function tag(r:Review,i:number,personId?:string){
    edit({...r,faces:r.faces.map((f,j)=>j===i?{...f,personId,suggestion:undefined}:f)});
    select(-1);
  }
  function save(r:Review,namesOnly=false){
    void run("Saving details…",async()=>{
      const {revision,place,activity,story,caption}=r;
      const tagged=r.faces.filter(f=>f.personId);
      const faces=tagged.map(({personId,x,y,width,height})=>({personId,x,y,width,height}));
      const remember=!namesOnly&&tagged.some(f=>f.receipt);
      const result=await request(viewer,id,"save",{revision,place,activity,story,caption,remember,faces:remember?tagged:faces});
      set({...r,faces,revision:result.revision});cancel();
    });
  }
  function share(){
    void run("Loading people…",async()=>{
      const res=await fetch("/api/conversations/directory",{cache:"no-store"});
      if(!res.ok)throw Error("Couldn’t load your Share contacts.");
      const rows:{personId:string;displayName:string}[]=(await res.json()).people;
      const tagged=new Set(review?.faces.map(f=>f.personId));
      directory(rows.filter(p=>p.personId!==viewer).map(p=>({id:p.personId,name:p.displayName}))
        .sort((a,b)=>Number(tagged.has(b.id))-Number(tagged.has(a.id))));
      choose([]);show("people");
    });
  }
  function send(){
    lock(true);
    void run("Preparing photo…",async()=>{
      const response=await fetch(src,{cache:"no-store"});
      if(!response.ok||response.headers.get("content-type")!=="image/jpeg")throw Error("Couldn’t open the saved photo.");
      const file=new File([await response.blob()],"photo.jpg",{type:"image/jpeg"});
      for(const p of targets){
        const delivery:Delivery=deliveries.current.get(p.id)??{requestId:crypto.randomUUID(),job:null};
        if(delivery.sent)continue;
        deliveries.current.set(p.id,delivery);
        const recipients=[viewer,p.id];
        try{
          if(!delivery.url){
            const {groupId,topic}=await sendCalendarMessage({kind:"private",...p},viewer,"","Photo","",delivery.requestId,recipients,true);
            delivery.url="/api/conversations/circles/"+encodeURIComponent(groupId)+"/conversations/"+encodeURIComponent(topic)+"/posts/upload/direct";
          }
          await sendDirectUpload({file,caption:message.trim(),job:delivery.job,url:delivery.url,viewer,recipients,
            onPrepared:j=>{delivery.job=j;},onProgress:wait});
          delivery.sent=true;
        }catch{
          const sent=targets.filter(t=>deliveries.current.get(t.id)?.sent).map(t=>t.name);
          throw Error((sent.length?"Sent to "+sent.join(", ")+". ":"")+"Couldn’t confirm delivery to "+p.name+". Retry to continue.");
        }
      }
      show("sent");
    });
  }
  const photo=<img className="pp-large" src={preview||src} alt="Private photo" onError={()=>report("Photo unavailable.")}/>;
  const recipients=targets.map(p=>p.name).join(", ");
  const active=draft?.faces[index];
  const questions={place:"Where was this taken?",activity:names?"What was happening with "+names+"?":"What were you doing?",
    story:/ski|snowboard/i.test(draft?.activity||"")?"What made that run memorable?":draft?.place?"What do you remember most about "+draft.place+"?":"What would you like to remember?",caption:"How would you caption this photo?"};
  return <>
    {page!=="faces"&&photo}
    {error&&<p role="alert">{error}</p>}
    {page==="photo"&&<>
      {summary&&<p>{summary}</p>}
      <div className="pp-actions"><button type="button" className="pp-save" onClick={close}>Done</button>
      <button type="button" onClick={share}>Share with someone</button></div>
      {review?<><small>Optional details · Only you</small>
        <div className="pp-actions">
          <button type="button" onClick={()=>{edit(review);show("faces");}}>{review.faces.length?"Review people":"Suggest names"}</button>
          <button type="button" onClick={()=>{edit(review);show("details");}}>{summary?"Edit details":"Add a detail"}</button>
        </div></>:error?<button type="button" onClick={()=>{report("");reset(retry+1);}}>Retry details</button>:<small>Loading details…</small>}
      {back&&<button type="button" onClick={back}>Back to my photos</button>}
    </>}
    {page==="faces"&&draft&&<>
      <div className="pp-mark">
        <img src={preview||src} alt="Tap a face to add a name" onClick={e=>{
          if(draft.faces.length>=100)return;
          const box=pointAt(e.clientX,e.clientY,e.currentTarget.getBoundingClientRect());
          select(draft.faces.length);edit({...draft,faces:[...draft.faces,box]});
        }}/>
        {draft.faces.map((f,i)=><button type="button" key={i} aria-pressed={index===i} style={{left:f.x*100+"%",top:f.y*100+"%"}}
          onClick={()=>select(i)}>{i+1}</button>)}
      </div>
      {notice?<strong role="status">{notice}</strong>:draft.canRemember?<>
        <small>Oracle Vision finds faces in this photo and up to three older photos you’ve named. Famailink saves an encrypted record of what each confirmed face looks like to suggest names in your private photos. Remove a name and save to delete its record. You can also tap a face to name it manually.</small>
        <button type="button" onClick={()=>analyze(draft)}>Find faces and remember confirmed names</button>
      </>:<>
        <small>Oracle Vision locates faces in this photo and up to three of your privately tagged photos. Famailink compares them and suggests names. You confirm each name. Or tap a face to choose someone yourself.</small>
        <button type="button" onClick={()=>analyze(draft)}>Find faces with Oracle Vision</button></>}
      {active&&<><strong>Who is number {index+1}?</strong><div className="pp-actions pp-scroll">
        {draft.people.filter(p=>!draft.faces.some((f,i)=>i!==index&&f.personId===p.id)).map(p=>
          <button type="button" key={p.id} onClick={()=>tag(draft,index,p.id)}>{p.name}</button>)}
      </div><div className="pp-actions"><button type="button" onClick={()=>tag(draft,index)}>Leave unnamed</button>
        <button type="button" onClick={()=>{edit({...draft,faces:draft.faces.filter((_,i)=>i!==index)});select(-1);}}>Remove marker</button></div></>}
      {draft.faces.map((f,i)=><div key={i} className="pp-actions"><strong>{i+1} · {f.personId?name(f.personId)+" ✓":f.suggestion?name(f.suggestion)+"?":"Unknown"}</strong>
        {f.suggestion&&!draft.faces.some(t=>t.personId===f.suggestion)&&<button type="button" onClick={()=>tag(draft,i,f.suggestion)}>Yes</button>}
        <button type="button" onClick={()=>select(i)}>{f.personId||f.suggestion?"Change":"Choose"}</button></div>)}
    </>}
    {page==="details"&&draft&&<>
      <div className="pp-actions">{(Object.keys(fields) as (keyof typeof fields)[]).map(k=>
        <button key={k} type="button" aria-pressed={field===k} onClick={()=>focus(k)}>{fields[k]}</button>)}</div>
      <label>{questions[field]}<textarea rows={3} maxLength={400} value={draft[field]} onChange={e=>edit({...draft,[field]:e.target.value})}/></label>
    </>}
    {(page==="faces"||page==="details")&&draft&&<div className="pp-actions">
      {error&&draft.faces.some(f=>f.receipt)&&<button type="button" onClick={()=>save(draft,true)}>Save names only</button>}
      <button type="button" className="pp-save" onClick={()=>save(draft)}>Save details</button><button type="button" onClick={cancel}>Cancel</button></div>}
    {page==="people"&&<>
      <strong>{contacts.length?"Who would enjoy this?":"No Share contacts available."}</strong>
      <div className="pp-actions pp-scroll">{contacts.map(p=><button key={p.id} type="button" aria-pressed={targets.includes(p)}
        onClick={()=>choose(targets.includes(p)?targets.filter(t=>t!==p):[...targets,p])}>{targets.includes(p)?"✓ ":""}{p.name}</button>)}</div>
      <label>Message (optional)<textarea value={message} maxLength={400} onChange={e=>write(e.target.value)}/></label>
      <button type="button" className="pp-save" disabled={!targets.length} onClick={()=>show("send")}>Review before sharing</button>
      <button type="button" onClick={cancel}>Keep private</button>
    </>}
    {page==="send"&&<>
      <strong>Send to {recipients}?</strong><p>{message.trim()||"Photo only"}</p>
      <small>Each person gets a separate copy in Share. Names and private details stay with you.</small>
      <button type="button" className="pp-save" onClick={send}>{locked?"Retry send":"Send photo"}</button>
      {!locked&&<button type="button" onClick={()=>show("people")}>Edit</button>}
    </>}
    {page==="sent"&&<><strong>Shared with {recipients}</strong><button type="button" onClick={close}>Done</button></>}
  </>;
}
