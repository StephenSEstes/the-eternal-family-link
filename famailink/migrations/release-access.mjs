// Operational runner. Requires Node 24 and --conditions=react-server.
// No secrets are printed; evidence stays outside the repository.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { registerHooks, createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import oracledb from 'oracledb';
import { ObjectStorageClient } from 'oci-objectstorage';
import { withConnection } from '../lib/oci/client.ts';
const require = createRequire(import.meta.url);
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier === 'server-only') return { url: pathToFileURL(require.resolve('next/dist/compiled/server-only/empty.js')).href, shortCircuit: true };
  return nextResolve(specifier, context);
} });
const { getOciAuthenticationProvider } = await import('../lib/oci/auth.ts');

const mode = process.argv[2];
const evidenceDir = process.argv[3];
if (!['inspect', 'migrate', 'verify', 'storage', 'retire-grants'].includes(mode) || !evidenceDir || !path.isAbsolute(evidenceDir)) {
  throw new Error('Use inspect|migrate|verify|storage|retire-grants and an absolute evidence directory.');
}
const envFile = ['storage','retire-grants'].includes(mode) ? '.vercel/access-release.production.env' : 'famailink/.vercel/access-release.production.env';
require('@next/env').processEnv([{path:'release.production.env',contents:fs.readFileSync(envFile, 'utf8'),env:{}}], process.cwd(), {info(){},error(){}}, true);
fs.mkdirSync(evidenceDir, { recursive: true });
const write = (name, value) => fs.writeFileSync(path.join(evidenceDir, name), JSON.stringify(value, null, 2));
const read = name => JSON.parse(fs.readFileSync(path.join(evidenceDir, name), 'utf8'));
const sql = fs.readFileSync('famailink/migrations/2026-12-12-access.sql', 'utf8');
const candidateSql = sql.slice(sql.indexOf('SELECT u.person_id, u.username, u.role')).split(';')[0];
const options = { outFormat: oracledb.OUT_FORMAT_OBJECT };
const uniqueCandidates = rows => {
  const result = new Map();
  for (const row of rows) {
    const grant = { personId: row.PERSON_ID.trim(), appRole: row.ROLE.trim().toUpperCase() === 'ADMIN' ? 'ADMIN' : 'USER' };
    if (result.has(grant.personId) && result.get(grant.personId).appRole !== grant.appRole) throw new Error('Conflicting candidate roles.');
    result.set(grant.personId, grant);
  }
  return [...result.values()].sort((a,b) => a.personId.localeCompare(b.personId));
};
async function sharedFingerprint(connection) {
  const result = {};
  for (const table of ['user_access', 'people', 'relationships', 'households', 'media_assets', 'media_links']) {
    const {rows} = await connection.execute(`SELECT * FROM ${table}`, {}, options);
    const normalized = rows.map(row => JSON.stringify(Object.fromEntries(Object.entries(row).sort()))).sort();
    result[table] = { rows: rows.length, sha256: createHash('sha256').update(JSON.stringify(normalized)).digest('hex') };
  }
  return result;
}
async function inventory() {
  const client = new ObjectStorageClient({ authenticationDetailsProvider: getOciAuthenticationProvider().provider });
  client.endpoint = `https://objectstorage.${process.env.OCI_REGION}.oraclecloud.com`;
  const location = { namespaceName: process.env.OCI_OBJECT_NAMESPACE, bucketName: process.env.OCI_OBJECT_BUCKET };
  const bucket = await client.getBucket(location);
  const grants = [];
  let page;
  do {
    const result = await client.listPreauthenticatedRequests({ ...location, limit: 1000, page });
    grants.push(...result.items); page = result.opcNextPage;
  } while (page);
  const state = { checkedAt: new Date().toISOString(), bucket: location, publicAccessType: bucket.bucket.publicAccessType,
    etag: bucket.etag, grants, activeReadGrants: grants.filter(g => /Read/.test(g.accessType) && new Date(g.timeExpires).getTime() > Date.now()) };
  return { client, location, state };
}
try {
  if (mode === 'inspect') {
    const state = await withConnection(async connection => {
      await connection.execute('SET TRANSACTION READ ONLY');
      try {
        const { rows: candidates } = await connection.execute(candidateSql, {}, options);
        const { rows: schema } = await connection.execute("SELECT table_name, column_name, data_type, data_length, nullable FROM user_tab_columns WHERE table_name IN ('FAMAILINK_APP_ACCESS','FAMAILINK_PERSON_BLOCKS') ORDER BY table_name, column_id", {}, options);
        return { checkedAt: new Date().toISOString(), candidates, uniqueGrants: uniqueCandidates(candidates), schema, fingerprints: await sharedFingerprint(connection) };
      } finally { await connection.rollback(); }
    });
    write('database-before.json', state);
    console.log(JSON.stringify({ status: 'inspected', candidateRows: state.candidates.length, distinctPeople: state.uniqueGrants.length, existingSchemaColumns: state.schema.length }));
  } else if (mode === 'migrate') {
    const before = read('database-before.json');
    const approved = uniqueCandidates(JSON.parse(fs.readFileSync(path.join(path.dirname(evidenceDir), 'famailink-2026-12-12-candidates.json'), 'utf8')).rows);
    if (JSON.stringify(approved) !== JSON.stringify(before.uniqueGrants)) throw new Error('Candidate review changed; inspect before migrating.');
    if (before.schema.length) throw new Error('Schema already exists; inspect it instead of reapplying DDL.');
    const state = await withConnection(async connection => {
      const current = uniqueCandidates((await connection.execute(candidateSql, {}, options)).rows);
      if (JSON.stringify(current) !== JSON.stringify(approved)) throw new Error('Live candidates changed.');
      const ddl = sql.slice(0, sql.indexOf('-- REVIEW CANDIDATES FIRST')).replace(/^--.*$/gm, '').split(';').map(x=>x.trim()).filter(Boolean);
      if (ddl.length !== 3 || !ddl.every(x => /^CREATE (TABLE|INDEX) /i.test(x))) throw new Error('Unexpected migration DDL.');
      for (const statement of ddl) await connection.execute(statement);
      try {
        for (const grant of approved) await connection.execute(`MERGE INTO famailink_app_access a USING (SELECT :personId person_id FROM dual) s
          ON (a.person_id = s.person_id) WHEN NOT MATCHED THEN
          INSERT (person_id, app_role, is_enabled, granted_at, granted_by_person_id)
          VALUES (:personId, :appRole, 'TRUE', :grantedAt, :reviewingAdminPersonId)`,
          {...grant, grantedAt: new Date().toISOString(), reviewingAdminPersonId: 'p-ae4081ae'}, {autoCommit:false});
        const {rows:grants} = await connection.execute('SELECT person_id, app_role, is_enabled FROM famailink_app_access ORDER BY person_id', {}, options);
        if (grants.length !== approved.length || !grants.some(x => x.PERSON_ID === 'p-ae4081ae' && x.APP_ROLE === 'ADMIN' && x.IS_ENABLED === 'TRUE')) throw new Error('Grant verification failed.');
        const fingerprints = await sharedFingerprint(connection);
        if (JSON.stringify(fingerprints) !== JSON.stringify(before.fingerprints)) throw new Error('Shared data changed during migration.');
        await connection.commit();
        return { appliedAt: new Date().toISOString(), grants, fingerprints, sharedDataUnchanged: true };
      } catch (error) { await connection.rollback(); throw error; }
    });
    write('migration-result.json', state);
    console.log(JSON.stringify({ status: 'migration-applied', grants: state.grants.length, admins: state.grants.filter(x=>x.APP_ROLE==='ADMIN').length, sharedDataUnchanged: state.sharedDataUnchanged }));
  } else if (mode === 'verify') {
    const before = read('database-before.json');
    const state = await withConnection(async connection => {
      await connection.execute('SET TRANSACTION READ ONLY');
      try {
        const fingerprints = await sharedFingerprint(connection);
        const {rows:grants} = await connection.execute('SELECT person_id, app_role, is_enabled FROM famailink_app_access ORDER BY person_id', {}, options);
        const {rows:constraints} = await connection.execute("SELECT table_name, constraint_type, status FROM user_constraints WHERE table_name IN ('FAMAILINK_APP_ACCESS','FAMAILINK_PERSON_BLOCKS') ORDER BY table_name,constraint_name", {}, options);
        const sharedDataUnchanged = JSON.stringify(fingerprints) === JSON.stringify(before.fingerprints);
        const reviewedGrantsPresent = before.uniqueGrants.every(g => grants.some(row=>row.PERSON_ID===g.personId&&row.APP_ROLE===g.appRole&&row.IS_ENABLED==='TRUE'));
        if(!sharedDataUnchanged||!reviewedGrantsPresent||constraints.some(c=>c.STATUS!=='ENABLED'))throw new Error('Post-release data verification failed.');
        return {verifiedAt:new Date().toISOString(),sharedDataUnchanged,reviewedGrantsPresent,grants,constraints};
      } finally {await connection.rollback();}
    });
    write('database-after.json',state);
    console.log(JSON.stringify({status:'database-verified',sharedDataUnchanged:state.sharedDataUnchanged,grants:state.grants.length,constraintsEnabled:state.constraints.length}));
  } else {
    const {client, location, state} = await inventory();
    if (mode === 'storage') {
      write('storage-before.json', state);
      console.log(JSON.stringify({status:'storage-inspected', publicAccessType:state.publicAccessType, totalGrants:state.grants.length, activeReadGrants:state.activeReadGrants.map(g=>({id:g.id,name:g.name,accessType:g.accessType,objectScoped:!!g.objectName,expires:g.timeExpires}))}));
    } else {
      const reviewed = read('storage-before.json');
      if (JSON.stringify(reviewed.bucket) !== JSON.stringify(location)) throw new Error('Bucket changed.');
      if (state.publicAccessType !== 'NoPublicAccess') throw new Error('Bucket is public; review bucket policy before retiring grants.');
      const broad = state.activeReadGrants.filter(g => !g.objectName || /^AnyObject/.test(g.accessType));
      if (broad.some(g => !/^(efl|famailink)-media-read-\d+$/.test(g.name))) throw new Error('Unrecognized broad read grant requires review.');
      for (const grant of broad) await client.deletePreauthenticatedRequest({...location,parId:grant.id});
      const after = (await inventory()).state;
      if (after.activeReadGrants.some(g=>!g.objectName||/^AnyObject/.test(g.accessType))) throw new Error('A broad grant remains or was reissued.');
      write('storage-after.json', {...after,retiredGrantCount:broad.length});
      console.log(JSON.stringify({status:'storage-secured',publicAccessType:after.publicAccessType,retiredGrantCount:broad.length,activeReadGrants:after.activeReadGrants.length}));
    }
  }
  process.exit(0);
} catch (error) {
  console.error(JSON.stringify({status:'release-check-failed',code:error.code??error.name,message: error.code ? 'Provider request failed; see code.' : error.message}));
  process.exit(1);
}
