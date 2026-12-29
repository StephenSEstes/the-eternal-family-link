"use client";
import {useState} from "react";
import type {Message} from "./ShareThread";
import {ShareDialog} from "./ShareUI";

export type Origin={parent:string;post:string;comment:string;start:number|null;end:number|null};
type Topic={conversationId:string;title:string;origin?:Origin;kind?:string};
export type TopicActions={
  topic:Topic;topics:Topic[];
  visit:(id:string,source?:Origin,carry?:boolean)=>void;
  submit:(body:Record<string,unknown>)=>Promise<{title:string;parent:string;total:number}>;
};
export type Selection={message:Message;start?:number;end?:number};
export function selectText(message:Message):Selection{
  const selection=window.getSelection();
  if(selection&&!selection.isCollapsed&&selection.rangeCount){
    const range=selection.getRangeAt(0);
    function offset(node:Node,n:number){
      const part=(node.nodeType===1?node as Element:node.parentElement)?.closest<HTMLElement>("[data-message]");
      if(!part||part.dataset.message!==message.key)return;
      const before=document.createRange();
      before.selectNodeContents(part);
      before.setEnd(node,n);
      return Number(part.dataset.start||0)+before.toString().length;
    }
    const start=offset(range.startContainer,range.startOffset),end=offset(range.endContainer,range.endOffset);
    if(start!=null&&end!=null&&end>start&&end<=message.text.length)return {message,start,end};
  }
  return {message};
}
export function routes(actions:TopicActions,choice:Selection){
  const {message,start,end}=choice;
  return actions.topics.filter(t=>{
    const b=t.origin;
    return b&&b.parent===actions.topic.conversationId&&b.post===message.post.postId&&
      b.comment===(message.comment?.commentId||"") && (start==null||b.start==null||
        (start<(b.end??0)&&(end??start)>b.start));
  });
}

export function BranchHeader({actions,busy}:{actions:TopicActions;busy:boolean}){
  const [preview,setPreview]=useState<{title:string;parent:string;total:number}>();
  const [error,setError]=useState("");
  const from=actions.topic.origin;
  const parent=actions.topics.find(t=>t.conversationId===from?.parent);
  if(!parent||!from)return null;
  async function submit(undo=false){
    setError("");
    try{
      const result=await actions.submit(undo?{action:"undo",...preview}:{action:"preview"});
      setPreview(undo?undefined:result);
    }catch{setPreview(undefined);setError("The conversation changed. Check it before trying again.");}
  }
  return <div className="branch-bar">
    <button disabled={busy} onClick={()=>actions.visit(parent.conversationId,from)}>← From {parent.title}</button>
    <button disabled={busy} onClick={()=>submit()}>Undo branch</button>
    {error&&<small role="alert">{error}</small>}
    {preview&&<ShareDialog busy={busy} title="Undo branch?" close={()=>setPreview(undefined)}>
      <p>Return all {preview.total} messages and replies, including later ones, to <strong>{preview.title}</strong> in chronological order and close <strong>{actions.topic.title}</strong>?</p>
      <button className="secondary-button" disabled={busy} onClick={()=>setPreview(undefined)}>Cancel</button>
      <button className="primary-button" disabled={busy} onClick={()=>submit(true)}>Return all and close branch</button>
    </ShareDialog>}
  </div>;
}

export function MessageDialog({mode,selection,messages,actions,close,busy,stay}:{
  mode:"branch"|"edit"|"choose";selection:Selection;messages:Message[];actions:TopicActions;close:()=>void;busy:boolean;stay:()=>void
}){
  const {message:m,start,end}=selection;
  const [selected,setSelected]=useState<string[]>([]);
  const [error,setError]=useState("");
  const editing=mode==="edit";
  const [range,setRange]=useState({start,end});
  if(mode==="choose")return <ShareDialog title="Reply in…" close={close}>
    <div className="chat-menu">{routes(actions,selection).map(t=>
      <button key={t.conversationId} onClick={()=>{close();actions.visit(t.conversationId,undefined,true);}}>{t.title}</button>)}
      <button onClick={()=>{close();stay();}}>Stay in {actions.topic.title}</button>
    </div>
  </ShareDialog>;
  const picks=messages.filter(x=>x!==m&&!x.post.postId.startsWith("wa-")&&
    (x.comment||!x.album.some(p=>p.postId===m.post.postId)));
  const posts=picks.filter(x=>!x.comment&&selected.includes(x.key)).flatMap(x=>x.album.map(p=>p.postId));
  const replies=picks.filter(x=>x.comment&&selected.includes(x.key)&&!posts.includes(x.post.postId)).map(x=>x.comment!.commentId);
  return <ShareDialog busy={busy} title={editing?"Edit message":"Branch topic"} close={close}>
    <form className="branch-form" onSubmit={async e=>{
      e.preventDefault();
      const fields=new FormData(e.currentTarget);
      try{
        await actions.submit({action:mode,post:m.post.postId,comment:m.comment?.commentId,original:m.text,
          text:fields.get("text"),title:fields.get("title"),first:fields.get("first"),...range,posts,replies});
        close();
      }catch{setError("Couldn’t save. Check the conversation and try again.");}
    }}>
      {editing?<label>Message<textarea name="text" required maxLength={4000} defaultValue={m.text}/></label>:<>
        {m.text&&<label>Original message · select a passage or use it all
          <textarea readOnly value={m.text} onSelect={e=>{
            const {selectionStart:start,selectionEnd:end}=e.currentTarget;
            if(end>start)setRange({start,end});
          }}/>
          {range.start!=null&&<><q>{m.text.slice(range.start,range.end)}</q>
            <button type="button" onClick={()=>setRange({start:undefined,end:undefined})}>Use whole message</button></>}
        </label>}
        <label>Topic name<input name="title" autoComplete="off" required maxLength={120}/></label>
        {!!picks.length&&<fieldset><legend>Move related messages</legend>
          {picks.map(x=>{
            const included=!!x.comment&&posts.includes(x.post.postId);
            return <label className="branch-pick" key={x.key}>
              <input type="checkbox" checked={included||selected.includes(x.key)} disabled={included}
                onChange={e=>setSelected(e.target.checked?[...selected,x.key]:selected.filter(k=>k!==x.key))}/>
              <span><b>{x.name}</b> {x.text||"Attachment"}{!x.comment&&x.album.some(p=>p.comments.length>0)?" (includes replies)":""}</span>
            </label>;
          })}
        </fieldset>}
        <label>First message{selected.length?" (optional)":""}<textarea name="first" maxLength={4000} required={!selected.length}/></label>
      </>}
      {error&&<p role="alert">{error}</p>}
      <button className="primary-button" disabled={busy}>{editing?"Save edit":"Create branch"}</button>
    </form>
  </ShareDialog>;
}
