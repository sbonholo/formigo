/* Takes the raw pictures for the store pages in a real Chrome (art/store9.py frames them for Google Play, ages 9 and up).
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
const sc=[
 ['volcano',"85","save.party=[];save.bow=9;save.skin='viking'",2600],
 ['ice',"115","save.party=[];save.bow=10;save.skin='knight';save.up.armor=9",2200],
 ['dusk',"12","save.party=[];save.bow=9;save.skin='knight';save.up.armor=9",900],
 ['wall',"64","save.party=[];save.bow=7;save.skin='knight';save.up.armor=9",6500],
 ['l30',"30","save.party=[];save.bow=7;save.skin='viking'",6000]];
const a=await open('after',960,540,2,SAVE);
for(const [n,l,x,w] of sc){ await a.ev(GO(l,x)); await a.page.waitForTimeout(w); if(await a.ev('enemies.some(e=>!e.dead)&&!player.dead?1:0')) await a.ev(AIM); await a.page.waitForTimeout(500); await a.shot(n,93); }
await a.ev(GO(12,'save.party=[]')); await a.page.waitForTimeout(6000); await a.ev("state='shop';openShop('Victory','Next: Level 13','Next fight');tab='bow';renderShop();1"); await a.page.waitForTimeout(700); await a.shot('shop',93);
await browser.close(); process.exit(fails?1:0);
