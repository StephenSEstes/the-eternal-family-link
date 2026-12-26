import "server-only";
import { listPrompts, consumePrompt } from "./life.server";
import { isKind, validDay } from "./life";
import { protectedParents, type FamilyBoard } from "./network";
import { randomUUID } from "node:crypto";
import type { Connection } from "./network.server";
import { withConnection } from "@/lib/oci/client";
import { checkMember, contactFor, query, readFamily, validEmail } from "./network.server";
import { displayName, FamilyError, parseProposal, type Review, type TreeCommand } from "./network";

type Family = Awaited<ReturnType<typeof readFamily>>;
type Edge = { source: string; target: string; relation: "parent" | "spouse" };
type Stored = {
  command: TreeCommand;
  description: string;
  reason?: string;
  unit?: string;
  snapshot?: string;
  before?: string;
  removed?: Record<string, string>[];
};

const reject = (message: string): never => {
  throw new FamilyError(message);
};
const clean = (s: unknown) => (typeof s === "string" ? s.trim() : "");
const name = (f: Family, id: string) => f.graph.peopleById.get(id)?.displayName || id;

function parseCommand(input: TreeCommand): TreeCommand {
  if (input?.action === "add") return { action: "add", proposal: parseProposal(input.proposal || {}) };
  const anchor = clean(input?.anchor);
  if (input?.action === "appoint" || input?.action === "revoke")
    return { action: input.action, anchor, unit: clean(input.unit) };
  if (input?.action === "details") {
    const d = parseProposal({
      first: input.first,
      middle: input.middle,
      last: input.last,
      anchor,
      birthday: input.birthday,
      kind: "child",
      gender: "unspecified",
    });
    return { action: "details", anchor, first: d.first, middle: d.middle, last: d.last, birthday: d.birthday };
  }
  if (input?.action === "milestone") {
    const date = clean(input.date);
    if (!isKind(input.kind) || input.kind === "Birth" || !validDay(date) || input.confirmed !== true)
      reject("Confirm a person, event and valid date.");
    return { action: "milestone", anchor, kind: input.kind, date, confirmed: true };
  }
  if (input?.action === "email") {
    const address = clean(input.address).toLowerCase();
    if (!validEmail(address)) reject("Enter a valid email address.");
    return { action: "email", anchor, address };
  }
  if (
    (input?.action === "remove" || input?.action === "replace") &&
    ["parent", "spouse", "child"].includes(input.kind)
  ) {
    return {
      action: input.action,
      anchor,
      kind: input.kind,
      previous: clean(input.previous),
      replacement: input.action === "replace" ? clean(input.replacement) : "",
    };
  }
  return reject("Unsupported change.");
}

function subject(c: TreeCommand) {
  return c.action === "add" ? c.proposal.anchor : c.anchor;
}
function familyOf(f: Family, child: string) {
  return f.units.get(f.byChild.get(child) || "");
}
function manages(f: Family, child: string, actor: string) {
  const u = familyOf(f, child);
  return !!u && !f.deceased.has(actor) && (u.parents.includes(actor) || u.appointed.includes(actor));
}
function permitted(f: Family, c: TreeCommand, id: string, admin: boolean) {
  const anchor = subject(c);
  if (f.deceased.has(id)) return false;
  if (c.action === "email")
    return admin || (f.connected.has(anchor) && !!familyOf(f, anchor)?.parents.includes(id));
  if (c.action === "details") return manages(f, anchor, id);
  if (c.action === "milestone")
    return c.kind === "Birthday"
      ? manages(f, anchor, id)
      : [...f.units.values()].some((u) => {
          const members = [...u.parents, ...u.children];
          return members.includes(anchor) && members.includes(id);
        });
  return f.connected.has(anchor) && (anchor === id || manages(f, anchor, id));
}
function related(f: Family, id: string) {
  if (!f.connected.has(id)) reject("Choose a person in your connected family.");
}
function describe(f: Family, c: TreeCommand) {
  const who = name(f, subject(c));
  if (c.action === "appoint" || c.action === "revoke")
    return c.action === "appoint"
      ? "Appoint " + who + " as family administrator"
      : "Remove " + who + "’s appointed administrator rights";
  if (c.action === "details") return "Correct personal details for " + who;
  if (c.action === "milestone") {
    if (c.kind === "Death or remembrance") return "Record death · " + who;
    if (c.kind === "Birthday") return "Correct birthdate · " + who;
    return [c.kind, who, c.date].join(" · ");
  }
  if (c.action === "email") return `Change contact email for ${who}`;
  if (c.action === "add") {
    const p = c.proposal;
    const label = p.existing ? name(f, p.existing) : displayName(p);
    const parents = p.parents.map((id) => name(f, id)).join(" and ");
    return `${p.existing ? "Link" : "Add"} ${label} as ${who}’s ${p.kind}${parents ? ` · ${p.kind === "child" ? "Other parent" : "Shared parents"} · ${parents}` : ""}`;
  }
  if (!("previous" in c)) return reject("Unsupported change.");
  return `${c.action === "remove" ? "Remove" : "Replace"} ${name(f, c.previous)} as ${who}’s ${c.kind}${c.replacement ? " with " + name(f, c.replacement) : ""}`;
}

