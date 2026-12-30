import { expect, it } from "vitest";
import { destinations, evaluateConversations, evaluateNavigation, rounds } from "../scripts/navigation-budget.mjs";
import { verifyOrigin } from "../scripts/navigation-performance.mjs";

const visits = () => Array.from({ length: rounds }, (_, i) => destinations.map(screen => ({
  screen, ms: i === 0 ? 3200 : 340, feedback: 50,
}))).flat();

it("keeps first visits out of repeat timing and exposes per-screen results", () => {
  const { rows, flags } = evaluateNavigation(visits());
  expect(flags).toEqual([]);
  expect(rows).toHaveLength(3);
  for (const row of rows) expect(row).toMatchObject({ first: 3200, repeats: 20, median: 340, p95: 340 });
});

it.each([
  ["Share", 353.5, 359],
  ["Family Tree", 348, 354],
  ["Home", 351.5, 357],
])("accepts Phase 0B for %s and flags either metric getting slower", (screen, median, p95) => {
  function check(mid, high) {
    const samples = visits();
    const repeats = samples.filter(s => s.screen === screen).slice(1);
    repeats.forEach((s, i) => {
      s.ms = i < 10 ? Math.floor(mid) : i < 18 ? Math.ceil(mid) : high;
    });
    return evaluateNavigation(samples).flags;
  }
  const warning = screen + " slowed down against the reviewed baseline";
  expect(check(median, p95)).toEqual([]);
  expect(check(median + 0.5, p95)).toEqual([warning]);
  expect(check(median, p95 + 1)).toEqual([warning]);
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

it("reports existing DM readiness separately and rejects missing samples",()=>{
  const samples=Array.from({length:rounds},()=>["Inbox DM","Existing recipient","Continue DM"].map(screen=>({
    screen, ms:screen==="Continue DM"?500:200, feedback:screen==="Inbox DM"?110:40
  }))).flat();
  expect(evaluateConversations(samples).flags).toEqual(["Inbox DM exceeded 100 ms for initial feedback","Continue DM missed the repeat budget"]);
  expect(()=>evaluateConversations(samples.slice(1))).toThrow();
});
