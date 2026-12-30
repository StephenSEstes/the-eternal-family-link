// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PhotoViewer } from "@/components/PhotoMemories";

const person = { personId: "sam", displayName: "Sam Morgan" };
const data = {
  contributor: "Amy Estes",
  landmarkEnabled: true,
  caption: "Evening walk",
  postId: "post",
  fileId: "f",
  circleId: "g",
  conversationId: "c",
  group: "Family",
  topic: "Lake",
  url: "/protected",
  label: "Lake",
  description: "Family caption",
  photoDate: "",
  review: { source: "unknown", precision: "unknown", revision: 2, faces: [] },
  taggedPeople: [{ personId: "emma", displayName: "Emma" }],
  people: [person],
  replies: [{author:"Amy Estes", text:"December 22nd, 2025 with Grandma."}],
};
let root, host, requests, saved;
const button = (label) => [...host.querySelectorAll("button")].find((b) => b.textContent.trim() === label);
const click = async (b) =>
  act(async () => {
    b.click();
  });
beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  root = createRoot(host);
  requests = [];
  saved = vi.fn();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, opts) => {
      if (!opts.method) return { ok: true, json: async () => data };
      requests.push([url, JSON.parse(opts.body)]);
      if (url.startsWith("/api/memories"))
        return {
          ok: true,
          json: async () => ({
            faces: [{ x: 0.4, y: 0.2, width: 0.1, height: 0.2, suggestion: "sam" }],
            description: "Suggested",
            label: "Lakeshore",
            source: "camera",
            date: "2024-07-06",
          }),
        };
      return { ok: true, json: async () => ({ taggedPeople: [person], media: {} }) };
    }),
  );
  await act(async () =>
    root.render(<PhotoViewer fileId="f" postId="post" close={vi.fn()} saved={saved} />),
  );
  host=document.querySelector('dialog[aria-label="Photo"]');
  expect(host.textContent).toContain("Family caption");
  expect(host.querySelector(".pm-tap")).toBeNull();
  await click(button("Edit"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});
it("saves a tap on the actual image, preserves prior names and permits a failed save to be retried", async () => {
  const photo = host.querySelector(".pm-tap");
  photo.getBoundingClientRect = () => ({ left: 20, top: 50, width: 300, height: 400 });
  await act(async () => {
    photo.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1, clientX: 95, clientY: 250 }));
  });
  await click(button("Sam Morgan"));
  fetch.mockRejectedValueOnce(new TypeError("offline"));
  await click(button("Review & save"));
  await click(button("Confirm & save"));
  expect(host.textContent).toContain("draft is still here");
  await click(button("Confirm & save"));
  const [url, body] = requests[0];
  expect(url).toBe("/api/conversations/circles/g/conversations/c/posts/post/tags");
  expect(body.personIds).toEqual(["emma", "sam"]);
  expect(body.review).toMatchObject({ revision: 2, faces: [{ personId: "sam", x: 0.25, y: 0.5 }] });
  expect(saved).toHaveBeenCalledOnce();
});
it("keeps an unaccepted suggestion out of saved links and never silently replaces the caption", async () => {
  await click(button("Analyze photo"));
  expect(requests[0][1]).toEqual({ match: true, remember: true });
  await click(button("Context"));
  await click(button("Use 2024-07-06 · Camera date"));
  await click(button("Review & save"));
  await click(button("Confirm & save"));
  expect(requests[1][1]).toMatchObject({
    description: "Family caption",
    photoDate: "2024-07-06",
    personIds: ["emma"],
    review: { source: "camera", faces: [] },
  });
});
it("asks only after explicit send and uses the original post's reply route", async () => {
  await click(button("Comments"));
  await click(button("Ask family"));
  expect(requests).toHaveLength(0);
  await click(button("Send question"));
  expect(requests[0][0]).toBe("/api/conversations/circles/g/conversations/c/posts/post/comments");
  expect(host.textContent).toContain("Question posted");
});

