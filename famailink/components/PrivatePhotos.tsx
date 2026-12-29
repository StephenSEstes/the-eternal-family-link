/* eslint-disable @next/next/no-img-element -- Private session URLs and device previews. */
"use client";
import {useEffect,useRef,useState} from "react";
import "./private-photos.css";

const api="/api/welcome/photos";
type Entry={id:string;caption:string};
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

export function PrivatePhotos({viewer,compact=false}:{viewer:string;compact?:boolean}){
  const [mode,setMode]=useState<"add"|"list"|null>(null);
  return <div className="pp-launch">
    <button type="button" className="pp-add" onClick={()=>setMode("add")}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M15 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M3 18l5-5 3 3 4-5 5 6M20 1v7m-3.5-3.5h7"/><circle cx="8" cy="9" r="1.4"/></svg>
      Add a photo
    </button>
    {!compact&&<button type="button" onClick={()=>setMode("list")}>My photos</button>}
    {mode&&<PhotoDialog viewer={viewer} initial={mode} close={()=>setMode(null)}/>}
  </div>;
}

function PhotoDialog({viewer,initial,close}:{viewer:string;initial:"add"|"list";close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),picker=useRef<HTMLInputElement>(null);
  const [mode,setMode]=useState(initial);
  const [draft,setDraft]=useState<Draft>();
  const [caption,setCaption]=useState("");
  const [photos,setPhotos]=useState<Entry[]>([]);
  const [current,view]=useState<Entry>();
  const [more,hasMore]=useState(false);
  const [busy,wait]=useState("");
  const [error,report]=useState("");
  const [saved,setSaved]=useState(false);
  const base=api+"?viewer="+encodeURIComponent(viewer);
  const source=(photo:Entry)=>base+"&id="+encodeURIComponent(photo.id);
  useEffect(()=>{const el=dialog.current!;el.showModal();return ()=>el.close();},[]);
  useEffect(()=>()=>{if(draft)URL.revokeObjectURL(draft.url);},[draft]);
  async function load(offset:number){
    report("");wait("Loading photos…");
    try{
      const response=await fetch(base+"&offset="+offset,{cache:"no-store"});
      if(!response.ok)throw Error();
      const page=await response.json();
      setPhotos(old=>offset?[...old,...page.photos]:page.photos);hasMore(page.more);
    }catch{report("Your photos couldn’t load. Please try again.");}
    finally{wait("");}
  }
  useEffect(()=>{if(mode==="list")void load(0);
    // The list reloads on entry. Paging is explicit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[mode,viewer]);
  async function choose(file:File){
    wait("Preparing photo…");report("");
    try{
      const blob=await prepare(file);
      setDraft({blob,url:URL.createObjectURL(blob),id:crypto.randomUUID()});
    }catch{report("This photo couldn’t open. Choose a JPEG or PNG under 40 MB.");}
    finally{wait("");}
  }
  async function save(){
    if(!draft||busy)return;
    wait("Saving privately…");report("");
    const data=new FormData();
    data.append("photo",draft.blob,"photo.jpg");data.append("caption",caption.trim());data.append("id",draft.id);
    try{
      const result=await fetch(api,{method:"POST",headers:{"x-photo-viewer":encodeURIComponent(viewer)},body:data});
      if(!result.ok)throw Error();
      setSaved(true);setDraft(undefined);setCaption("");setMode("list");
    }catch{report("Couldn’t save your photo. Your preview is still here. Try again.");}
    finally{wait("");}
  }
  return <dialog className="pp-dialog" ref={dialog} aria-label="Private photos" onCancel={e=>{e.preventDefault();if(!busy)close();}}>
    <fieldset disabled={!!busy}>
      <div className="pp-heading"><h2>{mode==="add"?"Add a photo":"My photos"}</h2><button type="button" onClick={close} aria-label="Close photos">×</button></div>
      <small>Only you can see these photos. Nothing goes to Share or AI.</small>
      {mode==="add"?<>
        <input hidden type="file" ref={picker} accept="image/*" onChange={e=>{
          const file=e.target.files?.[0];e.target.value="";if(file)void choose(file);
        }}/>
        {draft&&<><img className="pp-large" src={draft.url} alt="Selected photo"/>
          <label>Caption (optional)<textarea maxLength={400} rows={2} value={caption} onChange={e=>setCaption(e.target.value)}/></label>
          <button type="button" className="pp-save" onClick={save}>Save privately</button></>}
        <button type="button" className={draft?"":"pp-choose"} onClick={()=>picker.current?.click()}>{draft?"Choose a different photo":"Choose a photo from your device"}</button>
        {!draft&&<button type="button" onClick={()=>{report("");setMode("list");}}>View my photos</button>}
      </>:current?<>
        <img className="pp-large" src={source(current)} alt={current.caption||"Private photo"} onError={()=>report("Photo unavailable.")}/>
        {current.caption&&<p>{current.caption}</p>}
        <button type="button" onClick={()=>{view(undefined);report("");}}>Back to my photos</button>
      </>:<>
        {saved&&<strong role="status">Photo saved privately</strong>}
        <button type="button" className="pp-save" onClick={()=>{report("");setSaved(false);setMode("add");}}>Add a photo</button>
        {!photos.length&&!busy&&!error&&<p>Your private photos will appear here.</p>}
        <div className="pp-grid">{photos.map((p,i)=><button type="button" key={p.id} onClick={()=>view(p)}>
          <img loading="lazy" alt={p.caption?"":"Private photo "+(i+1)} src={source(p)+"&small=1"}/>
          {p.caption&&<span>{p.caption}</span>}
        </button>)}</div>
        {(more||error)&&<button type="button" onClick={()=>load(photos.length)}>{error?"Try again":"Show more"}</button>}
      </>}
    </fieldset>
    {busy&&<p role="status">{busy}</p>}{error&&<p role="alert">{error}</p>}
  </dialog>;
}
