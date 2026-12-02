/** Focused local store persistence/security check. Never connects to Instagram or sends messages. */
import assert from 'node:assert/strict';
import postgres from 'postgres';
import { SignJWT } from 'jose';
import { randomUUID } from 'node:crypto';
const database=new URL(process.env.DATABASE_URL);
const origin=new URL(process.env.TEST_BASE_URL||'http://localhost:3000');
assert.ok(['localhost','127.0.0.1','[::1]'].includes(database.hostname));
assert.ok(['localhost','127.0.0.1','[::1]'].includes(origin.hostname));
const db=postgres(database.toString(),{max:1,prepare:false});
const key=new TextEncoder().encode(process.env.JWT_SECRET);const alg=key.length>=64?'HS512':key.length>=48?'HS384':'HS256';
const prefix=`store-check-${Date.now()}`;const users=[];const storeIds=[];
async function seed(suffix){const email=`${prefix}-${suffix}@example.invalid`;const [row]=await db`INSERT INTO users (name,email,email_verified,onboarding_completed,active_role) VALUES ('Store fixture',${email},true,true,'INFLUENCER') RETURNING user_id`;const id=Number(row.user_id);users.push(id);const token=await new SignJWT({userId:id,email,roles:['INFLUENCER'],activeRole:'INFLUENCER'}).setProtectedHeader({alg}).setSubject(email).setIssuedAt().setExpirationTime('10m').sign(key);return {id,token};}
async function request(path,{method='GET',token,body,cookie}={}){const response=await fetch(new URL(path,origin),{method,redirect:'manual',headers:{...(token?{authorization:`Bearer ${token}`} :{}),...(body?{'Content-Type':'application/json'}:{}),...(cookie?{cookie}:{}),'user-agent':'Voxlae local store check','x-forwarded-for':'127.0.0.150'},body:body?JSON.stringify(body):undefined});const text=await response.text();let json;try{json=JSON.parse(text);}catch{}return {status:response.status,text,json,headers:response.headers};}
try{
 const owner=await seed('owner'),other=await seed('other');
 assert.equal((await request('/api/store')).status,401);
 assert.equal((await request('/api/store',{token:owner.token})).json.data,null);
 for(const slug of ['ab','a'.repeat(31),'-abc','abc-'])assert.equal((await request('/api/store',{method:'POST',token:owner.token,body:{slug,displayName:'My shop'}})).status,400);
 assert.equal((await request('/api/store',{method:'POST',token:owner.token,body:{slug:'voxlae',displayName:'My shop'}})).status,409);
 const slug=`check-${Date.now()}`;
 let result=await request('/api/store',{method:'POST',token:owner.token,body:{slug,displayName:'Store check'}});assert.equal(result.status,200);
 let store=result.json.data;storeIds.push(store.id);
 assert.equal((await request(`/api/store/availability?name=${slug}`,{token:other.token})).json.data.available,false);
 assert.equal((await request('/api/store',{method:'POST',token:other.token,body:{slug,displayName:'Other'}})).status,409);
 assert.equal((await request('/api/store',{token:other.token})).json.data,null);
 const id=randomUUID();let document={...store.draft,bio:'PUBLIC SNAPSHOT',items:[{id,type:'link',title:'Working link',description:'',url:'https://example.com/creator-product',imageUrl:'',priceLabel:'',visible:true},{id:randomUUID(),type:'heading',title:'HIDDEN HEADING',description:'',url:'',imageUrl:'',priceLabel:'',visible:false}]};
 assert.equal((await request('/api/store',{method:'PUT',token:other.token,body:{version:1,document}})).status,409);
 const bad={...document,items:[{...document.items[0],url:'javascript:alert(1)'}]};
 assert.equal((await request('/api/store',{method:'PUT',token:owner.token,body:{version:store.version,document:bad}})).status,400);
 const saves=await Promise.all([request('/api/store',{method:'PUT',token:owner.token,body:{version:store.version,document}}),request('/api/store',{method:'PUT',token:owner.token,body:{version:store.version,document}})]);
 assert.deepEqual(saves.map(s=>s.status).sort(),[200,409]);store=saves.find(s=>s.status===200).json.data;
 const privatePage=await request(`/s/${slug}`);assert.ok(!privatePage.text.includes('PUBLIC SNAPSHOT'));
 result=await request('/api/store/publish',{method:'POST',token:owner.token,body:{version:store.version,publish:true}});assert.equal(result.status,200);store=result.json.data;
 let publicPage=await request(`/s/${slug}`);assert.ok(publicPage.text.includes('PUBLIC SNAPSHOT'));assert.ok(!publicPage.text.includes('HIDDEN HEADING'));
 document={...document,bio:'PRIVATE DRAFT CHANGE'};
 result=await request('/api/store',{method:'PUT',token:owner.token,body:{version:store.version,document}});assert.equal(result.status,200);store=result.json.data;
 publicPage=await request(`/s/${slug}`);assert.ok(!publicPage.text.includes('PRIVATE DRAFT CHANGE'));
 const visit={visitId:randomUUID(),device:'mobile',referrer:'https://instagram.com/anything?private=not-stored'};
 result=await request(`/api/store/${slug}/visit`,{method:'POST',body:visit});assert.equal(result.status,204);const cookie=result.headers.get('set-cookie').split(';')[0];
 await request(`/api/store/${slug}/visit`,{method:'POST',body:visit});
 for(let n=0;n<2;n++){const click=await request(`/s/${slug}/go/${id}`,{cookie});assert.equal(click.status,302);assert.equal(click.headers.get('location'),'https://example.com/creator-product');}
 const report=(await request('/api/store/analytics?days=7',{token:owner.token}));assert.equal(report.status,200);assert.equal(report.json.data.visits,1);assert.equal(report.json.data.clicks,1);assert.equal(report.json.data.clickedVisits,1);assert.equal(report.json.data.daily.length,7);assert.equal(report.json.data.referrers[0].source,'instagram.com');
 assert.equal((await request('/api/store/analytics',{token:other.token})).status,404);
 result=await request('/api/store/publish',{method:'POST',token:owner.token,body:{version:store.version,publish:false}});assert.equal(result.status,200);
 assert.equal((await request(`/s/${slug}/go/${id}`,{cookie})).status,404);
 assert.ok(!(await request(`/s/${slug}`)).text.includes('PRIVATE DRAFT CHANGE'));
 const policies=await db`SELECT relrowsecurity FROM pg_class WHERE relname IN ('creator_stores','store_visits','store_clicks')`;assert.equal(policies.length,3);assert.ok(policies.every(p=>p.relrowsecurity));
 console.log('PASS: private drafts, name claims, URL validation, ownership, stale-save conflicts, publication snapshots, tracking deduplication, reports, unpublishing and RLS.');
}finally{for(const id of users)await db`DELETE FROM users WHERE user_id=${id}`;for(const id of storeIds)await db`DELETE FROM rate_limit_windows WHERE bucket='store_traffic' AND key LIKE ${id+':%'}`;await db.end();}
