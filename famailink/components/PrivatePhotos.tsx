/* eslint-disable @next/next/no-img-element -- Private session URLs and device previews. */
"use client";
import {useEffect,useRef,useState} from "react";
import {PrivatePhotoReview} from "./PrivatePhotoReview";
import {PhotoNotes} from "./PhotoNotes";
import {PhotoCollections} from "./PhotoCollections";
import type {LibraryPhoto} from "@/lib/media/photo-access.server";
import "./private-photos.css";

const api="/api/welcome/photos";
type Entry=LibraryPhoto;
type Draft={id:string;blob:Blob;url:string};

async function prepare(file:File){
  if(file.size>40000000||!file.type.startsWith("image/")||file.type==="image/svg+xml")throw Error();
  const src=URL.createObjectURL(file);
  try{
    const img=new Image();
    img.src=src;
    await img.decode();
    const scale=Math.min(1,2048/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext("2d");
    if(!ctx)throw Error();
    ctx.fillStyle="white";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const jpeg=(quality:number)=>new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(),"image/jpeg",quality));
    let blob=await jpeg(.91);
    if(blob.size>4000000)blob=await jpeg(.76);
    if(blob.size>4000000)throw Error();
    return blob;
  }finally{URL.revokeObjectURL(src);}
}

export function FamilyPhoto({viewer,photo,src,back}:{viewer:string;photo:LibraryPhoto;src:string;back:()=>void}){
  return <><img className="pp-large" alt={photo.caption||"Family photo"} src={src}/>
    <strong>{photo.caption}</strong><small>Shared by {photo.author}</small>
    <p>{[photo.date,photo.place,photo.activity,photo.photographer&&"Photo by "+photo.photographer].filter(Boolean).join(" · ")}</p>
    <PhotoNotes viewer={viewer} photo={photo}/><button type="button" onClick={back}>Back to photos</button></>;
}

export function PrivatePhotos({viewer,person="",mayUpload=true}:{viewer:string;person?:string;mayUpload?:boolean}){
  const picker=useRef<HTMLInputElement>(null);
  const [eligible,setEligible]=useState("");
  const [selection,select]=useState<File|"list">();
  const base=api+"?viewer="+encodeURIComponent(viewer)+(person?"&person="+encodeURIComponent(person):"");
  useEffect(()=>{
    if(!person)return;
    const controller=new AbortController();
    fetch(base+"&check=1",{signal:controller.signal}).then(r=>r.json()).then(v=>{
      if(v.eligible!==undefined&&!controller.signal.aborted)setEligible((v.eligible?"":"browse:")+base);
    }).catch(()=>{});
    return ()=>controller.abort();
  },[base,person]);
  if(person&&eligible!==base&&eligible!=="browse:"+base)return null;
  const upload=person?eligible===base:mayUpload;
  return <div className="pp-launch">
    <input hidden type="file" ref={picker} accept="image/*" onChange={e=>{
      const file=e.target.files?.[0];e.target.value="";if(file)select(file);
    }}/>
    {upload&&<button type="button" className="pp-add" onClick={()=>picker.current?.click()}><span aria-hidden="true">＋</span>Add a photo</button>}
    <button type="button" onClick={()=>select("list")}>Photos</button>
    <PhotoCollections viewer={viewer} person={person}/>
    {upload&&<small style={{width:"100%"}}>Adding a photo saves it immediately using your Photos and videos sharing preferences.</small>}
    {selection&&<PhotoDialog viewer={viewer} person={person} base={base} selection={selection} close={()=>select(undefined)}/>}
  </div>;
}

function PhotoDialog({viewer,person,base,selection,close}:{viewer:string;person:string;base:string;selection:File|"list";close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const started=useRef(false);
  const [draft,setDraft]=useState<Draft>();
  const [photos,setPhotos]=useState<Entry[]>([]);
  const [current,view]=useState<Entry>();
  const [more,hasMore]=useState(false);
  const [busy,wait]=useState("");
  const [error,report]=useState("");
  const source=(photo:Entry)=>base+"&owner="+encodeURIComponent(photo.owner)+"&id="+encodeURIComponent(photo.id);
  useEffect(()=>{const el=dialog.current!;el.showModal();return ()=>el.close();},[]);
  useEffect(()=>()=>{if(draft)URL.revokeObjectURL(draft.url);},[draft]);
  async function load(offset:number){
    report("");wait("Loading photos…");
    try{
      const response=await fetch(base+"&family=1&offset="+offset,{cache:"no-store"});
      if(!response.ok)throw Error();
      const page=await response.json();
      setPhotos(old=>offset?[...old,...page.photos]:page.photos);hasMore(page.more);
    }catch{report("Your photos couldn’t load. Please try again.");}
    finally{wait("");}
  }
  async function save(item:Draft){
    wait("Saving photo…");report("");
    const data=new FormData();
    data.append("scope","preferences");data.append("photo",item.blob,"photo.jpg");data.append("id",item.id);data.append("person",person);
    try{
      const result=await fetch(api,{method:"POST",headers:{"x-photo-viewer":encodeURIComponent(viewer)},body:data});
      if(!result.ok)throw Error();
      view({id:item.id,caption:"",author:"You",owner:viewer,shared:true,place:"",activity:"",photographer:"",date:""});
    }catch{report("Couldn’t confirm your save. Please try again.");}
    finally{wait("");}
  }
  async function choose(file:File){
    wait("Preparing photo…");
    try{
      const blob=await prepare(file);
      const item={blob,url:URL.createObjectURL(blob),id:crypto.randomUUID()};
      setDraft(item);
      await save(item);
    }catch{report("Couldn’t open this photo. Choose a JPEG or PNG under 40 MB.");wait("");}
  }
  useEffect(()=>{
    if(started.current)return;
    started.current=true;
    if(selection==="list")void load(0);else void choose(selection);
    // One picker selection per dialog, including under Strict Mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  return <dialog className="pp-dialog" ref={dialog} aria-label="Photos" onCancel={e=>{e.preventDefault();if(!busy)close();}}>
    <fieldset disabled={!!busy}>
      <div className="pp-heading"><h2>{current?draft?"Photo saved":"Photo":selection==="list"?"Photos":"Add a photo"}</h2><button type="button" onClick={close} aria-label="Close photos">×</button></div>
      {current?current.owner!==viewer?<FamilyPhoto viewer={viewer} photo={current} src={source(current)} back={()=>view(undefined)}/>:<PrivatePhotoReview viewer={viewer} id={current.id} src={source(current)} preview={draft?.url} close={close} wait={wait}
        back={selection==="list"?()=>{view(undefined);void load(0);}:undefined}/>:
      selection!=="list"?draft&&<><img className="pp-large" src={draft.url} alt="Selected photo"/>
        {error&&<button type="button" onClick={()=>save(draft)}>Retry save</button>}</>:<>
        {!photos.length&&!busy&&!error&&<p>Photos you add or receive will appear here.</p>}
        <div className="pp-grid">{photos.map((p,i)=><button type="button" key={p.owner+p.id} onClick={()=>{report("");view(p);}}>
          <img loading="lazy" alt={p.caption?"":"Photo "+(i+1)} src={source(p)+"&small=1"}/>
          <span>{p.caption||p.author}</span>
        </button>)}</div>
        {(more||error)&&<button type="button" onClick={()=>load(photos.length)}>{error?"Try again":"Show more"}</button>}
      </>}
    </fieldset>
    {busy&&<p role="status">{busy}</p>}{error&&<p role="alert">{error}</p>}
  </dialog>;
}
