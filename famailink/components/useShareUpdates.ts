"use client";

import { useEffect, useRef } from "react";

// Serialize refreshes and coalesce bursts. Never discard a hint while a write is pending.
export function useShareUpdates(personId:string, sync:(force:boolean)=>Promise<boolean>, fast=false) {
  const syncRef = useRef(sync);
  useEffect(()=>{ syncRef.current=sync; },[sync]);
  useEffect(()=>{
    if (!personId) return;
    let source:EventSource | undefined;
    let disposed=false, running=false, pending=false, force=false;
    let last="", failures=0;
    let timer:number | undefined, fallback:number | undefined;
    function refresh(full=false) {
      if (disposed || document.hidden) return;
      pending=true;
      force ||= full;
      if (running) return;
      clearTimeout(timer);
      timer=window.setTimeout(async()=>{
        if (disposed || document.hidden || running) return;
        running=true;
        pending=false;
        const reload=force;
        force=false;
        try {
          const ok=await syncRef.current(reload);
          if (!ok) { pending=true; force ||= reload; }
          failures=0;
        } catch {
          pending=true;
          force ||= reload;
          failures++;
        } finally {
          running=false;
          if (pending) refresh();
        }
      },failures ? Math.min(30000,1000 * 2**failures) : 150);
    }
    function connect() {
      source?.close();
      clearInterval(fallback);
      fallback=undefined;
      if (disposed || document.hidden) return;
      if (typeof EventSource==="undefined") {
        if (!fast) refresh();
        fallback=window.setInterval(()=>refresh(),fast?6000:20000);
        return;
      }
      source=new EventSource("/api/conversations/activity"+(fast?"?share=1":""));
      source.onmessage=event=>{
        clearInterval(fallback);
        fallback=undefined;
        if (event.data!==last) refresh();
        last=event.data;
      };
      source.onerror=()=>{
        if (disposed || document.hidden) return;
        if (!fallback) fallback=window.setInterval(()=>refresh(),fast?6000:20000);
      };
    }
    // The route already reads its data on entry. Avoid starting a second Oracle-backed
    // stream during brief visits. Its first token still reconciles changes since render.
    const opener=window.setTimeout(connect,1200);
    function resume() { clearTimeout(opener);connect(); refresh(true); }
    function push(event:MessageEvent) { if (event.data?.type==="famailink-share") refresh(); }
    window.addEventListener("online",resume);
    document.addEventListener("visibilitychange",resume);
    navigator.serviceWorker?.addEventListener?.("message",push);
    return ()=>{
      disposed=true; source?.close(); clearTimeout(opener);clearTimeout(timer); clearInterval(fallback);
      document.removeEventListener("visibilitychange",resume);
      window.removeEventListener("online",resume);
      navigator.serviceWorker?.removeEventListener?.("message",push);
    };
  },[personId,fast]);
}
