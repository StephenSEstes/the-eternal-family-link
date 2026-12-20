// @vitest-environment jsdom
import {act} from 'react';
import {createRoot} from 'react-dom/client';
import {it,expect,vi} from 'vitest';
import {PasswordResetClient} from '@/components/PasswordResetClient';
it('keeps successful reset progress visible while automatic login completes',async()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 const reset={status:'pending',username:'test'};
 vi.stubGlobal('fetch',vi.fn(async(url)=>url.startsWith('/api/password-reset/')?{ok:true,json:async()=>({ok:true,reset:{...reset,status:'used'},username:'test'})}:new Promise(()=>{})));
 const host=document.createElement('div'),root=createRoot(host);
 try{
  await act(()=>root.render(<PasswordResetClient token="fixture" initialReset={reset}/>));
  const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
  await act(()=>{for(const input of host.querySelectorAll('input[type=password]')){set.call(input,'DisposableTest123!');input.dispatchEvent(new Event('input',{bubbles:true}));}});
  await act(()=>host.querySelector('form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  expect(fetch).toHaveBeenCalledWith('/api/auth/login',expect.anything());
  expect(host.textContent).not.toContain('Reset Link Not Available');
 }finally{await act(()=>root.unmount());vi.unstubAllGlobals();}
});
