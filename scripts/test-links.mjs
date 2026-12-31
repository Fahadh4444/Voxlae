// Integration check for changeable links: redirects, editing, limits, ownership, reports, blocking and deletion.
// Uses temporary local accounts and the server at TEST_BASE_URL.
import assert from 'node:assert/strict';
import postgres from 'postgres';
import { SignJWT } from 'jose';
const origin=process.env.TEST_BASE_URL||'http://localhost:3000';
for(const value of [process.env.DATABASE_URL,origin])assert.ok(['localhost','127.0.0.1','[::1]'].includes(new URL(value).hostname),'local database and app only');
const db=postgres(process.env.DATABASE_URL,{max:1,prepare:false});
const stamp=Date.now();const users=[];const codes=new Set();
const key=new TextEncoder().encode(process.env.JWT_SECRET);const alg=key.length>=64?'HS512':key.length>=48?'HS384':'HS256';
const ip=`198.51.100.${stamp%250}`;
async function request(path,{method='GET',body,headers={}}={}){const r=await fetch(origin+path,{method,redirect:'manual',headers:{'content-type':'application/json',...headers},body:body&&JSON.stringify(body)});const j=await r.json();return {status:r.status,data:j.data,error:j.error,message:j.message};}
async function account(label,email=`links-${label}-${stamp}@example.invalid`){
  const [u]=await db`INSERT INTO users (name,email,email_verified,onboarding_completed,active_role) VALUES ('Links Test',${email},true,true,'INFLUENCER') RETURNING user_id`;
  const userId=Number(u.user_id);users.push(userId);
  await db`INSERT INTO user_roles (user_id,role) VALUES (${userId},'INFLUENCER') ON CONFLICT DO NOTHING`.catch(()=>{});
  const token=await new SignJWT({userId,email,roles:['INFLUENCER'],activeRole:'INFLUENCER'}).setProtectedHeader({alg}).setSubject(email).setIssuedAt().setExpirationTime('15m').sign(key);
  const call=(path,method='GET',body)=>request(path,{method,body,headers:{authorization:`Bearer ${token}`}});
  return {userId,call,remove:async()=>(await fetch(`${origin}/api/account`,{method:'DELETE',headers:{authorization:`Bearer ${token}`}})).status,make:async(destination,label='')=>{const r=await call('/api/links','POST',{destination,label});if(r.data)codes.add(r.data.code);return r;}};
}
const open=(path,headers={})=>fetch(origin+path,{redirect:'manual',headers:{'user-agent':'Mozilla/5.0 (iPhone)',...headers}});
const scans=async code=>Number((await db`SELECT scans FROM short_links WHERE code=${code}`)[0].scans);
async function eventually(check,label){for(let i=0;i<40;i++){if(await check())return;await new Promise(r=>setTimeout(r,50));}assert.fail(label);}
try {
  const a=await account('a'),b=await account('b');
  assert.equal((await request('/api/links')).status,401,'signed-out visitors cannot list links');

  const made=await a.make('instagram.com/example','  Jacket  ');
  assert.equal(made.status,200,made.message);const link=made.data;
  assert.match(link.code,/^[2-9A-HJ-NP-Z]{6}$/);assert.equal(link.destination,'https://instagram.com/example');assert.equal(link.label,'Jacket');
  assert.equal(`HTTPS://VOXLAE.COM/R/${link.code}`.length,27,'fits the smallest useful QR size (29 letters at level Q)');

  // Lowercase, capitals (as a QR code holds it) and mixed case all open the same place, temporarily.
  for(const path of [`/r/${link.code}`,`/R/${link.code}`,`/r/${link.code.toLowerCase()}`,`/R/${link.code.toLowerCase()}`]){
    const r=await open(path);assert.equal(r.status,302,path);assert.equal(r.headers.get('location'),'https://instagram.com/example',path);
    assert.match(r.headers.get('cache-control'),/no-store/);assert.match(r.headers.get('x-robots-tag'),/noindex/);
  }
  await eventually(async()=>await scans(link.code)===4,'four opens are counted');
  await open(`/r/${link.code}`,{'user-agent':'Googlebot/2.1'});await fetch(`${origin}/r/${link.code}`,{method:'HEAD',redirect:'manual'});
  await new Promise(r=>setTimeout(r,300));assert.equal(await scans(link.code),4,'bots and HEAD requests are not counted');

  // The point of the feature: same code, new destination, straight away.
  const edited=await a.call(`/api/links/${link.code}`,'PATCH',{destination:'https://example.com/new?a=1#part'});
  assert.equal(edited.status,200);assert.equal(edited.data.label,'Jacket','editing the address keeps the name');
  assert.equal((await open(`/r/${link.code}`)).headers.get('location'),'https://example.com/new?a=1#part');

  assert.equal((await a.call(`/api/links/${link.code}`,'PATCH',{paused:true})).data.status,'paused');
  let page=await open(`/r/${link.code}`);assert.equal(page.status,404);assert.match(await page.text(),/paused/);
  assert.equal((await a.call(`/api/links/${link.code}`,'PATCH',{paused:false})).data.status,'active');
  assert.equal((await open(`/r/${link.code}`)).status,302);

  for(const bad of ['','javascript:alert(1)','data:text/html,x','ftp://example.com','https://user:pass@example.com','http://127.0.0.1/x','http://2130706433/','http://[::1]/','http://localhost:3000','https://voxlae.com/r/ABCDEF','https://www.voxlae.com/R/ABCDEF','not a link',`https://example.com/${'a'.repeat(2100)}`]){
    const r=await a.call('/api/links','POST',{destination:bad});assert.equal(r.status,400,`refuses ${bad.slice(0,40)}`);assert.equal(r.error,'validation_error');
  }
  assert.equal((await a.call(`/api/links/${link.code}`,'PATCH',{destination:'javascript:alert(1)'})).status,400,'edits are checked too');
  assert.equal((await a.call(`/api/links/${link.code}`,'PATCH',{})).status,400);

  // Other accounts can't see or touch it.
  assert.deepEqual((await b.call('/api/links')).data,[]);
  assert.equal((await b.call(`/api/links/${link.code}`,'PATCH',{destination:'https://evil.example'})).status,404);
  assert.equal((await b.call(`/api/links/${link.code}`,'DELETE')).status,404);

  // Unknown and malformed codes get a friendly page.
  for(const path of ['/r/ZZZZZZ','/r/0OIL11','/r/x']){page=await open(path);assert.equal(page.status,404,path);assert.match(await page.text(),/isn’t here/);}

  // The limit holds when requests arrive together, and a trial ending doesn't matter.
  await db`UPDATE users SET created_at=now()-interval '400 days' WHERE user_id=${b.userId}`;
  const burst=await Promise.all(Array.from({length:13},(_,i)=>b.make(`https://example.com/${i}`)));
  assert.equal(burst.filter(r=>r.status===200).length,10);assert.ok(burst.filter(r=>r.status!==200).every(r=>r.error==='link_limit'));
  const spare=burst.find(r=>r.data).data.code;
  assert.equal((await b.call(`/api/links/${spare}`,'DELETE')).status,200);
  assert.equal((await open(`/r/${spare}`)).status,404,'a deleted link stops');
  assert.equal((await b.call('/api/links')).data.length,9);assert.equal((await b.make('https://example.com/again')).status,200,'deleting frees a place');
  const [tomb]=await db`SELECT status,destination,label FROM short_links WHERE code=${spare}`;
  assert.deepEqual({...tomb},{status:'deleted',destination:null,label:''},'the code is kept, its content is not');
  await b.call(`/api/links/${burst.filter(r=>r.data)[1].data.code}`,'DELETE');
  let last;for(let i=0;i<8;i++)last=await b.make('https://example.com/loop').then(async r=>{if(r.data)await b.call(`/api/links/${r.data.code}`,'DELETE');return r;});
  assert.equal(last.status,429,'making and deleting links in a loop is limited per day');

  // Reports and moderation.
  const report=body=>request('/api/links/report',{method:'POST',body,headers:{'x-forwarded-for':ip,'cf-connecting-ip':ip}});
  assert.equal((await report({link:`https://voxlae.com/r/${link.code.toLowerCase()}?x=1`,reason:'scam',details:'Looks fake'})).status,200);
  assert.equal((await report({link:'ZZZZZZ',reason:'scam'})).status,404);assert.equal((await report({link:'nope',reason:'scam'})).status,400);assert.equal((await report({link:link.code,reason:'made-up'})).status,400);
  assert.equal((await a.call('/api/admin/links')).status,403,'only admins can review');
  assert.equal((await a.call(`/api/admin/links/${link.code}`,'POST',{action:'block'})).status,403);
  const adminEmail=(process.env.ADMIN_EMAILS||'').split(',')[0]?.trim();
  if(adminEmail&&!(await db`SELECT 1 FROM users WHERE lower(email)=lower(${adminEmail})`).length){
    const admin=await account('admin',adminEmail);
    const listed=(await admin.call('/api/admin/links')).data.find(row=>row.code===link.code);assert.equal(listed.openReports,1);assert.equal(listed.reports[0].details,'Looks fake');
    assert.equal((await admin.call(`/api/admin/links/${link.code}`,'POST',{action:'block'})).status,200);
    assert.equal((await open(`/r/${link.code}`)).status,404,'a blocked link stops at once');
    assert.equal((await a.call(`/api/links/${link.code}`,'PATCH',{paused:false})).error,'link_blocked','its owner cannot switch it back on');
    assert.equal((await admin.call(`/api/admin/links/${link.code}`,'POST',{action:'unblock'})).status,200);
    assert.equal((await a.call('/api/links')).data[0].status,'paused','unblocked links wait for their owner');
    assert.equal((await admin.call('/api/admin/links')).data.some(row=>row.code===link.code),false,'settled reports leave the list');
    await a.call(`/api/links/${link.code}`,'PATCH',{paused:false});
  } else console.warn('SKIPPED admin checks: set ADMIN_EMAILS to an address without a local account.');
  for(let i=0;i<5;i++)last=await report({link:link.code,reason:'other'});
  assert.equal(last.status,429,'reports are limited');

  // Deleting the account stops its links and clears what it entered, but never frees the code.
  assert.equal((await open(`/r/${link.code}`)).status,302);
  assert.equal(await a.remove(),204);
  assert.equal((await open(`/r/${link.code}`)).status,404);
  const [left]=await db`SELECT user_id,status,destination,label FROM short_links WHERE code=${link.code}`;
  assert.deepEqual({...left},{user_id:null,status:'deleted',destination:null,label:''});

  for(const path of ['/tools','/tools/changeable-links','/report-link']){const r=await fetch(origin+path);assert.equal(r.status,200,path);}
  assert.match(await (await fetch(`${origin}/tools`)).text(),/Free tools/);
  assert.match(await (await fetch(`${origin}/sitemap.xml`)).text(),/\/tools\/changeable-links/);
  console.log('PASS: capital/lowercase codes, temporary redirects, instant edits, pausing, address checks, ownership, limits, scan counts, reports, blocking, deletion and account removal.');
} finally {
  for(const id of users)await db`DELETE FROM users WHERE user_id=${id}`;
  for(const code of codes)await db`DELETE FROM short_links WHERE code=${code}`;
  for(const id of users)await db`DELETE FROM rate_limit_windows WHERE bucket IN ('link_create','link_update') AND key=${String(id)}`;
  await db`DELETE FROM rate_limit_windows WHERE bucket='link_report' AND updated_at>=to_timestamp(${stamp/1000})`;
  await db.end();
}
