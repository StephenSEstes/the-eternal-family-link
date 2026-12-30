/* eslint-disable @next/next/no-img-element -- Private session URLs and device previews. */
"use client";
import {useEffect,useRef,useState} from "react";
import {PhotoNotes} from "./PhotoNotes";
import {pointAt,type Region} from "@/lib/media/memories";
import {sendCalendarMessage} from "@/lib/conversations/compose";
import {sendDirectUpload,type DirectUploadJob} from "@/lib/media/direct-upload.client";

type Person={id:string;name:string};
type Tag=Region & {personId?:string;suggestion?:string;receipt?:string};
type Review={date:string;photographer:string;shared:boolean;people:Person[];faces:Tag[];revision:number;caption:string;place:string;activity:string;story:string;canRemember?:boolean};
type Props={viewer:string;id:string;src:string;preview?:string;close:()=>void;back?:()=>void;wait:(message:string)=>void};
type Delivery={requestId:string;job:DirectUploadJob|null;sent?:boolean;url?:string};
const fields={caption:"Caption",date:"Date",place:"Place",activity:"Occasion",photographer:"Photographer",story:"Personal note"};

async function request(viewer:string,id:string,op:string,extra:object={}){
  const response=await fetch("/api/welcome/photos/review",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({viewer,id,op,...extra})});
  if(response.status===409)throw Error("This photo changed. Reopen it to see the latest details.");
  if(response.status===422)throw Error("Face matching expired. Try again or save just the names.");
  if(!response.ok)throw Error("Couldn’t load or save details. Please try again.");
  return response.json();
}

