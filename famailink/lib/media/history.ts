export type MemoryRef = {post:string;reply:string};
export type Recollection=MemoryRef & {
  file:string; circle:string; topic:string; group:string; subject:string; photo:string; title:string;
  caption:string; photographer:string; date:string; precision:string; place:string;
  contributor:string; words:string; time:string;
};
export type HistoryPage={items:Recollection[];more:boolean};
export const shareSource=(m:Recollection)=>"/conversations?"+new URLSearchParams({
  circleId:m.circle,conversationId:m.topic,postId:m.post,commentId:m.reply
});
export const sourcePath=(post:string,reply:string)=>"/memories?"+new URLSearchParams({post,reply});
