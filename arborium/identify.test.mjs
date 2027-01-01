/* Reading a tree photo, in a real Chrome with a stand-in for the server: permission first, guesses filled in and easy to correct,
   and the manual way when there is no signal, no answer or a no. Run by the "Tutorial test" workflow:
   test = arborium/identify.test.mjs. Nothing is published and no AI is called. */
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import tutorial from './tutorial.test.mjs';
const { chromium } = createRequire(path.resolve(process.argv[1]))('playwright'), out = path.resolve(process.argv[4]), root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'www');
fs.mkdirSync(out, { recursive: true }); let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; return c; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (f.endsWith('index.html')) b = tutorial.patch['index.html'](b.toString());
  if (f.endsWith('config.js')) b = b.toString().replace("identifyUrl: ''", `identifyUrl: '${q.headers.cookie?.includes('off') ? '' : 'https://reader.test/identify'}'`);
  if (f.endsWith('app.js')) b = b.toString().replace(/\nboot\(\);\s*$/, "\n(async () => { if (!(await store.getProfile())) await store.saveProfile({ id: 'x', name: 'Maya', createdAt: Date.now() - 9e8, balance: 12, xp: 140, earned: 12, sound: false, key: 'k' }); boot(); })();\n");
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }).listen(0);
await new Promise(r => srv.once('listening', r));
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const OAK = { isTree: true, common: 'English oak', scientific: 'Quercus robur', type: 'broadleaf', confidence: 0.82, dbhCm: 64, heightM: 17.5 };

