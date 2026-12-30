// App Review helper for one app in the Arborium App LLC team.
//   node asc-review.mjs <bundleId> probe
//       Read-only. Prints the versions, the review submissions and their items, the review
//       notes, the age rating and the listing text a reviewer sees.
//   node asc-review.mjs <bundleId> submit <versionString> [buildNumber|latest] [replace]
//       Points the editable version at <versionString>, attaches the build, and sends it to
//       App Review. A rejected submission is resubmitted; a fresh one is created otherwise.
//   node asc-review.mjs <bundleId> pull
//       Takes a version that is still Waiting for Review out of the queue (to edit its listing).
// Needs ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8. Never prints the key.
import { createPrivateKey, sign } from 'node:crypto';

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
  const r = await fetch(API + path, {
    method,
    headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json' },
    body: data ? JSON.stringify({ data }) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  const err = (j.errors ?? []).map((e) => `${e.code}: ${e.detail ?? e.title}`).join(' | ');
  return { ok: r.ok, status: r.status, j, err };
}
const get = async (path, quiet) => {
  const r = await call('GET', path);
  if (!r.ok && !quiet) console.log(`  (GET ${path.split('?')[0]}: HTTP ${r.status} ${r.err.slice(0, 200)})`);
  return r.ok ? r.j : { data: [], failed: r.status };
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const short = (s, n = 400) => (s == null ? '' : String(s).replace(/\s+/g, ' ').slice(0, n));

const [bundleId, mode = 'probe', wantVersion, wantBuild = 'latest'] = process.argv.slice(2);
if (!bundleId) { console.log('usage: asc-review.mjs <bundleId> probe|submit [version] [build]'); process.exit(2); }
if (/faska|umevi/i.test(bundleId)) { console.log('UMEVI is out of scope for this tool.'); process.exit(2); }

const app = (await get(`/apps?filter[bundleId]=${bundleId}&limit=5`)).data.find((a) => a.attributes.bundleId === bundleId);
if (!app) { console.log(`No App Store Connect app with bundle ID ${bundleId}.`); process.exit(mode === 'probe' ? 0 : 1); }
console.log(`APP ${app.attributes.name} | ${bundleId} | id ${app.id} | primaryLocale ${app.attributes.primaryLocale} | contentRights ${app.attributes.contentRightsDeclaration}`);

const versions = (await get(`/apps/${app.id}/appStoreVersions?limit=6&include=build`));
const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'REJECTED', 'METADATA_REJECTED', 'DEVELOPER_REJECTED', 'INVALID_BINARY', 'WAITING_FOR_REVIEW', 'IN_REVIEW'];
for (const v of versions.data) {
  const b = (versions.included ?? []).find((x) => x.type === 'builds' && x.id === v.relationships?.build?.data?.id);
  console.log(`VERSION ${v.attributes.versionString} | ${v.attributes.appStoreState} | ${v.attributes.appVersionState ?? ''} | build ${b?.attributes?.version ?? '-'} | release ${v.attributes.releaseType} | id ${v.id}`);
}
const subs = await get(`/reviewSubmissions?filter[app]=${app.id}&limit=10&include=items`);
for (const s of subs.data) {
  console.log(`SUBMISSION ${s.id} | ${s.attributes.state} | platform ${s.attributes.platform} | submitted ${s.attributes.submittedDate ?? '-'}`);
  for (const i of s.relationships?.items?.data ?? []) {
    const it = (subs.included ?? []).find((x) => x.id === i.id);
    console.log(`  ITEM ${i.id} | ${it?.attributes?.state} | ${Object.entries(it?.relationships ?? {}).filter(([, v]) => v?.data).map(([k, v]) => `${k}=${v.data.id}`).join(' ') || '-'}`);
  }
}

if (mode === 'probe') {
  // Anything Apple exposes about the rejection itself (the public API is not documented to; try anyway).
  for (const s of subs.data.filter((x) => x.attributes.state === 'UNRESOLVED_ISSUES')) {
    for (const p of [`/resolutionCenterThreads?filter[reviewSubmission]=${s.id}`, `/reviewSubmissions/${s.id}/resolutionCenterThreads`, `/reviewSubmissions/${s.id}?include=items,appStoreVersionForReview,submittedByActor,lastUpdatedByActor`]) {
      const r = await call('GET', p);
      console.log(`TRY ${p.split('?')[0]} -> HTTP ${r.status} ${r.ok ? short(JSON.stringify(r.j.data?.attributes ?? r.j.data ?? r.j), 600) : short(r.err, 200)}`);
      if (r.ok && Array.isArray(r.j.data)) {
        for (const th of r.j.data) {
          const m = await call('GET', `/resolutionCenterThreads/${th.id}/resolutionCenterMessages?include=rejections&limit=50`);
          console.log(`  THREAD ${th.id} ${short(JSON.stringify(th.attributes), 300)} -> messages HTTP ${m.status}`);
          for (const x of m.j.data ?? []) console.log(`  MESSAGE ${x.attributes?.createdDate}: ${short(String(x.attributes?.messageBody ?? '').replace(/<[^>]+>/g, ' '), 4000)}`);
          for (const x of m.j.included ?? []) console.log(`  REJECTION ${short(JSON.stringify(x.attributes), 3000)}`);
        }
      }
    }
  }
  const infos = await get(`/apps/${app.id}/appInfos?include=ageRatingDeclaration,primaryCategory,secondaryCategory,appInfoLocalizations&limit=3`);
  for (const i of infos.data) console.log(`APPINFO state ${i.attributes.appStoreState ?? i.attributes.state} | ageRating ${i.attributes.appStoreAgeRating} | kidsAgeBand ${i.attributes.kidsAgeBand} | primary ${i.relationships?.primaryCategory?.data?.id} | secondary ${i.relationships?.secondaryCategory?.data?.id}`);
  for (const x of infos.included ?? []) {
    if (x.type === 'ageRatingDeclarations') console.log(`AGE ${Object.entries(x.attributes).filter(([, v]) => v !== null && v !== 'NONE' && v !== false).map(([k, v]) => `${k}=${v}`).join(' ') || 'all NONE/false'}`);
    if (x.type === 'appInfoLocalizations') console.log(`NAME [${x.attributes.locale}] "${x.attributes.name}" | subtitle "${x.attributes.subtitle}" | privacy ${x.attributes.privacyPolicyUrl}`);
  }
  const v = versions.data.find((x) => EDITABLE.includes(x.attributes.appStoreState)) ?? versions.data[0];
  if (v) {
    const rd = await get(`/appStoreVersions/${v.id}/appStoreReviewDetail`);
    const a = rd.data?.attributes;
    if (a) console.log(`REVIEW DETAIL demoRequired ${a.demoAccountRequired} | contact ${a.contactFirstName ? 'set' : 'missing'} | notes: ${short(a.notes, 900)}`);
    const locs = await get(`/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=20`);
    for (const l of locs.data) {
      const x = l.attributes;
      console.log(`LISTING [${x.locale}] support ${x.supportUrl} | marketing ${x.marketingUrl} | keywords "${short(x.keywords, 120)}" | promo "${short(x.promotionalText, 120)}"`);
      console.log(`  description: ${short(x.description, 700)}`);
      const sets = await get(`/appStoreVersionLocalizations/${l.id}/appScreenshotSets?limit=20&include=appScreenshots`);
      for (const s of sets.data) console.log(`  SCREENSHOTS ${s.attributes.screenshotDisplayType}: ${s.relationships?.appScreenshots?.data?.length ?? 0}`);
    }
  }
  const builds = await get(`/builds?filter[app]=${app.id}&limit=5&sort=-uploadedDate&include=preReleaseVersion`);
  for (const b of builds.data) {
    const pv = (builds.included ?? []).find((x) => x.id === b.relationships?.preReleaseVersion?.data?.id);
    console.log(`BUILD ${pv?.attributes?.version ?? '?'} (${b.attributes.version}) | ${b.attributes.processingState} | encryption ${b.attributes.usesNonExemptEncryption} | uploaded ${b.attributes.uploadedDate}`);
  }
  process.exit(0);
}

const fail = (m) => { console.log(`STOP: ${m}`); process.exit(1); };
if (mode === 'pull') {
  // Takes a version that is still waiting in the queue out of review so its listing can be edited. Sends nothing.
  const w = versions.data.find((x) => x.attributes.appStoreState === 'WAITING_FOR_REVIEW');
  const ws = subs.data.find((x) => x.attributes.platform === 'IOS' && x.attributes.state === 'WAITING_FOR_REVIEW');
  if (!w || !ws) fail('nothing is Waiting for Review; nothing changed');
  const c = await call('PATCH', `/reviewSubmissions/${ws.id}`, { type: 'reviewSubmissions', id: ws.id, attributes: { canceled: true } });
  console.log(`pulled waiting submission ${ws.id}: HTTP ${c.status} ${c.err}`);
  if (!c.ok) fail('could not pull the waiting submission');
  for (let i = 0; i < 40; i++) {
    await sleep(15000);
    const st = (await get(`/appStoreVersions/${w.id}`)).data?.attributes?.appStoreState;
    console.log(`  version is now ${st}`);
    if (!['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(st)) { console.log('PULLED. The version is editable again and is NOT in review until it is submitted again.'); process.exit(0); }
  }
  fail('version did not leave the queue in time; check App Store Connect');
}
if (mode !== 'submit' || !wantVersion) { console.log('submit needs a version string'); process.exit(2); }

// 0. Apple's Content Rights answer, only when the owner gave one for this app (CONTENT_RIGHTS). Apple refuses a first submission without it.
if (env.CONTENT_RIGHTS) {
  const r = await call('PATCH', `/apps/${app.id}`, { type: 'apps', id: app.id, attributes: { contentRightsDeclaration: env.CONTENT_RIGHTS } });
  console.log(`content rights -> ${r.j.data?.attributes?.contentRightsDeclaration ?? '-'}: HTTP ${r.status} ${r.err}`);
  if (!r.ok) fail('could not record the content rights answer; nothing sent');
}

// 1. The version to send.
const live = versions.data.find((x) => ['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(x.attributes.appStoreState));
if (live) {
  // "replace" pulls a version that is still waiting in the queue (never one a reviewer has opened) so a newer build can go instead.
  if (process.argv[6] !== 'replace' || live.attributes.appStoreState !== 'WAITING_FOR_REVIEW') fail(`version ${live.attributes.versionString} is already ${live.attributes.appStoreState}; nothing sent.`);
  const waiting = subs.data.find((x) => x.attributes.platform === 'IOS' && x.attributes.state === 'WAITING_FOR_REVIEW');
  if (!waiting) fail('no waiting review submission found to replace');
  const c = await call('PATCH', `/reviewSubmissions/${waiting.id}`, { type: 'reviewSubmissions', id: waiting.id, attributes: { canceled: true } });
  console.log(`pulled waiting submission ${waiting.id}: HTTP ${c.status} ${c.err}`);
  if (!c.ok) fail('could not pull the waiting submission; nothing changed');
  let st = live.attributes.appStoreState;
  for (let i = 0; i < 40 && ['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(st); i++) {
    await sleep(15000);
    st = (await get(`/appStoreVersions/${live.id}`)).data?.attributes?.appStoreState ?? st;
    console.log(`  version is now ${st}`);
  }
  if (['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(st)) fail('version did not leave the queue in time; check App Store Connect');
  live.attributes.appStoreState = st;
  subs.data = subs.data.filter((x) => x.id !== waiting.id);
}
let ver = versions.data.find((x) => EDITABLE.includes(x.attributes.appStoreState) && !['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(x.attributes.appStoreState));
if (!ver) {
  const made = await call('POST', '/appStoreVersions', { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: wantVersion }, relationships: { app: { data: { type: 'apps', id: app.id } } } });
  if (!made.ok) fail(`could not create version ${wantVersion}: ${made.err}`);
  ver = made.j.data;
  console.log(`created version ${wantVersion}`);
} else if (ver.attributes.versionString !== wantVersion) {
  const r = await call('PATCH', `/appStoreVersions/${ver.id}`, { type: 'appStoreVersions', id: ver.id, attributes: { versionString: wantVersion } });
  if (!r.ok) fail(`could not rename version ${ver.attributes.versionString} to ${wantVersion}: ${r.err}`);
  console.log(`version ${ver.attributes.versionString} -> ${wantVersion}`);
}

// 2. The build: newest VALID build of that marketing version (or the number asked for). Wait for processing.
let build;
for (let i = 0; i < 40 && !build; i++) {
  const bs = await get(`/builds?filter[app]=${app.id}&filter[preReleaseVersion.version]=${wantVersion}&limit=10&sort=-uploadedDate`);
  const cand = bs.data.filter((b) => !b.attributes.expired && (wantBuild === 'latest' || b.attributes.version === wantBuild));
  const top = cand.sort((a, b) => Number(b.attributes.version) - Number(a.attributes.version))[0];
  if (top?.attributes.processingState === 'VALID') build = top;
  else {
    console.log(`waiting for build ${wantBuild} of ${wantVersion}: ${top ? `${top.attributes.version} is ${top.attributes.processingState}` : 'not listed yet'}`);
    if (top && ['FAILED', 'INVALID'].includes(top.attributes.processingState)) fail('build failed processing');
    await sleep(30000);
  }
}
if (!build) fail(`no processed build ${wantBuild} for ${wantVersion}`);
if (build.attributes.usesNonExemptEncryption == null) {
  const r = await call('PATCH', `/builds/${build.id}`, { type: 'builds', id: build.id, attributes: { usesNonExemptEncryption: false } });
  console.log(`export compliance set on build ${build.attributes.version}: HTTP ${r.status} ${r.err}`);
}
{
  const r = await call('PATCH', `/appStoreVersions/${ver.id}/relationships/build`, { type: 'builds', id: build.id });
  if (!r.ok && r.status !== 204) fail(`could not attach build ${build.attributes.version}: ${r.err}`);
  console.log(`build ${build.attributes.version} attached to ${wantVersion}`);
}

// 2b. "What's New" for an update, from <app>/fastlane/metadata/<locale>/release_notes.txt (NOTES_DIR). Apple refuses an update without it.
if (env.NOTES_DIR) {
  const { existsSync, readFileSync } = await import('node:fs');
  const locs = await get(`/appStoreVersions/${ver.id}/appStoreVersionLocalizations?limit=50`);
  const fallback = `${env.NOTES_DIR}/en-US/release_notes.txt`;
  for (const l of locs.data) {
    const own = `${env.NOTES_DIR}/${l.attributes.locale}/release_notes.txt`;
    const f = existsSync(own) ? own : existsSync(fallback) ? fallback : null;
    if (!f) fail(`no release notes for ${l.attributes.locale} in ${env.NOTES_DIR}`);
    const r = await call('PATCH', `/appStoreVersionLocalizations/${l.id}`, { type: 'appStoreVersionLocalizations', id: l.id, attributes: { whatsNew: readFileSync(f, 'utf8').trim() } });
    console.log(`what's new [${l.attributes.locale}] from ${f}: HTTP ${r.status} ${r.err}`);
    if (!r.ok) fail('could not set the release notes');
  }
}

// 3. Send. A rejected submission is resubmitted in place; a draft one is reused; otherwise a new one.
const state = (id) => get(`/reviewSubmissions/${id}?include=items`).then((x) => x);
const open = subs.data.filter((s) => s.attributes.platform === 'IOS' && ['UNRESOLVED_ISSUES', 'READY_FOR_REVIEW'].includes(s.attributes.state));
let sent = false;
for (const s of open.filter((x) => x.attributes.state === 'UNRESOLVED_ISSUES')) {
  const cur = await state(s.id);
  for (const it of (cur.included ?? []).filter((x) => x.type === 'reviewSubmissionItems' && x.attributes.state === 'REJECTED')) {
    const r = await call('PATCH', `/reviewSubmissionItems/${it.id}`, { type: 'reviewSubmissionItems', id: it.id, attributes: { resolved: true } });
    console.log(`item ${it.id} marked resolved: HTTP ${r.status} ${r.err}`);
  }
  const r = await call('PATCH', `/reviewSubmissions/${s.id}`, { type: 'reviewSubmissions', id: s.id, attributes: { submitted: true } });
  console.log(`resubmit ${s.id}: HTTP ${r.status} ${r.err}`);
  if (r.ok) { sent = true; break; }
  // Could not resubmit in place: close the rejected submission and start a clean one.
  const c = await call('PATCH', `/reviewSubmissions/${s.id}`, { type: 'reviewSubmissions', id: s.id, attributes: { canceled: true } });
  console.log(`cancel ${s.id}: HTTP ${c.status} ${c.err}`);
  for (let i = 0; i < 20; i++) {
    const st = (await state(s.id)).data?.attributes?.state;
    console.log(`  rejected submission is now ${st}`);
    if (st === 'COMPLETE' || !st) break;
    await sleep(15000);
  }
}
if (!sent) {
  let sub = open.find((x) => x.attributes.state === 'READY_FOR_REVIEW');
  if (!sub) {
    const r = await call('POST', '/reviewSubmissions', { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: app.id } } } });
    if (!r.ok) fail(`could not open a review submission: ${r.err}`);
    sub = r.j.data;
  }
  // The draft may already hold other items (an In-App Event): add the version unless it is already in.
  const items = await get(`/reviewSubmissions/${sub.id}/items?include=appStoreVersion&limit=50`, true);
  const hasVer = (items.data ?? []).some((x) => x.attributes?.state !== 'REMOVED' && x.relationships?.appStoreVersion?.data?.id === ver.id);
  if (!hasVer) {
    const r = await call('POST', '/reviewSubmissionItems', { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.id } }, appStoreVersion: { data: { type: 'appStoreVersions', id: ver.id } } } });
    if (!r.ok && !/already/i.test(r.err)) fail(`could not add version to the submission: ${r.err}`);
  }
  const r = await call('PATCH', `/reviewSubmissions/${sub.id}`, { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } });
  if (!r.ok) fail(`could not submit: ${r.err}`);
  sent = true;
}
await sleep(5000);
const after = (await get(`/apps/${app.id}/appStoreVersions?limit=3`)).data.map((v) => `${v.attributes.versionString} ${v.attributes.appStoreState}`).join(' | ');
console.log(`SENT. Versions now: ${after}`);
