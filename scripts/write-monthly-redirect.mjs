// Kept as a no-op-by-default shim: the admin GUI's Publish step still runs this file (scripts/admin.mjs).
//
// The old site needed a Vercel redirect /monthly -> /monthly/<latest>. The current site has a real /monthly page
// (and /monthly/<month> deep links), so that redirect must NOT exist. This script now only removes a leftover
// /monthly redirect from vercel.json if one is found, and does nothing otherwise.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const VERCEL_JSON = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'vercel.json');
let config;
try {
  config = JSON.parse(await fs.readFile(VERCEL_JSON, 'utf-8'));
} catch {
  process.exit(0); // no vercel.json — nothing to do
}
const before = config.redirects ?? [];
const after = before.filter((r) => r.source !== '/monthly' && r.source !== '/monthly/');
if (after.length !== before.length) {
  if (after.length) config.redirects = after; else delete config.redirects;
  await fs.writeFile(VERCEL_JSON, JSON.stringify(config, null, 2) + '\n');
  console.log('vercel.json: removed the old /monthly redirect');
}
