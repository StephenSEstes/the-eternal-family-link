import type { FamilyGraph } from "@/lib/family/store";

export type ConnectionStep = { name: string; relationship: string };

// Only cross identities already visible on Home. A parent’s spouse is not
// necessarily a parent, so keep each recorded edge in the explanation.
export function familyConnections(viewer: string, graph: FamilyGraph, visible: Set<string>) {
  const previous = new Map<string, { from: string; relationship: string }>();
  const queue = visible.has(viewer) ? [viewer] : [];
  const links = [
    [graph.parentsByChild, "parent", "mother", "father"],
    [graph.childrenByParent, "child", "daughter", "son"],
    [graph.spousesByPerson, "spouse", "wife", "husband"],
  ] as const;
  for (const from of queue) {
    for (const [edges, neutral, female, male] of links) {
      for (const id of [...(edges.get(from) ?? [])].sort()) {
        if (id === viewer || !visible.has(id) || previous.has(id)) continue;
        const gender = graph.peopleById.get(id)?.gender?.trim().toLowerCase();
        const relationship = gender === "female" ? female : gender === "male" ? male : neutral;
        previous.set(id, { from, relationship });
        queue.push(id);
      }
    }
  }
  return (target: string): ConnectionStep[] => {
    const steps: ConnectionStep[] = [];
    for (let id = target; id !== viewer;) {
      const edge = previous.get(id);
      const person = graph.peopleById.get(id);
      if (!edge || !person) return [];
      steps.push({ name: person.displayName, relationship: edge.relationship });
      id = edge.from;
    }
    return steps.reverse();
  };
}
