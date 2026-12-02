import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import './lib/load-typescript.mjs';
const require=createRequire(import.meta.url);
const original=process.env.DATABASE_URL;
try {
  delete process.env.DATABASE_URL;
  const { db }=require('../src/db/index.ts');
  assert.ok(db,'Route modules can import the database handle without runtime credentials');
  assert.throws(()=>db.execute,/DATABASE_URL is not set/,'An actual database operation still fails closed without configuration');
  console.log('PASS: static route imports need no database credentials; runtime database operations require configuration.');
} finally {
  if(original===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=original;
}
