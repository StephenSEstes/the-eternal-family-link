type Connection = { execute: (sql: string, binds: Record<string, string>, options?: Record<string, unknown>) => Promise<{ rows?: Record<string, unknown>[] }> };

// Caller holds this lock until the post insert and activity updates commit together.
export async function lockUploadPublication(connection: Connection, input: { fileId: string; circleId: string; conversationId: string; personId: string }, options: Record<string, unknown>) {
  const locked = await connection.execute("SELECT file_id FROM media_assets WHERE file_id = :fileId FOR UPDATE", { fileId: input.fileId }, options);
  if (!locked.rows?.length) throw new Error("upload_asset_missing");
  return findUploadPostId(connection, input, options);
}

export async function findUploadPostId(connection: Connection, input: { fileId: string; circleId: string; conversationId: string; personId: string }, options: Record<string, unknown>) {
  const result = await connection.execute(`SELECT post_id, post_status, thread_id, conversation_id, author_person_id
    FROM share_posts WHERE file_id = :fileId`, { fileId: input.fileId }, options);
  const post = result.rows?.[0];
  if (!post) return "";
  if (String(post.THREAD_ID) !== input.circleId || String(post.CONVERSATION_ID) !== input.conversationId || String(post.AUTHOR_PERSON_ID) !== input.personId) throw new Error("upload_scope_mismatch");
  if (String(post.POST_STATUS).toLowerCase() === "deleted") throw new Error("upload_post_removed");
  return String(post.POST_ID);
}
