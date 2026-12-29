"use client";
import {useState} from "react";
import {ShareDialog} from "./ShareUI";

export function Expressions({insert,attach,disabled,media}:{
  insert:(emoji:string)=>void;attach:(file:File)=>void;disabled:boolean;media:boolean;
}){
  const [open,setOpen]=useState(false);
  const [caption,setCaption]=useState("");
  const [picture,setPicture]=useState<File>();
  const [working,setWorking]=useState(false);
  const [error,setError]=useState("");
  function close(){setOpen(false);setPicture(undefined);setCaption("");setError("");}
  async function create(){
    if(!picture||!caption.trim())return;
    setWorking(true);
    try{
      const bitmap=await createImageBitmap(picture);
      const canvas=document.createElement("canvas");
      const scale=Math.min(1,1440/Math.max(bitmap.width,bitmap.height));
      canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
      const ctx=canvas.getContext("2d")!;
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
      const size=Math.max(1,Math.round(Math.min(canvas.width/12,canvas.height/9)));
      ctx.font=`900 ${size}px Arial,sans-serif`;ctx.textAlign="center";ctx.fillStyle="white";
      ctx.strokeStyle="black";ctx.lineWidth=Math.max(1,size/10);ctx.lineJoin="round";
      const words=caption.trim().split(/\s+/),lines=[""];
      for(const word of words){
        const line=(lines[lines.length-1]+" "+word).trim();
        if(ctx.measureText(line).width>canvas.width*.92&&lines[lines.length-1])lines.push(word);
        else lines[lines.length-1]=line;
      }
      lines.forEach((line,i)=>{
        const y=canvas.height-size*(.5+1.13*(lines.length-i-1));
        ctx.strokeText(line,canvas.width/2,y,canvas.width*.92);ctx.fillText(line,canvas.width/2,y,canvas.width*.92);
      });
      const blob=await new Promise<Blob|null>(done=>canvas.toBlob(done,"image/jpeg",.91));
      if(!blob)throw Error();
      attach(new File([blob],"family-meme.jpg",{type:blob.type}));close();
    }catch{setError("This picture couldn’t be opened. Try another image.");}
    finally{setWorking(false);}
  }
  return <>
    <button className="chat-icon" disabled={disabled} aria-label="Emoji and memes" onClick={()=>setOpen(true)}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="9"/><path d="M8 14q4 5 8 0M9 8v3m6-3v3"/>
      </svg>
    </button>
    {open&&<ShareDialog title="Emoji and memes" busy={working} close={close}>
      <div className="emoji-tray">{"😀 😍 😂 🥹 🤗 🤔 🥳 😮 😢 ❤️ 👍 🙌 👏 🙏 🎉 🎂 🦷 🚤 🌻 📷".split(" ").map(icon=>
        <button key={icon} disabled={working} onClick={()=>{insert(icon);close();}}>{icon}</button>)}</div>
      {media&&<div className="branch-form"><h3>Make a meme</h3>
        <label>Choose a photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPicture(e.target.files?.[0])}/></label>
        <input placeholder="Caption on the photo" aria-label="Meme caption" maxLength={80} value={caption} onChange={e=>setCaption(e.target.value)}/>
        {error&&<p role="alert">{error}</p>}
        <button className="primary-button" disabled={working||!picture||!caption.trim()} onClick={create}>{working?"Preparing…":"Attach meme"}</button>
      </div>}
    </ShareDialog>}
  </>;
}
