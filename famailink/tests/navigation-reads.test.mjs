import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fixtureDb } from "./sqlite-fixture.mjs";
import { withConnection } from "@/lib/oci/client";
import { requireRouteSession } from "@/lib/auth/guards";
import { GET } from "@/app/api/conversations/unread/route";
import { GET as directory } from "@/app/api/conversations/directory/route";
import { finishNavigation, startNavigation } from "@/lib/navigation-timing";
import { navigationDay } from "@/lib/home/navigation-day";
import { listPeopleLite, listRelationshipsLite, listHouseholdsLite } from "@/lib/family/store";
import { listSubscriptionDefaults, listSubscriptionPersonExceptions, listAllShareDefaults, listViewerShareExceptions } from "@/lib/access/store";
import { countUnreadForPerson, listConversationCirclesForPerson } from "@/lib/conversations/store";
import { listActivePushSubscriptionsForPerson } from "@/lib/notifications/store";

vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn(), measureRequest: (_, run) => run() }));
vi.mock("@/lib/auth/guards", () => ({ requireRouteSession: vi.fn() }));

let db, execute;
beforeEach(() => {
  const fixture = fixtureDb();
  db = fixture.db;
  db.exec(readFileSync(new URL("../migrations/2026-12-28-navigation-baseline.sql", import.meta.url), "utf8"));
  db.exec(readFileSync(new URL("../migrations/2026-12-28-share-branches.sql", import.meta.url), "utf8"));
  db.exec(`CREATE TABLE people(person_id TEXT, display_name TEXT, first_name TEXT, last_name TEXT, photo_file_id TEXT);
    CREATE TABLE media_assets(media_id TEXT,file_id TEXT,media_kind TEXT,thumbnail_object_key TEXT,original_object_key TEXT);
    CREATE TABLE famailink_rule_inheritance(person_id TEXT, choices TEXT);`);
  execute = vi.fn((sql, ...args) => fixture.connection.execute(sql.replaceAll("DBMS_LOB.SUBSTR", "SUBSTR"), ...args));
  withConnection.mockImplementation(run => run({ execute }));
});
afterEach(() => db.close());

it("accepts only plausible local dates across midnight and year boundaries", () => {
  const now = new Date("2026-12-31T12:00:00Z");
  for (const value of ["2026-12-30", "2026-12-31", "2027-01-01"]) expect(navigationDay(value, now)).toBe(value);
  for (const value of ["2026-12-32", "2027-01-02", "", "private", undefined]) expect(navigationDay(value, now)).toBeUndefined();
});

it("fetches narrow graph rows in larger batches without a row limit or a shared viewer cache", async () => {
  execute.mockImplementation(async () => ({ rows: Array.from({length: 530}, (_, i) => ({ PERSON_ID: String(i) })) }));
  for (const read of [listPeopleLite, listRelationshipsLite, listHouseholdsLite]) {
    expect(await read()).toHaveLength(530);
    const [, , options] = execute.mock.calls.at(-1);
    expect(options).toMatchObject({ prefetchRows: 512, fetchArraySize: 512 });
    expect(options.maxRows).toBeUndefined();
  }
  expect(execute).toHaveBeenCalledTimes(3);
});

it("keeps only the latest completed browser timing per destination", () => {
  const name = "famailink.tree.ready";
  performance.clearMeasures(name);
  startNavigation("tree");
  finishNavigation("home");
  expect(performance.getEntriesByName(name)).toHaveLength(0);
  finishNavigation("tree");
  startNavigation("tree");
  finishNavigation("tree");
  expect(performance.getEntriesByName(name)).toHaveLength(1);
  performance.clearMeasures(name);
});

it("returns only related picker names and relationship options to a signed-in member", async () => {
  const request = new Request("https://example.test/api/conversations/directory?personId=other");
  requireRouteSession.mockResolvedValueOnce({ unauthorized: new Response(null, { status: 401 }) });
  expect((await directory(request)).status).toBe(401);
  expect(execute).not.toHaveBeenCalled();
  db.exec(`ALTER TABLE people ADD gender TEXT;
    ALTER TABLE people ADD birth_date TEXT;
    CREATE TABLE relationships(from_person_id TEXT, to_person_id TEXT, rel_type TEXT);
    INSERT INTO people(person_id,display_name,gender,birth_date)
      VALUES ('me','Me',null,null), ('a','Alex','female','1950-01-01'), ('other','Unrelated',null,null);
    INSERT INTO relationships VALUES ('a','me','parent');`);
  requireRouteSession.mockResolvedValueOnce({ session: { personId: "me" } });
  const response = await directory(request);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  const result = await response.json();
  expect(result.people).toEqual([{ personId: "a", displayName: "Alex" }]);
  expect(result.relationshipOptions.find(option => option.key === "everyone").personIds).toEqual(["a"]);
  expect(JSON.stringify(result)).not.toContain("1950-01-01");
});

