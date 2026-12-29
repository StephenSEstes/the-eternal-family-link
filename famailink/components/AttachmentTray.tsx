"use client";

import { useEffect, useRef, useState } from "react";
import type { Attachment } from "@/lib/media/attachment";
import { MAX_ATTACHMENTS } from "@/lib/media/album";

type Props = {
  items: Attachment[];
  busy: boolean;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
};

function Preview({ position,item, busy, onRemove, onRetry }: Omit<Props, "items"> & { item: Attachment;position:number }) {
  const { file, id, progress, error } = item;
  const photo=file.type.startsWith("image/");
  const label=photo?"Photo "+position:file.name;
  const [url, setUrl] = useState("");
  const tile = useRef<HTMLLIElement>(null);
  const active = Boolean(progress && progress !== "Sent" && progress !== "Waiting");
  useEffect(() => {
    if (!/^(image|video)\//.test(file.type)) return;
    const preview = URL.createObjectURL(file);
    setUrl(preview);
    return () => URL.revokeObjectURL(preview);
  }, [file]);
  useEffect(() => {
    if (active) tile.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [active]);
  return (
    <li ref={tile} className={error ? "has-error" : active ? "is-active" : ""}>
      {url && file.type.startsWith("video/") ? (
        <video src={url} controls playsInline preload="metadata" aria-label={file.name} />
      ) : url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={label} loading="lazy" />
      ) : <span className="attachment-file">{file.type.startsWith("audio/") ? "Audio" : "File"}</span>}
      {!photo&&<strong title={file.name}>{file.name}</strong>}
      <small>{error || progress || `${(file.size / 1048576).toFixed(1)} MiB`}</small>
      <div className="attachment-actions">
        {error ? <button type="button" className="primary-button" disabled={busy} aria-label={`Retry ${label}`} onClick={() => onRetry(id)}>Retry</button> : null}
        <button type="button" className="secondary-button" disabled={busy} aria-label={`Remove ${label}`} onClick={() => onRemove(id)}>Remove</button>
      </div>
    </li>
  );
}

export function AttachmentTray({ items, ...actions }: Props) {
  const failed = items.some(item => item.error);
  return (
    <section className="attachment-tray" aria-label="Selected attachments">
      <div className="attachment-summary">
        <strong>{failed && !actions.busy ? `${items.length} unsent` : `${items.length} of ${MAX_ATTACHMENTS} selected`}</strong>
        <small>{failed && !actions.busy ? "Retry or remove unsent files" : "Videos up to 100 MiB · Other files 40 MiB"}</small>
      </div>
      <ul>{items.map((item,i) => <Preview position={i+1} key={item.id} item={item} {...actions} />)}</ul>
    </section>
  );
}
