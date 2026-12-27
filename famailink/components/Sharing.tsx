"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { RelativeSearch, type Person } from "./RelativeSearch";
import { request, Sheet } from "./SettingsControls";
import { relation } from "@/lib/access/relation";
import { fields, profileFields, labels, originalScopes, profileOverride, profilePayload, type Rule, type Model } from "@/lib/access/family-rules";
import { EDITABLE_CATEGORIES, isSideSpecificCategory } from "@/lib/access/defaults";
import { RELATIONSHIP_LABELS as names, type RelationshipCategory as Category } from "@/lib/model/relationships";
import type { AccessCatalogPerson, SharePersonException, SubscriptionPersonException, DefaultLineageSelection as Side } from "@/lib/access/types";

const generations: [string,Category[]][]=[
  ["Grandparents",["grandparents","grandparents_in_law"]],
  ["Parents’ generation",["aunts_uncles","parents","parents_in_law"]],
  ["Your generation",["cousins","siblings","spouse","siblings_in_law"]],
  ["Children’s generation",["children","children_in_law","nieces_nephews","nieces_nephews_in_law"]],
  ["Grandchildren",["grandchildren","cousins_children"]]
];
const sideNames={none:"Off",both:"Both sides",paternal:"Paternal",maternal:"Maternal",not_applicable:"On"};
const rulesPath="/api/access/family-rules";
const personPath="/api/access/person-settings";
type Profile=Pick<Rule,typeof profileFields[number]>;
type Personal={
  shareException:SharePersonException|null; subscriptionException:SubscriptionPersonException|null;
  sharingDefaults:Profile;subscriptionRow:{isSubscribed:boolean};
};
type Data={model:Model;version:string;people:(Person & AccessCatalogPerson)[];exceptions:Set<string>};
async function read():Promise<Data>{
  const [rules,catalog,blocks,subscriptions,shares]=await Promise.all([rulesPath,"/api/access/catalog","/api/access/blocks",
    "/api/access/subscription/exceptions/people","/api/access/sharing/exceptions/people"].map(path=>request(path)));
  const blocked=new Set(blocks.people.map((p:Person)=>p.personId));
  const exceptions=new Set<string>([...subscriptions.rows,...shares.rows.filter(profileOverride)].map(r=>r.targetPersonId));
  const people=catalog.people.filter((p:Person)=>p.personId!==catalog.viewerPersonId)
    .map((p:AccessCatalogPerson)=>({...p,relation:relation(p),blocked:blocked.has(p.personId)}));
  return {...rules,people,exceptions};
}
function describe(profile:Profile) {
  const on=profileFields.filter(f=>profile[f]);
  return on.length===3?"All 3":on.map(f=>labels[f]).join(", ") || "None";
}
function profileFor(s:Personal) {
  const stored=originalScopes(s.shareException);
  const profile={...s.sharingDefaults};
  for(const f of profileFields) profile[f]=stored[f]??s.sharingDefaults[f];
  return profile;
}
function Note(){
  return <p className="fl-note">In <strong>Share</strong>, conversation members can still see what you post, including photos and videos.</p>;
}
function Checks({profile,set}:{profile:Profile;set:(value:Profile)=>void}) {
  return <div>{profileFields.map(f=><label key={f} className="fl-check">
    <input type="checkbox" checked={profile[f]} onChange={e=>set({...profile,[f]:e.target.checked})}/>{labels[f]}
  </label>)}</div>;
}
function PersonEditor({state,save}:{state:Personal;save:(payload:object)=>void}){
  const row=state.shareException;
  const initial=originalScopes(row);
  const [updates,setUpdates]=useState(state.subscriptionException?.effect??"");
  const [custom,setCustom]=useState(profileOverride(row));
  const [profile,setProfile]=useState(()=>profileFor(state));
  function submit(){
    const before=profileFor(state);
    const patch={...initial};
    for(const f of profileFields) if(before[f]!==profile[f])patch[f]=profile[f];
    const payload:{subscriptionException?:object|null;shareException?:object|null}={};
    if(updates!==(state.subscriptionException?.effect??""))payload.subscriptionException=updates?{effect:updates}:null;
    if(!custom && profileOverride(row)) payload.shareException=profilePayload(row,null);
    if(custom && profileFields.some(f=>before[f]!==profile[f]))payload.shareException=profilePayload(row,patch);
    save(payload);
  }
  return <>
    <label className="field">Updates I receive
      <select className="input" value={updates} onChange={e=>setUpdates(e.target.value)}>
        <option value="">Use relationship defaults</option><option value="allow">On</option><option value="deny">Off</option>
      </select>
    </label>
    <label className="field">What I share on my profile
      <select className="input" value={custom?"custom":""} onChange={e=>setCustom(!!e.target.value)}>
        <option value="">Use relationship defaults</option><option value="custom">Custom</option>
      </select>
    </label>
    {custom?<Checks profile={profile} set={setProfile}/>:<p>{describe(state.sharingDefaults)}</p>}
    <Note/>
    <button className="primary-button" onClick={submit}>Save preferences</button>
  </>;
}
function RuleEditor({category,model,save}:{category:Category;model:Model;save:(rule:Rule|null)=>void}){
  const [rule,set]=useState(model.rules[category]);
  const sides:Side[]=isSideSpecificCategory(category)?["both","maternal","paternal","none"]:["not_applicable","none"];
  return <>
    {(["updates","sharing"] as const).map(key=><label key={key} className="field">{key==="updates"?"Updates I receive":"Who can see my profile"}
      <select className="input" value={rule[key]} onChange={e=>{
        const value=e.target.value as Side;
        set({...rule,[key]:value});
      }}>{sides.map(side=><option key={side} value={side}>{sideNames[side]}</option>)}</select>
    </label>)}
    {rule.sharing!=="none" && <Checks profile={rule} set={p=>set({...rule,...p})}/>}
    <Note/>
    <div className="fl-actions">
      {model.pins[category] && <button className="secondary-button" onClick={()=>save(null)}>Use family defaults</button>}
      <button className="primary-button" onClick={()=>save(rule)}>Save defaults</button>
    </div>
  </>;
}
export function Sharing({view}:{view:"family"|"review"|"rules"|"table"}){
  const [data,setData]=useState<Data>();
  const [reload,setReload]=useState(0);
  const [status,message]=useState("");
  const [error,fail]=useState("");
  const [busy,pending]=useState(false);
  const [adding,add]=useState(false);
  const [kind,type]=useState("person");
  const [group,chooseGroup]=useState<Category|"">("");
  const [category,editGroup]=useState<Category>();
  const [person,select]=useState<Person|null>(null);
  const [editing,edit]=useState(false);
  const [state,details]=useState<Personal>();
  const [retry,retryPerson]=useState(0);
  useEffect(()=>{
    let active=true;
    read().then(d=>{if(active)setData(d);}).catch(()=>{if(active)fail("Couldn’t load preferences.");});
    return ()=>{active=false;};
  },[reload]);
  useEffect(()=>{
    if(!person || person.blocked || adding)return;
    let active=true;
    request(personPath+"?targetPersonId="+encodeURIComponent(person.personId)).then(result=>{
      if(active)details(result);
    }).catch(()=>{if(active)fail("Couldn’t load preferences for this person.");});
    return ()=>{active=false;};
  },[person,retry,adding]);
  function choose(p:Person|null){select(p);details(undefined);fail("");message("");}
  function close(){
    if(view!=="review")choose(null);
    add(false);edit(false);editGroup(undefined);chooseGroup("");type("person");fail("");
  }
  async function save(change:object,individual=false){
    if(!data || busy)return;
    if(individual && !Object.keys(change).length){close();return;}
    pending(true);fail("");message("");
    try{
      const result=individual?await request(personPath,{targetPersonId:person!.personId,...change})
        :await request(rulesPath,{version:data.version,change});
      if(individual)details(result.state);
      close();
      message(result.refreshed===false?"Choices saved. Refresh diagnostics in Full Preferences.":"Preferences saved.");
      try{setData(await read());}catch{setData(undefined);fail("Saved, but couldn’t refresh the list.");}
    } catch(err){fail(err instanceof Error?err.message:"Couldn’t save. Try again.");}
    finally{pending(false);}
  }
  if(!data)return error?<p role="alert">{error} <button className="secondary-button" onClick={()=>{fail("");setReload(reload+1);}}>Retry</button></p>:<p role="status">Loading preferences…</p>;
  const {model,people,exceptions}=data;
  const groups=EDITABLE_CATEGORIES.filter(c=>model.pins[c]);
  const individual=people.filter(p=>exceptions.has(p.personId));
  const modal=adding||editing||!!category;
  const feedback=<>{busy && <p role="status">Saving preferences…</p>}{error && <p role="alert">{error} {person && !state && <button onClick={()=>{fail("");retryPerson(retry+1);}}>Retry</button>}</p>}</>;
  const groupButton=(c:Category)=>{
    const rule=model.rules[c];
    const count=individual.filter(p=>p.relationships.some(h=>h.category===c)).length;
    return <button className="fl-rule" key={c} onClick={()=>{message("");editGroup(c);}}>
      <strong>{names[c]}</strong><span>Updates · {sideNames[rule.updates]}</span>
      <span>Profile · {rule.sharing==="none"?"None":describe(rule)}{["maternal","paternal"].includes(rule.sharing)?" · "+sideNames[rule.sharing]:""}</span>
      {!!count && <small>{count} individual {count===1?"exception":"exceptions"}</small>}
    </button>;
  };
  const grouped=person && people.find(p=>p.personId===person.personId)?.relationships.filter(h=>model.pins[h.category]);
  const source=(updates:boolean)=>grouped?.filter(h=>model.pins[h.category]?.some(k=>(k==="updates")===updates)).map(h=>names[h.category]).join(", ") || "Family default";
  return <>
    {!modal && feedback}
    {status && <p role="status">{status}</p>}
    <fieldset disabled={busy} className="fl-stack">
    {view==="review" && <>
      <RelativeSearch label="Choose a relative" people={people} choose={choose}/>
      {person && <div className="fl-card">
        <h2>{person.displayName}</h2><small>{person.relation}</small>
        {person.blocked?<p>Blocked. <Link href="/administration?section=blocked">Manage blocked people</Link></p>:state?<>
          <p><strong>Updates I receive · {state.subscriptionRow.isSubscribed?"On":"Off"}</strong><br/>{state.subscriptionException?"Individual choice":source(true)}</p>
          <p><strong>Profile · {describe(profileFor(state))}</strong><br/>{profileOverride(state.shareException)?"Individual choice":source(false)}</p>
          <Note/>
          <button className="primary-button" onClick={()=>edit(true)}>Edit preferences for {person.displayName}</button>
        </>:!error && <p role="status">Loading…</p>}
      </div>}
    </>}
    {view==="family" && <>
      <div className="fl-card"><h2>Family defaults</h2>
        <p>Updates include birthdays, anniversaries and announcements on Home. Choose what relatives can see on your profile below.</p>
        {fields.map(f=><label className="fl-line" key={f}>{labels[f]}
          <input type="checkbox" role="switch" checked={model.base[f]} onChange={e=>save({field:f,value:e.target.checked})}/>
        </label>)}
        <small>These defaults cover the relationships in Rules Tree. More distant relatives can be managed individually. Names, gender and relationships stay visible.</small>
        <Note/>
      </div>
      <div className="fl-line"><h2>Exceptions</h2><button className="primary-button" onClick={()=>{message("");add(true);}}>Add exception</button></div>
      {!groups.length && !individual.length && <p>No exceptions yet.</p>}
      {groups.map(groupButton)}
    </>}
    {view==="rules" && <>
      <p className="fl-note">{groups.length?groups.length+" customized relationships.":"All relationships have the same defaults."} All 3 means personal details, photos and videos, and stories.</p>
      {generations.map(([name,list])=><div key={name}><h2>{name}</h2><div className="fl-grid">{list.map(groupButton)}</div></div>)}
    </>}
    {view==="table" && <div className="fl-table"><table className="prefs-table"><thead><tr><th>Relationship</th><th>Updates</th><th>Profile</th></tr></thead>
      <tbody>{EDITABLE_CATEGORIES.map(c=><tr key={c}><td><button className="secondary-button" onClick={()=>editGroup(c)}>{names[c]}</button></td><td>{sideNames[model.rules[c].updates]}</td><td>{sideNames[model.rules[c].sharing]} · {describe(model.rules[c])}</td></tr>)}</tbody></table>
      <h2>Individual exceptions</h2>{!individual.length && <p>No exceptions yet.</p>}</div>}
    {(view==="family" || view==="table") && individual.map(p=><button className="fl-option" key={p.personId} disabled={p.blocked} onClick={()=>{choose(p);edit(true);}}>
      <strong>{p.displayName}</strong><small>{p.relation}{p.blocked?" · Blocked":""}</small></button>)}
    </fieldset>
    {adding && <Sheet title="Add exception" busy={busy} close={close}>
      <label className="field">Exception type<select className="input" value={kind} onChange={e=>{type(e.target.value);choose(null);chooseGroup("");}}>
        <option value="person">Individual relative</option><option value="group">Relationship group</option></select></label>
      {kind==="person"?<RelativeSearch people={people.filter(p=>!p.blocked)} label="Choose a relative" choose={choose}/>:
        <label className="field">Relationship group<select className="input" value={group} onChange={e=>chooseGroup(e.target.value as Category)}>
          <option value="">Choose a relationship</option>{EDITABLE_CATEGORIES.map(c=><option key={c} value={c}>{names[c]}</option>)}</select></label>}
      {person && <small>{person.displayName} · {person.relation}</small>}
      <div className="fl-actions"><button className="secondary-button" onClick={close}>Cancel</button>
        <button className="primary-button" disabled={!group&&!person} onClick={()=>{add(false);if(group)editGroup(group);else edit(true);}}>Continue</button></div>
    </Sheet>}
    {category && <Sheet title={names[category]} close={close} busy={busy}>
      <RuleEditor category={category} model={model} save={rule=>save({category,rule})}/>{feedback}
    </Sheet>}
    {editing && person && <Sheet title={person.displayName} close={close} busy={busy}>
      <small>{person.relation}</small>
      {state?<PersonEditor state={state} save={payload=>save(payload,true)}/>:!error && <p role="status">Loading preferences…</p>}{feedback}
    </Sheet>}
  </>;
}
