export const PILOT_ID = "conv-whatsapp-pilot-v1";
export const MAX_TEXT = 3 * 1024 * 1024;
export const MAX_FILES = 500;
export type DateOrder = "MDY" | "DMY";
export type Message = { at: string; sender: string; body: string; file: string; omitted: boolean };
export type Audience = { circleId: string; members: string[]; source: string };
export type Group = { circleId: string; title: string; members: { personId: string; displayName: string }[] };

export function fileKey(name: string) {
  return name.trim().normalize("NFC").toLowerCase();
}

const mime: Record<string, string> = {
  jpg:"image/jpeg", jpeg:"image/jpeg", png:"image/png", gif:"image/gif", webp:"image/webp",
  heic:"image/heic", heif:"image/heif", mp4:"video/mp4", mov:"video/quicktime", m4v:"video/mp4",
  webm:"video/webm", "3gp":"video/3gpp", opus:"audio/ogg", ogg:"audio/ogg", mp3:"audio/mpeg",
  wav:"audio/wav", m4a:"audio/mp4", aac:"audio/aac", pdf:"application/pdf", txt:"text/plain",
  csv:"text/csv", rtf:"application/rtf", doc:"application/msword", xls:"application/vnd.ms-excel",
  ppt:"application/vnd.ms-powerpoint", docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
export function mediaType(name: string) {
  const ext = fileKey(name).match(/\.([a-z0-9]+)$/)?.[1] ?? "";
  return Object.hasOwn(mime, ext) ? mime[ext] : "";
}

// WhatsApp exports wall times without an offset. Reconstruct them in the
// selected zone, independent of the server's clock and historical DST changes.
function localClock(zone: string) {
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: zone, year:"numeric", month:"2-digit",
    day:"2-digit", hour:"2-digit", minute:"2-digit", second:"2-digit", hourCycle:"h23" });
  let offset = 0;
  return (wall: number) => {
    for (let pass = 0; pass < 3; pass++) {
      const stamp = wall - offset;
      const [m,d,y,h,min,s] = fmt.format(stamp).match(/\d+/g)!.map(Number);
      const displayed = Date.UTC(y,m-1,d,h,min,s);
      if (displayed === wall) return new Date(stamp).toISOString();
      offset = displayed - stamp;
    }
    throw new Error("A message time doesn’t exist in this time zone. Check the export time zone.");
  };
}

// Android: 12/25/24, 3:05 PM - Name: …
// iOS: [25/12/2024, 15:05:01] Name: …
const header = /^\[?(\d{1,4})[./-](\d{1,2})[./-](\d{1,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?[\s.]*m\.?)?(?:\]\s*|\s+[-–]\s+)(.*)$/i;

export function parseTranscript(text: string, order: DateOrder, zone: string) {
  if (order !== "MDY" && order !== "DMY") throw new Error("Select a date order.");
  if (new TextEncoder().encode(text).length > MAX_TEXT) throw new Error("Choose a transcript up to 3 MiB.");
  const clock = localClock(zone);
  const messages: Message[] = [];
  const senders = new Set<string>();
  let notices = 0;
  let current: Message | undefined;
  for (const raw of text.replace(/^\uFEFF/, "").split(/\r\n?|\n/)) {
    const line = raw.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "");
    const match = header.exec(line);
    if (!match) {
      if (current) current.body += "\n" + line;
      else if (!notices && line.trim()) throw new Error("Expected a WhatsApp text export starting with a date and time.");
      continue;
    }
    const [,a,b,c,h,mi,sec,am,content] = match;
    const [year,month,day] = a.length === 4 ? [+a,+b,+c] : [+c,order === "MDY" ? +a : +b,order === "MDY" ? +b : +a];
    const y = year < 100 ? year + 2000 : year;
    const hour = am ? +h % 12 + (/p/i.test(am) ? 12 : 0) : +h;
    const wall = Date.UTC(y,month-1,day,hour,+mi,Number(sec || 0));
    if (y < 2009 || y > 9999 || month < 1 || month > 12 || day < 1 || new Date(wall).getUTCDate() !== day
      || (am ? +h < 1 || +h > 12 : +h > 23) || +mi > 59 || Number(sec) > 59) {
      throw new Error("Invalid date or time near " + a + "/" + b + "/" + c + ". Check month/day order.");
    }
    const author = /^(.+?):(?:\s|$)(.*)$/.exec(content);
    if (!author || !author[1].trim()) { current = undefined; notices++; continue; }
    const sender = author[1].trim();
    if (sender.length > 120) throw new Error("A sender label exceeds 120 characters.");
    senders.add(sender);
    current = { at:clock(wall), sender, body:author[2], file:"", omitted:false };
    messages.push(current);
    if (messages.length > 10000) throw new Error("The pilot supports up to 10,000 messages. Choose a smaller export.");
  }
  if (!messages.length) throw new Error("No messages with senders were found. Choose a WhatsApp chat export.");
  for (const m of messages) {
    const first = m.body.split("\n",1)[0].trim();
    const file = /^<attached:\s*([^<>]+)>$/i.exec(first)?.[1] ?? /^(.+?)\s+\(file attached\)$/i.exec(first)?.[1];
    if (file) {
      m.file = file.trim();
      m.body = m.body.slice(m.body.indexOf(first) + first.length).trim();
    } else {
      m.omitted = /^(?:<media omitted>|(?:image|video|audio|document|sticker|gif|voice message|media) omitted)$/i.test(first);
      m.body = m.body.trim();
    }
    if (!m.file && !m.body) m.body = "[Empty message]";
    if (new TextEncoder().encode(m.body + m.file).length > 32000) {
      throw new Error("A message exceeds the pilot limit of 32,000 bytes. Choose a smaller export.");
    }
  }
  messages.sort((a,b) => a.at.localeCompare(b.at));
  return { messages, senders:[...senders], notices };
}
