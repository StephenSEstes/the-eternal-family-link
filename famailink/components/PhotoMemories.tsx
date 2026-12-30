/* eslint-disable @next/next/no-img-element -- Private media uses the signed-in member's session. */
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {createPortal} from "react-dom";
import {libraryRequest,readLibrary,SendPhoto,type DevicePhoto,type PhotoData} from "./LibraryPhotoSource";
import {PhotoNotes} from "./PhotoNotes";
import { ShareDialog } from "./ShareUI";
import { ActionFeedback } from "./ActionFeedback";
import { FamilyStory, MemorySummary, PlaceFields, dayInReply } from "./PlaceMemory";
import {
  detailKeys,
  emptyDetails,
  validDetails,
  type DetailKey,
  type Evidence,
  pointAt,
  precisionLabels,
  validDate,
  type MemoryPerson,
  type Precision,
  type Region,
  type Suggestions,
} from "@/lib/media/memories";
import "./memories.css";

export type Saved = {
  taggedPeople: MemoryPerson[];
  media: { label: string; description: string; photoDate: string };
};
type Props = { library?:DevicePhoto; fresh?:boolean; navigation?:React.ReactNode; actions?:React.ReactNode;
  inherited?:{title:string;story:string;place:string;occasion:string;date:string}; fileId?: string; postId?: string; close: () => void; saved?: (value: Saved) => void };
type Spot = Region & { personId?: string; suggestion?: string; receipt?: string };
const url = (fileId = "", postId = "") => "/api/memories?" + new URLSearchParams({ fileId, postId });
const encode = encodeURIComponent;

export function MemoryButton({ fileId }: { fileId?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="secondary-button memory-launch" onClick={() => setOpen(true)}>
        {fileId ? "Photo Memories" : "Help identify a photo"}
      </button>
      {open && <PhotoViewer fileId={fileId} close={() => setOpen(false)} />}
    </>
  );
}

export function PhotoViewer(props:Props){
  const key=JSON.stringify([props.library?.viewer,props.library?.photo.owner,props.library?.photo.id,props.fileId,props.postId]);
  return createPortal(<PhotoSession key={key} {...props}/>,document.body);
}

function PhotoSession(props:Props){
  const {library,fileId,postId,close}=props;
  const [data,setData]=useState<PhotoData>();
  const [busy,setBusy]=useState("");
  const [version,retry]=useState(0);
  const [state,status]=useState("loading");
  const [fresh,start]=useState(!!props.fresh);
  const [notice,say]=useState("");
  const [editKey,reset]=useState(0);
  const input=useRef(library);
  useEffect(()=>{
    const control=new AbortController();
    async function open(){
      if(input.current)return readLibrary(input.current);
      const response=await fetch(url(fileId,postId),{signal:control.signal,cache:"no-store"});
      if(!response.ok)throw Error(response.status===404?"empty":"error");
      return response.json();
    }
    open().then(result=>{if(!control.signal.aborted)setData(result);}).catch(e=>{
      if(!control.signal.aborted)status(e.message==="empty"?"empty":"error");
    });
    return ()=>control.abort();
  },[fileId,postId,version]);
  return <ShareDialog title="Photo" close={close} busy={!!busy}>
    {data?<Editor {...props} key={editKey} data={data} fresh={fresh} busy={busy} setBusy={setBusy} notice={notice}
      finish={(record,message)=>{
        setData(record);say(message);start(false);reset(v=>v+1);
      }}/>:
      state==="loading"?<ActionFeedback pending="Opening photo…"/>:
      <div role="status">{state==="empty"?fileId||postId?"This photo is no longer available.":"No shared photos waiting for review.":"The photo couldn’t load."}
        <button onClick={()=>{status("loading");retry(v=>v+1);}}>Try again</button>{props.navigation}
      </div>}
  </ShareDialog>;
}

