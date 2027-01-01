// App Store age answer of Zero Gravity Racing: node asc-age.mjs <bundleId>
// Ships can throw space rocks at each other (cartoon sparks), so "Cartoon or Fantasy Violence" is Infrequent: 9+.
// Changes only that one answer, and only on a version that is not live yet. Needs ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8.
import { createPrivateKey, sign } from 'node:crypto';
const API = 'https://api.appstoreconnect.apple.com/v1', env = process.env, bundle = process.argv[2];
const b64 = (b) => Buffer.from(b).toString('base64url'), now = Math.floor(Date.now() / 1000);
const head = `${b64(JSON.stringify({ alg: 'ES256', kid: env.ASC_KEY_ID, typ: 'JWT' }))}.${b64(JSON.stringify({ iss: env.ASC_ISSUER_ID, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' }))}`;
const p8 = env.ASC_KEY_P8, key = createPrivateKey(p8.includes('BEGIN') ? p8 : `-----BEGIN PRIVATE KEY-----\n${p8}\n-----END PRIVATE KEY-----`);
const token = `${head}.${b64(sign('sha256', Buffer.from(head), { key, dsaEncoding: 'ieee-p1363' }))}`;
async function call(method, path, data) {
  const r = await fetch(API + path, { method, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: data && JSON.stringify({ data }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path.split('?')[0]}: HTTP ${r.status} ${(j.errors || []).map((e) => e.detail || e.title).join(' | ')}`);
  return j;
}
const app = (await call('GET', `/apps?filter[bundleId]=${bundle}&limit=5`)).data.find((a) => a.attributes.bundleId === bundle);
const infos = (await call('GET', `/apps/${app.id}/appInfos?limit=5`)).data;
const state = (i) => i.attributes.state || i.attributes.appStoreState;
const info = infos.find((i) => !/READY_FOR_(SALE|DISTRIBUTION)|REPLACED|IN_REVIEW|WAITING/.test(state(i)));
if (!info) { console.log('No version to edit:', infos.map(state).join(', ')); process.exit(1); }
const rated = async () => (await call('GET', `/appInfos/${info.id}/ageRatingDeclaration`)).data;
const said = (d) => Object.entries(d.attributes).filter(([, v]) => v !== null && v !== 'NONE' && v !== false).map(([k, v]) => `${k}=${v}`).join(' ') || 'all none';
let d = await rated(); console.log('before:', said(d));
let done = d.attributes.violenceCartoonOrFantasy !== 'NONE' && d.attributes.violenceCartoonOrFantasy !== null;
for (const v of ['INFREQUENT', 'INFREQUENT_OR_MILD']) { // Apple renamed this answer; the wrong name is refused
  if (done) break;
  try { await call('PATCH', `/ageRatingDeclarations/${d.id}`, { type: 'ageRatingDeclarations', id: d.id, attributes: { violenceCartoonOrFantasy: v } }); done = true; } catch (e) { console.log(v, e.message); }
}
d = await rated(); console.log('after:', said(d));
const fresh = (await call('GET', `/apps/${app.id}/appInfos?limit=5`)).data.find((i) => i.id === info.id);
console.log('age on the App Store:', fresh.attributes.appStoreAgeRating);
process.exit(done ? 0 : 1);
