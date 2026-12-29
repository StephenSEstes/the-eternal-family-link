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