function edge(anchor: string, kind: string, other: string): Edge {
  return {
    source: kind === "parent" ? other : anchor,
    target: kind === "parent" ? anchor : other,
    relation: kind === "spouse" ? "spouse" : "parent",
  };
}
function hasAncestor(f: Family, person: string, ancestor: string) {
  const ancestors = new Set([person]);
  for (const id of ancestors) {
    if (id === ancestor) return true;
    for (const parent of f.graph.parentsByChild.get(id) ?? []) ancestors.add(parent);
  }
  return false;
}
function validateEdges(f: Family, edges: Edge[], remove?: Edge) {
  // Validation must not change the authorization graph used for the same request.
  const copy = (m: Map<string, Set<string>>) => new Map(Array.from(m, ([k, v]) => [k, new Set(v)] as const));
  const parentsByChild = copy(f.graph.parentsByChild),
    spousesByPerson = copy(f.graph.spousesByPerson);
  f = { ...f, graph: { ...f.graph, parentsByChild, spousesByPerson } };
  if (remove) {
    const map = remove.relation === "parent" ? parentsByChild : spousesByPerson;
    const [key, value] =
      remove.relation === "parent" ? [remove.target, remove.source] : [remove.source, remove.target];
    if (!map.get(key)?.delete(value)) reject("The original link has changed. Refresh the tree.");
    if (remove.relation === "spouse") map.get(value)?.delete(key);
  }
  const additions: Edge[] = [];
  for (const e of edges) {
    const { source, target, relation } = e;
    if (source === target) reject("A person cannot be linked to themselves.");
    if (relation === "parent") {
      const parents = parentsByChild.get(target) ?? new Set<string>();
      if (parents.has(source)) continue;
      if (parents.size >= 2 || hasAncestor(f, source, target) || spousesByPerson.get(target)?.has(source))
        reject("This link conflicts with the recorded family tree.");
      parents.add(source);
      parentsByChild.set(target, parents);
    } else if (
      spousesByPerson.get(source)?.size ||
      spousesByPerson.get(target)?.size ||
      hasAncestor(f, source, target) ||
      hasAncestor(f, target, source) ||
      [...(parentsByChild.get(source) ?? [])].some((p) => parentsByChild.get(target)?.has(p))
    ) {
      reject("Check the existing spouse and family links.");
    }
    additions.push(e);
  }
  if (edges.length && !additions.length) reject("This relationship is already recorded.");
  return additions;
}

