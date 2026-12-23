"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActionFeedback } from "./ActionFeedback";
import { sendDirectUpload, type DirectUploadJob } from "@/lib/media/direct-upload.client";
import { matchFiles, openExport } from "@/lib/whatsapp/files";
import { fileKey, mediaType, parseTranscript, PILOT_ID, type DateOrder, type Group } from "@/lib/whatsapp/transcript";

const endpoint = "/api/administration/whatsapp";
const errors: Record<string,string> = {
  audience_changed:"The group changed. Refresh and check the audience again.",
  import_forbidden:"Administrator access and active group membership are required.",
  pilot_exists:"The pilot conversation already exists. Refresh to check it before continuing.",
  invalid_import:"Check the transcript, sender matches and group before retrying.",
  future_date:"The export includes a future message. Check the date order and time zone.",
  invalid_import_media:"An attachment could not be verified for this group. Select the export again.",
};
async function submit(body: object) {
  const json = JSON.stringify(body);
  if (new Blob([json]).size > 4_000_000) throw new Error("Choose a smaller export. The transcript and matches exceed the pilot limit.");
  const response = await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json"},body:json});
  const result = await response.json().catch(()=>null);
  if (response.status === 401) throw new Error("Your session ended. Sign in again to check the import.");
  if (!response.ok || !result) throw new Error(errors[result?.error] || "The import could not be confirmed. Retry to check for an existing copy.");
  return result;
}

type Export = Awaited<ReturnType<typeof openExport>>;
type Upload = { job: DirectUploadJob | null; fileId?: string };

function LocalPreview({file}:{file:{name:string;read:()=>Promise<File>}}) {
  const [url,setUrl] = useState("");
  const [error,setError] = useState(false);
  const kind = mediaType(file.name).split("/")[0];
  useEffect(() => {
    let active = true;
    let objectUrl = "";
    file.read().then(data => {
      if (!active) return;
      objectUrl = URL.createObjectURL(data);
      setUrl(objectUrl);
    }).catch(()=>{if (active) setError(true);});
    return () => {active=false;if (objectUrl) URL.revokeObjectURL(objectUrl);};
  },[file]);
  if (error) return <small role="status">Your browser couldn’t preview this file.</small>;
  if (!url) return <small role="status">Opening preview…</small>;
  if (kind === "audio") return <audio src={url} controls onError={()=>setError(true)} />;
  if (kind === "video") return <video src={url} playsInline controls onError={()=>setError(true)} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt={file.name} src={url} onError={()=>setError(true)} />;
}

