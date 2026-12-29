import { beforeEach, describe, expect, it, vi } from "vitest";
import { treeProfile, buildPersonContentForAccess, buildTreeLabSnapshot, listRelatedFamilyPeople } from "@/lib/family/store";
import { listAllShareDefaults, listViewerShareExceptions, listSubscriptionPersonExceptions } from "@/lib/access/store";
import { homeProfiles, personSettingsAccess } from "@/lib/access/preview";
import { listBlockedPersonIds } from "@/lib/access/blocks";
import { withConnection } from "@/lib/oci/client";

vi.mock("@/lib/access/store", () => ({
  listAllShareDefaults: vi.fn(async () => []),
  listViewerShareExceptions: vi.fn(async () => []),
  listSubscriptionDefaults: vi.fn(async () => []),
  listSubscriptionPersonExceptions: vi.fn(async () => []),
}));
vi.mock("@/lib/access/blocks", () => ({ listBlockedPersonIds: vi.fn(async () => []) }));
vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
vi.mock("@/lib/conversations/store", () => ({ listPersonConversationSummaries: vi.fn(async () => ({})) }));
const people = ["alice", "bob", "parent", "unrelated"].map((id) => ({
  PERSON_ID: id, DISPLAY_NAME: id, BIRTH_DATE: "1980-01-02", GENDER: "female", EMAIL: `${id}@private.test`,
}));
let extraPeople = [], extraEdges = [];
const query = vi.fn(async (sql, binds = {}) => {
  if (sql.includes("FROM relationships")) return { rows: [...extraEdges, ...["alice", "bob"].map((id) => ({ FROM_PERSON_ID: "parent", TO_PERSON_ID: id, REL_TYPE: "parent" }))] };
  if (sql.includes("FROM households")) return { rows: [{ HOUSEHOLD_ID: "secret-household", HUSBAND_PERSON_ID: "unrelated", WIFE_PERSON_ID: "", LABEL: "private household" }] };
  if (sql.includes("FROM people")) return { rows: [...people,...extraPeople].filter(p => !Object.keys(binds).length || Object.values(binds).includes(p.PERSON_ID)) };
  if (sql.includes("FROM attributes") || sql.includes("FROM media_links")) return { rows: [] };
  throw new Error(`Unexpected query ${sql}`);
});
beforeEach(() => {
  extraPeople = []; extraEdges = [];
  listAllShareDefaults.mockResolvedValue([]);
  withConnection.mockImplementation((fn) => fn({ execute: query }));
  listViewerShareExceptions.mockResolvedValue([]);
  listBlockedPersonIds.mockResolvedValue([]);
});
describe("current profile authorization", () => {
  it("loads only the opened relative, rechecks access and returns only the viewer's own exceptions", async () => {
    listSubscriptionPersonExceptions.mockResolvedValue([{ viewerPersonId: "bob", targetPersonId: "alice", effect: "allow" }]);
    const outbound = { ownerPersonId: "bob", targetPersonId: "alice", effect: "allow", shareVitals: true };
    listViewerShareExceptions.mockResolvedValue([outbound]);
    const open = await treeProfile("bob", "alice");
    expect(open.personContent.vitals.email).toBe("alice@private.test");
    expect(open.shareException).toEqual(outbound);
    expect(open.subscriptionException.effect).toBe("allow");
    expect(listViewerShareExceptions).toHaveBeenCalledWith("bob");
    expect(await treeProfile("bob", "unrelated")).toBeNull();
    listViewerShareExceptions.mockResolvedValue([{ ownerPersonId: "alice", targetPersonId: "bob", effect: "deny", shareVitals: false }]);
    const denied = await treeProfile("bob", "alice");
    expect(denied.personContent.vitals).toBeNull();
    expect(denied.shareException).toBeNull();
    listBlockedPersonIds.mockResolvedValue(["alice"]);
    expect((await treeProfile("bob", "alice")).personContent).toEqual({ vitals: null, media: [], conversations: [] });
    expect((await treeProfile("bob", "bob")).personContent.vitals.email).toBe("bob@private.test");
    listSubscriptionPersonExceptions.mockResolvedValue([]);
  });
  it("filters Home by current relationships, blocks, subscription exceptions and Vitals grants", async () => {
    listSubscriptionPersonExceptions.mockResolvedValue([{viewerPersonId:"bob",targetPersonId:"alice",effect:"allow"}]);
    const profiles = await homeProfiles("bob");
    expect(profiles.some(p => p.id === "unrelated")).toBe(false);
    expect(profiles.find(p => p.id === "alice")).toMatchObject({ subscribed:true, birthDate:"1980-01-02" });
    expect(profiles.find(p => p.id === "alice").connection).toEqual([
      { name:"parent", relationship:"mother" }, { name:"alice", relationship:"daughter" },
    ]);
    listBlockedPersonIds.mockResolvedValue(["parent"]);
    expect((await homeProfiles("bob")).find(p => p.id === "alice").connection).toEqual([]);
    listBlockedPersonIds.mockResolvedValue([]);
    listViewerShareExceptions.mockResolvedValue([{ownerPersonId:"alice",targetPersonId:"bob",effect:"deny",shareVitals:false}]);
    expect((await homeProfiles("bob")).find(p => p.id === "alice")).toMatchObject({ subscribed:true, canVitals:false, birthDate:"" });
    listBlockedPersonIds.mockResolvedValue(["alice"]);
    expect((await homeProfiles("bob")).some(p => p.id === "alice")).toBe(false);
    listSubscriptionPersonExceptions.mockResolvedValue([]);
  });
  it("enforces Alice's new deny for Bob even if Bob has a stale allow row", async () => {
    expect((await buildPersonContentForAccess({ viewerPersonId: "bob", personIds: ["alice"] })).alice.vitals.email).toBe("alice@private.test");
    listViewerShareExceptions.mockResolvedValue([{ ownerPersonId: "alice", targetPersonId: "bob", effect: "deny", shareVitals: false, shareMedia: false, shareStories: false, shareConversations: false }]);
    const content = await buildPersonContentForAccess({ viewerPersonId: "bob", personIds: ["alice"], visibilityRows: [{ targetPersonId: "alice", canVitals: true, canMedia: true }] });
    expect(content.alice).toEqual({ vitals: null, media: [], conversations: [] });
  });
  it("keeps gender visible while redacting denied dates and unrelated households", async () => {
    listViewerShareExceptions.mockResolvedValue([{ ownerPersonId: "alice", targetPersonId: "bob", effect: "deny", shareVitals: false, shareMedia: true, shareStories: true, shareConversations: true }]);
    const snapshot = await buildTreeLabSnapshot("bob");
    expect(snapshot.people.map((p) => p.personId)).not.toContain("unrelated");
    expect(snapshot.households).toEqual([]);
    expect(snapshot.people.find((p) => p.personId === "alice")).toMatchObject({ birthDate: "", gender: "female" });
    for (const person of Object.values(snapshot.buckets).flat().filter((p) => p.personId === "alice")) {
      expect(person.birthDate).toBe("");
      expect(person.gender).toBe("female");
    }
    expect(snapshot.viewer.birthDate).toBe("1980-01-02");
  });
});

