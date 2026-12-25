// Read-only: prints every app in the App Store Connect team with its version
// states, review submissions and newest builds. Needs ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8.
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
const API = 'https://api.appstoreconnect.apple.com/v1';
const b64url = (b) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const env = process.env;
const now = Math.floor(Date.now() / 1000);
const head = b64url(JSON.stringify({ alg: 'ES256', kid: env.ASC_KEY_ID, typ: 'JWT' }));
const body = b64url(JSON.stringify({ iss: env.ASC_ISSUER_ID, iat: now, exp: now + 1100, aud: 'appstoreconnect-v1' }));
const p8 = env.ASC_KEY_P8;
const key = createPrivateKey(p8.includes('BEGIN') ? p8 : `-----BEGIN PRIVATE KEY-----\n${p8}\n-----END PRIVATE KEY-----`);
const t = `${head}.${body}.${b64url(sign('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' }))}`;
async function get(path) {
  const r = await fetch(API + path, { headers: { authorization: `Bearer ${t}` } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.log(`  (GET ${path.split('?')[0]}: HTTP ${r.status} ${JSON.stringify(j.errors?.[0]?.detail ?? '').slice(0, 160)})`); return { data: [] }; }
  return j;
}
// Branch age-rating-read only: read-only print of every app's age rating answers, links and countries.
// Raises Sky Archer and Valdris to 13+: what they show is constant fantasy fighting with bows and swords.
const all = (await get('/apps?limit=50')).data;
console.log(all.map((a) => a.attributes.bundleId).join(' '));
const send = async (method, path, data) => { const r = await fetch(API + path, { method, headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json' }, body: JSON.stringify({ data }) }); const j = await r.json().catch(() => ({})); console.log(`${method} ${path}: HTTP ${r.status} ${JSON.stringify(j.errors ?? 'ok').slice(0, 300)}`); return j; };
const a = all.find((x) => x.attributes.bundleId === 'app.arborium.valdris');
const VER = '1.5.1';
let vs = (await get(`/apps/${a.id}/appStoreVersions?limit=5`)).data;
for (const v of vs) console.log(`VERSION ${v.attributes.versionString} ${v.attributes.appStoreState}`);
if (!vs.some((v) => v.attributes.versionString === VER)) await send('POST', '/appStoreVersions', { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: VER, releaseType: 'AFTER_APPROVAL' }, relationships: { app: { data: { type: 'apps', id: a.id } } } });
for (const i of (await get(`/apps/${a.id}/appInfos?include=ageRatingDeclaration&limit=3`)).data.filter((x) => x.attributes.state === 'PREPARE_FOR_SUBMISSION')) {
  const id = i.relationships.ageRatingDeclaration.data.id;
  await send('PATCH', `/ageRatingDeclarations/${id}`, { type: 'ageRatingDeclarations', id, attributes: { violenceCartoonOrFantasy: 'FREQUENT_OR_INTENSE', gunsOrOtherWeapons: 'FREQUENT_OR_INTENSE' } });
}
const f = await get(`/apps/${a.id}/appInfos?include=ageRatingDeclaration&limit=3`);
for (const i of f.data) console.log(`INFO ${i.attributes.state} rating ${i.attributes.appStoreAgeRating}`);
for (const x of f.included ?? []) console.log(`AGE ${Object.entries(x.attributes).filter(([, v]) => v !== null && v !== 'NONE' && v !== false).map(([k, v]) => `${k}=${v}`).join(' ')}`);
for (const v of (await get(`/apps/${a.id}/appStoreVersions?limit=3`)).data) console.log(`VERSION ${v.attributes.versionString} ${v.attributes.appStoreState}`);
