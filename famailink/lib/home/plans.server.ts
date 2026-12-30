import "server-only";
type PlanReader={execute:(sql:string,params:Record<string,string>,options:object)=>Promise<{rows?:Row[]}>};
import oracledb from "oracledb";
import {withConnection} from "@/lib/oci/client";
import {enabled,announcementDirectory} from "./announcements.server";
import {memberGroups} from "./inbox.server";
import {homeProfiles} from "@/lib/access/preview";
import {recipients,parseSelection,type Directory} from "./audience";
import {libraryPhotos,photoId} from "@/lib/media/photo-access.server";
import {validDay,type GroupItem,type Profile} from "./calendar";
import {activeItem} from "./deck";
const format={outFormat:oracledb.OUT_FORMAT_OBJECT};
type Row=Record<string,string>;
const topicAccess=`EXISTS (SELECT 1 FROM share_conversations c JOIN share_conversation_members cm
  ON cm.thread_id=c.thread_id AND cm.conversation_id=c.conversation_id
  WHERE c.thread_id=i.thread_id AND c.conversation_id=i.topic_id AND cm.person_id=:viewer
    AND LOWER(TRIM(NVL(cm.is_active,'true')))<>'false' AND LOWER(TRIM(NVL(c.conversation_status,'active')))<>'archived')`;
const unblocked=(column:string)=>`NOT EXISTS (SELECT 1 FROM famailink_person_blocks b WHERE
  (b.blocker_person_id=:viewer AND b.blocked_person_id=${column}) OR (b.blocked_person_id=:viewer AND b.blocker_person_id=${column}))`;
export async function planRows(db:PlanReader,viewer:string,id?:string){
  const result=await db.execute(`WITH ${memberGroups}, eligible AS (${enabled})
    SELECT i.*,m.rsvp,m.remind_days,COALESCE(p.display_name,p.first_name,'Family member') AS display_name
    FROM famailink_calendar_items i JOIN famailink_calendar_members m ON i.item_id=m.item_id AND m.person_id=:viewer
    JOIN eligible a ON a.person_id=i.author_id JOIN people p ON p.person_id=i.author_id
    WHERE EXISTS(SELECT 1 FROM eligible WHERE person_id=:viewer)
    AND ${unblocked("i.author_id")}
    AND (i.thread_id IS NULL OR (EXISTS(SELECT 1 FROM member_groups g WHERE g.thread_id=i.thread_id)
      AND (i.topic_id IS NULL OR ${topicAccess})))
    ${id?"AND i.item_id=:id":""} ORDER BY i.updated_at DESC`,id?{viewer,id}:{viewer},format);
  return result.rows??[];
}
export function projectPlans(rows:Row[],viewer:string,profiles:Profile[]){
  const people=new Map(profiles.map(p=>[p.id,p]));
  const out:GroupItem[]=[];
  for(const row of rows){
    const mine=row.AUTHOR_ID===viewer;
    const person=people.get(row.AUTHOR_ID);
    if(!mine&&!row.THREAD_ID&&!(person?.subscribed&&person.canStories))continue;
    const photo=row.PHOTO_ID&&(mine||person?.canMedia)?
      "/api/welcome/photos?"+new URLSearchParams({viewer,owner:row.AUTHOR_ID,id:row.PHOTO_ID}):undefined;
    const base={id:row.ITEM_ID,author:row.DISPLAY_NAME,groupId:row.THREAD_ID||"",createdAt:row.CREATED_AT,
      title:row.TITLE,text:row.BODY_TEXT||"",plan:{mine,topic:row.TOPIC_ID||"",through:row.SHOW_THROUGH||"",
        rsvp:row.INVITE_RSVP==="Y",announced:row.ANNOUNCED==="Y",updated:row.UPDATED_AT,
        revision:Number(row.REVISION),response:row.RSVP||"",reminder:String(row.REMIND_DAYS??""),photo,photoId:mine?row.PHOTO_ID:undefined}};
    out.push(row.ITEM_KIND==="event"?{...base,kind:"event",date:row.EVENT_DAY,time:row.EVENT_TIME||"",location:row.LOCATION_LABEL||""}:
      {...base,kind:"announcement"});
  }
  return out;
}