describe("connected family navigation", () => {
  beforeEach(() => {
    extraPeople = ["partner","niece","child","grandchild"].map(id => ({ ...people[0], PERSON_ID:id, DISPLAY_NAME:id }));
    extraEdges = [
      ["bob","partner","spouse"], ["alice","niece"], ["niece","child"], ["child","grandchild"],
      ["alice","missing"], ["missing","unrelated"], ["unrelated","alice","friend"],
    ].map(([from,to,kind]) => ({ FROM_PERSON_ID:from, TO_PERSON_ID:to, REL_TYPE:kind ?? "parent" }));
  });
  it("follows additional generations without adding people to the group or invite directory", async () => {
    const tree = await buildTreeLabSnapshot("bob");
    expect(tree.buckets.extended_family.map(p => p.personId)).toEqual(["child","grandchild"]);
    expect(tree.people).toHaveLength(7);
    expect(tree.relationships.some(r => r.toPersonId === "grandchild")).toBe(true);
    const directory = await listRelatedFamilyPeople("bob");
    expect(directory.map(p=>p.personId)).not.toContain("child");
    const profiles = await homeProfiles("bob");
    expect(profiles.filter(p => p.inShareDirectory).map(p => p.id).sort()).toEqual(directory.map(p => p.personId).sort());
    expect(await personSettingsAccess("bob","unrelated")).toBeNull();
    const access = await personSettingsAccess("bob","grandchild");
    expect(access.sharingDefaults).toEqual({shareVitals:true,shareStories:false,shareMedia:false,shareConversations:false});
    expect(access.subscriptionRow.isSubscribed).toBe(false);
    expect(access.visibilityRow).toMatchObject({canVitals:true,canMedia:false,canStories:false,canConversations:false});
  });
  it("shares only Vitals by default across a missing reverse category in either direction", async () => {
    for (const [viewer,person] of [["partner","niece"],["niece","partner"]]) {
      const access = await personSettingsAccess(viewer,person);
      expect(access.visibilityRow).toMatchObject({canVitals:true,canMedia:false,canStories:false,canConversations:false});
    }
  });
  it("respects category restrictions, person restrictions and blocks and keeps tree identity", async () => {
    listAllShareDefaults.mockResolvedValue([{ownerPersonId:"bob",relationshipCategory:"siblings",lineageSelection:"both",shareVitals:false,shareMedia:true}]);
    expect((await personSettingsAccess("alice","bob")).visibilityRow.canVitals).toBe(false);
    expect((await personSettingsAccess("bob","alice")).sharingDefaults.shareVitals).toBe(false);
    listViewerShareExceptions.mockResolvedValue([{ownerPersonId:"child",targetPersonId:"bob",effect:"deny",shareVitals:false}]);
    listBlockedPersonIds.mockResolvedValue(["grandchild"]);
    const snapshot=await buildTreeLabSnapshot("bob");
    for (const id of ["child","grandchild"]) {
      expect(snapshot.people.find(p=>p.personId===id)).toMatchObject({displayName:id,gender:"female",birthDate:""});
      expect((await personSettingsAccess("bob",id)).visibilityRow.canVitals).toBe(false);
    }
  });
});

it("a block overrides inclusive defaults and explicit allows without changing self access", async () => {
  listBlockedPersonIds.mockResolvedValue(["alice"]);
  listViewerShareExceptions.mockResolvedValue([{ownerPersonId:"alice", targetPersonId:"bob", effect:"allow", shareVitals:true, shareMedia:true, shareStories:true, shareConversations:true}]);
  const content = await buildPersonContentForAccess({viewerPersonId:"bob",personIds:["alice","bob"]});
  expect(content.alice).toEqual({vitals:null,media:[],conversations:[]});
  expect(content.bob.vitals).not.toBeNull();
});
