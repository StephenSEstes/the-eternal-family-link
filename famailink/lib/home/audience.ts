import type { FamilyGraph } from "@/lib/family/store";

export const roles = {
  partner: "My spouse",
  parent: "Parents",
  grandparent: "Grandparents",
  sibling: "Siblings",
  child: "Children",
  grandchild: "Grandchildren",
  descendant: "Later descendants",
  niece: "Nieces and nephews",
  below: "Their descendants",
  aunt: "Aunts and uncles",
  cousin: "Cousins",
  cousinChild: "Cousins’ children",
  extended: "Other relatives",
};
type Role = keyof typeof roles;
export const scopes = {
  all: "Entire family",
  immediate: "Immediate family",
  siblings: "Siblings",
  below: "Siblings and below",
  nieces: "Nieces and nephews",
  descendants: "My descendants",
  custom: "Choose relationships",
  individual: "Choose people",
};
type Path = { side: string; role: Role; spouse: boolean };
export type Directory = {
  sides: { id: string; name: string }[];
  people: { id: string; name: string; paths: Path[] }[];
};
export type Selection = {
  side: string;
  scope: keyof typeof scopes;
  spouses: boolean;
  roles: Role[];
  add: string[];
  exclude: string[];
};
export const initialSelection: Selection = {
  side: "mine",
  scope: "all",
  spouses: true,
  roles: ["sibling", "niece"],
  add: [],
  exclude: [],
};

export function parseSelection(raw: unknown): Selection | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Selection;
  if (
    typeof s.side !== "string" ||
    typeof s.spouses !== "boolean" ||
    typeof s.scope !== "string" ||
    !Object.hasOwn(scopes, s.scope)
  )
    return null;
  for (const list of [s.roles, s.add, s.exclude]) {
    if (
      !Array.isArray(list) ||
      list.length > 5000 ||
      list.some((id) => typeof id !== "string" || !id || id.length > 512)
    )
      return null;
  }
  return s.roles.every((r) => Object.hasOwn(roles, r)) ? s : null;
}

export function recipients(d: Directory, s: Selection) {
  if (!d.sides.some((a) => a.id === s.side)) return [];
  const selected: Role[] = (
    {
      all: [],
      immediate: ["partner", "parent", "sibling", "child"],
      siblings: ["sibling"],
      below: ["sibling", "niece", "below"],
      nieces: ["niece"],
      descendants: ["child", "grandchild", "descendant"],
      custom: s.roles,
      individual: [],
    } as Record<Selection["scope"], Role[]>
  )[s.scope];
  const add = new Set(s.add),
    exclude = new Set(s.exclude);
  return d.people.filter(
    (p) =>
      !exclude.has(p.id) &&
      (s.side === "everyone" ||
        add.has(p.id) ||
        p.paths.some(
          (path) =>
            (path.side === "shared" ||
              (s.scope !== "descendants" && (s.side === "both" || path.side === s.side))) &&
            (!path.spouse || s.spouses) &&
            (s.scope === "all" || selected.includes(path.role)),
        )),
  );
}

// A branch travels up parent edges, then down child edges. A spouse is a
// terminal addition, never a route into another household's relatives.
export function buildDirectory(
  me: string,
  graph: FamilyGraph,
  eligible: Set<string>,
  blocked = new Set<string>(),
): Directory {
  const { peopleById, parentsByChild, childrenByParent, spousesByPerson } = graph;
  const people: Directory["people"] = [];
  const paths = new Map<string, Path[]>();
  const sides = [{ id: "mine", name: "My family" }];
  const add = (id: string, side: string, role: Role, spouse = false) => {
    if (id === me || !eligible.has(id) || blocked.has(id)) return;
    const list = paths.get(id) ?? [];
    if (!list.some((p) => p.side === side && p.role === role && p.spouse === spouse))
      list.push({ side, role, spouse });
    paths.set(id, list);
  };
  const partners = [...(spousesByPerson.get(me) ?? [])].filter((id) => !blocked.has(id));
  const classify = (up: number, down: number): Role => {
    if (!up) return down === 1 ? "child" : down === 2 ? "grandchild" : "descendant";
    if (!down) return up === 1 ? "parent" : up === 2 ? "grandparent" : "extended";
    if (up === 1) return down === 1 ? "sibling" : down === 2 ? "niece" : "below";
    if (up === 2)
      return down === 1 ? "aunt" : down === 2 ? "cousin" : down === 3 ? "cousinChild" : "extended";
    return "extended";
  };
  for (const root of [me, ...partners]) {
    const side = root === me ? "mine" : "spouse:" + root;
    if (root !== me) add(root, "shared", "partner");
    const queue = [{ id: root, up: 0, down: 0 }],
      seen = new Set<string>();
    for (const { id, up, down } of queue) {
      if (seen.has(id)) continue;
      seen.add(id);
      if (id !== root) {
        const role = classify(up, down);
        const branch = root === me && !up ? "shared" : side;
        add(id, branch, role);
        for (const spouse of spousesByPerson.get(id) ?? [])
          if (spouse !== root && !partners.includes(spouse)) add(spouse, branch, role, true);
      }
      if (!down)
        for (const parent of parentsByChild.get(id) ?? []) queue.push({ id: parent, up: up + 1, down: 0 });
      for (const child of childrenByParent.get(id) ?? []) queue.push({ id: child, up, down: down + 1 });
    }
    if (
      root !== me &&
      Array.from(paths.values()).some(
        (list) => list.some((p) => p.side === side) && !list.some((p) => p.side === "shared"),
      )
    ) {
      sides.push({
        id: side,
        name:
          partners.length === 1
            ? "My in-laws"
            : (peopleById.get(root)?.displayName || "Spouse") + "’s family",
      });
    }
  }
  if (sides.length > 1) sides.push({ id: "both", name: "Both sides" });
  sides.push({ id: "everyone", name: "All my subscribers" });
  for (const id of eligible) {
    const person = peopleById.get(id);
    if (person && id !== me && !blocked.has(id))
      people.push({ id, name: person.displayName, paths: paths.get(id) ?? [] });
  }
  return { sides, people: people.sort((a, b) => a.name.localeCompare(b.name)) };
}