function prepare(f: Family, c: TreeCommand, actor: string) {
  const anchor = subject(c);
  related(f, anchor);
  let target = anchor,
    remove: Edge | undefined;
  const edges: Edge[] = [];
  const entry: Stored = { command: c, description: describe(f, c) };
  if (f.deceased.has(actor)) reject("An active family member is required.");
  if (c.action === "appoint" || c.action === "revoke") {
    const u = f.units.get(c.unit);
    if (
      !u ||
      ![...u.parents, ...u.children].includes(actor) ||
      !u.children.includes(anchor) ||
      f.deceased.has(anchor)
    )
      throw new FamilyError("Choose an active member of this immediate family.");
    if (c.action === "appoint" ? anchor !== actor || u.appointed.includes(actor) : !u.appointed.includes(anchor))
      reject("Only a new personal request or removal of an appointed administrator is allowed.");
    entry.unit = c.unit;
    entry.description += " · " + u.parents.map((i) => name(f, i)).join(" and ") + "’s family";
  } else if (c.action === "details") {
    if (!manages(f, anchor, actor))
      reject("A living parent or appointed family administrator must make this correction.");
    if (
      f.records.some(
        (r) =>
          r.PERSON_ID !== anchor &&
          clean(r.FIRST_NAME).toLowerCase() === c.first.toLowerCase() &&
          clean(r.LAST_NAME).toLowerCase() === c.last.toLowerCase() &&
          c.birthday &&
          r.BIRTH_DATE === c.birthday,
      )
    )
      reject("Check for an existing person with this name and birthdate.");
    entry.unit = f.byChild.get(anchor);
  } else if (c.action === "milestone") {
    if (!permitted(f, c, actor, false)) reject("You do not have permission for this family change.");
    if (
      c.kind === "Death or remembrance" &&
      (anchor === actor ||
        f.deceased.has(anchor) ||
        clean(f.records.find((p) => p.PERSON_ID === anchor)?.BIRTH_DATE) > c.date)
    )
      reject("Check this person and the date of death.");
  } else if (c.action === "email") {
    if (f.deceased.has(anchor)) reject("This person is deceased.");
    entry.before = contactFor(f.records.find((r) => r.PERSON_ID === anchor)!);
    if (!entry.before) reject("Use Invite to supply a missing address.");
    if (entry.before === c.address) reject("This address is already on file.");
    if (
      f.records.some(
        (r) => r.PERSON_ID !== anchor && [contactFor(r), clean(r.ACCOUNT_EMAIL).toLowerCase()].includes(c.address),
      )
    )
      reject("Use a different contact address.");
  } else if (c.action === "add") {
    const p = c.proposal;
    target = p.existing || "person-" + randomUUID();
    if (p.existing) related(f, p.existing);
    if (target === anchor) reject("Select a different person.");
    if (!p.existing) {
      const norm = (v: string) => clean(v).toLowerCase();
      const matches = f.records.filter(
        (r) =>
          (norm(r.FIRST_NAME) === norm(p.first) && norm(r.LAST_NAME) === norm(p.last)) ||
          norm(r.DISPLAY_NAME) === norm(displayName(p)),
      );
      const exact = matches.some((r) => p.birthday && r.BIRTH_DATE === p.birthday);
      if (exact || (!p.distinct && matches.length)) {
        const ids = matches.filter((r) => f.connected.has(r.PERSON_ID)).map((r) => r.PERSON_ID);
        if (!ids.length && exact) reject("A possible duplicate needs administrator review.");
        throw new Duplicate(ids, exact);
      }
    }
    if (p.kind !== "sibling") edges.push(edge(anchor, p.kind, target));
    for (const parent of p.parents) {
      related(f, parent);
      if (p.kind === "sibling" && !f.graph.parentsByChild.get(anchor)?.has(parent))
        reject("Select a recorded shared parent.");
      if (parent === anchor) reject("Select a different second parent.");
      edges.push(edge(target, "parent", parent));
    }
  } else if ("previous" in c) {
    related(f, c.previous);
    remove = edge(anchor, c.kind, c.previous);
    if (c.action === "replace") {
      related(f, c.replacement);
      if (c.replacement === c.previous) reject("Choose a different replacement.");
      edges.push(edge(anchor, c.kind, c.replacement));
    }
  }
  return { target, entry, remove, additions: validateEdges(f, edges, remove) };
}

export class Duplicate extends FamilyError {
  constructor(
    public ids: string[],
    public exact: boolean,
  ) {
    super("Check for an existing profile before adding this person.");
  }
}

