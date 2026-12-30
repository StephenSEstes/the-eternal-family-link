import { DatabaseSync } from "node:sqlite";
import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { refreshInbox } from "@/lib/home/inbox.server";
import { publishHomeItem, readHome, updateHomeSubscriptions } from "@/lib/home/store";
import { homeProfiles } from "@/lib/access/preview";
import { saveSubscriptionChanges } from "@/lib/access/store";
import { withConnection } from "@/lib/oci/client";
vi.mock("@/lib/oci/client",()=>({ withConnection:vi.fn() }));
vi.mock("@/lib/access/preview",()=>({ homeProfiles:vi.fn() }));
vi.mock("@/lib/access/store",()=>({ saveSubscriptionChanges:vi.fn() }));

let db;
const base = { groupId:"g", id:crypto.randomUUID(), kind:"event", date:"2027-01-12", time:"18:00", location:"Lake", title:"Dinner", text:"" };
const note = { ...base, kind:"announcement", title:"News", text:"Updated", id:crypto.randomUUID(), date:"", time:"", location:"" };
const read = (id="member") => readHome(id,"2027-01-01");
beforeEach(()=>{
  homeProfiles.mockResolvedValue([{id:"member",name:"Member",birthDate:"1995-01-01"}, {id:"alice",name:"A",canVitals:false,subscribed:true,defaultSubscribed:true,birthDate:"1950-01-12"}]);
  db=new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE people(person_id TEXT,display_name TEXT,first_name TEXT,last_name TEXT);
    CREATE TABLE famailink_calendar_items(item_id,author_id,thread_id,topic_id,updated_at);
    CREATE TABLE famailink_calendar_members(item_id,person_id,rsvp,remind_days);
    CREATE TABLE attributes(entity_type TEXT,entity_id TEXT,attribute_type TEXT,attribute_type_category TEXT);
    CREATE TABLE households(household_id TEXT,husband_person_id TEXT,wife_person_id TEXT,married_date TEXT);
    CREATE TABLE share_threads(thread_id TEXT, family_group_key TEXT,audience_type TEXT,thread_status TEXT,audience_label TEXT);
    CREATE TABLE share_thread_members(thread_id TEXT,person_id TEXT,is_active TEXT,group_display_name TEXT);
    CREATE TABLE famailink_home_items(item_id TEXT PRIMARY KEY,thread_id TEXT,author_person_id TEXT,item_kind TEXT,
      title TEXT,body_text TEXT,event_day TEXT,event_time TEXT,location_label TEXT,created_at TEXT);
    CREATE TABLE famailink_announcement_recipients(item_id TEXT,person_id TEXT, PRIMARY KEY(item_id,person_id));
    ALTER TABLE famailink_home_items ADD COLUMN audience_type TEXT DEFAULT 'group';
    CREATE TABLE famailink_welcome(person_id TEXT PRIMARY KEY);
    CREATE TABLE famailink_app_access(person_id TEXT,is_enabled TEXT);
    CREATE TABLE user_access(person_id TEXT,is_enabled TEXT);
    CREATE TABLE famailink_person_blocks(blocker_person_id TEXT,blocked_person_id TEXT);
    INSERT INTO people VALUES ('author','Rose',NULL,NULL);
    INSERT INTO share_threads VALUES ('g','famailink-person','person_group','active','Family');
    INSERT INTO share_thread_members VALUES ('g','author','TRUE',NULL),('g','member','TRUE','My family');`);
  db.exec(`ALTER TABLE share_thread_members ADD COLUMN muted_until TEXT;
    CREATE TABLE share_conversations(thread_id,conversation_id,title,conversation_kind,conversation_status);
    CREATE TABLE share_branch_replies(comment_id,conversation_id);
    CREATE TABLE share_conversation_members(thread_id,conversation_id,person_id,is_active,last_read_at);
    CREATE TABLE media_assets(media_id TEXT,file_id TEXT,media_kind TEXT,thumbnail_object_key TEXT,
      original_object_key TEXT,photo_date TEXT,created_at TEXT);
    CREATE TABLE share_posts(thread_id,conversation_id,post_id,author_person_id,author_display_name,created_at,post_status,file_id,family_group_key);
    CREATE TABLE share_post_comments(thread_id,post_id,author_person_id,author_display_name,created_at,comment_status,comment_id);`);
  db.function("nvl",(x,y)=>x??y);
  withConnection.mockImplementation(fn=>fn({execute:async(sql,binds)=>{
    const stmt=db.prepare(sql);
    if(sql.startsWith("INSERT")) {
      try{return {rowsAffected:stmt.run(binds).changes};}
      catch(e){ if(e.errcode===1555)throw {errorNum:1};throw e; }
    }
    return {rows:stmt.all(binds).map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k.toUpperCase(),v])))};
  }}));
});
afterEach(()=>db.close());
it("only flags Home for enrolled viewers",async()=>{
  db.exec("INSERT INTO famailink_welcome VALUES ('member')");
  expect((await read()).welcome).toBe(true);
  expect((await read("alice")).welcome).toBeUndefined();
});
it("returns one exact destination per unread topic and honors live restrictions without duplicating dates", async()=>{
  db.exec(`INSERT INTO share_conversations VALUES ('g','album','Photo','topic','active'),('g','dm','Dinner','direct','active');
    INSERT INTO share_conversation_members VALUES ('g','album','member','TRUE','2026'),('g','dm','member','TRUE',NULL);
    INSERT INTO share_posts(thread_id,conversation_id,post_id,author_person_id,author_display_name,created_at)
      VALUES ('g','album','p','author','Rose','2027'),('g','dm','d','author','Rose','2026'),
      ('g','album','old','author','Rose','2025'),('g','album','self','member','Me','2028');
    INSERT INTO share_post_comments VALUES ('g','old','author','Rose','2028','active','r1'),('g','p','author','Rose','2028','deleted','r2');
    INSERT INTO famailink_home_items(item_id,thread_id,item_kind,event_day) VALUES ('e','g','event','2027-01-14');`);
  const home=await read();
  expect(home.items).toHaveLength(1);
  expect(home.inbox).toMatchObject({unread:3,chats:[{direct:true,topic:"dm",count:1},{direct:false,topic:"album",count:2}]});
  db.exec("UPDATE share_thread_members SET muted_until='9999'");
  expect((await read()).inbox).toEqual({unread:3,chats:[]});
  db.exec("UPDATE share_thread_members SET muted_until=NULL; INSERT INTO famailink_person_blocks VALUES ('member','author')");
  expect((await read()).inbox.chats).toEqual([]);
  db.exec("DELETE FROM famailink_person_blocks; UPDATE share_conversation_members SET is_active='FALSE' WHERE conversation_id='dm'; UPDATE share_posts SET post_status='deleted' WHERE post_id='old'");
  expect((await read()).inbox.unread).toBe(1);
  db.exec("UPDATE share_thread_members SET is_active='FALSE' WHERE person_id='member'");
  expect((await read()).inbox).toEqual({unread:0,chats:[]});
});
it("matches only eligible unread attachments on first load and refresh, with no inflated counts",async()=>{
  db.exec(`INSERT INTO share_conversations VALUES ('g','group','Family','topic','active'),('g','dm','Private','direct','active');
    INSERT INTO share_conversation_members VALUES ('g','group','member','TRUE','2026'),('g','dm','member','TRUE',NULL);
    INSERT INTO media_assets VALUES ('a','one','image','thumb one','full',NULL,NULL),
      ('b','two','image',NULL,'full two',NULL,NULL),('c','vid','video','video','video',NULL,NULL);
    INSERT INTO share_posts VALUES
      ('g','group','old','author','A','2025','active','one','famailink-person'),
      ('g','group','p','author','A','2027','active','two','famailink-person'),
      ('g','group','other','blocked','B','2028','active','one','famailink-person'),
      ('g','group','new','author','A','2029','active',NULL,'famailink-person'),
      ('g','dm','direct','author','A','2027','active','one','famailink-person'),
      ('g','dm','deleted','author','A','2028','deleted','two','famailink-person'),
      ('g','dm','self','member','Me','2029','active','two','famailink-person'),
      ('g','dm','video','author','A','2030','active','vid','famailink-person');
    INSERT INTO famailink_person_blocks VALUES ('blocked','member');`);
  const fresh=await refreshInbox("member");
  expect(fresh).toEqual((await read()).inbox);
  expect(fresh).toMatchObject({unread:5,chats:[
    {direct:true,count:2,photo:"/api/media/object?key=thumb%20one"},
    {direct:false,count:3,photo:"/api/media/object?key=full%20two"}
  ]});
  db.exec("UPDATE share_conversation_members SET last_read_at='2027'");
  expect((await read()).inbox.chats.map(c=>c.photo)).toEqual([undefined,undefined]);
  db.exec("UPDATE share_conversation_members SET last_read_at=NULL,is_active='FALSE'");
  expect((await refreshInbox("member")).chats).toEqual([]);
});
it("batches calendar facts while enforcing Vitals grants and omitting private details", async () => {
  const profiles = ["a","b"].map(id => ({ id, name: id, canVitals: true, subscribed: true }));
  homeProfiles.mockResolvedValue(profiles);
  db.exec(`INSERT INTO households VALUES ('h','a','b','1990-01-15');
    INSERT INTO attributes VALUES ('person','b','death',NULL);`);
  const result = await read();
  expect(result.milestones).toMatchObject([{kind:"anniversary", info:"Wedding anniversary"}]);
  expect(JSON.stringify(result)).not.toContain("1990");
  expect(withConnection).toHaveBeenCalledTimes(3); // Calendar inputs, groups and personal announcements
  profiles[1].canVitals = false;
  expect((await read()).milestones).toEqual([]);
});
it("prefers the canonical headshot, excludes conversation images and respects separate media grants",async()=>{
  const relative={id:"alice",name:"Alice",birthDate:"1980-01-02",subscribed:true,canVitals:true,canMedia:true,
    connection:[{name:"Alice",relationship:"mother"}]};
  homeProfiles.mockResolvedValue([relative]);
  db.exec(`ALTER TABLE people ADD COLUMN photo_file_id TEXT;
    INSERT INTO people(person_id,photo_file_id) VALUES ('alice','portrait');
    CREATE TABLE media_links(media_id TEXT,entity_id TEXT,entity_type TEXT,usage_type TEXT);
    INSERT INTO media_assets VALUES
      ('1','portrait','image','head shot','full','2019',NULL),
      ('2','family','image',NULL,'family','2020',NULL),
      ('3','group','image','group','private','2021',NULL),
      ('4','orphan','image','orphan','efl-media/famailink/share/file','2022',NULL),
      ('5','movie','video','film','clip','2023',NULL);
    INSERT INTO media_links SELECT media_id,'alice','person','photo' FROM media_assets;
    INSERT INTO share_posts(file_id,family_group_key) VALUES ('group','famailink-person');`);
  const result=await read();
  expect(result.milestones[0]).toMatchObject({connection:relative.connection,photo:{headshot:true,url:"/api/media/object?key=head%20shot"}});
  expect(JSON.stringify(result.people)).not.toMatch(/connection|photo|canMedia/);
  db.exec("UPDATE people SET photo_file_id=NULL");
  expect((await read()).milestones[0].photo).toEqual({headshot:false,url:"/api/media/object?key=family"});
  relative.canMedia=false;
  expect((await read()).milestones[0].photo).toBeUndefined();
  relative.canMedia=true;
  relative.canVitals=false;
  expect((await read()).milestones).toEqual([]);
});
it("offers only enabled, eligible direct recipients, independently of group access",async()=>{
  const person={id:"author",name:"Rose",birthDate:"1995-01-12",subscribed:true,canVitals:true,inShareDirectory:true};
  homeProfiles.mockResolvedValue([person]);
  await publishHomeItem("author",base);
  const targets=async(viewer)=>{
    const result=await read(viewer);
    return [result.milestones[0]?.directRecipientId,result.items[0].directRecipientId];
  };
  expect(await targets()).toEqual([undefined,undefined]);
  db.exec("INSERT INTO user_access VALUES ('author','TRUE'); INSERT INTO famailink_app_access VALUES ('author','TRUE')");
  expect(await targets()).toEqual(["author","author"]);
  expect(await targets("author")).toEqual([undefined,undefined]);
  db.exec("INSERT INTO attributes VALUES ('person','author','death',NULL)");
  expect(await targets()).toEqual([undefined,undefined]);
  db.exec("DELETE FROM attributes");
  person.inShareDirectory=false;
  expect(await targets()).toEqual([undefined,undefined]);
  homeProfiles.mockResolvedValue([]);
  expect(await targets()).toEqual([undefined,undefined]);
});
it("returns only authorized groups and posts, without raw private dates",async()=>{
  expect((await read()).groups).toEqual([{id:"g",name:"My family",size:2}]);
  expect(await publishHomeItem("author",base)).toBe(true);
  expect(await publishHomeItem("author",note)).toBe(false);
  db.prepare("INSERT INTO famailink_home_items (item_id,thread_id,author_person_id,item_kind,title,body_text,created_at) VALUES (?, 'g','author','announcement','News','Updated','2026-12-20')").run(note.id);
  const result=await read();
  expect(result.items).toHaveLength(2);
  expect(result.items.find(i=>i.kind==="announcement")).toMatchObject({title:"News",author:"Rose",text:"Updated"});
  expect(JSON.stringify(result)).not.toMatch(/1950|birthDate|canVitals/);
  expect((await readHome("member","2027-01-13")).items.map(i=>i.title)).toEqual(["News"]);
  expect((await read("stranger")).items).toEqual([]);
  expect(await publishHomeItem("stranger",{...note,id:crypto.randomUUID()})).toBe(false);
});
it.each(["UPDATE share_thread_members SET is_active='FALSE' WHERE person_id='member'",
 "UPDATE share_threads SET thread_status='archived'", "UPDATE share_threads SET family_group_key='legacy'",
 "UPDATE share_threads SET audience_type='other'"])("revokes both reads and writes on %s",async(sql)=>{
  db.prepare("INSERT INTO famailink_home_items (item_id,thread_id,author_person_id,item_kind,title,body_text,created_at) VALUES (?, 'g','author','announcement','News','Updated','2026-12-20')").run(note.id);
  db.exec(sql);
  expect(await read()).toMatchObject({items:[],groups:[]});
  expect(await publishHomeItem("member",base)).toBe(false);
});
it("confirms identical retries only for the original member",async()=>{
  expect(await publishHomeItem("author",base)).toBe(true);
  expect(await publishHomeItem("author",base)).toBe(true);
  expect(await publishHomeItem("member",base)).toBe(false);
  expect(await publishHomeItem("author",{...base,title:"different"})).toBe(false);
  expect((await read()).items).toHaveLength(1);
});
it("updates just the requested person's subscription and restores defaults without touching sharing",async()=>{
  const change=subscribed=>updateHomeSubscriptions("member",[{id:"alice",subscribed}]);
  expect(await change(false)).toBe(true);
  expect(saveSubscriptionChanges).toHaveBeenCalledWith("member",[{targetPersonId:"alice",effect:"deny"}]);
  await change(true);
  expect(saveSubscriptionChanges).toHaveBeenLastCalledWith("member",[{targetPersonId:"alice",effect:null}]);
  for(const id of ["member","outsider","alice"])expect(await updateHomeSubscriptions("member",[{id:"alice",subscribed:true},{id,subscribed:true}])).toBe(false);
  expect(saveSubscriptionChanges).toHaveBeenCalledTimes(2);
});

it("rolls back every changed subscription if the second update fails", async () => {
  const store = await vi.importActual("@/lib/access/store");
  const transaction = {
    execute: vi.fn(async (_sql, binds) => {
      if (binds.targetPersonId === "second") throw new Error("interrupted");
    }),
    commit: vi.fn(), rollback: vi.fn(),
  };
  withConnection.mockImplementationOnce(fn => fn(transaction));
  const changes = [{ targetPersonId: "first", effect: "allow" }, { targetPersonId: "second", effect: null }];
  await expect(store.saveSubscriptionChanges("member", changes)).rejects.toThrow("interrupted");
  expect(transaction.execute).toHaveBeenCalledTimes(3);
  for (const [, binds, options] of transaction.execute.mock.calls) {
    expect(options.autoCommit).toBe(false);
    expect(binds.viewerPersonId).toBe("member");
  }
  expect(transaction.commit).not.toHaveBeenCalled();
  expect(transaction.rollback).toHaveBeenCalledTimes(1);
});
