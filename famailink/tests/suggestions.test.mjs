import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/suggestions/route";
import { withConnection } from "@/lib/oci/client";
import { requireRouteSession } from "@/lib/auth/guards";

vi.mock("next/server", () => ({ NextResponse: Response }));
vi.mock("@/lib/auth/guards", () => ({ requireRouteSession: vi.fn() }));
vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));

let db;
const as = personId => requireRouteSession.mockResolvedValue({ session: { personId } });
const draft = { id: crypto.randomUUID(), kind: "idea", message: "  Meal planning  " };
const get = (query="") => GET({method:"GET",nextUrl:new URL("https://example.test/api/suggestions"+query)});
const send = (data=draft, type="application/json") => POST(new Request("https://example.test/api/suggestions", {
  method:"POST", body:JSON.stringify(data), headers:{"Content-Type":type},
}));

beforeEach(()=>{
  as("ava");
  db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE people(person_id TEXT PRIMARY KEY,display_name TEXT,first_name TEXT,last_name TEXT);
    CREATE TABLE famailink_app_access(person_id TEXT PRIMARY KEY,app_role TEXT,is_enabled TEXT);
    CREATE TABLE user_access(person_id TEXT,is_enabled TEXT);
    INSERT INTO people VALUES ('ava','Ava',NULL,NULL),('ben',NULL,'Ben','Jones'),('admin','Admin',NULL,NULL);
    INSERT INTO famailink_app_access VALUES ('ava','USER','TRUE'),('ben','USER','TRUE'),('admin','ADMIN','TRUE');
    INSERT INTO user_access SELECT person_id,'TRUE' FROM people;`);
  db.exec(readFileSync(new URL("../migrations/2026-12-23-suggestions.sql",import.meta.url),"utf8")
    .replace("1000 CHAR","1000"));
  withConnection.mockImplementation(fn=>fn({execute:async(sql,params)=>{
    const stmt=db.prepare(sql.replace("FETCH FIRST 21 ROWS ONLY","LIMIT 21").replaceAll("NVL(","IFNULL("));
    if(sql.startsWith("INSERT")) {
      try { return {rowsAffected:stmt.run(params).changes}; }
      catch(error) { if(error.errcode===1555) throw {errorNum:1}; throw error; }
    }
    return {rows:stmt.all(params).map(row=>Object.fromEntries(
      Object.entries(row).map(([key,value])=>[key.toUpperCase(),value])))};
  }}));
});
afterEach(()=>db.close());

it("checks login before storage and rejects invalid categories, text, formats and cursors",async()=>{
  requireRouteSession.mockResolvedValue({unauthorized:new Response(null,{status:401})});
  expect((await get()).status).toBe(401);
  expect((await send()).status).toBe(401);
  as("ava");
  for(const invalid of [{message:"   "},{kind:"announcement"},{message:"a".repeat(1001)},{id:"x"},{message:3}]) {
    expect((await send({...draft,...invalid})).status).toBe(400);
  }
  expect((await send(draft,"text/plain")).status).toBe(415);
  expect((await get("?before=bad")).status).toBe(400);
  expect(withConnection).not.toHaveBeenCalled();
});

it("derives identity and audience from the session and grants, including after demotion",async()=>{
  expect((await send({...draft,author:"ben",admin:true})).status).toBe(201);
  const result=await get();
  expect(result.headers.get("cache-control")).toBe("private, no-store");
  expect(await result.json()).toMatchObject({admin:false,items:[{author:"Ava",message:"Meal planning"}]});
  as("ben");
  expect(await (await get("?admin=true&viewer=ava")).json()).toEqual({admin:false,items:[],next:null});
  await send({...draft,kind:"improvement",id:crypto.randomUUID(),message:"Bigger type"});
  as("admin");
  const all=await (await get()).json();
  expect(all.admin).toBe(true);
  expect(all.items.map(i=>i.author).sort()).toEqual(["Ava","Ben Jones"]);
  db.exec("UPDATE famailink_app_access SET app_role='USER' WHERE person_id='admin'");
  expect(await (await get()).json()).toEqual({admin:false,items:[],next:null});
});

it("blocks disabled local and app accounts at the data statements",async()=>{
  db.exec("UPDATE user_access SET is_enabled='FALSE' WHERE person_id='admin'; UPDATE famailink_app_access SET is_enabled='FALSE' WHERE person_id='ava'");
  for(const actor of ["admin","ava","unknown"]) {
    as(actor);
    expect((await get()).status).toBe(403);
    expect((await send()).status).toBe(403);
  }
});

it("accepts retries only for identical content by the original author",async()=>{
  expect((await send()).status).toBe(201);
  expect((await send()).status).toBe(200);
  expect((await send({...draft,message:"Different"})).status).toBe(409);
  as("ben");
  expect((await send()).status).toBe(409);
  as("admin");
  expect((await (await get()).json()).items).toHaveLength(1);
});

it("pages through submissions with the same timestamp without duplicates or omissions",async()=>{
  for(let i=0;i<22;i++) await send({...draft,id:crypto.randomUUID()});
  db.exec("UPDATE famailink_suggestions SET created_at='2026-12-23T01:02:03.123Z'");
  const first=await (await get()).json();
  expect(first.items).toHaveLength(20);
  const second=await (await get("?before="+encodeURIComponent(first.next))).json();
  expect(second.next).toBeNull();
  expect(new Set([...first.items,...second.items].map(item=>item.id)).size).toBe(22);
});
