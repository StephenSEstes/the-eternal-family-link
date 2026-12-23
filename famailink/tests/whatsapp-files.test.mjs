import { expect, it } from "vitest";
import { ZipWriter, BlobWriter, TextReader } from "@zip.js/zip.js";
import { parseTranscript } from "@/lib/whatsapp/transcript";
import { openExport, matchFiles } from "@/lib/whatsapp/files";

const android = "12/31/24, 11:59 PM - Messages are encrypted\n1/1/25, 12:01 AM - Pat: Happy new year!\nSecond line\n1/1/25, 12:02 AM - Kim: IMG-1.jpg (file attached)\nFamily photo\n1/1/25, 12:02 AM - Kim: <Media omitted>";
const ios = "[15/07/2025, 18:01:05] Sam: \u200e<attached: 00001-AUDIO.opus>\n[01/01/2025, 9:02:03\u202fAM] Mo: Hi";
it("parses Android multiline, notices, captions, omissions and midnight", () => {
  const parsed = parseTranscript(android,"MDY","America/Denver");
  expect(parsed.notices).toBe(1);
  expect(parsed.senders).toEqual(["Pat","Kim"]);
  expect(parsed.messages[0]).toMatchObject({at:"2025-01-01T07:01:00.000Z",body:"Happy new year!\nSecond line"});
  expect(parsed.messages[1]).toMatchObject({file:"IMG-1.jpg",body:"Family photo"});
  expect(parsed.messages[2].omitted).toBe(true);
});
it("orders iPhone dates with directional marks, narrow spaces and historical daylight time",()=>{
  const parsed=parseTranscript(ios,"DMY","America/Denver");
  expect(parsed.messages.map(m=>m.at)).toEqual(["2025-01-01T16:02:03.000Z","2025-07-16T00:01:05.000Z"]);
  expect(parsed.messages[1].file).toBe("00001-AUDIO.opus");
  expect(()=>parseTranscript(ios,"MDY","UTC")).toThrow(/order/);
  expect(()=>parseTranscript("not a chat","MDY","UTC")).toThrow();
});
it("opens a real ZIP and reads only linked entries after preview",async()=>{
  const zip = new ZipWriter(new BlobWriter("application/zip"),{useWebWorkers:false});
  for(const [name,data] of [["_chat.txt",ios],["Media/00001-AUDIO.opus","sample"],["other.jpg","ignore"]]) {
    await zip.add(name,new TextReader(data));
  }
  const archive=await openExport([new File([await zip.close()],"sample.zip")]);
  const review=matchFiles(parseTranscript(archive.text,"DMY","UTC").messages,archive.files);
  expect(review.selected.size).toBe(1);
  const file=await review.selected.get("00001-audio.opus").read();
  expect(file.type).toBe("audio/ogg");
  expect(await file.text()).toBe("sample");
});
it("rejects ambiguous file names and distinguishes missing, unsupported and oversized files",async()=>{
  const chat=new File([android],"export.txt");
  await expect(openExport([chat,new File(["a"],"x.jpg"),new File(["b"],"X.JPG")])).rejects.toThrow(/Duplicate/);
  const archive=await openExport([chat,new File(["a"],"test.exe")]);
  archive.files.set("big.mp4",{size:101*1048576,name:"big.mp4"});
  const result=matchFiles([{file:"big.mp4"},{file:"test.exe"},{file:"missing.jpg"}],archive.files);
  expect(result.missing).toBe(3);
  expect(result.selected.size).toBe(0);
});
