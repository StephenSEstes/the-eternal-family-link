import type {LibraryPhoto} from "@/lib/media/photo-access.server";

export const activities=["birthday-photo","photo","birthdays","shared-birthday","connection","saved-story","reflect","quiz","explore"] as const;
export type Activity=typeof activities[number];
export type Selection={briefing?:import("./briefing").Briefing;order:Activity[];question?:string;ai:boolean};
export type Discovery=Selection & {
  photos:{title:string;name:string;date:string;url:string;full:string;birthday?:string;library?:LibraryPhoto}[];
};
export const activity=(value:unknown):value is Activity=>activities.some(kind=>kind===value);
export function activityKey(viewer:string){return "fl.home.actions."+encodeURIComponent(viewer);}
export function recentActions(viewer:string,add?:Activity):Activity[]{
  try{
    const key=activityKey(viewer);
    const items:unknown=JSON.parse(localStorage.getItem(key)||"[]");
    const saved=Array.isArray(items)?items.filter(activity).slice(-8):[];
    if(add)localStorage.setItem(key,JSON.stringify([...saved,add].slice(-8)));
    return saved;
  }catch{return [];}
}
