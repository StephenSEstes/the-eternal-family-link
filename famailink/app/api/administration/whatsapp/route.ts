import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { canAdministerInvites } from "@/lib/invite/store";
import { getConversationCircleForPerson } from "@/lib/conversations/store";
import { isRecord } from "@/lib/conversations/route-helpers";
import { prepareDirectUpload, finalizeImportAsset } from "@/lib/media/direct-upload.server";
import { checkAudience, existingPilot, prepareHistory, publishHistory, stagingTopic } from "@/lib/whatsapp/store";
import { mediaType, type Audience } from "@/lib/whatsapp/transcript";

export const maxDuration = 120;
const reply = (body: object, status=200) => NextResponse.json(body, { status, headers:{ "Cache-Control":"private, no-store" } });

export async function POST(request: NextRequest) {
  const {session, unauthorized} = await requireRouteSession(request);
  if (!session) return unauthorized;
  if (!await canAdministerInvites(session.personId)) return reply({error:"import_forbidden"},403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return reply({error:"invalid_import"},415);
  const raw = await request.text();
  if (Buffer.byteLength(raw) > 4_000_000) return reply({error:"invalid_import"},413);
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return reply({error:"invalid_import"},400); }
  if (!isRecord(body) || !isRecord(body.importScope)) return reply({error:"invalid_import"},400);
  const {circleId, members, source} = body.importScope;
  if (typeof circleId !== "string" || !circleId || circleId !== circleId.trim() ||
      typeof source !== "string" || !/^[a-f0-9]{64}$/.test(source) ||
      !Array.isArray(members) || !members.every(id=>typeof id === "string")) return reply({error:"invalid_import"},400);
  const scope: Audience = {circleId, members, source};
  try {
    const group = await getConversationCircleForPerson(circleId,session.personId);
    if (!group) return reply({error:"import_forbidden"},403);
    checkAudience(scope,group.members.map(m=>m.personId));
    if (await existingPilot()) return reply({error:"pilot_exists"},409);
    const upload = { session, circleId, conversationId:stagingTopic(session,scope) };
    switch (body.action) {
      case "prepare":
        if (typeof body.fileName !== "string" || !mediaType(body.fileName) || mediaType(body.fileName) !== body.mimeType) {
          return reply({error:"invalid_upload_metadata"},400);
        }
        return reply(await prepareDirectUpload(upload,{...body,album:undefined,caption:""}));
      case "finalize":
        return reply(await finalizeImportAsset(upload,body.ticket));
      case "check":
      case "publish": {
        const history = prepareHistory(body,scope);
        if (body.action === "check") return reply({count:history.messages.length});
        return reply(await publishHistory(session,group,scope,history),201);
      }
      default: return reply({error:"invalid_import"},400);
    }
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    if (code === "import_forbidden") return reply({error:code},403);
    if (code === "audience_changed" || code === "pilot_exists") return reply({error:code},409);
    if (["invalid_import","invalid_import_media","future_date","invalid_upload_ticket","invalid_upload_metadata",
      "upload_ticket_expired","upload_checksum_mismatch","upload_size_mismatch","upload_not_received"].includes(code)) {
      return reply({error:code},400);
    }
    console.error("WhatsApp import failed", (err as {code?:string}).code);
    return reply({error:"import_unavailable"},503);
  }
}
