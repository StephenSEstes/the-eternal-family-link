import { DatabaseSync } from "node:sqlite";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { withConnection } from "@/lib/oci/client";
import { reserveLandmark, findLandmark } from "@/lib/media/landmarks.server";
import { monthlyLimit, reserveVision, approveVision, visionUsage } from "@/lib/media/vision-budget.server";
import { GET, PUT } from "@/app/api/memories/usage/route";
import { requireRouteSession } from "@/lib/auth/guards";
import { canAdministerInvites } from "@/lib/invite/store";

vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
vi.mock("next/server", () => ({ NextResponse: Response }));
vi.mock("@/lib/auth/guards", () => ({ requireRouteSession: vi.fn() }));
vi.mock("@/lib/invite/store", () => ({ canAdministerInvites: vi.fn() }));
let db;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-24T12:00Z"));
  vi.stubEnv("FAMAILINK_VISION_MONTHLY_LIMIT", "4500");
  db = new DatabaseSync(":memory:");
  db.function("nvl", (a,b)=>a??b);
  db.exec(`CREATE TABLE famailink_vision_budget(budget_id PRIMARY KEY,month_utc,operations);
    INSERT INTO famailink_vision_budget VALUES(1,'2026-12',0);
    CREATE TABLE famailink_landmark_budget(budget_id PRIMARY KEY,month_utc,operations);
    INSERT INTO famailink_landmark_budget VALUES(1,'2026-12',899);
    CREATE TABLE famailink_vision_daily(person_id PRIMARY KEY,day_utc,attempts,extra_attempts DEFAULT 0,approved_by);
    CREATE TABLE famailink_app_access(person_id,app_role,is_enabled);
    CREATE TABLE user_access(person_id,is_enabled);
    INSERT INTO famailink_app_access VALUES('owner','ADMIN','TRUE'),('me','USER','TRUE');
    INSERT INTO user_access VALUES('owner','TRUE'),('me','TRUE')`);
  let queue=Promise.resolve();
  withConnection.mockImplementation(fn=>fn({
    async execute(sql,binds={}){
      if(sql.includes("FOR UPDATE WAIT 5")){
        const previous=queue;
        queue=new Promise(resolve=>{this.release=resolve});
        await previous;
        db.exec("BEGIN");
      }
      const stmt=db.prepare(sql.replace("FOR UPDATE WAIT 5",""));
      if(!sql.startsWith("SELECT"))return {rowsAffected:stmt.run(binds).changes};
      return {rows:stmt.all(binds).map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k.toUpperCase(),v])))};
    },
    commit(){db.exec("COMMIT");this.release()},
    rollback(){db.exec("ROLLBACK");this.release()},
  }));
});
afterEach(()=>{db.close();vi.useRealTimers();vi.unstubAllEnvs();vi.unstubAllGlobals()});

it("limits concurrent landmark requests, does not refund failed sends and rolls over independently",async()=>{
  expect(await Promise.all([reserveLandmark(),reserveLandmark()])).toEqual([true,false]);
  vi.stubEnv("FAMAILINK_GOOGLE_VISION_KEY","sample");
  vi.stubGlobal("fetch",vi.fn().mockRejectedValue(Error("timeout")));
  expect((await findLandmark(Buffer.from("sample"))).notice).toMatch(/limit/);
  expect(fetch).not.toHaveBeenCalled();
  vi.setSystemTime(new Date("2027-01-01T00:00Z"));
  await expect(findLandmark(Buffer.from("sample"))).rejects.toThrow("timeout");
  expect(db.prepare("select * from famailink_landmark_budget").get()).toMatchObject({operations:1,month_utc:"2027-01"});
  db.exec("delete from famailink_landmark_budget");
  await expect(findLandmark(Buffer.from("sample"))).rejects.toThrow("budget_unavailable");
  expect(fetch).toHaveBeenCalledOnce();
});

it("serializes competing requests and resets by UTC month",async()=>{
  vi.stubEnv("FAMAILINK_VISION_MONTHLY_LIMIT","4");
  expect(await Promise.all([reserveVision("me",3,true),reserveVision("other",3,true)])).toEqual(["ok","monthly"]);
  expect(await reserveVision("me",1,false)).toBe("ok");
  expect(await reserveVision("me",1,false)).toBe("monthly");
  expect(await visionUsage()).toMatchObject({used:4,members:[{attempts:1}]});
  vi.setSystemTime(new Date("2027-01-01T00:00Z"));
  expect(await visionUsage()).toMatchObject({used:0,members:[]});
  expect(await reserveVision("me",3,true)).toBe("ok");
  expect((await visionUsage()).used).toBe(3);
});
it("requires a live admin, allows one approval at the limit and expires it at midnight",async()=>{
  const approve=()=>approveVision("owner","me","2026-12-24",0);
  for(let i=0;i<24;i++)expect(await reserveVision("me",3,true)).toBe("ok");
  expect(await approve()).toBe(false);
  await reserveVision("me",3,true);
  expect(await reserveVision("me",3,true)).toBe("daily");
  expect(await approveVision("me","me","2026-12-24",0)).toBe(false);
  db.exec("UPDATE user_access SET is_enabled='FALSE' WHERE person_id='owner'");
  expect(await approve()).toBe(false);
  db.exec("UPDATE user_access SET is_enabled='TRUE' WHERE person_id='owner'");
  expect(await Promise.all([approve(),approve()])).toEqual([true,false]);
  expect(await reserveVision("me",3,true)).toBe("ok");
  expect(await visionUsage()).toMatchObject({used:78,members:[{attempts:26,extra:25}]});
  vi.setSystemTime(new Date("2026-12-25T00:00Z"));
  expect(await approve()).toBe(false);
  expect(await reserveVision("me",3,true)).toBe("ok");
  expect(await visionUsage()).toMatchObject({used:81,members:[{attempts:1,extra:0}]});
});
it("clamps configuration, fails closed and rolls back partial writes",async()=>{
  vi.stubEnv("FAMAILINK_VISION_MONTHLY_LIMIT","bad");
  expect(await reserveVision("me",3,true)).toBe("monthly");
  vi.stubEnv("FAMAILINK_VISION_MONTHLY_LIMIT","9000");
  expect(monthlyLimit()).toBe(4500);
  db.exec("CREATE TRIGGER failed BEFORE UPDATE ON famailink_vision_budget BEGIN SELECT RAISE(ABORT,'offline'); END;");
  await expect(reserveVision("me",3,true)).rejects.toThrow("offline");
  expect(await visionUsage()).toMatchObject({used:0,members:[]});
});
it("protects usage and approval, rejects stale grants and prevents caching",async()=>{
  const get=new Request("https://example.test/api/memories/usage");
  const put=new Request(get,{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({personId:"me",day:"2026-12-23",extra:0})});
  requireRouteSession.mockResolvedValueOnce({unauthorized:new Response(null,{status:401})});
  expect((await GET(get)).status).toBe(401);
  requireRouteSession.mockResolvedValue({session:{personId:"owner"}});
  canAdministerInvites.mockResolvedValue(false);
  expect((await GET(get)).status).toBe(403);
  expect((await PUT(put)).status).toBe(403);
  canAdministerInvites.mockResolvedValue(true);
  expect((await GET(get)).headers.get("cache-control")).toContain("no-store");
  expect((await PUT(put)).status).toBe(409);
});
