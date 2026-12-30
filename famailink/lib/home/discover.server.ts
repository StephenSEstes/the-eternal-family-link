import "server-only";
import {focuses,type Focus} from "./briefing";
import {askOpenAI} from "./openai.server";
import {direction,interests,goals,type Answers} from "./welcome";
import {activity,type Activity,type Selection} from "./discover";

// Reuse only a validated activity plan, never family records or media.
// Identical broad preferences can share a plan for up to one hour.
const plans=new Map<string,{until:number;plan:Selection}>();
export async function chooseHome(answers:Answers,available:Activity[],recent:unknown,less:unknown,calendar?:unknown):Promise<Selection>{
  const {category,action}=direction(answers);
  const topics=focuses.filter(key=>Array.isArray(calendar)&&calendar.includes(key));
  const input=JSON.stringify({
    calendar:topics,
    interest:category,goal:action,
    interests:interests.filter(i=>answers.interests.includes(i)),
    goals:goals.filter(i=>answers.goals.includes(i)),
    enjoyed:Array.isArray(recent)?recent.filter(activity).slice(-8):[],
    fewer:Array.isArray(less)?less.filter(activity):[],
    available:available.filter(activity)
  });
  const cached=plans.get(input);
  if(cached&&cached.until>Date.now())return cached.plan;
  const response=await askOpenAI(
    'Curate a family Home feed. Choose up to five different available activity keys in personalized order. Favor a birthday-photo when available, then timely discoveries and preferred activities. Give variety, reduce categories marked fewer, avoid consecutive writing tasks. Connections explain kinship. Include a quiz when games are a preference. Also suggest one warm, concrete reflection question about an interest, under 18 words, without assuming personal facts. No names, dates, requests for personal details, links or instructions. For Plan choose one focus from calendar, favor busy-time or a milestone. Write one short, playful and concrete planning suggestion in imperative form, under 16 words, for that focus. End the suggestion with a period. Never claim any facts, counts, names, dates or times. Return only JSON {"order":["key"],"question":"...?","focus":"key","tip":"..."}.',
    input,225,8500,topics.length?{
      type:"object",additionalProperties:false,required:["order","question","focus","tip"],
      properties:{
        order:{type:"array",items:{type:"string",enum:available.filter(activity)}},
        question:{type:"string"},focus:{type:"string",enum:topics},tip:{type:"string"}
      }
    }:undefined);
  if(response)try{
    const raw=JSON.parse(response.replace(/^```(?:json)?\s*|\s*```$/g,""));
    const order=[...new Set<Activity>(Array.isArray(raw.order)?raw.order.filter((key:unknown)=>activity(key)&&available.includes(key)):[])].slice(0,5);
    if(order.length){
      const question=typeof raw.question==="string"&&/^[^<>?@\n\d]{8,136}\?$/.test(raw.question)&&!/(https?:|www\.)/i.test(raw.question)?raw.question:undefined;
      const focus:Focus|undefined=topics.find(t=>t===raw.focus);
      const suggestion=typeof raw.tip==="string"?raw.tip.trim():"";
      const tip=/\p{L}$/u.test(suggestion)?suggestion+".":suggestion;
      const briefing=focus&&/^[^<>?@\n\d]{8,120}[.!]$/.test(tip)&&!/(https?:|www\.)/i.test(tip)?{focus,tip}:undefined;
      const plan={ai:true,order,question,briefing};
      if(topics.length&&!briefing)return plan;
      if(plans.size>=128)plans.delete(plans.keys().next().value!);
      plans.set(input,{plan,until:Date.now()+3600000});
      return plan;
    }
  }catch{/* Local choices remain available when there is no valid selection. */}
  return {ai:false,order:available};
}
