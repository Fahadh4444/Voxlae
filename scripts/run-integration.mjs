import { spawnSync } from 'node:child_process';
const target = new URL(process.env.DATABASE_URL);
const origin = new URL(process.env.TEST_BASE_URL || 'http://localhost:3000');
for (const url of [target,origin]) {
  if (!['localhost','127.0.0.1','[::1]'].includes(url.hostname)) throw new Error('Integration checks require a local database and app.');
}
for (const script of ['test-auth-security.mjs','test-creator-auth.mjs','test-store.mjs','test-store-seo.mjs','test-store-offers.mjs','test-store-address.mjs','test-store-media.mjs','test-store-billing.mjs','test-activation.mjs','test-links.mjs']) {
  const result=spawnSync(process.execPath,[`scripts/${script}`],{stdio:'inherit',env:process.env});
  if (result.status!==0) process.exit(result.status||1);
}
