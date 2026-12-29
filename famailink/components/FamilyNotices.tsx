import Link from "next/link";
import { familyBoard, processDue } from "@/lib/family/changes.server";

export async function FamilyNotices({ viewer }: { viewer: string }) {
  try {
    await processDue();
    const { items, units, suggestions } = await familyBoard(viewer);
    const open = items.filter((i) => i.canObject || i.canReview);
    const need = units.some((u) => u.needsAdmin);
    const deadline = open
      .map((i) => (i.canObject ? i.due : ""))
      .filter(Boolean)
      .sort()[0];
    return (
      <aside data-requests={open.length} className="family-notices" aria-label="Family notifications">
        <Link href="/family">{need ? "Family administrator needed" : "Family administration"}</Link>
        {!!open.length && (
          <Link href="/family?tab=requests">
            {open.length} family {open.length === 1 ? "request" : "requests"}
            {deadline
              ? " · Object before " + new Date(deadline).toLocaleString("en-US", { timeZone: "UTC" }) + " UTC"
              : ""}
          </Link>
        )}
        {!!suggestions.length && (
          <Link href="/family?tab=life">
            Only you · {suggestions.length} life event {suggestions.length === 1 ? "suggestion" : "suggestions"}
          </Link>
        )}
      </aside>
    );
  } catch {
    return (
      <aside className="family-notices">
        <Link href="/family">Family administration</Link>
        <small>Family notices unavailable. Open to retry.</small>
      </aside>
    );
  }
}
