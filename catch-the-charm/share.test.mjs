/* The Share buttons of Catch the Charm in a real Chrome: they fit every screen, a grown-up answers first, and a cleared
   level sends its picture. Run by the "Tutorial test" workflow: test = catch-the-charm/share.test.mjs. Nothing is published. */
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(path.resolve(process.argv[1]))('playwright'), out = path.resolve(process.argv[4]), root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'www');
fs.mkdirSync(out, { recursive: true }); let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; return c; };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } let b = fs.readFileSync(f);
  if (f.endsWith('index.html')) { b = b.toString(); const n = b.length; b = b.replace('Yf();$r();', 'window.__win=()=>{Nn.forEach(n=>{n.got=!0});is=Nn.length;Vf();Hf(!0)};window.__lose=()=>Hf(!1);Yf();$r();'); if (b.length === n) ok(false, 'test hook not placed'); b = b.replace('oi.render(Me,bn)', '(window.__f=(window.__f||0)+1)%15||oi.render(Me,bn)'); }
  r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[path.extname(f)] || 'application/octet-stream' }); r.end(b); }).listen(0);
await new Promise(r => srv.once('listening', r));
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const box = (p, sel) => p.evaluate(sel => { const vis = e => e.getClientRects().length > 0, b = document.querySelector(sel); if (!b || !vis(b)) return { shown: false }; const r = b.getBoundingClientRect(), scr = b.closest('.screen'), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  const others = [...scr.querySelectorAll('button,.coins')].filter(e => e !== b && vis(e)), over = others.filter(e => { const q = e.getBoundingClientRect(); return q.left < r.right - 1 && q.right > r.left + 1 && q.top < r.bottom - 1 && q.bottom > r.top + 1; }).map(e => e.id || e.className);
  const all = [b, ...others].map(e => e.getBoundingClientRect()), inside = all.every(q => q.left >= -1 && q.top >= -1 && q.right <= innerWidth + 1 && q.bottom <= innerHeight + 1), cut = [b, ...others].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.id || e.className);
  return { shown: true, h: r.height, w: r.width, over, inside, cut, hit: b === hit || b.contains(hit) }; }, sel);
const fit = async (p, sel, n) => { const b = await box(p, sel); ok(b.shown && b.hit && b.inside && b.h >= 44 && b.w >= 44 && !b.over.length && !b.cut.length, `${n} fits ${JSON.stringify(b)}`); };
const answer = async (p, right) => { const [a, b] = (await p.locator('.sharekit-gate [data-sum]').textContent()).match(/\d+/g).map(Number), L = String(a * b).length, v = right ? String(a * b) : a * b === 11 ? '12' : '1'.repeat(L); for (const d of v) await p.locator('.sharekit-gate button', { hasText: new RegExp(`^${d}$`) }).click(); };
const SAVE = { coins: 12345, level: 4, best: 4, owned: [], eq: {}, found: { heart: 5 }, stars: { 1: 3, 2: 2, 3: 1 }, mute: true, v: 3 };
async function run(name, w, h, save) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, locale: 'en-US' });
  await ctx.addInitScript(s => { window.__s = []; window.__w = []; navigator.canShare = () => true; window.open = u => { __w.push(u); return null; }; navigator.share = async d => { const f = d.files && d.files[0]; __s.push({ text: d.text, url: d.url, pic: f ? await new Promise(r => { const q = new FileReader(); q.onload = () => r(q.result.split(',')[1]); q.readAsDataURL(f); }) : '' }); }; localStorage.setItem('tutorial-kit-seen', '1'); if (s) localStorage.setItem('catch-the-charm-v1', JSON.stringify(s)); }, save);
  const p = await ctx.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => ok(false, `${name}: page error ${e.message}`)); p.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) console.log('  console', name, m.text().slice(0, 200)); });
  const shot = n => p.screenshot({ path: path.join(out, `${name}-${n}.jpg`), type: 'jpeg', quality: 55, timeout: 60000 }).catch(e => console.log('  no picture', n, e.message.split('\n')[0])), gate = p.locator('.sharekit-gate'), sent = () => p.evaluate(() => __s.length);
  try {
    await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' }); await p.waitForTimeout(5000);
    await fit(p, '#sharebtn', `${name}: first screen button`); await shot('1-first-screen');
    await p.locator('#sharebtn').tap(); await gate.waitFor(); ok(await sent() === 0, `${name}: a grown-up is asked first`); await shot('2-grown-up');
    await answer(p, false); ok(await gate.count() === 1 && await sent() === 0, `${name}: a wrong answer opens nothing`);
    ok(await p.evaluate(() => charmBack()) === true, `${name}: Android Back is handled`); await p.waitForTimeout(300); ok(await gate.count() === 0 && await sent() === 0 && await p.locator('#title').isVisible(), `${name}: Back closes the question, the game stays`);
    await p.locator('#sharebtn').tap(); await gate.waitFor(); await answer(p, true); await p.waitForFunction(() => __s.length === 1);
    const a = await p.evaluate(() => __s[0]); ok(/Catch the Charm/.test(a.text) && /get\/catch-the-charm\/$/.test(a.url) && !a.pic, `${name}: the right answer shares the game: ${a.text} ${a.url}`);
    await p.locator('#bookbtn').tap(); await p.locator('#privacy').tap(); await gate.waitFor(); ok(await p.evaluate(() => __w.length) === 0, `${name}: the privacy page asks a grown-up too`); await answer(p, true); await p.waitForFunction(() => __w.length === 1); await p.locator('#bookx').tap();
    await p.locator('#playbtn').tap(); await p.waitForTimeout(1500); await p.evaluate(() => __win()); await p.locator('#end').waitFor(); await p.waitForTimeout(500);
    await fit(p, '#sharewin', `${name}: cleared level button`); await shot('3-cleared');
    await p.locator('#sharewin').tap(); await gate.waitFor(); await answer(p, true); await p.waitForFunction(() => __s.length === 2);
    const b = await p.evaluate(() => __s[1]); ok(b.pic.length > 20000 && /level \d+ .*golden spoon/.test(b.text), `${name}: the picture goes along: ${b.text}`); fs.writeFileSync(path.join(out, `${name}-card.png`), Buffer.from(b.pic, 'base64'));
    if (name === 'phone') { const j = await ctx.newPage(); await j.setViewportSize({ width: 540, height: 675 }); await j.setContent(`<body style="margin:0"><img style="width:540px" src="data:image/png;base64,${b.pic}">`); await j.waitForTimeout(500); await j.screenshot({ path: path.join(out, 'card.jpg'), type: 'jpeg', quality: 70 }); await j.close(); }
    await p.locator('#go').tap(); await p.waitForTimeout(1500); await p.evaluate(() => __lose()); await p.locator('#end').waitFor(); await p.waitForTimeout(400); ok(!(await box(p, '#sharewin')).shown && await p.locator('#home').isVisible(), `${name}: a lost level has no Share button`); if (name === 'phone') await shot('4-lost');
  } catch (e) { ok(false, `${name}: ${e.message.split('\n').slice(0, 2).join(' ')}`); await shot('x-error'); }
  await ctx.close();
}
await run('phone', 390, 844, SAVE); await run('new-player', 360, 640, null); await run('sideways', 844, 390, SAVE); await run('small-sideways', 640, 360, SAVE); await run('tablet', 1180, 820, SAVE);
await browser.close(); srv.close(); console.log(fails ? `RESULT share: ${fails} problem(s)` : 'RESULT share: all good'); process.exit(fails ? 1 : 0);
