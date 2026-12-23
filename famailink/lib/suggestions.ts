export const messageLimit = 1000;
export const categories = { idea: "Idea", improvement: "Improvement" };
export type Draft = { id: string; kind: keyof typeof categories; message: string };
export type Submission = Draft & { author: string; createdAt: string };
export type Suggestions = { admin: boolean; items: Submission[]; next: string | null };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function parseDraft(input: unknown): Draft | null {
  if (!input || typeof input !== "object") return null;
  const { id, kind, message } = input as Partial<Draft>;
  if (typeof id !== "string" || !uuid.test(id) || (kind !== "idea" && kind !== "improvement")
      || typeof message !== "string" || message.length > messageLimit || !message.trim()) return null;
  return { id, kind, message: message.trim() };
}

export function validCursor(cursor: string) {
  return cursor.length === 60 && uuid.test(cursor.slice(24))
    && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(cursor.slice(0,24));
}
