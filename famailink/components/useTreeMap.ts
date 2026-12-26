"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";

type MapView = { x: number; y: number; scale: number; width: number; height: number };
export type MapControls = { zoom: (factor: number) => void; fit: () => void; view: MapView; restore?: MapView };
const initial = { x: 0, y: 0, scale: 1, width: 0, height: 0 };
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function useTreeMap(
  layout: {
    width: number;
    height: number;
    anchor: { x: number; y: number; width: number; height: number };
  } | null,
  controls: RefObject<MapControls | null>,
  nonce: number,
) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(initial);
  const [isPanning, setPanning] = useState(false);
  const [animateViewport, animate] = useState(false);
  const viewRef = useRef(initial);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const last = useRef({ x: 0, y: 0, distance: 0 });
  const moved = useRef(false);

  const paint = useCallback(
    (v: MapView, smooth = false) => {
      if (!layout) return;
      const next = {
        ...v,
        x: clamp(v.x, 48 - layout.width * v.scale, v.width - 48),
        y: clamp(v.y, 48 - layout.height * v.scale, v.height - 48),
      };
      viewRef.current = next;
      if (controls.current) controls.current.view = next;
      animate(smooth);
      setView(next);
    },
    [layout, controls],
  );

  const scaleAt = useCallback(
    (factor: number, cx?: number, cy?: number, dx = 0, dy = 0) => {
      const v = viewRef.current;
      const x = cx ?? v.width / 2,
        y = cy ?? v.height / 2;
      const scale = clamp(v.scale * factor, 0.18, 2.5);
      paint({ ...v, scale, x: x + dx - ((x - v.x) * scale) / v.scale, y: y + dy - ((y - v.y) * scale) / v.scale });
    },
    [paint],
  );

  useEffect(() => {
    const element = viewportRef.current;
    if (!element || !layout) return;
    function center(all = false, smooth = false) {
      if (!element || !layout) return;
      const width = element.clientWidth,
        height = element.clientHeight;
      if (!width || !height) return;
      const fit = Math.min(1, width / layout.width, height / layout.height);
      const scale = all ? fit : Math.max(0.76, fit);
      const a = layout.anchor;
      const x = width / 2 - (layout.width * scale <= width ? layout.width / 2 : a.x + a.width / 2) * scale;
      const y = height / 2 - (layout.height * scale <= height ? layout.height / 2 : a.y + a.height / 2) * scale;
      paint({ x, y, scale, width, height }, smooth);
    }
    const old = controls.current?.restore;
    controls.current = { view: viewRef.current, zoom: scaleAt, fit: () => center(true, true) };
    if (old && old.width === element.clientWidth && old.height === element.clientHeight) paint(old);
    else center(false, true);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth !== viewRef.current.width || element.clientHeight !== viewRef.current.height)
        center();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [layout, paint, scaleAt, controls, nonce]);

  function measure() {
    const [a, b] = pointers.current.values();
    return b
      ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }
      : { ...a, distance: 0 };
  }
  function point(e: PointerEvent) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }
  function release(e: PointerEvent) {
    if (!pointers.current.delete(e.pointerId)) return;
    if (pointers.current.size) last.current = measure();
    else setPanning(false);
  }
  return {
    viewportRef,
    isPanning,
    animateViewport,
    view,
    handlers: {
      onPointerDown(e: PointerEvent) {
        if (e.button !== 0 || pointers.current.size >= 2) return;
        animate(false);
        moved.current = pointers.current.size > 0;
        pointers.current.set(e.pointerId, point(e));
        last.current = measure();
        const capture = (e.target as Element).closest("button") || e.currentTarget;
        capture.setPointerCapture?.(e.pointerId);
      },
      onPointerMove(e: PointerEvent) {
        if (!pointers.current.has(e.pointerId)) return;
        pointers.current.set(e.pointerId, point(e));
        const next = measure(),
          prev = last.current,
          dx = next.x - prev.x,
          dy = next.y - prev.y;
        if (!moved.current && Math.hypot(dx, dy) < 6) return;
        moved.current = true;
        setPanning(true);
        scaleAt(prev.distance ? next.distance / prev.distance : 1, prev.x, prev.y, dx, dy);
        last.current = next;
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
      onClickCapture(e: React.MouseEvent) {
        if (moved.current && e.detail) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
    },
  };
}
