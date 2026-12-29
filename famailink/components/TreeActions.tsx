"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  displayName,
  kinds,
  protectedParents,
  type Network,
  type Proposal,
  type RelativeKind,
  type TreeCommand,
} from "@/lib/family/network";

type Person = { personId: string; displayName: string; gender: string; birthDate?: string };
type Graph = {
  peopleById: Map<string, Person>;
  visiblePeople: Person[];
  parentsByChild: Map<string, Set<string>>;
  childrenByParent: Map<string, Set<string>>;
  spousesByPerson: Map<string, Set<string>>;
};
type Page =
  | "members"
  | "invite"
  | "sent"
  | "add"
  | "edit"
  | "email"
  | "review"
  | "duplicate"
  | "welcome"
  | "path"
  | "done";
type Options = {
  graph: Graph;
  viewer: string;
  focus: string;
  network?: Network;
  membership?: Promise<Network | undefined>;
  welcome?: boolean;
  addParent?: boolean;
  pathIds?: string[];
  select: (id: string) => void;
};
const fullName = (p?: Person) => p?.displayName || "Relative";
const first = (p?: Person) => fullName(p).split(/\s+/)[0];
const labels = { eligible: "Invite", joined: "Joined", invited: "Invited" };
const familyUrl = (id: string) => "/tree?focus=" + encodeURIComponent(id);

function connection(graph: Graph, visible: Set<string>, viewer: string, target: string) {
  if (viewer === target || !visible.has(viewer) || !visible.has(target)) return [];
  const previous = new Map<string, { from: string; label: string }>();
  const queue = [viewer];
  for (const id of queue) {
    if (id === target) break;
    const links = [
      [graph.parentsByChild.get(id), "parent", "mother", "father"],
      [graph.childrenByParent.get(id), "child", "daughter", "son"],
      [graph.spousesByPerson.get(id), "spouse", "wife", "husband"],
    ] as const;
    function record(n: string, label: string) {
      if (n === viewer || previous.has(n) || !visible.has(n)) return;
      previous.set(n, { from: id, label });
      queue.push(n);
    }
    for (const [edges, neutral, female, male] of links)
      for (const n of edges ?? []) {
        const sex = graph.peopleById.get(n)?.gender;
        record(n, sex === "female" ? female : sex === "male" ? male : neutral);
      }
    for (const parent of graph.parentsByChild.get(id) ?? []) {
      if (!visible.has(parent)) continue;
      for (const n of graph.childrenByParent.get(parent) ?? []) {
        const sex = graph.peopleById.get(n)?.gender;
        record(n, sex === "female" ? "sister" : sex === "male" ? "brother" : "sibling");
      }
    }
  }
  const path = [];
  for (let id = target; id !== viewer; ) {
    const step = previous.get(id);
    if (!step) return [];
    path.push({ id, label: step.label, from: step.from });
    id = step.from;
  }
  return [{ id: viewer, label: "You", from: "" }, ...path.reverse()];
}

function Sheet({
  title,
  children,
  busy,
  close,
}: {
  title: string;
  children: ReactNode;
  busy: boolean;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal?.();
    return () => el.close?.();
  }, []);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
  }, [title]);
  return (
    <dialog
      ref={ref}
      className="family-sheet"
      aria-labelledby="family-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header>
        <h2 id="family-title">{title}</h2>
        <button disabled={busy} aria-label="Close" onClick={close}>
          ×
        </button>
      </header>
      <fieldset disabled={busy}>{children}</fieldset>
    </dialog>
  );
}