export function PrivatePhotoReview({viewer,id,src,preview,close,back,wait}:Props){
  const [query,search]=useState("");
  const [undo,restore]=useState<Review>();
  const [status,say]=useState("");
  const [page,show]=useState<"photo"|"faces"|"details"|"notes"|"people"|"send"|"sent">("photo");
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
    request(viewer,id,"read").then(r=>{if(live){set(r);if(preview){edit(r);show("faces");}}}).catch(()=>{if(live)report("Couldn’t load details.");});
    return ()=>{live=false;};
  },[viewer,id,retry,preview]);
  const name=(personId?:string)=>review?.people.find(p=>p.id===personId)?.name;
  const names=review?.faces.map(f=>name(f.personId)).join(", ");
  const summary=[names,review?.caption,review?.date,review?.photographer&&"Photo by "+review.photographer,review?.place,review?.activity,review?.story&&"Personal note · "+review.story].filter(Boolean).join("\n");
  function cancel(){restore(undefined);search("");show("photo");report("");select(-1);hint("");}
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
    restore(r);search("");edit({...r,faces:r.faces.map((f,j)=>j===i?{...f,personId,suggestion:undefined}:f)});
    select(-1);
  }
  function save(r:Review,namesOnly=false){
    void run("Saving details…",async()=>{
      const {revision,place,activity,story,caption}=r;
      const tagged=r.faces.filter(f=>f.personId);
      const faces=tagged.map(({personId,x,y,width,height})=>({personId,x,y,width,height}));
      const remember=!namesOnly&&tagged.some(f=>f.receipt);
      const result=await request(viewer,id,"save",{revision,place,activity,story,caption,date:r.date,photographer:r.photographer,remember,faces:remember?tagged:faces});
      set({...r,faces,revision:result.revision});say("Saved · "+faces.length+" confirmed "+(faces.length===1?"name":"names"));cancel();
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
  const photo=<img className="pp-large" src={preview||src} alt="Photo" onError={()=>report("Photo unavailable.")}/>;
  const recipients=targets.map(p=>p.name).join(", ");
  const active=draft?.faces[index];
  const questions={date:"When was this taken? An approximate date is fine.",photographer:"Who took the photo?",place:"Where was this taken?",activity:names?"What was happening with "+names+"?":"What were you doing?",
    story:/ski|snowboard/i.test(draft?.activity||"")?"What made that run memorable?":draft?.place?"What do you remember most about "+draft.place+"?":"What would you like to remember?",caption:"How would you caption this photo?"};
  return <>
    {page!=="faces"&&photo}
    {(page==="faces"||page==="details"||page==="notes")&&draft&&<div className="pp-actions">
      <button type="button" aria-pressed={page==="faces"} onClick={()=>show("faces")}>People</button>
      <button type="button" aria-pressed={page==="details"} onClick={()=>show("details")}>Context</button>
      {draft.shared&&<button type="button" aria-pressed={page==="notes"} onClick={()=>show("notes")}>Stories and comments</button>}
    </div>}
    {page==="notes"&&draft?.shared&&<><PhotoNotes viewer={viewer} photo={{owner:viewer,id}}/>
      <button type="button" onClick={()=>show("faces")}>Back to people and context</button></>}
    {error&&<p role="alert">{error}</p>}
    {page==="photo"&&<>
      {summary&&<p>{summary}</p>}
      <div className="pp-actions"><button type="button" className="pp-save" onClick={close}>Done</button>
      <button type="button" onClick={share}>Share with someone</button></div>
      {review?<>{status&&<strong role="status">{status}</strong>}
        <small>{review.shared?"Uses your Photos and videos sharing preferences.":"Only you can see this photo."} Names and personal notes stay with you.</small>
        <button type="button" onClick={()=>run("Updating sharing…",async()=>{
          const result=await request(viewer,id,review.shared?"hide":"publish",{revision:review.revision});
          set({...review,...result});say("Sharing updated");
        })}>{review.shared?"Stop sharing this photo":"Share photo and context using my preferences"}</button>
        <div className="pp-actions">
          <button type="button" onClick={()=>{edit(review);show("faces");}}>{review.faces.length?"Review people":"Suggest names"}</button>
          <button type="button" onClick={()=>{edit(review);show("details");}}>Edit details</button>
        </div>{review.shared&&<PhotoNotes viewer={viewer} photo={{owner:viewer,id}}/>}</>:error?<button type="button" onClick={()=>{report("");reset(retry+1);}}>Retry details</button>:<small>Loading details…</small>}
      {back&&<button type="button" onClick={back}>Back to my photos</button>}
    </>}
    {page==="faces"&&draft&&<>
      <div className="pp-mark">
        <img src={preview||src} alt="Tap a face to add a name" onClick={e=>{
          if(draft.faces.length>=100)return;
          const box=pointAt(e.clientX,e.clientY,e.currentTarget.getBoundingClientRect());
          select(draft.faces.length);edit({...draft,faces:[...draft.faces,box]});
        }}/>
        {draft.faces.map((f,i)=><button type="button" key={i} aria-pressed={index===i} style={{left:"clamp(16%, "+f.x*100+"%, 84%)",top:"clamp(18px, "+Math.min(.94,f.y+f.height/2)*100+"%, calc(100% - 18px))"}}
          onClick={()=>select(i)}>{f.personId?name(f.personId):f.suggestion?name(f.suggestion)+"?":i+1}</button>)}
      </div>
      {notice?<strong role="status">{notice}</strong>:draft.canRemember?<>
        <small>Oracle Vision finds faces in this photo and up to three older photos you’ve named. Famailink saves an encrypted record of what each confirmed face looks like to suggest names in your photos. Remove a name and save to delete its record. You can also tap a face to name it manually.</small>
        <button type="button" onClick={()=>analyze(draft)}>Find faces and remember confirmed names</button>
      </>:<>
        <small>Oracle Vision locates faces in this photo and up to three of your privately tagged photos. Famailink compares them and suggests names. You confirm each name. Or tap a face to choose someone yourself.</small>
        <button type="button" onClick={()=>analyze(draft)}>Find faces with Oracle Vision</button></>}
      {undo&&<button type="button" onClick={()=>{edit(undo);restore(undefined);select(-1);}}>Undo name change</button>}
      {active&&<><strong>Who is this?</strong><input placeholder="Search family" aria-label="Search family" value={query} onChange={e=>search(e.target.value)}/><div className="pp-actions pp-scroll">
        {draft.people.filter(p=>p.name.toLowerCase().includes(query.trim().toLowerCase())&&!draft.faces.some((f,i)=>i!==index&&f.personId===p.id)).map(p=>
          <button type="button" key={p.id} onClick={()=>tag(draft,index,p.id)}>{p.name}</button>)}
      </div><div className="pp-actions"><button type="button" onClick={()=>tag(draft,index)}>Leave unnamed</button>
        <button type="button" onClick={()=>{restore(draft);edit({...draft,faces:draft.faces.filter((_,i)=>i!==index)});select(-1);}}>Remove marker</button></div></>}
      {draft.faces.map((f,i)=><div key={i} className="pp-actions"><strong>{i+1} · {f.personId?name(f.personId)+" ✓":f.suggestion?name(f.suggestion)+"?":"Unknown"}</strong>
        {f.suggestion&&!draft.faces.some(t=>t.personId===f.suggestion)&&<button type="button" onClick={()=>tag(draft,i,f.suggestion)}>Yes</button>}
        <button type="button" onClick={()=>select(i)}>{f.personId||f.suggestion?"Change":"Choose"}</button></div>)}
    </>}
    {page==="details"&&draft&&<>
      <div className="pp-actions">{(Object.keys(fields) as (keyof typeof fields)[]).map(k=>
        <button key={k} type="button" aria-pressed={field===k} onClick={()=>focus(k)}>{fields[k]}</button>)}</div>
      <small>{draft.shared?"Your caption and context follow your sharing preferences. Personal notes stay with you.":"Only you can see this photo."}</small><label>{questions[field]}<textarea rows={3} maxLength={400} value={draft[field]} onChange={e=>edit({...draft,[field]:e.target.value})}/></label>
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
      <button type="button" onClick={cancel}>Cancel</button>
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
