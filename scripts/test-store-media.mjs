// Integration check for Store photos: upload, serving, validation, cleanup of replaced photos and
// removal with the account. Runs against TEST_BASE_URL with local storage (no R2 outside Workers).
// Run with: node --env-file=.env.local scripts/test-store-media.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import postgres from 'postgres';
import { SignJWT } from 'jose';
const origin=process.env.TEST_BASE_URL||'http://localhost:3000';
const mediaDir=process.env.LOCAL_MEDIA_DIR||path.join(process.cwd(),'.local-media');
const db=postgres(process.env.DATABASE_URL,{max:1,prepare:false});
const stamp=Date.now();let userId;
const webp=Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64');
const key=new TextEncoder().encode(process.env.JWT_SECRET);const alg=key.length>=64?'HS512':key.length>=48?'HS384':'HS256';
const settle=()=>new Promise(resolve=>setTimeout(resolve,700));// cleanup runs just after the response
const fileFor=url=>path.join(mediaDir,'store-media',url.slice('/media/'.length));
try {
  const email=`media-${stamp}@example.invalid`;
  const [u]=await db`INSERT INTO users (name,email,email_verified,onboarding_completed,active_role) VALUES ('Media Test',${email},true,true,'INFLUENCER') RETURNING user_id`;
  userId=Number(u.user_id);
  await db`INSERT INTO user_roles (user_id,role) VALUES (${userId},'INFLUENCER') ON CONFLICT DO NOTHING`.catch(()=>{});
  const token=await new SignJWT({userId,email,roles:['INFLUENCER'],activeRole:'INFLUENCER'}).setProtectedHeader({alg}).setSubject(email).setIssuedAt().setExpirationTime('15m').sign(key);
  const auth={authorization:`Bearer ${token}`};
  const json=async(p,body,method='POST')=>{const r=await fetch(origin+p,{method,headers:{...auth,'content-type':'application/json'},body:body&&JSON.stringify(body)});const j=await r.json();return {status:r.status,data:j.data};};
  const upload=async(bytes,kind='avatar',headers={})=>{const r=await fetch(`${origin}/api/store/media?kind=${kind}`,{method:'POST',headers:{...auth,'content-type':'image/webp',...headers},body:bytes});const j=await r.json().catch(()=>({}));return {status:r.status,url:j.data?.url};};

  assert.equal((await upload(webp)).status,404,'a Store is needed first');
  let store=(await json('/api/store',{slug:`media-${stamp}`,displayName:'Media Test'})).data;

  // Upload and serving
  const a=await upload(webp);assert.equal(a.status,200);assert.match(a.url,/^\/media\/[0-9a-f-]{36}\.webp$/);
  const served=await fetch(origin+a.url);assert.equal(served.status,200);
  assert.equal(served.headers.get('content-type'),'image/webp');assert.match(served.headers.get('cache-control'),/immutable/);assert.equal(served.headers.get('x-content-type-options'),'nosniff');
  assert.deepEqual(Buffer.from(await served.arrayBuffer()),webp,'served bytes match the upload');
  assert.ok(existsSync(fileFor(a.url)),'stored under .local-media/store-media');

  // Validation
  assert.equal((await upload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'))).status,400,'non-images are rejected');
  assert.equal((await upload(webp,'banner')).status,400,'unknown kinds are rejected');
  assert.equal((await upload(Buffer.alloc(1_048_577,1))).status,413,'photos over 1 MB are rejected');
  assert.equal((await fetch(`${origin}/api/store/media?kind=avatar`,{method:'POST',body:webp})).status,401,'uploads need sign-in');
  assert.equal((await fetch(`${origin}/media/not-a-file.webp`)).status,404);
  assert.equal((await fetch(`${origin}/media/00000000-0000-4000-8000-000000000000.webp`)).status,404);

  // A is published. B replaces it in the draft only, so A stays (the live Store still shows it).
  store=(await json('/api/store',{version:store.version,document:{...store.draft,avatarUrl:a.url}},'PUT')).data;
  store=(await json('/api/store/publish',{version:store.version,publish:true})).data;
  assert.equal(store.draft.avatarUrl,a.url);
  const b=await upload(webp,'cover');assert.equal(b.status,200);
  await db`UPDATE store_media SET created_at=now()-interval '2 hours' WHERE store_id=${store.id}`;
  store=(await json('/api/store',{version:store.version,document:{...store.draft,avatarUrl:b.url}},'PUT')).data;await settle();
  assert.equal((await fetch(origin+a.url)).status,200,'a photo still on the live Store is kept');

  // Publishing B makes A unused, so A is deleted (file and record).
  store=(await json('/api/store/publish',{version:store.version,publish:true})).data;await settle();
  assert.equal((await fetch(origin+a.url)).status,404,'the replaced photo is deleted after publishing');
  assert.equal(existsSync(fileFor(a.url)),false);
  assert.equal((await db`SELECT count(*)::int AS n FROM store_media WHERE id=${a.url.slice(7,43)}::uuid`)[0].n,0);
  assert.equal((await fetch(origin+b.url)).status,200,'the photo in use stays');

  // An upload that was never saved survives the grace period, then is removed on the next editor load.
  const c=await upload(webp,'item');
  await json('/api/store',undefined,'GET');await settle();
  assert.equal((await fetch(origin+c.url)).status,200,'a fresh unsaved upload is kept for an hour');
  await db`UPDATE store_media SET created_at=now()-interval '2 hours' WHERE id=${c.url.slice(7,43)}::uuid`;
  await json('/api/store',undefined,'GET');await settle();
  assert.equal((await fetch(origin+c.url)).status,404,'an abandoned upload is removed');

  // Deleting the account removes its photo files too.
  assert.equal((await fetch(`${origin}/api/account`,{method:'DELETE',headers:auth})).status,204);
  userId=undefined;
  assert.equal(existsSync(fileFor(b.url)),false,'account deletion removes photo files');
  assert.equal((await fetch(origin+b.url)).status,404);

  const rls=await db`SELECT relrowsecurity FROM pg_class WHERE relname='store_media'`;assert.equal(rls[0].relrowsecurity,true,'RLS is on');
  console.log('PASS: Store photos: upload/serve/cache headers, image and size validation, live-photo retention, cleanup after publish, abandoned uploads, account deletion, RLS.');
} finally {
  if(userId)await db`DELETE FROM users WHERE user_id=${userId}`;
  await db.end();
}
