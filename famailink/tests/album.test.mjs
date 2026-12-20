import { afterEach, expect, it, vi } from "vitest";
import { albumPath, albumOf, groupMediaPosts } from "@/lib/media/album";
import { attachmentError } from "@/lib/media/attachment";
import { validateUploadInput } from "@/lib/media/upload";

const id = "b9442b36-db36-4ae3-89c6-9c4580a203ad";
function post(index, authorPersonId = "alice", topic = "one", caption = "Trip") {
  const path = albumPath(index === undefined ? undefined : { id, index });
  return { authorPersonId, caption, media: {
    originalObjectKey: `private/famailink/share/original/group/${topic}/${path}mfile-9999999999999999/photo.jpg`,
  } };
}

it("regroups saved items by topic, sender and caption in selection order after a late retry", () => {
  const first = post(0), second = post(1), third = post(2);
  const text = { ...first, media: null }, legacy = post();
  const otherSender = post(3, "bob"), otherTopic = post(4, "alice", "two"), otherCaption = post(5, "alice", "one", "Other");
  const loaded = [second, text, third, otherSender, first, legacy, otherTopic, otherCaption];
  expect(groupMediaPosts(JSON.parse(JSON.stringify(loaded)))).toEqual([
    [first, second, third], [text], [otherSender], [legacy], [otherTopic], [otherCaption],
  ]);
  expect(albumOf(legacy)).toBeNull();
});
it("only accepts a bounded integer position and a random UUID", () => {
  expect(albumPath({ id, index: 19 })).toBe(`album-${id}/19/`);
  for (const bad of [null, { id: "../other", index: 0 }, ...[-1, 20, 3.5, "1"].map(index => ({ id, index }))]) {
    expect(() => albumPath(bad)).toThrow("invalid_upload_metadata");
  }
});

afterEach(() => vi.unstubAllEnvs());
it("raises only direct video limits, honoring stricter server settings", () => {
  vi.stubEnv("EFL_MEDIA_MAX_BYTES", "");
  const mib = 1024 * 1024;
  for (const [type, max] of [["image/jpeg", 40], ["video/mp4", 100]]) {
    for (const extra of [0, 1]) {
      const size = max * mib + extra;
      expect(attachmentError({ type, size }) === "").toBe(extra === 0);
      expect(validateUploadInput({ direct: true, byteLength: size, mimeType: type }).ok).toBe(extra === 0);
    }
  }
  const video = { byteLength: 41 * mib, mimeType: "video/mp4" };
  expect(validateUploadInput(video).ok).toBe(false);
  vi.stubEnv("EFL_MEDIA_MAX_BYTES", String(40 * mib));
  expect(validateUploadInput({ ...video, direct: true }).ok).toBe(false);
});
