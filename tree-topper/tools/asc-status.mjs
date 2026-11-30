// Read-only: prints every app in the App Store Connect team with its version
// states, review submissions and newest builds. Needs ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8.
import { createPrivateKey, sign } from 'node:crypto';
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
const apps = (await get('/apps?limit=50&fields[apps]=name,bundleId')).data;
for (const a of apps) {
  console.log(`APP ${a.attributes.name} | ${a.attributes.bundleId} | id ${a.id}`);
  const vs = (await get(`/apps/${a.id}/appStoreVersions?limit=4&fields[appStoreVersions]=versionString,appStoreState,appVersionState,createdDate,platform`)).data;
  for (const v of vs) console.log(`  VERSION ${v.attributes.versionString} | ${v.attributes.appStoreState} | ${v.attributes.appVersionState ?? ''} | created ${v.attributes.createdDate}`);
  const rs = await get(`/reviewSubmissions?filter[app]=${a.id}&limit=4&include=items&fields[reviewSubmissions]=state,submittedDate,platform&fields[reviewSubmissionItems]=state`);
  for (const s of rs.data) {
    const items = (s.relationships?.items?.data ?? []).map((i) => (rs.included ?? []).find((x) => x.id === i.id)?.attributes?.state).join(',');
    console.log(`  SUBMISSION ${s.attributes.state} | submitted ${s.attributes.submittedDate ?? '-'} | items: ${items || '-'}`);
  }
  const bs = (await get(`/builds?filter[app]=${a.id}&limit=3&sort=-uploadedDate&fields[builds]=version,processingState,uploadedDate,expired`)).data;
  for (const b of bs) console.log(`  BUILD ${b.attributes.version} | ${b.attributes.processingState} | uploaded ${b.attributes.uploadedDate}`);
}
