// Deployed integration checks with isolated, disposable people/accounts/groups.
// Run from repo root: node --conditions=react-server <this-file> <fama-url> <efl-url> <evidence-dir>
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomBytes, createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire, registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import oracledb from 'oracledb';
import { ObjectStorageClient } from 'oci-objectstorage';
import { withConnection } from '../lib/oci/client.ts';
import { hashPassword } from '../lib/auth/password.ts';
const require = createRequire(import.meta.url);
registerHooks({ resolve(s,c,n) { return s==='server-only' ? {url:pathToFileURL(require.resolve('next/dist/compiled/server-only/empty.js')).href,shortCircuit:true} : n(s,c); } });
const {getOciAuthenticationProvider} = await import('../lib/oci/auth.ts');
const [famaUrl,eflUrl,evidenceDir] = process.argv.slice(2);
if (![famaUrl,eflUrl].every(u => /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(u??'')) || !path.isAbsolute(evidenceDir??'')) throw new Error('Explicit Vercel deployment URLs and evidence directory required.');
const env = require('@next/env');
env.processEnv([{path:'release',contents:fs.readFileSync('famailink/.vercel/access-release.production.env','utf8'),env:{}}],process.cwd(),{info(){},error(){}},true);
const run = promisify(execFile);
const cli = path.join(process.env.APPDATA,'npm/node_modules/vercel/dist/vc.js');
const temp = fs.mkdtempSync(path.join(os.tmpdir(),'famailink-access-validation-'));
const prefix = `release_${randomBytes(4).toString('hex')}`;
const people = ['a','b','c','d'].map(letter=>({id:`p-${randomBytes(4).toString('hex')}`,username:`${prefix}_${letter}`,password:randomBytes(24).toString('base64url'),letter}));
const [a,b,c,d] = people;
const report = { startedAt:new Date().toISOString(),famaUrl,eflUrl,checks:[],cleanup:false };
fs.mkdirSync(evidenceDir,{recursive:true});
fs.writeFileSync(path.join(temp,'fixture.json'),JSON.stringify(people));
const manifestFile=path.join(evidenceDir,'validation-fixture-ids.json');
fs.writeFileSync(manifestFile,JSON.stringify({people:people.map(p=>({id:p.id,username:p.username})),temp}));
let sequence=0, setupStarted=false;
function check(name,condition,detail='') {
  report.checks.push({name,passed:!!condition,detail});
  console.log(JSON.stringify({check:name,passed:!!condition,detail}));
  if(!condition) throw new Error(name);
}
async function request(person,pathname,{method='GET',body,form,legacy=false,raw,contentType}={}) {
  const tag=String(++sequence),responseFile=path.join(temp,`${tag}.body`),headerFile=path.join(temp,`${tag}.headers`);
  const cookieFile=path.join(temp,`${legacy?'efl':'fama'}-${person?.letter??'anonymous'}.cookies`);
  const args=[cli,'curl',pathname,'--deployment',legacy?eflUrl:famaUrl,'--non-interactive','--','--silent','--show-error','--max-time','90','--output',responseFile,'--dump-header',headerFile,'--write-out','%{http_code}','--cookie',cookieFile,'--cookie-jar',cookieFile,'--request',method];
  if(body!==undefined||raw!==undefined) {
    const file=path.join(temp,`${tag}.request`);fs.writeFileSync(file,raw??JSON.stringify(body));
    args.push('--header',`Content-Type: ${contentType??'application/json'}`,'--data-binary',`@${file}`);
  }
  if(form) for(const entry of form) args.push('--form',entry);
  const result=await run(process.execPath,args,{cwd:legacy?process.cwd():path.join(process.cwd(),'famailink'),maxBuffer:1024*1024,windowsHide:true});
  const status=Number(result.stdout.trim().match(/\d{3}$/)?.[0]);
  const text=fs.readFileSync(responseFile,'utf8');let json;try{json=JSON.parse(text);}catch{json=null;}
  return {status,json,text,headers:fs.readFileSync(headerFile,'utf8')};
}
async function login(person,expected=200) {
  const result=await request(person,'/api/auth/login',{method:'POST',body:{username:person.username,password:person.password}});
  check(`login ${person.letter} returns ${expected}`,result.status===expected && (expected===200 ? result.json?.session?.personId===person.id : result.json?.error==='invalid_credentials'),`HTTP ${result.status}`);return result;
}
const opts={outFormat:oracledb.OUT_FORMAT_OBJECT};
async function query(sql,binds={}) { return withConnection(cn=>cn.execute(sql,binds,opts)); }
async function setup() {
  setupStarted=true;
  await withConnection(async cn=>{try{
    for(const person of people) {
      await cn.execute('INSERT INTO people(person_id,display_name,first_name,last_name,gender,birth_date,notes,email) VALUES (:id,:name,:firstName,:lastName,:gender,:birthDate,:notes,:email)',{id:person.id,name:`Release validation ${person.letter}`,firstName:'Release',lastName:`Validation ${person.letter}`,gender:'male',birthDate:'2000-01-02',notes:prefix,email:`${person.username}@example.invalid`});
      if(person!==d) await cn.execute("INSERT INTO user_access(person_id,role,user_email,username,local_access,is_enabled,password_hash) VALUES (:id,'USER',:email,:username,'TRUE','TRUE',:passwordHash)",{id:person.id,email:`${person.username}@local`,username:person.username,passwordHash:hashPassword(person.password)});
      if(person===a||person===b) await cn.execute("INSERT INTO famailink_app_access(person_id,app_role,is_enabled,granted_at,granted_by_person_id) VALUES (:id,:role,'TRUE',:stamp,:admin)",{id:person.id,role:person===a?'ADMIN':'USER',stamp:new Date().toISOString(),admin:'p-ae4081ae'});
      if(person!==a) await cn.execute("INSERT INTO relationships(rel_id,from_person_id,to_person_id,rel_type) VALUES (:id,:parent,:child,'parent')",{id:`rel-${randomBytes(4).toString('hex')}`,parent:a.id,child:person.id});
    }
    await cn.execute("INSERT INTO user_family_groups(user_email,family_group_key,family_group_name,role,person_id,is_enabled) VALUES (:email,'snowestes','Snow Estes','USER',:id,'TRUE')",{email:`${a.username}@local`,id:a.id});
    await cn.commit();
  }catch(error){await cn.rollback();throw error;}});
}
async function cleanup() {
  if(!setupStarted)return;
  const binds=Object.fromEntries(people.map((p,i)=>[`p${i}`,p.id]));const ids=Object.keys(binds).map(k=>`:${k}`).join(',');
  const groups=(await query(`SELECT thread_id FROM share_threads WHERE created_by_person_id IN (${ids})`,binds)).rows.map(r=>r.THREAD_ID);
  const media=(await query(`SELECT DISTINCT a.file_id,a.media_id,a.original_object_key,a.thumbnail_object_key FROM media_assets a INNER JOIN share_posts p ON p.file_id=a.file_id WHERE p.author_person_id IN (${ids})`,binds)).rows;
  env.resetEnv();env.processEnv([{path:'efl',contents:fs.readFileSync('.vercel/access-release.production.env','utf8'),env:{}}],process.cwd(),{info(){},error(){}},true);
  const client=new ObjectStorageClient({authenticationDetailsProvider:getOciAuthenticationProvider().provider});client.endpoint=`https://objectstorage.${process.env.OCI_REGION}.oraclecloud.com`;
  const location={namespaceName:process.env.OCI_OBJECT_NAMESPACE,bucketName:process.env.OCI_OBJECT_BUCKET};
  for(const item of media)for(const key of [item.ORIGINAL_OBJECT_KEY,item.THUMBNAIL_OBJECT_KEY].filter(Boolean)) {
    if(!key.includes('/famailink/share/')||!groups.some(id=>key.includes(`/${id}/`)))throw new Error('Fixture object ownership check failed.');
    await client.deleteObject({...location,objectName:key});
  }
  await withConnection(async cn=>{try{
    for(const id of groups) {
      await cn.execute('DELETE FROM share_post_comments WHERE post_id IN (SELECT post_id FROM share_posts WHERE thread_id=:id)',{id});
      for(const table of ['share_posts','share_conversation_members','share_conversations','share_thread_members','share_threads']) await cn.execute(`DELETE FROM ${table} WHERE thread_id=:id`,{id});
    }
    for(const item of media){await cn.execute('DELETE FROM media_links WHERE media_id=:id',{id:item.MEDIA_ID});await cn.execute('DELETE FROM media_assets WHERE media_id=:id',{id:item.MEDIA_ID});}
    for(const table of ['notification_outbox','push_subscriptions','invites','password_resets','user_family_groups','famailink_app_access','user_access'])await cn.execute(`DELETE FROM ${table} WHERE person_id IN (${ids})`,binds);
    for(const table of ['profile_visibility_map','profile_subscription_map'])await cn.execute(`DELETE FROM ${table} WHERE viewer_person_id IN (${ids}) OR target_person_id IN (${ids})`,binds);
    await cn.execute(`DELETE FROM famailink_person_blocks WHERE blocker_person_id IN (${ids}) OR blocked_person_id IN (${ids})`,binds);
    await cn.execute(`DELETE FROM relationships WHERE from_person_id IN (${ids}) OR to_person_id IN (${ids})`,binds);
    await cn.execute(`DELETE FROM people WHERE person_id IN (${ids})`,binds);await cn.commit();
  }catch(error){await cn.rollback();throw error;}});
  report.cleanup=true;report.cleaned={people:people.length,groups:groups.length,media:media.length};
  // Exact known files only; never recursively remove a computed workspace directory.
  for(const name of fs.readdirSync(temp))fs.unlinkSync(path.join(temp,name));fs.rmdirSync(temp);
  console.log(JSON.stringify({cleanup:'complete',...report.cleaned}));
}
try {
  const health=await request(null,'/api/access/blocks');check('staged application available',health.status===401&&health.json?.error==='unauthorized',`HTTP ${health.status}`);
  await setup();await login(a);await login(b);await login(c,401);
  for(const person of [c,d]) {
    const invite=await request(a,'/api/invites',{method:'POST',body:{personId:person.id,inviteEmail:`${person.username}@example.invalid`,localUsername:person.username,role:'USER',sendEmail:false}});
    check(`create ${person.letter} invitation without email`,invite.status===201&&!invite.json?.emailDelivery?.attempted,`HTTP ${invite.status}: ${invite.json?.message??''}`);
    const token=new URL(invite.json.inviteUrl).pathname.split('/').pop();
    check('legacy rejects Famailink invitation',(await request(null,`/api/invite/${token}`,{legacy:true})).status===404);
    const accepted=await request(person,`/api/invite/${token}`,{method:'POST',body:{action:'accept_local',username:person.username,password:person.password}});
    check(`accept ${person===c?'existing':'new'} account invite`,accepted.status===200,`HTTP ${accepted.status}: ${accepted.json?.message??''}`);
    check('invite replay denied',(await request(person,`/api/invite/${token}`,{method:'POST',body:{action:'accept_local',username:person.username,password:person.password}})).status===400);
  }
  const group=await request(a,'/api/conversations/circles',{method:'POST',body:{title:'Release validation',memberPersonIds:[b.id]}});
  check('create related-person group',group.status===200,`HTTP ${group.status}: ${group.json?.error??''}`);
  const circleId=group.json.circle.circleId,base=`/api/conversations/circles/${circleId}`;
  const topic=await request(a,`${base}/conversations`,{method:'POST',body:{title:'Release validation',initialMessage:'Disposable release validation'}});
  check('create conversation',topic.status===200,`HTTP ${topic.status}: ${topic.json?.error??''}`);
  const conversationId=topic.json.conversation.conversationId,posts=`${base}/conversations/${conversationId}/posts`;
  const png=path.join(temp,'fixture.png');fs.writeFileSync(png,await require('sharp')({create:{width:2,height:2,channels:3,background:'#000000'}}).png().toBuffer());
  const uploaded=await request(a,`${posts}/upload`,{method:'POST',form:[`file=@${png};type=image/png`,'caption=Disposable release validation']});
  check('upload original and thumbnail',uploaded.status===200&&!!uploaded.json?.media?.thumbnailObjectKey,`HTTP ${uploaded.status}: ${uploaded.json?.error??''}`);
  const media=uploaded.json.media,postId=uploaded.json.post.postId;
  const image=`/api/media/object?key=${encodeURIComponent(media.originalObjectKey)}`;
  const tags=await request(a,`${posts}/${postId}/tags`,{method:'PATCH',body:{personIds:[c.id],label:'Disposable photo',description:'Release validation',photoDate:'2026-12-12'}});
  check('tag conversation photo',tags.status===200,`HTTP ${tags.status}: ${tags.json?.error??''}`);
  check('tagged nonmember cannot open photo',(await request(c,image)).status===404);
  check('unauthenticated image denied',(await request(null,image)).status===401);
  const memberImage=await request(b,image);check('member receives authorized image link',memberImage.status===307);
  const location=memberImage.headers.match(/^location:\s*(.+)$/im)?.[1].trim();
  const bytes=await fetch(location);check('object link serves image',bytes.status===200&&bytes.headers.get('content-type').startsWith('image/'));await bytes.arrayBuffer();
  const thumb=await request(b,`/api/media/object?key=${encodeURIComponent(media.thumbnailObjectKey)}`);check('member thumbnail authorized',thumb.status===307);
  const csrf=await request(a,'/api/auth/csrf',{legacy:true});
  const legacyLogin=await request(a,'/api/auth/callback/credentials',{legacy:true,method:'POST',raw:new URLSearchParams({csrfToken:csrf.json.csrfToken,username:a.username,password:a.password,tenantKey:'snowestes',callbackUrl:eflUrl,json:'true'}).toString(),contentType:'application/x-www-form-urlencoded'});
  const legacySession=await request(a,'/api/auth/session',{legacy:true});
  check('legacy authenticated fixture session',legacyLogin.status===200&&!!legacySession.json?.user);
  check('legacy image fallback rejects private file',(await request(a,`/t/snowestes/viewer/photo/${media.fileId}`,{legacy:true})).status===404);
  check('legacy metadata rejects private file',(await request(a,`/api/t/snowestes/photos/${media.fileId}`,{legacy:true})).status===404);
  check('nonowner cannot remove owner',(await request(b,`${base}/members`,{method:'POST',body:{action:'remove',targetPersonId:a.id}})).status>=400);
  check('mute succeeds',(await request(b,`${base}/members`,{method:'POST',body:{action:'mute'}})).status===200);
  check('mute persisted',(await query('SELECT muted_until FROM share_thread_members WHERE thread_id=:g AND person_id=:p',{g:circleId,p:b.id})).rows[0].MUTED_UNTIL.startsWith('9999'));
  check('block succeeds',(await request(a,'/api/access/blocks',{method:'PUT',body:{personId:b.id,blocked:true}})).status===200);
  const preview=await request(b,'/api/access/preview',{method:'POST',body:{targetPersonId:a.id}});
  check('block hides profile content',preview.status===200&&Object.values(preview.json.preview.sharing.scopes).every(s=>!s.allowed));
  check('block retains existing group history',(await request(b,posts)).json?.posts?.length>=2);
  check('block prevents new groups containing pair',(await request(c,'/api/conversations/circles',{method:'POST',body:{title:'Must reject',memberPersonIds:[a.id,b.id]}})).status===400);
  check('remove member succeeds',(await request(a,`${base}/members`,{method:'POST',body:{action:'remove',targetPersonId:b.id}})).status===200);
  check('removed member image denied',(await request(b,image)).status===404);
  const removedPosts=await request(b,posts);check('removed member history unavailable',removedPosts.status>=400||removedPosts.json?.posts?.length===0);
  check('removed member upload denied',(await request(b,`${posts}/upload`,{method:'POST',form:[`file=@${png};type=image/png`]})).status===404);
  check('app access disable succeeds',(await request(a,'/api/access/accounts',{method:'PUT',body:{personId:c.id,enabled:false}})).status===200);
  check('existing cookie denied after app revocation',(await request(c,'/api/conversations/circles')).status===401);
  const nextGroup=await request(a,'/api/conversations/circles',{method:'POST',body:{title:'Ownership validation',memberPersonIds:[d.id]}});
  const memberPath=`/api/conversations/circles/${nextGroup.json.circle.circleId}/members`;
  check('owner must transfer before leaving',(await request(a,memberPath,{method:'POST',body:{action:'leave'}})).status===400);
  check('ownership transfer succeeds',(await request(a,memberPath,{method:'POST',body:{action:'transfer',targetPersonId:d.id}})).status===200);
  check('former owner can leave',(await request(a,memberPath,{method:'POST',body:{action:'leave'}})).status===200);
  const resetToken=randomBytes(24).toString('base64url');
  await withConnection(async cn=>{await cn.execute("INSERT INTO password_resets(reset_id,person_id,family_group_key,reset_email,username,token_hash,status,expires_at,created_at) VALUES (:id,:person,'famailink',:email,:username,:hash,'pending',:expiry,:stamp)",{id:`fm-reset-${randomBytes(8).toString('hex')}`,person:d.id,email:`${d.username}@example.invalid`,username:d.username,hash:createHash('sha256').update(resetToken).digest('hex'),expiry:new Date(Date.now()+600000).toISOString(),stamp:new Date().toISOString()});await cn.commit();});
  const changedPassword=randomBytes(24).toString('base64url');
  check('password reset succeeds',(await request(d,`/api/password-reset/${resetToken}`,{method:'POST',body:{password:changedPassword}})).status===200);
  check('password reset revokes old cookie',(await request(d,'/api/conversations/circles')).status===401);
  check('password reset replay denied',(await request(null,`/api/password-reset/${resetToken}`,{method:'POST',body:{password:changedPassword}})).status===400);
  d.password=changedPassword;await login(d);
  for(const pathname of ['/tree','/conversations','/administration'])check(`deployed page ${pathname}`,(await request(a,pathname)).status===200);
  report.passed=true;
} catch(error) { report.passed=false;report.error=error.code??error.message;console.log(JSON.stringify({validation:'failed',error:report.error})); }
finally {
  try{await cleanup();}catch(error){report.cleanupError=error.code??error.message;console.log(JSON.stringify({cleanup:'failed',error:report.cleanupError}));}
  report.finishedAt=new Date().toISOString();
  fs.writeFileSync(path.join(evidenceDir,`deployed-validation-${prefix}.json`),JSON.stringify(report,null,2));
  fs.writeFileSync(path.join(evidenceDir,'deployed-validation.json'),JSON.stringify(report,null,2));
}
process.exit(report.passed&&report.cleanup?0:1);
