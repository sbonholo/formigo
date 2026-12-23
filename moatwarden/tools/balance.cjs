// Scripted balance check: how long a kingdom survives on each difficulty.
// It plays through the real page: taps New kingdom, picks the difficulty, Start, skips the
// first-play tutorial, then either presses nothing (idle) or presses the same sheet buttons an
// attentive player would. Game time is advanced with the debug hook (__sk.step), so an hour of
// play takes a few minutes. Needs Playwright with Chromium.
//
// Usage (from moatwarden/):  node tools/balance.cjs <easy|normal> <idle|active|active2|savvy> [runs=2] [capSeconds=3600]
//   idle     presses nothing
//   active   repairs, rebuilds, farms, houses, mine, walls, hires soldiers and wall archers, sells food
//   active2  the same, and also spends late gold on royal works and sellswords
//   savvy    a player who has learned the game: more farms, the windmill and war hall early,
//            sellswords whenever the army is thin
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const WWW = path.join(__dirname, '..', 'www');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2' };
const diff = process.argv[2] || 'easy', mode = process.argv[3] || 'active', runs = +(process.argv[4] || 2), cap = +(process.argv[5] || 3600);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(WWW, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(WWW)) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
  });
  await new Promise(res => srv.listen(0, '127.0.0.1', res));
  const url = `http://127.0.0.1:${srv.address().port}/index.html?debug=1`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (let r = 0; r < runs; r++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200)));
    await page.goto(url, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => document.getElementById('loading').textContent === '', null, { timeout: 180000 });
    const tap = async sel => { const b = await page.evaluate(s => { const e = document.querySelector(s); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, sel); await page.touchscreen.tap(b[0], b[1]); };
    await tap('#bNew'); await sleep(300); await tap(`#diffPick [data-d=${diff}]`); await sleep(200); await tap('#cYes'); await sleep(900);
    if (await page.evaluate(() => TutorialKit.active())) { await page.locator('#tutorial-kit button.s').click(); await sleep(300); }
    const res = await page.evaluate(({ mode, cap }) => {
      const k = window.__sk, $ = s => document.querySelector(s);
      const click = sel => { const e = $(sel); if (e && !e.disabled) { e.click(); return true; } return false; };
      const open = p => { const s = $('#sheet'); if (s.hidden || !$('#nav [data-p=' + p + ']').classList.contains('on')) $('#nav [data-p=' + p + ']').click(); };
      let t = 0;
      while (t < cap) {
        k.step(10); t += 10;
        if (k.ended) break;
        if (!$('#endOv').hidden) click('#endB');   // "Keep ruling" after the whole land is taken
        if (mode === 'idle') continue;
        const S = k.S, gmax = 800 * (1 + .35 * (S.wallLv - 1)), kmax = 1500 * (1 + .35 * (S.wallLv - 1));
        open('build'); click('[data-act="tab:works"]');
        if (S.gateHP < gmax * .7) click('[data-act=gate]');
        if (S.keepHP < kmax * .6) click('[data-act=keep]');
        if (S.burned.length) click('[data-act=rebuild]');
        if (S.rates && S.rates.food < (mode === 'savvy' ? 2 : .4)) click('[data-act=farm]');
        if (S.people > 10 + S.houses.length * 6 - 4 && S.gold > 200) click('[data-act=house]');
        if (S.gold > 120 * S.mineLv + 150 && S.mineLv < 4) click('[data-act=mine]');
        if (S.gold > 260 * S.wallLv + 250 && S.wallLv < 3) click('[data-act=walls]');
        let reserve = 0;
        if (mode === 'savvy' && S.waveN >= 2) {
          // works first (windmill, then the war hall, then the rest), and keep some gold back for the next one
          const W = S.works || {}, hall = W.hall || 0, next = !W.mill ? ['mill', 450, 200] : hall < 8 && (hall < 3 || W.banners) ? ['hall', 350 * (hall + 1), 100 * (hall + 1)] : !W.banners ? ['banners', 350, 0] : !W.beacons ? ['beacons', 900, 300] : !W.bell ? ['bell', 700, 350] : !W.fountain ? ['fountain', 500, 250] : null;
          if (next) { if (S.gold >= next[1] && S.stone >= next[2]) { open('build'); click('[data-act="tab:royal"]'); click(`[data-act="work:${next[0]}"]`); click('[data-act="tab:works"]'); } else reserve = Math.min(next[1], 150 + S.waveN * 40); }
          const army = k.units.filter(u => !u.dead && u.team === 0 && u.type !== 'peasant').length;
          if (k.S.gold > 500 && army < 20) { open('army'); click('[data-act=merc]'); }
        }
        open('army'); let n = 0;
        while (k.S.gold > 110 + reserve && n < 8) { n++; if (k.S.wallArchers < 12 && n % 3 === 0) click('[data-act=wall]'); else click('[data-act="rec:' + ['spear', 'archer', 'spear', 'knight'][n % 4] + '"]'); }
        if (S.food > 500) { open('trade'); click('[data-act="trade:sf"]'); }
        if (mode === 'active2') {
          if (k.S.gold > 600 && k.units.filter(u => !u.dead && u.team === 0 && u.type !== 'peasant').length < 25) { open('army'); click('[data-act=merc]'); }
          if (k.S.gold > 900) { open('build'); click('[data-act="tab:royal"]'); for (const w of ['mill', 'banners', 'hall', 'beacons', 'fountain', 'bell']) if (k.S.gold > 900) click(`[data-act="work:${w}"]`); click('[data-act="tab:works"]'); }
        }
      }
      return { survivedMin: +(k.S.time / 60).toFixed(1), fell: k.ended, attack: k.S.waveN, landTaken: !!k.S.won, works: k.S.works, sellswords: k.S.mercs || 0 };
    }, { mode, cap });
    console.log(diff, mode, 'run', r + 1, JSON.stringify(res), errors.length ? 'ERRORS ' + JSON.stringify(errors.slice(0, 3)) : '');
    await ctx.close();
  }
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
