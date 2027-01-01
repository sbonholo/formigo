// Plays and times the game on a real graphics chip, and takes the pictures. usage: node bench.mjs <old www> <new www> <out>
import http from 'http'; import fs from 'fs'; import path from 'path'; import { chromium, webkit } from 'playwright-core';
const [, , oldW, newW, out] = process.argv; fs.mkdirSync(out, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const serve = (root, port) => http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(port);
serve(oldW, 8201); serve(newW, 8202); const only = (process.env.ONLY || 'time,shots,play,webkit').split(',');
const open = async (b, port, o = {}) => { const c = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.d || 3, hasTouch: o.touch !== false, isMobile: o.touch !== false }), p = await c.newPage(); p.on('pageerror', (e) => console.log('ERROR', port, e.message)); p.on('console', (m) => { if (/error|warn/.test(m.type()) && !/404/.test(m.text())) console.log(m.type(), port, m.text().slice(0, 500)); }); const a = Date.now(); await p.goto(`http://localhost:${port}/${o.q ?? '?test'}`); await p.waitForFunction(() => !document.getElementById('loading'), null, { timeout: 90000 }); if (o.say) console.log(o.say, 'loaded in', Date.now() - a, 'ms'); return [p, c]; };
const args = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'];
if (only.includes('time')) {
  const b = await chromium.launch({ channel: 'chrome', args: [...args, '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
  for (const [v, port, qs] of [['old', 8201, [0]], ['new', 8202, [0, 1, 2, 3]]]) {
    const [p, c] = await open(b, port, { say: v });
    for (const map of ['city', 'beach', 'ocean']) for (const q of qs) for (const L of [1, 5, 10]) {
      const r = await p.evaluate(async ([map, q, L]) => { const T = window.T; T.load(map); T.play(); T.setQual?.(q); T.setL(L); for (let i = 0; i < 20; i++) await new Promise(requestAnimationFrame); let n = 0; const a = performance.now(); while (performance.now() - a < 1200) { await new Promise(requestAnimationFrame); n++; } return +((performance.now() - a) / n).toFixed(2); }, [map, q, L]);
      console.log(`TIME ${v} ${map} q${q} size${L} ${r} ms`);
    }
    if (v === 'new') console.log('GPU', await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }));
    await c.close();
  }
  await b.close();
}
if (only.includes('shots')) {
  const b = await chromium.launch({ channel: 'chrome', args });
  await Promise.all([['old', 8201], ['new', 8202]].map(async ([v, port]) => {
    const [p, c] = await open(b, port), shot = async (n, ms = 900) => { await p.waitForTimeout(ms); await p.screenshot({ type: 'jpeg', quality: 86, path: `${out}/${v}-${n}.jpg` }); };
    for (const map of ['city', 'beach', 'ocean']) {
      await p.evaluate((m) => { T.load(m); T.setQual?.(1); T.toMenu(); }, map); await shot(map + '-0');
      await p.evaluate(() => { T.play(); T.setQual?.(1); }); await shot(map + '-1', 3000);
      for (const L of [4, 7, 10]) { await p.evaluate((L) => T.setL(L), L); await shot(`${map}-${L}`, 2600); }
      if (map === 'city') { await p.evaluate(() => T.pause()); await shot('pause', 300); await p.evaluate(() => { T.resume(); T.auto(170); }); await shot('end', 3500); }
    }
    await c.close();
  }));
  for (const [n, w, h] of [['side', 844, 390], ['desk', 1280, 800], ['tab', 820, 1180]]) { const [p, c] = await open(b, 8202, { w, h, d: 2 }); await p.evaluate(() => { T.load('city'); T.setQual(1); T.toMenu(); }); await p.waitForTimeout(700); await p.screenshot({ type: 'jpeg', quality: 80, path: `${out}/${n}-menu.jpg` }); await p.evaluate(() => { T.play(); T.setL(5); }); await p.waitForTimeout(2600); await p.screenshot({ type: 'jpeg', quality: 80, path: `${out}/${n}-play.jpg` }); await c.close(); }
  await b.close();
}
if (only.includes('play')) { // like a player: no test door, real taps and drags
  const b = await chromium.launch({ channel: 'chrome', args }), [p, c] = await open(b, 8202, { q: '', say: 'as a player' }), cdp = await c.newCDPSession(p), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  await p.tap('#play'); await p.waitForTimeout(600); await T('touchStart', [{ x: 195, y: 560 }]); for (let i = 0; i < 24; i++) { const a = i * 0.7; await T('touchMove', [{ x: 195 + Math.cos(a) * 60, y: 560 + Math.sin(a) * 60 }]); await p.waitForTimeout(600); } await T('touchEnd', []); await p.tap('#zap'); await p.waitForTimeout(250); await p.screenshot({ type: 'jpeg', quality: 86, path: `${out}/player-gust.jpg` });
  console.log('PLAYER', await p.evaluate(() => [document.getElementById('lv').textContent, document.getElementById('pct').textContent, document.getElementById('wind').innerText.replace(/\s+/g, ' ')].join(' | '))); await b.close();
}
if (only.includes('webkit')) {
  const b = await webkit.launch(), [p, c] = await open(b, 8202, { say: 'Safari engine' }); for (const map of ['city', 'beach', 'ocean']) { await p.evaluate((m) => { T.load(m); T.play(); T.setL(6); }, map); await p.waitForTimeout(2500); await p.screenshot({ type: 'jpeg', quality: 80, path: `${out}/safari-${map}.jpg` }); }
  await b.close();
}
process.exit(0);
