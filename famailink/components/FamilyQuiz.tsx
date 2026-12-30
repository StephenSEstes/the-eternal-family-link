/* eslint-disable @next/next/no-img-element -- Signed-in photos must use the member’s session. */
"use client";
import Link from "next/link";
import {useEffect,useState,useImperativeHandle,type Ref} from "react";
import type {HomeData} from "@/lib/home/calendar";
import {addDays} from "@/lib/home/calendar";
import type {Mystery,PlayPhotos} from "@/lib/home/play-photos";
import {roundFor,token,type Progress} from "@/lib/home/quiz";
import {PhotoViewer} from "./PhotoMemories";

function history(key:string):Progress{
  try{
    const v=JSON.parse(localStorage.getItem(key)||"null");
    if(v&&Number.isInteger(v.round)&&Number.isInteger(v.skill)&&Array.isArray(v.recent))return v;
  }catch{}
  return {round:0,recent:[],skill:0};
}
export type RoundNavigation={move:(direction:number)=>boolean};
type QuizProps={viewer:string;data:HomeData;previews:boolean;onPlay:()=>void;navigation:Ref<RoundNavigation>};
export function FamilyQuiz({viewer,data,previews,onPlay,navigation}:QuizProps){
  const [sources,set]=useState<PlayPhotos>();
  useEffect(()=>{
    if(!previews)return;
    const controller=new AbortController();
    let live=true;
    const timer=setTimeout(()=>controller.abort(),4500);
    fetch("/api/home/play?viewer="+encodeURIComponent(viewer),{cache:"no-store",signal:controller.signal})
      .then(async r=>{if(!r.ok)throw Error();return r.json();})
      .then(value=>{if(live)set(Array.isArray(value?.photos)?value:{photos:[]});}).catch(()=>{if(live)set({photos:[]});}).finally(()=>clearTimeout(timer));
    return ()=>{live=false;clearTimeout(timer);controller.abort();};
  },[viewer,previews]);
  if(previews&&!sources)return <p role="status">Picking a few family questions…</p>;
  return <Round navigation={navigation} viewer={viewer} data={data} previews={previews} onPlay={onPlay} sources={sources||{photos:[]}}/>;
}
function Round({data,viewer,previews,sources,onPlay,navigation}:QuizProps&{sources:PlayPhotos}){
  const key="fl.play."+encodeURIComponent(viewer);
  const [progress,update]=useState(()=>history(key));
  const create=(record:Progress)=>roundFor(data,sources.photos,record).filter(q=>previews||!q.picture);
  const [round,deal]=useState(()=>create(progress));
  const [index,step]=useState(0);
  const [picks,answer]=useState<Record<number,string>>({});
  const pick=picks[index]||"";
  const [furthest,advance]=useState(0);
  const [hint,clue]=useState(false);
  const [participated,played]=useState(false);
  const [broken,fail]=useState(false);
  const [bonus,invite]=useState<Mystery>();
  const [editing,edit]=useState(false);
  const q=round[index];
  useImperativeHandle(navigation,()=>({move(n){
    if(editing)return true;
    if(n<0&&index>0){step(index-1);clue(false);fail(false);return true;}
    if(n>0&&q){next();return true;}
    return false;
  }}));
  function next(){
    if(index<furthest){step(index+1);clue(false);fail(false);return;}
    advance(index+1);
    const finish=index===round.length-1;
    const count=progress.round+Number(finish);
    const offer=finish&&participated&&count%4===0&&previews&&sources.mystery&&
      progress.previousPhoto!==token(sources.mystery.fileId)&&
      (!progress.lastHelp||addDays(progress.lastHelp,7)<=data.today)?sources.mystery:undefined;
    const record={round:count,recent:[...progress.recent,q.key].slice(-15),
      skill:Math.max(-3,Math.min(8,progress.skill+(!pick||pick==="?"?0:pick===q.answer?1:-1))),
      previousPhoto:offer?token(offer.fileId):progress.previousPhoto,
      lastHelp:offer?data.today:progress.lastHelp};
    try{localStorage.setItem(key,JSON.stringify(record));}catch{}
    update(record);step(index+1);clue(false);fail(false);invite(offer);
  }
  if(!round.length)return <>
    <p>Family challenge</p><h2>Find a familiar name</h2>
    <p>Can you spot two relatives with the same first name in your tree?</p>
    <div className="today-links"><Link href="/tree" onClick={onPlay}>Explore your tree</Link></div>
  </>;
  if(!q)return <>
    <p>Round complete</p><h2>That’s a wrap!</h2>
    {bonus&&<div className="quiz-bonus">
      <p>{bonus.reason} {bonus.gap==="names"?"Recognize anyone?":"Remember when it was taken?"}</p>
      <img alt="Photo from Share" src={bonus.url} onError={()=>invite(undefined)}/>
      <button onClick={()=>edit(true)}>Review photo</button> <button onClick={()=>invite(undefined)}>Pass</button>
      {editing&&<PhotoViewer postId={bonus.postId} fileId={bonus.fileId} close={()=>{edit(false);invite(undefined);}}/>}
    </div>}
    <div className="today-links"><button onClick={()=>{deal(create(progress));step(0);advance(0);answer({});invite(undefined);played(false);}}>Play again</button></div>
  </>;
  if(broken)return <><h2>Photo unavailable</h2><button onClick={next}>Skip photo</button></>;
  return <>
    <p>{q.kind} · {index+1} of {round.length}</p>
    <h2 className="deck-excerpt">{q.title}</h2>
    {q.picture&&<div className="quiz-image">
      <img src={q.picture} alt="Family quiz" onError={()=>fail(true)}/>
      {!!pick&&q.after&&<img src={q.after} alt="Later photo" onError={()=>fail(true)}/>}
    </div>}
    {!pick?<><div className="quiz-choices">
      {q.choices.map((value,i)=><button key={value} onClick={()=>{answer({...picks,[index]:value});played(true);onPlay();}}>
        {q.portraits?<img src={q.portraits[value]} alt={"Photo "+(i+1)} onError={()=>fail(true)}/>:value}
      </button>)}
    </div>
    {hint&&<p className="quiz-hint">{q.hint}</p>}
    <div className="quiz-tools">
      {!hint&&<button onClick={()=>clue(true)}>Hint</button>}
      <button onClick={()=>answer({...picks,[index]:"?"})}>Reveal answer</button><button onClick={next}>Skip</button>
    </div></>:<>
      <p className="home-answer"><strong>{pick===q.answer?"You got it!":pick==="?"?"The answer":"Good try!"} · {q.answer}</strong></p>
      <p>{q.why}</p>
      <p className="quiz-hint">{index===round.length-1?"Choose Next to finish.":"Choose Next for another question."}</p>
    </>}
  </>;
}
