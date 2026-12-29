import {readFileSync} from "node:fs";
import { expect, it, vi } from "vitest";
import { fixtureDb } from "./sqlite-fixture.mjs";
import { withConnection } from "@/lib/oci/client";
import { readFamilyRules, saveFamilyRules, listAllShareDefaults } from "@/lib/access/store";
import { modelFromRows, changeRules, originalScopes, profilePayload, profileOverride } from "@/lib/access/family-rules";
import { buildSystemShareDefaults, buildSystemSubscriptionDefaults } from "@/lib/access/defaults";
import { relation } from "@/lib/access/relation";

vi.mock("@/lib/oci/client",()=>({withConnection:vi.fn()}));

it("keeps choices on one relationship as family switches change and after a reload",async()=>{
  const {db,connection}=fixtureDb();
  db.exec(readFileSync(new URL("../migrations/2026-12-28-navigation-baseline.sql",import.meta.url),"utf8"));
  db.exec(readFileSync(new URL("../migrations/2026-12-27-family-settings.sql",import.meta.url),"utf8").replaceAll(" BYTE","").replace("CHECK (choices IS JSON)",""));
  const conn={...connection,commit:async()=>{},rollback:async()=>{}};
  withConnection.mockImplementation(work=>work(conn));
  try {
    let state=await readFamilyRules("test");
    const save=async change=>{
      const next=changeRules(state.model,change);
      expect(await saveFamilyRules("test",state,next)).toBe(true);
      state=await readFamilyRules("test");
    };
    const category="grandparents";
    await save({category,rule:{...state.model.rules[category],updates:"maternal",sharing:"paternal",shareMedia:false}});
    expect((await listAllShareDefaults()).find(r=>r.relationshipCategory===category)).toMatchObject({lineageSelection:"paternal",conversationSide:"both",shareConversations:true});
    await save({field:"shareMedia",value:false});
    await save({field:"shareMedia",value:true});
    await save({field:"updates",value:false});
    expect(state.model.rules.grandparents).toMatchObject({shareMedia:false,updates:"maternal"});
    expect(state.model.rules.parents).toMatchObject({shareMedia:true,updates:"none"});
    await save({category,rule:null});
    expect(state.model.pins.grandparents).toBeUndefined();
    expect(state.model.rules.grandparents).toMatchObject({shareMedia:true,updates:"none"});
    const old=state;
    await save({category,rule:{...state.model.rules[category],sharing:"none"}});
    expect((await listAllShareDefaults()).find(r=>r.relationshipCategory===category)).toMatchObject({shareVitals:false,shareConversations:true,conversationSide:"both"});
    expect(await saveFamilyRules("test",old,old.model)).toBe(false);
    expect((await readFamilyRules("other")).model.base.updates).toBe(true);
  }finally{db.close();}
});
it("rejects invalid relationships and sides and preserves inherited individual scopes",()=>{
  const model=modelFromRows(buildSystemSubscriptionDefaults("t"),buildSystemShareDefaults("t"));
  expect(()=>changeRules(model,{category:"extended_family",rule:null})).toThrow();
  expect(()=>changeRules(model,{category:"spouse",rule:{...model.rules.spouse,updates:"maternal"}})).toThrow();
  const row={effect:"deny",shareVitals:null,shareMedia:null,shareStories:null,shareConversations:null};
  const reset=profilePayload(row,null);
  expect(reset.shareConversations).toBe(false);
  expect(profileOverride(reset)).toBe(false);
  expect(profilePayload(null,{...originalScopes(null),shareMedia:false})).toMatchObject({shareMedia:false,shareStories:null,shareVitals:null,shareConversations:null});
  expect(relation({gender:"male",relationships:[{category:"siblings_in_law"}]})).toBe("Brother-in-law");
});
