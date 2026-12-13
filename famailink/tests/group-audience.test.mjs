import { beforeEach, expect, it, vi } from "vitest";
import { createConversationCircle } from "@/lib/conversations/store";
import { listRelatedFamilyPeople } from "@/lib/family/store";
import { withConnection } from "@/lib/oci/client";
vi.mock("@/lib/family/store", () => ({ listRelatedFamilyPeople: vi.fn(async () => [{ personId: "bob" }, { personId: "carol" }]) }));
vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
const execute = vi.fn(async (sql) => ({ rows: sql.includes("FROM famailink_person_blocks") ? [{ EXISTS: 1 }] : [] }));
beforeEach(() => { withConnection.mockImplementation((fn) => fn({ execute, commit: vi.fn(), rollback: vi.fn() })); });
it("rejects out-of-directory recipients before starting a group write", async () => {
  await expect(createConversationCircle({ actor: { personId: "alice" }, memberPersonIds: ["stranger"] })).rejects.toThrow("group_member_not_in_directory");
  expect(withConnection).not.toHaveBeenCalled();
});
it("rejects a blocked pair even when a third person tries to create their group", async () => {
  await expect(createConversationCircle({ actor: { personId: "alice" }, memberPersonIds: ["bob", "carol"] })).rejects.toThrow("group_audience_not_allowed");
  const [, binds] = execute.mock.calls.find(([sql]) => sql.includes("FROM famailink_person_blocks"));
  expect(Object.values(binds).sort()).toEqual(["alice", "bob", "carol"]);
  expect(execute.mock.calls.some(([sql]) => sql.includes("INSERT INTO share_threads"))).toBe(false);
  expect(listRelatedFamilyPeople).toHaveBeenCalledWith("alice");
});
