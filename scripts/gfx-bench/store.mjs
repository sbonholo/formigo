// Store pictures of Zero Gravity Racing, straight from the game: node store.mjs <www> <out>
import http from 'http'; import fs from 'fs'; import path from 'path'; import { chromium } from 'playwright-core';
const [,, www, out] = process.argv; fs.mkdirSync(out, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
http.createServer((q, r) => { let p = path.join(www, q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(8300);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
// picture, track, ship, paint, engine, second of the race
const SHOTS = [[1, 'highway', 0, 3, 0, 21], [2, 'ring', 3, 5, 0, 12.5], [4, 'ring', 2, 1, 0, 20], [5, 'storm', 4, 2, 0, 15], [6, 'blackhole', 1, 0, 3, 12.5], ['4b', 'ring', 0, 3, 1, 56], ['4c', 'ring', 2, 1, 0, 24], ['1b', 'highway', 0, 3, 0, 20], ['6b', 'nebula', 2, 2, 2, 15.8], ['5b', 'storm', 4, 2, 0, 24], ['2b', 'ring', 3, 5, 0, 9], ['5c', 'storm', 4, 2, 0, 31], ['6c', 'blackhole', 1, 0, 3, 24], [3, 'blackhole', 1, 0, 0, 'ship']];
for (const [name, w, h, d] of [['iphone69', 956, 440, 3], ['ipad13', 1376, 1032, 2], ['play', 960, 540, 2]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.addInitScript(() => { localStorage.setItem('zgr.tutorial', '1'); localStorage.setItem('pedro.zero-gravity-racing.v1', JSON.stringify({ settings: { track: 'blackhole', quality: 'high', difficulty: 'easy' }, stats: { races: 9, wins: 6, podiums: 8 }, garage: { coins: 300, parts: [1, 1, 1, 1, 0] } })); });
  await p.goto('http://localhost:8300/?q=high&autopilot'); await p.waitForFunction('window.__zg', null, { timeout: 60000 });
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; document.getElementById('flash').style.display = 'none'; });
  for (const s of SHOTS) {
    await p.evaluate(([, t, ds, pt, en, s]) => { const z = __zg; if (z.td.id !== t) z.loadTrack(t); z.save.settings.track = t; Object.assign(z.save.look, { design: ds, paint: pt, engine: en }); z.ships[0].setLook(z.save.look);
      for (const i of ['msg', 'count']) document.getElementById(i).style.visibility = 'hidden';
      if (s === 'ship') { z.toMenu(); z.hud.open('ship'); z.garage.setLook(z.save.look, 'design'); for (let k = 0; k < 40; k++) z.garage.update(.05, z.scene().environment, innerWidth, innerHeight); } else { z.startRace('race'); z.step(s, 1 / 60); }
      z.render(); }, s);
    await p.waitForTimeout(150); await p.screenshot({ path: `${out}/${name}-${s[0]}.jpg`, type: 'jpeg', quality: 92, timeout: 30000 }); console.log(name, s[0]);
  }
  await c.close();
}
await b.close(); process.exit(0);
// saved to the zgr-shots branch
