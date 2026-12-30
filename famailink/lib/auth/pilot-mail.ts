import "server-only";

type Names={firstName:string;coordinator:string};
const escape=(v:string)=>v.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");

export function invitationMessage(link:string,names:Names={firstName:"there",coordinator:"Your relative"},message="") {
  const subject="Try Famailink with me";
  const intro=message.trim() || `Hi ${names.firstName}, ${names.coordinator} invited you to join Famailink.`;
  const setup="Open this on your phone and tap Get started. Choose Set up my passkey and follow your device’s prompts. You won’t need a password.";
  const note="This private link works once and expires in 30 minutes. Please don’t forward it.";
  const guide=`To send a private message, open Share, tap New conversation, search for ${names.coordinator}, choose their name, write your message and tap Send.`;
  return {
    subject,
    text:[intro,setup,"Get started\n"+link,note,guide].join("\n\n"),
    html:`<div style="font:16px/1.5 Arial,sans-serif;color:#163244;max-width:480px">
      <p style="white-space:pre-line">${escape(intro)}</p><p>${setup}</p>
      <p><a style="display:inline-block;padding:12px 26px;background:#0f7883;color:white;border-radius:10px;text-decoration:none;font-weight:bold" href="${link}">Get started</a></p>
      <p style="font-size:14px">${note}</p><p>${escape(guide)}</p></div>`,
  };
}

export function registrationMessage(recipient:"member"|"coordinator",stamp:string,names:Names){
  const when=new Date(stamp).toLocaleString("en-US",{dateStyle:"long",timeStyle:"long",timeZone:"America/Denver"});
  const event=recipient==="member"?"your Famailink account":`${names.firstName}’s Famailink account`;
  const other=recipient==="member"?names.coordinator:names.firstName;
  return {subject:"Famailink passkey confirmation",
    text:`A passkey was added to ${event} on ${when}. If this was expected, you’re all set. Otherwise, contact ${other} independently right away and have the passkey disabled.`};
}
