// Measures how long each game takes to draw a picture on a real graphics chip, before and after the advanced graphics.
// usage: node run.mjs <folder of today's games> <folder of the new ones> <out>
import http from 'http'; import fs from 'fs'; import path from 'path'; import { chromium } from 'playwright-core';
const [,, oldDir, newDir, out] = process.argv; fs.mkdirSync(out, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = (root, port) => http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p += '/index.html'; if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(port);
serve(oldDir, 8201); serve(newDir, 8202);
const { cases } = await import(path.resolve(path.dirname(process.argv[1]), 'cases.mjs'));
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const rows = [];
for (const c of cases) for (const [name, port] of [['before', 8201], ['after', 8202]]) {
  const x = await b.newContext({ viewport: { width: c.w || 844, height: c.h || 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }), p = await x.newPage(); if (c.ls) await x.addInitScript((o) => { for (const k in o) localStorage.setItem(k, o[k]); }, c.ls);
  p.on('pageerror', (e) => console.log('ERROR', c.name, name, e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', c.name, name, m.text().slice(0, 600)); });
  try {
    await p.goto(`http://localhost:${port}/${c.path}`); await p.waitForFunction(c.ready, null, { timeout: 60000 });
    if (c.settle) { await p.waitForTimeout(3000); for (const q of c.press || []) { const e = p.locator(q); if (await e.isVisible().catch(() => false)) { await e.click({ timeout: 4000, force: true }).catch(() => {}); break; } } await p.waitForTimeout(c.settle); }
    const r = await p.evaluate(c.run); rows.push({ game: c.name, version: name, ...r }); console.log(JSON.stringify(rows.at(-1)));
    if (c.shot !== false) await p.screenshot({ type: 'jpeg', quality: 85, path: `${out}/${c.name}-${name}.jpg`, timeout: 15000 });
  } catch (e) { console.log('FAIL', c.name, name, e.message.slice(0, 300)); }
  await x.close();
}
// Small copies in the log: one line per picture, so they can be looked at without the artifact.
if (process.env.PREVIEW) { const x = await b.newContext({ viewport: { width: 800, height: 400 } }), p = await x.newPage(); for (const f of fs.readdirSync(out).filter((n) => n.endsWith('.jpg'))) { const u = 'data:image/jpeg;base64,' + fs.readFileSync(`${out}/${f}`).toString('base64'); const small = await p.evaluate(async (s) => { const i = new Image(); i.src = s; await i.decode(); const k = 560 / Math.max(i.width, i.height), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.7).split(',')[1]; }, u); console.log(`PREVIEW ${f} ${small}`); } }
fs.writeFileSync(`${out}/results.json`, JSON.stringify(rows, null, 1)); await b.close(); process.exit(0);
