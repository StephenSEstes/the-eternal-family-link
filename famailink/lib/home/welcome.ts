export const aiNoticeVersion="openai-retention-v1";
export const interests = ["Projects","Learning","Family time","Outdoors","Travel","Cooking","Books & music","Games & puzzles","Family stories","Gaming","Playing sports","Fishing","Crafting","Skiing"];
export const goals = ["Remember birthdays","Explore the family tree","Talk privately","Save photos","Catch up","Reconnect","Save a story","Plan time together","Find common interests","Just exploring"];
export const homeNotice="home-categories-v1";
export type Answers = { homeAI?:string; interests:string[]; work:string; goals:string[]; now:string };
export type Photo = { id:string; url:string; name:string; undated:boolean };
export type Memory = { text:string; ids:string[] };
export type Visit = { revision:number; interview:Answers|null; memories:Memory[] };
export const actions = ["photos","reflect","message","tree","calendar"] as const;
export type Action = typeof actions[number];
export function parseAnswers(value:Partial<Answers>|null):Answers|null {
  const valid=(v:unknown,max:number):v is string=>typeof v==="string"&&v.length<=max;
  const list=(v:unknown):v is string[]=>Array.isArray(v)&&v.length<=20&&v.every(s=>valid(s,80));
  if(!value||!list(value.interests)||!list(value.goals)||!valid(value.now,300)||!valid(value.work,100))return null;
  return {interests:value.interests,goals:value.goals,work:value.work,now:value.now};
}

const topics = [
  [/ski|snowboard/i,"winter sports","Which run would you love to ski again, and who was there?"],
  [/cook|bak(?:e|ing)|recipe|food/i,"cooking","What did you cook recently? What tip would you pass along?"],
  [/fish/i,"fishing","Who taught you to fish, and where did you go?"],
  [/gaming|video game/i,"gaming","What have you been playing lately, and with whom?"],
  [/sport|tennis|soccer/i,"sports","What moment from a recent game stands out?"],
  [/craft|sew|knit|project/i,"crafts","What’s taking shape, and who are you making it for?"],
  [/travel|trip|outdoor/i,"travel","Where did you go together that you’d love to revisit?"]
] as const;
export function direction(answers:Answers) {
  const {now,interests,goals}=answers;
  const topic=[now,...interests].map(s=>topics.find(([pattern])=>pattern.test(s))).find(Boolean);
  function intent(s:string):Action|undefined {
    if(/birthday|calendar|plan time|anniversar/i.test(s))return "calendar";
    if(/tree|ancestor|related/i.test(s))return "tree";
    if(/message|talk|reconnect|catch up|send/i.test(s))return "message";
    if(/photo|picture|ski|snowboard/i.test(s))return "photos";
    if(/story|memor|cook|recipe/i.test(s))return "reflect";
  }
  const action=intent(now)??(now.trim()&&topic?"reflect":goals.map(intent).find(Boolean)??(topic?.[1]==="winter sports"?"photos":"reflect"));
  return {category:topic?.[1]??"family",action,prompt:topic?.[2]??"What’s one moment you’d like your family to remember?"};
}
