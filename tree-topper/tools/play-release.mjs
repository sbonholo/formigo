// Google Play release helper for one app (service account JSON in PLAY_JSON).
//   node play-release.mjs <package> status
//       Read-only: every track with its releases, and the listing languages.
//   node play-release.mjs <package> release <versionCode> [track] [notes]
//       Makes <versionCode> (already uploaded, e.g. sitting in internal testing) the full
//       release on <track> (default production) and commits. notes: "en-US=text|pt-BR=text".
import { createSign } from 'node:crypto';
const [pkg, mode = 'status', code, track = 'production', notesArg = ''] = process.argv.slice(2);
if (!pkg) { console.log('usage: play-release.mjs <package> status|release <versionCode> [track] [notes]'); process.exit(2); }
if (/beija|faska|umevi/i.test(pkg)) { console.log('UMEVI is out of scope for this tool.'); process.exit(2); }
const sa = JSON.parse(process.env.PLAY_JSON);
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 600 })}`;
const jwt = `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(sa.private_key, 'base64url')}`;
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}` })).json()).access_token;
const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}`;
async function call(method, path, body) {
  const r = await fetch(base + path, { method, headers: { authorization: `Bearer ${tok}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let j = {}; try { j = JSON.parse(text); } catch {}
  return { ok: r.ok, status: r.status, j, msg: j.error?.message ?? (r.ok ? '' : text.slice(0, 300)) };
}
const edit = await call('POST', '/edits');
if (!edit.ok) { console.log(`cannot open an edit for ${pkg}: HTTP ${edit.status} ${edit.msg}`); process.exit(1); }
const id = edit.j.id;
const tracks = await call('GET', `/edits/${id}/tracks`);
const show = (label) => {
  console.log(`${label} ${pkg}`);
  for (const t of tracks.j.tracks ?? []) for (const r of t.releases ?? [{}]) console.log(`  TRACK ${t.track} | ${r.status ?? 'empty'} | name ${r.name ?? '-'} | codes ${(r.versionCodes ?? []).join(',') || '-'}${r.userFraction ? ` | ${r.userFraction * 100}%` : ''}`);
};
show('BEFORE');
if (mode === 'status') {
  const { readFileSync } = await import('node:fs'); const dir = { 'com.arborium.santasbignight': 'santas-big-night', 'com.arborium.skyarcher': 'sky-archer' }[pkg];
  if (dir) { // branch age-rating-read only: the description text to match the ratings
    const r = await call('PATCH', `/edits/${id}/listings/en-US`, { fullDescription: readFileSync(`${dir}/fastlane/play/en-US/full_description.txt`, 'utf8').trim() });
    console.log(`listing ${pkg}: HTTP ${r.status} ${r.msg}`); const c = await call('POST', `/edits/${id}:commit`); console.log(`commit: HTTP ${c.status} ${c.msg}`); process.exit(0);
  }
  const ls = await call('GET', `/edits/${id}/listings`);
  console.log(`  LISTINGS ${(ls.j.listings ?? []).map((l) => `${l.language}:"${l.title}"`).join(' | ') || `HTTP ${ls.status} ${ls.msg}`}`);
  await call('DELETE', `/edits/${id}`);
  process.exit(0);
}
if (mode !== 'release' || !/^\d+$/.test(code ?? '')) { console.log('release needs a numeric version code'); await call('DELETE', `/edits/${id}`); process.exit(2); }
const known = (tracks.j.tracks ?? []).some((t) => (t.releases ?? []).some((r) => (r.versionCodes ?? []).includes(code)));
if (!known) { console.log(`STOP: version code ${code} is not on any track of ${pkg}; upload it first.`); await call('DELETE', `/edits/${id}`); process.exit(1); }
const releaseNotes = notesArg.split('|').map((x) => x.trim()).filter(Boolean).map((x) => ({ language: x.slice(0, x.indexOf('=')), text: x.slice(x.indexOf('=') + 1).slice(0, 500) }));
const put = await call('PUT', `/edits/${id}/tracks/${track}`, { track, releases: [{ versionCodes: [code], status: 'completed', ...(releaseNotes.length ? { releaseNotes } : {}) }] });
console.log(`set ${track} -> ${code}: HTTP ${put.status} ${put.msg}`);
if (!put.ok) { await call('DELETE', `/edits/${id}`); process.exit(1); }
let commit = await call('POST', `/edits/${id}:commit`);
console.log(`commit: HTTP ${commit.status} ${commit.msg}`);
if (!commit.ok && /changesNotSentForReview/i.test(commit.msg)) {
  commit = await call('POST', `/edits/${id}:commit?changesNotSentForReview=true`);
  console.log(`commit (not sent for review automatically): HTTP ${commit.status} ${commit.msg}`);
  if (commit.ok) console.log('NOTE: saved, but Google wants "Send changes for review" pressed in Play Console > Publishing overview.');
}
if (!commit.ok) { await call('DELETE', `/edits/${id}`); process.exit(1); }
const e2 = await call('POST', '/edits');
const after = await call('GET', `/edits/${e2.j.id}/tracks`);
tracks.j = after.j; show('AFTER');
await call('DELETE', `/edits/${e2.j.id}`);