async function apply(db: Connection, plan: ReturnType<typeof prepare>, id: string, stamp: string) {
  const { entry, target, remove, additions } = plan;
  const c = entry.command;
  if (c.action === "appoint") {
    await db.execute(
      "INSERT INTO famailink_family_admins(unit_key,person_id,grant_id) VALUES(:unitKey,:target,:id)",
      { unitKey: c.unit, target, id },
    );
  } else if (c.action === "revoke") {
    await db.execute("DELETE FROM famailink_family_admins WHERE unit_key=:unitKey AND person_id=:target", {
      unitKey: c.unit,
      target,
    });
  } else if (c.action === "details") {
    await db.execute(
      "UPDATE people SET first_name=:givenName,middle_name=:middleName,last_name=:surname,display_name=:fullName,birth_date=:birthday WHERE person_id=:target",
      {
        givenName: c.first,
        middleName: c.middle,
        surname: c.last,
        fullName: [c.first, c.middle, c.last].filter(Boolean).join(" "),
        birthday: c.birthday,
        target,
      },
    );
  } else if (c.action === "milestone" && c.kind === "Birthday") {
    await db.execute("UPDATE people SET birth_date=:birthday WHERE person_id=:target", {
      birthday: c.date,
      target,
    });
  } else if (c.action === "milestone" && c.kind === "Death or remembrance") {
    await db.execute(
      `INSERT INTO attributes(attribute_id,entity_type,entity_id,attribute_kind,attribute_type,attribute_type_category,attribute_date,created_at,updated_at)
      VALUES(:id,'person',:target,'event','death','death',:eventDay,:stamp,:stamp)`,
      { id: "fl-" + id, target, eventDay: c.date, stamp },
    );
    await db.execute(
      "UPDATE invites SET status='revoked' WHERE person_id=:target AND family_group_key='famailink' AND status='pending'",
      { target },
    );
  }
  if (c.action === "email") {
    const result = await db.execute(
      `UPDATE people SET email=:address WHERE person_id=:id AND
      LOWER(TRIM(COALESCE(email,(SELECT MAX(user_email) FROM user_access WHERE person_id=:id))))=:previous`,
      { address: c.address, id: c.anchor, previous: entry.before },
    );
    if (!result.rowsAffected) reject("The email changed. Please refresh.");
    await db.execute(
      "UPDATE invites SET status='revoked' WHERE person_id=:id AND family_group_key='famailink' AND status='pending'",
      { id: c.anchor },
    );
  }
  if (c.action === "add" && !c.proposal.existing) {
    const p = c.proposal;
    await db.execute(
      `INSERT INTO people(person_id,display_name,first_name,middle_name,last_name,birth_date,gender)
      VALUES (:id,:fullName,:givenName,:middleName,:surname,:birthday,:gender)`,
      {
        id: target,
        fullName: displayName(p),
        givenName: p.first,
        middleName: p.middle,
        surname: p.last,
        birthday: p.birthday,
        gender: p.gender === "unspecified" ? null : p.gender,
      },
    );
  }
  if (remove) {
    const predicate =
      remove.relation === "parent"
        ? "LOWER(TRIM(rel_type))='parent' AND from_person_id=:src AND to_person_id=:dest"
        : `LOWER(TRIM(rel_type)) IN ('spouse','family') AND ((from_person_id=:src AND to_person_id=:dest)
        OR (from_person_id=:dest AND to_person_id=:src))`;
    const binds = { src: remove.source, dest: remove.target };
    entry.removed = await query(
      db,
      "SELECT rel_id,family_group_key,from_person_id,to_person_id,rel_type FROM relationships WHERE " +
        predicate +
        " FOR UPDATE",
      binds,
    );
    if (!entry.removed.length) reject("Link no longer exists.");
    for (const r of entry.removed)
      await db.execute("DELETE FROM relationships WHERE rel_id=:id", { id: r.REL_ID });
  }
  for (const e of additions)
    await db.execute(
      `INSERT INTO relationships(rel_id,family_group_key,from_person_id,to_person_id,rel_type)
    VALUES (:id,'famailink',:src,:dest,:kind)`,
      { id: "rel-" + randomUUID(), src: e.source, dest: e.target, kind: e.relation },
    );
}

type ChangeInput = {
  id: string;
  command?: TreeCommand;
  decision?: "approve" | "decline" | "object";
  reason?: string;
  promptId?: string;
};
type Row = Record<string, string>;
type Plan = ReturnType<typeof prepare>;
const timed = (c: TreeCommand) => protectedParents(c) || c.action === "appoint" || c.action === "revoke";
const sevenDays = 168 * 60 * 60 * 1000;

