import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/media/object/route";
import { requireRouteSession } from "@/lib/auth/guards";
import { canReadMediaObject } from "@/lib/media/access";
import { createOciObjectReadUrl } from "@/lib/oci/object-storage";
import { withConnection } from "@/lib/oci/client";
import { getCurrentViewerAccess } from "@/lib/access/current";

vi.mock("@/lib/auth/guards", () => ({ requireRouteSession: vi.fn(async () => ({ session: { personId: "bob" } })) }));
vi.mock("@/lib/oci/client", () => ({ withConnection: vi.fn() }));
vi.mock("@/lib/access/current", () => ({ getCurrentViewerAccess: vi.fn() }));
vi.mock("@/lib/oci/object-storage", () => ({ createOciObjectReadUrl: vi.fn(async () => "https://objects.test/one-object-token") }));
let assets, posts, links;
beforeEach(() => {
  assets = [{ MEDIA_ID: "media", FILE_ID: "file" }];
  posts = [];
  links = [];
  getCurrentViewerAccess.mockResolvedValue({ visibilityRows: [] });
  withConnection.mockImplementation((fn) => fn({ execute: async (sql) => {
    if (sql.includes("FROM media_assets")) return { rows: assets };
    if (sql.includes("FROM share_posts")) return { rows: posts };
    if (sql.includes("FROM media_links")) return { rows: links };
    throw new Error(`Unexpected query: ${sql}`);
  } }));
});
const request = () => new NextRequest("https://example.test/api/media/object?key=private%2Fphoto.jpg");
describe("authorized media delivery", () => {
  it("does not issue a bearer URL to a signed-in outsider with a known object key", async () => {
    expect((await GET(request())).status).toBe(404);
    expect(createOciObjectReadUrl).not.toHaveBeenCalled();
  });
  it("returns an uncached redirect to a current member", async () => {
    posts = [{ ALLOWED: 1 }];
    const response = await GET(request());
    expect(response.status).toBe(307);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(createOciObjectReadUrl).toHaveBeenCalledWith("private/photo.jpg");
  });
  it("rechecks access when a previously valid application URL is opened again", async () => {
    posts = [{}];
    expect((await GET(request())).status).toBe(307);
    posts = [];
    expect((await GET(request())).status).toBe(404);
    expect(createOciObjectReadUrl).toHaveBeenCalledTimes(1);
  });
  it("applies current profile media permission to an archive asset", async () => {
    links = [{ ENTITY_ID: "alice" }];
    getCurrentViewerAccess.mockResolvedValue({ visibilityRows: [{ targetPersonId: "alice", canMedia: true }] });
    expect(await canReadMediaObject("bob", "archive/photo.jpg")).toBe(true);
    getCurrentViewerAccess.mockResolvedValue({ visibilityRows: [{ targetPersonId: "alice", canMedia: false }] });
    expect(await canReadMediaObject("bob", "archive/photo.jpg")).toBe(false);
  });
  it("does not issue URLs to signed-out users or for unknown keys", async () => {
    requireRouteSession.mockResolvedValueOnce({ session: null, unauthorized: new Response(null, { status: 401 }) });
    expect((await GET(request())).status).toBe(401);
    assets = [];
    expect((await GET(request())).status).toBe(404);
    expect(createOciObjectReadUrl).not.toHaveBeenCalled();
  });
});
