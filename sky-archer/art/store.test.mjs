/* Takes the raw pictures for the store pages in a real Chrome (art/store.py frames them).
   Run by the "Tutorial test" workflow: test = sky-archer/art/store.test.mjs, branch = this one. Nothing is published. */
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(path.resolve(process.argv[1]))('playwright'), out = path.resolve(process.argv[4]), here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../..');
let fails = 0; const say = (...a) => console.log(...a), ok = (c, m) => { say((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const serve = async root => { const s = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); let b = fs.readFileSync(f); if (f.endsWith('index.html')) b = b.toString().replace('\nstart();\n}', '\nwindow.__ev=s=>eval(s);start();\n}').replace("}catch(e){if(!errd)", "}catch(e){console.error('GLITCH '+e.stack);if(!errd)"); r.end(b); }).listen(0); await new Promise(r => s.once('listening', r)); return `http://127.0.0.1:${s.address().port}/index.html`; };
const U = { after: await serve(path.resolve(repo, 'sky-archer/www')) };
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const SAVE = { level: 8, best: 95, coins: 48250, up: { dmg: 6, rate: 4, pow: 5, sight: 4, armor: 4, multi: 1, crit: 2, headdmg: 1, pierce: 1, regen: 1, petpow: 2, luck: 2 }, bows: [0, 1, 2, 3, 7, 9, 10], bow: 2, pets: ['fox', 'falcon', 'owl', 'icewolf', 'phoenix', 'golem', 'dragon', 'griffin'], party: ['fox', 'falcon'], skins: ['ranger', 'knight', 'ninja', 'viking'], skin: 'ranger', gear: { shield: 1, fire: 1 }, seen: { start: 1, wall: 1, volcano: 1, ice: 1, castle: 1, tut: 1 }, stats: { heads: 120, kills: 210, dailies: 3 }, badges: ['first', 'head50', 'kills200', 'boss'], records: { bestCombo: 9 } };
async function open(which, w, h, dpr, save, thr) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: dpr, locale: 'en-US' });
  await ctx.addInitScript(s => { let r = 9; Math.random = () => (r = r * 16807 % 2147483647) / 2147483647; localStorage.setItem('tutorial-kit-seen', '1'); for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); }, save ? { 'pedro-sky-archer-v1-active': 1, 'pedro-sky-archer-v1-slot1': save } : { 'pedro-sky-archer-v1-active': 1, 'pedro-sky-archer-v1-slot1': { level: 1, best: 1, seen: { start: 1, tut: 1 } } });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000); page.on('pageerror', e => ok(false, `${which}: page error ${e.message}`)); page.on('console', m => { if (/GLITCH/.test(m.text())) ok(false, `${which}: ${m.text().slice(0, 400)}`); else if (m.type() === 'error' && !/404|favicon/.test(m.text())) say('  console', which, m.text().slice(0, 200)); });
  if (thr) { const c = await ctx.newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: thr }); }
  await page.goto(U[which], { waitUntil: 'load' }); await page.waitForTimeout(2600);
  const ev = s => page.evaluate(x => { const r = window.__ev(x); return typeof r === 'object' ? null : r; }, s), shot = async (n, q = 88) => { try { await page.screenshot({ path: path.join(out, `${n}-${which}.jpg`), type: 'jpeg', quality: q, timeout: 60000 }); } catch (e) { say('no picture', n, e.message.split('\n')[0]); } };
  return { ctx, page, ev, shot };
}
const GO = (L, x = '') => `ride=false;save.level=${L};${x};save.portalDone=${L > 60};PS=pst();state='fight';show(null);scene();state='fight';night=false;weather='clear';ctl();hud();banner=0;1`;
const AIM = `(()=>{const e=enemies.find(q=>!q.dead);player.rl=0;player.nock=true;const a=aimAt(player,e.x,e.y-61*e.big,PS.speed);drag={sx:cw*.5,sy:chh*.5,cx:cw*.5-Math.cos(a)*130,cy:chh*.5-Math.sin(a)*130,pw:1,ang:a};return a})()`;
const SCENES = [['duel', 1, "save.party=[];save.skin='ranger';save.bow=0;save.up.armor=0", 700], ['sky', 8, "save.party=['fox','falcon'];save.bow=2;save.up.armor=4", 800], ['wall', 64, "save.party=['owl'];save.bow=7;save.up.armor=7", 6500], ['volcano', 85, "save.party=['icewolf','phoenix'];save.bow=9;save.skin='viking'", 2600], ['ice', 115, "save.party=['dragon'];save.bow=10;save.skin='knight'", 2200], ['castle', 143, "save.party=['griffin'];save.bow=11;save.skin='ninja';save.up.armor=0", 1800], ['wizard', 60, "save.party=['bat'];save.bow=4;save.skin='ranger';save.up.armor=5", 2500]];
async function set(name, w, h, d) {
  const a = await open('after', w, h, d, SAVE), pic = n => a.shot(`${name}-${n}`, 93), aim = async (x = 0) => { if (await a.ev('enemies.some(e=>!e.dead)&&!player.dead?1:0')) await a.ev(AIM); };
  await a.page.waitForTimeout(1200); await pic(1);
  await a.ev(GO(8, "save.party=['fox','falcon'];save.bow=2;save.up.armor=0")); await a.page.waitForTimeout(900); await aim(); await a.page.waitForTimeout(500); await pic(2);
  await a.ev(GO(12, "save.party=['fox'];save.bow=9;save.skin='ranger'")); await a.page.waitForTimeout(900); await aim(); await a.page.waitForTimeout(500); await a.ev('release();1'); for (let i = 0; i < 60; i++) { await a.page.waitForTimeout(20); if (await a.ev('fxc>12?1:0')) break; } await a.page.waitForTimeout(90); await pic(3);
  await a.ev(GO(115, "save.party=['griffin','phoenix','dragon'];save.bow=10;save.skin='knight';save.up.armor=5")); await a.page.waitForTimeout(2200); await aim(); await a.page.waitForTimeout(500); await pic(4);
  await a.ev("save.skin='ranger';state='shop';openShop('Enemy down!','Next: Level 9','Next fight');tab='bow';renderShop();1"); await a.page.waitForTimeout(700); await pic(5);
  await a.ev(GO(85, "save.party=['icewolf','phoenix'];save.bow=9;save.skin='viking'")); await a.page.waitForTimeout(2600); await aim(); await a.page.waitForTimeout(500); await pic(6);
  await a.ctx.close();
}
await Promise.all([set('iphone69', 932, 430, 2.6), set('ipad13', 1180, 885, 2), set('play', 960, 540, 2)]);
await browser.close(); say(fails ? `RESULT store: ${fails} problem(s)` : 'RESULT store: all good'); process.exit(fails ? 1 : 0);