export function useTreeActions({ viewer, focus, graph, network, membership: pendingNetwork, welcome, pathIds, select, addParent }: Options) {
  const [loaded, setLoaded] = useState({ source: pendingNetwork, value: network, pending: !!pendingNetwork });
  const waiting = loaded.source !== pendingNetwork || loaded.pending;
  const data = waiting ? undefined : loaded.value;
  const setData = (value: Network | undefined) => setLoaded({ source: pendingNetwork, value, pending: false });
  useEffect(() => {
    if (!pendingNetwork) return;
    let current = true;
    const finish = (value?: Network) => {
      if (current) setLoaded({ source: pendingNetwork, value, pending: false });
    };
    void pendingNetwork.then(finish, () => finish());
    return () => { current = false; };
  }, [pendingNetwork]);
  const [page, setPage] = useState<Page | null>(welcome ? "welcome" : addParent ? "add" : null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [recipient, setRecipient] = useState(""),
    [email, setEmail] = useState(""),
    [message, setMessage] = useState("");
  const [channel, setChannel] = useState("Email"),
    [confirm, setConfirm] = useState(false);
  const [draft, setDraft] = useState<Proposal | null>(
    addParent
      ? {
          kind: "parent",
          anchor: focus,
          first: "",
          middle: "",
          last: "",
          gender: "unspecified",
          birthday: "",
          existing: "",
          parents: [],
          distinct: false,
        }
      : null,
  );
  const [command, setCommand] = useState<TreeCommand | null>(null);
  const [matches, setMatches] = useState<string[]>([]),
    [exact, setExact] = useState(false);
  const [replacement, setReplacement] = useState(""),
    [filter, setFilter] = useState("");
  const [notice, setNotice] = useState("");
  const [reason, setReason] = useState("");
  const changeId = useRef("");
  const person = (id: string) => graph.peopleById.get(id);
  const name = (id: string) => fullName(person(id));
  const short = (id: string) => first(person(id));
  const path = useMemo(
    () => connection(graph, new Set(pathIds ?? []), viewer, focus),
    [graph, pathIds, viewer, focus],
  );
  const status = (id: string) => data?.members[id];
  const eligible = graph.visiblePeople.filter(
    (p) => p.personId !== viewer && status(p.personId)?.state === "eligible",
  );
  const parentIds = Array.from(graph.parentsByChild.get(focus) ?? []);
  const spouseIds = Array.from(graph.spousesByPerson.get(focus) ?? []);
  const childIds = Array.from(graph.childrenByParent.get(focus) ?? []);
  const direct = Boolean(data?.admin || parentIds.includes(viewer));
  const reviewing = !(parentIds.includes(viewer) || data?.managed?.includes(focus) || focus === viewer);
  const title: Record<Page, string> = {
    members: "Family on Famailink",
    invite: "Invite " + short(recipient),
    sent: "Invitation sent",
    add: "Add family",
    edit: "Manage family",
    email: "Change email",
    review: "Review change",
    duplicate: "Is this the same person?",
    welcome: "Welcome, " + short(viewer) + "!",
    path: "How you’re related",
    done: "Family activity",
  };
  function show(next: Page | null) {
    setPage(next);
    setError("");
    setNotice("");
  }
  function close() {
    if (welcome && window.location.search.includes("welcome=")) window.history.replaceState(null, "", "/tree");
    show(null);
  }
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setError(
        e instanceof TypeError
          ? "Connection interrupted. Please retry."
          : e instanceof Error
            ? e.message
            : "Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function reload() {
    const res = await fetch("/api/tree/invitations", { cache: "no-store" });
    if (!res.ok) throw Error("Could not load membership. Please retry.");
    setData(await res.json());
  }
  function start(id: string) {
    setRecipient(id);
    setEmail("");
    setChannel("Email");
    setConfirm(false);
    setMessage(
      `Hi ${short(id)}! Join me on Famailink to explore our family tree and share stories and photos. — ${short(viewer)}`,
    );
    show("invite");
  }
  function membership(id: string) {
    const member = status(id);
    if (!member) return null;
    if (member.state === "joined") return <small>Joined</small>;
    return (
      <button
        type="button"
        className={member.state === "eligible" ? "primary-button" : "tree-control-btn"}
        aria-label={labels[member.state] + " · " + name(id)}
        onClick={() => start(id)}
      >
        {labels[member.state]}
      </button>
    );
  }
  function badge(id: string) {
    const s = status(id)?.state;
    return s ? (
      <span className={"tree-badge " + s} title={labels[s]}>
        {s === "joined" ? "✓" : s === "invited" ? "◷" : "+"}
      </span>
    ) : null;
  }
  async function invite(withdraw = false) {
    const response = await fetch("/api/tree/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        withdraw
          ? { action: "withdraw", inviteId: status(recipient)?.withdrawId }
          : { action: "invite", personId: recipient, email, message },
      ),
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.message || "Could not update invitation.");
    show(withdraw ? "members" : "sent");
    if (data)
      setData({
        ...data,
        members: {
          ...data.members,
          [recipient]: withdraw ? { state: "eligible", emailOnFile: true } : { state: "invited" },
        },
      });
    await reload();
  }
  const note = message + "\n\nCheck your email for the private invitation from Famailink.";
  const memberList = (people: Person[]) =>
    people.map((p) => (
      <div className="tree-row" key={p.personId}>
        <span>
          {badge(p.personId)} {p.displayName}
        </span>
        {membership(p.personId)}
      </div>
    ));
  function directory(isWelcome: boolean) {
    const relatives = graph.visiblePeople.filter((p) => p.personId !== viewer);
    return (
      <>
        {isWelcome ? (
          <>
            <p>
              Your family tree has {relatives.length} relatives.{" "}
              {relatives.filter((p) => status(p.personId)?.state === "joined").length} have joined and{" "}
              {relatives.filter((p) => status(p.personId)?.state === "invited").length} have an invitation.
            </p>
            <button className="primary-button" onClick={close}>
              Explore my family
            </button>
            {!parentIds.length && <button onClick={() => add("parent")}>Add my parents</button>}
            <h3>Invite your family</h3>
          </>
        ) : (
          <>
            <p>✓ Joined · ◷ Invited · + Available to invite</p>
            <a className="primary-button" href="/family">
              Family administration
            </a>
            <a href="/family?tab=requests">Requests &amp; history</a>
            <input
              type="search"
              placeholder="Find a relative"
              aria-label="Find a relative"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </>
        )}
        {waiting ? <p role="status">Loading membership…</p> : !data ? (
          <button onClick={() => void run(reload)}>Retry membership</button>
        ) : isWelcome ? (
          eligible.length ? (
            <>
              {memberList(eligible.slice(0, 4))}
              <button onClick={() => show("members")}>See all members</button>
            </>
          ) : (
            <p>No relatives waiting for an invitation.</p>
          )
        ) : (
          memberList(
            relatives.filter(
              (p) => status(p.personId) && p.displayName.toLowerCase().includes(filter.toLowerCase()),
            ),
          )
        )}
      </>
    );
  }
  function inviteForm() {
    const member = status(recipient);
    if (member?.state === "invited")
      return (
        <>
          <p>{name(recipient)} already has a pending invitation.</p>
          {member.withdrawId && (
            <button onClick={() => (confirm ? void run(() => invite(true)) : setConfirm(true))}>
              {confirm ? "Confirm withdrawal" : "Withdraw invitation"}
            </button>
          )}
        </>
      );
    return (
      <>
        <p>{name(recipient)} will receive regular member access. The private link expires in 14 days.</p>
        <div className="tree-choices">
          {["Email", "Text", "Share"].map((c) => (
            <button
              key={c}
              aria-pressed={channel === c}
              onClick={() => {
                setChannel(c);
                setConfirm(false);
              }}
            >
              {c}
            </button>
          ))}
        </div>
        {member?.emailOnFile ? (
          <p>We’ll use the email on file.</p>
        ) : (
          <label>
            Recipient email
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setConfirm(false);
              }}
            />
          </label>
        )}
        {channel !== "Email" && (
          <small>
            After the email is sent, you can {channel === "Text" ? "text" : "share"} a personal note. The
            activation link stays in their inbox.
          </small>
        )}
        <label>
          Your message
          <textarea
            maxLength={350}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              setConfirm(false);
            }}
          />
        </label>
        {confirm && <p>Confirm that this invitation is for {name(recipient)}. Only they should open it.</p>}
        <button
          className="primary-button"
          disabled={!message.trim() || (!member?.emailOnFile && !email.trim())}
          onClick={() => (confirm ? void run(() => invite()) : setConfirm(true))}
        >
          {confirm ? "Send invitation" : "Review invitation"}
        </button>
      </>
    );
  }
  function sent() {
    return (
      <>
        <p>We emailed {name(recipient)} a private invitation.</p>
        {channel === "Text" && (
          <a className="primary-button" href={"sms:?body=" + encodeURIComponent(note)}>
            Open text message
          </a>
        )}
        {channel === "Share" && (
          <button
            onClick={() =>
              void run(async () => {
                if (navigator.share) {
                  await navigator.share({ text: note });
                  return;
                }
                await navigator.clipboard.writeText(note);
                setNotice("Note copied.");
              })
            }
          >
            {typeof navigator !== "undefined" && typeof navigator.share === "function"
              ? "Share note"
              : "Copy note"}
          </button>
        )}
        <button onClick={close}>Back to tree</button>
      </>
    );
  }

  function add(kind?: RelativeKind) {
    setDraft(
      kind
        ? {
            kind,
            anchor: focus,
            first: "",
            middle: "",
            last: kind === "spouse" ? "" : name(focus).split(" ").at(-1) || "",
            birthday: "",
            gender: "unspecified",
            parents:
              kind === "child" && spouseIds.length === 1 ? [spouseIds[0]] : kind === "sibling" ? parentIds : [],
            existing: "",
            distinct: false,
          }
        : null,
    );
    show("add");
  }
  function review(c: TreeCommand) {
    setReason("");
    setCommand(c);
    changeId.current = crypto.randomUUID();
    show("review");
  }
  const options =
    (page === "add" || page === "review") &&
    graph.visiblePeople
      .filter((p) => p.personId !== focus)
      .map((p) => (
        <option key={p.personId} value={p.personId}>
          {p.displayName}
        </option>
      ));
  function adding() {
    const d = draft;
    if (!d)
      return (
        <>
          <p>How is this person related to {name(focus)}?</p>
          {(Object.keys(kinds) as RelativeKind[]).map((k) => {
            const reason =
              k === "sibling" && !parentIds.length
                ? "Add a parent first"
                : (k === "parent" && parentIds.length >= 2) || (k === "spouse" && spouseIds.length)
                  ? "Already linked"
                  : "";
            return (
              <button key={k} disabled={!!reason} onClick={() => add(k)}>
                {kinds[k]} {reason && " · " + reason}
              </button>
            );
          })}
          <button
            onClick={() => {
              setReplacement("");
              show("edit");
            }}
          >
            Correct or remove a relationship
          </button>
        </>
      );
    return (
      <>
        <button onClick={() => add()}>
          ‹ {kinds[d.kind]} of {name(focus)}
        </button>
        {d.kind === "child" && (
          <label>
            Second parent (optional)
            <select
              value={d.parents[0] || ""}
              onChange={(e) => setDraft({ ...d, parents: e.target.value ? [e.target.value] : [] })}
            >
              <option value="">Only {name(focus)}</option>
              {options}
            </select>
          </label>
        )}
        {d.kind === "sibling" && (
          <>
            <strong>Which parents do they share?</strong>
            {parentIds.map((id) => (
              <label className="tree-check" key={id}>
                <input
                  type="checkbox"
                  checked={d.parents.includes(id)}
                  onChange={(e) =>
                    setDraft({
                      ...d,
                      parents: e.target.checked ? [...d.parents, id] : d.parents.filter((v) => v !== id),
                    })
                  }
                />
                {name(id)}
              </label>
            ))}
          </>
        )}
        {!d.existing && (
          <>
            {(["first", "middle", "last", "birthday"] as const).map((field) => (
              <label key={field}>
                {
                  {
                    first: "First name",
                    middle: "Middle name (optional)",
                    last: "Last name",
                    birthday: "Birthday (optional)",
                  }[field]
                }
                <input
                  maxLength={100}
                  type={field === "birthday" ? "date" : "text"}
                  value={d[field]}
                  onChange={(e) => setDraft({ ...d, [field]: e.target.value })}
                />
              </label>
            ))}
            <label>
              Gender
              <select value={d.gender} onChange={(e) => setDraft({ ...d, gender: e.target.value })}>
                <option value="unspecified">Unknown</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </label>
          </>
        )}
        <button
          className="primary-button"
          disabled={
            (!d.existing && (!d.first.trim() || !d.last.trim())) || (d.kind === "sibling" && !d.parents.length)
          }
          onClick={() => review({ action: "add", proposal: d })}
        >
          Review addition
        </button>
      </>
    );
  }
  function editing() {
    const links = [
      ["parent", parentIds],
      ["child", childIds],
      ["spouse", spouseIds],
    ] as const;
    return (
      <>
        <p>
          Manage {name(focus)}’s recorded family links. Siblings share a parent. Removing a link keeps both
          profiles.
        </p>
        {links.map(([kind, ids]) =>
          ids.map((id) => (
            <div key={kind + id} className="tree-row">
              <span>
                {kinds[kind]} · {name(id)}
              </span>
              <button
                onClick={() => review({ action: "remove", anchor: focus, kind, previous: id, replacement: "" })}
              >
                Remove
              </button>
              <button
                onClick={() => {
                  setReplacement("");
                  review({ action: "replace", anchor: focus, kind, previous: id, replacement: "" });
                }}
              >
                Correct
              </button>
            </div>
          )),
        )}
        {data && (
          <button
            onClick={() => {
              setEmail("");
              show("email");
            }}
          >
            Change email on file
          </button>
        )}
      </>
    );
  }
  async function save(payload: object) {
    const response = await fetch("/api/tree/changes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) {
      if (result.matches && page === "review") {
        setMatches(result.matches);
        setExact(result.exact);
        show("duplicate");
        return;
      }
      throw Error(result.message || "Could not save this change.");
    }
    if (result.state === "approved") {
      window.location.assign(familyUrl(result.personId || viewer));
      return;
    }
    show("done");
    setNotice(
      result.state === "declined"
        ? "Request declined."
        : "Request recorded. You can follow it in family activity.",
    );
  }
  function reviewForm(c: TreeCommand) {
    if (c.action !== "add" && c.action !== "replace" && c.action !== "remove" && c.action !== "email") return null;
    const waiting = protectedParents(c);
    const needs = c.action === "email" ? !direct : reviewing;
    const target =
      c.action === "add" ? (c.proposal.existing ? name(c.proposal.existing) : displayName(c.proposal)) : "";
    return (
      <>
        {c.action === "add" ? (
          <>
            <p>
              Add <strong>{target}</strong> as {name(focus)}’s {c.proposal.kind}?
            </p>
            {!c.proposal.existing && (
              <small>{[c.proposal.birthday, c.proposal.gender].filter(Boolean).join(" · ")}</small>
            )}
            {c.proposal.parents.length > 0 && (
              <p>
                {c.proposal.kind === "child" ? "Other parent" : "Shared parents"} ·{" "}
                {c.proposal.parents.map(name).join(", ")}
              </p>
            )}
            <small>Adding a family connection can expand who sees family information. No login is created.</small>
          </>
        ) : c.action === "email" ? (
          <p>
            Replace the email for {name(focus)} with {c.address}? Pending invitations will be withdrawn.
          </p>
        ) : (
          <>
            <p>
              {c.action === "replace" ? "Replace" : "Remove"} {name(c.previous)} as {name(focus)}’s {c.kind}? This
              changes the recorded link for both people.
            </p>
            {c.action === "replace" && (
              <label>
                Correct person
                <select value={replacement} onChange={(e) => setReplacement(e.target.value)}>
                  <option value="">Select a relative</option>
                  {options}
                </select>
              </label>
            )}
          </>
        )}
        {waiting ? (
          <>
            <p>
              Immediate family members have seven days to object. The change is automatic unless someone objects.
              An app administrator resolves disputes.
            </p>
            <label>
              Reason for your family
              <textarea maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
          </>
        ) : (
          <p>
            {needs
              ? c.action === "email"
                ? "A recorded parent or administrator must approve this address."
                : "This person or their family administrator can approve this change."
              : "This change will apply immediately."}
          </p>
        )}
        <button
          className="primary-button"
          disabled={
            (waiting && !reason.trim()) || (c.action === "replace" && (!replacement || replacement === c.previous))
          }
          onClick={() =>
            void run(() =>
              save({ id: changeId.current, reason, command: c.action === "replace" ? { ...c, replacement } : c }),
            )
          }
        >
          {waiting ? "Start 7-day review" : needs ? "Request approval" : "Confirm change"}
        </button>
        <button onClick={() => show(c.action === "add" ? "add" : c.action === "email" ? "email" : "edit")}>
          Go back
        </button>
      </>
    );
  }
  function body() {
    switch (page) {
      case "welcome":
        return directory(true);
      case "members":
        return directory(false);
      case "invite":
        return inviteForm();
      case "sent":
        return sent();
      case "path":
        return path.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              close();
              if (s.id !== focus) select(s.id);
            }}
          >
            {name(s.id)} · {s.from === viewer ? "Your " : s.from ? short(s.from) + "’s " : ""}
            {s.label}
          </button>
        ));
      case "add":
        return adding();
      case "edit":
        return editing();
      case "email":
        return (
          <>
            <p>
              Changing {name(focus)}’s recorded email requires their parent or an administrator. This does not
              reset a login.
            </p>
            <label>
              New email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button
              disabled={!email.trim()}
              onClick={() => review({ action: "email", anchor: focus, address: email.trim() })}
            >
              Review email change
            </button>
          </>
        );
      case "review":
        return command && reviewForm(command);
      case "duplicate":
        return (
          draft && (
            <>
              <p>Check these possible matches before adding another person.</p>
              {matches.map((id) => (
                <button key={id} onClick={() => review({ action: "add", proposal: { ...draft, existing: id } })}>
                  Link {name(id)} {person(id)?.birthDate}
                </button>
              ))}
              {!exact ? (
                <button onClick={() => review({ action: "add", proposal: { ...draft, distinct: true } })}>
                  This is a different person
                </button>
              ) : (
                <small>A matching name and birthday already exist.</small>
              )}
              <button onClick={() => show("add")}>Edit details</button>
            </>
          )
        );
      case "done":
        return (
          <a className="primary-button" href="/family?tab=requests">
            View requests
          </a>
        );
    }
  }
  return {
    badge,
    membership: membership(focus),
    path: path.length > 1 && (
      <nav className="tree-path" aria-label="Your relationship path">
        {(path.length > 3 ? [path[0], null, path.at(-1)!] : path).map((s, i) => (
          <button
            key={s?.id ?? "more"}
            type="button"
            onClick={() => (s && s.id !== focus ? select(s.id) : show("path"))}
            aria-label={s && s.id !== focus ? name(s.id) : "How you’re related"}
          >
            {i > 0 && "› "}
            {s ? (s.id === viewer ? "You" : short(s.id)) : "…"}
          </button>
        ))}
        <button type="button" onClick={() => show("path")}>
          See path
        </button>
      </nav>
    ),
    members: (
      <button
        className="tree-control-btn" data-tour="members"
        onClick={() => {
          setFilter("");
          show("members");
        }}
      >
        Members
      </button>
    ),
    activity: (
      <a className="tree-control-btn" href="/family">
        Family admin
      </a>
    ),
    add: (
      <button className="primary-button" onClick={() => add()}>
        + Add Family
      </button>
    ),
    manage: (
      <button className="tree-manage" onClick={() => show("edit")}>
        Manage links &amp; email
      </button>
    ),
    addParent: <button onClick={() => add("parent")}>Add parent</button>,
    modal: page && (
      <Sheet title={title[page]} busy={busy} close={close}>
        {waiting && (page === "edit" || page === "add" || page === "email" || page === "review")
          ? <p role="status">Loading membership…</p>
          : body()}
        {busy && <p role="status">Working…</p>}
        {notice && <p role="status">{notice}</p>}
        {error && <p role="alert">{error}</p>}
      </Sheet>
    ),
  };
}
