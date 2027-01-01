// The joined game in Safari's engine: loads twice, races, times loading and drawing, takes pictures: node webkit.mjs <www> <out>
import http from 'http'; import fs from 'fs'; import path from 'path'; import { webkit } from 'playwright-core';
const [,, www, out] = process.argv; fs.mkdirSync(out, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
http.createServer((q, r) => { let p = path.join(www, q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(8301);
const b = await webkit.launch();
for (const [name, w, h, d] of [['phone', 852, 393, 3], ['tablet', 1180, 820, 2]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, hasTouch: true, isMobile: true }), p = await c.newPage();
  p.on('pageerror', (e) => console.log('ERROR', name, e.message)); p.on('console', (m) => { if (/error|warn/.test(m.type())) console.log(m.type(), name, m.text().slice(0, 200)); });
  for (const t of [1, 2]) {
    const a = Date.now(); await p.goto('http://localhost:8301/?autopilot'); await p.waitForFunction('window.__zgBooted && window.__zg', null, { timeout: 120000 }); console.log(name, 'load', t, Date.now() - a, 'ms');
  }
  await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/webkit-${name}-menu.png` });
  await p.evaluate(() => { localStorage.setItem('zgr.tutorial', '1'); __zg.startRace('race'); });
  const fps = await p.evaluate(() => new Promise((r) => { let n = 0; const a = performance.now(); const f = () => { n++; const t = performance.now() - a; if (t > 12000) r({ fps: +(n / t * 1000).toFixed(1), quality: __zg.save.settings.quality, scale: __zg.perf.scale, gpu: (() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); })(), parallel: !!document.createElement('canvas').getContext('webgl2').getExtension('KHR_parallel_shader_compile') }); else requestAnimationFrame(f); }; f(); }));
  console.log(name, JSON.stringify(fps)); await p.screenshot({ path: `${out}/webkit-${name}-race.png` }); await c.close();
}
await b.close(); process.exit(0);
