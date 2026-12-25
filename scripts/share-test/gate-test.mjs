// The grown-up step in the kids' games, in a real browser: no share sheet opens before a grown-up answers, a wrong answer asks
// again, Back closes it, and web links go through it. Also the Snow King scene in Tree Topper. node gate-test.mjs <repo> <out> [gate|king]
import { chromium } from 'playwright'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [repo, out, only = ''] = process.argv.slice(2); /* only: gate or king */ fs.mkdirSync(out, { recursive: true }); let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'PASS' : 'FAIL'} ${m}`); if (!c) fails++; return c; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary' };
const serve = async (root, patch) => { const s = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); if (patch && f.endsWith('www/index.html')) return r.end(patch(fs.readFileSync(f, 'utf8'))); fs.createReadStream(f).pipe(r); }).listen(0); await new Promise(r => s.once('listening', r)); return s; };
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const GAMES = [
  { n: 'santa', root: 'santas-big-night/www', size: [390, 844], btn: 'button[data-a="share"]', lang: 'en-US' },
  { n: 'tree-topper', root: 'tree-topper/www', size: [390, 844], btn: '#shareBtn', wait: 6000 },
  { n: 'zero-gravity', root: 'zero-gravity-racing/www', url: 'index.html?q=low', size: [844, 390], btn: '#mShare', wait: 9000 },
  { n: 'zero-gravity-small', root: 'zero-gravity-racing/www', url: 'index.html?q=low', size: [640, 360], btn: '#mShare', wait: 9000 },
  { n: 'formigo-pt', root: 'www', size: [390, 844], btn: '#bShare', lang: 'pt-BR' },
  { n: 'stud-rush-es', root: 'stud-rush/www', size: [360, 640], btn: '#bShare', lang: 'es-MX', link: 'a[href*="privacy"]' },
];
const answer = async (p, right) => { const q = await p.locator('.sharekit-gate [data-sum]').textContent(); const [a, b] = q.match(/\d+/g).map(Number); const v = String(right ? a * b : a * b === 99 ? 98 : 99).padStart(String(a * b).length, '1').slice(0, String(a * b).length); for (const d of v) await p.locator('.sharekit-gate button', { hasText: new RegExp(`^${d}$`) }).click(); return q; };
for (const g of only === 'king' ? [] : GAMES) {
  const s = await serve(path.resolve(repo, g.root)), ctx = await browser.newContext({ viewport: { width: g.size[0], height: g.size[1] }, hasTouch: true, isMobile: true, locale: g.lang || 'en-US' });
  await ctx.addInitScript(() => { window.__s = []; window.__w = []; navigator.share = async d => { __s.push(d); }; navigator.canShare = () => true; window.open = u => { __w.push(u); return null; }; });
  const p = await ctx.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => { console.log(`  ${g.n}: page error ${e.message}`); fails++; });
  try {
    await p.goto(`http://127.0.0.1:${s.address().port}/${g.url || 'index.html'}`, { waitUntil: 'load' }); await p.waitForTimeout(g.wait || 2500);
    const gate = p.locator('.sharekit-gate'), sent = () => p.evaluate(() => __s.length);
    const press = () => p.locator(g.btn).first().evaluate(b => b.click());
    await press(); await gate.waitFor(); ok(await sent() === 0, `${g.n}: Share asks a grown-up first`); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/${g.n}-gate.jpg`, type: 'jpeg', quality: 55, timeout: 60000 });
    const box = await gate.evaluate(e => { const c = e.firstChild, r = c.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && c.scrollHeight <= c.clientHeight + 1 && [...c.querySelectorAll('button')].every(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().height >= 44); }); ok(box, `${g.n}: it fits the screen`);
    const q1 = await answer(p, false); ok(await gate.count() === 1 && await sent() === 0, `${g.n}: a wrong answer (${q1}) does not open sharing`);
    await answer(p, true); await p.waitForFunction(() => __s.length === 1); ok(await gate.count() === 0, `${g.n}: the right answer opens sharing`);
    await p.waitForTimeout(300); await press(); await gate.waitFor(); await gate.locator('button').nth(9).click(); await p.waitForTimeout(400); ok(await gate.count() === 0 && await sent() === 1, `${g.n}: Back returns to the game, nothing shared`);
    if (g.link) { await p.locator(g.link).first().evaluate(a => a.click()); await gate.waitFor(); ok((await p.evaluate(() => __w.length)) === 0, `${g.n}: a web link asks first`); await answer(p, true); await p.waitForFunction(() => __w.length === 1); ok(true, `${g.n}: then the link opens`); }
  } catch (e) { fails++; console.log(`FAIL ${g.n}: ${e.message.split('\n')[0]}`); await p.screenshot({ path: `${out}/${g.n}-x.jpg`, type: 'jpeg', quality: 50 }).catch(() => {}); }
  await ctx.close(); s.close();
}
if (only !== 'gate') { /* Tree Topper, Snow King: ring his crown three times. Both trees he is on. */
  const patch = h => h.replace('location.hash==="#debug"&&', 'window.__K={ring(){U.set(0,bi+5.6,0);kt.set(0,-1,0);ie=!1;xe=null},go(){B.cp=Ue.findIndex(q=>q.type==="stage");Qo(B.cp)},get r(){return Rt&&{hp:Rt.hp,melt:Rt.melt,alive:Rt.alive,vis:Rt.g.visible,balls:Rt.balls.map(b=>b.on?[b.v.x,b.v.z]:0)}},get st(){return De},level:be};location.hash==="#debug"&&').replace('Yi=i?1:', 'Yi=i?.6:');
  const s = await serve(path.resolve(repo, 'tree-topper/www'), patch);
  await Promise.all([12, 24].map(async level => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => { console.log('  king: page error ' + e.message); fails++; });
    const base = `http://127.0.0.1:${s.address().port}/index.html`;
    const save = l => ({ level: l, maxWon: 99, mw: { easy: 99, normal: 99, hard: 99 }, won1: true, wins: 9, cp: -1, got: [], time: 10, diff: 'easy', runDiff: 'easy', bests: {}, bank: 5, owned: ['classic'], outfit: 'classic', stats: {}, badges: [], fast: true, runs: {}, learned: 1 });
    try {
      await ctx.addInitScript(v => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('pedro-tree-topper-v1', JSON.stringify(v)); } }, save(level)); await p.goto(base); await p.waitForTimeout(6000);
      const L = await p.evaluate(() => __K.level); await p.locator('#play').click(); await p.waitForTimeout(800); await p.evaluate(() => { const b = document.querySelector('#tutorial-kit')?.shadowRoot?.querySelector('button.s'); b && b.click(); });
      await p.evaluate(() => __K.go()); await p.waitForTimeout(3500); ok(await p.locator('#bossChip').isVisible(), `tree ${L}: the Snow King is there, chip says "${await p.locator('#bossHp').textContent()}"`); await p.screenshot({ path: `${out}/king-${L}-1.jpg`, type: 'jpeg', quality: 55 });
      for (const want of [2, 1, 0]) { for (let i = 0; i < 25 && !await p.evaluate(w => __K.r.hp === w, want); i++) { await p.evaluate(() => __K.ring()); await p.waitForTimeout(1500); } if (!ok(await p.evaluate(w => __K.r.hp === w, want), `tree ${L}: ring ${3 - want} counts`)) throw new Error('no ring'); console.log(`  tree ${L}: ${await p.locator('#msg').textContent()}`); if (want === 2) await p.screenshot({ path: `${out}/king-${L}-2.jpg`, type: 'jpeg', quality: 55 }); }
      await p.waitForFunction(() => !__K.r.vis || !__K.r.alive); await p.screenshot({ path: `${out}/king-${L}-3.jpg`, type: 'jpeg', quality: 55 }); await p.waitForFunction(() => __K.st === 'won'); ok(true, `tree ${L}: three rings finish the tree`); await p.waitForTimeout(3500); await p.screenshot({ path: `${out}/king-${L}-4.jpg`, type: 'jpeg', quality: 55 });
    } catch (e) { fails++; console.log(`FAIL king ${level}: ${e.message.split('\n')[0]}`); await p.screenshot({ path: `${out}/king-x${level}.jpg`, type: 'jpeg', quality: 50 }).catch(() => {}); }
    await ctx.close();
  }));
  s.close();
}
await browser.close(); console.log(fails ? `RESULT ${fails} problem(s)` : 'RESULT all good'); process.exit(fails ? 1 : 0);
