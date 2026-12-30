"use client";

import { useEffect, useState } from "react";
import {
  initialSelection,
  recipients,
  roles,
  scopes,
  type Directory,
  type Selection,
} from "@/lib/home/audience";

export function useAudience(active: boolean,thread="",topic="") {
  const [directory, setDirectory] = useState<Directory | null>(null);
  const [selection, setSelection] = useState({...initialSelection,side:"everyone"});
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const reload = () => {
    setDirectory(null);
    setFailed(false);
    setVersion((n) => n + 1);
  };
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    void fetch("/api/home/plans?"+new URLSearchParams({audience:"1",thread,topic}), { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data: Directory = await r.json();
        if (!controller.signal.aborted){
          setSelection({...initialSelection,side:data.sides.some(s=>s.id==="everyone")?"everyone":"mine"});
          setDirectory(data);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [active, version,thread,topic]);
  const selected = directory ? recipients(directory, selection) : [];
  return { thread,directory, selection, setSelection, failed, reload, selected };
}

export function AnnouncementAudience({ value }: { value: ReturnType<typeof useAudience> }) {
  const { directory, selection: s, setSelection, failed, reload, selected } = value;
  const [query, setQuery] = useState("");
  if (failed)
    return (
      <div role="alert">
        Recipients couldn’t load.{" "}
        <button type="button" onClick={reload}>
          Retry
        </button>
      </div>
    );
  if (!directory) return <p role="status">Checking who can receive this…</p>;
  if (!directory.people.length)
    return <p>No eligible recipients. Choose another audience or check sharing preferences.</p>;
  const set = (patch: Partial<Selection>) => setSelection({ ...s, ...patch });
  const included = new Set(selected.map((p) => p.id));
  const excluded = directory.people.filter((p) => s.exclude.includes(p.id));
  const add = (id: string) =>
    set({ exclude: s.exclude.filter((x) => x !== id), add: [...new Set([...s.add, id])] });
  const remove = (id: string) => set({ add: s.add.filter((x) => x !== id), exclude: [...s.exclude, id] });
  return (
    <div className="announcement-picker">
      {!value.thread&&<label>
        Family
        <select value={s.side} onChange={(e) => set({ side: e.target.value })}>
          {!directory.sides.some((side) => side.id === s.side) && (
            <option value={s.side}>Choose a current side</option>
          )}
          {directory.sides.map((side) => (
            <option key={side.id} value={side.id}>
              {side.name}
            </option>
          ))}
        </select>
      </label>}
      {s.side !== "everyone" && (
        <>
          <label>
            Relatives
            <select value={s.scope} onChange={(e) => set({ scope: e.target.value as Selection["scope"] })}>
              {Object.entries(scopes).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {s.scope === "custom" && (
            <div className="h-options">
              {(Object.keys(roles) as Selection["roles"]).map((role) => (
                <label key={role} className="h-follow">
                  <input
                    type="checkbox"
                    checked={s.roles.includes(role)}
                    onChange={(e) =>
                      set({
                        roles: e.target.checked ? [...s.roles, role] : s.roles.filter((r) => r !== role),
                      })
                    }
                  />
                  {roles[role]}
                </label>
              ))}
            </div>
          )}
          {s.scope !== "individual" && (
            <label className="h-follow">
              <input
                type="checkbox"
                checked={s.spouses}
                onChange={(e) => set({ spouses: e.target.checked })}
              />
              Include spouses of selected relatives
            </label>
          )}
        </>
      )}
      <small>
        {value.thread?"Only the selected members will see this on Home.":"Only subscribers allowed by your story sharing preferences can receive this."}
      </small>
      {!!excluded.length && (
        <div className="announcement-excluded">
          <strong>Excluded</strong>
          {excluded.map((p) => (
            <button type="button" key={p.id} onClick={() => add(p.id)}>
              Restore {p.name}
            </button>
          ))}
        </div>
      )}
      <details open={s.scope === "individual" || undefined}>
        <summary>Review or adjust recipients ({selected.length})</summary>
        <label>
          Find a recipient
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div className="h-options">
          {[...selected, ...directory.people.filter((p) => !included.has(p.id) && !s.exclude.includes(p.id))]
            .filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))
            .map((p) => (
              <div className="announcement-person" key={p.id}>
                <span>
                  {p.name}
                  {s.add.includes(p.id) && <small> · Added individually</small>}
                </span>
                <button
                  type="button"
                  aria-label={(included.has(p.id) ? "Exclude " : "Add ") + p.name}
                  onClick={() => (included.has(p.id) ? remove(p.id) : add(p.id))}
                >
                  {included.has(p.id) ? "Exclude" : "Add"}
                </button>
              </div>
            ))}
        </div>
      </details>
      <small aria-live="polite">
        {selected.length
          ? selected.length + " selected. Only you can see the recipient list."
          : "Select at least one recipient."}
      </small>
    </div>
  );
}
