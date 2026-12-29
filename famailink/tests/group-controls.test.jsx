// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GroupAccessControls } from "@/components/GroupAccessControls";
let host, root;
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ ok: true }) })));
  vi.spyOn(window, "confirm").mockReturnValue(true);
});
afterEach(async () => { await act(() => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const circle = { circleId: "group", canDelete: false, members: [{ personId: "alice", displayName: "Alice" }, { personId: "bob", displayName: "Bob" }] };
it("shows members only self-leave/mute and confirms access loss before leaving", async () => {
  const refresh = vi.fn();
  await act(() => root.render(<GroupAccessControls circle={circle} personId="bob" onChanged={refresh} />));
  expect(host.textContent).not.toContain("Remove Alice");
  await act(() => [...host.querySelectorAll("button")].find((button) => button.textContent === "Leave group").click());
  expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining("lose access"));
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ action: "leave" });
  expect(refresh).toHaveBeenCalledOnce();
});
it("offers transfer and voluntary leave without offering owner removal", async () => {
  window.confirm.mockReturnValue(false);
  await act(() => root.render(<GroupAccessControls circle={{ ...circle, canDelete: true }} personId="alice" onChanged={vi.fn()} />));
  expect(host.textContent).not.toContain("Remove Bob");
  expect(host.textContent).toContain("Make Bob owner");
  await act(() => [...host.querySelectorAll("button")].find((button) => button.textContent === "Leave group").click());
  expect(fetch).not.toHaveBeenCalled();
});
