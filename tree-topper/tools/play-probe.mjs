// Diagnostic: shows exactly which Google Play Developer API call the upload
// service account is refused on. Changes nothing unless COMMIT=1.
// Usage: PLAY_JSON=<service account json> node tools/play-probe.mjs <package>
import { createSign } from 'node:crypto';
const sa = JSON.parse(process.env.PLAY_JSON);
const pkg = process.argv[2];
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 600 })}`;
const jwt = `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(sa.private_key, 'base64url')}`;
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}` })).json()).access_token;
const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}`;
async function call(label, method, path, body) {
  const r = await fetch(base + path, { method, headers: { authorization: `Bearer ${tok}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  console.log(`${label}: HTTP ${r.status} ${text.replace(/\s+/g, ' ').slice(0, 500)}`);
  try { return JSON.parse(text); } catch { return {}; }
}
const edit = await call('begin edit', 'POST', '/edits');
const id = edit.id;
await call('get listings', 'GET', `/edits/${id}/listings`);
await call('get details', 'GET', `/edits/${id}/details`);
await call('get internal track', 'GET', `/edits/${id}/tracks/internal`);
await call('validate (no changes)', 'POST', `/edits/${id}:validate`);
if (process.env.PROBE_LISTING === '1') {
  await call('put listing en-US', 'PUT', `/edits/${id}/listings/en-US`, { language: 'en-US', title: 'Tree Topper: Elf Climb', shortDescription: 'Help the little elf climb 12 Christmas trees to reach the star on top!', fullDescription: 'Help the little elf climb the Christmas tree!' });
  await call('validate (listing)', 'POST', `/edits/${id}:validate`);
  if (process.env.COMMIT === '1') await call('commit (not sent for review)', 'POST', `/edits/${id}:commit?changesNotSentForReview=true`);
}
if (process.env.COMMIT !== '1') await call('delete edit', 'DELETE', `/edits/${id}`);
