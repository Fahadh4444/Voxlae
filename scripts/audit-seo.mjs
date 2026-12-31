/** Read-only weekly snapshot. No credentials, submissions, crawling or analytics requests. */
import { writeFile } from 'node:fs/promises';
const base = new URL(process.argv[2] || 'http://localhost:3000');
const paths = ['/', '/tools', '/compare', '/instagram-comment-to-dm', '/link-in-bio-store', '/manychat-alternative', '/linktree-alternative', '/compare/voxlae-vs-linkdm', '/guides/instagram-comment-to-dm', '/tools/comment-keyword-generator', '/tools/engagement-rate-calculator', '/tools/changeable-links', '/privacy', '/terms', '/signup', '/signin', '/account', '/email-verification', '/s/weekly-audit-unclaimed-store', '/robots.txt', '/sitemap.xml'];
if(base.hostname==='voxlae.com') paths.push('http://voxlae.com/','http://www.voxlae.com/','https://www.voxlae.com/');
const htmlText = value => value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const attribute = (html, tag, attribute, value, target) => {
  const tags = html.match(new RegExp(`<${tag}\\b[^>]*>`, 'gi')) || [];
  const selected = tags.find(text => new RegExp(`\\b${attribute}=["']${value}["']`, 'i').test(text));
  return selected?.match(new RegExp(`\\b${target}=["']([^"']*)["']`, 'i'))?.[1] || null;
};
async function inspect(path) {
  try {
    let url = new URL(path, base); const redirects = []; let response;
    for (let hop = 0; hop < 6; hop++) {
      response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Voxlae weekly SEO review/1.0' } });
      if (![301,302,303,307,308].includes(response.status) || !response.headers.has('location')) break;
      redirects.push({ url: url.href, status: response.status, location: response.headers.get('location') });
      url = new URL(response.headers.get('location'), url);
    }
    const html = await response.text();
    const jsonLd = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map(match => { try { const value=JSON.parse(match[1]); return { valid:true, types:value['@graph']?.map(node=>node['@type'])||[value['@type']] }; } catch { return {valid:false}; } });
    return { path, status:response.status, finalUrl:url.href, redirects, robotsHeader:response.headers.get('x-robots-tag'), title:html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]||null, description:attribute(html,'meta','name','description','content'), canonical:attribute(html,'link','rel','canonical','href'), robots:attribute(html,'meta','name','robots','content'), headings:[...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(match=>htmlText(match[1])), jsonLd, ...(path==='/robots.txt'?{rules:html}:{}), ...(path==='/sitemap.xml'?{urls:[...html.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1])}:{}) };
  } catch (error) { return {path,error:error.message}; }
}
const pages=[];
// Small sequential sample; avoid placing load on a live site.
for(const path of paths) pages.push(await inspect(path));
const snapshot={checkedAt:new Date().toISOString(),base:base.origin,pages};
if(process.argv[3]) await writeFile(process.argv[3],JSON.stringify(snapshot,null,2)+'\n');
console.log(JSON.stringify(snapshot,null,2));
