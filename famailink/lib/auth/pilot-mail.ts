import "server-only";

export function invitationMessage(link:string) {
  const subject="Try Famailink with me";
  const greeting="Hi Ruth,";
  const intro="Will you help me test Famailink? Tap below on your phone. You won’t need a password.";
  const note="This private link works once and expires in 30 minutes. Please don’t forward it.";
  return {
    subject,
    text:[greeting,intro,"Get started\n"+link,note,"Thanks!\nSteve"].join("\n\n"),
    html:`<div style="font:16px/1.5 Arial,sans-serif;color:#163244;max-width:480px">
      <p>${greeting}</p><p>${intro}</p>
      <p><a style="display:inline-block;padding:12px 26px;background:#0f7883;color:white;border-radius:10px;text-decoration:none;font-weight:bold" href="${link}">Get started</a></p>
      <p style="font-size:14px">${note}</p><p>Thanks!<br>Steve</p></div>`,
  };
}

export function registrationMessage(recipient:"member"|"coordinator",stamp:string){
  const when=new Date(stamp).toLocaleString("en-US",{dateStyle:"long",timeStyle:"long",timeZone:"America/Denver"});
  return recipient==="member" ? {
    subject:"Your new Famailink passkey",
    text:`Hi Ruth,\n\nA passkey was added to your Famailink account on ${when}. If that was you, you’re all set.\n\nIf you didn’t add it, call Steve at his usual number right away so the passkey can be disabled.`,
  } : {
    subject:"Ruth added a Famailink passkey",
    text:`Hi Steve,\n\nA passkey was added to Ruth’s Famailink account on ${when}.\n\nIf this was unexpected, call Ruth at her usual number. If she didn’t add it, have the passkey disabled immediately.`,
  };
}
