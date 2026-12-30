/* eslint-disable @next/next/no-img-element -- Private media uses the signed-in member's session. */
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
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
  type MemoryData,
  type MemoryPerson,
  type Precision,
  type Region,
  type Suggestions,
} from "@/lib/media/memories";
import "./memories.css";

type Saved = {
  taggedPeople: MemoryPerson[];
  media: { label: string; description: string; photoDate: string };
};
type Props = { fileId?: string; postId?: string; close: () => void; saved?: (value: Saved) => void };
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
      {open && <PhotoMemories fileId={fileId} close={() => setOpen(false)} />}
    </>
  );
}

export function PhotoMemories({ fileId, postId, close, saved }: Props) {
  const [data, setData] = useState<MemoryData>();
  const [version, setVersion] = useState(0);
  const [load, setLoad] = useState("loading");
  const [busy, setBusy] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    void fetch(url(fileId, postId), { signal: controller.signal, cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          if (!controller.signal.aborted) setLoad(res.status === 404 ? "empty" : "error");
          return;
        }
        const result = await res.json();
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoad("error");
      });
    return () => controller.abort();
  }, [fileId, postId, version]);
  return (
    <ShareDialog title="Photo Memories" close={close} busy={!!busy}>
      {data ? (
        <Editor data={data} saved={saved} close={close} busy={busy} setBusy={setBusy} />
      ) : load === "loading" ? (
        <ActionFeedback pending="Opening photo…" />
      ) : (
        <div role="status">
          {load === "empty"
            ? fileId || postId
              ? "This photo is no longer available."
              : "No shared photos waiting for review."
            : "The photo couldn’t load."}
          <button
            onClick={() => {
              setLoad("loading");
              setVersion((v) => v + 1);
            }}
          >
            Try again
          </button>
        </div>
      )}
    </ShareDialog>
  );
}

