import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { withConnection } from "@/lib/oci/client";

const getConnection = vi.hoisted(() => vi.fn());
vi.mock("oracledb", () => ({ default: {
  CLOB: "CLOB", createPool: async () => ({ getConnection }),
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

it("recovers a dropped connection before work begins", async () => {
  const close = vi.fn();
  getConnection.mockRejectedValueOnce(disconnect).mockResolvedValueOnce({ close });
  const work = vi.fn(async () => "saved");
  await expect(withConnection(work)).resolves.toBe("saved");
  expect(getConnection).toHaveBeenCalledTimes(2);
  expect(work).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledTimes(1);
});

it("limits retries to one and leaves unrelated errors alone", async () => {
  const work = vi.fn();
  const denied = Object.assign(new Error("denied"), { code: "ORA-01017" });
  getConnection.mockRejectedValueOnce(denied).mockRejectedValue(disconnect);
  await expect(withConnection(work)).rejects.toBe(denied);
  expect(getConnection).toHaveBeenCalledTimes(1);
  await expect(withConnection(work)).rejects.toBe(disconnect);
  expect(getConnection).toHaveBeenCalledTimes(3);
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
