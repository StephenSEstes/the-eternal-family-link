import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { destinations, evaluateNavigation, rounds } from "./navigation-budget.mjs";

// Keep this list explicit. Never send test credentials to a caller-supplied arbitrary host.
export function verifyOrigin(origin) {
  if (origin !== "https://famailink-mvp.vercel.app" &&
      !/^https:\/\/famailink-[a-z0-9]+-steve-estes-projects\.vercel\.app$/.test(origin || "")) {
    throw new Error("Expected an approved Famailink deployment");
  }
}

const routes = [
  { path: "/conversations", ready: ".inbox-group .inbox-open" },
  { path: "/tree", ready: ".tree-map" },
  { path: "/", ready: ".h-date" },
];

// Installed in a fresh test context. A document reload, login redirect, error or spinner cannot pass.
export function watchNavigation(targets) {
  window.navigationSamples = [];
  document.addEventListener("click", event => {
    const link = event.target.closest(".app-tabs a");
    const target = targets.find(t => t.path === link?.getAttribute("href"));
    if (!target) return;
    const start = performance.now();
    let feedback = null;
    function frame() {
      const elapsed = performance.now() - start;
      if (feedback === null && link.querySelector('[aria-busy="true"]')) feedback = Math.round(elapsed);
      if (location.pathname === target.path && document.querySelector(target.ready)?.getBoundingClientRect().height > 0) {
        requestAnimationFrame(() => window.navigationSamples.push({
          screen: target.screen, feedback, ms: Math.round(performance.now() - start),
        }));
      } else if (elapsed < 25000) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }, true);
}

export async function measureNavigation(context, origin) {
  const page = await context.newPage();
  const targets = routes.map((route, i) => ({ ...route, screen: destinations[i] }));
  let errors = 0;
  page.on("pageerror", () => { errors++; });
  page.on("response", r => {
    if (r.status() >= 400 && new URL(r.url()).origin === origin) errors++;
  });
  await page.addInitScript(watchNavigation, targets);
  await page.goto(origin + "/", { waitUntil: "domcontentloaded", timeout: 40000 });
  await page.locator(".h-date").waitFor({ state: "visible" });
  await page.waitForTimeout(1000);
  for (let round = 0; round < rounds; round++) {
    for (const [index, target] of targets.entries()) {
      const count = round * targets.length + index;
      try {
        await page.locator('.app-tabs a[href="' + target.path + '"]').click({ timeout: 10000 });
        await page.waitForFunction(n => window.navigationSamples.length > n, count, { timeout: 28000 });
        await page.waitForTimeout(550);
      } catch {
        console.error("Incomplete visit", target.screen, "circuit", round + 1);
        throw new Error("Navigation did not finish");
      }
    }
  }
  return evaluateNavigation(await page.evaluate(() => window.navigationSamples), errors);
}

async function main() {
  const { FAMAILINK_PERF_ORIGIN: origin, FAMAILINK_PERF_USER: username, FAMAILINK_PERF_PASSWORD: password,
    FAMAILINK_TEST_PLAYWRIGHT: moduleName, FAMAILINK_TEST_CHROMIUM: executablePath, ...env } = process.env;
  if (!origin || !username || !password || !moduleName) {
    console.error("Missing approved test configuration. See README.md under Navigation performance.");
    process.exitCode = 2;
    return;
  }
  verifyOrigin(origin);
  const { chromium } = createRequire(import.meta.url)(moduleName);
  const browser = await chromium.launch({ headless: true, executablePath: executablePath || undefined, env });
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, timezoneId: "America/Denver", hasTouch: true,
    });
    const login = await context.request.post(origin + "/api/auth/login", {
      data: { username, password }, maxRedirects: 0,
    });
    if (login.status() !== 200 || (await login.json()).ok !== true) throw new Error("Sign-in failed");
    await login.dispose();
    const report = await measureNavigation(context, origin);
    console.table(report.rows);
    if (report.flags.length) {
      console.error("Report to Steve for review", report.flags, "Errors", report.errors);
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    // Browser diagnostics can contain page text, account details and request headers.
    console.error("Navigation check incomplete. Verify the deployment, test sign-in and browser setup. Do not report a pass.");
    process.exitCode = 2;
  });
}
