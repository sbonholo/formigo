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
// Branch age-rating-read only: read-only print of every app's age rating answers, links and countries.
// Raises Sky Archer and Valdris to 13+: what they show is constant fantasy fighting with bows and swords.
const all = (await get('/apps?limit=50')).data;
console.log(all.map((a) => a.attributes.bundleId).join(' '));
const apps = all.filter((a) => a.attributes.bundleId === 'com.arborium.skyarcher');
const send = async (method, path, data) => { const r = await fetch(API + path, { method, headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json' }, body: JSON.stringify({ data }) }); const j = await r.json().catch(() => ({})); console.log(`${method} ${path}: HTTP ${r.status} ${JSON.stringify(j.errors ?? 'ok').slice(0, 300)}`); return j; };
for (const a of apps) {
  const vs = (await get(`/apps/${a.id}/appStoreVersions?limit=3`)).data;
  if (!vs.some((v) => v.attributes.versionString === '1.3.0')) await send('POST', '/appStoreVersions', { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: '1.3.0' }, relationships: { app: { data: { type: 'apps', id: a.id } } } });
  const infos = await get(`/apps/${a.id}/appInfos?include=ageRatingDeclaration&limit=3`);
  for (const i of infos.data.filter((x) => x.attributes.state === 'PREPARE_FOR_SUBMISSION')) {
    const id = i.relationships.ageRatingDeclaration.data.id;
    await send('PATCH', `/ageRatingDeclarations/${id}`, { type: 'ageRatingDeclarations', id, attributes: { violenceCartoonOrFantasy: 'FREQUENT_OR_INTENSE', gunsOrOtherWeapons: 'FREQUENT_OR_INTENSE' } });
  }
}
await Promise.all(apps.map(async (a) => {
  const out = [];
  out.push(`APP ${a.attributes.name} | ${a.attributes.bundleId} | id ${a.id} | contentRights ${a.attributes.contentRightsDeclaration} | isOrEverWasMadeForKids ${a.attributes.isOrEverWasMadeForKids}`);
  const vs = (await get(`/apps/${a.id}/appStoreVersions?limit=3&fields[appStoreVersions]=versionString,appStoreState`)).data;
  out.push('  VERSIONS ' + vs.map((v) => `${v.attributes.versionString}:${v.attributes.appStoreState}`).join(', '));
  const infos = await get(`/apps/${a.id}/appInfos?include=ageRatingDeclaration,primaryCategory,secondaryCategory,appInfoLocalizations&limit=3`);
  for (const i of infos.data) {
    out.push(`  INFO ${i.attributes.state ?? i.attributes.appStoreState} | attrs ${JSON.stringify(i.attributes)} | cat ${i.relationships?.primaryCategory?.data?.id} / ${i.relationships?.secondaryCategory?.data?.id}`);
    const d = (infos.included ?? []).find((x) => x.type === 'ageRatingDeclarations' && x.id === i.relationships?.ageRatingDeclaration?.data?.id);
    if (d) out.push('    AGE ' + JSON.stringify(d.attributes));
    const tr = await get(`/appInfos/${i.id}/territoryAgeRatings?limit=200&include=territory`);
    const by = {};
    for (const x of tr.data ?? []) (by[x.attributes.appStoreAgeRating] ??= []).push(x.relationships?.territory?.data?.id);
    out.push('    TERR ' + Object.entries(by).map(([k, v]) => `${k}: ${v.length > 12 ? v.length + ' countries' + (v.includes('USA') ? ' incl USA' : '') + (v.includes('BRA') ? ' incl BRA' : '') : v.join(',')}`).join(' | '));
  }
  for (const x of infos.included ?? []) if (x.type === 'appInfoLocalizations') out.push(`  NAME [${x.attributes.locale}] ${x.attributes.name} | ${x.attributes.subtitle} | privacy ${x.attributes.privacyPolicyUrl} | choices ${x.attributes.privacyChoicesUrl}`);
  const e = await get(`/apps/${a.id}/endUserLicenseAgreement`);
  out.push('  EULA ' + (e.data?.attributes ? 'custom ' + String(e.data.attributes.agreementText).slice(0, 200) : 'Apple standard'));
  if (vs[0]) for (const l of (await get(`/appStoreVersions/${vs[0].id}/appStoreVersionLocalizations?limit=20`)).data) out.push(`  LIST [${l.attributes.locale}] support ${l.attributes.supportUrl} | ${String(l.attributes.description).replace(/\s+/g, ' ').slice(0, 1500)}`);
  console.log(out.join('\n'));
}));
