// Arborium keeps its own welcome slides (they also hold the steward's name and the reasons for camera and location),
// so the patch below shows them to the shared test through the same small window the tutorial kit has.
// Camera, position, OpenStreetMap trees and street names are stand-ins; the map tiles are the real ones.
const STUBS = `<script>
(() => {
  const here = { latitude: -22.9675, longitude: -43.2245, accuracy: 5 };
  const fix = cb => setTimeout(() => cb({ coords: here, timestamp: Date.now() }), 300);
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: cb => { window.__asked = 'location'; fix(cb); }, watchPosition: cb => { fix(cb); return 7; }, clearWatch() {} } });
  const cam = async () => { const c = document.createElement('canvas'); c.width = 720; c.height = 1280; const g = c.getContext('2d');
    const paint = () => { g.fillStyle = '#9cc7e8'; g.fillRect(0, 0, 720, 1280); g.fillStyle = '#5d8a45'; g.fillRect(0, 1000, 720, 280); g.fillStyle = '#5b3d24'; g.fillRect(330, 620, 60, 420); g.fillStyle = '#2f7a35'; g.beginPath(); g.arc(360, 460, 250, 0, 7); g.fill(); };
    paint(); setInterval(paint, 200); return c.captureStream(10); };
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: cam } });
  const real = window.fetch.bind(window), json = o => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } });
  window.fetch = async (u, o) => { u = String(u.url || u);
    if (/overpass/.test(u)) return /around/.test(String(o && o.body)) ? json({ elements: [] }) : json({ elements: [{ type: 'node', id: 11, lat: here.latitude + .00036, lon: here.longitude + .0002, tags: { natural: 'tree', species: 'Mangifera indica' } }, { type: 'node', id: 12, lat: here.latitude - .0008, lon: here.longitude, tags: { natural: 'tree' } }] });
    if (/nominatim/.test(u)) return json({ address: { road: 'Rua Jardim Botanico', city: 'Rio de Janeiro', country_code: 'br' } });
    return real(u, o); };
  addEventListener('DOMContentLoaded', () => {
    const q = s => document.querySelector(s), on = () => q('#splash').classList.contains('onboarding') && !q('#splash').classList.contains('gone');
    const at = () => { const s = q('.slides'); return Math.round(s.scrollLeft / s.clientWidth); };
    window.TutorialKit = { step: () => on() ? at() + 1 : 0, active: on };
    const host = document.createElement('div'); host.id = 'tutorial-kit'; document.body.append(host);
    // stands for a hurried player: swipes straight to the end, types a name, enters
    host.innerHTML = '<button class="s" style="position:fixed;left:0;top:0;width:4px;height:4px;z-index:99999"></button>';
    host.firstChild.onclick = () => { q('.slides').scrollLeft = 1e5; q('#steward-name').value = 'Ana'; q('#onboard').requestSubmit(); };
    const shadow = { querySelector: s => s === '.v' ? (on() ? q('#splash') : null) : s === '.b' ? q('#intro') : null,
      querySelectorAll: s => [...document.querySelectorAll('.slide')[at()].querySelectorAll(s), ...(s.includes('button') ? [q('[data-next]')] : [])].filter(e => e.offsetParent) };
    Object.defineProperty(host, 'shadowRoot', { get: () => shadow });
  });
})();
</script>
`;
const shows = (page, sel) => page.locator(sel).first().waitFor({ state: 'visible', timeout: 30000 }).then(() => true, () => false);
const gone = page => page.waitForFunction(() => document.querySelector('#splash').classList.contains('gone'), null, { timeout: 30000 });
const tapOn = async (page, t, sel) => { const b = await page.locator(sel).first().boundingBox(); await t.tap(b.x + b.width / 2, b.y + b.height / 2); };
const slide = page => page.evaluate(() => TutorialKit.step());
const until = (page, n) => page.waitForFunction(k => TutorialKit.step() === k, n, { timeout: 15000 });

