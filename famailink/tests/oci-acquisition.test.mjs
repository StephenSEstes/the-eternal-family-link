import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { measureRequest, withConnection } from "@/lib/oci/client";

const getConnection = vi.hoisted(() => vi.fn());
const createPool = vi.hoisted(() => vi.fn(async () => ({ getConnection })));
vi.mock("oracledb", () => ({ default: {
  CLOB: "CLOB", createPool,
} }));

const disconnect = Object.assign(new Error("NJS-500: connection closed"), {
  code: "NJS-500", isRecoverable: true,
});
beforeEach(() => {
  for (const key of ["OCI_DB_USER", "OCI_DB_PASSWORD", "OCI_DB_CONNECT_STRING"]) vi.stubEnv(key, "test");
  vi.stubEnv("OCI_WALLET_FILES_JSON", "");
  vi.stubEnv("OCI_WALLET_FILES_JSON_PART_COUNT", "0");
  getConnection.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

it("shares pending pool creation and allows a later request to recover from failed setup", async () => {
  vi.resetModules();
  const client = await import("@/lib/oci/client");
  createPool.mockRejectedValueOnce(new Error("setup failed"));
  const task = vi.fn(async () => "ok");
  const results = await Promise.allSettled([client.withConnection(task), client.withConnection(task)]);
  expect(results.map(r => r.status)).toEqual(["rejected", "rejected"]);
  expect(createPool).toHaveBeenCalledTimes(1);
  expect(task).not.toHaveBeenCalled();
  getConnection.mockResolvedValue({ close: vi.fn() });
  await expect(client.withConnection(task)).resolves.toBe("ok");
  expect(createPool).toHaveBeenCalledTimes(2);
});

it("keeps timings opt-in, request-local and free of payloads", async () => {
  const log = vi.spyOn(console, "info").mockImplementation(() => {});
  try {
    getConnection.mockResolvedValue({ close: vi.fn() });
    const read = () => withConnection(async () => "private message");
    vi.stubEnv("FAMAILINK_PERF", "");
    expect(await measureRequest("tree", read)).toBe("private message");
    expect(log).not.toHaveBeenCalled();
    vi.stubEnv("FAMAILINK_PERF", "1");
    await Promise.all([measureRequest("home", () => Promise.all([read(), read()])), measureRequest("unread", read)]);
    expect(log).toHaveBeenCalledTimes(2);
    for (const [name, data] of log.mock.calls) {
      expect(name).toBe("famailink.performance");
      expect(data).toEqual({ operation: expect.stringMatching(/^(home|unread)$/), checkouts: data.operation === "home" ? 2 : 1,
        waitMs: expect.any(Number), maxWaitMs: expect.any(Number), workMs: expect.any(Number), elapsedMs: expect.any(Number) });
    }
  } finally { log.mockRestore(); }
});

it("recovers a dropped connection before work begins", async () => {
  const close = vi.fn();
  getConnection.mockRejectedValueOnce(disconnect).mockResolvedValueOnce({ close });
  const work = vi.fn(async () => "saved");
  await expect(withConnection(work)).resolves.toBe("saved");
  expect(getConnection).toHaveBeenCalledTimes(2);
  expect(work).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledTimes(1);
});

it("recovers from two interrupted handshakes without rerunning the action",async()=>{
  const close=vi.fn();
  const work=vi.fn(async()=>"saved");
  getConnection.mockRejectedValueOnce(disconnect).mockRejectedValueOnce(disconnect).mockResolvedValueOnce({close});
  await expect(withConnection(work)).resolves.toBe("saved");
  expect(getConnection).toHaveBeenCalledTimes(3);
  expect(work).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledTimes(1);
});

it("limits retries to two and leaves unrelated errors alone", async () => {
  const work = vi.fn();
  const denied = Object.assign(new Error("denied"), { code: "ORA-01017" });
  getConnection.mockRejectedValueOnce(denied).mockRejectedValue(disconnect);
  await expect(withConnection(work)).rejects.toBe(denied);
  expect(getConnection).toHaveBeenCalledTimes(1);
  await expect(withConnection(work)).rejects.toBe(disconnect);
  expect(getConnection).toHaveBeenCalledTimes(4);
  expect(work).not.toHaveBeenCalled();
});

it("never replays work after a disconnect", async () => {
  const close = vi.fn();
  getConnection.mockResolvedValue({ close });
  const work = vi.fn().mockRejectedValue(disconnect);
  await expect(withConnection(work)).rejects.toBe(disconnect);
  expect(getConnection).toHaveBeenCalledTimes(1);
  expect(work).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledTimes(1);
});

it("bounds transport waits for the wallet service without changing TLS or the wallet",async()=>{
  vi.resetModules();
  const { mkdtempSync, writeFileSync, readFileSync, unlinkSync, rmdirSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(),"fl-tns-test-"));
  const file = join(dir,"tnsnames.ora");
  const descriptor = "(description= (retry_count=20)(retry_delay=3)(address=(protocol=tcps)(port=1522)(host=example.invalid))(connect_data=(service_name=test))(security=(ssl_server_dn_match=yes)))";
  const content = "test_other = (description=(retry_count=10))\r\nTEST = "+descriptor+"\r\n";
  writeFileSync(file,content);
  try {
    vi.stubEnv("TNS_ADMIN",dir);
    const client = await import("@/lib/oci/client");
    getConnection.mockResolvedValue({close:vi.fn()});
    await client.withConnection(async()=>1);
    expect(createPool).toHaveBeenLastCalledWith(expect.objectContaining({
      connectString:descriptor.replace("retry_count=20","retry_count=0"),
      transportConnectTimeout:1,poolMin:0,poolMax:4,walletLocation:dir
    }));
    expect(readFileSync(file,"utf8")).toBe(content);
  } finally {
    unlinkSync(file);
    rmdirSync(dir);
  }
});

it("recovers a TCP timeout before SQL, caps repeated failures and ignores queue timeouts",async()=>{
  const timeout=Object.assign(new Error("transport timed out"),{code:"NJS-510"});
  const queued=Object.assign(new Error("queue timed out"),{code:"NJS-040"});
  const run=vi.fn(async()=>1);
  getConnection.mockRejectedValueOnce(timeout).mockResolvedValueOnce({close:vi.fn()})
    .mockRejectedValueOnce(queued).mockRejectedValue(timeout);
  expect(await withConnection(run)).toBe(1);
  await expect(withConnection(run)).rejects.toBe(queued);
  await expect(withConnection(run)).rejects.toBe(timeout);
  expect(getConnection).toHaveBeenCalledTimes(6);
  expect(run).toHaveBeenCalledTimes(1);
});

it("shares a cold outage retry budget across concurrent readers and can recover",async()=>{
  vi.resetModules();
  const client=await import("@/lib/oci/client");
  const pool={getConnection,connectionsOpen:0,connectionsInUse:0,poolMax:4};
  createPool.mockResolvedValueOnce(pool);
  const timeout=Object.assign(new Error("connect"),{code:"NJS-510"});
  const run=vi.fn();
  getConnection.mockRejectedValue(timeout);
  const results=await Promise.allSettled(Array.from({length:4},()=>client.withConnection(run)));
  expect(results.every(r=>r.status==="rejected"&&r.reason===timeout)).toBe(true);
  expect(getConnection).toHaveBeenCalledTimes(3);
  expect(run).not.toHaveBeenCalled();
  getConnection.mockResolvedValueOnce({close:vi.fn()});
  await client.withConnection(run);
  expect(run).toHaveBeenCalledTimes(1);
});

it("reuses a returned lease for short bursts and permits nested checkouts",async()=>{
  vi.resetModules();
  const client=await import("@/lib/oci/client");
  const pool={getConnection,connectionsOpen:0,connectionsInUse:0,poolMax:4};
  createPool.mockResolvedValueOnce(pool);
  let peak=0;
  getConnection.mockImplementation(async()=>{
    pool.connectionsInUse++;
    peak=Math.max(peak,pool.connectionsInUse);
    pool.connectionsOpen=peak;
    return {close:async()=>{pool.connectionsInUse--;}};
  });
  const leases=await Promise.all(Array.from({length:3},()=>client.withConnection(async db=>db)));
  expect(peak).toBe(1);
  expect(new Set(leases).size).toBe(3);
  await client.withConnection(async outer=>client.withConnection(async inner=>expect(inner).not.toBe(outer)));
  expect(peak).toBe(2);
  expect(pool.connectionsInUse).toBe(0);
});
