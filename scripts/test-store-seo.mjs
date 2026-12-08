/** Focused local publication/search checks. Creates temporary fixtures and removes them. */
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
const slug=`seo-${Date.now()}`;
const email=`${slug}@example.invalid`;
let userId;
async function get(path){return fetch(new URL(path,origin),{redirect:'manual'});}
const jsonLd=html=>[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(match=>JSON.parse(match[1]));
try {
  const [user]=await db`INSERT INTO users (name,email,email_verified,onboarding_completed,active_role) VALUES ('SEO fixture',${email},false,true,'INFLUENCER') RETURNING user_id`;
  userId=Number(user.user_id);
  const key=new TextEncoder().encode(process.env.JWT_SECRET);
  const alg=key.length>=64?'HS512':key.length>=48?'HS384':'HS256';
  const token=await new SignJWT({userId,email,roles:['INFLUENCER'],activeRole:'INFLUENCER'}).setProtectedHeader({alg}).setSubject(email).setIssuedAt().setExpirationTime('10m').sign(key);
  async function mutation(path,body,method='POST') {
    const response=await fetch(new URL(path,origin),{method,headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body)});
    assert.equal(response.status,200,await response.clone().text());return (await response.json()).data;
  }
  let store=await mutation('/api/store',{slug,displayName:'SEO fixture'});
  const item=(type,title,visible=true)=>({id:randomUUID(),type,title,description:'',url:type==='heading'?'':'https://example.com/resource',imageUrl:'',priceLabel:'',visible});
  let document={...store.draft,displayName:'Creator </script><script>alert(1)</script>',bio:'Useful links and product recommendations for a creator audience.',items:[item('link','Guide'),item('product','Product pick'),item('link','Website'),item('link','HIDDEN SEO ITEM',false),item('heading','Collection')]};
  store=await mutation('/api/store',{version:store.version,document},'PUT');
  store=await mutation('/api/store/publish',{version:store.version,publish:true});
  let page=await get(`/s/${slug}`);assert.equal(page.status,200);
  let html=await page.text();assert.match(html,/<meta name="robots" content="noindex, follow"/);
  assert.ok(!(await (await get('/sitemap.xml')).text()).includes(`/s/${slug}`));

  await db`UPDATE users SET email_verified=true WHERE user_id=${userId}`;
  store=await mutation('/api/store/publish',{version:store.version,publish:true});
  page=await get(`/s/${slug}?utm_source=check`);html=await page.text();
  assert.match(html,/<meta name="robots" content="index, follow"/);
  assert.ok(html.includes(`rel="canonical" href="${siteOrigin}/s/${slug}"`));
  const data=jsonLd(html).find(value=>value['@graph']?.some(node=>node['@type']==='ProfilePage'));
  assert.ok(data);assert.equal(data['@graph'][0].mainEntity.name,document.displayName);
  assert.equal(data['@graph'].find(node=>node['@type']==='ItemList').itemListElement.length,3);
  assert.ok(!html.includes('</script><script>alert(1)</script>'));
  assert.ok(!html.includes('HIDDEN SEO ITEM'));
  assert.match(html,/sf-item--product[^>]+rel="[^"]*sponsored/);
  assert.match(html,/sf-item--link[^>]+rel="noopener noreferrer nofollow ugc"/);
  let sitemap=await (await get('/sitemap.xml')).text();assert.ok(sitemap.includes(`/s/${slug}`));
  assert.ok(!sitemap.includes('/f/'));assert.ok(!sitemap.includes('/signup'));
  assert.equal((await get(`/s/${slug.toUpperCase()}`)).status,308);
  let image=await get(`/og/s/${slug}`);assert.equal(image.status,200);assert.match(image.headers.get('content-type'),/image\/png/);assert.equal(image.headers.get('cache-control'),'no-store');
  const png=new Uint8Array(await image.arrayBuffer());assert.deepEqual([...png.slice(0,8)],[137,80,78,71,13,10,26,10]);

  document={...document,bio:'PRIVATE SEO DRAFT'};
  store=await mutation('/api/store',{version:store.version,document},'PUT');
  html=await (await get(`/s/${slug}`)).text();assert.ok(!html.includes('PRIVATE SEO DRAFT'));
  image=await get(`/og/s/${slug}`);assert.deepEqual(new Uint8Array(await image.arrayBuffer()),png);

  // Headings and hidden links cannot satisfy the minimum destination count.
  document={...document,bio:'A published collection with fewer real destinations.',items:document.items.map((entry,index)=>index===2?{...entry,type:'heading',url:''}:entry)};
  store=await mutation('/api/store',{version:store.version,document},'PUT');
  store=await mutation('/api/store/publish',{version:store.version,publish:true});
  html=await (await get(`/s/${slug}`)).text();assert.match(html,/<meta name="robots" content="noindex, follow"/);
  assert.ok(!(await (await get('/sitemap.xml')).text()).includes(`/s/${slug}`));

  document={...document,items:document.items.map((entry,index)=>index===2?{...entry,type:'link',url:'https://example.com/resource'}:entry),settings:{...document.settings,indexable:false}};
  store=await mutation('/api/store',{version:store.version,document},'PUT');
  store=await mutation('/api/store/publish',{version:store.version,publish:true});
  html=await (await get(`/s/${slug}`)).text();assert.match(html,/<meta name="robots" content="noindex, follow"/);
  assert.ok(!(await (await get('/sitemap.xml')).text()).includes(`/s/${slug}`));
  for(const length of [19,20,21]) {
    document={...document,bio:'a'.repeat(length),settings:{...document.settings,indexable:true}};
    store=await mutation('/api/store',{version:store.version,document},'PUT');
    store=await mutation('/api/store/publish',{version:store.version,publish:true});
    html=await (await get(`/s/${slug}`)).text();
    assert.ok(html.includes(`<meta name="robots" content="${length<20?'noindex':'index'}, follow"`));
    assert.equal((await (await get('/sitemap.xml')).text()).includes(`/s/${slug}`),length>=20);
  }
  await mutation('/api/store/publish',{version:store.version,publish:false});
  assert.equal((await get(`/s/${slug}`)).status,404);assert.equal((await get(`/og/s/${slug}`)).status,404);
  console.log('PASS: verified-owner/content eligibility, sitemap agreement, canonical, JSON-LD escaping, link qualification, published-only share cards, draft isolation, opt-out and unpublishing.');
} finally {if(userId)await db`DELETE FROM users WHERE user_id=${userId}`;await db.end();}
