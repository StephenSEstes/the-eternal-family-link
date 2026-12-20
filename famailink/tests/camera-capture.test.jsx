// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { ConversationsClient } from '@/components/ConversationsClient';
vi.mock('@/components/FamailinkChrome',()=>({FamailinkChrome:()=>null}));
vi.mock('@/components/PushNotificationsControl',()=>({PushNotificationsControl:()=>null}));
let root;
afterEach(async()=>{if(root)await act(()=>root.unmount());vi.unstubAllGlobals();});
it('Camera requests image capture exclusively; Library still accepts images/videos without capture',async()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('matchMedia',()=>({matches:true}));
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({conversations:[{circleId:'g',conversationId:'t',title:'Topic'}],posts:[]})})));
 const host=document.createElement('div');root=createRoot(host);
 await act(()=>root.render(<ConversationsClient session={{personId:'me'}} initialCircles={[{circleId:'g',title:'Group',members:[]}]} initialCircleId='g' initialConversationId='t' people={[]} relationshipOptions={[]}/>));
 const camera=host.querySelector('input[capture]');
 expect(camera.getAttribute('accept')).toBe('image/*');expect(camera.getAttribute('capture')).toBe('environment');
 expect(host.querySelector('input[accept="image/*,video/*"]').hasAttribute('capture')).toBe(false);
 const click=vi.spyOn(camera,'click').mockImplementation(()=>{});
 await act(()=>host.querySelector('button[aria-label="Choose media source"]').click());
 await act(()=>[...host.querySelectorAll('[role="menuitem"]')].find(x=>x.textContent==='Camera').click());
 expect(click).toHaveBeenCalledOnce();
});
