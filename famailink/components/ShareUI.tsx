"use client";

import { useEffect, useRef, type ReactNode } from "react";

const iconPaths = {
  members:'M15 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7M18 15a4 4 0 0 1 4 4v1',
  plus:'M12 5v14M5 12h14',
  message:'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2Z',
  people:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M19 7v6M16 10h6',
  refresh:'M20 11a8 8 0 1 0-2 7M20 4v7h-7',
  edit:'M14 6l4 4M4 20l5-1L21 7l-4-4L5 15Z',
  back:'M15 5l-7 7 7 7', next:'M9 5l7 7-7 7',
  menu:'M4 12h.1M12 12h.1M20 12h.1',
  list:'M4 6h.1M9 6h11M4 12h.1M9 12h11M4 18h.1M9 18h11',
  reply:'M10 5L3 11l7 6v-4c5 0 8 1 11 6-1-8-4-10-11-10Z',
  attach:'M20 11l-8.4 8.4a5.7 5.7 0 0 1-8-8l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8-8',
  send:'M12 20V4M5 11l7-7 7 7', down:'M12 4v16M5 13l7 7 7-7', close:'M6 6l12 12M6 18L18 6'
};

export function Icon({ name, size = 21 }: { name: keyof typeof iconPaths; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    strokeWidth={name === "menu" ? 3.5 : 2} strokeLinecap="round" strokeLinejoin="round"><path d={iconPaths[name]} /></svg>;
}

export function ShareDialog({ title, close, children, busy = false }: {
  title: string; close: () => void; children: ReactNode; busy?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    const trigger = document.activeElement;
    element.showModal?.();
    return () => {
      element.close?.();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={dialog} className="share-dialog" aria-label={title} onCancel={event => {
    event.preventDefault();
    if (!busy) close();
  }}>
    <div className="share-dialog-head"><h2>{title}</h2>
      <button type="button" disabled={busy} aria-label="Close dialog" onClick={close}><Icon name="close" size={18} /></button>
    </div>
    {children}
  </dialog>;
}

export function shortTime(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toLocaleString(undefined, date.toDateString() === new Date().toDateString()
    ? {hour:"numeric", minute:"2-digit"} : {month:"short", day:"numeric"});
}

export function initials(name: string) {
  return name.trim().split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase();
}