export async function planDirectory(viewer:string,thread:string,topic:string):Promise<Directory|null>{
  if(!thread)return topic?null:announcementDirectory(viewer,true);
  const sql=`WITH ${memberGroups}, eligible AS (${enabled})
    SELECT m.person_id,COALESCE(p.display_name,p.first_name,'Family member') AS label
    FROM member_groups g JOIN share_thread_members m ON g.thread_id=m.thread_id
    JOIN eligible a ON a.person_id=m.person_id JOIN people p ON p.person_id=m.person_id
    WHERE g.thread_id=:thread AND LOWER(TRIM(NVL(m.is_active,'true')))<>'false'
    AND ${unblocked("m.person_id")}
    ${topic?`AND EXISTS(SELECT 1 FROM share_conversations c JOIN share_conversation_members cm
        ON cm.thread_id=c.thread_id AND cm.conversation_id=c.conversation_id
        WHERE c.thread_id=g.thread_id AND c.conversation_id=:topic AND cm.person_id=m.person_id
        AND LOWER(TRIM(NVL(cm.is_active,'true')))<>'false' AND LOWER(TRIM(NVL(c.conversation_status,'active')))<>'archived')`:""}
    ORDER BY label`;
  const rows=await withConnection(async db=>(await db.execute(sql,topic?{viewer,thread,topic}:{viewer,thread},format)).rows as Row[]);
  if(!rows.some(r=>r.PERSON_ID===viewer))return null;
  return {sides:[{id:"everyone",name:topic?"Conversation members":"Group members"}],
    people:rows.filter(r=>r.PERSON_ID!==viewer).map(r=>({id:r.PERSON_ID,name:r.LABEL,paths:[]}))};
}
export const myPhotos=(viewer:string,offset=0)=>libraryPhotos(viewer,new Map([[viewer,"You"]]),{sharedOnly:true,offset});
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export async function currentPlan(viewer:string,id:string){
  if(!uuid.test(id))return;
  const [profiles,rows]=await Promise.all([homeProfiles(viewer),withConnection(db=>planRows(db,viewer,id))]);
  return projectPlans(rows,viewer,profiles)[0];
}
export async function discussion(viewer:string,item:GroupItem){
  return withConnection(async db=>{
    const replies=(await db.execute(`SELECT r.reply_id,r.body_text,r.created_at,COALESCE(p.display_name,p.first_name,'Family member') AS label
      FROM famailink_calendar_replies r JOIN people p ON p.person_id=r.author_id
      JOIN (${enabled}) a ON a.person_id=r.author_id
      WHERE r.item_id=:id AND ${unblocked("r.author_id")} ORDER BY r.created_at,r.reply_id`,{viewer,id:item.id},format)).rows as Row[];
    const guests=item.plan?.mine?(await db.execute(`SELECT COALESCE(p.display_name,p.first_name,'Family member') AS label,m.rsvp
      FROM famailink_calendar_members m JOIN people p ON p.person_id=m.person_id
      WHERE m.item_id=:id AND m.person_id<>:viewer AND ${unblocked("m.person_id")} ORDER BY label`,{viewer,id:item.id},format)).rows as Row[]:[];
    return {replies:replies.map(r=>({id:r.REPLY_ID,text:r.BODY_TEXT,author:r.LABEL,stamp:r.CREATED_AT})),
      guests:guests.map(g=>({name:g.LABEL,rsvp:g.RSVP||""}))};
  });
}
type Input=Record<string,unknown>;
export async function writePlan(viewer:string,b:Input,today:string){
  const field=(key:string)=>typeof b[key]==="string"?b[key].trim():"";
  const id=field("id"),kind=field("kind"),op=field("op"),text=field("text"),title=field("title");
  if(!uuid.test(id)||text.length>500)return 400;
  const prior=op==="create"?undefined:await currentPlan(viewer,id);
  if(op!=="create"&&!prior?.plan)return 404;
  const stamp=new Date().toISOString();
  if(prior?.plan){
    if(b.revision!==prior.plan.revision)return 409;
    if(op==="reply"){
      const replyId=field("replyId");
      if(!text||!uuid.test(replyId))return 400;
      return withConnection(async db=>{
        try{
          await db.execute(`INSERT INTO famailink_calendar_replies(reply_id,item_id,author_id,body_text,created_at)
            VALUES(:replyId,:id,:viewer,:text,:stamp)`,{replyId,id,viewer,text,stamp},{autoCommit:true});
          return 200;
        }catch(e){
          if((e as {errorNum?:number}).errorNum!==1)throw e;
          return (await db.execute("SELECT 1 FROM famailink_calendar_replies WHERE reply_id=:replyId AND item_id=:id AND author_id=:viewer AND body_text=:text",{replyId,id,viewer,text})).rows.length?200:409;
        }
      });
    }
    if(op==="respond"){
      const response=field("response"),reminder=field("reminder");
      if(prior.kind!=="event"||!activeItem(prior,today,Date.now())||
        !["","yes","maybe","no"].includes(response)||response&&(!prior.plan.rsvp||prior.plan.mine)||
        !["","0","1","7"].includes(reminder))return 400;
      return withConnection(async db=>(await db.execute(`UPDATE famailink_calendar_members SET rsvp=:response,remind_days=:days
        WHERE item_id=:id AND person_id=:viewer AND EXISTS (SELECT 1 FROM famailink_calendar_items WHERE item_id=:id AND revision=:revision)`,
        {response,days:reminder?Number(reminder):null,id,viewer,revision:b.revision},{autoCommit:true})).rowsAffected===1?200:409);
    }
    if(op!=="edit"||!prior.plan.mine||kind!==prior.kind)return 403;
  }
  const event=kind==="event",day=field("date"),time=field("time"),place=field("location"),through=field("through");
  const photo=field("photo"),thread=field("groupId"),topic=field("topic");
  if(!title||title.length>80||thread.length>128||topic.length>128||topic&&!thread||
    (event?!validDay(day)||day<today||place.length>90||time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time):
      kind!=="announcement"||!text||!validDay(through)||through<today))return 400;
  if(photo&&(!photoId.test(photo)||!(await libraryPhotos(viewer,new Map([[viewer,"You"]]),{one:{owner:viewer,id:photo},sharedOnly:true})).length))return 400;
  const values={title,text,eventDay:event?day:null,eventTime:event?time:null,place:event?place:null,through:event?null:through,
    announced:event&&b.announce===true?"Y":"N",invites:event&&b.rsvp===true?"Y":"N",photo,stamp,id,viewer};
  if(prior){
    return withConnection(async db=>{
      const result=await db.execute(`UPDATE famailink_calendar_items SET title=:title,body_text=:text,event_day=:eventDay,
        event_time=:eventTime,location_label=:place,show_through=:through,announced=:announced,invite_rsvp=:invites,
        photo_id=:photo,updated_at=:stamp,revision=revision+1 WHERE item_id=:id AND author_id=:viewer AND revision=:revision`,
        {...values,revision:b.revision},{autoCommit:false});
      if(!result.rowsAffected){await db.rollback();return 409;}
      if(prior.kind==="event"&&(values.invites==="N"||prior.date!==day||prior.time!==time))
        await db.execute("UPDATE famailink_calendar_members SET rsvp=NULL WHERE item_id=:id",{id},{autoCommit:false});
      await db.commit();return 200;
    });
  }
  const selection=parseSelection(b.selection);
  const directory=await planDirectory(viewer,thread,topic);
  if(!selection||!directory||!Array.isArray(b.recipientIds))return 400;
  const ids=recipients(directory,selection).map(p=>p.id).sort();
  if(!ids.length||JSON.stringify(ids)!==JSON.stringify([...b.recipientIds].sort()))return 409;
  return withConnection(async db=>{
    try{
      await db.execute(`INSERT INTO famailink_calendar_items(item_id,author_id,item_kind,thread_id,topic_id,title,body_text,event_day,event_time,
        location_label,show_through,announced,invite_rsvp,photo_id,created_at,updated_at)
        VALUES(:id,:viewer,:kind,:thread,:topic,:title,:text,:eventDay,:eventTime,:place,:through,:announced,:invites,:photo,:stamp,:stamp)`,
        {...values,kind,thread,topic},{autoCommit:false});
      const written=await db.executeMany(`INSERT INTO famailink_calendar_members(item_id,person_id)
        SELECT :id,:person FROM (${enabled}) WHERE person_id=:person AND ${unblocked(":person")}`,
        [viewer,...ids].map(person=>({id,person,viewer})),{autoCommit:false});
      if(written.rowsAffected!==ids.length+1){await db.rollback();return 409;}
      await db.commit();return 200;
    }catch(e){
      await db.rollback();
      if((e as {errorNum?:number}).errorNum!==1)throw e;
      const row=(await planRows(db,viewer,id))[0];
      const saved=(await db.execute("SELECT person_id FROM famailink_calendar_members WHERE item_id=:id ORDER BY person_id",{id})).rows.map((r:string[])=>r[0]).sort();
      return row?.AUTHOR_ID===viewer&&row.ITEM_KIND===kind&&row.TITLE===title&&(row.BODY_TEXT||"")===text&&
        row.EVENT_DAY===(values.eventDay||null)&&row.SHOW_THROUGH===values.through&&(row.EVENT_TIME||"")===(values.eventTime||"")&&
        (row.LOCATION_LABEL||"")===(values.place||"")&&row.ANNOUNCED===values.announced&&row.INVITE_RSVP===values.invites&&
        (row.THREAD_ID||"")===thread&&(row.TOPIC_ID||"")===topic&&(row.PHOTO_ID||"")===photo&&
        JSON.stringify(saved)===JSON.stringify([viewer,...ids].sort())?200:409;
    }
  });
}
