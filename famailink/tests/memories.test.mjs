import { it, expect, beforeEach, vi } from "vitest";
import { captureDate, validDate, validReview, pointAt, emptyDetails } from "@/lib/media/memories";
import { GET, POST } from "@/app/api/memories/route";
import { requireRouteSession } from "@/lib/auth/guards";
import { loadMemory, memorySource } from "@/lib/media/memories.server";
import { analyzeMemory } from "@/lib/media/memory-analysis.server";
vi.mock("next/server", () => ({ NextResponse: Response }));
vi.mock("@/lib/auth/guards", () => ({ requireRouteSession: vi.fn() }));
vi.mock("@/lib/media/memories.server", () => ({ loadMemory: vi.fn(), memorySource: vi.fn() }));
vi.mock("@/lib/media/memory-analysis.server", () => ({ analyzeMemory: vi.fn() }));

const request = () =>
  Object.assign(
    new Request("https://test/api/memories", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ match: false }),
    }),
    { nextUrl: new URL("https://test/api/memories?fileId=file&postId=post") },
  );
beforeEach(() => {
  vi.resetAllMocks();
  requireRouteSession.mockResolvedValue({ session: { personId: "viewer" } });
});
it("requires an authorized source before reading bytes, and rechecks after recognition", async () => {
  requireRouteSession.mockResolvedValueOnce({ unauthorized: new Response(null, { status: 401 }) });
  expect((await GET(request())).status).toBe(401);
  expect(memorySource).not.toHaveBeenCalled();
  expect((await POST(request())).status).toBe(404);
  expect(loadMemory).not.toHaveBeenCalled();
  expect(analyzeMemory).not.toHaveBeenCalled();
  memorySource.mockResolvedValueOnce({ FILE_ID: "file" }).mockResolvedValueOnce(null);
  analyzeMemory.mockResolvedValue({ faces: [] });
  expect((await POST(request())).status).toBe(404);
  expect(analyzeMemory).toHaveBeenCalledWith("viewer", { FILE_ID: "file" }, false, false, false);
  memorySource.mockResolvedValue({ FILE_ID: "file" });
  expect((await POST(request())).headers.get("cache-control")).toContain("no-store");
});
it("keeps tap locations proportional and rejects unknown IDs, duplicates and invalid geometry", () => {
  const region = pointAt(90, 60, { left: 10, top: 10, width: 320, height: 100 });
  expect(region).toMatchObject({ x: 0.25, y: 0.5 });
  const face = { ...region, personId: "a" };
  const review = { revision: 0, precision: "approx", source: "manual", faces: [face] };
  expect(validReview(review, ["a"], "1987")).toBe(true);
  for (const faces of [
    [face, face],
    [{ ...face, x: 1.2 }],
    [{ ...face, y: NaN }],
    [{ ...face, width: 0 }],
    [{ ...face, personId: "b" }],
  ])
    expect(validReview({ ...review, faces }, ["a"], "1987")).toBe(false);
  expect(validReview({ ...review, revision: -1 }, ["a"], "1987")).toBe(false);
  const details={...emptyDetails(),landmark:"Radcliffe Camera",evidence:{landmark:"landmark"}};
  for (const landmark of ["landmark", "manual", "nearby", "share", "reply"]) {
    expect(validReview({...review,details:{...details,evidence:{landmark}}},["a"],"1987")).toBe(true);
  }
  for(const bad of [{...details,gps:[1,2]}, {...details,evidence:{landmark:"gps"}}, {...details,evidence:{location:"gps"}},
    {...details,landmark:"x".repeat(161)},{...details,photographer:"Amy"},null])
    expect(validReview({...review,details:bad},["a"],"1987")).toBe(false);
});
it("preserves unknown dates, partial dates and the camera's local calendar date", () => {
  expect(captureDate("2024:02:29 23:59:00", "IMG_20230304.jpg")).toEqual({
    date: "2024-02-29",
    source: "camera",
  });
  expect(captureDate(null, "IMG_20230304.jpg")).toEqual({ date: "2023-03-04", source: "filename" });
  expect(captureDate(null, "scan.jpg")).toEqual({ date: "", source: "unknown" });
  expect(validDate("1987-07", "estimate")).toBe(true);
  expect(validDate("1987-07", "exact")).toBe(false);
  expect(validDate("1987-02-29", "exact")).toBe(false);
  expect(validDate("", "unknown")).toBe(true);
});
