/** Read-only smoke checks for policy delivery and creator-tool previews on Next or Workers preview. */
import assert from 'node:assert/strict';

const base = new URL(process.argv[2] || 'http://localhost:3000');
const text = html => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim();

async function page(path) {
  const response = await fetch(new URL(path, base), { redirect: 'manual', signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200, `${path}: direct load succeeds without a redirect`);
  const html = await response.text();
  const canonical = html.match(/<link\b(?=[^>]*\brel="canonical")(?=[^>]*\bhref="([^"]+)")[^>]*>/i)?.[1];
  assert.ok(canonical, `${path}: canonical is present`);
  assert.equal(new URL(canonical).pathname, path, `${path}: canonical matches the route`);
  assert.equal(new URL(canonical).origin, 'https://voxlae.com', `${path}: canonical uses the public origin`);
  return { html, visible: text(html) };
}

for (const path of ['/privacy', '/terms']) {
  const { visible } = await page(path);
  assert.match(visible, /Last updated: December \d+, 2026/, `${path}: current December policy is served`);
  assert.match(visible, /Kasala Fahadh/, `${path}: current operator is disclosed`);
  assert.match(visible, /Store/, `${path}: Store scope is present`);
  assert.match(visible, /Razorpay/, `${path}: billing provider is present`);
  assert.doesNotMatch(visible, /July 29, 2026/, `${path}: historical policy is absent`);

  const response = await fetch(new URL(`${path}.html?policy=legacy`, base), { redirect: 'manual', signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 308, `${path}.html: legacy URL permanently redirects`);
  const destination = new URL(response.headers.get('location'), base);
  assert.equal(destination.pathname, path, `${path}.html: redirects to canonical route`);
  assert.equal(destination.searchParams.get('policy'), 'legacy', `${path}.html: query survives redirect`);
  console.log(`PASS: ${path} serves the December policy; ${path}.html redirects to it.`);
}

for (const path of ['/about', '/contact', '/refund-policy']) {
  const { visible } = await page(path);
  assert.match(visible, /Kasala Fahadh/, `${path}: operator remains available`);
}
console.log('PASS: about, contact and refund policy direct loads and canonicals remain available.');

for (const slug of ['comment-keyword-generator', 'engagement-rate-calculator']) {
  const path = `/tools/${slug}`;
  const { html, visible } = await page(path);
  const note = html.match(/<p\b[^>]*class="ct-access-note"[^>]*>([\s\S]*?)<\/p>/)?.[1];
  assert.ok(note, `${path}: access qualifier is visible`);
  assert.match(text(note), /Included in Voxlae Creator\. See current pricing and trial details\. Workspace access may require an invitation\./, `${path}: current access wording is present`);
  assert.match(note, /<a\b[^>]*href="\/pricing"[^>]*>current pricing and trial details<\/a>/, `${path}: qualifier links to central pricing`);
  assert.doesNotMatch(visible, /before paid plans launch/, `${path}: prelaunch wording is absent`);
  assert.match(visible, /Illustrative output · Sample content/, `${path}: preview boundaries remain visible`);
  assert.doesNotMatch(html, /<(?:input|textarea|select)\b/i, `${path}: working tool stays inside the workspace`);
  console.log(`PASS: ${path} links current pricing and retains the public preview boundary.`);
}

const { visible: pricing } = await page('/pricing');
assert.match(pricing, /Voxlae Creator/);
assert.match(pricing, /free trial/);
console.log('PASS: linked pricing page serves the Creator plan and trial details.');
