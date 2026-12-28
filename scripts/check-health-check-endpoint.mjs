#!/usr/bin/env node
// CD-261227-1 pre-merge check for PR #27 (Health Check launch candidate).
// Fails while src/health-check.mjs has no live backend URL, so an empty endpoint cannot ship unnoticed.
// Run before merging: node scripts/check-health-check-endpoint.mjs
import { HEALTH_CHECK_ENDPOINT } from '../src/health-check.mjs';
const v = String(HEALTH_CHECK_ENDPOINT || '').trim();
const ok = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(v);
if (!ok) {
  console.error('NOT READY TO MERGE: HEALTH_CHECK_ENDPOINT in src/health-check.mjs is ' + (v ? 'not an Apps Script /exec URL.' : 'empty.') + ' Fill in the live Health Check web app URL first.');
  process.exit(1);
}
console.log('OK: HEALTH_CHECK_ENDPOINT is set to an Apps Script /exec URL.');
