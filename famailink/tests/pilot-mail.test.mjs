import { expect, it, vi } from "vitest";
import { sendPlainTextEmail } from "@/lib/auth/email";
import { invitationMessage } from "@/lib/auth/pilot-mail";

const send=vi.hoisted(()=>vi.fn());
vi.mock("googleapis",()=>({google:{
  auth:{OAuth2:class {setCredentials(){} }},
  gmail:()=>({users:{messages:{send}}}),
}}));

it("renders one private link in either mail format without contacting Gmail",async()=>{
  for(const key of ["SENDER_EMAIL","OAUTH_CLIENT_ID","OAUTH_CLIENT_SECRET","REFRESH_TOKEN"])
    vi.stubEnv("GMAIL_"+key,"sample@example.test");
  try{
    const link="https://family.example.test/welcome#"+"a".repeat(43);
    await sendPlainTextEmail({to:"recipient@example.test",...invitationMessage(link)});
    const message=Buffer.from(send.mock.calls[0][0].requestBody.raw,"base64url").toString("utf8");
    expect(message).toContain("To: recipient@example.test");
    expect(message).not.toMatch(/\r\n(?:Bcc|Cc):/i);
    const parts=message.split("--famailink-alternative").slice(1,-1)
      .map(s=>Buffer.from(s.split("\r\n\r\n")[1],"base64").toString("utf8"));
    expect(parts).toHaveLength(2);
    for(const body of parts){
      expect(body.split(link)).toHaveLength(2);
      expect(body).toContain("30 minutes");
      expect(body).not.toMatch(/username|reset/i);
    }
    expect(parts[1]).toContain('href="'+link+'">Get started</a>');
  }finally{vi.unstubAllEnvs();}
});
