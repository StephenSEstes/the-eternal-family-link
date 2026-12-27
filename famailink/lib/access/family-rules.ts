import { EDITABLE_CATEGORIES, defaultInclusiveLineageSelectionForCategory as inclusive, isSideSpecificCategory } from "./defaults";
import type { DefaultLineageSelection as Side, ShareDefaultRule, SubscriptionDefaultRule, SharePersonException } from "./types";
import type { RelationshipCategory as Category } from "../model/relationships";

export const profileFields = ["shareVitals","shareMedia","shareStories"] as const;
export const fields = ["updates",...profileFields] as const;
export type Field = typeof fields[number];
export const labels = {updates:"Updates I receive",shareVitals:"Personal details",shareMedia:"Photos and videos",shareStories:"Stories"};
export type Family = Record<Field,boolean>;
export type Rule = Omit<Family,"updates"> & {updates:Side; sharing:Side};
export type Pins = Partial<Record<Category,(keyof Rule)[]>>;
export type Inheritance = {base:Family; pins:Pins; sides?:Partial<Record<Category,Side>>; conversations?:Partial<Record<Category,Side>>};
export type Model = Inheritance & {rules:Record<Category,Rule>};
export function inherited(base:Family,c:Category): Rule {
  return {...base,updates:base.updates?inclusive(c):"none",sharing:inclusive(c)};
}
const keys=[...fields,"sharing"] as const;
export function modelFromRows(subs:SubscriptionDefaultRule[],shares:ShareDefaultRule[],saved?:Inheritance):Model {
  const base=saved?.base ?? {updates:true,shareVitals:true,shareMedia:true,shareStories:true};
  const pins:Pins={};
  const rules={} as Model["rules"];
  for(const c of EDITABLE_CATEGORIES) {
    const sub=subs.find(r=>r.relationshipCategory===c);
    const share=shares.find(r=>r.relationshipCategory===c);
    if(!sub || !share) throw Error("Missing relationship rules");
    const {shareVitals,shareStories,shareMedia}=share;
    const expected=inherited(base,c);
    const rule:Rule={updates:sub.lineageSelection,sharing:share.lineageSelection,shareVitals,shareStories,shareMedia};
    // All scopes off is normalized to “none” by the legacy reader.
    if(saved?.sides?.[c] && !profileFields.some(f=>rule[f])) rule.sharing=saved.sides[c]!;
    rules[c]=rule;
    const marked=keys.filter(k=>saved?.pins[c]?.includes(k) || rule[k]!==expected[k]);
    if(marked.length) pins[c]=marked;
  }
  return {base,pins,rules};
}
export function changeRules(model:Model,change:{field?:Field;value?:boolean;category?:Category;rule?:Rule|null}) {
  const {base,pins,rules}=structuredClone(model);
  if(fields.includes(change.field!) && typeof change.value==="boolean"){
    const key=change.field!;
    base[key]=change.value;
    for(const c of EDITABLE_CATEGORIES) {
      if(pins[c]?.includes(key)) continue;
      if(key==="updates") rules[c].updates=base.updates?inclusive(c):"none";
      else if(rules[c].sharing!=="none") rules[c][key]=base[key];
    }
  } else {
    const c=change.category!;
    if(!EDITABLE_CATEGORIES.includes(c)) throw Error("Invalid relationship");
    const expected=inherited(base,c);
    const edit=change.rule===null?expected:change.rule;
    const sides=isSideSpecificCategory(c)?["both","maternal","paternal","none"]:["not_applicable","none"];
    if(!edit || !sides.includes(edit.sharing) || !sides.includes(edit.updates) || profileFields.some(f=>typeof edit[f]!=="boolean")) throw Error("Invalid rule");
    const {updates,sharing,shareMedia,shareStories,shareVitals}=edit;
    rules[c]={updates,sharing,shareMedia,shareStories,shareVitals};
    if(sharing==="none") for(const f of profileFields) rules[c][f]=false;
    const marked=keys.filter(k=>rules[c][k]!==expected[k] || (change.rule!==null && pins[c]?.includes(k) && model.rules[c][k]===rules[c][k]));
    if(marked.length) pins[c]=marked;
    else delete pins[c];
  }
  return {base,pins,rules};
}

export function profileOverride(row:SharePersonException|null) {
  return !!row && (row.shareConversations===null || profileFields.some(f=>row[f]!==null));
}
export function originalScopes(row:SharePersonException|null) {
  const all=!!row && row.shareConversations===null && profileFields.every(f=>row[f]===null);
  const value=all ? row.effect==="allow":null;
  return {shareVitals:row?.shareVitals??value,shareMedia:row?.shareMedia??value,shareStories:row?.shareStories??value,shareConversations:row?.shareConversations??value};
}
export function profilePayload(row:SharePersonException|null,profile:ReturnType<typeof originalScopes>|null) {
  const shareConversations=originalScopes(row).shareConversations;
  const values={shareVitals:profile?.shareVitals??null,shareStories:profile?.shareStories??null,shareMedia:profile?.shareMedia??null,shareConversations};
  if(Object.values(values).every(v=>v===null))return null;
  return {...values,effect:Object.values(values).some(Boolean)?"allow" as const:"deny" as const};
}
