import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildPersonContentForAccess, buildTreeLabSnapshot } from "@/lib/family/store";
import { listAllSharePersonExceptions, listSubscriptionPersonExceptions } from "@/lib/access/store";
import { homeProfiles } from "@/lib/access/preview";
import { listBlockedPersonIds } from "@/lib/access/blocks";
import { withConnection } from "@/lib/oci/client";

vi.mock("@/lib/access/store", () => ({
  listAllShareDefaults: vi.fn(async () => []),
  listAllSharePersonExceptions: vi.fn(async () => []),
  listSubscriptionDefaults: vi.fn(async () => []),
  listSubscriptionPersonExceptions: vi.fn(async () => []),
}));
vi.mock("@/lib/access/blocks", () => ({ listBlockedPersonIds: vi.fn(async () => []) }));
vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
vi.mock("@/lib/conversations/store", () => ({ listPersonConversationSummaries: vi.fn(async () => ({})) }));
const people = ["alice", "bob", "parent", "unrelated"].map((id) => ({
  PERSON_ID: id, DISPLAY_NAME: id, BIRTH_DATE: "1980-01-02", GENDER: "female", EMAIL: `${id}@private.test`,
}));
const query = vi.fn(async (sql, binds = {}) => {
  if (sql.includes("FROM relationships")) return { rows: ["alice", "bob"].map((id) => ({ FROM_PERSON_ID: "parent", TO_PERSON_ID: id, REL_TYPE: "parent" })) };
  if (sql.includes("FROM households")) return { rows: [{ HOUSEHOLD_ID: "secret-household", HUSBAND_PERSON_ID: "unrelated", WIFE_PERSON_ID: "", LABEL: "private household" }] };
  if (sql.includes("FROM people")) return { rows: Object.keys(binds).length ? people.filter((p) => Object.values(binds).includes(p.PERSON_ID)) : people };
  if (sql.includes("FROM attributes") || sql.includes("FROM media_links")) return { rows: [] };
  throw new Error(`Unexpected query ${sql}`);
});
beforeEach(() => {
  withConnection.mockImplementation((fn) => fn({ execute: query }));
  listAllSharePersonExceptions.mockResolvedValue([]);
  listBlockedPersonIds.mockResolvedValue([]);
});
describe("current profile authorization", () => {
  it("filters Home by current relationships, blocks, subscription exceptions and Vitals grants", async () => {
    listSubscriptionPersonExceptions.mockResolvedValue([{viewerPersonId:"bob",targetPersonId:"alice",effect:"allow"}]);
    const profiles = await homeProfiles("bob");
    expect(profiles.some(p => p.id === "unrelated")).toBe(false);
    expect(profiles.find(p => p.id === "alice")).toMatchObject({ subscribed:true, birthDate:"1980-01-02" });
    listAllSharePersonExceptions.mockResolvedValue([{ownerPersonId:"alice",targetPersonId:"bob",effect:"deny",shareVitals:false}]);
    expect((await homeProfiles("bob")).find(p => p.id === "alice")).toMatchObject({ subscribed:true, canVitals:false, birthDate:"" });
    listBlockedPersonIds.mockResolvedValue(["alice"]);
    expect((await homeProfiles("bob")).some(p => p.id === "alice")).toBe(false);
    listSubscriptionPersonExceptions.mockResolvedValue([]);
  });
  it("enforces Alice's new deny for Bob even if Bob has a stale allow row", async () => {
    expect((await buildPersonContentForAccess({ viewerPersonId: "bob", personIds: ["alice"] })).alice.vitals.email).toBe("alice@private.test");
    listAllSharePersonExceptions.mockResolvedValue([{ ownerPersonId: "alice", targetPersonId: "bob", effect: "deny", shareVitals: false, shareMedia: false, shareStories: false, shareConversations: false }]);
    const content = await buildPersonContentForAccess({ viewerPersonId: "bob", personIds: ["alice"], visibilityRows: [{ targetPersonId: "alice", canVitals: true, canMedia: true }] });
    expect(content.alice).toEqual({ vitals: null, media: [], conversations: [] });
  });
  it("excludes unrelated people and households and redacts denied vitals in every tree representation", async () => {
    listAllSharePersonExceptions.mockResolvedValue([{ ownerPersonId: "alice", targetPersonId: "bob", effect: "deny", shareVitals: false, shareMedia: true, shareStories: true, shareConversations: true }]);
    const snapshot = await buildTreeLabSnapshot("bob");
    expect(snapshot.people.map((p) => p.personId)).not.toContain("unrelated");
    expect(snapshot.households).toEqual([]);
    expect(snapshot.people.find((p) => p.personId === "alice")).toMatchObject({ birthDate: "", gender: "" });
    for (const person of Object.values(snapshot.buckets).flat().filter((p) => p.personId === "alice")) {
      expect(person.birthDate).toBe("");
      expect(person.gender).toBe("");
    }
    expect(snapshot.viewer.birthDate).toBe("1980-01-02");
  });
});

it("a block overrides inclusive defaults and explicit allows without changing self access", async () => {
  listBlockedPersonIds.mockResolvedValue(["alice"]);
  listAllSharePersonExceptions.mockResolvedValue([{ownerPersonId:"alice", targetPersonId:"bob", effect:"allow", shareVitals:true, shareMedia:true, shareStories:true, shareConversations:true}]);
  const content = await buildPersonContentForAccess({viewerPersonId:"bob",personIds:["alice","bob"]});
  expect(content.alice).toEqual({vitals:null,media:[],conversations:[]});
  expect(content.bob.vitals).not.toBeNull();
});
