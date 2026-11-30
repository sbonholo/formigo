// Regenerates www/tex/*.png from the procedural texture code in www/index.html.
// The game ships these PNGs so a phone does not spend boot time drawing them; if a file is
// missing the page simply generates the texture itself. Needs Playwright with Chromium.
// Usage (from moatwarden/): node tools/bake-textures.cjs
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const WWW = path.join(__dirname, '..', 'www');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(WWW, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(WWW)) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
  });
  await new Promise(res => srv.listen(0, '127.0.0.1', res));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${srv.address().port}/index.html?debug=1&bake=1`);
  await page.waitForFunction(() => typeof window.__bake === 'function', null, { timeout: 120000 });
  const out = await page.evaluate(() => window.__bake());
  fs.mkdirSync(path.join(WWW, 'tex'), { recursive: true });
  for (const [k, url] of Object.entries(out)) fs.writeFileSync(path.join(WWW, 'tex', k + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  console.log(Object.keys(out).length, 'textures written to www/tex');
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
