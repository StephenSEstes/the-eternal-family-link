/* eslint-disable @next/next/no-img-element -- Authorized photo endpoints require the member session. */
"use client";
import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {PhotoNotes,collectionRequest} from "./PhotoNotes";
import {PrivatePhotoReview} from "./PrivatePhotoReview";
import {PhotoMemories} from "./PhotoMemories";
import {emptyCollection,types,timing,type Album,type Gallery,type Item} from "@/lib/media/collections";
import "./private-photos.css";

type Scope={viewer:string;thread?:string;topic?:string;person?:string};
type Message={post:string;reply:string;author:string;text:string};
function dates(a:Album){
  return a.timing==="Every year"?"Every year · "+a.start:[a.start,a.end].filter(Boolean).join(" – ");
}
export function PhotoCollections(props:Scope){
  const [open,show]=useState(false);
  return <>
    {props.topic?<button type="button" className="chat-icon" title="Topic collections" aria-label="Topic collections" onClick={()=>show(true)}>
      <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="5" y="3" width="17" height="15" rx="3"/><path d="M2 7v11q0 3 3 3h13M6 15l4-4 3 3 3-5 5 6"/><circle cx="10" cy="7" r="1"/>
      </svg></button>:<button type="button" onClick={()=>show(true)}>Photo collections</button>}
    {open&&createPortal(<CollectionDialog {...props} close={()=>show(false)}/>,document.body)}
  </>;
}
function CollectionDialog({viewer,thread="",topic="",close}:Scope&{close:()=>void}){
  const modal=useRef<HTMLDialogElement>(null);
  const [gallery,set]=useState<Gallery>({albums:[],items:[]});
  const [current,view]=useState<Album>();
  const [editing,edit]=useState(false);
  const [item,pick]=useState<Item>();
  const [messages,link]=useState<Message[]>([]);
  const [busy,wait]=useState("Loading photos…");
  const [error,warn]=useState("");
  const [notice,say]=useState("");
  const [source,look]=useState("");
  const [query,search]=useState("");
  const [suggest,filter]=useState(false);
  const [saved,bookmarks]=useState(false);
  const start=(items:Item[]):Album=>({...emptyCollection,thread,topic,title:topic?items[0]?.source||"":"",
    id:"",revision:0,editable:true,refs:topic?items.map(p=>p.ref):[]});
  function open(album?:Album,editing=false){
    view(album);edit(editing);pick(undefined);link([]);warn("");say("");look("");search("");filter(false);bookmarks(false);
    modal.current?.scrollTo(0,0);
  }
  async function load(first=false,selected="",message=""){
    wait("Loading photos…");warn("");
    try{
      const data:Gallery=await collectionRequest(viewer,"list",{thread,topic});
      set(data);
      const found=data.albums.find(a=>a.id===selected);
      if(selected)open(found);
      else if(first&&topic&&data.albums.length<=1)open(data.albums[0]||start(data.items),!data.albums.length);
      else open();
      say(message);
    }catch{warn("Unable to open collections. Please try again.");}finally{wait("");}
  }
  useEffect(()=>{
    const el=modal.current!;el.showModal();void load(true);
    return ()=>el.close();
    // Each dialog belongs to a single mounted topic or album.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  const id=current?.id,linked=current?.topic;
  useEffect(()=>{
    if(!id||!linked||editing)return;
    let live=true;
    collectionRequest(viewer,"sources",{id}).then(data=>{if(live)link(data.text);}).catch(()=>{if(live)warn("The original conversation is unavailable.");});
    return ()=>{live=false;};
  },[id,linked,editing,viewer]);
  async function save(data:Album,remove=false){
    if(remove&&!window.confirm("Delete this collection and its comments? Original photos and messages will stay."))return;
    warn("");wait("Saving…");
    try{
      const result=await collectionRequest(viewer,remove?"delete":"save",{id:data.id,revision:data.revision,thread:data.thread,topic:data.topic,data});
      await load(false,result.id||"",remove?"Collection deleted":"Collection saved");
    }catch(e){warn((e as Error).message);}finally{wait("");}
  }
  const a=current;
  const choices=gallery.items.filter(p=>!a?.thread||p.thread===a.thread&&p.topic===a.topic);
  const photos=choices.filter(p=>a?.refs.includes(p.ref));
  const words=[a?.subject,a?.place,a?.occasion,a?.title].join(" ").toLowerCase().split(/\s+/).filter(s=>s.length>=3);
  const visible=choices.filter(p=>{
    const text=[p.caption,p.source,p.date,p.place,p.activity,p.story].join(" ").toLowerCase();
    return (!source||source===(p.topic||"library"))&&text.includes(query.trim().toLowerCase())&&(!suggest||
      words.some(w=>text.includes(w))||!!(a?.start&&p.date&&(a.timing==="Every year"?p.date.slice(5)===a.start:p.date>=a.start&&p.date<=(a.end||a.start))));
  });
  function grid(rows:Item[]){
    return <div className="pp-grid">{rows.map((p,i)=>{
      const selected=a?.refs.includes(p.ref);
      return <button type="button" key={p.ref} aria-pressed={editing?selected:undefined} onClick={()=>{
        if(editing&&a)view({...a,refs:selected?a.refs.filter(r=>r!==p.ref):[...a.refs,p.ref]});
        else{pick(p);modal.current?.scrollTo(0,0);}
      }}>
        <img loading="lazy" alt={"Photo "+(i+1)} src={p.src+(p.photo?"&small=1":"")}/>
        <span>{editing&&selected?"✓ ":""}{p.caption||p.source||"Photo"}</span>
        {!editing&&a&&<small>{[p.date||dates(a),p.place||a.place,p.activity||a.occasion].filter(Boolean).join(" · ")}</small>}
      </button>;
    })}</div>;
  }
  const back=()=>{pick(undefined);if(a)void load(false,a.id);};
  const savedItems=gallery.items.filter(p=>p.bookmarked);
  return <div className="pp-launch"><dialog ref={modal} className="pp-dialog" aria-label="Photo collections" onCancel={e=>{e.preventDefault();if(!busy)close();}}>
    <fieldset disabled={!!busy}>
      <div className="pp-heading"><h2>{item?"Photo":editing?a?.id?"Edit collection":"New collection":a?.title||"Photo collections"}</h2>
        <button type="button" onClick={close} aria-label="Close collections">×</button></div>
      {busy&&<p role="status">{busy}</p>}{notice&&<p role="status">{notice}</p>}
      {error&&<p role="alert">{error}</p>}
      {item?<>{a&&<small>From {a.title} · {[item.date||dates(a),item.place||a.place,item.activity||a.occasion].filter(Boolean).join(" · ")}</small>}
        {item.post?<PhotoMemories fileId={item.file} postId={item.post} close={back}/>:
          item.photo?.owner===viewer?<PrivatePhotoReview viewer={viewer} src={item.src} id={item.photo.id} close={back} wait={wait}/>:
            <><img className="pp-large" src={item.src} alt={item.caption}/><p>{item.caption}</p><PhotoNotes viewer={viewer} photo={item.photo}/><button onClick={back}>Back</button></>}
      </>:!a?<>{!topic&&savedItems.length>0&&<><button onClick={()=>bookmarks(!saved)} aria-expanded={saved}>Saved from Share · {savedItems.length}</button>{saved&&grid(savedItems)}</>}
        {gallery.albums.map(album=><button key={album.id} onClick={()=>open(album)}>{album.title} · {album.refs.length} photos</button>)}
        {!busy&&!gallery.items.length&&<p>Add a photo or open a Share topic with pictures to get started.</p>}
        {!!gallery.items.length&&<button className="pp-save" onClick={()=>open(start(gallery.items),true)}>New collection</button>}
        {error&&<button onClick={()=>load(true)}>Try again</button>}
      </>:editing?<>
        <small>{a.topic?"Only people with access to this topic can view it.":"Your Photos and videos preferences apply to this collection. Each photo keeps its own audience."}</small>
        <label>Title<input maxLength={200} value={a.title} onChange={e=>view({...a,title:e.target.value})}/></label>
        <label>Collection type<select value={a.type} onChange={e=>view({...a,type:e.target.value})}>{types.map(t=><option key={t}>{t}</option>)}</select></label>
        <label>Timing<select value={a.timing} onChange={e=>view({...a,timing:e.target.value,start:"",end:""})}>{timing.map(t=><option key={t}>{t}</option>)}</select></label>
        {a.timing!=="No dates"&&<label>{a.timing==="Every year"?"Month and day (MM-DD)":"Date"}<input type={a.timing==="Every year"?"text":"date"} value={a.start} onChange={e=>view({...a,start:e.target.value})}/></label>}
        {a.timing==="Date range"&&<label>Through<input type="date" value={a.end} min={a.start} onChange={e=>view({...a,end:e.target.value})}/></label>}
        {(["subject","place","occasion"] as const).map((k,i)=><label key={k}>{["Person or subject","Place","Occasion"][i]}<input maxLength={200} value={a[k]} onChange={e=>view({...a,[k]:e.target.value})}/></label>)}
        <label>Shared story<textarea maxLength={6000} value={a.story} onChange={e=>view({...a,story:e.target.value})}/></label>
        <strong>{a.refs.length} selected · Individual details take priority</strong>
        {!a.topic&&<label>Look in<select value={source} onChange={e=>look(e.target.value)}><option value="">All photos</option><option value="library">Family photos</option>
          {[...new Map(choices.filter(p=>p.topic).map(p=>[p.topic,p.source]))].map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></label>}
        <input placeholder="Find photos" aria-label="Find photos" value={query} onChange={e=>search(e.target.value)}/>
        <div className="pp-actions"><button aria-pressed={suggest} onClick={()=>filter(!suggest)}>Suggestions</button>
          <button onClick={()=>view({...a,refs:[...new Set([...a.refs,...visible.map(p=>p.ref)])]})}>Select all shown</button>
          <button onClick={()=>view({...a,refs:[]})}>Clear</button></div>
        {visible.length?grid(visible):<small>No matching photos</small>}
        {error&&<p role="alert">{error}</p>}
        <button className="pp-save" disabled={!a.title.trim()||!a.refs.length} onClick={()=>save(a)}>Save collection</button>
        <button onClick={()=>open(gallery.albums.find(x=>x.id===a.id))}>Cancel</button>
        {a.id&&<button onClick={()=>save(a,true)}>Delete collection</button>}
      </>:<>
        <small>{[a.type,a.subject,dates(a),a.place,a.occasion].filter(Boolean).join(" · ")}</small>
        {a.story&&<p>{a.story}</p>}
        {a.editable&&<button onClick={()=>open(a,true)}>{a.thread&&choices.length>photos.length?"Edit collection · "+(choices.length-photos.length)+" more photos available":"Edit collection"}</button>}
        {grid(photos)}
        {a.thread&&<details><summary>From the topic · {messages.length} messages and replies</summary>
          {messages.map(m=><p key={m.post+":"+m.reply}><b>{m.author}</b> {m.text}</p>)}
          <a href={"/conversations?"+new URLSearchParams({circleId:a.thread,conversationId:a.topic})}>Open original topic</a></details>}
        <PhotoNotes key={a.id} viewer={viewer} id={a.id}/>
        <button onClick={()=>open()}>All collections</button>
      </>}
      {topic&&<button onClick={close}>Back to Share</button>}
    </fieldset>
  </dialog></div>;
}