it("resolves every baseline column and runs concurrent cold and repeat reads without setup or commits", async () => {
  const checks = readFileSync(new URL("../migrations/2026-12-28-navigation-preflight.sql", import.meta.url), "utf8");
  const selects = checks.match(/SELECT [^;]+WHERE 1 = 0;/g);
  expect(selects).toHaveLength(17);
  for (const select of selects) expect(db.prepare(select).all()).toEqual([]);
  for (let pass = 0; pass < 2; pass++) {
    execute.mockClear();
    await Promise.all([listSubscriptionDefaults("me"), listSubscriptionPersonExceptions("me"), listAllShareDefaults(),
      listViewerShareExceptions("me"), listConversationCirclesForPerson("me"), listActivePushSubscriptionsForPerson("me")]);
    expect(execute).toHaveBeenCalledTimes(6);
    for (const [sql] of execute.mock.calls) expect(sql.trim()).toMatch(/^SELECT\s/);
  }
});

it("limits incoming and outgoing exceptions to the current viewer", async () => {
  db.exec(`INSERT INTO owner_share_person_exceptions(exception_id,owner_person_id,target_person_id,effect)
    VALUES ('1','me','other','allow'), ('2','other','me','deny'), ('3','other','third','allow');`);
  expect((await listViewerShareExceptions("me")).map(row => row.exceptionId).sort()).toEqual(["1", "2"]);
});

it("only offers a direct shortcut to an explicitly private active pair",async()=>{
  db.exec(`INSERT INTO share_threads(thread_id,family_group_key,audience_type,audience_key) VALUES ('g','famailink-person','person_group','g');
    INSERT INTO share_thread_members(thread_member_id,thread_id,family_group_key,person_id)
      VALUES ('a','g','famailink-person','me'),('b','g','famailink-person','other');
    INSERT INTO share_conversations(conversation_id,thread_id,family_group_key,title,conversation_kind)
      VALUES ('c','g','famailink-person','Two people','topic');
    INSERT INTO share_conversation_members(conversation_member_id,conversation_id,thread_id,family_group_key,person_id)
      VALUES ('cm','c','g','famailink-person','me'),('cm2','c','g','famailink-person','other');`);
  const first=async()=>(await listConversationCirclesForPerson("me"))[0].directTopic;
  expect(await first()).toBeUndefined();
  db.exec("UPDATE share_conversations SET conversation_kind='direct'");
  expect(await first()).toBe("c");
  db.exec("UPDATE share_conversation_members SET is_active='false' WHERE person_id='other'");
  expect(await first()).toBeUndefined();
});

it("matches the full inbox with one count query and rechecks membership and read position", async () => {
  db.exec(`
    INSERT INTO share_threads(thread_id,family_group_key,audience_type,audience_key)
      VALUES ('g','famailink-person','person_group','g');
    INSERT INTO share_thread_members(thread_member_id,thread_id,family_group_key,person_id)
      VALUES ('m','g','famailink-person','me');
    INSERT INTO share_conversations(conversation_id,thread_id,family_group_key,title)
      VALUES ('c','g','famailink-person','Private');
    INSERT INTO share_conversation_members(conversation_member_id,conversation_id,thread_id,family_group_key,person_id,last_read_at)
      VALUES ('cm','c','g','famailink-person','me','2026-01-02');
    INSERT INTO share_posts(post_id,thread_id,conversation_id,family_group_key,author_person_id,created_at,post_status) VALUES
      ('p','g','c','famailink-person','other','2026-01-03','active'),
      ('mine','g','c','famailink-person','me','2026-01-03','active'),
      ('old','g','c','famailink-person','other','2026-01-02','active'),
      ('gone','g','c','famailink-person','other','2026-01-03','deleted');
    INSERT INTO share_post_comments(comment_id,post_id,thread_id,family_group_key,author_person_id,created_at,comment_status) VALUES
      ('a','p','g','famailink-person','other','2026-01-04','active'),
      ('b','p','g','famailink-person','me','2026-01-04','active'),
      ('d','gone','g','famailink-person','other','2026-01-04','active'),
      ('e','p','g','famailink-person','other','2026-01-04','deleted');
  `);
  async function compare(expected) {
    const circles = await listConversationCirclesForPerson("me");
    expect(circles.reduce((sum, c) => sum + c.unreadCount, 0)).toBe(expected);
    execute.mockClear();
    expect(await countUnreadForPerson("me")).toBe(expected);
    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute.mock.calls[0][0]).not.toMatch(/DBMS_LOB|display_name|ORDER BY|JOIN people/i);
  }
  await compare(2);
  expect(await countUnreadForPerson("other")).toBe(0);
  db.exec("UPDATE share_conversation_members SET last_read_at='2026-01-03'");
  await compare(1);
  for (const [table, field, value] of [["share_conversations","conversation_status","archived"],
    ["share_threads","thread_status","archived"], ["share_conversation_members","is_active","false"],
    ["share_thread_members","is_active","false"]]) {
    db.exec(`UPDATE ${table} SET ${field}='${value}'`);
    await compare(0);
    db.exec(`UPDATE ${table} SET ${field}=NULL`);
  }
  await compare(1);
});

it("denies signed-out badge reads and never takes a viewer from the URL", async () => {
  const request = new Request("https://example.test/api/conversations/unread?personId=other");
  requireRouteSession.mockResolvedValueOnce({ unauthorized: new Response(null, { status: 401 }) });
  expect((await GET(request)).status).toBe(401);
  expect(execute).not.toHaveBeenCalled();
  requireRouteSession.mockResolvedValueOnce({ session: { personId: "me" } });
  const response = await GET(request);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(await response.json()).toEqual({ unread: 0 });
  expect(execute.mock.calls[0][1].personId).toBe("me");
});
