// Store screenshots for Arborium, made from the real app.
// Runs on a GitHub runner (needs the map tiles and OpenStreetMap services online):
//   1. downloads public-domain / CC0 tree photos from Wikimedia Commons,
//   2. serves arborium/www, seeds a demo grove around Rio's Jardim Botanico through the app's own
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
const HOME = { lat: -22.9668, lng: -43.2242 }; // Jardim Botanico, Rio de Janeiro

// DO NOT PUBLISH NEW PICTURES FROM THIS GROVE: the photos are real but the places, sizes and dates below are made up.
// S's rule (Jan 1, 2027): nothing made up in Arborium. Replace it with real registered trees first.
// Demo grove: species id, Commons searches (first public-domain match wins), trunk cm, height m, offset m, place.
const GROVE = [
  { id: 'ipe', q: ['Handroanthus', 'Handroanthus chrysotrichus', 'Handroanthus impetiginosus', 'Handroanthus albus', 'ipê amarelo', 'ipê roxo', 'Tabebuia rosea', 'flowering tree'], dbh: 48, h: 14, dx: 40, dy: 30, place: 'Rua Jardim Botânico, Rio de Janeiro, BR' },
  { id: 'jacaranda', q: ['Jacaranda mimosifolia', 'Jacaranda tree', 'Jacaranda', 'jacarandá', 'purple flowering tree'], dbh: 56, h: 13, dx: -120, dy: 90, place: 'Rua Pacheco Leão, Rio de Janeiro, BR' },
  { id: 'flamboyant', q: ['Delonix regia', 'Flamboyant tree', 'Delonix', 'flamboyant', 'royal poinciana', 'red flowering tree'], dbh: 72, h: 11, dx: 160, dy: -60, place: 'Rua Jardim Botânico, Rio de Janeiro, BR' },
  { id: 'fig', q: ['Ficus macrophylla', 'Ficus benghalensis', 'Ficus tree', 'Banyan tree', 'fig tree', 'big tree park'], dbh: 150, h: 22, dx: -60, dy: -150, place: 'Parque Lage, Rio de Janeiro, BR' },
  { id: 'royal-palm', q: ['Roystonea oleracea', 'Roystonea regia', 'Royal palm', 'Roystonea', 'palm tree', 'palms garden'], dbh: 52, h: 26, dx: 220, dy: 140, place: 'Aleia Barbosa Rodrigues, Rio de Janeiro, BR' },
];

const DEVICES = [
  { key: 'iphone69', vw: 440, vh: 956, dpr: 3, out: [1320, 2868] },
  { key: 'ipad13', vw: 1032, vh: 1376, dpr: 2, out: [2064, 2752] },
];

