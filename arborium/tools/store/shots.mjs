// Store screenshots for Arborium, made from the real app.
// Runs on a GitHub runner (needs the map tiles and OpenStreetMap services online):
//   1. downloads the CC0 / public-domain photos of the recorded trees in trees.json from Wikimedia Commons,
//   2. serves arborium/www, registers those trees through the app's own
//      mint function, and captures six screens per device (iPhone 6.9", iPad 13"),
//   3. composes captioned store images and the Google Play icon and feature graphic.
// Output: fastlane/screenshots/en-US (Apple) and fastlane/play/en-US/images (Google).
// Usage (from arborium/): node tools/store/shots.mjs
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { mkdirSync, writeFileSync, readFileSync, existsSync, cpSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, extname } from 'node:path';

const ROOT = process.cwd();
const TMP = join(ROOT, '.shots');
const SITE = join(TMP, 'site');
const RAW = join(TMP, 'raw');
const APPLE = join(ROOT, 'fastlane/screenshots/en-US');
const PLAY = join(ROOT, 'fastlane/play/en-US/images');
const UA = 'ArboriumStoreShots/1.0 (info@arborium.app)';

// The grove: five real trees with their own recorded place, species and size, and a free photo of each (trees.json).
// S's rule: nothing made up in Arborium. Add a tree only with a public record of it.
const GROVE = JSON.parse(readFileSync(join(ROOT, 'tools/store/trees.json'), 'utf8'));
const HOME = GROVE[0]; // the map and the camera pictures are taken where the first tree stands

const DEVICES = [
  { key: 'iphone69', vw: 440, vh: 956, dpr: 3, out: [1320, 2868] },
  { key: 'ipad13', vw: 1032, vh: 1376, dpr: 2, out: [2064, 2752] },
];

const CAPTIONS = [
  ['Every tree is a treasure', 'Find the mapped trees around you'],
  ['Register real trees', 'Photograph a tree and give its species, trunk and height'],
  ['A card for every tree', 'Turn it over to meet its spirit tree'],
  ['Grow your grove', 'Every size, age and carbon figure is an estimate'],
  ['Gather Leaves', 'One for each kilogram of CO₂ your trees are estimated to capture'],
  ['Snap it, lock it, keep it', 'Photograph the tree and lock where it stands'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The photo of that very tree, checked again for its license before use.
async function commonsPhoto(t) {
  const url = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', titles: `File:${t.file}`, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '1440' });
  const j = await (await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } })).json();
  const ii = Object.values(j.query?.pages ?? {})[0]?.imageinfo?.[0], lic = ii?.extmetadata?.LicenseShortName?.value ?? '';
  if (!/^(cc0|public domain)/i.test(lic)) throw new Error(`${t.file}: license is "${lic}"`);
  const r = await fetch(ii.thumburl || ii.url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`${t.file}: HTTP ${r.status}`);
  console.log(`photo ${t.file} (${lic})`);
  return Buffer.from(await r.arrayBuffer());
}

function serve(dir, port) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
  return new Promise((res) => {
    const s = createServer((req, rsp) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = join(dir, p);
      if (!f.startsWith(dir) || !existsSync(f)) { rsp.writeHead(404); rsp.end(); return; }
      rsp.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' });
      rsp.end(readFileSync(f));
    }).listen(port, () => res(s));
  });
}

// Registers the trees through the app's own function. Nothing is back-dated, so the dates and Leaves are the real ones of the run.
async function seed(page) {
  await page.evaluate(async (grove) => {
    const g = await import('/js/game.js');
    for (const t of [...grove].reverse()) {
      const blob = await (await fetch(`/demo/${t.id}.jpg`)).blob();
      const bmp = await createImageBitmap(blob);
      const draw = (w) => { const c = document.createElement('canvas'); const s = w / Math.max(bmp.width, bmp.height); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); return c; };
      const photo = await new Promise((r) => draw(1440).toBlob(r, 'image/jpeg', 0.86));
      // osmId: the position comes from a record, so the card shows no phone accuracy
      await g.mint({ speciesId: t.speciesId, common: t.common, sci: t.sci, lat: t.lat, lng: t.lng, accuracy: 0, osmId: t.wikidata, place: t.place, idSource: 'steward', dbh: t.dbh, height: t.height, dbhFrom: 'steward', heightFrom: 'steward', photoHash: await g.sha256Hex(photo), thumb: draw(420).toDataURL('image/jpeg', 0.8), photo });
    }
  }, GROVE);
}

