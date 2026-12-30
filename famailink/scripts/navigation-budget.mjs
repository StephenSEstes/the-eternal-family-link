// Approved Phase 0B production timings in ms (aaeb7c8, 2026-12-28, 20 repeats per screen).
// Update only after reviewing a matched release run with Steve.
export const baseline = {
  Share: { median: 353.5, p95: 359 },
  "Family Tree": { median: 348, p95: 354 },
  Home: { median: 351.5, p95: 357 },
};
export const destinations = Object.keys(baseline);
export const rounds = 21;
export const budget = 500;

function summarize(values) {
  const ordered = [...values].sort((a, b) => a - b);
  const mid = ordered.length / 2;
  return { median: (ordered[mid - 1] + ordered[mid]) / 2, p95: ordered[Math.ceil(ordered.length * 0.95) - 1] };
}

export function evaluateNavigation(samples, errors = 0) {
  return evaluate(samples, errors, destinations);
}

export function evaluateConversations(samples, errors = 0) {
  return evaluate(samples, errors, ["Inbox DM", "Existing recipient", "Continue DM"]);
}

function evaluate(samples, errors, destinations) {
  if (samples.length !== rounds * destinations.length || samples.some((s, i) =>
    s.screen !== destinations[i % destinations.length] || !Number.isFinite(s.ms) || s.ms <= 0 ||
    (s.feedback !== null && (!Number.isFinite(s.feedback) || s.feedback < 0 || s.feedback > s.ms)))) {
    throw new Error("Incomplete or invalid navigation measurements");
  }
  const flags = [];
  if (errors) flags.push("Request or browser errors during navigation");
  const rows = destinations.map(screen => {
    const [first, ...repeat] = samples.filter(s => s.screen === screen);
    const { median, p95 } = summarize(repeat.map(s => s.ms));
    // A fast completion can itself provide feedback before a pending indicator paints.
    const slowFeedback = [first, ...repeat].filter(s => (s.feedback ?? s.ms) > 100).length;
    if (slowFeedback) flags.push(screen + " exceeded 100 ms for initial feedback");
    if (median >= budget || p95 >= budget) flags.push(screen + " missed the repeat budget");
    if (baseline[screen] && (median > baseline[screen]?.median || p95 > baseline[screen]?.p95)) {
      flags.push(screen + " slowed down against the reviewed baseline");
    }
    return { screen, first: first.ms, repeats: repeat.length, priorMedian: baseline[screen]?.median,
      median, priorP95: baseline[screen]?.p95, p95, slowFeedback };
  });
  return { rows, flags, errors };
}