const CAPTIONS = [
  ['Every tree is a treasure', 'Find the trees around you on a living world map'],
  ['Register real trees', 'Photograph a tree and give its species, trunk and height'],
  ['A card for every tree', 'Turn it over to meet its spirit tree'],
  ['Grow your grove', 'Species, rarity and the CO₂ your trees hold'],
  ['Gather Leaves', 'Leaves grow as your trees pull carbon from the air'],
  ['Snap it, lock it, keep it', 'Photograph the tree and lock where it stands'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const metersToDeg = (dx, dy) => ({ lat: HOME.lat + dy / 111320, lng: HOME.lng + dx / (111320 * Math.cos((HOME.lat * Math.PI) / 180)) });

async function commonsPhoto(queries) {
  for (const q of queries) {
    const url = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
      action: 'query', format: 'json', generator: 'search', gsrsearch: q, gsrnamespace: '6', gsrlimit: '50',
      prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: '1440',
    });
    const rsp = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } });
    const text = await rsp.text();
    let j = {};
    try { j = JSON.parse(text); } catch { console.log(`commons ${q}: HTTP ${rsp.status} ${text.slice(0, 200)}`); continue; }
    const pages = Object.values(j.query?.pages ?? {}).sort((a, b) => a.index - b.index);
    const lics = pages.map((p) => p.imageinfo?.[0]?.extmetadata?.LicenseShortName?.value ?? '?');
    console.log(`commons ${q}: HTTP ${rsp.status}, ${pages.length} files, licenses: ${[...new Set(lics)].join(', ')}${j.error ? ' error ' + JSON.stringify(j.error) : ''}`);
    for (const p of pages) {
      const ii = p.imageinfo?.[0];
      const lic = ii?.extmetadata?.LicenseShortName?.value ?? '';
      if (!ii || !/^(public domain|cc0|pd\b|pd-)/i.test(lic)) continue;
      const why = !/\.jpe?g$/i.test(p.title) ? 'not jpeg'
        : Math.min(ii.width, ii.height) < 700 ? `small ${ii.width}x${ii.height}`
        : /illustrat|plate|drawing|herbar|engrav|flora |botanical|specimen|seed|fruit|flower close|leaf|leaves|bark|map|stamp|book|page/i.test(p.title) ? 'not a whole-tree photo'
        : '';
      console.log(`  candidate ${p.title} (${lic}, ${ii.width}x${ii.height})${why ? ' skipped: ' + why : ' TAKEN'}`);
      if (why) continue;
      const img = Buffer.from(await (await fetch(ii.thumburl || ii.url, { headers: { 'User-Agent': UA } })).arrayBuffer());
      return { img, title: p.title, license: lic, url: ii.descriptionurl };
    }
  }
  throw new Error(`no public-domain photo for ${queries[0]}`);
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

async function seed(page) {
  await page.evaluate(async ({ grove, home }) => {
    const g = await import('/js/game.js');
    const { store } = await import('/js/store.js');
    const DAY = 864e5;
    let i = 0;
    for (const t of grove) {
      const blob = await (await fetch(`/demo/${t.id}.jpg`)).blob();
      const bmp = await createImageBitmap(blob);
      const draw = (w) => { const c = document.createElement('canvas'); const s = w / Math.max(bmp.width, bmp.height); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); return c; };
      const full = draw(1440);
      const photo = await new Promise((r) => full.toBlob(r, 'image/jpeg', 0.86));
      const lat = home.lat + t.dy / 111320, lng = home.lng + t.dx / (111320 * Math.cos((home.lat * Math.PI) / 180));
      const { tree } = await g.mint({ speciesId: t.id, lat, lng, accuracy: 4 + i, place: t.place, idSource: 'steward', dbh: t.dbh, height: t.h, photoHash: await g.sha256Hex(photo), thumb: draw(420).toDataURL('image/jpeg', 0.8), photo });
      // A grove that has been cared for a while: registered over the last weeks.
      tree.mintedAt -= (24 - i * 4) * DAY;
      tree.lastCollected = Date.now() - (3 + i) * DAY;
      await store.putTree(tree);
      i++;
    }
  }, { grove: GROVE.map(({ id, dbh, h, dx, dy, place }) => ({ id, dbh, h, dx, dy, place })), home: HOME });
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
  await page.fill('#steward-name', 'Maya');
  await page.click('#onboard button');
  await sleep(1500);
  await seed(page);
  await page.reload({ waitUntil: 'load' });
  await sleep(4500);
  await page.click('#locate');
  await sleep(9000); // fly in, tiles, mapped trees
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

function composeHTML(img, [w, h], [title, sub], fonts) {
  const pad = Math.round(w * 0.07);
  const capH = Math.round(h * 0.17);
  return `<!doctype html><html><head><style>
  @font-face{font-family:Fraunces;src:url(${fonts}/fraunces.woff2)}@font-face{font-family:Manrope;src:url(${fonts}/manrope.woff2)}
  html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden}
  body{background:radial-gradient(120% 70% at 50% 0%,#14553c 0%,#082219 45%,#030b08 100%);font-family:Manrope,sans-serif;color:#e8f5ee}
  .cap{height:${capH}px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;text-align:center;padding:0 ${pad}px;box-sizing:border-box}
  h1{font:500 ${Math.round(w * 0.075)}px/1.05 Fraunces,serif;margin:0;color:#d8ffe8;letter-spacing:-.01em}
  p{margin:${Math.round(w * 0.016)}px 0 0;font-size:${Math.round(w * 0.034)}px;line-height:1.3;color:#93b9a7}
  .shot{position:absolute;left:50%;top:${capH + Math.round(h * 0.03)}px;transform:translateX(-50%);height:${h - capH - Math.round(h * 0.03) - pad}px;border-radius:${Math.round(w * 0.05)}px;box-shadow:0 0 0 ${Math.max(2, Math.round(w * 0.004))}px rgba(125,255,185,.35),0 ${Math.round(w * 0.03)}px ${Math.round(w * 0.09)}px rgba(0,0,0,.6)}
  </style></head><body><div class="cap"><h1>${title}</h1><p>${sub}</p></div><img class="shot" src="${img}"></body></html>`;
}

