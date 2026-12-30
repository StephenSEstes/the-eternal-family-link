"use client";
import {useRef,useState} from "react";
import type {LibraryPhoto} from "@/lib/media/photo-access.server";
import {emptyDetails, type MemoryData,type Face,type Precision,validDate} from "@/lib/media/memories";
import {sendCalendarMessage} from "@/lib/conversations/compose";
import {sendDirectUpload,type DirectUploadJob} from "@/lib/media/direct-upload.client";

type Person={id:string;name:string};

export type DevicePhoto={viewer:string;photo:LibraryPhoto;src:string};
export type PhotoData=MemoryData & {
  library?:DevicePhoto;readOnly?:boolean;shared?:boolean;canRemember?:boolean;
  personal?:string;occasion?:string;freeDate?:string;
};
type Delivery={requestId:string;job:DirectUploadJob|null;sent?:boolean;url?:string};

export async function libraryRequest(viewer:string,id:string,op:string,extra:object={}){
  const response=await fetch("/api/welcome/photos/review",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({viewer,id,op,...extra})});
  if(response.status===409)throw Error("This photo changed. Reopen it to see the latest details.");
  if(response.status===422)throw Error("Face matching expired. Try again or save just the names.");
  if(!response.ok)throw Error("Couldn’t load or save details. Please try again.");
  return response.json();
}


// Adapt owner reviews and the much smaller reader projection to one viewer.
// The original photo route continues to authorize media and edits separately.
export async function readLibrary(input:DevicePhoto):Promise<PhotoData>{
  const {viewer,photo,src}=input;
  const readOnly=viewer!==photo.owner;
  const raw=readOnly?photo:await libraryRequest(viewer,photo.id,"read");
  const people=(raw.people||[]).map(({id,name}:Person)=>({personId:id,displayName:name}));
  const faces:Face[]=raw.faces||[];
  const details=emptyDetails();
  details.location=raw.place||"";
  details.photographer=raw.photographer||"";
  const date=raw.date||"";
  const precision:Precision=raw.datePrecision||(["exact","month","year"] as const).find(p=>validDate(date,p))||"unknown";
  return {library:input,viewer,readOnly,shared:!!raw.shared,canRemember:!!raw.canRemember,
    personal:readOnly?"":raw.story||"",occasion:raw.activity||"",freeDate:precision==="unknown"?date:"",
    contributor:photo.author,caption:"",label:raw.caption||"",photoDate:precision==="unknown"?"":date,description:"",
    review:{revision:raw.revision||0,faces,details,precision,source:precision==="unknown"?"unknown":"manual"},
    landmarkEnabled:false,people,taggedPeople:people.filter((p:{personId:string})=>faces.some(f=>f.personId===p.personId)),
    fileId:photo.id,postId:"",circleId:"",conversationId:"",group:"",topic:"",url:src,replies:[]};
}

export function SendPhoto({viewer,src,ids,close,run,wait}:{
  viewer:string;src:string;ids:string[];close:()=>void;
  run:(message:string,fn:()=>Promise<void>)=>Promise<void>;wait:(message:string)=>void;
}){
  const [page,show]=useState("start");
  const cancel=()=>show("start");
  const [contacts,directory]=useState<Person[]>([]);
  const [targets,choose]=useState<Person[]>([]);
  const [message,write]=useState("");
  const deliveries=useRef(new Map<string,Delivery>());
  const [locked,lock]=useState(false);

  function share(){
    void run("Loading people…",async()=>{
      const res=await fetch("/api/conversations/directory",{cache:"no-store"});
      if(!res.ok)throw Error("Couldn’t load your Share contacts.");
      const rows:{personId:string;displayName:string}[]=(await res.json()).people;
      const tagged=new Set(ids);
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

  const recipients=targets.map(p=>p.name).join(", ");
  return <section>
    {page==="start"&&<button type="button" onClick={share}>Share with someone</button>}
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
  </section>;
}
