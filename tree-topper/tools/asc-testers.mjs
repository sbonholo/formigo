// Makes sure the given people can test the given apps on TestFlight:
//  - each app has an internal group "Arborium Team" that receives every build
//  - each person (an App Store Connect user) can see the app and is in that group
// UMEVI (io.faska.app) is always refused: it has its own tester rules.
// Usage: node asc-testers.mjs "<bundleId,bundleId>" "<email,email>"   (needs ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8)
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
async function api(method, path, payload) {
  const r = await fetch(API + path, { method, headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json' }, body: payload ? JSON.stringify(payload) : undefined });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, j, err: r.ok ? '' : JSON.stringify(j.errors?.[0]?.detail ?? j.errors?.[0]?.title ?? '').slice(0, 220) };
}
const mask = (e) => e.replace(/^(.).*(@.*)$/, '$1***$2');
const bundles = (process.argv[2] || '').split(',').map((s) => s.trim()).filter(Boolean);
let emails = (process.argv[3] || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const users = (await api('GET', '/users?limit=200&fields[users]=username,allAppsVisible,roles,firstName,lastName')).j.data ?? [];
for (const u of users) console.log(`USER ${mask(u.attributes.username || '?')} allApps=${u.attributes.allAppsVisible} roles=${(u.attributes.roles || []).length}`);
// "owner,kid" picks the two family users by pattern, so no address is ever written in a public log
if (emails.join() === 'owner,kid') emails = users.map((u) => (u.attributes.username || '').toLowerCase()).filter((e) => /^s.*@petrobr\.com$|^p.*@icloud\.com$/.test(e));
for (const bundle of bundles) {
  if (bundle === 'io.faska.app') { console.log(`SKIP ${bundle}: UMEVI is never changed by this tool`); continue; }
  const app = ((await api('GET', `/apps?filter[bundleId]=${encodeURIComponent(bundle)}&limit=5`)).j.data ?? []).find((a) => a.attributes.bundleId === bundle);
  if (!app) { console.log(`APP ${bundle}: no App Store Connect app yet`); continue; }
  let groups = (await api('GET', `/apps/${app.id}/betaGroups?limit=50`)).j.data ?? [];
  let group = groups.find((g) => g.attributes.isInternalGroup && g.attributes.name === 'Arborium Team') ?? groups.find((g) => g.attributes.isInternalGroup);
  if (!group) {
    const c = await api('POST', '/betaGroups', { data: { type: 'betaGroups', attributes: { name: 'Arborium Team', isInternalGroup: true, hasAccessToAllBuilds: true }, relationships: { app: { data: { type: 'apps', id: app.id } } } } });
    console.log(`APP ${bundle}: create internal group -> HTTP ${c.status} ${c.err}`);
    group = c.j.data;
  }
  if (!group) continue;
  console.log(`APP ${app.attributes.name} (${bundle}): group "${group.attributes.name}" allBuilds=${group.attributes.hasAccessToAllBuilds}`);
  const members = ((await api('GET', `/betaGroups/${group.id}/betaTesters?limit=200&fields[betaTesters]=email,state,inviteType`)).j.data ?? []);
  for (const m of members) console.log(`  member ${mask(m.attributes.email || '?')} state ${m.attributes.state ?? '-'}`);
  const bl = (await api('GET', `/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=2&include=preReleaseVersion,buildBetaDetail`)).j;
  for (const b of bl.data ?? []) {
    const inc = (type, r) => (bl.included ?? []).find((i) => i.type === type && i.id === b.relationships?.[r]?.data?.id)?.attributes ?? {};
    console.log(`  build ${b.attributes.version} v${inc('preReleaseVersions', 'preReleaseVersion').version} ${b.attributes.processingState} internal=${inc('buildBetaDetails', 'buildBetaDetail').internalBuildState} encryption=${b.attributes.usesNonExemptEncryption}`);
  }
  for (const email of emails) {
    const user = users.find((u) => (u.attributes.username || '').toLowerCase() === email);
    if (!user) { console.log(`  ${mask(email)}: not an App Store Connect user (cannot be an internal tester)`); continue; }
    if (!user.attributes.allAppsVisible) {
      const v = await api('POST', `/users/${user.id}/relationships/visibleApps`, { data: [{ type: 'apps', id: app.id }] });
      console.log(`  ${mask(email)}: app access -> HTTP ${v.status} ${v.err}`);
    }
    const already = members.find((m) => (m.attributes.email || '').toLowerCase() === email);
    if (already) { console.log(`  ${mask(email)}: already in group (state ${already.attributes.state ?? '-'})`); continue; }
    const recs = (await api('GET', `/betaTesters?filter[email]=${encodeURIComponent(email)}&include=apps,betaGroups&limit=50`)).j.data ?? [];
    let res = { ok: false, status: 0, err: 'none' };
    const mine = recs.filter((r) => (r.relationships?.apps?.data ?? []).some((x) => x.id === app.id));
    console.log(`  ${mask(email)}: ${recs.length} tester records, ${mine.length} on this app, groups ${recs.map((r) => (r.relationships?.betaGroups?.data ?? []).length).join('/')}`);
    for (const r of [...mine, ...recs.filter((x) => !mine.includes(x))]) { res = await api('POST', `/betaGroups/${group.id}/relationships/betaTesters`, { data: [{ type: 'betaTesters', id: r.id }] }); if (res.ok) break; }
    if (!res.ok) { const c = await api('POST', '/betaTesters', { data: { type: 'betaTesters', attributes: { email, firstName: user.attributes.firstName, lastName: user.attributes.lastName }, relationships: { betaGroups: { data: [{ type: 'betaGroups', id: group.id }] } } } }); console.log(`  ${mask(email)}: new tester record -> HTTP ${c.status} ${c.err}`); if (c.ok) res = c; }
    console.log(`  ${mask(email)}: add to group -> HTTP ${res.status} ${res.err}`);
  }
}