async function compose(browser, base) {
  const page = await browser.newPage();
  const jobs = [];
  for (const d of DEVICES) for (let n = 1; n <= 6; n++) jobs.push({ src: `${d.key}-${n}.png`, size: d.out, cap: CAPTIONS[n - 1], out: join(APPLE, `${n}-${d.key}.png`) });
  // Google Play phone screenshots: 9:16, from the iPhone captures.
  for (let n = 1; n <= 6; n++) jobs.push({ src: `iphone69-${n}.png`, size: [1080, 1920], cap: CAPTIONS[n - 1], out: join(PLAY, 'phoneScreenshots', `${n}.png`) });
  for (const j of jobs) {
    await page.setViewportSize({ width: j.size[0], height: j.size[1] });
    await page.setContent(composeHTML(`${base}raw/${j.src}`, j.size, j.cap, `${base}fonts`), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: j.out, type: 'png' });
    console.log('wrote', j.out.replace(ROOT + '/', ''));
  }
  // Play icon 512 and feature graphic 1024x500
  await page.setViewportSize({ width: 512, height: 512 });
  await page.setContent(`<html><body style="margin:0"><img src="${base}img/icon-512.png" width="512" height="512"></body></html>`, { waitUntil: 'load' });
  await page.screenshot({ path: join(PLAY, 'icon.png') });
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.setContent(`<!doctype html><html><head><style>@font-face{font-family:Fraunces;src:url(${base}fonts/fraunces.woff2)}@font-face{font-family:Manrope;src:url(${base}fonts/manrope.woff2)}
    body{margin:0;width:1024px;height:500px;overflow:hidden;background:radial-gradient(90% 120% at 25% 40%,#14553c 0%,#082219 50%,#030b08 100%);display:flex;align-items:center;gap:44px;padding:0 70px;box-sizing:border-box;font-family:Manrope,sans-serif}
    img{width:340px;height:340px;margin-left:-20px;filter:drop-shadow(0 0 40px rgba(255,211,110,.18))}
    h1{font:500 104px/1 Fraunces,serif;color:#d8ffe8;margin:0;letter-spacing:-.01em}p{font-size:30px;line-height:1.3;color:#93b9a7;margin:18px 0 0}</style></head>
    <body><img src="${base}img/logo.webp"><div><h1>Arborium</h1><p>Every tree is a treasure.<br>Go and find yours.</p></div></body></html>`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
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

const credits = [];
for (const t of GROVE) {
  const p = await commonsPhoto(t.q);
  writeFileSync(join(SITE, 'demo', `${t.id}.jpg`), p.img);
  credits.push(`${t.id}: ${p.title} (${p.license}) ${p.url}`);
  console.log('photo', t.id, '<-', p.title, p.license);
}
writeFileSync(join(ROOT, 'fastlane/screenshot-photos.txt'), `Tree photos used in the store screenshots (Wikimedia Commons, public domain or CC0):\n${credits.join('\n')}\n`);

// Camera feed for the capture screen: the royal palm photo, portrait, as a fake video (whole tree in frame).
const y4m = join(TMP, 'camera.y4m');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-i', join(SITE, 'demo', 'royal-palm.jpg'), '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920', '-t', '2', '-r', '15', '-pix_fmt', 'yuv420p', y4m]);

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
