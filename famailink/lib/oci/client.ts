import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import oracledb from "oracledb";
import { AsyncLocalStorage } from "node:async_hooks";

type Operation = "home" | "home-session" | "share" | "tree" | "tree-membership" | "profile" | "unread" | "group-directory";
type Totals = { checkouts: number; waitMs: number; maxWaitMs: number; workMs: number };
const requests = new AsyncLocalStorage<Totals>();

// Never attach request objects, URL parameters, SQL, identities, results or errors.
export async function measureRequest<T>(operation: Operation, run: () => Promise<T>): Promise<T> {
  if (process.env.FAMAILINK_PERF !== "1") return run();
  const totals: Totals = { checkouts: 0, waitMs: 0, maxWaitMs: 0, workMs: 0 };
  const start = performance.now();
  try {
    return await requests.run(totals, run);
  } finally {
    console.info("famailink.performance", {
      operation,
      elapsedMs: Math.round(performance.now() - start),
      checkouts: totals.checkouts,
      waitMs: Math.round(totals.waitMs),
      maxWaitMs: Math.round(totals.maxWaitMs),
      workMs: Math.round(totals.workMs),
    });
  }
}

oracledb.fetchAsString = [oracledb.CLOB];

let cachedWalletDir: string | null = null;
let poolPromise: Promise<any> | null = null;

function readWalletJsonPayload() {
  const single = process.env.OCI_WALLET_FILES_JSON;
  if (single && single.trim()) {
    return single;
  }

  const partCountRaw = process.env.OCI_WALLET_FILES_JSON_PART_COUNT;
  const partCount = Number.parseInt(partCountRaw ?? "", 10);
  if (!Number.isFinite(partCount) || partCount <= 0) {
    return "";
  }

  const parts: string[] = [];
  for (let i = 1; i <= partCount; i += 1) {
    const key = `OCI_WALLET_FILES_JSON_PART_${i}`;
    const value = process.env[key];
    if (!value) {
      throw new Error(`Missing wallet env chunk: ${key}`);
    }
    parts.push(value);
  }

  return parts.join("");
}

function ensureWalletDirFromEnv(): string | null {
  if (cachedWalletDir) return cachedWalletDir;

  const walletFilesJson = readWalletJsonPayload().replace(/\r?\n/g, "");
  if (!walletFilesJson) return null;

  let parsed: Record<string, string>;
  try {
    parsed = JSON.parse(walletFilesJson) as Record<string, string>;
  } catch (error) {
    throw new Error(`Failed to parse OCI wallet env payload: ${(error as Error).message}`);
  }

  const baseDir = path.join(os.tmpdir(), "efl-oci-wallet");
  fs.mkdirSync(baseDir, { recursive: true });
  for (const [fileName, b64] of Object.entries(parsed)) {
    const target = path.join(baseDir, fileName);
    if (!fs.existsSync(target)) {
      fs.writeFileSync(target, Buffer.from(b64, "base64"));
    }
  }

  cachedWalletDir = baseDir;
  return cachedWalletDir;
}

function resolveWalletDirectory() {
  return ensureWalletDirFromEnv() ?? process.env.TNS_ADMIN ?? "";
}

