import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET as activity } from "@/app/api/conversations/activity/route";
import { GET as retry } from "@/app/api/push/retry/route";
import { POST as deviceTest } from "@/app/api/push/test/route";
import { requireRouteSession } from "@/lib/auth/guards";
import { dispatchPendingPushNotifications,listActivePushSubscriptionsForPerson } from "@/lib/notifications/store";
import { sendWebPushMessage } from "@/lib/notifications/webpush";
import { withConnection } from "@/lib/oci/client";

vi.mock("@/lib/auth/guards",()=>({requireRouteSession:vi.fn()}));
vi.mock("@/lib/oci/client",()=>({withConnection:vi.fn()}));
vi.mock("@/lib/notifications/store",()=>({dispatchPendingPushNotifications:vi.fn(),listActivePushSubscriptionsForPerson:vi.fn()}));
vi.mock("@/lib/notifications/webpush",()=>({sendWebPushMessage:vi.fn()}));

const request=()=>({nextUrl:new URL("https://example.test/api/conversations/activity?share=1"), signal:new AbortController().signal});
const sample=endpoint=>new Request("https://example.test/api/push/test",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({endpoint})});
beforeEach(()=>{requireRouteSession.mockResolvedValue({session:{personId:"viewer"}});});
afterEach(()=>{vi.useRealTimers();vi.unstubAllEnvs();});
it("requires a session for the update stream and device test",async()=>{
  requireRouteSession.mockResolvedValue({session:null,unauthorized:new Response(null,{status:401})});
  expect((await activity(request())).status).toBe(401);
  expect((await deviceTest(sample("endpoint"))).status).toBe(401);
  expect(withConnection).not.toHaveBeenCalled();
  expect(sendWebPushMessage).not.toHaveBeenCalled();
});
it("only signals a change and releases the polling loop on disconnect",async()=>{
  vi.useFakeTimers();
  let stamp="first";
  const execute=vi.fn(async()=>({rows:[["secret group","private topic",stamp]]}));
  withConnection.mockImplementation(fn=>fn({execute}));
  const r=await activity(request());
  expect(r.headers.get("cache-control")).toContain("no-store");
  const reader=r.body.getReader();
  const message=async()=>new TextDecoder().decode((await reader.read()).value);
  const start=await message();
  expect(start).not.toMatch(/secret|private/);
  expect(execute.mock.calls[0][1]).toEqual({personId:"viewer"});
  await vi.advanceTimersByTimeAsync(1000);
  stamp="second";
  await vi.advanceTimersByTimeAsync(1000);
  expect(await message()).not.toEqual(start);
  await reader.cancel();
  await vi.advanceTimersByTimeAsync(5000);
  expect(execute).toHaveBeenCalledTimes(3);
});
it("tests only the current member's registered device",async()=>{
  const own={endpoint:"https://test.example/own",p256dh:"sample",auth:"key"};
  listActivePushSubscriptionsForPerson.mockResolvedValue([own]);
  expect((await deviceTest(sample("https://test.example/other"))).status).toBe(404);
  expect(sendWebPushMessage).not.toHaveBeenCalled();
  expect((await deviceTest(sample(own.endpoint))).status).toBe(200);
  expect(listActivePushSubscriptionsForPerson).toHaveBeenCalledWith("viewer");
  expect(sendWebPushMessage).toHaveBeenCalledWith(own,expect.objectContaining({tag:"famailink-test"}));
});
it("rejects public retry runs, including when the scheduler is unconfigured",async()=>{
  vi.stubEnv("CRON_SECRET","");
  const call=()=>retry(new Request("https://example.test/api/push/retry",{headers:{authorization:"Bearer test"}}));
  expect((await call()).status).toBe(401);
  expect(dispatchPendingPushNotifications).not.toHaveBeenCalled();
  vi.stubEnv("CRON_SECRET","test");
  dispatchPendingPushNotifications.mockResolvedValue({sent:1});
  expect((await call()).status).toBe(200);
  expect(dispatchPendingPushNotifications).toHaveBeenCalledOnce();
});
