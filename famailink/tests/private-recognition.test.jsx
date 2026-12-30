// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PrivatePhotoReview } from "@/components/PrivatePhotoReview";

let root, host, requests;
const press = async text => {
  const button = [...host.querySelectorAll("button")].find(b => b.textContent === text);
  await act(async () => { button.click(); });
};
beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  requests = [];
  vi.stubGlobal("fetch", vi.fn(async (url, opts) => {
    expect(url).toBe("/api/welcome/photos/review");
    const body = JSON.parse(opts.body);
    requests.push(body);
    const result = {
      read: { revision: 4, caption: "", place: "", activity: "", story: "", canRemember: true,
        people: [{ id: "relative", name: "Sam" }], faces: [] },
      analyze: { notice: "Confirm each name.", faces: [
        { x: .2, y: .3, width: .1, height: .1, suggestion: "relative", receipt: "sealed" },
        { x: .7, y: .4, width: .1, height: .1, receipt: "unnamed" },
      ] },
      save: { revision: 5 },
    }[body.op];
    return { ok: true, json: async () => result };
  }));
  await act(async () => root.render(
    <PrivatePhotoReview viewer="test" id="photo" src="/photo" close={vi.fn()} wait={vi.fn()} />
  ));
  await press("Suggest names");
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});
it("requires an explicit choice and submits evidence only for confirmed names", async () => {
  expect(requests.map(r => r.op)).toEqual(["read"]);
  expect(host.textContent).toContain("encrypted");
  await press("Find faces and remember confirmed names");
  expect(requests[1]).toMatchObject({ op: "analyze", remember: true, consent: true, revision: 4 });
  await press("Yes");
  await press("Save details");
  expect(requests[2]).toMatchObject({ op: "save", remember: true, faces: [{ personId: "relative", receipt: "sealed" }] });
  expect(requests[2].faces).toHaveLength(1);
  await press("Review people");
  await press("Save details");
  expect(requests[3].faces[0]).not.toHaveProperty("receipt");
});
it("never enrolls an unconfirmed suggestion", async () => {
  await press("Find faces and remember confirmed names");
  await press("Save details");
  expect(requests[2]).toMatchObject({ remember: false, faces: [] });
});
it("lets a user keep names without reusing expired evidence", async () => {
  await press("Find faces and remember confirmed names");
  await press("Yes");
  fetch.mockResolvedValueOnce({ status: 422, ok: false });
  await press("Save details");
  await press("Save names only");
  expect(requests.at(-1)).toMatchObject({ remember: false, faces: [{ personId: "relative" }] });
  expect(requests.at(-1).faces[0]).not.toHaveProperty("receipt");
});
