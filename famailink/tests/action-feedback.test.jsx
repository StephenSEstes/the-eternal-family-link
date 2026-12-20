// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ActionFeedback } from "@/components/ActionFeedback";

let host, root;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div"); root = createRoot(host);
});
afterEach(async () => { await act(() => root.unmount()); vi.useRealTimers(); vi.unstubAllGlobals(); });
it("announces work immediately, explains a long wait, and clears progress on failure", async () => {
  await act(() => root.render(<ActionFeedback pending="Uploading photo…" />));
  expect(host.querySelector('[role="status"]').textContent).toContain("Uploading photo");
  expect(host.textContent).not.toContain("Still waiting");
  await act(() => vi.advanceTimersByTime(8000));
  expect(host.textContent).toContain("Still waiting");
  await act(() => root.render(<ActionFeedback message="Upload failed. Your draft is retained." error />));
  expect(host.querySelector('[role="alert"]').textContent).toContain("draft is retained");
  expect(host.textContent).not.toContain("Still waiting");
});
it("dismisses success feedback but keeps errors available until dismissed", async () => {
  await act(() => root.render(<ActionFeedback floating message="Saved." />));
  await act(() => vi.advanceTimersByTime(6000));
  expect(host.textContent).toBe("");
  await act(() => root.render(<ActionFeedback floating message="Try again." error />));
  await act(() => vi.advanceTimersByTime(60000));
  expect(host.querySelector('[role="alert"]')).not.toBeNull();
  await act(() => host.querySelector('button[aria-label="Dismiss message"]').click());
  expect(host.textContent).toBe("");
});