async function run(size, width, height, scenes) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'en-US' });
  const p = await ctx.newPage(); p.setDefaultTimeout(40000); p.on('pageerror', e => ok(false, `${size}: page error ${e.message}`));
  const is = (c, m) => ok(c, `${size}: ${m}`), $ = s => p.locator(s), shot = n => p.screenshot({ path: path.join(out, `${size}-${n}.jpg`), type: 'jpeg', quality: 70, timeout: 60000 }).catch(e => console.log('  no picture', n, e.message.split('\n')[0]));
  const tap = async s => { await $(s).first().tap(); await p.waitForTimeout(350); }, sent = []; let answer = OAK, delay = 400;
  await p.route('https://reader.test/**', async r => { sent.push(r.request().postDataJSON()); await new Promise(d => setTimeout(d, delay)); const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; await (r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: h }) : answer === 'fail' ? r.fulfill({ status: 502, headers: h, body: '{}' }) : r.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify(answer) })).catch(() => {}); });
  const snap = async () => { await p.evaluate(() => { if (!document.querySelector('#capture').hidden) document.querySelector('#capture [data-x]')?.click(); }); await tap('#capture-btn'); await p.waitForFunction(() => { const b = document.querySelector('.shutter'); return b && !b.disabled; }); await p.waitForTimeout(400); await tap('.shutter'); };
  const notes = () => $('[data-mint]').waitFor(), say = s => $(s).first().innerText();
  const inside = async (sel, what) => { const r = await p.evaluate(s => [...document.querySelectorAll(s)].map(e => e.getBoundingClientRect()).map(q => [q.top, q.bottom, q.left, q.right].map(Math.round)), sel), [w, h] = [width, height]; is(r.length && r.every(q => q[0] >= 0 && q[1] <= h && q[2] >= 0 && q[3] <= w), `${what} fits the screen ${JSON.stringify(r)}`); };
  const species = () => say('[data-species] b'), sizes = async () => [await say('[data-dbh-out]'), await say('[data-h-out]')].join(' | ');
  try {
    await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' }); await p.waitForFunction(() => document.querySelector('#splash').classList.contains('gone')); await p.waitForTimeout(800);
    await snap(); await $('[data-yes]').waitFor(); await p.waitForTimeout(500); is(sent.length === 0, 'nothing is sent before the person agrees'); await inside('.cam-msg h3, .cam-msg p, .cam-msg .btn, .cap-x', 'the question'); await shot('1-question');
    if (scenes === 'short') { await tap('[data-yes]'); await notes(); await shot('2-guess'); return; }
    await tap('[data-no]'); await notes(); is(sent.length === 0 && /Choose/.test(await species()), 'with a no, nothing is sent and the person fills it in'); is(/Tell us about/.test(await say('.notes-head h3')), 'the manual page is as before');
    await snap(); await notes(); is(await $('[data-yes]').count() === 0 && sent.length === 0, 'the question is not asked again'); await tap('#capture [data-x]');
    await tap('#nav [data-go="me"]'); is(await $('[data-ai]').getAttribute('aria-checked') === 'false', 'the You tab shows the answer'); await $('[data-ai]').scrollIntoViewIfNeeded(); await tap('[data-ai]'); await p.waitForTimeout(300); await shot('3-you-tab');
    await snap(); await p.waitForTimeout(700); await shot('4-reading'); await notes(); is(sent.length === 1 && Object.keys(sent[0]).join() === 'image' && sent[0].image.startsWith('data:image/jpeg;base64,/9j/'), `only the photo is sent (${Math.round(sent[0]?.image.length / 1024)} KB)`);
    is(await species() === 'English oak' && /about 64 cm.*17.5 m/.test(await sizes()), `filled in: ${await species()}, ${await sizes()}`); is(/Does this look right/.test(await say('.notes-head h3')) && /Best guess/.test(await say('.src')) && await $('text=Estimated from your photo').count() === 1, 'marked as a guess'); await shot('5-guess');
    await tap('[data-species]'); await $('.sp-modal input').fill('maple'); await tap('[data-id="maple"]'); is(await species() === 'Maple' && /64 cm/.test(await sizes()), 'one tap corrects the species and keeps the size'); await p.evaluate(() => { const i = document.querySelector('[data-dbh]'); i.value = 40; i.dispatchEvent(new Event('input')); }); is(/40 cm/.test(await sizes()), 'the slider corrects the size');
    await snap(); await notes(); await tap('[data-mint]'); await p.waitForFunction(() => document.querySelector('.mint.revealed')); await p.waitForTimeout(900); is(/English oak/.test(await say('.mint .tcard-name')), 'the Tree Card carries the name'); await shot('6-card'); await p.evaluate(() => window.arboriumBack()); await p.waitForTimeout(400);
    await p.evaluate(async () => { const { state } = await import('/js/game.js'); state.trees.length = 0; const g = await import('/js/store.js'); for (const t of await g.store.listTrees()) await g.store.deleteTree(t.id); });
    answer = { ...OAK, confidence: 0.35 }; await snap(); await notes(); is(await species() === 'Oak' && /A rough guess/.test(await say('.src')), 'when unsure it says so and gives the wider name');
    answer = { ...OAK, common: 'Kapok', scientific: 'Ceiba pentandra' }; await snap(); await notes(); is(await species() === 'Kapok', `a species outside the app's list keeps its name`);
    answer = { isTree: false }; await snap(); await notes(); is(/could not see a tree/.test(await say('.note-warn')) && /Choose/.test(await species()), 'no tree: it says so and offers another photo');
    answer = 'fail'; await snap(); await notes(); is(/Choose/.test(await species()), 'a server problem ends on the manual page');
    answer = OAK; delay = 30000; let at = Date.now(); await snap(); await notes(); at = Date.now() - at; is(at < 14000 && /Choose/.test(await species()), `a slow answer is given up after ${(at / 1000).toFixed(1)} s`); delay = 300;
    await ctx.setOffline(true); const n = sent.length; await snap(); await notes(); is(sent.length === n && /Choose/.test(await species()), 'without signal it goes straight to the manual page'); await ctx.setOffline(false); await tap('#capture [data-x]');
    await ctx.addCookies([{ name: 'off', value: '1', url: `http://127.0.0.1:${srv.address().port}/` }]); await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => document.querySelector('#splash').classList.contains('gone')); const m = sent.length; await snap(); await notes(); is(sent.length === m && await $('[data-ai]').count() === 0, 'switched off in the settings file, the app is as it is today');
  } catch (e) { ok(false, `${size}: ${e.message.split('\n').slice(0, 3).join(' | ')}`); await shot('x-error'); } finally { await ctx.close(); }
}
await Promise.all([run('phone', 390, 844), run('small', 320, 568, 'short'), run('tablet', 820, 1180, 'short')]);
await browser.close(); srv.close(); console.log(fails ? `RESULT identify: ${fails} problem(s)` : 'RESULT identify: all good'); process.exit(fails ? 1 : 0);