export default {
  name: 'Arborium', root: 'arborium/www', orient: 'portrait', walkAll: true, settle: 2500,
  start: page => shows(page, '#intro'),
  startReturning: gone,
  steps: [
    async (page, t) => { t.ok(!(await page.evaluate(() => window.__asked)), 'nothing asks for the location before its reason is on screen'); t.ok(/location/i.test(await page.locator('.slide').nth(0).innerText()), 'step 1 says why location is needed'); await tapOn(page, t, '[data-next]'); },
    async (page, t) => {
      t.ok(/camera/i.test(await page.locator('.slide').nth(1).innerText()), 'step 2 says why the camera is needed');
      t.ok(await page.evaluate(() => window.arboriumBack()), 'Android Back is taken by the slides'); await until(page, 1); t.ok(await slide(page) === 1, 'Android Back goes one step back'); await page.waitForTimeout(500);
      await tapOn(page, t, '[data-next]'); await until(page, 2); await page.waitForTimeout(700);
      const b = await page.locator('.slides').boundingBox(), y = b.y + b.height * .6; if (t.size !== 'phone') await tapOn(page, t, '[data-next]'); else /* swiping works too */ await t.drag(b.x + b.width * .85, y, b.x + b.width * .1, y, 250);
    },
    async (page, t) => { await tapOn(page, t, '#steward-name'); await page.keyboard.type('Ana'); await tapOn(page, t, '#onboard button'); }
  ],
  // the profile lives in the device's own database: the patch writes one before the app starts when this key is there
  saves: { __grove: '1' },
  patch: {
    'index.html': s => s.replace('<script src="vendor/maplibre-gl.js">', () => STUBS + '<script src="vendor/maplibre-gl.js">'),
    'js/app.js': s => s.replace(/\nboot\(\);\s*$/, () => "\nif (localStorage.getItem('__grove')) store.saveProfile({ id: 'x', name: 'Maya', createdAt: Date.now() - 9e8, balance: 12, xp: 140, earned: 12, sound: false, key: 'k' }).then(boot); else boot();\n")
  },
  after: async (page, t) => {
    await gone(page); t.ok(await page.evaluate(() => document.body.dataset.view === 'map'), 'the player lands on the map');
    if (t.size !== 'phone') return;
    t.ok(await shows(page, '.near-ping b'), 'the map points to the nearest tree, as step 1 says'); await page.waitForTimeout(1500); await t.shot('5-map');
    await tapOn(page, t, '#capture-btn'); await page.waitForFunction(() => { const b = document.querySelector('.shutter'); return b && !b.disabled; }, null, { timeout: 30000 });
    await page.waitForTimeout(600); await t.shot('5b-camera'); await tapOn(page, t, '.shutter');
    t.ok(await shows(page, '[data-mint]'), 'the photo is taken with the glowing button, as step 2 says'); for (const c of ['[data-hug="45"]', '[data-tall="8"]']) { await page.locator(c).scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await tapOn(page, t, c); } await page.waitForTimeout(300); await tapOn(page, t, '[data-mint]');
    t.ok(await page.waitForFunction(() => document.querySelector('.mint.revealed'), null, { timeout: 30000 }).then(() => true, () => false), 'the player gets the Tree Card'); await page.waitForTimeout(1200); await t.shot('5c-card');
    await page.evaluate(() => window.arboriumBack()); await page.waitForTimeout(500); t.ok(await page.evaluate(() => document.querySelector('#capture').hidden), 'Android Back leaves the new card'); await tapOn(page, t, '#nav [data-go="grove"]'); t.ok(await shows(page, '#view-grove [data-gather]'), 'Gather is there, as step 3 says'); await page.waitForTimeout(500); await t.shot('5d-grove');
  },
  replay: async (page, t) => {
    await gone(page); await page.waitForTimeout(1000); const open = async () => { await tapOn(page, t, '[data-howto]'); await page.waitForTimeout(700); };
    await tapOn(page, t, '#hud-me'); await page.waitForTimeout(600); await page.locator('[data-howto]').scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await t.shot('5e-profile');
    await open(); t.ok(await page.evaluate(() => window.arboriumBack() && !TutorialKit.active()), 'Android Back closes it when opened again'); await page.waitForTimeout(1000);
    await open(); await tapOn(page, t, '[data-next]'); await until(page, 2); await page.waitForTimeout(700); await tapOn(page, t, '[data-next]'); await until(page, 3); await page.waitForTimeout(700); await t.shot('6b-replay-end');
    t.ok(!(await page.locator('#steward-name').isVisible()), 'it does not ask for the name again'); await tapOn(page, t, '#intro-done'); await page.waitForTimeout(1000); t.ok(!(await page.evaluate(() => TutorialKit.active())), 'Got it closes it'); await open();
  }
};