it("requires explicit place and photographer approval and a final save before writing", async()=>{
  const answer={faces:[],date:"2025-12-22",source:"camera",description:"A scene with sky and clouds.",label:"Sky",notice:"",
    place:{landmark:"Radcliffe Camera",camera:"iPhone",location:"Oxford, England",locationSource:"gps"}};
  fetch.mockResolvedValueOnce({ok:true,json:async()=>answer});
  const consent=[...host.querySelectorAll("input[type=checkbox]")].find(el=>el.parentElement.textContent.includes("Google"));
  await click(consent);
  await click(button("Analyze photo"));
  expect(JSON.parse(fetch.mock.calls[1][1].body).landmarks).toBe(true);
  expect(consent.checked).toBe(false);
  expect(host.textContent).not.toContain("sky and clouds");
  await click(button("Use Radcliffe Camera · Landmark recognition"));
  await click(button("Use Oxford, England · Near photo GPS · GeoNames"));
  await click(button("Use iPhone · Camera metadata"));
  await click(button("Use 2025-12-22 · Camera date"));
  await click(button("Stories"));
  await click(button("Add to story"));
  await click(button("Review & save"));
  expect(host.textContent).toContain("No photographer credit");
  expect(host.textContent).toContain("Family caption");
  expect(host.textContent).toContain("Evening walk");
  expect(requests).toEqual([]);
  await click(button("Back to edit"));
  await click(button("Context"));
  await click(button("Confirm Amy Estes took it"));
  await click(button("Review & save"));
  fetch.mockRejectedValueOnce(new TypeError("offline"));
  await click(button("Confirm & save"));
  expect(host.textContent).toContain("draft is still here");
  await click(button("Confirm & save"));
  expect(requests[0][1]).toMatchObject({personIds:["emma"],photoDate:"2025-12-22",
    review:{faces:[],details:{landmark:"Radcliffe Camera",camera:"iPhone",photographer:"Amy Estes",
      evidence:{landmark:"landmark",location:"gps",story:"share",photographer:"contributor"}}}});
});
it("compares nearby landmarks, filters the evidence without a new send and saves only the chosen place", async()=>{
  const answer={faces:[],date:"",source:"unknown",description:"",label:"",notice:"",
    place:{location:"Oxford, England",locationSource:"gps",landmark:"The Sheldonian Theatre",options:[
      {name:"The Sheldonian Theatre",visual:true,meters:160},
      {name:"Radcliffe Camera",context:"caption",meters:40},
      {name:"University Church of St Mary the Virgin",meters:110}
    ]}};
  fetch.mockResolvedValueOnce({ok:true,json:async()=>answer});
  await click(button("Analyze photo"));
  const choices=()=>[...host.querySelectorAll(".pm-option strong")].map(e=>e.textContent);
  expect(choices()).toEqual(["Radcliffe Camera","The Sheldonian Theatre","University Church of St Mary the Virgin"]);
  const [gps,image,family]=host.querySelectorAll(".pm-landmarks input");
  await click(gps);
  expect(choices()).toHaveLength(2);
  expect(host.textContent).not.toContain("m from camera");
  await click(family);
  expect(choices()).toEqual(["The Sheldonian Theatre"]);
  await click(image);
  expect(choices()).toHaveLength(0);
  await click(gps); await click(image); await click(family);
  await click(host.querySelector(".pm-option"));
  expect(host.querySelectorAll(".pm-pair img")).toHaveLength(2);
  await click(host.querySelector('[aria-label="Next landmark"]'));
  expect(host.querySelector(".pm-step").textContent).toContain("Sheldonian");
  await click(host.querySelector('[aria-label="Previous landmark"]'));
  await click(button("Use this landmark"));
  await click(button("Compare landmarks"));
  await click(button("Keep my choice"));
  await click(button("Review & save"));
  expect(host.textContent).not.toContain("Sheldonian");
  expect(fetch).toHaveBeenCalledTimes(2);
  await click(button("Confirm & save"));
  expect(requests[0][1].review.details).toEqual({landmark:"Radcliffe Camera",location:"",photographer:"",camera:"",
    evidence:{landmark:"share"}});
});
it("leaves a guessed landmark blank when skipped even if the provider gave a first choice",async()=>{
  fetch.mockResolvedValueOnce({ok:true,json:async()=>({
    faces:[],date:"",source:"unknown",description:"",label:"",notice:"",
    place:{landmark:"Sheldonian Theatre",options:[{name:"Sheldonian Theatre",visual:true}]}
  })});
  await click(button("Analyze photo"));
  await click(button("Skip landmark"));
  await click(button("Review & save"));
  expect(host.textContent).not.toContain("Sheldonian");
  await click(button("Confirm & save"));
  expect(requests[0][1].review.details).toMatchObject({landmark:"",evidence:{}});
});
it("can take just a date from a reply without copying the comment or crediting the sender",async()=>{
  await click(button("Comments"));
  await click(button("Use 2025-12-22"));
  await click(button("Review & save"));
  await click(button("Confirm & save"));
  expect(requests[0][1]).toMatchObject({description:"Family caption",photoDate:"2025-12-22",
    review:{source:"reply",details:{photographer:""}}});
});
