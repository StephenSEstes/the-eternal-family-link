type Destination = "home" | "conversations" | "tree" | "administration" | "coming";
let pending: { destination: Destination; start: number } | undefined;

// Browser-local User Timing only. Never retain a URL, profile, conversation or history of visits.
export function startNavigation(destination: Destination) {
  pending = { destination, start: performance.now() };
}

export function finishNavigation(destination: Destination) {
  if (!pending || pending.destination !== destination) return;
  const { start } = pending;
  pending = undefined;
  if (performance.now() - start > 60000 || !performance.measure || !performance.clearMeasures) return;
  const name = `famailink.${destination}.ready`;
  try {
    performance.clearMeasures(name);
    performance.measure(name, { start });
  } catch {
    // Older browsers may not support numeric start times.
  }
}