const sections=["People","Context","Stories","Comments"] as const;
function Editor({data,close,saved,busy,setBusy,fresh,finish,notice,navigation,actions,inherited}:Props & {
  data:PhotoData;busy:string;setBusy:(status:string)=>void;notice:string;
  finish:(record:PhotoData,notice:string)=>void;
}){
  const library=data.library;
  const viewer=data.viewer||"";
  const [editing,startEdit]=useState(!!fresh&&!data.readOnly);
  const [tab,select]=useState<typeof sections[number]>("People");
  const [undo,remember]=useState<{spots:Spot[];ids:string[]}>();
  const [occasion,occasionText]=useState(data.occasion||data.review.details?.occasion||"");
  const [personal,note]=useState(data.personal||"");
  const [freeDate,free]=useState(data.freeDate||"");
  const [savedNotice,announce]=useState(notice||(fresh?"Photo saved. Add details below.":""));
  const audience=library?data.readOnly?"Shared by "+data.contributor:data.shared?"Your Photos and videos sharing preferences":"Only you":[data.group,data.topic].filter(Boolean).join(" · ");
  const scroll=useRef<HTMLDivElement>(null);
  const top=()=>scroll.current?.closest("dialog")?.scrollTo?.(0,0);
  useEffect(()=>{top();},[]);
  const [spots, setSpots] = useState<Spot[]>(data.review.faces);
  const [active, setActive] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [ids, setIds] = useState(data.taggedPeople.map((p) => p.personId));
  const [label, setLabel] = useState(data.label);
  const [description, setDescription] = useState(data.description);
  const [date, setDate] = useState(data.photoDate);
  const [precision, setPrecision] = useState(data.review.precision);
  const [source, setSource] = useState(data.review.source);
  const [match, setMatch] = useState(!library||!!data.canRemember);
  const [landmarks, setLandmarks] = useState(false);
  const [details, setDetails] = useState(data.review.details ?? emptyDetails);
  const [reviewing, setReviewing] = useState(false);
  const reviewButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (reviewing) reviewButton.current?.focus();
  }, [reviewing]);
  function changeDetail(key: DetailKey, value: string, evidence: Evidence) {
    setDetails((prev) => ({
      ...prev,
      [key]: value,
      evidence: { ...prev.evidence, [key]: value ? evidence : undefined },
    }));
  }
  function changeStory(text: string, evidence: Evidence) {
    setDescription(text);
    setDetails((prev) => ({ ...prev, evidence: { ...prev.evidence, story: text ? evidence : undefined } }));
  }
  function applyDate(value: string, evidence: typeof source) {
    setPrecision("exact");
    setDate(value);
    setSource(evidence);
  }
  const [suggestions, setSuggestions] = useState<Suggestions>();
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState("");
  const [replies, setReplies] = useState(data.replies);
  const [imageError, setImageError] = useState(false);
  const [ratio, setRatio] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const lock = useRef(false);
  const picker = useRef<HTMLInputElement>(null);
  const questionField = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (asking) questionField.current?.focus();
  }, [asking]);
  useEffect(() => {
    if (active !== null) picker.current?.focus();
  }, [active]);
  const people = new Map([...data.taggedPeople, ...data.people].map((p) => [p.personId, p.displayName]));
  const base =
    "/api/conversations/circles/" +
    encode(data.circleId) +
    "/conversations/" +
    encode(data.conversationId) +
    "/posts/" +
    encode(data.postId);
  const pending = spots.filter((s) => s.suggestion && !s.personId && !ids.includes(s.suggestion));
  const selected = active === null ? null : spots[active];
  const cropSize = selected ? Math.max(selected.width * ratio, selected.height, 0.05) * 1.6 : 1;
  const options = data.people
    .filter(
      (p) =>
        (active !== -1 || !ids.includes(p.personId)) &&
        p.displayName.toLowerCase().includes(query.trim().toLowerCase()),
    )
    .slice(0, 50);
  const openSpot = (i: number | null) => {
    setActive(i);
    setQuery("");
  };
  function place(i: number, id: string) {
    remember({ids,spots});
    const previous = spots[i]?.personId;
    setIds([...new Set([...ids.filter((x) => x !== previous), id])]);
    setSpots(
      spots.map((s, j) =>
        i === j
          ? { ...s, personId: id, suggestion: undefined }
          : s.personId === id
            ? { ...s, personId: undefined }
            : s,
      ),
    );
    openSpot(null);
  }
  function remove(id: string) {
    remember({ids,spots});
    setIds(ids.filter((x) => x !== id));
    setSpots(spots.filter((s) => s.personId !== id));
    openSpot(null);
  }
  async function run(text: string, task: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(text);
    setError("");
    setMessage("");
    try {
      await task();
    } catch (e) {
      setError(
        e instanceof TypeError ? "Connection interrupted. Your draft is still here." : (e as Error).message,
      );
    } finally {
      lock.current = false;
      setBusy("");
    }
  }
  async function analyze() {
    const search = landmarks && data.landmarkEnabled && spots.length === 0;
    setLandmarks(false);
    const result:Suggestions=library?
      await libraryRequest(viewer,data.fileId,"analyze",{consent:true,match,remember:match,revision:data.review.revision}):
      await fetch(url(data.fileId,data.postId),{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({match,remember:match,...(search?{landmarks:true}:{})})
      }).then(res=>{
        if(!res.ok)throw Error("Analysis unavailable. You can still tap the photo and enter details.");
        return res.json();
      });
    const keep = spots.filter((s) => s.personId);
    const fresh = result.faces.filter(
      (f) => !keep.some((s) => Math.abs(s.x - f.x) < s.width / 2 && Math.abs(s.y - f.y) < s.height / 2),
    );
    const identified=keep.map(s=>{
      const matches=result.faces.filter(f=>Math.abs(s.x-f.x)<s.width/2&&Math.abs(s.y-f.y)<s.height/2);
      const match=matches[0];
      if(matches.length!==1||!match.receipt||keep.some(other=>other!==s&&Math.abs(other.x-match.x)<other.width/2&&Math.abs(other.y-match.y)<other.height/2))return s;
      return {...match,personId:s.personId,suggestion:undefined};
    });
    remember({spots,ids});
    setSpots([...identified, ...fresh]);
    setSuggestions(result);
    if(!library&&!result.faces.length)select("Context");
    openSpot(null);
    setMessage(
      result.notice ||
        (fresh.length || keep.length
          ? "Review the suggestions before saving."
          : "Review the place, camera and family story. Only details you choose will be saved."),
    );
  }
  function reviewedDetails() {
    const draft = { ...details, evidence: { ...details.evidence } };
    for (const key of detailKeys) {
      draft[key] = draft[key].trim();
      if (!draft[key]) delete draft.evidence[key];
    }
    if (!description.trim()) delete draft.evidence.story;
    if(occasion.trim())draft.occasion=occasion.trim();else delete draft.occasion;
    return draft;
  }
  function review() {
    if (!validDate(date, precision)) return setError("Check the photo date or choose Unknown.");
    if (!library&&!validDetails(reviewedDetails())) return setError("Check the place and photographer fields.");
    setError("");
    setMessage("");
    setReviewing(true);
  }
  async function save(namesOnly=false) {
    if (!validDate(date, precision)) throw Error("Check the photo date or choose Unknown.");
    const faces = spots.flatMap(({ personId, x, y, width, height, receipt }) =>
      personId ? [{ personId, x, y, width, height, ...(!namesOnly&&match&&receipt?{receipt}:{}) }] : [],
    );
    const review={revision:data.review.revision,faces,precision,source:date?source:"unknown" as const,details:reviewedDetails()};
    let taggedPeople=ids.map(personId=>({personId,displayName:people.get(personId)||"Linked relative"}));
    let revision=review.revision+1;
    if(library){
      const result=await libraryRequest(viewer,data.fileId,"save",{
        revision:review.revision,faces,remember:faces.some(f=>f.receipt),caption:label,story:personal,activity:occasion.trim(),
        date:freeDate||date,...(date?{datePrecision:precision}:{}),place:details.location.trim(),photographer:details.photographer.trim()
      });
      revision=result.revision;
    }else{
      const response=await fetch(base+"/tags",{
        method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({personIds:ids,label,description,photoDate:date,review})
      });
      if(response.status===409)throw Error("This review changed or expired. Reopen the photo to review the latest details.");
      if(!response.ok)throw Error("Couldn’t save. Check your access and retry.");
      const result:Saved=await response.json();
      taggedPeople=result.taggedPeople;
      saved?.(result);
    }
    finish({...data,replies,taggedPeople,label,description,photoDate:date,personal,freeDate,occasion:occasion.trim(),
      review:{...review,revision,faces:faces.map(({personId,x,y,width,height})=>({personId,x,y,width,height}))}},
      "Photo saved · "+ids.length+" confirmed "+(ids.length===1?"name":"names"));
  }
  async function ask() {
    const res = await fetch(base + "/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentText: question.trim() }),
    });
    if (!res.ok) throw Error("Couldn’t confirm your question. Check the conversation before retrying.");
    setQuestion("");
    setAsking(false);
    setMessage("Question posted as a reply to this photo.");
    setReplies([{ author: "You", text: question }, ...replies]);
  }
  function changePrecision(p: Precision) {
    free("");setPrecision(p);
    setSource(p === "unknown" ? "unknown" : "manual");
    setDate(
      p === "unknown" ? "" : date.slice(0, p === "year" || p === "approx" ? 4 : p === "exact" ? 10 : 7),
    );
  }
  const year = precision === "year" || precision === "approx";
  const thread =
    "/conversations?" + new URLSearchParams({ circleId: data.circleId, conversationId: data.conversationId });

  const summary=<>
    <MemorySummary details={reviewedDetails()} label={label} story={description} date={freeDate||date}
      precision={precision} names={ids.map(id=>people.get(id)||"Linked relative")}/>
    {occasion&&<p><b>Occasion</b> · {occasion}</p>}
    {personal&&<p><b>Personal note · Only you</b><br/>{personal}</p>}
    {inherited&&<section className="pm-inherited">
      <strong>From collection · {inherited.title}</strong>
      <span>{[!date&&!freeDate&&inherited.date,!details.location&&inherited.place,!occasion&&inherited.occasion].filter(Boolean).join(" · ")}</span>
      {inherited.story&&<p>{inherited.story}</p>}
    </section>}
  </>;
  const notes=(section:"story"|"comment"|"overview")=>viewer&&(!library||data.shared)?
    <PhotoNotes key={section} viewer={viewer} post={data.postId||undefined} photo={library?.photo} section={section} onBusy={setBusy}/>:null;
  const openEdit=(section:typeof sections[number])=>{
    select(section);startEdit(true);announce("");openSpot(null);top();
  };
  const picture=<a className="pm-original" href={data.url} target="_blank" rel="noreferrer" aria-label="Open original photo">
    <img src={data.url} alt={label||data.caption||"Photo"} onError={()=>setImageError(true)}/>
  </a>;
  if(imageError)return <div className="pm-panel" role="alert">This photo is unavailable. Reopen it to check access.<button onClick={close}>Close</button></div>;
  if(reviewing)return <div className="pm-panel" ref={scroll}>
    <h3>Review photo</h3><small>{audience}</small>
    <ActionFeedback pending={busy} message={error} error={!!error}/>
    <div className="pm-body">{picture}<section>{summary}
      {!details.photographer.trim()&&<small>No photographer credit. The original contributor stays on the photo.</small>}
      {library&&<small>Names and personal notes stay with you.</small>}
    </section></div>
    <div className="pm-bar pm-actions">
      <button ref={reviewButton} disabled={!!busy} onClick={()=>{setReviewing(false);setError("");}}>Back to edit</button>
      {library&&error.includes("matching expired")&&spots.some(s=>s.receipt)&&<button disabled={!!busy} onClick={()=>void run("Saving…",()=>save(true))}>Save names only</button>}
      <button disabled={!!busy} className="primary-button" onClick={()=>void run("Saving photo…",()=>save())}>Confirm &amp; save</button>
    </div>
  </div>;
  return <div ref={scroll} className="pm-panel">
    <div className="pm-bar"><small>{audience}{data.contributor&&!library&&" · Shared by "+data.contributor}</small>
      {!editing&&!data.readOnly&&<button className="primary-button" onClick={()=>openEdit("People")} disabled={!!busy}>Edit</button>}
    </div>
    <ActionFeedback pending={busy} message={error||message||savedNotice} error={!!error}/>
    {editing&&<nav className="pm-tabs" aria-label="Edit photo">
      {sections.filter(k=>!data.readOnly||k==="Stories"||k==="Comments").map(k=><button key={k} type="button" disabled={!!busy} aria-pressed={tab===k} onClick={()=>{select(k);openSpot(null);setAsking(false);}}>{k}</button>)}
    </nav>}
    <fieldset className="pm-body" disabled={!!busy}>
      <section>
        {editing&&tab==="People"?(
            <div className="pm-image">
              <button
                className="pm-tap"
                aria-label="Tap a face to identify someone"
                onClick={(e) => {
                  if (!e.detail && !library) {
                    openSpot(-1);
                    return;
                  }
                  if(!e.detail||spots.length>=100)return;
                  const box = e.currentTarget.getBoundingClientRect();
                  const keep = spots.filter((s) => s.personId || s.suggestion || s !== selected);
                  setSpots([...keep, pointAt(e.clientX, e.clientY, box)]);
                  openSpot(keep.length);
                }}
              >
                <img
                  src={data.url}
                  alt={description || label || "Shared photo"}
                  onError={() => setImageError(true)}
                  onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight || 1)}
                />
              </button>
              {spots.map((spot, i) => {
                const name = spot.personId
                  ? people.get(spot.personId)
                  : spot.suggestion && !ids.includes(spot.suggestion)
                    ? people.get(spot.suggestion)
                    : "Who";
                return (
                  <button
                    key={i}
                    className="pm-spot"
                    aria-label={"Review face " + (i + 1) + ", " + name}
                    aria-pressed={active === i}
                    style={{
                      left: spot.x * 100 + "%",
                      top: spot.y * 100 + "%",
                      width: spot.width * 100 + "%",
                      height: spot.height * 100 + "%",
                    }}
                    onClick={() => openSpot(i)}
                  >
                    <span
                      className={spot.personId ? "pm-confirmed" : ""}
                      style={{ transform: spot.y > 0.8 ? "translateY(-45%)" : undefined }}
                    >
                      {name?.split(" ")[0]}
                      {spot.personId ? " ✓" : "?"}
                    </span>
                  </button>
                );
              })}
            </div>
        ):picture}
        {!editing&&navigation}
      </section>
      <section>
        {!editing?<>{summary}
          {data.caption&&data.caption!==label&&<p><b>From Share</b><br/>{data.caption}</p>}
          {!label&&!ids.length&&!description&&!data.caption&&!date&&!details.location&&!occasion&&!personal&&!inherited&&
            <small>{data.readOnly?"No photo details yet.":"No details yet. Choose Edit to add names or context."}</small>}
          {notes("overview")}
          {data.readOnly&&<div className="pm-bar">
            <button onClick={()=>openEdit("Stories")}>Add a story</button>
            <button onClick={()=>openEdit("Comments")}>Add a comment</button>
          </div>}
          {!library&&!!replies.length&&<details><summary>From the topic · {replies.length} recent replies</summary>
            {replies.map((r,i)=><p key={i}><b>{r.author}</b> {r.text}</p>)}<Link href={thread}>Open conversation</Link></details>}
          {library&&!data.readOnly&&<details><summary>Sharing</summary>
            <p>Names and personal notes stay with you.</p>
            <button onClick={()=>void run("Updating sharing…",async()=>{
              const result=await libraryRequest(viewer,data.fileId,data.shared?"hide":"publish",{revision:data.review.revision});
              finish({...data,shared:result.shared,review:{...data.review,revision:result.revision}},"Sharing updated");
            })}>{data.shared?"Stop sharing this photo":"Share photo and context using my preferences"}</button>
            <SendPhoto viewer={viewer} src={library.src} ids={ids} run={run} wait={setBusy} close={close}/>
          </details>}
          {actions}
        </>:tab==="People"?<>
          <small>{library?"Only you can see these names.":"Names are visible in this conversation."} Confirm suggestions before saving.</small>
          <div className="pm-picker">
            <button className="primary-button" onClick={()=>void run("Checking photo…",analyze)}>Analyze photo</button>
            <small>Oracle Vision finds faces{!library?" and checks camera and place clues":""}. You can also tap a face to name it yourself.</small>
            {(!library||data.canRemember)&&<label className="pm-check">
              <input type="checkbox" checked={match} onChange={e=>setMatch(e.target.checked)}/>
              Save and reuse encrypted face measurements for suggestions {library?"in your photos":"in this topic"}.
            </label>}
            {data.landmarkEnabled && !spots.length && (
              <label className="pm-check">
                <input type="checkbox" checked={landmarks} onChange={(e) => setLandmarks(e.target.checked)} />
                <span>
                  Look for a landmark with Google Cloud Vision
                  <small>
                    {" "}
                    If Oracle detects no faces, send a resized copy without metadata to Google for this
                    analysis. Detection can miss people.
                  </small>
                </span>
              </label>
            )}
          </div>
          {spots.map((s,i)=><div key={i} className="pm-bar">
            <strong>{s.personId?people.get(s.personId)+" ✓":s.suggestion&&!ids.includes(s.suggestion)?people.get(s.suggestion)+"?":"Face "+(i+1)}</strong>
            {!s.personId&&s.suggestion&&!ids.includes(s.suggestion)&&<button onClick={()=>place(i,s.suggestion!)}>Yes</button>}
            <button onClick={()=>openSpot(i)}>{s.personId||s.suggestion?"Change":"Choose"}</button>
          </div>)}
          {undo&&<button onClick={()=>{setSpots(undo.spots);setIds(undo.ids);remember(undefined);openSpot(null);}}>Undo people change</button>}
          <div className="pm-bar">
            <small>Tap a face to name it</small>
            {!library&&<button onClick={() => openSpot(-1)}>Link by name</button>}
          </div>
          {active !== null && (
            <div className="pm-picker">
              <div className="pm-bar">
                {selected && (
                  <div
                    className="pm-crop"
                    role="img"
                    aria-label="Selected face"
                    style={{
                      backgroundImage: 'url("' + data.url + '")',
                      backgroundSize: (ratio * 80) / cropSize + "px auto",
                      backgroundPosition:
                        40 -
                        (selected.x * ratio * 80) / cropSize +
                        "px " +
                        (40 - (selected.y * 80) / cropSize) +
                        "px",
                    }}
                  />
                )}
                <strong>{selected?.personId ? people.get(selected.personId) : "Who is this?"}</strong>
                <button
                  onClick={() => {
                    if (selected && !selected.personId && !selected.suggestion)
                      setSpots(spots.filter((s) => s !== selected));
                    openSpot(null);
                  }}
                >
                  Cancel
                </button>
              </div>
              {selected?.suggestion && !ids.includes(selected.suggestion) && (
                <button className="primary-button" onClick={() => place(active, selected.suggestion!)}>
                  Confirm {people.get(selected.suggestion)}
                </button>
              )}
              <label>
                Find a relative
                <input
                  type="search"
                  ref={picker}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name"
                />
              </label>
              <div className="pm-list">
                {options.map((p) => (
                  <button key={p.personId} onClick={() => place(active, p.personId)}>
                    {p.displayName}
                    {spots.some((s) => s.personId === p.personId) && " · Move tag"}
                  </button>
                ))}
                {!options.length && <small>No matching relatives.</small>}
              </div>
              {selected && (
                <button
                  onClick={() => {
                    if (selected.personId) remove(selected.personId);
                    else {
                      setSpots(spots.filter((s) => s !== selected));
                      openSpot(null);
                    }
                  }}
                >
                  {selected.personId
                    ? "Remove tag"
                    : selected.suggestion
                      ? "Reject suggestion"
                      : "Leave unidentified"}
                </button>
              )}
            </div>
          )}
          {pending.length>1 && (
            <button
              onClick={() => {
                remember({ids,spots});
                setSpots(
                  spots.map((s) =>
                    pending.includes(s) ? { ...s, personId: s.suggestion, suggestion: undefined } : s,
                  ),
                );
                setIds([...new Set([...ids, ...pending.map((s) => s.suggestion!)])]);
                openSpot(null);
              }}
            >
              Confirm {pending.length} suggested {pending.length === 1 ? "name" : "names"}
            </button>
          )}
          <div className="pm-tags">
            {ids.map((id) => (
              <button key={id} aria-label={"Remove " + people.get(id)} onClick={() => remove(id)}>
                {people.get(id)} ×
              </button>
            ))}
          </div>

        </>:tab==="Context"?<>
          {inherited&&<div className="pm-inherited"><strong>From collection · {inherited.title}</strong>
            <span>{[inherited.date,inherited.place,inherited.occasion].filter(Boolean).join(" · ")}</span>
            <small>Clear a photo detail to use the collection value again.</small></div>}
          <label>Caption<input maxLength={library?400:512} value={label} onChange={e=>setLabel(e.target.value)}/></label>
          <label>Occasion<input maxLength={400} value={occasion} onChange={e=>occasionText(e.target.value)}/></label>
          {freeDate&&<label>Earlier date description<input value={freeDate} maxLength={400} onChange={e=>free(e.target.value)}/></label>}
          <label>
            Date precision
            <select value={precision} onChange={(e) => changePrecision(e.target.value as Precision)}>
              {Object.entries(precisionLabels).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {precision !== "unknown" && (
            <label>
              Photo date
              <input
                type={year ? "number" : precision === "exact" ? "date" : "month"}
                placeholder={year ? "YYYY" : "YYYY-MM"}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSource("manual");
                }}
              />
              <small>
                {source === "camera"
                  ? "From camera metadata"
                  : source === "filename"
                    ? "From filename · Verify before saving"
                    : source === "reply"
                      ? "From family reply"
                      : "Entered by family"}
              </small>
            </label>
          )}

          {suggestions?.date&&<button onClick={()=>applyDate(suggestions.date,suggestions.source)}>Use {suggestions.date} · {suggestions.source==="camera"?"Camera date":"Filename clue"}</button>}
          {library?<>{(["location","photographer"] as const).map(k=><label key={k}>{k==="location"?"Place":"Photographer"}
            <input maxLength={400} value={details[k]} onChange={e=>changeDetail(k,e.target.value,"manual")}/></label>)}
            <label>Personal note · Only you<textarea value={personal} rows={3} maxLength={400} onChange={e=>note(e.target.value)}/></label>
          </>:(
            <PlaceFields
              details={details}
              change={changeDetail}
              hints={spots.length ? { ...suggestions?.place, landmark: undefined, options: undefined } : suggestions?.place}
              photo={data.url}
              caption={data.caption}
              contributor={data.contributor}
            />
          )}
        </>:<>
          {tab==="Stories"&&!library&&<FamilyStory data={data} value={description} change={changeStory} source={details.evidence.story}/>}
          {library&&!data.shared?<small>Share this photo from the saved view before inviting stories and comments. You can keep a personal note in Context.</small>:notes(tab==="Comments"?"comment":"story")}
          {!library&&tab==="Comments"&&<>
        <button
          disabled={!!busy}
          onClick={() => {
            if (!asking && !question)
              setQuestion(
                "Who’s in this photo, and when was it taken?",
              );
            setAsking(!asking);
          }}
        >
          {asking ? "Cancel question" : "Ask family"}
        </button>
          {asking && (
            <div className="pm-picker">
              <label>
                Ask {data.group}
                <textarea
                  ref={questionField}
                  maxLength={500}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                />
              </label>
              <small>This sends a reply to {data.topic}. Group members may receive an alert.</small>
              <button disabled={!question.trim()} onClick={() => void run("Posting your question…", ask)}>
                Send question
              </button>
            </div>
          )}
          {!!replies.length && (
            <details>
              <summary>Recent replies ({replies.length})</summary>
              {replies.map((r, i) => {
                const day = dayInReply(r.text);
                return (
                  <div key={i} className="pm-reply">
                    <p>
                      <strong>{r.author}</strong> {r.text}
                    </p>
                    {editing && (
                      <div className="pm-bar">
                        {day && <button onClick={() => applyDate(day, "reply")}>Use {day}</button>}
                        {r.author && r.author !== "You" && r.author.length <= 160 && (
                          <button onClick={() => changeDetail("photographer", r.author, "reply")}>
                            Credit {r.author} as photographer
                          </button>
                        )}
                        {!description.includes(r.text) && description.length + r.text.length + 1 <= 12000 && (
                          <button
                            onClick={() =>
                              changeStory([description, r.text].filter(Boolean).join("\n"), "reply")
                            }
                          >
                            Add reply to story
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              <Link href={thread}>Open conversation</Link>
            </details>
          )}
          </>}
        </>}
      </section>
    </fieldset>
    <div className="pm-bar pm-actions">
      {editing?<><button disabled={!!busy} onClick={()=>finish({...data,replies},"")}>{data.readOnly?"Done":"Cancel"}</button>
        {!data.readOnly&&<button disabled={!!busy||asking} className="primary-button" onClick={review}>Review &amp; save</button>}</>:
        <button disabled={!!busy} className="primary-button" onClick={close}>Done</button>}
    </div>
  </div>;
}
