/* eslint-disable @next/next/no-img-element -- Private URLs must use the viewer's session. */
"use client";

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Icon, initials, ShareDialog } from "./ShareUI";
import type { ConversationPost, ConversationComment } from "./ConversationsClient";
import {photoTitle} from "@/lib/media/photo-title";
import { groupMediaPosts } from "@/lib/media/album";
import {sourcePath,type MemoryRef} from "@/lib/media/history";
import {MessageDialog,routes,selectText,type Selection,type TopicActions,type Origin} from "./BranchControls";

export type Message = {
  key: string; author: string; name: string; text: string; time: string;
  post: ConversationPost; album: ConversationPost[]; comment?: ConversationComment;
};
function timeline(posts: ConversationPost[]): Message[] {
  const messages: Message[] = [];
  for (const group of groupMediaPosts(posts)) {
    const first = group[0];
    if(!first.referenceOnly)messages.push({
      key: "post:" + first.postId, author: first.authorPersonId, name: first.authorDisplayName,
      text: first.caption, time: first.createdAt, post: first, album: group,
    });
    for (const post of group) {
      for (const comment of post.comments) {
        messages.push({
          key: "comment:" + comment.commentId, author: comment.authorPersonId, name: comment.authorDisplayName,
          text: comment.commentText, time: comment.createdAt, post, album: group, comment,
        });
      }
    }
  }
  return messages.sort((a,b) => a.time?.localeCompare(b.time) || 0);
}

function attachmentTitle(media:NonNullable<ConversationPost["media"]>){
  return media.mediaKind==="image" ? photoTitle(media.label,media.fileName)||"Photo" : media.label||media.fileName||"Attachment";
}
export function quoteText(post: ConversationPost) {
  return post.caption || (post.media?attachmentTitle(post.media):"Attachment");
}

type Props = {
  savedPhotos?:string[];savingPhoto?:boolean;bookmark?:(ids:string[],save:boolean)=>void;
  topicActions?:TopicActions;
  focus?:Origin;
  source?:MemoryRef;
  posts: ConversationPost[]; viewer: string; members: {personId:string; displayName:string}[];
  memberStyle: (id: string) => CSSProperties; lastRead?: string; unread: number;
  loading: boolean; busy: boolean; older: string; paging: boolean; earlier: () => void;
  onRead: (through: string) => void; reply: (post: ConversationPost,question?:string) => void;
  remove: (id: string) => void; removeComment: (post: string, comment: string) => void;
  tag: (post: ConversationPost) => void; editing: boolean;
};

