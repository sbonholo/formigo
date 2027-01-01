// The phone pictures of Arborium's Google Play listing, and nothing else (service account JSON in PLAY_JSON).
//   node tools/store/play-pictures.mjs show   read only: what the store console holds, against the files here
//   node tools/store/play-pictures.mjs line   corrects one untrue sentence of the description, sends it to review, reads it back
//   node tools/store/play-pictures.mjs send   replaces the phone pictures, sends them to Google's review, reads them back
import { createSign, createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
const mode = process.argv[2] || 'show', dir = 'fastlane/play/en-US', P = 'com.arborium.trees', L = 'en-US';
const sa = JSON.parse(process.env.PLAY_JSON), b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000);
const un = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 900 })}`;
const jwt = `${un}.${createSign('RSA-SHA256').update(un).sign(sa.private_key, 'base64url')}`;
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}` })).json()).access_token;
const host = 'https://androidpublisher.googleapis.com', root = `/androidpublisher/v3/applications/${P}`;
async function call(method, path, body, type) { const r = await fetch(path.startsWith('/upload') ? host + path : host + root + path, { method, headers: { authorization: `Bearer ${tok}`, ...(type ? { 'content-type': type } : {}) }, body }); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch {} return { ok: r.ok, status: r.status, j, msg: j.error?.message ?? (r.ok ? '' : t.slice(0, 300)) }; }
const sha = (b) => createHash('sha256').update(b).digest('hex'), must = (r, what) => { if (!r.ok) throw new Error(`${what}: HTTP ${r.status} ${r.msg}`); return r.j; };
const files = readdirSync(`${dir}/images/phoneScreenshots`).sort().map((f) => ({ f, b: readFileSync(`${dir}/images/phoneScreenshots/${f}`) })), want = files.map((x) => sha(x.b));
const TYPES = ['phoneScreenshots', 'sevenInchScreenshots', 'tenInchScreenshots', 'icon', 'featureGraphic'];
async function state(id) { const l = must(await call('GET', `/edits/${id}/listings`), 'listings').listings, o = { text: l, images: {} }; for (const t of TYPES) o.images[t] = (must(await call('GET', `/edits/${id}/listings/${L}/${t}`), t).images ?? []).map((i) => i.sha256); o.tracks = JSON.stringify(must(await call('GET', `/edits/${id}/tracks`), 'tracks')); return o; }
const print = (n, s) => { for (const l of s.text) console.log(`${n} TEXT ${l.language} title=${JSON.stringify(l.title)} short=${JSON.stringify(l.shortDescription)} full sha=${sha(l.fullDescription ?? '').slice(0, 12)} length=${l.fullDescription?.length}`); for (const t of TYPES) console.log(`${n} ${t} ${s.images[t].length}: ${s.images[t].map((x) => x.slice(0, 12)).join(' ')}`); console.log(`${n} TRACKS ${s.tracks.replace(/\s+/g, ' ')}`); };
const id = must(await call('POST', '/edits'), 'open edit').id; let before;
try { before = await state(id); print('BEFORE', before); console.log(`FILES ${want.map((x) => x.slice(0, 12)).join(' ')}`);
  if (mode === 'show') { console.log('FULL ' + Buffer.from(before.text[0].fullDescription ?? '').toString('base64')); await call('DELETE', `/edits/${id}`); process.exit(0); }
  if (mode === 'line') {
    // Each phone keeps its own grove, so nobody owns a tree by finding it first.
    const OLD = 'Each tree can be registered only once, so the oak on your street or the fig in the park belongs to whoever finds it first.', NEW = 'Each tree can be in your grove only once.';
    const t = before.text.find((l) => l.language === L), full = t.fullDescription; if (before.text.length !== 1 || full.split(OLD).length !== 2) throw new Error('the old sentence is not there exactly once');
    const fixed = full.replace(OLD, NEW); must(await call('PATCH', `/edits/${id}/listings/${L}`, JSON.stringify({ fullDescription: fixed }), 'application/json'), 'change the sentence');
    const good = (s) => JSON.stringify({ ...s, text: 0 }) === JSON.stringify({ ...before, text: 0 }) && s.text.length === 1 && JSON.stringify({ ...s.text[0], fullDescription: full }) === JSON.stringify(t) && s.text[0].fullDescription === fixed;
    if (!good(await state(id))) throw new Error('the draft holds more than that one change');
    must(await call('POST', `/edits/${id}:commit`), 'commit'); console.log('COMMITTED, sent to review');
    const e3 = must(await call('POST', '/edits'), 'read back').id, end = await state(e3); print('AFTER', end); await call('DELETE', `/edits/${e3}`);
    console.log(good(end) ? 'RESULT only that sentence changed' : 'RESULT MISMATCH'); console.log('PARAGRAPH ' + end.text[0].fullDescription.split('\n').find((l) => l.includes(NEW))); process.exit(0);
  }
  must(await call('DELETE', `/edits/${id}/listings/${L}/phoneScreenshots`), 'clear old pictures');
  for (const x of files) { const r = must(await call('POST', `/upload${root}/edits/${id}/listings/${L}/phoneScreenshots?uploadType=media`, x.b, 'image/png'), x.f); console.log(`uploaded ${x.f} ${r.image.sha256 === sha(x.b) ? 'same bytes' : 'DIFFERENT'}`); }
  const mid = await state(id), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), rest = (s) => [s.text, s.tracks, TYPES.slice(1).map((t) => s.images[t])];
  if (!same(mid.images.phoneScreenshots, want) || !same(rest(before), rest(mid))) throw new Error('the draft does not hold exactly the new pictures and nothing else');
  must(await call('POST', `/edits/${id}:commit`), 'commit'); console.log('COMMITTED, sent to review');
} catch (e) { console.log('STOP ' + e.message); await call('DELETE', `/edits/${id}`); process.exit(1); }
const e2 = must(await call('POST', '/edits'), 'read back').id, after = await state(e2); print('AFTER', after); await call('DELETE', `/edits/${e2}`);
console.log(JSON.stringify(after.images.phoneScreenshots) === JSON.stringify(want) ? 'RESULT the store holds the six new pictures' : 'RESULT MISMATCH');
