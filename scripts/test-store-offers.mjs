/** Focused local checks for Store offers (digital products and 1:1 sessions). Creates temporary fixtures and removes them. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { SignJWT } from 'jose';

const database=new URL(process.env.DATABASE_URL);
const origin=new URL(process.env.TEST_BASE_URL||'http://localhost:3000');
// Workers previews can serve a production build whose canonical host differs from the test server.
const siteOrigin=new URL(process.env.TEST_SITE_URL||origin.origin).origin;
assert.ok(['localhost','127.0.0.1','[::1]'].includes(database.hostname));
assert.ok(['localhost','127.0.0.1','[::1]'].includes(origin.hostname));
const db=postgres(database.toString(),{max:1,prepare:false});
const slug=`offers-${Date.now()}`;
const email=`${slug}@example.invalid`;
let userId;
const get=path=>fetch(new URL(path,origin),{redirect:'manual'});
const jsonLd=html=>[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(match=>JSON.parse(match[1]));
const offer=(type,patch={})=>({price:49900,currency:'INR',details:'',includes:'',format:'',durationMinutes:type==='session'?30:null,meeting:'Google Meet',policy:'',buttonLabel:'',...patch});
try {
  const [user]=await db`INSERT INTO users (name,email,email_verified,onboarding_completed,active_role) VALUES ('Offer fixture',${email},true,true,'INFLUENCER') RETURNING user_id`;
  userId=Number(user.user_id);
  const key=new TextEncoder().encode(process.env.JWT_SECRET);
  const alg=key.length>=64?'HS512':key.length>=48?'HS384':'HS256';
  const token=await new SignJWT({userId,email,roles:['INFLUENCER'],activeRole:'INFLUENCER'}).setProtectedHeader({alg}).setSubject(email).setIssuedAt().setExpirationTime('10m').sign(key);
  async function call(path,body,method='POST'){return fetch(new URL(path,origin),{method,headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body)});}
  async function mutation(path,body,method='POST'){const response=await call(path,body,method);assert.equal(response.status,200,await response.clone().text());return (await response.json()).data;}

  let store=await mutation('/api/store',{slug,displayName:'Offer fixture'});
  const digitalId=randomUUID(),sessionId=randomUUID(),hiddenId=randomUUID(),draftId=randomUUID();
  const base={description:'',imageUrl:'',priceLabel:'',visible:true};
  const digital={...base,id:digitalId,type:'digital',title:'Preset pack',description:'Twelve presets for warm reels.',url:'https://rzp.io/l/preset-pack',offer:offer('digital',{format:'ZIP · 12 presets',includes:'12 presets\nInstall guide',policy:'No refunds after download.',details:'<b>not html</b>'})};
  const session={...base,id:sessionId,type:'session',title:'Strategy call',url:'https://calendly.com/creator/strategy',offer:offer('session',{price:150000,durationMinutes:45})};
  const hidden={...base,id:hiddenId,type:'digital',title:'HIDDEN OFFER',url:'https://rzp.io/l/hidden',visible:false,offer:offer('digital')};

  // Server validation rejects incomplete or tampered offers.
  for(const bad of [{...digital,offer:{...digital.offer,price:null}},{...digital,url:''},{...session,offer:{...session.offer,durationMinutes:37}},{...digital,offer:{...digital.offer,price:-100}},{...base,id:randomUUID(),type:'link',title:'x',url:'https://example.com',offer:offer('digital')}]) {
    const response=await call('/api/store',{version:store.version,document:{...store.draft,items:[bad]}},'PUT');assert.equal(response.status,400,JSON.stringify(bad).slice(0,80));
  }

  let document={...store.draft,bio:'Presets, guides and calls for growing creators.',items:[digital,session,hidden]};
  store=await mutation('/api/store',{version:store.version,document},'PUT');
  assert.deepEqual(store.draft.items[0].offer,digital.offer,'offer details are saved exactly');
  assert.equal((await get(`/s/${slug}/o/${digitalId}`)).status,404,'unpublished offers are not public');
  store=await mutation('/api/store/publish',{version:store.version,publish:true});

  let html=await (await get(`/s/${slug}`)).text();
  assert.ok(html.includes(`href="/s/${slug}/o/${digitalId}"`),'Store card opens the offer page');
  assert.ok(html.includes('₹499')&&html.includes('₹1,500'),'prices are shown');
  assert.ok(!html.includes('HIDDEN OFFER'));
  const list=jsonLd(html).find(value=>value['@graph'])['@graph'].find(node=>node['@type']==='ItemList');
  assert.equal(list.itemListElement[0].url,`${siteOrigin}/s/${slug}/o/${digitalId}`);

  let page=await get(`/s/${slug}/o/${digitalId}`);assert.equal(page.status,200);html=await page.text();
  for(const text of ['Preset pack','₹499','ZIP · 12 presets','Install guide','No refunds after download.','rzp.io'])assert.ok(html.includes(text),text);
  assert.ok(!html.includes('<b>not html</b>'),'creator text is escaped');
  assert.ok(html.includes(`href="/s/${slug}/go/${digitalId}"`),'buy action uses the tracked checkout redirect');
  assert.ok(html.includes(`rel="canonical" href="${siteOrigin}/s/${slug}/o/${digitalId}"`));
  assert.match(html,/<meta name="robots" content="noindex, follow"/,'small stores stay out of search until eligible');
  const product=jsonLd(html).find(value=>value['@type']==='Product');
  assert.equal(product.offers.price,'499.00');assert.equal(product.offers.priceCurrency,'INR');
  html=await (await get(`/s/${slug}/o/${sessionId}`)).text();
  assert.ok(html.includes('45 minutes')&&html.includes('Google Meet')&&html.includes('calendly.com'));
  assert.equal(jsonLd(html).find(value=>value['@type']==='Service')?.offers.price,'1500.00');

  for(const path of [`/s/${slug}/o/${hiddenId}`,`/s/${slug}/o/${draftId}`,`/s/${slug}/o/not-a-uuid`,`/s/missing-${slug}/o/${digitalId}`])assert.equal((await get(path)).status,404,path);
  assert.equal((await get(`/s/${slug.toUpperCase()}/o/${digitalId}`)).status,308);
  const redirect=await get(`/s/${slug}/go/${digitalId}`);assert.equal(redirect.status,302);assert.equal(redirect.headers.get('location'),'https://rzp.io/l/preset-pack');
  const image=await get(`/og/s/${slug}/o/${digitalId}`);assert.equal(image.status,200);assert.match(image.headers.get('content-type'),/image\/png/);
  assert.equal((await get(`/og/s/${slug}/o/${hiddenId}`)).status,404);

  // Draft edits stay private until published.
  document={...document,items:[...document.items,{...digital,id:draftId,title:'DRAFT ONLY OFFER'}]};
  store=await mutation('/api/store',{version:store.version,document},'PUT');
  assert.equal((await get(`/s/${slug}/o/${draftId}`)).status,404);
  assert.ok(!(await (await get(`/s/${slug}`)).text()).includes('DRAFT ONLY OFFER'));
  await mutation('/api/store/publish',{version:store.version,publish:false});
  assert.equal((await get(`/s/${slug}/o/${digitalId}`)).status,404,'offline stores hide their offers');
  console.log('PASS: offer validation, draft isolation, Store cards, offer pages, escaping, checkout redirect, canonical/robots, Product/Service data, share cards, hidden/unpublished 404s.');
} finally {if(userId)await db`DELETE FROM users WHERE user_id=${userId}`;await db.end();}