export function ShareThread({ savedPhotos,savingPhoto,bookmark,topicActions,focus,posts, viewer, members, memberStyle, lastRead, unread, loading, busy, older, paging,
  earlier, onRead, reply, remove, removeComment, tag, editing, source }: Props) {
  const messages = useMemo(() => timeline(posts), [posts]);
  const target=focus?messages.find(m=>m.post.postId===focus.post&&(m.comment?.commentId||"")===focus.comment)?.key:
    source&&messages.find(m=>m.post.postId===source.post&&m.comment?.commentId===source.reply)?.key;
  const [dialog,setDialog]=useState<{mode:"branch"|"edit"|"choose";selection:Selection}>();
  const canBranch=topicActions&&["topic","general"].includes(topicActions.topic.kind||"");
  const log = useRef<HTMLDivElement>(null);
  const bottom = useRef(true);
  const nodes = useRef(new Map<string, HTMLElement>());
  const position = useRef<{key:string; offset:number} | null>(null);
  const previousIds = useRef<Set<string> | null>(null);
  const [away, setAway] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const [viewId, setViewId] = useState("");
  const [actions, setActions] = useState("");
  const active = messages.find(message => message.key === actions);
  const viewed = posts.find(post => post.postId === viewId);
  const album = messages.find(message => !message.comment && message.album.some(post => post.postId === viewId))?.album ?? [];
  const media = viewed?.media;
  const [boundary] = useState(() => unread ? messages.find(message =>
    message.author!==viewer && (!lastRead || message.time>lastRead))?.key : undefined);
  const through = useMemo(() => posts.reduce((max,post) =>
    post.comments.reduce((stamp,comment) => comment.createdAt > stamp ? comment.createdAt : stamp,
      post.createdAt > max ? post.createdAt : max), ""), [posts]);
  const read = useRef(onRead);
  useEffect(() => { read.current = onRead; }, [onRead]);

  function track() {
    const el = log.current;
    if (!el) return;
    const pinned = el.scrollHeight - el.clientHeight - el.scrollTop < 44;
    bottom.current = pinned;
    setAway(!pinned);
    if (pinned) setNewCount(0);
  }
  useLayoutEffect(() => {
    const el = log.current;
    if (!el || loading) return;
    const ids = new Set(posts.flatMap(post => [post.postId,...post.comments.map(c => c.commentId)]));
    const old = previousIds.current;
    previousIds.current = ids;
    if (!old) {
      const node = target?nodes.current.get(target):boundary && nodes.current.get(boundary);
      if (node) {
        el.scrollTop = node.offsetTop - 32;
      } else el.scrollTop = el.scrollHeight;
    } else if (position.current) {
      const anchor = nodes.current.get(position.current.key);
      if (anchor) el.scrollTop = anchor.offsetTop - position.current.offset;
      position.current = null;
    } else if (bottom.current) {
      el.scrollTop = el.scrollHeight;
    } else {
      const count = [...ids].filter(id => !old.has(id)).length;
      if (count) setNewCount(n => n + count);
    }
    track();
  }, [messages, posts, viewer, loading, boundary,target]);
  useEffect(() => {
    if (loading || away || editing || viewId || actions || dialog || !previousIds.current) return;
    function receipt() {
      if (bottom.current && !document.hidden) read.current(through);
    }
    receipt();
    document.addEventListener("visibilitychange", receipt);
    return () => document.removeEventListener("visibilitychange", receipt);
  }, [loading, away, through, editing, viewId, actions,dialog]);

  useEffect(() => {
    if (!log.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (log.current && bottom.current) log.current.scrollTop = log.current.scrollHeight;
    });
    observer.observe(log.current);
    return () => observer.disconnect();
  }, []);
  const sender = (id: string, name: string) => id === viewer ? "You" : name || members.find(m => m.personId === id)?.displayName || id;
  const index = album.findIndex(post => post.postId === viewId);
  function jump(id: string) {
    const node = nodes.current.get(id);
    if (!node) return;
    node.scrollIntoView({block:"center"});
    node.animate?.([{backgroundColor:"#ffefae"},{backgroundColor:"transparent"}], {duration:1100});
  }
  function respond(message:Message){
    const selection=selectText(message);
    const choices=topicActions?routes(topicActions,selection):[];
    if(choices.length===1)return topicActions!.visit(choices[0].conversationId,undefined,true);
    if(choices.length>1)return setDialog({mode:"choose",selection});
    reply(message.post);
  }
  const selection=useRef<Selection|null>(null);
  function showActions(message: Message) {
    selection.current=selectText(message);
    setActions(message.key);
  }
  return <div className="chat-body">
    <div ref={log} className="chat-log conversation-posts" role="log" aria-label="Messages" onScroll={track}>
      {source&&!target&&<p role="status">The linked reply is unavailable.</p>}
      {focus&&!target&&<p role="status">The original message is unavailable.</p>}
      {older && <button className="chat-earlier" type="button" disabled={paging} onClick={() => {
        const key = messages[0]?.key, node = nodes.current.get(key);
        if (node && log.current) position.current = {key, offset:node.offsetTop - log.current.scrollTop};
        earlier();
      }}>{paging ? "Loading earlier messages…" : "Load earlier WhatsApp messages"}</button>}
      {!loading && !messages.length && <p className="chat-empty">No messages yet.</p>}
      {messages.map((message, i) => {
        const {key, post, album: group, comment, time, text, author} = message;
        const photoIds=comment?[]:group.filter(p=>p.media?.mediaKind==="image").map(p=>p.postId);
        const saved=photoIds.every(p=>savedPhotos?.includes(p));
        const own = author === viewer;
        const source=!comment&&post.replyToPostId?posts.find(p=>p.postId===post.replyToPostId&&!p.referenceOnly):undefined;
        const links=topicActions?routes(topicActions,{message}):[];
        const lines=links.some(t=>t.origin?.start!=null)?text.split("\n"):[text];
        let offset=0;
        const imported = !comment && post.postId.startsWith("wa-");
        const matched = imported && members.find(m => m.personId === author)?.displayName;
        const name = sender(author,message.name);
        const date = new Date(time);
        const day = Number.isFinite(date.getTime()) && (!i || date.toDateString() !== new Date(messages[i-1].time).toDateString());
        return <Fragment key={key}>
          {day && <div className="chat-separator">{date.toDateString() === new Date().toDateString() ? "Today" :
            date.toLocaleDateString(undefined,{weekday:"short", month:"short",day:"numeric",year:"numeric"})}</div>}
          {key === boundary && <div className="chat-separator is-unread">New messages</div>}
          <article className={own ? "is-mine" : ""} style={memberStyle(author)} ref={node => {
            const ids = comment ? [key] : group.map(item => "post:" + item.postId);
            for (const id of ids) { if (node) nodes.current.set(id,node); else nodes.current.delete(id); }
          }}>
            {!own && <span aria-hidden="true" className="chat-avatar">{initials(name)}</span>}
            <div className="chat-bubble conversation-post-bubble" style={target===key?{outline:"3px solid var(--accent-strong)",outlineOffset:2}:undefined}>
              {target===key&&<strong>{focus?"Original message":"Original reply"}</strong>}
              <div className="chat-byline">
                <strong>{imported ? message.name + (matched && matched !== message.name ? " (" + matched + ")" : "") : name}</strong>
                <time dateTime={time}>{time && date.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"})}</time>
              </div>
              {imported && <small>Imported from WhatsApp</small>}
              {comment && !post.referenceOnly && <button type="button" className="chat-quote" onClick={() => jump("post:"+post.postId)}>
                {post.media?.mediaKind === "image" && <img alt="" className="lake-photo" src={post.media.previewUrl || post.media.originalUrl} />}
                <span>{sender(post.authorPersonId,post.authorDisplayName)} · {quoteText(post)}</span>
              </button>}
              {source&&<button type="button" className="chat-quote" onClick={()=>jump("post:"+source.postId)}>
                <span>{sender(source.authorPersonId,source.authorDisplayName)} · {quoteText(source)}</span>
              </button>}
              {text&&lines.map((line,i)=>{
                const start=offset,end=start+line.length;
                offset=end+1;
                const highlight=target===key&&focus?.start!=null&&focus.end!=null&&focus.start<end&&focus.end>start;
                const from=Math.max(0,(focus?.start??0)-start),to=(focus?.end??0)-start;
                const nearby=links.filter(t=>t.origin?.start!=null&&t.origin.start>=start&&t.origin.start<=end);
                return <Fragment key={i}>
                  <p className="chat-message" data-message={key} data-start={start}>{highlight?
                    <>{line.slice(0,from)}<mark>{line.slice(from,to)}</mark>{line.slice(to)}</>:line||<br/>}</p>
                  {nearby.length>0&&<div className="message-tools passage-links">{nearby.map(t=>
                    <button key={t.conversationId} onClick={()=>topicActions?.visit(t.conversationId)}>↳ {t.title}</button>)}</div>}
                </Fragment>;
              })}
              {(comment||post).updatedAt && (comment||post).updatedAt!==time&&<small>Edited</small>}
              {comment&&post.media?.mediaKind==="image"&&members.length>=3&&!post.postId.startsWith("wa-")&&
                <Link href={sourcePath(post.postId,comment.commentId)} prefetch={false} style={{color:"inherit",textDecoration:"underline"}}>View memory</Link>}
              {!comment && post.media && <div className="chat-photos conversation-album" aria-label={group.length+" attachments"}>
                {group.slice(0,4).map((tile,n) => {
                  const file = tile.media!;
                  const picture = file.mediaKind === "image" && (file.previewUrl || file.originalUrl);
                  return <button type="button" key={tile.postId} className="album-tile conversation-image-frame"
                    aria-label={`Open ${attachmentTitle(file)}, ${n+1} of ${group.length}`}
                    onClick={() => setViewId(tile.postId)}>
                    {picture ? <img src={picture} alt="" loading="lazy" /> : <strong>{attachmentTitle(file)}</strong>}
                    {n===3 && group.length>4 && <span className="extra">+{group.length-4}</span>}
                  </button>;
                })}
              </div>}
              {!!photoIds.length&&savedPhotos&&bookmark&&<button type="button" className="chat-icon" style={{width:36,height:36,minHeight:36}}
                disabled={savingPhoto} aria-label={saved?"Remove from saved photos":"Save to Memories"} aria-pressed={saved}
                onClick={()=>bookmark(photoIds,!saved)}>
                <svg aria-hidden="true" width="17" height="19" viewBox="0 0 18 21" stroke="currentColor" strokeWidth="1.8" fill={saved?"currentColor":"none"}><path d="M3 2h12v17l-6-4-6 4Z"/></svg>
              </button>}
              {topicActions&&!imported&&<div className="message-tools">
                <button aria-label={own?"Your message options":"Message options for "+name} aria-haspopup="dialog" disabled={busy}
                  onMouseDown={e=>e.preventDefault()} onClick={()=>showActions(message)}><Icon name="menu" size={18}/></button>
                {links.filter(t=>t.origin?.start==null).map(t=><button key={t.conversationId} onClick={()=>topicActions.visit(t.conversationId)}>↳ {t.title}</button>)}
              </div>}
            </div>
            {(!topicActions||imported)&&(!comment || own) && <button type="button" className="chat-reply" aria-label={own ? "Your message options" : "Reply to "+name}
              disabled={busy} onClick={() => showActions(message)}><Icon name={own ? "menu" : "reply"} size={18} /></button>}
          </article>
        </Fragment>;
      })}
    </div>
    {away && <button type="button" className="chat-latest" onClick={() => {
      if (log.current) log.current.scrollTop = log.current.scrollHeight;
      track();
    }}><Icon name="down" size={16} />{newCount ? newCount+" new message"+(newCount===1?"":"s") : "Latest"}</button>}
    {dialog&&topicActions&&<MessageDialog {...dialog} actions={topicActions} messages={messages} busy={busy}
      close={()=>setDialog(undefined)} stay={()=>reply(dialog.selection.message.post)}/>}
    {active && <ShareDialog title="Message options" close={() => setActions("")}>
      <div className="chat-menu">
        {!active.post.referenceOnly&&<button onClick={()=>{setActions("");respond(active);}}>Reply</button>}
        {canBranch&&!active.post.postId.startsWith("wa-")&&<button onClick={()=>{
          setActions("");setDialog({mode:"branch",selection:selection.current||{message:active}});
        }}>Branch topic</button>}
        {active.author===viewer&&topicActions&&!active.post.postId.startsWith("wa-")&&<button onClick={()=>{setActions("");setDialog({mode:"edit",selection:{message:active}});}}>Edit</button>}
        {active.author===viewer&&<button className="danger-button conversation-delete-post" onClick={() => {
          setActions("");
          if (active.comment) removeComment(active.post.postId,active.comment.commentId);
          else remove(active.post.postId);
        }}>{active.comment ? "Delete reply" : active.album.length>1 ? "Delete first attachment" : "Delete message"}</button>}
      </div>
    </ShareDialog>}
    {viewed && media && !editing && <ShareDialog title={attachmentTitle(media)} close={() => setViewId("")}>
      <div className="share-viewer">
        {album.length>1 && <div className="share-page">
          <button aria-label="Previous attachment" disabled={index<=0} onClick={() => setViewId(album[index-1].postId)}><Icon name="back" /></button>
          <span>{index+1} of {album.length}</span>
          <button aria-label="Next attachment" disabled={index>=album.length-1} onClick={() => setViewId(album[index+1].postId)}><Icon name="next" /></button>
        </div>}
        {media.mediaKind==="image" ? <a href={media.originalUrl || media.previewUrl} target="_blank" rel="noreferrer">
          <img src={media.originalUrl || media.previewUrl} alt={media.description || attachmentTitle(media)} />
        </a> : media.mediaKind==="video" ? <video key={viewId} controls playsInline preload="metadata"><source src={media.originalUrl} type={media.mimeType || undefined} /></video>
          : <a href={media.originalUrl} target="_blank" rel="noreferrer">{media.fileName || "Open attachment"}</a>}
        {media.mediaKind==="image"&&viewed.caption&&viewed.caption!==media.description&&<p>{viewed.caption}</p>}
        {media.photoDate && <time>{media.photoDate}</time>}
        {media.description && <p>{media.description}</p>}
        {media.mediaKind==="image" && <div className="photo-links">
          {media.taggedPeople?.map(person => <Link key={person.personId} href={`/tree?personId=${encodeURIComponent(person.personId)}`}>{person.displayName}</Link>)}
          <button disabled={busy} onClick={() => tag(viewed)}>Photo Memories</button>
          {members.length>=3&&!viewed.postId.startsWith("wa-")&&<button disabled={busy} onClick={()=>{
            setViewId("");reply(viewed,"What’s the story behind this photo?");
          }}>Ask about this photo</button>}
        </div>}
        <div className="viewer-actions">
          <button disabled={busy} onClick={() => { setViewId(""); reply(viewed); }}><Icon name="reply" size={18} />Reply</button>
          {viewed.authorPersonId===viewer && <button className="danger-button" disabled={busy} onClick={() => {
            setViewId(""); remove(viewed.postId);
          }}>Delete attachment</button>}
        </div>
      </div>
    </ShareDialog>}
  </div>;
}
