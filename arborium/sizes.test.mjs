/* Trees registered before 2.2.0, in a real Chrome: a size nobody gave (the old starting 30 cm and 8 m) is not shown until the
   owner sets it, Leaves already grown stay, and real sizes keep working with the published figures. Run by the "Tutorial test"
   workflow: test = arborium/sizes.test.mjs. Nothing is published. */
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import tutorial from './tutorial.test.mjs';
const { chromium } = createRequire(path.resolve(process.argv[1]))('playwright'), out = path.resolve(process.argv[4]), root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'www');
fs.mkdirSync(out, { recursive: true }); let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; return c; };
// sizes read from a map record: girth divided by pi, units respected, nothing guessed
const { metres, trunkFromGirth } = await import('./www/js/carbon.js'), near = (a, b) => b === null ? a === null : Math.abs(a - b) < 0.06;
for (const [t, cm] of [['3.14', 99.9], ['380', 121], ['380 cm', 121], ['4.9 m', 156], ['10 ft', 97], ['36', 11.5], ['0', null], ['big', null], ['', null], [undefined, null]]) { const v = trunkFromGirth(t); ok(near(v, cm) || Math.abs(v - cm) < 0.5, `map girth "${t}" gives a trunk of ${v === null ? 'nothing' : v.toFixed(0) + ' cm'}`); }
for (const [t, m] of [['15', 15], ['25,4', 25.4], ['30 ft', 9.14], ["12'6\"", 3.81], ['800 cm', 8], ['0', null], ['400', null], ['10-12', null], ['tall', null]]) ok(near(metres(t, 1, 116), m), `map height "${t}" gives ${metres(t, 1, 116)?.toFixed(1) ?? 'nothing'}`);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
// what 2.1.0 saved: no record of who gave a size
const DAY = 864e5, old = (id, o) => ({ id, token: `ARB-0000-${id}`, owner: 'x', ownerName: 'Maya', lat: -22.96 + id.charCodeAt(3) / 1e4, lng: -43.22, accuracy: 6, place: 'Rua Jardim Botanico', speciesId: 'mango', common: 'Mango', sci: 'Mangifera indica', idSource: 'steward', confidence: null, health: '', co2Stored: 400, co2Year: 36.525, age: 40, rarity: 1, osmId: null, photoHash: 'a'.repeat(64), thumb: '', mintedAt: Date.now() - 20 * DAY, lastCollected: Date.now() - 10 * DAY, cloud: false, ...o });
const TREES = [old('AAAA', { dbh: 30, height: 8, speciesId: 'unknown-broadleaf', common: 'Broadleaf tree', sci: 'Unidentified broadleaf' }), old('AAAB', { dbh: 75, height: 8 }), old('AAAC', { dbh: 45, height: 12.5 }), old('AAAD', { dbh: 40, height: 15, speciesId: 'coconut', common: 'Coconut palm', sci: 'Cocos nucifera' })];
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (f.endsWith('index.html')) b = tutorial.patch['index.html'](b.toString());
  if (f.endsWith('app.js')) b = b.toString().replace(/\nboot\(\);\s*$/, () => `\n(async () => { if (!(await store.getProfile())) { await store.saveProfile({ id: 'x', name: 'Maya', createdAt: Date.now() - 9e8, balance: 12, xp: 140, earned: 12, sound: false, key: 'k' }); for (const t of ${JSON.stringify(TREES)}) await store.putTree(t); } boot(); })();\n`);
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }).listen(0);
await new Promise(r => srv.once('listening', r));
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function run(size, width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'en-US' });
  const p = await ctx.newPage(); p.setDefaultTimeout(40000); p.on('pageerror', e => ok(false, `${size}: page error ${e.message}`));
  const is = (c, m) => ok(c, `${size}: ${m}`), $ = s => p.locator(s), tap = async s => { await $(s).first().scrollIntoViewIfNeeded(); await $(s).first().tap(); await p.waitForTimeout(450); };
  const shot = n => p.screenshot({ path: path.join(out, `${size}-${n}.jpg`), type: 'jpeg', quality: 70, timeout: 60000 }).catch(() => {});
  const ready = () => p.waitForFunction(() => document.querySelector('#splash').classList.contains('gone')), text = s => p.evaluate(x => document.querySelector(x)?.innerText || '', s);
  const tree = id => p.evaluate(async i => { const g = await import('/js/game.js'), t = g.state.trees.find(x => x.id === i); return { ...t, leaves: g.ripe(t) }; }, id);
  const open = async id => { await tap('#nav [data-go="grove"]'); await tap(`#view-grove [data-tree="${id}"]`); };
  try {
    await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' }); await ready(); await p.waitForTimeout(800);
    await tap('#nav [data-go="grove"]'); await shot('1-grove'); is((await text('#view-grove')).match(/Size not set yet/g)?.length === 2, 'the grove marks the two trees without a real size');
    let a = await tree('AAAA'); is(a.dbh === null && a.height === null && a.co2Year === 0 && a.age === null && a.common === 'Unidentified tree', 'the preset size, CO₂, age and broadleaf name are gone'); is(Math.abs(a.leaves - 1) < .01, `its 10 days of Leaves stay (${a.leaves.toFixed(3)})`);
    await open('AAAA'); const front = await text('#sheet .tcard-front'); is(/Size not set yet/.test(front) && !/~|\d+ ?m\b|years/.test(front.replace(/ARB-\S+/, '')) && !(await $('#sheet .co2-row').count()) && /How big is this tree/i.test(await text('#sheet')), 'its card shows no number and asks for the size'); await $('.size-ask').scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await shot('2-ask');
    const off = await p.evaluate(() => [...document.querySelectorAll('.size-ask .chip')].map(e => e.getBoundingClientRect()).filter(r => r.left < 0 || r.right > innerWidth || r.height < 44).length); is(await $('.size-ask .chip').count() === 12 && off === 0, 'twelve choices, all on the screen and big enough');
    await tap('[data-set-dbh="45"]'); is(!(await $('[data-set-dbh]').count()) && await $('[data-set-h]').count() === 6 && !(await $('#sheet .co2-row').count()), 'after the trunk it still asks for the height and shows no CO₂');
    await tap('[data-set-h="14"]'); a = await tree('AAAA'); is(!(await $('.size-ask').count()) && /^~/.test(await text('#sheet .co2-row b')) && a.dbhFrom === 'steward' && a.heightFrom === 'steward' && a.age === 54 && a.leaves >= .999, `two taps later the figures are there: ${await text('#sheet .co2-row')}`.replace(/\n/g, ' ')); await $('#sheet .tcard').scrollIntoViewIfNeeded(); await shot('3-set');
    await tap('#sheet [data-gather]'); await p.waitForTimeout(900); is((await tree('AAAA')).leaves < .01, 'gathering pays the kept Leaves once'); const bal = await p.evaluate(async () => (await import('/js/game.js')).state.profile.balance); is(Math.abs(bal - 13) < .01, `balance 12 to ${bal.toFixed(2)}`); await tap('.sheet-close');
    const b = await tree('AAAB'); is(b.dbh === 75 && b.height === null, 'a trunk the owner set stays; only the height is asked'); await open('AAAB'); is(!(await $('[data-set-dbh]').count()) && await $('[data-set-h]').count() === 6, 'and only the height is on the page'); await tap('.sheet-close');
    const c = await tree('AAAC'); is(c.dbh === 45 && c.height === 12.5 && c.age === 54 && c.co2Year > 10 && Math.abs(c.leaves - 1) < .01, `a real size is kept, with the new figures (${c.co2Year.toFixed(0)} kg a year)`);
    const d = await tree('AAAD'); await open('AAAD'); is(d.age === null && !/years/i.test(await text('#sheet .tcard-front')) && /CO₂ held/i.test(await text('#sheet .tcard-front')), 'a palm shows no age, its CO₂ held instead'); await tap('.sheet-close');
    await p.reload({ waitUntil: 'load' }); await ready(); await p.waitForTimeout(600); const again = await tree('AAAC'); is(Math.abs(again.leaves - c.leaves) < .01 && (await tree('AAAB')).height === null && (await tree('AAAA')).dbh === 45, 'opening again changes nothing');
    await tap('#nav [data-go="me"]'); await $('.method').scrollIntoViewIfNeeded(); await shot('4-method'); is(/Global Wood Density Database/.test(await text('.method')) && /not say how rare/.test(await text('.method')), 'the sources are on the You tab');
  } catch (e) { ok(false, `${size}: ${e.message.split('\n').slice(0, 3).join(' | ')}`); await shot('x-error'); } finally { await ctx.close(); }
}
await Promise.all([run('phone', 390, 844), run('small', 320, 568)]);
await browser.close(); srv.close(); console.log(fails ? `RESULT sizes: ${fails} problem(s)` : 'RESULT sizes: all good'); process.exit(fails ? 1 : 0);
