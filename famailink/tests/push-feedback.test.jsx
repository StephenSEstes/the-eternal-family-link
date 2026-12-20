// @vitest-environment jsdom
import {act} from 'react';
import {createRoot} from 'react-dom/client';
import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {PushNotificationsControl} from '@/components/PushNotificationsControl';
let root,host,existing,saveOK,deleteOK,unsubscribeOK,subscription,registered;
beforeEach(()=>{
 host=document.createElement('div');root=createRoot(host);existing=null;registered=false;saveOK=deleteOK=unsubscribeOK=true;
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 subscription={endpoint:'https://push.example.test/disposable',toJSON:()=>({keys:{p256dh:'test',auth:'test'}}),unsubscribe:vi.fn(async()=>{if(!unsubscribeOK)throw Error('unsubscribe failed');existing=null;return true;})};
 vi.stubGlobal('Notification',{permission:'granted',requestPermission:vi.fn(async()=>'granted')});vi.stubGlobal('PushManager',function(){});
 vi.stubGlobal('matchMedia',()=>({matches:false}));
 Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{register:vi.fn(async()=>({pushManager:{getSubscription:vi.fn(async()=>existing),subscribe:vi.fn(async()=>{existing=subscription;return subscription;})}}))}});
 vi.stubGlobal('fetch',vi.fn(async(url,opts)=>{
  if(url==='/api/push/public-key')return {ok:true,json:async()=>({supported:true,publicKey:'BA'})};
  if(opts?.method==='POST')return {ok:saveOK,json:async()=>saveOK?{}:{error:'save_failed'}};
  if(opts?.method==='DELETE')return {ok:deleteOK,json:async()=>deleteOK?{}:{error:'delete_failed'}};
  return {ok:true,json:async()=>({subscriptions:registered?[{endpoint:subscription.endpoint}]:[]})};
 }));
});
afterEach(async()=>{await act(()=>root.unmount());vi.unstubAllGlobals();delete navigator.serviceWorker;});
async function render(){await act(()=>root.render(<PushNotificationsControl/>));}
async function click(){await act(()=>host.querySelector('button').click());}
it('registers a new device and persists its subscription',async()=>{await render();await click();expect(host.textContent).toContain('Notifications are on');expect(fetch.mock.calls.some(([u,o])=>u==='/api/push/subscriptions'&&o.method==='POST')).toBe(true);});
it('does not show enabled after a failed subscription save',async()=>{saveOK=false;await render();await click();expect(host.textContent).toContain('save_failed');});
it('does not claim enabled after reload if the server never saved the subscription',async()=>{saveOK=false;await render();await click();await act(()=>root.unmount());root=createRoot(host);await render();expect(host.textContent).not.toContain('Notifications are on');});
it('does not claim off when both server removal and browser unsubscribe fail',async()=>{existing=subscription;registered=true;deleteOK=false;unsubscribeOK=false;await render();await click();expect(host.textContent).not.toContain('Notifications are off');});
it('checks current-account registration when a browser subscription already exists',async()=>{existing=subscription;await render();expect(fetch.mock.calls.some(([u])=>u==='/api/push/subscriptions')).toBe(true);});

it('keeps disable available after browser removal fails and confirms a successful retry',async()=>{
 existing=subscription;registered=true;unsubscribeOK=false;await render();await click();
 expect(fetch.mock.calls.some(([,o])=>o?.method==='DELETE')).toBe(true);
 expect(host.querySelector('button').textContent).toBe('Turn Off Alerts');
 expect(host.querySelector('[role="alert"]')).not.toBeNull();
 unsubscribeOK=true;await click();
 expect(host.textContent).toContain('Notifications are off');
});
it('does not claim enabled when the current-account check fails',async()=>{
 existing=subscription;
 const original=fetch;
 vi.stubGlobal('fetch',vi.fn((u,o)=>u==='/api/push/subscriptions'?Promise.resolve({ok:false}):original(u,o)));
 await render();expect(host.textContent).not.toContain('Notifications are on');
 expect(host.textContent).toContain('Could not verify');
});