async function raw(browser, dev, base, y4m) {
  const ctx = await browser.newContext({
    viewport: { width: dev.vw, height: dev.vh }, deviceScaleFactor: dev.dpr, isMobile: dev.key !== 'ipad13', hasTouch: true,
    geolocation: { latitude: HOME.lat, longitude: HOME.lng, accuracy: 5 }, permissions: ['geolocation', 'camera'],
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`[${dev.key}] page error: ${e.message}`));
  const shot = async (n) => { await page.screenshot({ path: join(RAW, `${dev.key}-${n}.png`) }); console.log(`raw ${dev.key}-${n}`); };
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForSelector('#onboard:not([hidden])', { timeout: 20000 });
  await page.evaluate(() => { document.querySelector('.slides').scrollLeft = 1e5; });
  await sleep(700);
  await page.fill('#steward-name', 'Arborium');
  await page.click('#onboard button');
  await sleep(1500);
  await seed(page);
  await page.reload({ waitUntil: 'load' });
  await sleep(4500);
  let mapped = 0;
  page.on('response', async (r) => { if (/overpass/.test(r.url()) && r.ok()) mapped += (await r.json().catch(() => null))?.elements?.length ?? 0; });
  for (let i = 0; i < 8 && !mapped; i++) { // fly in, tiles, mapped trees; asked again when the public map service is busy
    await page.click('#locate');
    await sleep(9000);
    if (!mapped) { await page.mouse.move(dev.vw / 2, dev.vh / 2); await page.mouse.wheel(0, i % 2 ? -60 : 60); await sleep(7000); }
  }
  console.log(`[${dev.key}] ${mapped} mapped trees`);
  if (!mapped) throw new Error('the map service gave no trees');
  await sleep(2500);
  await shot(1);
  // tree card, front and back
  await page.click('#nav [data-go="grove"]');
  await sleep(1200);
  await page.click('[data-tree]');
  await sleep(1500);
  await shot(2);
  await page.click('#sheet [data-card]');
  await sleep(1800);
  await shot(3);
  await page.click('#sheet .sheet-close');
  await sleep(800);
  await shot(4);
  await page.click('#nav [data-go="wallet"]');
  await sleep(1500);
  await shot(5);
  await page.click('#nav [data-go="map"]');
  await sleep(800);
  await page.click('#capture-btn');
  await sleep(6000);
  await shot(6);
  await ctx.close();
}

// Said on every picture, so nobody takes the demonstration for a player's own find.
const NOTE = 'Real trees. Places and sizes: Wikidata. Photos: Wikimedia Commons, CC0 or public domain.';
// The title fonts travel inside the page: loaded by address, the browser refuses them and falls back to a plain serif.
const font = (n) => `data:font/woff2;base64,${readFileSync(join(ROOT, `www/fonts/${n}.woff2`)).toString('base64')}`;
const fontsReady = async (page) => { const bad = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status !== 'loaded').map((f) => f.family); }); if (bad.length) throw new Error(`fonts not loaded: ${bad}`); };
function composeHTML(img, [w, h], [title, sub]) {
  const pad = Math.round(w * 0.07);
  const capH = Math.round(h * 0.17);
  return `<!doctype html><html><head><style>
  @font-face{font-family:Fraunces;src:url(${font('fraunces')})}@font-face{font-family:Manrope;src:url(${font('manrope')})}
  html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden}
  body{background:radial-gradient(120% 70% at 50% 0%,#14553c 0%,#082219 45%,#030b08 100%);font-family:Manrope,sans-serif;color:#e8f5ee}
  .cap{height:${capH}px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;text-align:center;padding:0 ${pad}px;box-sizing:border-box}
  h1{font:500 ${Math.round(w * 0.075)}px/1.05 Fraunces,serif;margin:0;color:#d8ffe8;letter-spacing:-.01em}
  p{margin:${Math.round(w * 0.016)}px 0 0;font-size:${Math.round(w * 0.034)}px;line-height:1.3;color:#93b9a7}
  .shot{position:absolute;left:50%;top:${capH + Math.round(h * 0.03)}px;transform:translateX(-50%);height:${h - capH - Math.round(h * 0.03) - pad}px;border-radius:${Math.round(w * 0.05)}px;box-shadow:0 0 0 ${Math.max(2, Math.round(w * 0.004))}px rgba(125,255,185,.35),0 ${Math.round(w * 0.03)}px ${Math.round(w * 0.09)}px rgba(0,0,0,.6)}
    .note{position:absolute;left:0;right:0;bottom:${Math.round(pad * 0.34)}px;margin:0;text-align:center;font-size:${Math.round(w * 0.02)}px}
  </style></head><body><div class="cap"><h1>${title}</h1><p>${sub}</p></div><img class="shot" src="${img}"><p class="note">${NOTE}</p></body></html>`;
}

