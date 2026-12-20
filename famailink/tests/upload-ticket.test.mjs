import { beforeEach, expect, it, vi } from 'vitest';
import { signUploadTicket, verifyUploadTicket } from '@/lib/media/upload-ticket';
const scope={personId:'alice',credentialVersion:'version',circleId:'group',conversationId:'topic'};
let ticket;
beforeEach(()=>{process.env.FAMAILINK_SESSION_SECRET='test-only-upload-signing';ticket={...scope,version:1,fileId:'fixture',size:100,expiresAt:Date.now()+60000};});
it('binds a signed upload to account, credential version, group and topic',()=>{
 const token=signUploadTicket(ticket);expect(verifyUploadTicket(token,scope).fileId).toBe('fixture');
 for(const key of Object.keys(scope))expect(()=>verifyUploadTicket(token,{...scope,[key]:'other'})).toThrow('invalid_upload_ticket');
});
it('rejects modified metadata, session tokens and expired uploads',()=>{
 const token=signUploadTicket(ticket);const [,mac]=token.split('.');
 expect(()=>verifyUploadTicket(Buffer.from(JSON.stringify({...ticket,size:100000})).toString('base64url')+'.'+mac,scope)).toThrow();
 expect(()=>verifyUploadTicket('not.a.session',scope)).toThrow();
 expect(()=>verifyUploadTicket(token+'.',scope)).toThrow('invalid_upload_ticket');
 expect(()=>verifyUploadTicket(signUploadTicket({...ticket,expiresAt:Date.now()-1}),scope)).toThrow('upload_ticket_expired');
});
it('accepts the allowed Unicode caption length without exceeding its ticket bound',()=>{
 const token=signUploadTicket({...ticket,caption:'家'.repeat(4000),stagingKey:'x'.repeat(800),originalKey:'y'.repeat(800),thumbnailKey:'z'.repeat(800)});
 expect(verifyUploadTicket(token,scope).caption.length).toBe(4000);
 expect(()=>verifyUploadTicket('x'.repeat(32769),scope)).toThrow('invalid_upload_ticket');
});