function audience(f: Family, plan: Plan, actor: string) {
  const { entry, additions, remove } = plan;
  const c = entry.command,
    anchor = subject(c);
  const recipients = new Set([actor, anchor]);
  const units = new Set<string>();
  function include(child: string) {
    recipients.add(child);
    const key = f.byChild.get(child);
    if (key) units.add(key);
  }
  if (entry.unit) units.add(entry.unit);
  if (protectedParents(c)) {
    const links = [...additions, ...(remove ? [remove] : [])];
    const children = new Set<string>();
    for (const e of links) {
      include(e.target);
      children.add(e.target);
      recipients.add(e.source);
      const next = new Set(f.graph.parentsByChild.get(e.target) ?? []);
      if (remove?.target === e.target) next.delete(remove.source);
      for (const a of additions) if (a.target === e.target) next.add(a.source);
      for (const u of f.units.values())
        if (next.size === u.parents.length && u.parents.every((p) => next.has(p))) units.add(u.key);
    }
    entry.snapshot = JSON.stringify(
      [...children].sort().map((child) => [child, [...(f.graph.parentsByChild.get(child) ?? [])].sort()]),
    );
  } else if (c.action === "milestone") {
    for (const u of f.units.values())
      if (
        [...u.parents, ...u.children].includes(anchor) &&
        (c.kind === "Death or remembrance" || [...u.parents, ...u.children].includes(actor))
      )
        units.add(u.key);
  } else if (c.action === "email") {
    for (const parent of f.graph.parentsByChild.get(anchor) ?? []) recipients.add(parent);
  } else if (!entry.unit) include(anchor);
  for (const key of units) {
    const unit = f.units.get(key);
    if (unit) for (const person of [...unit.parents, ...unit.children]) recipients.add(person);
  }
  if (!entry.unit) entry.unit = units.values().next().value;
  const living = [...recipients].filter((p) => f.graph.peopleById.has(p) && !f.deceased.has(p));
  // A block must never shorten the list of people entitled to object.
  if (timed(c) && living.some((p) => !f.connected.has(p)))
    reject("The full family cannot receive this review. Contact an app administrator for help.");
  return living.filter((p) => f.connected.has(p));
}

async function locked<T>(work: (db: Connection) => Promise<T>) {
  return withConnection(async (db: Connection) => {
    try {
      await db.execute("LOCK TABLE famailink_tree_changes IN EXCLUSIVE MODE");
      const result = await work(db);
      await db.commit();
      return result;
    } catch (error) {
      await db.rollback();
      throw error;
    }
  });
}
async function finalize(
  db: Connection,
  row: Row,
  outcome: "approved" | "declined",
  reviewer: string | null,
  reason: string,
  stamp: string,
) {
  const stored = JSON.parse(row.PROPOSAL) as Stored;
  const c = stored.command;
  let plan: Plan | undefined;
  let state: string = outcome;
  if (outcome === "approved") {
    // Domain conflicts end the review without a write. Infrastructure failures roll back for retry.
    try {
      await checkMember(db, row.AUTHOR_ID, true);
      const f = await readFamily(db, row.AUTHOR_ID);
      plan = prepare(f, c, row.AUTHOR_ID);
      audience(f, plan, row.AUTHOR_ID);
      if (stored.before !== plan.entry.before || stored.snapshot !== plan.entry.snapshot)
        reject("The underlying record changed.");
    } catch (e) {
      if (!(e instanceof FamilyError)) throw e;
      if (row.STATE === "pending") throw e;
      state = "stale";
      reason = "Family information changed. Review and submit a new request.";
      plan = undefined;
    }
  }
  if (plan) {
    await apply(db, plan, row.CHANGE_ID, stamp);
    if (plan.entry.removed) stored.removed = plan.entry.removed;
    if (plan.remove?.relation === "parent") {
      // A former child cannot retain a dormant grant if they leave a family and later rejoin it.
      await db.execute("DELETE FROM famailink_family_admins WHERE person_id=:child", {
        child: plan.remove.target,
      });
    }
    if (protectedParents(c))
      for (const a of plan.additions)
        await db.execute("DELETE FROM famailink_family_admins WHERE person_id=:child", { child: a.target });
  }
  const personId = plan?.target || "";
  await db.execute(
    `UPDATE famailink_tree_changes SET state=:outcome,decided_by=:reviewer,decided_at=:stamp,
   result_id=:target,proposal=:payload,resolution=:reason WHERE change_id=:id`,
    {
      id: row.CHANGE_ID,
      reviewer,
      stamp,
      target: personId,
      outcome: state,
      payload: JSON.stringify(stored),
      reason,
    },
  );
  return { state, personId };
}
export async function processDue() {
  // First check without a table lock, then lock and re-read each request before applying it.
  const due = await withConnection((db: Connection) =>
    query(
      db,
      `SELECT change_id FROM famailink_tree_changes
   WHERE state='waiting' AND due_at<=:stamp ORDER BY due_at`,
      { stamp: new Date().toISOString() },
    ),
  );
  let processed = 0,
    failed = 0;
  for (const candidate of due.slice(0, 40)) {
    try {
      const done = await locked(async (db) => {
        const stamp = new Date().toISOString();
        const [row] = await query(
          db,
          "SELECT * FROM famailink_tree_changes WHERE change_id=:id AND state='waiting' AND due_at<=:stamp FOR UPDATE",
          { id: candidate.CHANGE_ID, stamp },
        );
        if (!row) return false;
        await finalize(db, row, "approved", null, "Seven days passed without an objection.", stamp);
        return true;
      });
      if (done) processed++;
    } catch {
      failed++;
    }
  }
  return { processed, failed };
}