export function WhatsAppImport({groups}:{groups:Group[]}) {
  const [archive,setArchive] = useState<Export>();
  const [circleId,setCircle] = useState("");
  const [order,setOrder] = useState<DateOrder>("MDY");
  const [zone,setZone] = useState("");
  const [title,setTitle] = useState("Family history");
  const [matches,setMatches] = useState(new Map<string,string>());
  const [confirmed,setConfirmed] = useState(false);
  const [pending,setPending] = useState("");
  const [error,setError] = useState("");
  const [done,setDone] = useState(false);
  const [page,setPage] = useState(0);
  const [viewing,setViewing] = useState("");
  const uploads = useRef(new Map<string,Upload>());
  const lock = useRef(false);
  const group = groups.find(g=>g.circleId === circleId);
  const preview = useMemo(() => {
    if (!archive) return null;
    try {
      const transcript = parseTranscript(archive.text,order,zone);
      return { ...transcript, ...matchFiles(transcript.messages,archive.files) };
    } catch (err) { return { error:(err as Error).message }; }
  },[archive,order,zone]);
  const review = preview && !("error" in preview) ? preview : null;

  async function select(files: File[]) {
    if (!files.length || lock.current) return;
    lock.current = true;
    setArchive(undefined); setPage(0); setViewing(""); setMatches(new Map()); uploads.current.clear();
    setConfirmed(false); setError(""); setPending("Reading the export on this device…");
    try {
      setZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
      setArchive(await openExport(files));
    } catch (err) {
      setError("Couldn’t read this export. " + (err as Error).message);
    } finally { lock.current=false; setPending(""); }
  }
  async function publish() {
    if (lock.current || !archive || !review || !group || !confirmed) return;
    lock.current = true;
    setError(""); setPending("Checking your administrator access and group…");
    const importScope = {circleId, members:group.members.map(m=>m.personId), source:archive.source};
    const request = { importScope, title, zone, order, text:archive.text, confirmed,
      matches:review.senders.map(s=>[s,matches.get(s) || ""]) };
    try {
      const files: string[][] = [];
      const check = await submit({...request,action:"check",files});
      if (check.count !== review.messages.length) throw new Error("The preview changed. Refresh and check the export.");
      for (const [key,source] of review.selected) {
        const state = uploads.current.get(key) || {job:null};
        uploads.current.set(key,state);
        if (!state.fileId) {
          const progress = (message:string) => setPending("Attachment " + (files.length+1) + " of " + review.selected.size + " · " + message);
          progress("Opening file…");
          const result = await sendDirectUpload<{fileId:string}>({url:endpoint,importScope,file:await source.read(),
            caption:"",job:state.job,onPrepared:job=>{state.job=job;},onProgress:progress});
          if (!result.fileId) throw new Error("Couldn’t verify the attachment. Retry to continue.");
          state.fileId=result.fileId;
          state.job=null;
        }
        files.push([key,state.fileId]);
      }
      setPending("Saving " + review.messages.length + " messages to " + group.title + "…");
      const saved = await submit({...request,action:"publish",files});
      if (saved.conversationId !== PILOT_ID) throw new Error("Refresh to check the import result.");
      setDone(true);
    } catch (err) {
      setError(err instanceof TypeError ? "Connection interrupted. Retry to check the import." : (err as Error).message);
    } finally { lock.current=false; setPending(""); }
  }

  if (done && review && group) return <section role="status">
    <h2>Import complete</h2>
    <p>{review.messages.length} messages and {review.selected.size} files saved to {group.title}. No alerts were sent.</p>
    <Link href={"/conversations?" + new URLSearchParams({circleId,conversationId:PILOT_ID})}>Open imported conversation</Link>
  </section>;

  return <>
    <p>Bring one WhatsApp chat into a new conversation in Share. Only one import is available in this pilot.</p>
    <fieldset disabled={!!pending} onChange={()=>{setConfirmed(false);setError("");}}>
      <section>
        <h2>1. Choose the family group</h2>
        <select aria-label="Destination group" value={circleId} onChange={e=>{
          setCircle(e.target.value); setMatches(new Map()); uploads.current.clear();
        }}>
          <option value="">Select a group in Share</option>
          {groups.map(g=><option value={g.circleId} key={g.circleId}>{g.title} ({g.members.length})</option>)}
        </select>
        {group && <>
          <strong>Everyone who will see this history ({group.members.length})</strong>
          <ul className="wa-people">{group.members.map(m=><li key={m.personId}>{m.displayName}</li>)}</ul>
          <label>Conversation title<input maxLength={90} value={title} onChange={e=>setTitle(e.target.value)} /></label>
        </>}
      </section>
      <section>
        <h2>2. Preview an export</h2>
        <p>In WhatsApp on Android, open the group and choose ⋮ → More → Export chat. On iPhone, tap the group name and choose Export Chat. Include media if you want photos, videos and voice messages.</p>
        <label>Choose one ZIP or the text file and attachments together
          <input type="file" multiple onChange={e=>{void select(Array.from(e.target.files || []));e.target.value="";}} />
        </label>
        <small>Preview stays on this device. Up to 10,000 messages, 3 MiB of text, 500 linked files and 1 GiB unpacked. Only files named in the chat are imported.</small>
        {archive && <div className="wa-fields">
          <label>Date order<select value={order} onChange={e=>{setPage(0);setOrder(e.target.value as DateOrder);}}>
            <option value="MDY">Month / day / year</option><option value="DMY">Day / month / year</option>
          </select></label>
          <label>Export time zone<input value={zone} onChange={e=>setZone(e.target.value)} placeholder="America/Denver" /></label>
        </div>}
        {preview && "error" in preview && <p role="alert">{preview.error}</p>}
        {review && <>
          <strong>{review.messages.length} messages · {review.selected.size} files · {(review.bytes/1048576).toFixed(1)} MiB</strong>
          <p>{review.notices} system notices excluded. {review.missing} attachments unavailable. {archive!.files.size-review.selected.size} selected files will stay on this device.</p>
          {review.skipped.size>0 && <details><summary>Review unavailable files</summary>
            <ul>{[...review.skipped].map(([name,reason])=><li key={name}>{name} · {reason}</li>)}</ul>
          </details>}
          <small>Check the first and last dates. Times below use {zone}. WhatsApp may omit older media. Reply links and reactions aren’t reconstructed.</small>
          <strong>{[review.messages[0],review.messages[review.messages.length-1]].map(m=>new Date(m.at).toLocaleDateString("en-US",{timeZone:zone,dateStyle:"medium"})).join(" – ")}</strong>
          <div key={page} className="wa-preview">{review.messages.slice(page*20,page*20+20).map((m,index)=>{
            const file=review.selected.get(fileKey(m.file));
            const id=String(page*20+index);
            return <article key={index}>
            <strong>{m.sender}</strong> · <small>{new Date(m.at).toLocaleString("en-US",{timeZone:zone})}</small>
            {m.file && <div>{file ? "Attached" : "Unavailable"} · {m.file}</div>}
            {file && /^(image|video|audio)\//.test(mediaType(file.name)) && <>
              <button type="button" className="secondary-button" onClick={()=>setViewing(viewing===id?"":id)}>
                {viewing===id?"Hide preview":"Preview file"}
              </button>
              {viewing===id && <LocalPreview key={file.name} file={file} />}
            </>}
            <p>{m.body}</p>
          </article>;})}</div>
          {review.messages.length>20 && <div className="wa-pager">
            <button className="secondary-button" disabled={!page} onClick={()=>setPage(page-1)}>Previous</button>
            {page+1} / {Math.ceil(review.messages.length/20)}
            <button className="secondary-button" disabled={(page+1)*20>=review.messages.length} onClick={()=>setPage(page+1)}>Next</button>
          </div>}
        </>}
      </section>
      {review && group && <section>
        <h2>3. Match senders</h2>
        <p>Original names or phone numbers remain visible. Match only people you recognize. Matching never adds a member or sends an invitation.</p>
        {review.senders.map(sender=><label className="wa-fields" key={sender}><span>{sender}</span>
          <select value={matches.get(sender) || ""} onChange={e=>setMatches(new Map(matches).set(sender,e.target.value))}>
            <option value="">Keep original label only</option>
            {group.members.map(m=><option key={m.personId} value={m.personId}>{m.displayName}</option>)}
          </select>
        </label>)}
      </section>}
    </fieldset>
    {review && group && <section>
      <h2>4. Confirm the audience</h2>
      <p><strong>{group.title}</strong> · {group.members.map(m=>m.displayName).join(", ")}</p>
      <p>Historical messages will be marked as imported and read. No notifications will be sent. Keep this page open until saving finishes.</p>
      <label className="wa-confirm"><input type="checkbox" checked={confirmed} disabled={!!pending}
        onChange={e=>setConfirmed(e.target.checked)} />I have permission to share this history and its attachments with everyone listed above.</label>
      <button className="primary-button" disabled={!confirmed || !!pending || !title.trim()} onClick={publish}>
        {pending ? "Working…" : error ? "Retry import" : "Import to " + group.title}
      </button>
    </section>}
    <ActionFeedback pending={pending} error={!!error} message={error} floating />
  </>;
}