function Editor({
  data,
  close,
  saved,
  busy,
  setBusy,
}: { data: MemoryData; busy: string; setBusy: (s: string) => void } & Pick<Props, "close" | "saved">) {
  const [editing,startEdit]=useState(false);
  const [spots, setSpots] = useState<Spot[]>(data.review.faces);
  const [active, setActive] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [ids, setIds] = useState(data.taggedPeople.map((p) => p.personId));
  const [label, setLabel] = useState(data.label);
  const [description, setDescription] = useState(data.description);
  const [date, setDate] = useState(data.photoDate);
  const [precision, setPrecision] = useState(data.review.precision);
  const [source, setSource] = useState(data.review.source);
  const [match, setMatch] = useState(true);
  const [landmarks, setLandmarks] = useState(false);
  const [details, setDetails] = useState(data.review.details ?? emptyDetails);
  const [reviewing, setReviewing] = useState(false);
  const reviewButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (reviewing) reviewButton.current?.focus();
  }, [reviewing]);
  const showPlaces = true;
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
  const [done, setDone] = useState(false);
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
  const names = spots
    .filter((s) => s.personId)
    .sort((a, b) => a.x - b.x)
    .map((s) => people.get(s.personId!)!);
  const caption = suggestions?.description.replace(/^(One person|\d+ people)\b/, (subject) =>
    names.length === spots.length && names.length > 0 && names.length === suggestions.faces.length
      ? new Intl.ListFormat("en").format(names)
      : subject,
  );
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
    const res = await fetch(url(data.fileId, data.postId), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ match, remember:match, ...(search ? { landmarks: true } : {}) }),
    });
    if (!res.ok) throw Error("Analysis unavailable. You can still tap the photo and enter details.");
    const result: Suggestions = await res.json();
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
    setSpots([...identified, ...fresh]);
    setSuggestions(result);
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
    return draft;
  }
  function review() {
    if (!validDate(date, precision)) return setError("Check the photo date or choose Unknown.");
    if (!validDetails(reviewedDetails())) return setError("Check the place and photographer fields.");
    setError("");
    setMessage("");
    setReviewing(true);
  }
  async function save() {
    if (!validDate(date, precision)) throw Error("Check the photo date or choose Unknown.");
    const faces = spots.flatMap(({ personId, x, y, width, height, receipt }) =>
      personId ? [{ personId, x, y, width, height, ...(match&&receipt?{receipt}:{}) }] : [],
    );
    const res = await fetch(base + "/tags", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        personIds: ids,
        label,
        description,
        photoDate: date,
        review: {
          revision: data.review.revision,
          faces,
          precision,
          source: date ? source : "unknown",
          ...(showPlaces ? { details: reviewedDetails() } : {}),
        },
      }),
    });
    if (res.status === 409)
      throw Error("Another edit was saved. Copy your draft and reopen the photo before trying again.");
    if (!res.ok) throw Error("Couldn’t save. Check your access and retry.");
    const result: Saved = await res.json();
    saved?.(result);
    setDone(true);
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
    setPrecision(p);
    setSource(p === "unknown" ? "unknown" : "manual");
    setDate(
      p === "unknown" ? "" : date.slice(0, p === "year" || p === "approx" ? 4 : p === "exact" ? 10 : 7),
    );
  }
  const year = precision === "year" || precision === "approx";
  const thread =
    "/conversations?" + new URLSearchParams({ circleId: data.circleId, conversationId: data.conversationId });
  const summary = (
    <MemorySummary
      details={reviewedDetails()}
      label={label}
      story={description}
      date={date}
      precision={precision}
      names={ids.map((id) => people.get(id) || "Linked relative")}
    />
  );
  if(!editing&&data.viewer)return <div className="pm-panel">
    <small>{data.group} · {data.topic}</small>
    <img src={data.url} alt={data.label||"Shared photo"} style={{width:"100%",maxHeight:"40dvh",objectFit:"contain"}}/>
    {summary}
    {data.caption&&<p>{data.caption}</p>}
    <button className="primary-button" onClick={()=>startEdit(true)}>Edit details</button>
    {data.replies.map((r,i)=><p key={i}><b>{r.author}</b> {r.text}</p>)}
    <PhotoNotes viewer={data.viewer} post={data.postId}/>
    <button onClick={close}>Done</button>
  </div>;
  if (done)
    return (
      <div className="pm-panel">
        <h3 role="status">Photo memory saved</h3>
        {showPlaces && summary}
        <p>{ids.length} linked. Only members with access to this conversation can view the photo.</p>
        {ids.map((id) => (
          <Link key={id} href={"/tree?personId=" + encode(id)}>
            {people.get(id)}
          </Link>
        ))}
        <button className="primary-button" onClick={close}>
          Done
        </button>
      </div>
    );
  if (reviewing)
    return (
      <div className="pm-panel">
        <h3>Review memory</h3>
        <p className="pm-caption">
          Visible in {data.group} · {data.topic}
        </p>
        <ActionFeedback pending={busy} message={error} error={!!error} />
        {summary}
        {!details.photographer.trim() && (
          <small>No photographer credit. The original contributor stays on the post.</small>
        )}
        <div className="pm-actions pm-bar">
          <button
            ref={reviewButton}
            disabled={!!busy}
            onClick={() => {
              setReviewing(false);
              setError("");
            }}
          >
            Back to edit
          </button>
          <button
            disabled={!!busy}
            className="primary-button"
            onClick={() => void run("Saving photo memory…", save)}
          >
            Confirm &amp; save
          </button>
        </div>
      </div>
    );
  return (
    <div className="pm-panel">
      <p className="pm-caption">
        {data.group} · {data.topic}
        {data.contributor && " · Shared by " + data.contributor}
      </p>
      <ActionFeedback pending={busy} message={error || message} error={!!error} />
      <fieldset disabled={!!busy} className="pm-body">
        <section>
          {imageError ? (
            <p role="alert">The photo couldn’t display. You can still link people by name.</p>
          ) : (
            <div className="pm-image">
              <button
                className="pm-tap"
                aria-label="Tap a face to identify someone"
                onClick={(e) => {
                  if (!e.detail) {
                    openSpot(-1);
                    return;
                  }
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
          )}
          <div className="pm-bar">
            <small>{showPlaces ? "People connected to this memory" : "Tap a face to identify it"}</small>
            <button onClick={() => openSpot(-1)}>Link by name</button>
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
          {!!pending.length && (
            <button
              onClick={() => {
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
          <details className="pm-tools" open={!suggestions || undefined}>
            <summary>Find people, places and camera details</summary>
            <small>Use OCI Vision on this photo. Suggestions stay private until you save.</small>
            {!spots.length && (
              <small>Look for nearby landmarks using photo GPS and this topic, caption and replies inside Famailink.</small>
            )}
            <label className="pm-check">
              <input type="checkbox" checked={match} onChange={(e) => setMatch(e.target.checked)} />
              Suggest names in this topic using encrypted face measurements saved from confirmed names.
            </label>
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
            <button onClick={() => void run("Checking faces and camera details…", analyze)}>
              Analyze photo
            </button>
          </details>
        </section>
        <section>
          {showPlaces && (
            <PlaceFields
              details={details}
              change={changeDetail}
              hints={spots.length ? { ...suggestions?.place, landmark: undefined, options: undefined } : suggestions?.place}
              photo={data.url}
              caption={data.caption}
              contributor={data.contributor}
            />
          )}
          {suggestions && (
            <div className="pm-picker">
              <strong>{showPlaces ? "Capture date" : "Suggestions"}</strong>
              {caption && !showPlaces && (
                <>
                  <p>{caption}</p>
                  <div className="pm-bar">
                    <button onClick={() => setLabel(suggestions.label)}>
                      Use title · {suggestions.label}
                    </button>
                    <button onClick={() => setDescription(caption)}>Use description</button>
                  </div>
                </>
              )}
              {suggestions.date ? (
                <button onClick={() => applyDate(suggestions.date, suggestions.source)}>
                  Use {suggestions.date} · {suggestions.source === "camera" ? "Camera date" : "Filename clue"}
                </button>
              ) : (
                <small>No capture date found.</small>
              )}
            </div>
          )}
          <label>
            Title
            <input maxLength={512} value={label} onChange={(e) => setLabel(e.target.value)} />
          </label>
          {showPlaces ? (
            <FamilyStory
              data={data}
              value={description}
              change={changeStory}
              source={details.evidence.story}
            />
          ) : (
            <label>
              Description
              <textarea
                rows={3}
                maxLength={12000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
          )}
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
          <small>Linking people doesn’t change who can see this photo. Only confirmed names are saved.</small>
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
                    {showPlaces && (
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
        </section>
      </fieldset>
      <div className="pm-bar pm-actions">
        <button
          disabled={!!busy}
          onClick={() => {
            if (!asking && !question)
              setQuestion(
                showPlaces
                  ? "Who took this photo, where were we and what do you remember about that day?"
                  : "Who’s in this photo, and when was it taken?",
              );
            setAsking(!asking);
          }}
        >
          {asking ? "Cancel question" : "Ask family"}
        </button>
        {active !== null ? (
          <button disabled={!!busy} onClick={() => openSpot(null)}>
            Back to details
          </button>
        ) : showPlaces ? (
          <button disabled={!!busy || asking} className="primary-button" onClick={review}>
            Review &amp; save
          </button>
        ) : (
          <button
            disabled={!!busy || asking}
            className="primary-button"
            onClick={() => void run("Saving photo memory…", save)}
          >
            Save memory
          </button>
        )}
      </div>
    </div>
  );
}