export async function saveChange(actor: string, input: ChangeInput) {
  const id = clean(input?.id);
  if (!/^[0-9a-f-]{36}$/i.test(id)) reject("Invalid request ID.");
  const reason = clean(input.reason);
  if (reason.length > 500) reject("Limit the reason to 500 characters.");
  return locked(async (db) => {
    const admin = await checkMember(db, actor, true);
    const [old] = await query(db, "SELECT * FROM famailink_tree_changes WHERE change_id=:id FOR UPDATE", { id });
    const stamp = new Date().toISOString();
    if (old && !input.decision) {
      if (old.AUTHOR_ID !== actor) reject("Invalid request.");
      return { state: old.STATE, personId: old.RESULT_ID };
    }
    const family = await readFamily(db, actor);
    if (family.deceased.has(actor)) reject("An active member is required.");
    if (input.decision) {
      if (!old) throw new FamilyError("Unknown request.");
      const c = (JSON.parse(old.PROPOSAL) as Stored).command;
      if (input.decision === "object") {
        const [notice] = await query(
          db,
          "SELECT person_id FROM famailink_family_notices WHERE change_id=:id AND person_id=:actor",
          { id, actor },
        );
        if (
          !notice ||
          old.STATE !== "waiting" ||
          old.DUE_AT <= stamp ||
          actor === old.AUTHOR_ID ||
          !family.connected.has(old.AUTHOR_ID) ||
          !reason
        )
          reject("An objection needs a reason and an open family review.");
        const requester = await readFamily(db, old.AUTHOR_ID);
        const plan = prepare(requester, c, old.AUTHOR_ID);
        if (!audience(requester, plan, old.AUTHOR_ID).includes(actor))
          reject("You no longer belong to this immediate family.");
        await db.execute(
          `UPDATE famailink_tree_changes SET state='disputed',objected_by=:actor,objected_at=:stamp,objection=:reason WHERE change_id=:id`,
          { actor, stamp, reason, id },
        );
        return { state: "disputed", personId: "" };
      }
      if (!["approve", "decline"].includes(input.decision)) reject("Unknown decision.");
      if (old.STATE === "disputed") {
        if (!admin || !reason || actor === old.AUTHOR_ID || actor === old.OBJECTED_BY)
          reject("A different app administrator must resolve this dispute with a reason.");
      } else if (old.STATE === "pending") {
        if (timed(c) || !permitted(family, c, actor, admin)) reject("Approval not permitted.");
        if (input.decision === "approve" && !(admin && c.action === "email")) {
          if (!family.connected.has(old.AUTHOR_ID)) reject("Request no longer available.");
          prepare(family, c, old.AUTHOR_ID);
        }
      } else reject("This request cannot be decided directly.");
      return finalize(db, old, input.decision === "approve" ? "approved" : "declined", actor, reason, stamp);
    }
    if (!input.command) throw new FamilyError("Missing change.");
    const command = parseCommand(input.command),
      anchor = subject(command);
    const plan = prepare(family, command, actor);
    const review = timed(command);
    const direct = !review && permitted(family, command, actor, admin);
    const recipients = audience(family, plan, actor);
    const due = review ? new Date(Date.parse(stamp) + sevenDays).toISOString() : null;
    if (review) {
      if (!reason) reject("Explain the proposed change for your family.");
      plan.entry.reason = reason;
      const open = await query(
        db,
        "SELECT proposal FROM famailink_tree_changes WHERE state IN ('waiting','disputed')",
      );
      const children = (s: Stored) =>
        new Set<string>((JSON.parse(s.snapshot || "[]") as string[][]).map((pair) => pair[0]));
      const affected = children(plan.entry);
      for (const existing of open) {
        const s = JSON.parse(existing.PROPOSAL) as Stored;
        if (
          [...children(s)].some((k) => affected.has(k)) ||
          (!s.snapshot && !plan.entry.snapshot && s.unit === plan.entry.unit && subject(s.command) === anchor)
        )
          reject("A request is already open. Check family activity.");
      }
    }
    if (input.promptId) {
      if (command.action !== "milestone" && !(command.action === "add" && command.proposal.kind === "child"))
        reject("Choose a valid life event.");
      await consumePrompt(db, actor, clean(input.promptId));
    }
    if (direct) await apply(db, plan, id, stamp);
    const state = review ? "waiting" : direct ? "approved" : "pending";
    await db.execute(
      `INSERT INTO famailink_tree_changes(change_id,author_id,anchor_id,proposal,state,created_at,decided_by,decided_at,result_id,due_at)
    VALUES(:id,:actor,:anchor,:payload,:outcome,:stamp,:reviewer,:decisionTime,:target,:due)`,
      {
        id,
        actor,
        anchor,
        payload: JSON.stringify(plan.entry),
        outcome: state,
        stamp,
        reviewer: direct ? actor : null,
        decisionTime: direct ? stamp : null,
        target: direct ? plan.target : null,
        due,
      },
    );
    for (const person of recipients)
      await db.execute("INSERT INTO famailink_family_notices(change_id,person_id) VALUES(:id,:person)", {
        id,
        person,
      });
    return { state, personId: direct ? plan.target : "" };
  });
}
export async function familyBoard(actor: string): Promise<FamilyBoard> {
  return withConnection(async (db: Connection) => {
    const admin = await checkMember(db, actor);
    const f = await readFamily(db, actor);
    const records = await query(
      db,
      `SELECT * FROM famailink_tree_changes
      WHERE (:isAdmin='yes' AND (state='disputed' OR state='pending')) OR change_id IN
        (SELECT change_id FROM famailink_family_notices WHERE person_id=:actor) OR author_id=:actor OR decided_by=:actor OR anchor_id=:actor
        OR anchor_id IN (SELECT to_person_id FROM relationships WHERE from_person_id=:actor AND LOWER(TRIM(rel_type))='parent')
      ORDER BY created_at DESC`,
      { actor, isAdmin: admin ? "yes" : "no" },
    );
    const received = new Set(
      (await query(db, "SELECT change_id FROM famailink_family_notices WHERE person_id=:actor", { actor })).map(
        (r) => r.CHANGE_ID,
      ),
    );
    const items: Review[] = [];
    for (const row of records) {
      const own = row.AUTHOR_ID === actor || row.DECIDED_BY === actor;
      const recipient = received.has(row.CHANGE_ID) && f.connected.has(row.AUTHOR_ID);
      const entry = JSON.parse(row.PROPOSAL);
      const c: TreeCommand | undefined = entry.command;
      const needsAdmin = admin && (row.STATE === "disputed" || (row.STATE === "pending" && c?.action === "email"));
      if (!own && !recipient && row.OBJECTED_BY !== actor && !needsAdmin) continue;
      const canReview = Boolean(
        c &&
          ((row.STATE === "pending" && !timed(c) && permitted(f, c, actor, admin)) ||
            (row.STATE === "disputed" && admin && actor !== row.AUTHOR_ID && actor !== row.OBJECTED_BY)),
      );
      const canObject =
        recipient &&
        row.AUTHOR_ID !== actor &&
        row.STATE === "waiting" &&
        row.DUE_AT > new Date().toISOString() &&
        !f.deceased.has(actor);
      const action =
        entry.action === "contactAdded"
          ? "Added contact email"
          : entry.action === "withdraw"
            ? "Withdrew invitation"
            : "Invitation delivery failed";
      items.push({
        id: row.CHANGE_ID,
        author: name(f, row.AUTHOR_ID),
        description: entry.description || action + " · " + name(f, row.ANCHOR_ID),
        time: row.CREATED_AT,
        state: row.STATE,
        reviewer: row.DECIDED_BY ? name(f, row.DECIDED_BY) : row.DECIDED_AT ? "Famailink" : "",
        decidedAt: row.DECIDED_AT,
        canReview,
        reason: entry.reason,
        unit: entry.unit,
        due: row.DUE_AT,
        canObject,
        objector: row.OBJECTED_BY ? name(f, row.OBJECTED_BY) : undefined,
        objectedAt: row.OBJECTED_AT,
        objection: canReview || row.OBJECTED_BY === actor ? row.OBJECTION : undefined,
        resolution: row.RESOLUTION,
        address: canReview && c?.action === "email" ? c.address : undefined,
        details:
          canReview && c?.action === "add" && !c.proposal.existing
            ? [c.proposal.birthday, c.proposal.gender].filter(Boolean).join(" · ")
            : undefined,
      });
    }
    const invites = await query(
      db,
      `SELECT invite_id,person_id,created_by_person_id,created_at,status,accepted_at,expires_at
      FROM invites WHERE family_group_key='famailink' AND (:isAdmin='yes' OR person_id=:actor OR created_by_person_id=:actor)`,
      { actor, isAdmin: admin ? "yes" : "no" },
    );
    for (const row of invites) {
      if (!admin && actor !== row.PERSON_ID && actor !== row.CREATED_BY_PERSON_ID) continue;
      const expired = row.STATUS === "pending" && Date.parse(row.EXPIRES_AT) <= Date.now();
      items.push({
        id: "invite:" + row.INVITE_ID,
        author: name(f, row.CREATED_BY_PERSON_ID),
        description: "Invited " + name(f, row.PERSON_ID),
        time: row.CREATED_AT,
        state: expired ? "expired" : row.STATUS,
        reviewer: row.ACCEPTED_AT ? name(f, row.PERSON_ID) : "",
        decidedAt: row.ACCEPTED_AT,
        canReview: false,
      });
    }
    items.sort(
      (a, b) =>
        Number(b.canReview || b.canObject || false) - Number(a.canReview || a.canObject || false) ||
        String(b.time).localeCompare(String(a.time)),
    );
    const units = [...f.units.values()]
      .filter((u) => [...u.parents, ...u.children].includes(actor))
      .map((u) => ({
        key: u.key,
        parents: u.parents.filter((i) => f.connected.has(i)),
        children: u.children.filter((i) => f.connected.has(i)),
        appointed: u.appointed.filter((i) => f.connected.has(i)),
        manages: manages(f, u.children[0], actor),
        needsAdmin: !u.parents.some((id) => !f.deceased.has(id)) && !u.appointed.length,
      }));
    const people = f.records
      .filter((p) => f.connected.has(p.PERSON_ID))
      .map((p) => {
        const id = p.PERSON_ID;
        return {
          id,
          name: name(f, id),
          deceased: f.deceased.has(id),
          ...(manages(f, id, actor)
            ? {
                first: p.FIRST_NAME || "",
                middle: p.MIDDLE_NAME || "",
                last: p.LAST_NAME || "",
                birthday: p.BIRTH_DATE || "",
              }
            : {}),
        };
      });
    return { units, people, items, suggestions: await listPrompts(db, actor) };
  });
}
export async function history(actor: string) {
  return (await familyBoard(actor)).items;
}