async function compose(browser, base) {
  const page = await browser.newPage();
  const jobs = [];
  for (const d of DEVICES) for (let n = 1; n <= 6; n++) jobs.push({ src: `${d.key}-${n}.png`, size: d.out, cap: CAPTIONS[n - 1], out: join(APPLE, `${n}-${d.key}.png`) });
  // Google Play phone screenshots: 9:16, from the iPhone captures.
  for (let n = 1; n <= 6; n++) jobs.push({ src: `iphone69-${n}.png`, size: [1080, 1920], cap: CAPTIONS[n - 1], out: join(PLAY, 'phoneScreenshots', `${n}.png`) });
  for (const j of jobs) {
    await page.setViewportSize({ width: j.size[0], height: j.size[1] });
    await page.setContent(composeHTML(`${base}raw/${j.src}`, j.size, j.cap), { waitUntil: 'load' });
    await fontsReady(page);
    await page.screenshot({ path: j.out, type: 'png' });
    console.log('wrote', j.out.replace(ROOT + '/', ''));
  }
  // Play icon 512 and feature graphic 1024x500
  await page.setViewportSize({ width: 512, height: 512 });
  await page.setContent(`<html><body style="margin:0"><img src="${base}img/icon-512.png" width="512" height="512"></body></html>`, { waitUntil: 'load' });
  await page.screenshot({ path: join(PLAY, 'icon.png') });
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.setContent(`<!doctype html><html><head><style>@font-face{font-family:Fraunces;src:url(${font('fraunces')})}@font-face{font-family:Manrope;src:url(${font('manrope')})}
    body{margin:0;width:1024px;height:500px;overflow:hidden;background:radial-gradient(90% 120% at 25% 40%,#14553c 0%,#082219 50%,#030b08 100%);display:flex;align-items:center;gap:44px;padding:0 70px;box-sizing:border-box;font-family:Manrope,sans-serif}
    img{width:340px;height:340px;margin-left:-20px;filter:drop-shadow(0 0 40px rgba(255,211,110,.18))}
    h1{font:500 104px/1 Fraunces,serif;color:#d8ffe8;margin:0;letter-spacing:-.01em}p{font-size:30px;line-height:1.3;color:#93b9a7;margin:18px 0 0}</style></head>
    <body><img src="${base}img/logo.webp"><div><h1>Arborium</h1><p>Every tree is a treasure.<br>Go and find yours.</p></div></body></html>`, { waitUntil: 'load' });
  await fontsReady(page);
  await page.screenshot({ path: join(PLAY, 'featureGraphic.png') });
  await page.close();
}

rmSync(TMP, { recursive: true, force: true });
mkdirSync(join(SITE, 'demo'), { recursive: true });
mkdirSync(RAW, { recursive: true });
mkdirSync(APPLE, { recursive: true });
mkdirSync(join(PLAY, 'phoneScreenshots'), { recursive: true });
cpSync(join(ROOT, 'www'), SITE, { recursive: true });
cpSync(RAW, join(SITE, 'raw'), { recursive: true });

for (const t of GROVE) writeFileSync(join(SITE, 'demo', `${t.id}.jpg`), await commonsPhoto(t)); // credits: fastlane/screenshot-photos.txt

// Camera feed for the capture screen: the first tree's photo, portrait, as a fake video (whole tree in frame).
const y4m = join(TMP, 'camera.y4m');
// Landscape, as the app asks the camera for it: the upright screen then shows the middle, with the tree from top to bottom.
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-i', join(SITE, 'demo', `${HOME.id}.jpg`), '-filter_complex', '[0]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=30[b];[0]scale=-2:1080[f];[b][f]overlay=(W-w)/2:0', '-t', '2', '-r', '15', '-pix_fmt', 'yuv420p', y4m]);

const server = await serve(SITE, 8787);
const base = 'http://127.0.0.1:8787/';
const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${y4m}`, '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
for (const d of DEVICES) await raw(browser, d, base, y4m);
cpSync(RAW, join(SITE, 'raw'), { recursive: true });
await compose(browser, base);
await browser.close();
server.close();
rmSync(TMP, { recursive: true, force: true });
console.log('done');
