// Release utility: dry-run by default. Apply only during an approved release.
// node --experimental-strip-types famailink/scripts/staging-lifecycle.mjs --env <env-file> --out <backup-file> [--apply]
import fs from 'node:fs';
import {createRequire,registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {ObjectStorageClient} from 'oci-objectstorage';
const require=createRequire(import.meta.url);
registerHooks({resolve(s,c,n){return s==='server-only'?{url:pathToFileURL(require.resolve('next/dist/compiled/server-only/empty.js')).href,shortCircuit:true}:n(s,c);}});
const args=process.argv.slice(2);
const option=name=>args[args.indexOf(name)+1];
if(!args.includes('--env')||!args.includes('--out'))throw Error('Specify --env and --out; dry-run is the default.');
require('@next/env').processEnv([{path:'release',contents:fs.readFileSync(option('--env'),'utf8'),env:{}}],process.cwd(),{info(){},error(){}},true);
const {getOciAuthenticationProvider}=await import('../lib/oci/auth.ts');
const region=process.env.OCI_REGION?.trim();
const location={namespaceName:process.env.OCI_OBJECT_NAMESPACE?.trim(),bucketName:process.env.OCI_OBJECT_BUCKET?.trim()};
if(!region||!location.namespaceName||!location.bucketName)throw Error('Storage configuration missing');
const prefix=(process.env.OCI_OBJECT_MEDIA_PREFIX?.trim()||'efl-media')+'/famailink/share/staging/';
const client=new ObjectStorageClient({authenticationDetailsProvider:getOciAuthenticationProvider().provider});
client.endpoint=`https://objectstorage.${region}.oraclecloud.com`;
const {bucket}=await client.getBucket(location);
if(bucket.publicAccessType!=='NoPublicAccess')throw Error('Private bucket required');
if(bucket.versioning!=='Disabled')throw Error('Review staging-version cleanup before applying to a versioned bucket');
const current=await client.getObjectLifecyclePolicy(location).catch(e=>{if(e.statusCode===404)return null;throw e;});
const rules=current?.objectLifecyclePolicy?.items??[];
const rule={name:'famailink-expired-staging',target:'objects',action:'DELETE',timeAmount:1,timeUnit:'DAYS',isEnabled:true,objectNameFilter:{inclusionPrefixes:[prefix]}};
const existing=rules.find(r=>r.name===rule.name);
if(existing)throw Error('Named staging rule already exists: inspect current policy instead of overwriting it');
const proposed={items:[...rules,rule]};
// Exclusive creation prevents overwriting an earlier release backup.
fs.writeFileSync(option('--out'),JSON.stringify({checkedAt:new Date().toISOString(),location,previous:current?.objectLifecyclePolicy??null,eTag:current?.eTag,proposed},null,2),{flag:'wx'});
console.log(JSON.stringify({mode:args.includes('--apply')?'apply':'dry-run',existingRules:rules.length,stagingRule:rule}));
if(args.includes('--apply')){
 await client.putObjectLifecyclePolicy({...location,putObjectLifecyclePolicyDetails:proposed,...(current?{ifMatch:current.eTag}:{ifNoneMatch:'*'})});
 const saved=(await client.getObjectLifecyclePolicy(location)).objectLifecyclePolicy;
 const applied=saved.items?.find(r=>r.name===rule.name);
 if(!applied?.isEnabled||applied.action!=='DELETE'||applied.timeAmount!==1||applied.timeUnit!=='DAYS'||applied.target!=='objects'||applied.objectNameFilter?.inclusionPrefixes?.length!==1||applied.objectNameFilter.inclusionPrefixes[0]!==prefix||saved.items.length!==proposed.items.length)throw Error('Lifecycle readback did not match proposed scope');
 console.log(JSON.stringify({applied:true,verifiedPrefix:prefix}));
}
