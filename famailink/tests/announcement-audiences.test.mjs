import { DatabaseSync } from "node:sqlite";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { buildFamilyGraph, listPeopleLite, listRelationshipsLite } from "@/lib/family/store";
import { buildDirectory, initialSelection, recipients } from "@/lib/home/audience";
import {
  announcementDirectory,
  publishAnnouncement,
  personalAnnouncements,
} from "@/lib/home/announcements.server";
import { withConnection } from "@/lib/oci/client";
import { listBlockedPersonIds } from "@/lib/access/blocks";

vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
vi.mock("@/lib/access/blocks", () => ({ listBlockedPersonIds: vi.fn(async () => []) }));
vi.mock("@/lib/family/store", async (load) => ({
  ...(await load()),
  listPeopleLite: vi.fn(),
  listRelationshipsLite: vi.fn(),
}));

const edges = [
  ["mom", "me"],
  ["mom", "brother"],
  ["brother", "wife", "spouse"],
  ["brother", "niece"],
  ["niece", "baby"],
  ["me", "sam", "spouse"],
  ["dad", "sam"],
  ["dad", "sister"],
  ["sister", "nephew"],
  ["me", "son"],
  ["sam", "son"],
  ["son", "grandson"],
  ["wife", "step"],
  ["sam", "other"],
  ["other", "otherChild"],
].map(([fromPersonId, toPersonId, relType = "parent"]) => ({ fromPersonId, toPersonId, relType }));
const ids = [...new Set(edges.flatMap((e) => [e.fromPersonId, e.toPersonId]))];
const people = ids.map((personId) => ({ personId, displayName: personId, gender: "" }));
let db;
beforeEach(() => {
  db = new DatabaseSync(":memory:");
  db.function("nvl", (x, y) => x ?? y);
  db.exec(`CREATE TABLE people(person_id TEXT,display_name TEXT,first_name TEXT);
    CREATE TABLE famailink_app_access(person_id TEXT,is_enabled TEXT);
    CREATE TABLE user_access(person_id TEXT,is_enabled TEXT);
    CREATE TABLE famailink_person_blocks(blocker_person_id TEXT,blocked_person_id TEXT);
    CREATE TABLE subscription_default_rules(viewer_person_id TEXT,rule_id TEXT,created_at TEXT,updated_at TEXT,relationship_category TEXT,lineage_side TEXT,is_subscribed TEXT,is_active TEXT);
    CREATE TABLE subscription_person_exceptions(viewer_person_id TEXT,target_person_id TEXT,effect TEXT);
    CREATE TABLE famailink_home_items(item_id TEXT PRIMARY KEY,author_person_id TEXT,item_kind TEXT,audience_type TEXT,title TEXT,body_text TEXT,created_at TEXT,thread_id TEXT);
    CREATE TABLE famailink_announcement_recipients(item_id TEXT,person_id TEXT,PRIMARY KEY(item_id,person_id));`);
  for (const id of ids) {
    db.prepare("INSERT INTO people VALUES(?,?,NULL)").run(id, id);
    db.prepare("INSERT INTO user_access VALUES(?,'TRUE')").run(id);
    db.prepare("INSERT INTO famailink_app_access VALUES(?,'TRUE')").run(id);
  }
  listPeopleLite.mockResolvedValue(people);
  listRelationshipsLite.mockResolvedValue(edges);
  listBlockedPersonIds.mockResolvedValue([]);
  withConnection.mockImplementation((fn) =>
    fn({
      execute: async (sql, binds) => {
        const statement = db.prepare(sql);
        if (sql.startsWith("INSERT")) {
          db.exec("BEGIN");
          try {
            return { rowsAffected: statement.run(binds).changes };
          } catch (e) {
            if (e.errcode === 1555) throw { errorNum: 1 };
            throw e;
          }
        }
        return {
          rows: statement
            .all(binds)
            .map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k.toUpperCase(), v]))),
        };
      },
      executeMany: async (sql, rows) => ({
        rowsAffected: rows.reduce((n, r) => n + db.prepare(sql).run(r).changes, 0),
      }),
      commit: async () => db.exec("COMMIT"),
      rollback: async () => db.exec("ROLLBACK"),
    }),
  );
});
afterEach(() => db.close());

it("separates spouses and siblings on each branch, including later generations and persistent exclusions", () => {
  const d = buildDirectory("me", buildFamilyGraph(people, edges), new Set(ids));
  const select = (overrides) =>
    recipients(d, { ...initialSelection, scope: "below", ...overrides }).map((p) => p.id);
  expect(select({})).toEqual(["baby", "brother", "niece", "wife"]);
  expect(select({ spouses: false })).toEqual(["baby", "brother", "niece"]);
  expect(select({ side: "spouse:sam" })).toEqual(["nephew", "sister"]);
  expect(select({ scope: "descendants" })).toEqual(["grandson", "son"]);
  expect(select({ scope: "descendants", side: "both" })).toEqual(["grandson", "son"]);
  expect(select({ side: "both", exclude: ["wife"], add: ["wife", "mom"] })).toEqual([
    "baby",
    "brother",
    "mom",
    "nephew",
    "niece",
    "sister",
  ]);
  expect(select({ side: "everyone", exclude: ["mom"] })).not.toContain("mom");
  expect(select({ scope: "custom", roles: ["niece"] })).toEqual(["niece"]);
  expect(
    buildDirectory("me", buildFamilyGraph(people, edges), new Set(["brother", "son"])).sides.map((s) => s.id),
  ).toEqual(["mine", "everyone"]);
});
it("evaluates subscriptions from the recipient to the author and drops disabled or blocked people", async () => {
  db.exec(`INSERT INTO subscription_person_exceptions VALUES ('me','mom','deny'),('brother','me','deny');
    UPDATE user_access SET is_enabled='FALSE' WHERE person_id='son';
    INSERT INTO subscription_default_rules VALUES('niece','r',NULL,NULL,'aunts_uncles','both','FALSE','TRUE');`);
  listBlockedPersonIds.mockResolvedValue(["sam"]);
  const list = (await announcementDirectory("me")).people.map((p) => p.id);
  expect(list).toContain("mom");
  for (const id of ["me", "brother", "sam", "son", "niece"]) expect(list).not.toContain(id);
});
it("publishes exactly once, restricts the recipient list and honors revocation", async () => {
  const item = {
    id: "post",
    title: "Reunion",
    text: "Welcome",
    selection: { ...initialSelection, scope: "individual", add: ["brother", "mom"], exclude: ["mom"] },
    recipientIds: ["brother"],
  };
  expect(await publishAnnouncement("me", { ...item, recipientIds: ["mom"] })).toBe(false);
  expect(await publishAnnouncement("me", item)).toBe(true);
  expect(await publishAnnouncement("me", item)).toBe(true);
  expect(await publishAnnouncement("me", { ...item, text: "changed" })).toBe(false);
  const read = (id, subscribed = true) => personalAnnouncements(id, [{ id: "me", subscribed }]);
  expect((await read("me"))[0].recipients).toEqual(["brother"]);
  expect(await read("mom")).toEqual([]);
  expect(await read("brother", false)).toEqual([]);
  const notices = await read("brother");
  expect(notices).toHaveLength(1);
  expect(notices[0]).not.toHaveProperty("recipients");
  db.exec("INSERT INTO famailink_person_blocks VALUES('brother','me')");
  expect(await read("brother")).toEqual([]);
  expect(await publishAnnouncement("me", { ...item, id: "new" })).toBe(false);
  expect(db.prepare("SELECT count(*) n FROM famailink_home_items").get().n).toBe(1);
});
