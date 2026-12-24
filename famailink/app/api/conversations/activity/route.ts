import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { withConnection } from "@/lib/oci/client";

// A short-lived connection carries only an opaque change token. Message content
// and read counts still go through fresh session and membership checks.
export const maxDuration = 30;
export const dynamic = "force-dynamic";
async function version(personId:string) {
  return withConnection(async connection=>{
    const result = await connection.execute(
      `SELECT t.thread_id, t.updated_at, m.muted_until, m.group_display_name,
              cm.conversation_id, cm.last_read_at, c.updated_at, c.conversation_status
         FROM share_thread_members m
         JOIN share_threads t ON t.thread_id=m.thread_id
         LEFT JOIN share_conversation_members cm ON cm.thread_id=t.thread_id AND cm.person_id=m.person_id
           AND LOWER(TRIM(NVL(cm.is_active,'TRUE'))) <> 'false'
         LEFT JOIN share_conversations c ON c.thread_id=t.thread_id AND c.conversation_id=cm.conversation_id
        WHERE m.person_id=:personId AND t.family_group_key='famailink-person'
          AND LOWER(TRIM(NVL(m.is_active,'TRUE'))) <> 'false'
          AND LOWER(TRIM(NVL(t.thread_status,'active'))) <> 'archived'
        ORDER BY t.thread_id, cm.conversation_id`, {personId});
    return createHash("sha256").update(JSON.stringify(result.rows)).digest("hex");
  });
}

export async function GET(request: NextRequest) {
  const {session,unauthorized}=await requireRouteSession(request);
  if (!session) return unauthorized;
  const { personId }=session;
  const fast = request.nextUrl.searchParams.get("share")==="1";
  const until = Date.now()+21000;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout>;
  const stop = () => { stopped=true; clearTimeout(timer); };
  const stream = new ReadableStream({
    start(controller) {
      request.signal.addEventListener("abort",stop,{once:true});
      const encode = new TextEncoder();
      let previous="";
      async function check() {
        if (stopped) return;
        if (Date.now()>=until) { stop(); controller.close(); return; }
        try {
          const next = await version(personId);
          if (stopped) return;
          if (previous!==next) controller.enqueue(encode.encode(`retry: 800\ndata: ${next}\n\n`));
          previous=next;
          // No database connection is held while waiting.
          timer=setTimeout(check,fast ? 1000 : 3500);
        } catch {
          if (!stopped) { stop(); controller.error(new Error("activity_unavailable")); }
        }
      }
      void check();
    },
    cancel:stop,
  });
  return new Response(stream,{headers:{"Content-Type":"text/event-stream","Cache-Control":"private, no-store, no-transform","X-Accel-Buffering":"no"}});
}
