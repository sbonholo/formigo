// Plays a game's first-play tutorial in a real browser, with touch, and saves a picture of every step. Runs in GitHub Actions.
//   node run.mjs <repo folder> <test file inside it> <out folder>
// The test file (tutorial.test.mjs) exports default:
//   { name, root, url='index.html', orient: 'portrait' | 'landscape' | 'both',
//     start(page, t)            from page load to the point where the tutorial shows (tap Play, for example)
//     steps: [fn(page, t)...]   what a player does in each step. Leave out for picture cards: the button is tapped.
//     saves: {localStorageKey: value}   a returning player's save. The tutorial must not show for them.
//     startReturning(page, t)   same as start, for the returning player (default: start)
//     after(page, t)            checks right after the tutorial (the game runs, for example)
//     replay(page, t)           opens it again from the help button (optional)
//     patch: {'index.html': s => s}   changes only the copy served to the test (to let it read the game's state)
//     wait: ms to wait for things (default 20000), settle: ms after load (default 1500), args: extra browser flags }
// t: { shot(name), log(msg), ok(cond, msg), tap(x, y), drag(x1, y1, x2, y2, ms), key(k, ms) }
import { chromium } from 'playwright'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [repo, file, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const test = (await import(pathToFileURL(path.resolve(repo, file)))).default;
const root = path.resolve(repo, test.root || '.'), W = test.wait || 20000; let fails = 0;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(root)) { r.writeHead(403); return r.end(); } if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); const pt = test.patch && test.patch[path.relative(root, f)]; if (pt) return r.end(pt(fs.readFileSync(f, 'utf8'))); fs.createReadStream(f).pipe(r); }).listen(0);
await new Promise(r => srv.once('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/${test.url || 'index.html'}`;
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...(test.args || [])] });
const P = test.orient !== 'landscape', SIZES = { phone: P ? [390, 844] : [844, 390], small: P ? [360, 640] : [640, 360], tablet: P ? [820, 1180] : [1180, 820], desktop: [1280, 800] };
if (test.orient === 'both') { SIZES.sideways = [844, 390]; }
async function open(size, name, saves) {
  const [w, h] = SIZES[size], touch = size !== 'desktop';
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1, locale: test.locale || 'en-US' });
  if (saves) await ctx.addInitScript(s => { if (!localStorage.getItem('__seeded')) { localStorage.setItem('__seeded', '1'); for (const k in s) localStorage.setItem(k, typeof s[k] === 'string' ? s[k] : JSON.stringify(s[k])); } }, saves);
  const page = await ctx.newPage(); page.setDefaultTimeout(W);
  page.on('pageerror', e => { fails++; console.log(`FAIL ${name}: page error ${e.message}`); }); page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) console.log(`  console ${name}: ${m.text().slice(0, 200)}`); });
  const cdp = await ctx.newCDPSession(page), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const t = {
    size, log: m => console.log(`  ${name}: ${m}`), ok: (c, m) => { console.log(`${c ? 'PASS' : 'FAIL'} ${name}: ${m}`); if (!c) fails++; return c; },
    shot: async n => { try { await page.screenshot({ path: path.join(out, `${name}-${n}.jpg`), type: 'jpeg', quality: 50, timeout: 40000 }); } catch (e) { console.log(`  no picture ${name}-${n}: ${e.message.split('\n')[0]}`); } },
    tap: async (x, y) => { if (!touch) return page.mouse.click(x, y); await T('touchStart', [{ x, y }]); await page.waitForTimeout(60); await T('touchEnd', []); },
    drag: async (x1, y1, x2, y2, ms = 600, hold = 0) => { if (!touch) { await page.mouse.move(x1, y1); await page.mouse.down(); await page.mouse.move(x2, y2, { steps: 12 }); await page.waitForTimeout(hold); return page.mouse.up(); }
      await T('touchStart', [{ x: x1, y: y1 }]); for (let i = 1; i <= 12; i++) { await T('touchMove', [{ x: x1 + (x2 - x1) * i / 12, y: y1 + (y2 - y1) * i / 12 }]); await page.waitForTimeout(ms / 12); } await page.waitForTimeout(hold); await T('touchEnd', []); },
    key: async (k, ms = 80) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); }
  };
  await page.goto(base, { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(test.settle || 1500);
  return { ctx, page, t };
}
const K = (page, f) => page.evaluate(f), step = p => K(p, () => window.TutorialKit ? TutorialKit.step() : -1), active = p => K(p, () => !!window.TutorialKit && TutorialKit.active());
const visible = p => K(p, () => { const v = document.querySelector('#tutorial-kit')?.shadowRoot?.querySelector('.v'); return !!v && getComputedStyle(v).visibility === 'visible'; });
async function until(p, f, ms = W) { const a = Date.now(); while (Date.now() - a < ms) { if (await f()) return true; await p.waitForTimeout(150); } return false; }
async function fits(p, t, n) { const r = await K(p, () => { const s = document.querySelector('#tutorial-kit').shadowRoot, b = s.querySelector('.b'), c = b.getBoundingClientRect(); return { x: c.left, y: c.top, r: c.right, b: c.bottom, W: innerWidth, H: innerHeight, scroll: b.scrollHeight - b.clientHeight, small: [...s.querySelectorAll('button')].filter(q => getComputedStyle(q).visibility === 'visible').some(q => q.getBoundingClientRect().height < 44), cut: [...s.querySelectorAll('h2,p,button')].some(q => q.scrollWidth > q.clientWidth + 1) }; });
  t.ok(r.x >= 0 && r.y >= 0 && r.r <= r.W + 1 && r.b <= r.H + 1 && r.scroll <= 1 && !r.small && !r.cut, `step ${n} fits the screen${r.scroll > 1 ? ' (needs scrolling)' : ''}${r.small ? ' (button too small)' : ''}${r.cut ? ' (text cut)' : ''}`); }
const tapBtn = (p, c) => p.locator(`#tutorial-kit button.${c}`).first().click({ timeout: W });
async function walk(size, full) {
  const { ctx, page, t } = await open(size, size);
  try {
    await t.shot('0-first-screen'); await test.start(page, t);
    if (!t.ok(await until(page, () => visible(page)), 'a new player sees the tutorial')) { await t.shot('x-missing'); return; }
    for (let i = 1; i <= 4; i++) {
      if (!(await active(page))) break;
      if (!t.ok(i <= 3, 'three steps at most')) break;
      if (!t.ok(await until(page, () => visible(page), W * 2), `step ${i} shows`)) break;
      await page.waitForTimeout(450); await fits(page, t, i); await t.shot(`${i}-step`);
      if (!full && i === 1 && !test.walkAll) return;
      const act = test.steps && test.steps[i - 1]; if (act) await act(page, t); else await tapBtn(page, 'n');
      if (!t.ok(await until(page, async () => (await step(page)) !== i, W), `step ${i} moves on ${act ? 'when the player does it' : 'with the button'}`)) { await t.shot(`x-stuck-${i}`); return; }
      await page.waitForTimeout(300);
    }
    t.ok(!(await active(page)), 'the tutorial ends'); await page.waitForTimeout(600); await t.shot('4-after');
    if (test.after) await test.after(page, t);
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(test.settle || 1500); await (test.startReturning || test.start)(page, t); await page.waitForTimeout(2500);
    t.ok(!(await active(page)), 'it does not come back on the next visit');
    if (test.replay) { await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(test.settle || 1500); await test.replay(page, t); t.ok(await until(page, () => visible(page)), 'it opens again from the help button'); await t.shot('6-replay'); }
  } catch (e) { fails++; console.log(`FAIL ${size}: ${e.message.split('\n').slice(0, 3).join(' | ')}`); await t.shot('x-error'); } finally { await ctx.close(); }
}
async function skip() { const { ctx, page, t } = await open('phone', 'skip'); try { await test.start(page, t); await until(page, () => visible(page)); await page.waitForTimeout(400); await tapBtn(page, 's'); await page.waitForTimeout(600); t.ok(!(await active(page)), 'Skip closes it at once'); await t.shot('after'); if (test.after) await test.after(page, t); } catch (e) { fails++; console.log(`FAIL skip: ${e.message.split('\n')[0]}`); } finally { await ctx.close(); } }
async function returning() { if (!test.saves) return console.log('NOTE no returning-player save given'); const { ctx, page, t } = await open('phone', 'returning', test.saves); try { await (test.startReturning || test.start)(page, t); await page.waitForTimeout(3000); t.ok(!(await active(page)), 'a returning player never sees it'); await t.shot('game'); } catch (e) { fails++; console.log(`FAIL returning: ${e.message.split('\n')[0]}`); } finally { await ctx.close(); } }
console.log(`== ${test.name}`);
await Promise.all([walk('phone', true), skip(), returning()]); await Promise.all(Object.keys(SIZES).filter(s => s !== 'phone').map(s => walk(s, false)));
await browser.close(); srv.close(); console.log(fails ? `RESULT ${test.name}: ${fails} problem(s)` : `RESULT ${test.name}: all good`); process.exit(fails ? 1 : 0);
