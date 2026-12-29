import { expect, it } from "vitest";
import { destinations, evaluateNavigation, rounds } from "../scripts/navigation-budget.mjs";
import { verifyOrigin } from "../scripts/navigation-performance.mjs";

const visits = () => Array.from({ length: rounds }, (_, i) => destinations.map(screen => ({
  screen, ms: i === 0 ? 3200 : 350, feedback: 50,
}))).flat();

it("keeps first visits out of repeat timing and exposes per-screen results", () => {
  const { rows, flags } = evaluateNavigation(visits());
  expect(flags).toEqual([]);
  expect(rows).toHaveLength(3);
  for (const row of rows) expect(row).toMatchObject({ first: 3200, repeats: 20, median: 350, p95: 350 });
});

it("flags a slower median even under budget and treats exactly 500 ms as a miss", () => {
  const samples = visits();
  for (const s of samples) if (s.screen === "Share") s.ms = 425;
  samples.at(-1).ms = 510;
  samples.at(-4).ms = 500;
  const { flags, rows } = evaluateNavigation(samples);
  expect(flags).toContain("Share slowed down against the reviewed baseline");
  expect(flags).toContain("Home missed the repeat budget");
  expect(rows.find(r => r.screen === "Home").p95).toBe(500);
});

it("rejects missing screens, malformed timings, silent delays and app errors", () => {
  const samples = visits();
  expect(() => evaluateNavigation(samples.slice(1))).toThrow();
  expect(() => evaluateNavigation(samples.toReversed())).toThrow();
  samples[4].ms = NaN;
  expect(() => evaluateNavigation(samples)).toThrow();
  samples[4] = { screen: "Family Tree", ms: 200, feedback: null };
  expect(evaluateNavigation(samples, 1).flags).toEqual([
    "Request or browser errors during navigation", "Family Tree exceeded 100 ms for initial feedback",
  ]);
});

it("only permits the project’s own HTTPS origins", () => {
  const origin = "https://famailink-mvp.vercel.app";
  expect(() => verifyOrigin(origin)).not.toThrow();
  for (const other of [origin + ".example.org", origin + "@example.org", origin + "/login", "http://famailink-mvp.vercel.app"]) {
    expect(() => verifyOrigin(other)).toThrow();
  }
});
