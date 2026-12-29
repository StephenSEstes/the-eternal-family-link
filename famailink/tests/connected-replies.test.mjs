import {expect,it,vi,beforeEach} from "vitest";
import {createCircleConversation,createConversationPost,createConversationComment} from "@/lib/conversations/store";
import {withConnection} from "@/lib/oci/client";
import {sendReview} from "@/lib/conversations/route-helpers";
vi.mock("@/lib/oci/client",()=>({withConnection:vi.fn()}));
vi.mock("@/lib/family/store",()=>({listRelatedFamilyPeople:vi.fn()}));
vi.mock("@/lib/oci/object-storage",()=>({getOciDirectObjectUrlFactory:vi.fn(async()=>null)}));

const review={requestId:"2b76d420-bf24-4c59-b9b6-81d862bfd73a",recipients:["me","rose"],direct:"rose"};
const input={actor:{personId:"me",username:"Alex"},circleId:"g",conversationId:"topic",review,title:"Message",initialMessage:"Hello"};
let execute,participants,blocked,topic,post,comment;
beforeEach(()=>{
  participants=["me","rose"];blocked=false;topic=post=comment=null;
  execute=vi.fn(async(sql,binds)=>{
    if(sql.includes("INSERT INTO share_conversations"))topic=binds;
    if(sql.includes("INSERT INTO share_posts"))post=binds;
    if(sql.includes("INSERT INTO share_post_comments"))comment=binds;
    if(sql.includes("SELECT thread_id FROM share_threads"))return {rows:[{THREAD_ID:"g"}]};
    if(sql.includes("SELECT tm.person_id,CASE"))return {rows:participants.map(PERSON_ID=>({PERSON_ID,BLOCKED:blocked?1:0}))};
    if(sql.includes("SELECT 1 FROM famailink_person_blocks"))return {rows:blocked?[{}]:[]};
    if(sql.includes("SELECT c.conversation_id FROM share_conversations c"))return {rows:topic&&topic.conversationId===binds.conversationId?[{}]:[]};
    if(sql.includes("SELECT caption_text FROM share_posts"))return {rows:post?[{CAPTION_TEXT:post.captionText}]:[]};
    if(sql.includes("SELECT comment_text FROM share_post_comments"))return {rows:comment?[{COMMENT_TEXT:comment.commentText}]:[]};
    if(sql.includes("FROM share_conversation_members cm")&&sql.includes("0 AS unread_count"))return {rows:[{CONVERSATION_ID:binds.conversationId,THREAD_ID:"g"}]};
    if(sql.includes("FROM share_thread_members m")&&sql.includes("ORDER BY m.thread_id"))return {rows:participants.map(PERSON_ID=>({THREAD_ID:"g",PERSON_ID}))};
    if(sql.includes("SELECT post_id")&&sql.includes("FROM share_posts"))return {rows:[{POST_ID:"p"}]};
    if(sql.includes("FROM share_posts p")&&sql.includes("LEFT JOIN media_assets a")&&sql.includes("p.caption_text,"))return {rows:[{POST_ID:post?.postId||"p",CAPTION_TEXT:post?.captionText}]};
    if(sql.includes("FROM share_post_comments")&&sql.includes("parent_comment_id"))return {rows:comment?[{COMMENT_ID:comment.commentId,POST_ID:"p",COMMENT_TEXT:comment.commentText}]:[]};
    if(sql.includes("FROM share_thread_members m")&&sql.includes("share_threads t"))return {rows:[{THREAD_ID:"g"}]};
    return {rows:[]};
  });
  withConnection.mockImplementation(fn=>fn({execute,commit:vi.fn(),rollback:vi.fn()}));
});
it("rejects a changed session, an added recipient or an intervening block",async()=>{
  expect(()=>sendReview({...review,viewer:"me"},"rose")).toThrow();
  participants.push("extra");
  await expect(createCircleConversation(input)).rejects.toThrow("review_recipients_again");
  await expect(createConversationPost({...input,caption:"Hi"})).rejects.toThrow("refresh_recipients");
  participants.pop();blocked=true;
  await expect(createConversationComment({...input,postId:"p",commentText:"Hi"})).rejects.toThrow("refresh_recipients");
  expect(execute.mock.calls.some(([s])=>s.includes("INSERT INTO"))).toBe(false);
});
it("marks only an explicit pair direct and reconciles the same Home send once",async()=>{
  await createCircleConversation(input);
  expect(topic.conversationKind).toBe("direct");
  expect((await createCircleConversation(input)).replayed).toBe(true);
  expect(execute.mock.calls.filter(([s])=>s.includes("INSERT INTO share_conversations"))).toHaveLength(1);
});
it("returns the committed text on transport retries without a second write",async()=>{
  const message={...input,caption:"See you"};
  await createConversationPost(message);
  expect((await createConversationPost(message)).replayed).toBe(true);
  await expect(createConversationPost({...message,caption:"Changed"})).rejects.toThrow("send_conflict");
  expect(execute.mock.calls.filter(([s])=>s.includes("INSERT INTO share_posts"))).toHaveLength(1);
});
it("reconciles a lost photo reply response and prevents a second reply",async()=>{
  const note={...input,postId:"p",commentText:"I remember"};
  await createConversationComment(note);
  expect((await createConversationComment(note)).replayed).toBe(true);
  expect(execute.mock.calls.filter(([s])=>s.includes("INSERT INTO share_post_comments"))).toHaveLength(1);
});
