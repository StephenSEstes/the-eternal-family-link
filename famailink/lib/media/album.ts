export const MAX_ATTACHMENTS = 20;
export type AlbumPosition = { id: string; index: number };
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

export function albumPath(value: unknown): string {
  if (value === undefined) return "";
  const album = value as Partial<AlbumPosition> | null;
  if (!album || typeof album.id !== "string" || !uuid.test(album.id)
    || typeof album.index !== "number" || !Number.isInteger(album.index) || album.index < 0 || album.index >= MAX_ATTACHMENTS) {
    throw new Error("invalid_upload_metadata");
  }
  return `album-${album.id}/${album.index}/`;
}

type MediaPost = { authorPersonId: string; caption: string; media: { originalObjectKey: string } | null };

// The server puts the album and ordinal in signed keys only for multi-file sends.
// Use the full group/topic prefix and author to isolate otherwise identical IDs.
export function albumOf(post: MediaPost) {
  const match = post.media?.originalObjectKey?.match(/^(.*\/famailink\/share\/original\/[^/]+\/[^/]+\/album-([a-f0-9-]+))\/(\d+)\/mfile-[a-f0-9]{16}\/[^/]+$/);
  if (!match || !uuid.test(match[2]) || Number(match[3]) >= MAX_ATTACHMENTS) return null;
  return { key: JSON.stringify([match[1], post.authorPersonId, post.caption]), index: Number(match[3]) };
}

export function groupMediaPosts<T extends MediaPost>(posts: T[]) {
  const groups: T[][] = [];
  const albums = new Map<string, T[]>();
  for (const post of posts) {
    const album = albumOf(post);
    if (!album) { groups.push([post]); continue; }
    let group = albums.get(album.key);
    if (!group) {
      group = [];
      albums.set(album.key, group);
      groups.push(group);
    }
    group.push(post);
  }
  for (const group of albums.values()) {
    group.sort((a, b) => albumOf(a)!.index - albumOf(b)!.index);
  }
  return groups;
}
