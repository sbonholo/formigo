// In-App Event helper for one app in the Arborium App LLC team.
//   node asc-event.mjs <bundleId> probe
//       Read-only. Lists the app's In-App Events, their state, localizations and media.
//   node asc-event.mjs <bundleId> create <spec.json>
//       Creates (or updates, matched by referenceName) the event described in spec.json, uploads its
//       media for every localization, and adds it to the app's draft review submission so it goes to
//       App Review together with the next version sent by asc-review.mjs. Never submits by itself.
//   node asc-event.mjs <bundleId> send
//       Sends the app's draft review submission (with the event in it) to App Review.
// spec.json: { referenceName, badge, priority, purpose, start, end, publishStart?, deepLink?, media: { card, details },
//              localizations: { "en-US": { name, short, long }, ... } }   (media paths relative to spec.json)
// Needs ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8. Never prints the key.
import { createPrivateKey, sign, createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { dirname, resolve, basename } from 'node:path';

const API = 'https://api.appstoreconnect.apple.com/v1';
const b64url = (b) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const env = process.env;
function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'ES256', kid: env.ASC_KEY_ID, typ: 'JWT' }));
  const body = b64url(JSON.stringify({ iss: env.ASC_ISSUER_ID, iat: now, exp: now + 1100, aud: 'appstoreconnect-v1' }));
  const p8 = env.ASC_KEY_P8;
  const key = createPrivateKey(p8.includes('BEGIN') ? p8 : `-----BEGIN PRIVATE KEY-----\n${p8}\n-----END PRIVATE KEY-----`);
  return `${head}.${body}.${b64url(sign('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' }))}`;
}
const t = token();
async function call(method, path, data) {
  const r = await fetch(path.startsWith('http') ? path : API + path, {
    method,
    headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json' },
    body: data ? JSON.stringify({ data }) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  const err = (j.errors ?? []).map((e) => `${e.code}: ${e.detail ?? e.title}`).join(' | ');
  return { ok: r.ok, status: r.status, j, err };
}
const get = async (path) => {
  const r = await call('GET', path);
  if (!r.ok) console.log(`  (GET ${path.split('?')[0]}: HTTP ${r.status} ${r.err.slice(0, 300)})`);
  return r.ok ? r.j : { data: [] };
};
const fail = (m) => { console.log(`FAILED: ${m}`); process.exit(1); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const [bundle, mode, specPath] = process.argv.slice(2);
if (!bundle || !['probe', 'create', 'send'].includes(mode)) { console.log('usage: asc-event.mjs <bundleId> probe|create|send [spec.json]'); process.exit(2); }
if (/umevi|beija|faska/i.test(bundle)) { console.log('UMEVI is out of scope for this tool.'); process.exit(2); }
const app = (await get(`/apps?filter[bundleId]=${bundle}`)).data[0];
if (!app) fail(`no app for ${bundle}`);

async function show() {
  const evs = await get(`/apps/${app.id}/appEvents?limit=50`);
  if (!evs.data.length) console.log('EVENTS none');
  for (const e of evs.data) {
    const a = e.attributes;
    console.log(`EVENT ${a.referenceName} | ${a.eventState} | badge ${a.badge} | ${JSON.stringify(a.territorySchedules?.map((s) => [s.publishStart, s.eventStart, s.eventEnd, s.territories?.length]))} | id ${e.id}`);
    const locs = await get(`/appEvents/${e.id}/localizations?limit=20`);
    for (const l of locs.data) {
      const m = await get(`/appEventLocalizations/${l.id}/appEventScreenshots`);
      console.log(`  ${l.attributes.locale} "${l.attributes.name}" | ${l.attributes.shortDescription} | media ${m.data.map((x) => `${x.attributes.appEventAssetType}:${x.attributes.assetDeliveryState?.state}`).join(',') || '-'}`);
    }
  }
  return evs;
}

if (mode === 'probe') { await show(); process.exit(0); }
if (mode === 'send') {
  // Sends the app's draft review submission (the one create parked the event in) to App Review.
  const subs = await get(`/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&limit=10`);
  const sub = subs.data.find((x) => x.attributes.state === 'READY_FOR_REVIEW');
  if (!sub) fail('no draft submission to send');
  const r = await call('PATCH', `/reviewSubmissions/${sub.id}`, { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } });
  console.log(r.ok ? `SENT submission ${sub.id}` : `send: HTTP ${r.status} ${r.err}`);
  await show(); process.exit(r.ok ? 0 : 1);
}

const spec = JSON.parse(readFileSync(specPath, 'utf8'));
const base = dirname(resolve(specPath));
for (const [loc, l] of Object.entries(spec.localizations)) {
  if (l.name.length > 30 || l.short.length > 50 || l.long.length > 120) fail(`${loc}: name<=30, short<=50, long<=120 (${l.name.length}/${l.short.length}/${l.long.length})`);
}
// Every territory the app is sold in
let territories = [];
for (let next = '/territories?limit=200'; next;) {
  const r = await get(next); territories.push(...r.data.map((x) => ({ type: 'territories', id: x.id }))); next = r.links?.next;
}
const schedule = [{ territories: territories.map((x) => x.id), publishStart: spec.publishStart ?? new Date(Date.now() + 5 * 60e3).toISOString(), eventStart: spec.start, eventEnd: spec.end }];
const attrs = {
  referenceName: spec.referenceName, badge: spec.badge, primaryLocale: Object.keys(spec.localizations)[0],
  priority: spec.priority ?? 'NORMAL', purpose: spec.purpose ?? 'APPROPRIATE_FOR_ALL_USERS',
  purchaseRequirement: 'NO_COST_ASSOCIATED', territorySchedules: schedule,
  ...(spec.deepLink ? { deepLink: spec.deepLink } : {}),
};
const existing = (await get(`/apps/${app.id}/appEvents?limit=50`)).data.find((e) => e.attributes.referenceName === spec.referenceName);
let ev;
if (existing) {
  const r = await call('PATCH', `/appEvents/${existing.id}`, { type: 'appEvents', id: existing.id, attributes: attrs });
  if (!r.ok) fail(`update event: ${r.err}`);
  ev = r.j.data; console.log(`updated event ${ev.id}`);
} else {
  const r = await call('POST', '/appEvents', { type: 'appEvents', attributes: attrs, relationships: { app: { data: { type: 'apps', id: app.id } } } });
  if (!r.ok) fail(`create event: ${r.err}`);
  ev = r.j.data; console.log(`created event ${ev.id}`);
}

async function upload(locId, type, file) {
  const path = resolve(base, file); const bytes = readFileSync(path);
  const old = await get(`/appEventLocalizations/${locId}/appEventScreenshots`);
  for (const o of old.data.filter((x) => x.attributes.appEventAssetType === type)) await call('DELETE', `/appEventScreenshots/${o.id}`);
  const r = await call('POST', '/appEventScreenshots', { type: 'appEventScreenshots', attributes: { fileName: basename(path), fileSize: statSync(path).size, appEventAssetType: type }, relationships: { appEventLocalization: { data: { type: 'appEventLocalizations', id: locId } } } });
  if (!r.ok) fail(`reserve ${type}: ${r.err}`);
  const shot = r.j.data;
  for (const op of shot.attributes.uploadOperations ?? []) {
    const h = Object.fromEntries((op.requestHeaders ?? []).map((x) => [x.name, x.value]));
    const u = await fetch(op.url, { method: op.method, headers: h, body: bytes.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) fail(`upload ${type}: HTTP ${u.status}`);
  }
  const md5 = createHash('md5').update(bytes).digest('hex');
  const c = await call('PATCH', `/appEventScreenshots/${shot.id}`, { type: 'appEventScreenshots', id: shot.id, attributes: { uploaded: true } });
  if (!c.ok) fail(`commit ${type}: ${c.err}`);
  for (let i = 0; i < 20; i++) {
    const s = (await get(`/appEventScreenshots/${shot.id}`)).data?.attributes?.assetDeliveryState?.state;
    if (s === 'COMPLETE') return console.log(`  ${type} ${basename(path)} COMPLETE`);
    if (s === 'FAILED') fail(`${type} processing failed`);
    await sleep(3000);
  }
  console.log(`  ${type} still processing`);
}

const locs = (await get(`/appEvents/${ev.id}/localizations?limit=20`)).data;
for (const [loc, l] of Object.entries(spec.localizations)) {
  const a = { name: l.name, shortDescription: l.short, longDescription: l.long };
  let rec = locs.find((x) => x.attributes.locale === loc);
  if (rec) {
    const r = await call('PATCH', `/appEventLocalizations/${rec.id}`, { type: 'appEventLocalizations', id: rec.id, attributes: a });
    if (!r.ok) fail(`${loc} text: ${r.err}`);
  } else {
    const r = await call('POST', '/appEventLocalizations', { type: 'appEventLocalizations', attributes: { locale: loc, ...a }, relationships: { appEvent: { data: { type: 'appEvents', id: ev.id } } } });
    if (!r.ok) fail(`${loc} text: ${r.err}`);
    rec = r.j.data;
  }
  console.log(`${loc} "${l.name}"`);
  const m = l.media ?? spec.media;
  await upload(rec.id, 'EVENT_CARD', m.card);
  await upload(rec.id, 'EVENT_DETAILS_PAGE', m.details);
}

// Park it in the app's draft submission; asc-review.mjs submit sends it with the version.
const subs = await get(`/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&limit=10`);
let sub = subs.data.find((x) => x.attributes.state === 'READY_FOR_REVIEW');
if (!sub) {
  const r = await call('POST', '/reviewSubmissions', { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: app.id } } } });
  if (!r.ok) fail(`open submission: ${r.err}`);
  sub = r.j.data;
}
const add = await call('POST', '/reviewSubmissionItems', { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.id } }, appEvent: { data: { type: 'appEvents', id: ev.id } } } });
console.log(add.ok ? `event added to draft submission ${sub.id}` : `add to submission: HTTP ${add.status} ${add.err}`);
await show();
