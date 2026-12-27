import { RELATIONSHIP_LABELS } from "@/lib/model/relationships";
import type { AccessCatalogPerson } from "@/lib/access/types";

export type Person={personId:string;displayName:string;relation:string;blocked?:boolean};
const relatives: Record<string,string[]> = {
  parents:["Father","Mother"],siblings:["Brother","Sister"],children:["Son","Daughter"],
  grandparents:["Grandfather","Grandmother"],grandchildren:["Grandson","Granddaughter"],
  aunts_uncles:["Uncle","Aunt"],nieces_nephews:["Nephew","Niece"],spouse:["Husband","Wife"]
};
export function relation(person:AccessCatalogPerson) {
  return person.relationships.map(({category})=>{
    const pair=relatives[category.replace("_in_law","")];
    const specific=pair?.[person.gender==="male"?0:person.gender==="female"?1:-1];
    return specific?specific+(category.endsWith("_in_law")?"-in-law":""):RELATIONSHIP_LABELS[category];
  }).join(", ") || "Relative";
}
