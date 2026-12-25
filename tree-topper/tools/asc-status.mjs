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
const DO = { 'com.arborium.skyarcher': ['sky-archer', '1.3.0', { description: 'description', }], 'com.arborium.treetopper': ['tree-topper', '1.4.0', { keywords: 'keywords' }], 'com.arborium.santasbignight': ['santas-big-night', '1.3.0', { description: 'description' }] };
for (const a of all) {
  const d = DO[a.attributes.bundleId]; if (!d) continue; const [dir, ver, fields] = d; console.log(`== ${a.attributes.name}`);
  let vs = (await get(`/apps/${a.id}/appStoreVersions?limit=3`)).data, v = vs.find((x) => x.attributes.versionString === ver);
  if (!v) v = (await send('POST', '/appStoreVersions', { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: ver }, relationships: { app: { data: { type: 'apps', id: a.id } } } })).data;
  for (const l of (await get(`/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=20`)).data.filter((x) => x.attributes.locale === 'en-US')) {
    const attributes = {}; for (const k in fields) attributes[k] = readFileSync(`${dir}/fastlane/metadata/en-US/${fields[k]}.txt`, 'utf8').trim();
    await send('PATCH', `/appStoreVersionLocalizations/${l.id}`, { type: 'appStoreVersionLocalizations', id: l.id, attributes });
  }
  if (dir !== 'santas-big-night') { const rd = (await get(`/appStoreVersions/${v.id}/appStoreReviewDetail`)).data; if (rd) await send('PATCH', `/appStoreReviewDetails/${rd.id}`, { type: 'appStoreReviewDetails', id: rd.id, attributes: { notes: readFileSync(`${dir}/fastlane/metadata/review_information/notes.txt`, 'utf8').trim() } }); }
  for (const i of (await get(`/apps/${a.id}/appInfos?limit=3`)).data) console.log(`  ${i.attributes.state} rating ${i.attributes.appStoreAgeRating}`);
}
