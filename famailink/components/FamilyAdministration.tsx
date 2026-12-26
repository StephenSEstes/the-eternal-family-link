"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { lifeTypes, type LifeKind, type LifePrompt } from "@/lib/family/life";
import { type FamilyBoard, type TreeCommand, type Review, protectedParents } from "@/lib/family/network";

const tabs = { people: "People", requests: "Requests", activity: "Activity", life: "Life events" };
type Tab = keyof typeof tabs;
const date = (s: string) => new Date(s).toLocaleString();
const api = "/api/tree/changes";
type Draft = { command: TreeCommand; label: string; promptId?: string; id: string };
const isOpen = (item: Review) => ["pending", "waiting", "disputed"].includes(item.state);

export function FamilyAdministration({ viewer, tab, prompt }: { viewer: string; tab?: string; prompt?: string }) {
  const [screen, setScreen] = useState<Tab>(
    prompt ? "life" : tab && Object.hasOwn(tabs, tab) ? (tab as Tab) : "people",
  );
  const [board, setBoard] = useState<FamilyBoard | null>(null);
  const [version, refresh] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [unitKey, chooseUnit] = useState(""),
    [childId, chooseChild] = useState("");
  const [edit, setEdit] = useState<"links" | "details" | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null),
    [matches, setMatches] = useState<string[]>([]),
    [exact, setExact] = useState(false);
  const [birthParent, setBirthParent] = useState(viewer);
  const [life, setLife] = useState(prompt || ""),
    [kind, setKind] = useState<LifeKind>();
  const lock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(api, { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw Error();
        const next = (await res.json()) as FamilyBoard;
        if (!controller.signal.aborted) setBoard(next);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Could not load family activity.");
      });
    return () => controller.abort();
  }, [version]);
  function reload() {
    setBoard(null);
    refresh((v) => v + 1);
    setError("");
  }
  function changeScreen(next: Tab) {
    setScreen(next);
    setError("");
    setMessage("");
    setDraft(null);
    setMatches([]);
    setEdit(null);
  }
  async function send(payload: object, next: Tab, path = api) {
    if (lock.current) return;
    setBusy(true);
    lock.current = true;
    setError("");
    setMessage("");
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        if (Array.isArray(result.matches) && draft) {
          setMatches(result.matches);
          setExact(result.exact);
        }
        setError(result.message || "Check the details and try again.");
        return;
      }
      const target =
        result.state === "waiting" || result.state === "pending" || result.state === "disputed"
          ? "requests"
          : next;
      changeScreen(target);
      setLife("");
      setKind(undefined);
      setMessage(
        (
          {
            waiting: "Review started. Your immediate family can object for seven days.",
            approved: "Change recorded.",
            declined: "Request declined.",
            pending: "Your request is awaiting family approval.",
            disputed: "Automatic approval stopped. An app administrator will review the dispute.",
            stale: "The record changed. Submit a new request.",
          } as Record<string, string>
        )[result.state] || "Suggestion updated.",
      );
      reload();
    } catch {
      setError("Connection interrupted. Retry or check Activity before submitting again.");
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  if (!board)
    return (
      <section className="family-admin">
        {error ? (
          <div role="alert">
            {error} <button onClick={reload}>Retry</button>
          </div>
        ) : (
          <p role="status">Loading family activity…</p>
        )}
      </section>
    );
  const { people, units, items, suggestions } = board;
  const byId = new Map(people.map((p) => [p.id, p]));
  const name = (id: string) => byId.get(id)?.name || "Family member";
  const unit = units.find((u) => u.key === unitKey) ?? units[0];
  const child = byId.get(unit?.children.includes(childId) ? childId : unit?.children[0]);
  const open = items.filter(isOpen);
  const lifeItem = suggestions.find((p) => p.id === life);
  const request = (command: TreeCommand, label: string, promptId?: string) => {
    setDraft({ command, label, promptId, id: crypto.randomUUID() });
    setMatches([]);
    setError("");
  };
  const opts = (ids: string[]) =>
    ids.map((id) => (
      <option key={id} value={id}>
        {name(id)}
      </option>
    ));
  const all = people
    .filter((p) => !p.deceased)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => p.id);
  const link = (id: string) => "/tree?focus=" + encodeURIComponent(id);
  const unitTitle = (u: typeof unit) => u.parents.map(name).join(" & ") || "Immediate family";
  const reason = (
    <label>
      Reason for the family
      <textarea name="reason" required maxLength={500} />
    </label>
  );
  function decision(item: Review) {
    if (!item.canObject && !item.canReview) return null;
    const disputed = item.state === "disputed";
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;
          void send(
            { id: item.id, decision: button.value, reason: new FormData(e.currentTarget).get("reason") },
            "activity",
          );
        }}
      >
        {disputed && <h3>Resolve as app administrator</h3>}
        {(item.canObject || disputed) && (
          <label>
            {disputed ? "Decision for the family" : "Reason for the app administrator"}
            <textarea name="reason" required maxLength={500} />
          </label>
        )}
        <div className="fa-actions">
          {item.canObject ? (
            <button value="object">Object to request</button>
          ) : (
            <>
              <button value="decline">Decline</button>
              <button className="primary-button" value="approve">
                Approve
              </button>
            </>
          )}
        </div>
      </form>
    );
  }
  const card = (item: Review) => (
    <article key={item.id}>
      <h3>{item.description}</h3>
      <small>
        By {item.author} · {date(item.time)}
      </small>
      {item.reason && <p>{item.reason}</p>}
      {item.state === "waiting" && item.due ? (
        <div className="fa-note">
          Object before {date(item.due)}. After seven days without an objection the change applies automatically.
        </div>
      ) : (
        <strong>
          {item.state === "disputed"
            ? "Paused for dispute resolution"
            : item.state === "pending"
              ? "Awaiting review"
              : item.state}
        </strong>
      )}
      {item.address && <p>{item.address}</p>}
      {item.details && <p>{item.details}</p>}
      {item.objector && (
        <small>
          {item.objector} objected {item.objectedAt && date(item.objectedAt)}
        </small>
      )}
      {item.objection && <p>{item.objection}</p>}
      {item.reviewer && (
        <small>
          {item.reviewer} · {item.decidedAt && date(item.decidedAt)}
        </small>
      )}
      {item.resolution && <p>{item.resolution}</p>}
      {decision(item)}
    </article>
  );
  const reviewing =
    draft &&
    (protectedParents(draft.command) || draft.command.action === "appoint" || draft.command.action === "revoke");
  function confirm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!draft) return;
    void send({ ...draft, reason: new FormData(e.currentTarget).get("reason") }, "activity");
  }
  function lifeForm(p: LifePrompt) {
    const event = kind ?? p.kind;
    const birth = event === "Birth",
      death = event === "Death or remembrance";
    const familyIds = new Set(units.flatMap((u) => [...u.parents, ...u.children]));
    const options = people.filter(
      (person) =>
        familyIds.has(person.id) &&
        (event === "Birthday" ? person.first !== undefined : !person.deceased && (!death || person.id !== viewer)),
    );
    const families = units.filter((u) => u.parents.includes(birthParent));
    const other =
      families.length === 1
        ? families[0].parents.find((i) => i !== birthParent && !byId.get(i)?.deceased)
        : undefined;
    return (
      <form
        key={p.id}
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          const val = (k: string) => String(d.get(k) || "").trim();
          const anchor = val("person"),
            day = val("date");
          if (birth) {
            const second = val("other");
            request(
              {
                action: "add",
                proposal: {
                  kind: "child",
                  anchor: birthParent,
                  first: val("first"),
                  middle: val("middle"),
                  last: val("last"),
                  birthday: day,
                  gender: "unspecified",
                  parents: second ? [second] : [],
                  existing: "",
                  distinct: false,
                },
              },
              "Add " +
                [val("first"), val("middle"), val("last")].filter(Boolean).join(" ") +
                " · " +
                day +
                " · Parents " +
                [birthParent, second].filter(Boolean).map(name).join(" and "),
              p.id,
            );
          } else
            request(
              { action: "milestone", kind: event, anchor, date: day, confirmed: true },
              (death ? "Record death" : event) + " · " + name(anchor) + " · " + day,
              p.id,
            );
        }}
      >
        <label>
          Event
          <select value={event} onChange={(e) => setKind(e.target.value as LifeKind)}>
            {lifeTypes.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        {birth ? (
          <>
            <label>
              First name
              <input name="first" required maxLength={100} />
            </label>
            <label>
              Middle name
              <input name="middle" maxLength={100} />
            </label>
            <label>
              Last name
              <input name="last" required maxLength={100} defaultValue={name(viewer).split(" ").at(-1)} />
            </label>
            <label>
              Parent
              <select name="parent" required value={birthParent} onChange={(e) => setBirthParent(e.target.value)}>
                {opts(all)}
              </select>
            </label>
            <label>
              Second parent
              <select key={birthParent} name="other" defaultValue={other || ""}>
                <option value="">Only {name(birthParent)}</option>
                {opts(all.filter((id) => id !== birthParent))}
              </select>
            </label>
            <small>Check both parents. Changes to another family may require their approval.</small>
          </>
        ) : (
          <label>
            Person
            <select name="person" key={event} required defaultValue="">
              <option value="">Choose a relative</option>
              {opts(options.map((v) => v.id))}
            </select>
          </label>
        )}
        <label>
          {death ? "Date of death" : birth || event === "Birthday" ? "Birthdate" : "Event date"}
          <input
            name="date"
            key={event + "date"}
            type="date"
            required
            defaultValue={event === "Birthday" ? "" : p.date}
          />
        </label>
        {death ? (
          <label className="fa-check">
            <input type="checkbox" required />I have verified this death and date. This affects invitations and
            family authority.
          </label>
        ) : !birth && event !== "Birthday" ? (
          <p>Record this milestone in family activity. Relationships stay unchanged.</p>
        ) : null}
        <button className="primary-button">Review update</button>
      </form>
    );
  }
  return (
    <section className="family-admin">
      <header>
        <h1>Family administration</h1>
        <Link href="/tree">Family tree</Link>
      </header>
      <nav>
        {(Object.keys(tabs) as Tab[]).map((t) => (
          <button key={t} disabled={busy} aria-pressed={screen === t} onClick={() => changeScreen(t)}>
            {tabs[t]}
            {t === "requests" && open.length
              ? " · " + open.length
              : t === "life" && suggestions.length
                ? " · " + suggestions.length
                : ""}
          </button>
        ))}
      </nav>
      {message && (
        <div role="status" className="fa-note">
          {message}
        </div>
      )}
      <fieldset disabled={busy}>
        {draft ? (
          <section className="fa-box">
            <h2>Review change</h2>
            <strong>{draft.label}</strong>
            {matches.length && draft.command.action === "add" ? (
              <>
                <p>Possible matches. Connecting an existing person requires a seven-day review.</p>
                {matches.map((id) => (
                  <button
                    key={id}
                    onClick={() => {
                      if (draft.command.action === "add")
                        request(
                          { action: "add", proposal: { ...draft.command.proposal, existing: id } },
                          "Connect " + name(id) + " to the selected parents",
                          draft.promptId,
                        );
                    }}
                  >
                    Review {name(id)}
                  </button>
                ))}
                {!exact && (
                  <button
                    onClick={() => {
                      if (draft.command.action === "add")
                        request(
                          { action: "add", proposal: { ...draft.command.proposal, distinct: true } },
                          draft.label,
                          draft.promptId,
                        );
                    }}
                  >
                    Different person
                  </button>
                )}
              </>
            ) : (
              <form onSubmit={confirm}>
                {reviewing ? (
                  <>
                    <p>
                      Immediate family members get seven days to object. An objection pauses the change until an
                      app administrator resolves it.
                    </p>
                    {reason}
                  </>
                ) : (
                  <p>Confirm this change to the family record.</p>
                )}
                <button className="primary-button">{reviewing ? "Start 7-day review" : "Confirm change"}</button>
              </form>
            )}
            <button
              onClick={() => {
                setDraft(null);
                setMatches([]);
                setError("");
              }}
            >
              Cancel
            </button>
          </section>
        ) : null}
        <div hidden={!!draft}>
          {screen === "requests" || screen === "activity" ? (
            <section className="fa-box">
              <h2>{screen === "requests" ? "Open requests" : "Family activity"}</h2>
              <small>Across your families</small>
              {(screen === "requests" ? open : items).map(card)}
              {!(screen === "requests" ? open : items).length && (
                <p>No {screen === "requests" ? "open requests" : "activity"} yet.</p>
              )}
              <button onClick={reload}>Refresh</button>
            </section>
          ) : screen === "life" ? (
            <section className="fa-box">
              <h2>Life events · Only you</h2>
              <p>
                Only confirmed changes and requests go into family activity. Your message stays with its original
                audience.
              </p>
              {!suggestions.length && <p>No suggestions waiting.</p>}
              {[...suggestions]
                .sort((a, b) => Number(b.id === life) - Number(a.id === life))
                .map((p) => (
                  <article key={p.id}>
                    <h3>{p.kind}</h3>
                    <small>
                      {p.source} · {p.manual ? "Selected" : "Recognized"} · {date(p.created)}{" "}
                      {p.later ? "· Saved for later" : ""}
                    </small>
                    {lifeItem === p && lifeForm(p)}
                    <div className="fa-actions">
                      {lifeItem !== p && (
                        <button
                          onClick={() => {
                            setBirthParent(viewer);
                            setLife(p.id);
                            setKind(undefined);
                          }}
                        >
                          Review
                        </button>
                      )}
                      {(!p.later || lifeItem === p) && (
                        <button
                          onClick={() =>
                            void send({ id: p.id, action: "later", personId: viewer }, "life", "/api/tree/life")
                          }
                        >
                          Later
                        </button>
                      )}
                      <button
                        onClick={() =>
                          void send({ id: p.id, action: "dismiss", personId: viewer }, "life", "/api/tree/life")
                        }
                      >
                        Dismiss
                      </button>
                    </div>
                  </article>
                ))}
            </section>
          ) : !unit ? (
            <section className="fa-box">
              <h2>No immediate family recorded yet</h2>
              <Link href="/tree">Add family from your tree</Link>
            </section>
          ) : (
            <div className="fa-grid">
              <section className="fa-box">
                <label>
                  Immediate family
                  <select
                    value={unit.key}
                    onChange={(e) => {
                      chooseUnit(e.target.value);
                      chooseChild("");
                      setEdit(null);
                    }}
                  >
                    {units.map((u) => (
                      <option value={u.key} key={u.key}>
                        {unitTitle(u)}
                      </option>
                    ))}
                  </select>
                </label>
                <small>Authority stays within this generation.</small>
                {unit.needsAdmin && (
                  <p className="fa-note">
                    No living parent or appointed administrator remains. A family member can request rights below.
                  </p>
                )}
                {!unit.manages && !byId.get(viewer)?.deceased && (
                  <button
                    className="primary-button"
                    onClick={() =>
                      request(
                        { action: "appoint", anchor: viewer, unit: unit.key },
                        "Request family admin rights · " + unitTitle(unit),
                      )
                    }
                  >
                    Request family admin rights
                  </button>
                )}
                <h2>Parents</h2>
                <small>Automatic authority for life, regardless of the children’s ages.</small>
                {unit.parents.map((i) => (
                  <div className="fa-row" key={i}>
                    <Link href={link(i)}>{name(i)}</Link>
                    <small>{byId.get(i)?.deceased ? "In memory" : "Automatic"}</small>
                  </div>
                ))}
                <h2>Appointed administrators</h2>
                {unit.appointed.map((i) => (
                  <div className="fa-row" key={i}>
                    <strong>{name(i)}</strong>
                    <button
                      onClick={() =>
                        request(
                          { action: "revoke", anchor: i, unit: unit.key },
                          "Remove " + name(i) + "’s appointed rights · " + unitTitle(unit),
                        )
                      }
                    >
                      Request removal
                    </button>
                  </div>
                ))}
                {!unit.appointed.length && <small>No appointed administrators.</small>}
                <p>
                  Each appointment or removal has its own seven-day review. Parents retain their automatic
                  authority.
                </p>
              </section>
              {child && (
                <section className="fa-box">
                  <h2>Children</h2>
                  <label>
                    Family member
                    <select
                      value={child.id}
                      onChange={(e) => {
                        chooseChild(e.target.value);
                        setEdit(null);
                      }}
                    >
                      {opts(unit.children)}
                    </select>
                  </label>
                  <Link href={link(child.id)}>View {child.name} in tree</Link>
                  <div className="fa-actions">
                    <button onClick={() => setEdit("links")}>Manage parent links</button>
                    {unit.manages && <button onClick={() => setEdit("details")}>Edit child details</button>}
                  </div>
                  {edit === "links" && (
                    <>
                      <p>
                        Connecting, changing or removing a parent always needs seven days for objections. Both
                        profiles are kept.
                      </p>
                      {unit.parents.map((id) => (
                        <article key={id}>
                          <strong>{name(id)}</strong>
                          <button
                            onClick={() =>
                              request(
                                {
                                  action: "remove",
                                  anchor: child.id,
                                  kind: "parent",
                                  previous: id,
                                  replacement: "",
                                },
                                "Remove " + name(id) + " as " + child.name + "’s parent",
                              )
                            }
                          >
                            Remove link
                          </button>
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const replacement = String(new FormData(e.currentTarget).get("replacement"));
                              request(
                                { action: "replace", anchor: child.id, kind: "parent", previous: id, replacement },
                                "Replace " +
                                  name(id) +
                                  " with " +
                                  name(replacement) +
                                  " as " +
                                  child.name +
                                  "’s parent",
                              );
                            }}
                          >
                            <label>
                              Correct parent
                              <select name="replacement" defaultValue="" required>
                                <option value="">Choose a relative</option>
                                {opts(
                                  people
                                    .filter((p) => !unit.parents.includes(p.id) && p.id !== child.id)
                                    .map((p) => p.id),
                                )}
                              </select>
                            </label>
                            <button>Review replacement</button>
                          </form>
                        </article>
                      ))}
                      {unit.parents.length < 2 && (
                        <Link href={link(child.id) + "&addParent=1"}>Connect missing parent</Link>
                      )}
                    </>
                  )}
                  {edit === "details" && unit.manages && (
                    <form
                      key={child.id}
                      onSubmit={(e) => {
                        e.preventDefault();
                        const d = new FormData(e.currentTarget),
                          v = (k: string) => String(d.get(k) || "").trim();
                        request(
                          {
                            action: "details",
                            anchor: child.id,
                            first: v("first"),
                            middle: v("middle"),
                            last: v("last"),
                            birthday: v("birthday"),
                          },
                          "Correct " +
                            child.name +
                            " · " +
                            [v("first"), v("middle"), v("last"), v("birthday")].filter(Boolean).join(" "),
                        );
                      }}
                    >
                      <label>
                        First name
                        <input required name="first" maxLength={100} defaultValue={child.first} />
                      </label>
                      <label>
                        Middle name
                        <input name="middle" maxLength={100} defaultValue={child.middle} />
                      </label>
                      <label>
                        Last name
                        <input required name="last" maxLength={100} defaultValue={child.last} />
                      </label>
                      <label>
                        Birthdate
                        <input name="birthday" placeholder="YYYY-MM-DD" defaultValue={child.birthday} />
                      </label>
                      <button>Review correction</button>
                    </form>
                  )}
                </section>
              )}
            </div>
          )}
        </div>
      </fieldset>
      {busy && <p role="status">Saving…</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
