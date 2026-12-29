import { expect, it, vi } from "vitest";
import TreePage from "@/app/tree/page";
import { loadNetwork } from "@/lib/family/network.server";
import { getSessionFromCookieStore } from "@/lib/auth/session";
import { getCurrentViewerAccess } from "@/lib/access/current";

vi.mock("@/lib/auth/session", () => ({ getSessionFromCookieStore: vi.fn() }));
vi.mock("@/lib/access/current", () => ({ getCurrentViewerAccess: vi.fn() }));
vi.mock("@/lib/access/blocks", () => ({ listBlockedPersonIds: async () => ["blocked"] }));
vi.mock("@/lib/family/network.server", () => ({ loadNetwork: vi.fn() }));
vi.mock("@/lib/family/store", () => ({
  buildTreeLabSnapshot: async () => ({ viewer: { personId: "viewer" }, buckets: { relatives: [{ personId: "blocked" }] } }),
}));
vi.mock("@/components/TreeClient", () => ({ TreeClient: () => null }));
vi.mock("next/navigation", () => ({ redirect: url => { throw Error(url); } }));

it("waits for live access before returning the map, independently of membership", async () => {
  const access = Promise.withResolvers();
  const network = Promise.withResolvers();
  getSessionFromCookieStore.mockResolvedValue({ personId: "viewer", username: "test" });
  getCurrentViewerAccess.mockReturnValue(access.promise);
  loadNetwork.mockReturnValue(network.promise);
  const render = TreePage({ searchParams: Promise.resolve({}) });
  await vi.waitFor(() => expect(getCurrentViewerAccess).toHaveBeenCalledWith("viewer"));
  expect(loadNetwork).not.toHaveBeenCalled();
  access.resolve({ visibilityRows: [], subscriptionRows: [] });
  const { props } = await render;
  expect(props.pathIds).toEqual(["viewer"]);
  expect(loadNetwork).toHaveBeenCalledExactlyOnceWith("viewer");
  network.resolve({ members: {}, admin: false });
  await expect(props.membership).resolves.toEqual({ members: {}, admin: false });
});

it("does no graph or membership work without a session", async () => {
  getSessionFromCookieStore.mockResolvedValue(null);
  await expect(TreePage({ searchParams: Promise.resolve({}) })).rejects.toThrow("/login");
  expect(loadNetwork).not.toHaveBeenCalled();
  expect(getCurrentViewerAccess).not.toHaveBeenCalled();
});
