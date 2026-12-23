import { DEFAULT_MAX_MEDIA_BYTES, MAX_VIDEO_BYTES } from "@/lib/media/upload";
import { fileKey, MAX_FILES, MAX_TEXT, mediaType, type Message } from "./transcript";

type SourceFile = { name: string; size: number; read: () => Promise<File> };
const maxTotal = 1024 ** 3;

export async function openExport(selection: File[]) {
  const files = new Map<string, SourceFile>();
  let total = 0;
  function add(item: SourceFile) {
    const key = fileKey(item.name);
    if (!key || files.has(key)) throw new Error("Duplicate or blank filenames. Choose one export with unique attachment names.");
    total += item.size;
    if (files.size >= 5000 || total > maxTotal) throw new Error("The pilot supports up to 5,000 files and 1 GiB unpacked.");
    files.set(key, item);
  }
  const archives = selection.filter(f => /\.zip$/i.test(f.name));
  if (archives.length) {
    if (selection.length !== 1 || archives[0].size > maxTotal) throw new Error("Choose a single ZIP up to 1 GiB, or select the extracted files together.");
    const { ZipReader, BlobReader } = await import("@zip.js/zip.js");
    const zip = new ZipReader(new BlobReader(archives[0]), { useWebWorkers:false, checkSignature:true });
    try {
      for await (const entry of zip.getEntriesGenerator()) {
        if (entry.directory || entry.filename.startsWith("__MACOSX/")) continue;
        if (entry.encrypted || entry.filename.split(/[\\/]/).includes("..")) throw new Error("Choose an unencrypted WhatsApp export without unsafe paths.");
        const name = entry.filename.split(/[\\/]/).pop()!;
        const size = entry.uncompressedSize;
        add({ name, size, read: async () => {
          let bytes = 0;
          const parts: BlobPart[] = [];
          await entry.getData(new WritableStream<Uint8Array>({
            write(chunk) {
              bytes += chunk.length;
              if (bytes > size) throw new Error("The ZIP entry exceeds its declared size.");
              parts.push(chunk.slice());
            },
          }));
          if (bytes !== size) throw new Error("Incomplete attachment in ZIP.");
          return new File(parts, name, { type: mediaType(name) });
        } });
      }
    } finally {
      await zip.close();
    }
  } else {
    for (const f of selection) add({ name:f.name, size:f.size, read:async () => new File([f], f.name, {type:mediaType(f.name)}) });
  }
  const texts = [...files.values()].filter(f => /\.txt$/i.test(f.name));
  const chats = texts.filter(f => /^(?:_chat\.txt|whatsapp chat .+\.txt)$/i.test(f.name));
  const chat = chats.length === 1 ? chats[0] : texts.length === 1 ? texts[0] : null;
  if (!chat) throw new Error("Select exactly one WhatsApp chat text file and its attachments.");
  if (chat.size > MAX_TEXT) throw new Error("The transcript exceeds the 3 MiB pilot limit.");
  files.delete(fileKey(chat.name));
  const text = new TextDecoder("utf-8", { fatal:true }).decode(await (await chat.read()).arrayBuffer());
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  const source = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2,"0")).join("");
  return { text, files, source };
}

export function matchFiles(messages: Message[], files: Map<string, SourceFile>) {
  const selected = new Map<string, SourceFile>();
  const skipped = new Map<string, string>();
  let missing = 0, bytes = 0;
  for (const message of messages) {
    if (message.omitted) missing++;
    if (!message.file) continue;
    const key = fileKey(message.file);
    const f = files.get(key);
    const type = mediaType(key);
    const limit = type.startsWith("video/") ? MAX_VIDEO_BYTES : DEFAULT_MAX_MEDIA_BYTES;
    if (!f || !type || f.size > limit || !f.size || f.name.length > 256) {
      missing++;
      skipped.set(message.file, !f ? "missing" : !type ? "unsupported type" : "outside upload limits");
    } else if (!selected.has(key)) {
      selected.set(key, f);
      bytes += f.size;
    }
  }
  if (selected.size > MAX_FILES) throw new Error("Select up to 500 linked attachments for this pilot.");
  return { selected, skipped, missing, bytes };
}
