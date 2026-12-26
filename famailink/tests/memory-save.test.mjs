import { expect, it, vi } from "vitest";
import { withConnection } from "@/lib/oci/client";
import { replaceConversationPostTags } from "@/lib/conversations/store";

vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
vi.mock("@/lib/media/memories.server", () => ({
  photoPeople: async () => [{ personId: "sam", displayName: "Sam" }],
}));

it("saves confirmed placements with the original metadata under one lock and rejects stale edits", async () => {
  const writes = [];
  let revision = 0;
  let member = true;
  const commit = vi.fn();
  const execute = async (sql, binds) => {
    if (sql.includes("FROM share_conversation_members cm"))
      return { rows: member ? [{ CONVERSATION_ID: "c", THREAD_ID: "g" }] : [] };
    if (sql.includes("FROM share_posts p"))
      return { rows: [{ MEDIA_ID: "m", FILE_ID: "f", MEDIA_KIND: "image" }] };
    if (sql.includes("FOR UPDATE")) return { rows: [{ MEDIA_ID: "m" }] };
    if (sql.includes("SELECT revision")) return { rows: revision ? [{ REVISION: revision }] : [] };
    if (sql.includes("FROM media_links l")) return { rows: [] };
    if (sql.includes("FROM people")) return { rows: [{ PERSON_ID: "sam", DISPLAY_NAME: "Sam" }] };
    if (!sql.startsWith("CREATE")) writes.push({ sql, binds });
    return {};
  };
  withConnection.mockImplementation(fn => fn({ execute, commit }));
  const input = {
    actor: { personId: "me" }, circleId: "g", conversationId: "c", postId: "p",
    label: "Family", description: "At the lake", photoDate: "1987", personIds: ["sam"],
    review: { revision: 0, precision: "approx", source: "manual",
      faces: [{ personId: "sam", x: .25, y: .5, width: .2, height: .2 }] },
  };
  const details={landmark:"Radcliffe Camera",location:"Oxford, England",camera:"iPhone",photographer:"Amy",
    evidence:{landmark:"landmark",location:"gps",camera:"camera",photographer:"contributor"}};
  const result = await replaceConversationPostTags({...input,review:{...input.review,details}});
  expect(writes.find(w=>w.sql.includes("details_json")).binds).toEqual({fileId:"f",details:JSON.stringify(details)});
  expect(result.media.photoDate).toBe("Around 1987");
  expect(writes.find(w=>w.sql.includes("INSERT INTO famailink_photo_faces")).binds)
    .toEqual({ fileId: "f", personId: "sam", x: .25, y: .5, w: .2, h: .2 });
  expect(writes.find(w=>w.sql.includes("UPDATE media_assets")).binds.photoDate).toBe("1987");
  expect(writes.find(w=>w.sql.includes("MERGE INTO media_links")).binds.personId).toBe("sam");
  expect(writes.some(w=>w.sql.includes("original_object_key"))).toBe(false);
  revision = 1;
  writes.length=0;
  await replaceConversationPostTags({...input,review:{...input.review,revision}});
  expect(writes.some(w=>w.sql.includes("details_json"))).toBe(false);
  commit.mockClear();
  writes.length = 0;
  await expect(replaceConversationPostTags(input)).rejects.toThrow("stale_photo");
  await expect(replaceConversationPostTags({...input,review:undefined})).rejects.toThrow("stale_photo");
  await expect(replaceConversationPostTags({...input,review:{...input.review,revision},personIds:["other"]}))
    .rejects.toThrow("tagged_person_not_found");
  member = false;
  await expect(replaceConversationPostTags(input)).rejects.toThrow("not_member");
  expect(commit).not.toHaveBeenCalled();
  expect(writes).toEqual([]);
});
