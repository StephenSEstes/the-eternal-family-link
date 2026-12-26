/* eslint-disable @next/next/no-img-element -- Compare the authorized original with small local references. */
import { useState } from "react";
import type { Evidence, LandmarkOption } from "@/lib/media/memories";

type Reference = { file: string; author: string; source: string; license: string; look: string };
const references = new Map<string, Reference>([
  ["radcliffe camera", {
    file: "oxford-library", author: "APK", source: "Radcliffe_Camera_on_Radcliffe_Square.jpg",
    license: "by/4.0", look: "Round library with columns and a large dome",
  }],
  ["sheldonian theatre", {
    file: "oxford-theatre", author: "Dmitry Djouce", source: "Sheldonian_Theatre,_Oxford.jpg",
    license: "by/2.0", look: "Triangular gable and rows of arched windows",
  }],
  ["university church of st mary the virgin", {
    file: "oxford-church", author: "DAVID ILIFF", source: "St_Mary%27s_Church,_Radcliffe_Sq,_Oxford,_UK_-_Diliff.jpg",
    license: "by-sa/3.0", look: "Tall stone spire above a long roof",
  }],
]);

const labels = { gps: "Photo GPS", visual: "Photo recognition", family: "Family context" };
type Clues = Record<keyof typeof labels, boolean>;
const sources = Object.keys(labels) as (keyof Clues)[];

export function rankLandmarks(options: LandmarkOption[], clues: Clues) {
  return options.map((option) => {
    const { name } = option;
    const visual = clues.visual && option.visual;
    const family = clues.family && option.context;
    const meters = clues.gps ? option.meters : undefined;
    const reasons = [];
    if (family) reasons.push(family === "reply" ? "Family reply" : family === "topic" ? "Share topic" : "Photo caption");
    if (visual) reasons.push("Photo recognition");
    if (clues.visual && option.nearVisual) reasons.push("Near the visual match · " + option.nearVisual);
    if (meters != null) reasons.push("About " + meters + " m from camera");
    const evidence: Evidence = family ? (family === "reply" ? "reply" : "share") : visual ? "landmark" : "nearby";
    const reference = references.get(name.toLowerCase().replace(/^the /, "").replace(/theater$/, "theatre"));
    return { name, reasons, evidence, reference, meters, family, visual };
  }).filter((item) => item.reasons.length)
    .sort((a, b) => b.reasons.length - a.reasons.length ||
      Number(!!b.family) - Number(!!a.family) ||
      Number(!!b.visual) - Number(!!a.visual) ||
      (a.meters ?? Infinity) - (b.meters ?? Infinity));
}

export function LandmarkPicker({ options, photo, caption, city, current, choose, edit }: {
  options: LandmarkOption[];
  photo: string;
  caption: string;
  city?: string;
  current: string;
  choose: (value: string, evidence: Evidence) => void;
  edit: () => void;
}) {
  const available = {
    gps: options.some((s) => s.meters != null),
    visual: options.some((s) => s.visual),
    family: options.some((s) => s.context),
  };
  const [clues, setClues] = useState(available);
  const [open, setOpen] = useState(!current);
  const [selected, setSelected] = useState("");
  const [more, setMore] = useState(false);
  const list = rankLandmarks(options, clues);
  const index = list.findIndex((s) => s.name === selected);
  const item = list[index];
  const ref = item?.reference;
  const step = (delta: number) => setSelected(list[(index + delta + list.length) % list.length].name);
  if (!options.length)
    return <small>No landmark suggestions. Enter a place, ask family or leave it blank.</small>;
  if (!open)
    return <button onClick={() => setOpen(true)}>Compare landmarks</button>;
  return (
    <div className="pm-landmarks">
      <div className="pm-bar">
        <strong>Which place is this?</strong>
        {clues.gps && city && <small>{city} · GPS</small>}
      </div>
      <details>
        <summary>Review clues</summary>
        <small>Change the list without sending another photo. GPS shows where the camera was.</small>
        {sources.map((key) => (
          <label key={key} className="pm-check">
            <input type="checkbox" disabled={!available[key]} checked={clues[key]} onChange={() => {
              setClues({ ...clues, [key]: !clues[key] });
              setSelected("");
              setMore(false);
            }} />
            {labels[key]}{!available[key] && " · No matches"}
          </label>
        ))}
        <small>Nearby sites come from the Wikidata Gazetteer. Coverage varies.</small>
      </details>
      {clues.family && caption && list.some((s) => s.family === "caption") && (
        <p className="pm-context">“{caption}”<small>Photo caption</small></p>
      )}
      <div aria-live="polite">
        {item ? (
          <div className="pm-compare">
            <div className="pm-pair">
              <figure><img src={photo} alt="Your photo" /><figcaption>Your photo</figcaption></figure>
              {ref && <figure><img src={"/landmarks/" + ref.file + ".webp"} alt={item.name} />
                <figcaption>Reference photo</figcaption></figure>}
            </div>
            <div className="pm-step">
              {list.length > 1 && <button aria-label="Previous landmark" onClick={() => step(-1)}>‹</button>}
              <div><small>{index + 1} of {list.length}</small><strong>{item.name}</strong></div>
              {list.length > 1 && <button aria-label="Next landmark" onClick={() => step(1)}>›</button>}
            </div>
            <p className="pm-context">{item.reasons.join(" · ")}{ref && <small>{ref.look}</small>}</p>
            {ref && <details>
              <summary>Reference photo by {ref.author}</summary>
              <small>
                <a href={"https://commons.wikimedia.org/wiki/File:" + ref.source} target="_blank" rel="noreferrer">Wikimedia Commons</a>
                {" · Resized WebP · "}
                <a href={"https://creativecommons.org/licenses/" + ref.license + "/"} target="_blank" rel="noreferrer">
                  https://creativecommons.org/licenses/{ref.license}/
                </a>
              </small>
            </details>}
            <div className="pm-bar">
              <button onClick={() => setSelected("")}>All places</button>
              <button className="primary-button" onClick={() => {
                choose(item.name, item.evidence);
                setOpen(false);
                setSelected("");
              }}>Use this landmark</button>
            </div>
          </div>
        ) : (
          <>
            {!list.length && <small>Choose a clue above or enter a place yourself.</small>}
            {list.slice(0, more ? list.length : 5).map((s) => (
              <button className="pm-option" key={s.name} aria-label={"Compare " + s.name}
                onClick={() => setSelected(s.name)}>
                {s.reference && <img src={"/landmarks/" + s.reference.file + ".webp"} alt="" />}
                <span><strong>{s.name}</strong><small>{s.reasons.join(" · ")}</small>
                  {s.reference && <small>{s.reference.look}</small>}</span>
                <span aria-hidden="true">›</span>
              </button>
            ))}
            {list.length > 5 && <button onClick={() => setMore(!more)}>{more ? "Show fewer" : "More places"}</button>}
          </>
        )}
      </div>
      <div className="pm-bar">
        <button onClick={() => { setOpen(false); setSelected(""); edit(); }}>Enter another place</button>
        <button onClick={() => { setOpen(false); setSelected(""); }}>{current ? "Keep my choice" : "Skip landmark"}</button>
      </div>
    </div>
  );
}
