// Integration check for changing a Store address: 14-day limit, 30-day redirects and name reservation.
// Uses a temporary local account and the server at TEST_BASE_URL. Run with: node --env-file=.env.local scripts/test-store-address.mjs
import assert from 'node:assert/strict';
import postgres from 'postgres';
import { SignJWT } from 'jose';
const origin=process.env.TEST_BASE_URL||'http://localhost:3000';
const db=postgres(process.env.DATABASE_URL,{max:1,prepare:false});
const stamp=Date.now();const users=[];
const key=new TextEncoder().encode(process.env.JWT_SECRET);const alg=key.length>=64?'HS512':key.length>=48?'HS384':'HS256';
async function account(label){
  const email=`address-${label}-${stamp}@example.invalid`;
  const [u]=await db`INSERT INTO users (name,email,email_verified,onboarding_completed,active_role) VALUES ('Address Test',${email},true,true,'INFLUENCER') RETURNING user_id`;
  const userId=Number(u.user_id);users.push(userId);
  await db`INSERT INTO user_roles (user_id,role) VALUES (${userId},'INFLUENCER') ON CONFLICT DO NOTHING`.catch(()=>{});
  const token=await new SignJWT({userId,email,roles:['INFLUENCER'],activeRole:'INFLUENCER'}).setProtectedHeader({alg}).setSubject(email).setIssuedAt().setExpirationTime('15m').sign(key);
  const call=async(path,body,method='POST')=>{const r=await fetch(origin+path,{method,headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},body:body&&JSON.stringify(body)});const j=await r.json();return {status:r.status,data:j.data,error:j.error};};
  return {userId,call};
}
try {
  const a=await account('a');const b=await account('b');
  const first=`addr-a-${stamp}`,second=`addr-a2-${stamp}`,third=`addr-a3-${stamp}`;
  let store=(await a.call('/api/store',{slug:first,displayName:'Address Test'})).data;
  assert.equal(store.nextAddressChangeAt,null,'a new Store can change its address');
  const doc={...store.draft,bio:'Testing address changes for this store.',items:[{id:crypto.randomUUID(),type:'link',title:'Site',url:'https://example.com',description:'',imageUrl:'',priceLabel:'',visible:true}]};
  store=(await a.call('/api/store',{version:store.version,document:doc},'PUT')).data;
  store=(await a.call('/api/store/publish',{version:store.version,publish:true})).data;
  const itemId=doc.items[0].id;

  assert.equal((await a.call('/api/store/address',{slug:first})).status,400,'same address is rejected');
  assert.equal((await a.call('/api/store/address',{slug:'admin'})).status,409,'reserved names are rejected');
  const moved=await a.call('/api/store/address',{slug:second});
  assert.equal(moved.status,200);assert.equal(moved.data.slug,second);assert.ok(moved.data.nextAddressChangeAt,'the 14-day wait starts');
  const wait=(new Date(moved.data.nextAddressChangeAt)-Date.now())/86_400_000;assert.ok(wait>13.9&&wait<=14,'next change is 14 days away');
  assert.equal(moved.data.version,store.version,'changing the address does not touch the draft version');

  const page=await fetch(`${origin}/s/${first}`,{redirect:'manual'});
  assert.equal(page.status,307,'old address redirects');assert.match(page.headers.get('location'),new RegExp(`/s/${second}$`));
  const offer=await fetch(`${origin}/s/${first}/o/${itemId}`,{redirect:'manual'});
  assert.equal(offer.status,307);assert.match(offer.headers.get('location'),new RegExp(`/s/${second}/o/${itemId}$`));
  const click=await fetch(`${origin}/s/${first}/go/${itemId}`,{redirect:'manual'});
  assert.equal(click.status,307);assert.match(click.headers.get('location'),new RegExp(`/s/${second}/go/${itemId}$`));
  assert.equal((await fetch(`${origin}/s/${second}`,{redirect:'manual'})).status,200,'new address serves the Store');

  assert.equal((await a.call('/api/store/address',{slug:third})).status,429,'a second change within 14 days is refused');
  assert.equal((await b.call(`/api/store/availability?name=${first}`,undefined,'GET')).data.available,false,'old address is reserved for others');
  assert.equal((await b.call('/api/store',{slug:first,displayName:'Other'})).status,409,'others cannot claim the old address');
  assert.equal((await a.call(`/api/store/availability?name=${first}`,undefined,'GET')).data.available,true,'the owner may take the old address back');

  // After 14 days the owner can move back to the old address, which ends that redirect.
  await db`UPDATE creator_stores SET slug_changed_at=now()-interval '15 days' WHERE user_id=${a.userId}`;
  const back=await a.call('/api/store/address',{slug:first});assert.equal(back.status,200);assert.equal(back.data.slug,first);
  assert.equal((await db`SELECT count(*)::int AS n FROM store_slug_redirects WHERE old_slug=${first}`)[0].n,0,'taking an old address back removes its redirect');
  assert.equal((await fetch(`${origin}/s/${second}`,{redirect:'manual'})).status,307,'the address just left now redirects');

  // After 30 days the redirect stops and the name is free for others.
  await db`UPDATE store_slug_redirects SET created_at=now()-interval '31 days' WHERE old_slug=${second}`;
  assert.equal((await fetch(`${origin}/s/${second}`,{redirect:'manual'})).status,404,'expired redirects stop');
  assert.equal((await b.call(`/api/store/availability?name=${second}`,undefined,'GET')).data.available,true,'expired names are released');
  const claimed=await b.call('/api/store',{slug:second,displayName:'Other'});assert.equal(claimed.status,200);assert.equal(claimed.data.slug,second);

  const rls=await db`SELECT relrowsecurity FROM pg_class WHERE relname='store_slug_redirects'`;assert.equal(rls[0].relrowsecurity,true,'RLS is on');
  console.log('PASS: Store address changes: 14-day limit, 307 redirects for pages/offers/links, 30-day reservation and release, owner reclaim, RLS.');
} finally {
  if(users.length)await db`DELETE FROM users WHERE user_id IN ${db(users)}`;
  await db.end();
}
