/** Local database + HTTP authorization checks. No social connections or messages. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import postgres from 'postgres';
import { SignJWT } from 'jose';
import './lib/load-typescript.mjs';
const target = new URL(process.env.DATABASE_URL);
const origin = new URL(process.env.TEST_BASE_URL||'http://localhost:3000');
for(const url of [target,origin]) assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname),'Tests require local targets');
const require = createRequire(import.meta.url);
const { recordActivation,activationReport } = require('../src/domains/activation/service.ts');
const sql = postgres(target.toString(),{max:1,prepare:false});
const prefix = `activation-check-${Date.now()}`;
const ids = [];
try {
  const [base] = await sql`SELECT started_at FROM creator_activation_config WHERE id=1`;
  assert.ok(base);
  const seed = async(suffix)=>{
    const email=`${prefix}-${suffix}@example.invalid`;
    const [user] = await sql`INSERT INTO users (name,email,email_verified,onboarding_completed,active_role) VALUES ('Activation fixture',${email},true,true,'INFLUENCER') RETURNING user_id`;
    ids.push(user.user_id);return {id:Number(user.user_id),email};
  };
  const before = await activationReport(7);
  const first = await seed('first');
  const second = await seed('second');
  const events = ['account_verified','setup_completed','store_created','store_published','store_link_copied','instagram_connected','automation_enabled'];
  for (const event of events) await recordActivation(first.id,event);
  await recordActivation(first.id,'store_published');
  assert.equal(Number((await sql`SELECT count(*) FROM creator_activation_events WHERE user_id=${first.id}`)[0].count),7,'Retries count once');
  await recordActivation(second.id,'account_verified');
  await recordActivation(second.id,'store_published'); // No setup/create, excluded from sequential funnel.
  const after = await activationReport(7);
  assert.equal(after.counts.accounts-before.counts.accounts,2);
  assert.equal(after.counts.account_verified-before.counts.account_verified,2);
  for (const event of events.slice(1)) assert.equal(after.counts[event]-before.counts[event],1,`${event} requires previous steps`);
  assert.ok(Date.parse(after.cohortSince)>=Date.parse(base.started_at));
  const dmOnly = await seed('dm-only');
  for (const event of ['account_verified','setup_completed','instagram_connected','automation_enabled']) await recordActivation(dmOnly.id,event);
  const independent = await activationReport(7);
  assert.equal(independent.counts.automation_enabled-after.counts.automation_enabled,1,'DM activation does not require a Store');
  assert.equal(independent.counts.store_published,after.counts.store_published);
  const backwards = await seed('backwards');
  for (const event of ['account_verified','setup_completed','store_created','store_published']) await recordActivation(backwards.id,event);
  await sql`UPDATE creator_activation_events SET occurred_at=(SELECT created_at-interval '1 second' FROM users WHERE user_id=${backwards.id}) WHERE user_id=${backwards.id} AND event='store_published'`;
  assert.equal((await activationReport(7)).counts.store_published,independent.counts.store_published,'Out-of-order milestones do not count');
  const historical = await seed('historical');
  await sql`UPDATE users SET created_at=${new Date(new Date(base.started_at).getTime()-1000).toISOString()} WHERE user_id=${historical.id}`;
  for (const event of events) await recordActivation(historical.id,event);
  const excludingHistory = await activationReport(7);
  assert.equal(excludingHistory.counts.accounts,independent.counts.accounts+1,'Pre-rollout accounts are excluded');
  assert.equal(excludingHistory.counts.store_published,independent.counts.store_published);
  // Real HTTP boundaries: anonymous cannot read/write; non-admin cannot aggregate; copy requires publication.
  const secret = new TextEncoder().encode(process.env.JWT_SECRET);
  const alg = secret.length>=64?'HS512':secret.length>=48?'HS384':'HS256';
  const token = await new SignJWT({userId:second.id,email:second.email,roles:['INFLUENCER'],activeRole:'INFLUENCER'}).setProtectedHeader({alg}).setSubject(second.email).setIssuedAt().setExpirationTime('5m').sign(secret);
  assert.equal((await fetch(new URL('/api/admin/activation',origin))).status,401);
  assert.equal((await fetch(new URL('/api/admin/activation',origin),{headers:{authorization:`Bearer ${token}`}})).status,403);
  assert.equal((await fetch(new URL('/api/activation',origin),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({event:'store_link_copied'})})).status,401);
  const send = event=>fetch(new URL('/api/activation',origin),{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${token}`},body:JSON.stringify({event})});
  assert.equal((await send('automation_enabled')).status,400,'Browser cannot forge server milestones');
  assert.equal((await send('store_link_copied')).status,409,'Cannot count unpublished sharing');
  assert.equal((await fetch(new URL('/api/activation',origin),{headers:{authorization:`Bearer ${token}`}})).status,200);
  await sql`DELETE FROM users WHERE user_id=${first.id}`;
  assert.equal((await sql`SELECT 1 FROM creator_activation_events WHERE user_id=${first.id}`).length,0,'Account deletion removes milestone data');
  assert.ok((await sql`SELECT relrowsecurity FROM pg_class WHERE relname IN ('creator_activation_events','creator_activation_config')`).every(row=>row.relrowsecurity));
  console.log('PASS: activation first occurrence, sequential independent funnels, rollout boundary, owner/admin authorization, browser event restrictions and deletion cascade.');
} finally {
  for(const id of ids) await sql`DELETE FROM users WHERE user_id=${id}`;
  await sql.end();
  await globalThis.__voxlaeSql?.end();
}
