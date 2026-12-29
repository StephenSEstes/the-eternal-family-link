"use client";
import {useEffect,useState} from "react";
const features=["Read a message","Send a message","Branch topic","Calendar","Reflect","Connect","Plan","Play"] as const;
type Feature=typeof features[number];
type State={paused?:boolean;done?:Partial<Record<Feature,boolean>>};
const key=(viewer:string)=>"fl.tips.v1."+encodeURIComponent(viewer);
function read(viewer:string):State{
  try{return JSON.parse(localStorage.getItem(key(viewer))||"{}")||{};}catch{return {};}
}
function save(viewer:string,state:State){
  try{localStorage.setItem(key(viewer),JSON.stringify(state));}catch{/* Storage can be disabled. */}
}
export function master(viewer:string,feature:Feature){
  const state=read(viewer);
  if(viewer&&!state.paused&&!state.done?.[feature])save(viewer,{...state,done:{...state.done,[feature]:true}});
}
export function FeatureProgress({viewer}:{viewer:string}){
  const [state,set]=useState<State>({});
  useEffect(()=>{set(read(viewer));},[viewer]);
  function update(next:State){save(viewer,next);set(next);}
  return <section className="fl-welcome">
    <h2>Tutorial mode</h2>
    <label><input type="checkbox" checked={!state.paused} onChange={()=>update({...state,paused:!state.paused})}/> Enabled on this device</label>
    {features.map(name=><label key={name}>
      <input type="checkbox" disabled={state.paused} checked={!state.done?.[name]}
        onChange={()=>update({...state,done:{...state.done,[name]:!state.done?.[name]}})}/> {name}
    </label>)}
    <button className="secondary-button" onClick={()=>update({paused:state.paused})}>Reset all features</button>
  </section>;
}
