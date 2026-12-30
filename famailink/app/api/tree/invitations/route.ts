import { NextRequest, NextResponse } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { isGmailSendingConfigured, sendPlainTextEmail } from "@/lib/auth/email";
import { FamilyError } from "@/lib/family/network";
import { loadNetwork } from "@/lib/family/network.server";
import { invitationConfig } from "@/lib/auth/passkey-config";
import { LinkError, sendFirstInvitation } from "@/lib/auth/pilot-invitation";
import { issueMemberInvite, withdrawInvite } from "@/lib/invite/store";

const reply = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
export async function GET(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  try {
    return reply(await loadNetwork(session.personId));
  } catch {
    return reply({ message: "Family membership could not be loaded." }, 503);
  }
}

export async function POST(request: NextRequest) {
  const { session, unauthorized } = await requireRouteSession(request);
  if (!session) return unauthorized;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return reply({ message: "Invalid request." }, 400);
  const actor = session.personId;
  try {
    if (body.action === "withdraw" && typeof body.inviteId === "string") {
      await withdrawInvite(actor, body.inviteId);
      return reply({ ok: true });
    }
    if (
      (body.action !== "invite" && body.action !== "passkey") ||
      typeof body.personId !== "string" ||
      typeof body.message !== "string" ||
      !body.message.trim() ||
      body.message.length > 350
    )
      throw new FamilyError("Enter a short invitation message.");
    if (!isGmailSendingConfigured()) return reply({ message: "Email delivery is currently unavailable." }, 503);
    if(body.action==="passkey" || invitationConfig()){
      if(!body.personId.trim()) return reply({message:"Choose a relative."},400);
      await sendFirstInvitation(session,body.personId,body.message.trim());
      return reply({ok:true},201);
    }
    // Never build an activation link from a supplied Host header, or return the secret to the sender.
    const origin = new URL(process.env.FAMAILINK_APP_ORIGIN || "https://famailink-mvp.vercel.app");
    if (origin.protocol !== "https:") throw new Error("Invalid app origin");
    const invite = await issueMemberInvite(actor, session.userEmail, body.personId, String(body.email || ""));
    try {
      await sendPlainTextEmail({
        to: invite.address,
        subject: "An invitation to Famailink",
        text: [
          `${invite.sender} invited you to join Famailink as ${invite.recipient}.`,
          "Only accept if this profile belongs to you. Keep this link private. It expires in 14 days.",
          `${origin.origin}/invite/${invite.token}`,
          "Personal note from your relative",
          body.message.trim(),
        ].join("\n\n"),
      });
    } catch {
      await withdrawInvite(actor, invite.inviteId, true);
      return reply({ message: "Email delivery failed. Please retry." }, 502);
    }
    return reply({ ok: true }, 201);
  } catch (e) {
    if(e instanceof LinkError){
      if(e.message==="reauthenticate")return reply({message:"Sign in again and send within five minutes."},403);
      if(e.message==="pending")return reply({message:"An invitation is already active. Check the family tree."},409);
      if(e.message==="delivery")return reply({message:"Delivery failed. Please try again."},502);
      return reply({message:"Check the email on file and invitation eligibility before sending."},409);
    }
    return e instanceof FamilyError
      ? reply({ message: e.message }, 409)
      : reply({ message: "Could not finish. Refresh membership before trying again." }, 503);
  }
}
