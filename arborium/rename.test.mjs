/* Changing the steward name in a real Chrome: a new player catches a tree, edits the name on the You tab, and the new name
   holds everywhere after the app is opened again. Trees, XP and Leaves must not move. Run by the "Tutorial test" workflow:
   test = arborium/rename.test.mjs. Nothing is published. */
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import tutorial from './tutorial.test.mjs'; // camera, position and map data stand-ins
const { chromium } = createRequire(path.resolve(process.argv[1]))('playwright'), out = path.resolve(process.argv[4]), root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'www');
fs.mkdirSync(out, { recursive: true }); let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; return c; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const b = fs.readFileSync(f); r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(f.endsWith('index.html') ? tutorial.patch['index.html'](b.toString()) : b); }).listen(0);
await new Promise(r => srv.once('listening', r));
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function run(size, width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'en-US' });
  const p = await ctx.newPage(); p.setDefaultTimeout(40000); p.on('pageerror', e => ok(false, `${size}: page error ${e.message}`));
  const is = (c, m) => ok(c, `${size}: ${m}`), $ = s => p.locator(s), shot = n => p.screenshot({ path: path.join(out, `${size}-${n}.jpg`), type: 'jpeg', quality: 70, timeout: 60000 }).catch(e => console.log('  no picture', n, e.message.split('\n')[0]));
  const tap = async s => { await $(s).first().tap(); await p.waitForTimeout(450); };
  const title = () => $('#me-name h2').innerText(), initial = () => p.evaluate(() => document.querySelector('#hud-initial').textContent);
  const saved = () => p.evaluate(() => new Promise(done => { const o = indexedDB.open('arborium'); o.onsuccess = () => { const t = o.result.transaction(['meta', 'trees', 'ledger', 'photos']), a = t.objectStore('meta').get('profile'), b = t.objectStore('trees').getAll(), c = t.objectStore('ledger').getAll(), d = t.objectStore('photos').getAllKeys(); t.oncomplete = () => { o.result.close(); done({ profile: a.result, trees: b.result, ledger: c.result, photos: d.result }); }; }; }));
  const rest = s => JSON.stringify({ ...s, profile: { ...s.profile, name: 0 }, trees: s.trees.map(t => ({ ...t, ownerName: 0 })) }); // everything but the name
  const fits = async what => { const r = await p.evaluate(() => { const v = document.querySelector('#view-me'), els = [...document.querySelectorAll('#me-name h2, #me-name button, #me-name input, #me-name label')].map(e => [e.tagName, e.getBoundingClientRect(), e.scrollWidth - e.clientWidth]);
      return { wide: v.scrollWidth - v.clientWidth, off: els.filter(([, q]) => q.left < 0 || q.right > innerWidth).map(e => e[0]), cut: els.filter(([t, , c]) => t !== 'INPUT' && c > 1).map(e => e[0]), low: els.filter(([t, q]) => (t === 'BUTTON' || t === 'INPUT') && q.height < 43.5).map(e => `${e[0]} ${e[1].height}`) }; });
    is(r.wide <= 0 && !r.off.length && !r.cut.length && !r.low.length, `${what} fits the screen ${JSON.stringify(r)}`); };
  const rename = async name => { await tap('[data-rename]'); await $('#new-name').fill(''); await p.keyboard.type(name); await tap('#rename [type="submit"]'); await $('[data-rename]').waitFor(); };
  const card = async (name, n) => { await tap('#nav [data-go="grove"]'); await tap('#view-grove [data-tree]'); const dd = await p.evaluate(() => [...document.querySelectorAll('.tcard-back dt')].find(d => d.textContent === 'Steward').nextElementSibling.textContent); is(dd === name, `the Tree Card says ${dd}`);
    await tap('.tcard'); await p.waitForTimeout(1500); await shot(n); const w = await p.evaluate(() => { const b = document.querySelector('.tcard-back'); return b.scrollWidth - b.clientWidth; }); is(w <= 1, 'the back of the card holds the name'); await tap('.sheet-close'); await tap('#hud-me'); };
  const reopen = async () => { await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => document.querySelector('#splash').classList.contains('gone'), null, { timeout: 40000 }); await p.waitForTimeout(1000); await tap('#hud-me'); };
  try {
    await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' }); await $('#intro').waitFor(); await p.waitForTimeout(1500);
    await p.evaluate(() => { document.querySelector('.slides').scrollLeft = 1e5; }); await p.waitForTimeout(600); await $('#steward-name').fill('John'); await tap('#onboard button[type="submit"]');
    await p.waitForFunction(() => document.querySelector('#splash').classList.contains('gone')); await p.waitForTimeout(1500);
    await tap('#capture-btn'); await p.waitForFunction(() => { const b = document.querySelector('.shutter'); return b && !b.disabled; }); await p.waitForTimeout(600); await tap('.shutter'); await $('[data-mint]').first().waitFor(); await tap('[data-hug="45"]'); await tap('[data-tall="8"]'); await tap('[data-mint]');
    await p.waitForFunction(() => document.querySelector('.mint.revealed')); await p.waitForTimeout(1200); await p.evaluate(() => window.arboriumBack()); await p.waitForTimeout(600);
    await tap('#nav [data-go="me"]'); const was = await saved(); is(was.trees.length === 1 && was.profile.xp > 0 && was.profile.balance > 0, `John has a tree, ${was.profile.xp} XP and ${was.profile.balance} Leaves`);
    is(await title() === 'John' && await initial() === 'J', 'the You tab shows John'); await fits('the name with its Edit button'); await p.waitForTimeout(3500); await shot('1-you');
    await tap('[data-rename]'); is(await p.evaluate(() => document.activeElement.id === 'new-name' && document.activeElement.value === 'John'), 'Edit opens with the name ready to type over'); await fits('the edit form'); await shot('2-edit');
    const save = $('#rename [type="submit"]'); await $('#new-name').fill(''); is(await save.isDisabled(), 'an empty name cannot be saved'); await p.waitForTimeout(500); await shot('3-empty'); await $('#new-name').fill('   '); is(await save.isDisabled(), 'neither can spaces'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); is(await $('#rename').count() === 1 && (await saved()).profile.name === 'John', 'the keyboard key does not save them either');
    await tap('[data-cancel]'); is(await title() === 'John', 'Cancel keeps John');
    await tap('[data-rename]'); await $('#new-name').fill('Wrong'); is(await p.evaluate(() => window.arboriumBack()) && await title() === 'John' && await p.evaluate(() => document.body.dataset.view) === 'me', 'Android Back leaves the form, not the tab, and keeps John');
    await tap('[data-rename]'); await $('#new-name').fill('Wrong'); await tap('#nav [data-go="wallet"]'); await tap('#nav [data-go="me"]'); is(await title() === 'John', 'leaving the tab half way keeps John');
    await tap('[data-rename]'); await $('#new-name').fill(''); await p.keyboard.type('  Maya   Forest '); await p.keyboard.press('Enter'); await $('[data-rename]').waitFor(); is(await title() === 'Maya Forest' && await initial() === 'M', 'the new name shows on the tab and its letter on top'); await p.waitForTimeout(500); await shot('4-saved');
    const now = await saved(); is(now.profile.name === 'Maya Forest' && now.trees.every(t => t.ownerName === 'Maya Forest'), 'the new name is saved on the profile and the tree'); is(rest(now) === rest(was), 'trees, photo, XP, Leaves and history did not change');
    await card('Maya Forest', '5-card'); await reopen(); is(await title() === 'Maya Forest' && await initial() === 'M', 'the name holds after opening the app again'); await card('Maya Forest', '6-card-reopened');
    await rename('W'.repeat(40)); is(await title() === 'W'.repeat(24), 'a very long name stops at 24 letters'); await fits('the longest name'); await p.waitForTimeout(3500); await shot('7-longest'); await card('W'.repeat(24), '8-longest-card');
    for (const n of ['<b>Zé</b> & "Co"', 'São João 🌳']) { await rename(n); is(await title() === n, `${n} shows as typed`); await reopen(); is(await title() === n, `${n} holds after opening again`); }
    is(rest(await saved()) === rest(was), 'after every change, trees, photo, XP, Leaves and history are as at the start');
  } catch (e) { ok(false, `${size}: ${e.message.split('\n').slice(0, 3).join(' | ')}`); await shot('x-error'); } finally { await ctx.close(); }
}
await Promise.all([run('phone', 390, 844), run('small', 320, 568)]); await run('tablet', 820, 1180);
await browser.close(); srv.close(); console.log(fails ? `RESULT rename: ${fails} problem(s)` : 'RESULT rename: all good'); process.exit(fails ? 1 : 0);
