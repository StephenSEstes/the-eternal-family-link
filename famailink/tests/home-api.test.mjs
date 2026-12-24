import { beforeEach, describe, expect, it, vi } from "vitest";
import { after } from "next/server";
import { requireRouteSession } from "@/lib/auth/guards";
import { loginDestination } from "@/lib/auth/landing";
import { runViewerRecompute } from "@/lib/access/recompute";
import { readHome, publishHomeItem, updateHomeSubscriptions } from "@/lib/home/store";
import { GET, POST, PATCH } from "@/app/api/home/route";

vi.mock("next/server", () => ({ NextResponse: Response, after: vi.fn() }));
vi.mock("@/lib/auth/guards", () => ({ requireRouteSession: vi.fn() }));
vi.mock("@/lib/access/recompute", () => ({ runViewerRecompute: vi.fn() }));
vi.mock("@/lib/home/store", () => ({
  readHome: vi.fn(), publishHomeItem: vi.fn(), updateHomeSubscriptions: vi.fn(),
}));

function request(method, body, zone = "UTC") {
  const nextUrl = new URL("https://famailink.test/api/home?zone=" + zone);
  return Object.assign(new Request(nextUrl, {
    method, body: JSON.stringify(body), headers: { "content-type": "application/json; charset=utf-8" },
  }), { nextUrl });
}
const notice = { id: "12345678-1234-4321-9234-123456789abc", kind: "announcement",
  title: "Welcome", text: "Come join us", selection:{side:"everyone",scope:"all",spouses:false,roles:[],add:[],exclude:[]},recipientIds:["a"],authorPersonId:"other" };

describe("signed-in Home", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    requireRouteSession.mockResolvedValue({ session: { personId: "viewer" } });
  });

  it("defaults to Home and only carries a complete conversation link", () => {
    expect(loginDestination("")).toBe("/");
    expect(loginDestination("?next=https://example.com&circleId=a")).toBe("/");
    expect(loginDestination("?circleId=a%26b&conversationId=c&next=/tree")).toBe("/conversations?circleId=a%26b&conversationId=c");
  });

  it("requires authentication before reading or writing", async () => {
    requireRouteSession.mockResolvedValue({ unauthorized: new Response(null, { status: 401 }) });
    for (const [method, handler] of Object.entries({ GET, POST, PATCH })) {
      expect((await handler(request(method, method === "GET" ? undefined : notice))).status).toBe(401);
    }
    expect(readHome).not.toHaveBeenCalled();
    expect(publishHomeItem).not.toHaveBeenCalled();
    expect(updateHomeSubscriptions).not.toHaveBeenCalled();
  });

  it("reads the session calendar without shared or browser caching", async () => {
    readHome.mockResolvedValue({ milestones: [] });
    expect((await GET(request("GET", undefined, "invalid"))).status).toBe(400);
    const response = await GET(request("GET"));
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toEqual({ milestones: [] });
    expect(readHome).toHaveBeenCalledExactlyOnceWith("viewer", expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  });

  it("rejects invalid dates and derives the author from the session", async () => {
    expect((await POST(request("POST", { ...notice, kind: "event", date: "2025-02-31" }))).status).toBe(400);
    expect(publishHomeItem).not.toHaveBeenCalled();
    publishHomeItem.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    expect((await POST(request("POST", notice))).status).toBe(409);
    expect((await POST(request("POST", notice))).status).toBe(200);
    expect(publishHomeItem).toHaveBeenCalledWith("viewer", expect.objectContaining({ recipientIds:["a"] }));
    expect(publishHomeItem.mock.calls[0][1]).not.toHaveProperty("authorPersonId");
  });

  it("refreshes only the viewer's access maps after a successful save", async () => {
    const changes = [{ id: "relative", subscribed: true }];
    const body = { viewer: "other", changes };
    updateHomeSubscriptions.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    expect((await PATCH(request("PATCH", body))).status).toBe(400);
    expect(after).not.toHaveBeenCalled();
    expect((await PATCH(request("PATCH", body))).status).toBe(200);
    expect(updateHomeSubscriptions).toHaveBeenCalledWith("viewer", changes);
    await after.mock.calls[0][0]();
    expect(runViewerRecompute).toHaveBeenCalledWith(expect.objectContaining({ viewerPersonId: "viewer" }));
  });
});
