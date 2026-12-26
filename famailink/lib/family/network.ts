export type MemberStatus = {
  state: "joined" | "invited" | "eligible";
  emailOnFile?: boolean;
  withdrawId?: string;
};
export type Network = { members: Record<string, MemberStatus>; admin: boolean; managed?: string[] };
export type RelativeKind = "child" | "spouse" | "parent" | "sibling";
export type Proposal = {
  kind: RelativeKind;
  anchor: string;
  first: string;
  middle: string;
  last: string;
  birthday: string;
  gender: string;
  parents: string[];
  existing: string;
  distinct: boolean;
};
export type FamilyUnit = {
  key: string;
  parents: string[];
  children: string[];
  appointed: string[];
  manages: boolean;
  needsAdmin: boolean;
};
export type DirectoryPerson = {
  id: string;
  name: string;
  deceased: boolean;
  first?: string;
  middle?: string;
  last?: string;
  birthday?: string;
};
export type FamilyBoard = {
  units: FamilyUnit[];
  people: DirectoryPerson[];
  items: Review[];
  suggestions: import("./life").LifePrompt[];
};
export type TreeCommand =
  | { action: "appoint" | "revoke"; anchor: string; unit: string }
  | { action: "details"; anchor: string; first: string; middle: string; last: string; birthday: string }
  | { action: "milestone"; anchor: string; kind: import("./life").LifeKind; date: string; confirmed: boolean }
  | { action: "add"; proposal: Proposal }
  | { action: "email"; anchor: string; address: string }
  | {
      action: "remove" | "replace";
      anchor: string;
      kind: "parent" | "child" | "spouse";
      previous: string;
      replacement: string;
    };
export type Review = {
  id: string;
  author: string;
  description: string;
  time: string;
  state: string;
  reviewer: string;
  decidedAt?: string;
  canReview: boolean;
  address?: string;
  details?: string;
  due?: string;
  reason?: string;
  canObject?: boolean;
  objector?: string;
  objectedAt?: string;
  objection?: string;
  resolution?: string;
  unit?: string;
};
export function protectedParents(c: TreeCommand) {
  if (c.action === "add")
    return c.proposal.kind === "parent" || (!!c.proposal.existing && c.proposal.kind !== "spouse");
  return (c.action === "remove" || c.action === "replace") && c.kind !== "spouse";
}
export class FamilyError extends Error {}
export const displayName = (p: Proposal) => [p.first, p.middle, p.last].filter(Boolean).join(" ");
export const kinds: Record<RelativeKind, string> = {
  child: "Child",
  spouse: "Spouse",
  parent: "Parent",
  sibling: "Sibling",
};

export function parseProposal(data: Partial<Proposal>): Proposal {
  const clean = (s: unknown) => (typeof s === "string" ? s.trim().replace(/\s+/g, " ") : "");
  const { kind } = data;
  const first = clean(data.first),
    middle = clean(data.middle),
    last = clean(data.last);
  const anchor = clean(data.anchor),
    birthday = clean(data.birthday),
    gender = clean(data.gender),
    existing = clean(data.existing);
  const parents = Array.isArray(data.parents) ? data.parents.map(clean) : [];
  if (
    typeof kind !== "string" ||
    !Object.hasOwn(kinds, kind) ||
    !anchor ||
    (!existing && (!first || !last)) ||
    [first, middle, last].some((s) => s.length > 100) ||
    !["male", "female", "unspecified"].includes(gender) ||
    new Set(parents).size !== parents.length ||
    parents.some((id) => !id) ||
    parents.length > 2 ||
    (kind === "sibling" ? !parents.length : kind === "child" ? parents.length > 1 : parents.length !== 0)
  )
    throw new FamilyError("Check the name, relationship and selected parents.");
  if (
    birthday &&
    (!/^\d{4}-\d\d-\d\d$/.test(birthday) ||
      !Number.isFinite(Date.parse(birthday)) ||
      new Date(birthday).toISOString().slice(0, 10) !== birthday ||
      birthday > new Date().toISOString().slice(0, 10))
  )
    throw new FamilyError("Enter a valid birthday.");
  return {
    kind,
    first,
    middle,
    last,
    anchor,
    birthday,
    gender,
    parents,
    existing,
    distinct: data.distinct === true,
  };
}