// The regional wallet uses single-line TNS entries. Its batch retry policy
// (20 retries, three seconds apart) overrides pool options. Change only that
// setting in memory, leaving the wallet, address and TCPS checks untouched.
function interactiveConnectString(value: string, walletDir: string) {
  let descriptor = value;
  if (!value.startsWith("(") && walletDir) {
    const file = path.join(walletDir, "tnsnames.ora");
    if (!fs.existsSync(file)) return value;
    const entry = fs.readFileSync(file, "utf8").split(/\r?\n/).find(line =>
      line.split("=", 1)[0].trim().toLowerCase() === value.toLowerCase());
    if (!entry) return value;
    descriptor = entry.slice(entry.indexOf("=") + 1).trim();
  }
  if (!/^\(\s*description\s*=/i.test(descriptor) || !descriptor.endsWith(")") ||
      descriptor.split("(").length !== descriptor.split(")").length) return value;
  return descriptor.replace(/\(\s*retry_count\s*=\s*\d+\s*\)/gi, "(retry_count=0)");
}

async function getPool() {
  if (poolPromise) return poolPromise;

  const user = (process.env.OCI_DB_USER ?? "").trim();
  const password = (process.env.OCI_DB_PASSWORD ?? "").trim();
  const connectString = (process.env.OCI_DB_CONNECT_STRING ?? "").trim();
  const walletDir = resolveWalletDirectory();
  const walletPassword = (process.env.OCI_WALLET_PASSWORD ?? "").trim();

  if (!user || !password || !connectString) {
    throw new Error("Missing OCI connection env (OCI_DB_USER, OCI_DB_PASSWORD, OCI_DB_CONNECT_STRING).");
  }

  poolPromise = oracledb.createPool({
    user,
    password,
    connectString: interactiveConnectString(connectString, walletDir),
    // Seconds, limited to establishing a socket. Never time out SQL here.
    transportConnectTimeout: 1,
    // A nonzero minimum makes the thin driver redial in the background
    // even after a failed checkout. Grow on demand and retain warm sockets.
    poolMin: 0,
    poolTimeout: 120,
    poolMax: 4,
    poolIncrement: 1,
    stmtCacheSize: 30,
    homogeneous: true,
    configDir: walletDir || undefined,
    walletLocation: walletDir || undefined,
    walletPassword: walletPassword || undefined,
  }).catch((error: unknown) => {
    // A failed initialization must not poison every later request on this instance.
    poolPromise = null;
    throw error;
  });

  return poolPromise;
}

// The thin driver opens sockets serially. Avoid enqueuing a new dial per
// concurrent reader while the first one is still connecting. Only the owner
// of a checkout receives its connection. Waiters always get their own lease.
let opening: Promise<unknown> | undefined;
const waiting = new Set<() => void>();

function waitForReturn(ms: number) {
  return new Promise<void>(resolve => {
    const finish = () => {
      clearTimeout(timer);
      waiting.delete(finish);
      resolve();
    };
    const timer = setTimeout(finish, ms);
    waiting.add(finish);
  });
}

async function checkout() {
  const pool = await getPool();
  // Give short reads a chance to return their connection before growing the
  // pool. Longer operations, including nested lookups, still allow expansion.
  while (opening) await opening;
  if (pool.connectionsOpen > 0 && pool.connectionsOpen === pool.connectionsInUse &&
      pool.connectionsOpen < pool.poolMax) {
    await waitForReturn(65);
    while (opening) await opening;
  }
  if (pool.connectionsOpen === pool.poolMax) return acquire(pool);
  const lease = acquire(pool);
  opening = lease;
  try {
    return await lease;
  } finally {
    opening = undefined;
  }
}

async function acquire(pool: Awaited<ReturnType<typeof getPool>>) {
  // A new connection can drop during the Oracle handshake. Retry only checkout,
  // before the caller can run SQL or commit a message.
  for (let attempt=0; ; attempt++) {
    try {
      return await pool.getConnection();
    } catch (error) {
      const failure = error as { code?: string; isRecoverable?: boolean } | null;
      const timedOut = failure?.code === "NJS-510";
      const disconnected = failure?.isRecoverable && (failure.code === "NJS-500" || failure.code === "NJS-521");
      if (attempt >= 2 || (!timedOut && !disconnected)) throw error;
      // Stagger requests that lost their handshake together. Never retry a queue timeout.
      const delay = (timedOut ? 50 : 200) * (attempt === 0 ? 1 : 3) + Math.floor(Math.random()*100);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

export async function withConnection<T>(work: (connection: any) => Promise<T>) {
  const totals = requests.getStore();
  const started = totals ? performance.now() : 0;
  let connection;
  try {
    connection = await checkout();
  } finally {
    if (totals) {
      const wait = performance.now() - started;
      totals.checkouts++;
      totals.waitMs += wait;
      totals.maxWaitMs = Math.max(totals.maxWaitMs, wait);
    }
  }
  const acquired = totals ? performance.now() : 0;
  try {
    return await work(connection);
  } finally {
    if (totals) totals.workMs += performance.now() - acquired;
    await connection.close();
    waiting.values().next().value?.();
  }
}
