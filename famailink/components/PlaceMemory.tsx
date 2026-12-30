import { useState } from "react";
import { LandmarkPicker } from "./LandmarkPicker";
import {
  detailKeys,
  detailLabels,
  evidenceLabels,
  photoDateLabel,
  validDate,
  type DetailKey,
  type Evidence,
  type MemoryData,
  type PhotoDetails,
  type Precision,
  type Suggestions,
} from "@/lib/media/memories";

export function PlaceFields({
  details,
  change,
  hints,
  contributor,
  photo,
  caption,
}: {
  details: PhotoDetails;
  change: (key: DetailKey, value: string, source: Evidence) => void;
  hints?: Suggestions["place"];
  contributor: string;
  photo: string;
  caption: string;
}) {
  const suggested = { ...hints, landmark: hints?.options ? undefined : hints?.landmark, photographer: contributor };
  const [editing, setEditing] = useState<DetailKey>();
  const sources: Record<DetailKey, Evidence> = {
    landmark: "landmark",
    location: hints?.locationSource ?? "gps",
    camera: "camera",
    photographer: "contributor",
  };
  return (
    <div className="pm-places">
      {hints?.options && (
        <LandmarkPicker
          key={JSON.stringify(hints.options)}
          options={hints.options}
          photo={photo}
          caption={caption}
          city={hints.locationSource === "gps" ? hints.location : undefined}
          current={details.landmark}
          choose={(name, evidence) => { change("landmark", name, evidence); setEditing(undefined); }}
          edit={() => setEditing("landmark")}
        />
      )}
      {detailKeys.map((key) => {
        const hint = suggested[key];
        const evidence = details.evidence[key];
        const canSuggest = hint && hint.length <= 160 && !details[key];
        return (
          <div key={key} className="pm-detail">
            {editing === key ? (
              <>
                <label>
                  {detailLabels[key]}
                  <input
                    autoFocus
                    maxLength={160}
                    value={details[key]}
                    placeholder={key === "photographer" ? "Who took the photo?" : "Optional"}
                    onChange={(e) => change(key, e.target.value, "manual")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        setEditing(undefined);
                      }
                    }}
                  />
                </label>
                <div className="pm-bar">
                  <button
                    onClick={() => {
                      change(key, "", "manual");
                      setEditing(undefined);
                    }}
                  >
                    Leave unknown
                  </button>
                  <button onClick={() => setEditing(undefined)}>Done editing</button>
                </div>
              </>
            ) : (
              <div className="pm-detail-line">
                {canSuggest ? (
                  <button type="button" onClick={() => change(key, hint, sources[key])}>
                    {key === "photographer"
                      ? "Confirm " + hint + " took it"
                      : "Use " + hint + " · " + evidenceLabels[sources[key]]}
                  </button>
                ) : (
                  <button type="button" onClick={() => setEditing(key)}>
                    <span>
                      {details[key] || "Add " + detailLabels[key].toLowerCase()}
                      {evidence && (
                        <small>
                          {detailLabels[key]} · {evidenceLabels[evidence]}
                        </small>
                      )}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  aria-label={"Edit " + detailLabels[key].toLowerCase()}
                  onClick={() => setEditing(key)}
                >
                  Edit
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function FamilyStory({
  value,
  change,
  source,
  data,
}: {
  value: string;
  change: (text: string, source: Evidence) => void;
  source?: Evidence;
  data: MemoryData;
}) {
  const context = [data.topic, data.caption].filter((v, i, a) => v && a.indexOf(v) === i).join(" · ");
  return (
    <div className="pm-picker">
      <label>
        Family story
        <textarea
          rows={3}
          maxLength={12000}
          placeholder="What made this moment special?"
          value={value}
          onChange={(e) => change(e.target.value, "manual")}
        />
      </label>
      {source && <small>{evidenceLabels[source]}</small>}
      {context && !value.includes(context) && (
        <details open={!value}>
          <summary>From this Share topic</summary>
          <p>{context}</p>
          <button
            disabled={value.length + context.length + 1 > 12000}
            onClick={() => change([value, context].filter(Boolean).join("\n"), "share")}
          >
            {value ? "Add to story" : "Use as story"}
          </button>
        </details>
      )}
    </div>
  );
}

// Only offer an unambiguous calendar day. Never infer a date from when a reply was sent.
export function dayInReply(text: string) {
  const dates = [
    ...text.matchAll(
      /\b(?:[1-9]\d{3}-\d{2}-\d{2}|(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2})(?:st|nd|rd|th)?,? ([1-9]\d{3}))\b/gi,
    ),
  ];
  if (dates.length !== 1) return;
  const [raw, month, day, year] = dates[0];
  const number =
    month &&
    1 + "jan feb mar apr may jun jul aug sep oct nov dec".split(" ").indexOf(month.slice(0, 3).toLowerCase());
  const date = month ? [year, String(number).padStart(2, "0"), day.padStart(2, "0")].join("-") : raw;
  if (validDate(date, "exact")) return date;
}

export function MemorySummary({
  details,
  label,
  story,
  date,
  precision,
  names,
}: {
  details: PhotoDetails;
  label: string;
  story: string;
  date: string;
  precision: Precision;
  names: string[];
}) {
  const fields = [
    ["Caption", label],
    ...detailKeys.map((k) => [detailLabels[k], details[k]]),
    ["Photo date", photoDateLabel(date, precision)],
    ["Family story", story],
    ["Linked people", names.join(", ")],
  ];
  return (
    <dl className="pm-summary">
      {fields
        .filter(([, value]) => value.trim())
        .map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}
