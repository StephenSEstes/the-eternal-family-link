"use client";
import {useEffect,useState} from "react";
type Photo={id:string;time:string};
const key=(viewer:string)=>"fl.photos.v1."+encodeURIComponent(viewer);
function reviewed(viewer:string):Photo[]{
  try{
    const value=JSON.parse(localStorage.getItem(key(viewer))||"[]");
    if(Array.isArray(value))return value.filter(x=>typeof x?.id==="string"&&typeof x?.time==="string");
  }catch{/* Storage may be disabled. */}
  return [];
}
export function markPhoto(viewer:string,id:string,time:string){
  const old=reviewed(viewer);
  if(old.some(p=>p.id===id&&p.time>=time))return;
  try{
    localStorage.setItem(key(viewer),JSON.stringify([{id,time},...old.filter(p=>p.id!==id)].slice(0,400)));
    window.dispatchEvent(new Event("fl-photo-reviewed"));
  }catch{/* Do not claim a review we couldn't save. */}
}
export function useReviewCounts(personId:string,home:boolean){
  const [counts,set]=useState({viewer:"",tree:0,photos:0});
  useEffect(()=>{
    if(!personId)return;
    const controller=new AbortController();
    let photos:Photo[]=[],tree=0;
    function update(){
      const seen=new Map(reviewed(personId).map(p=>[p.id,p.time]));
      if(home)tree=Number(document.querySelector<HTMLElement>(".family-notices")?.dataset.requests||0);
      set({viewer:personId,tree,photos:photos.filter(p=>(seen.get(p.id)||"")<p.time).length});
    }
    // Home already streams the authorized family board. No second family query.
    const observer=home&&typeof MutationObserver!=="undefined"?new MutationObserver(()=>{
      if(document.querySelector(".family-notices")){observer?.disconnect();update();}
    }):null;
    if(home&&!document.querySelector(".family-notices"))observer?.observe(document.body,{childList:true,subtree:true});
    update();
    window.addEventListener("fl-photo-reviewed",update);
    const timer=setTimeout(async()=>{
      try{
        const request=await fetch("/api/review-counts"+(home?"?home=1":""),{cache:"no-store",signal:controller.signal});
        const result=request.ok?await request.json():null;
        if(result?.viewer!==personId||controller.signal.aborted||!Array.isArray(result.photos))return;
        photos=result.photos;tree=result.tree||0;update();
      }catch{/* Badges are optional. */}
    },1650);
    return ()=>{controller.abort();clearTimeout(timer);observer?.disconnect();window.removeEventListener("fl-photo-reviewed",update);};
  },[personId,home]);
  return counts.viewer===personId?counts:{photos:0,tree:0};
}
