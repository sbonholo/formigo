/* a small scripted player: it presses the real on-screen arrows and JUMP button. It climbs until step 3 shows, and on to the checkpoint once __go is set.
   (A real finger from outside the page is too slow to aim with here: the pictures are drawn in software.) */
const climb = () => { const el = i => document.getElementById(i), fire = (e, type, x) => { const r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent(type, { pointerId: 77, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + r.width * x, clientY: r.top + r.height / 2 })); };
  let side = 0, tgt = null, held = 0; const steer = d => { if (d === side) return; if (!d) fire(el('pad'), 'pointerup', .5); else fire(el('pad'), side ? 'pointermove' : 'pointerdown', d > 0 ? .8 : .2); side = d; }, jump = () => { if (held) fire(el('tJump'), 'pointerup', .5); fire(el('tJump'), 'pointerdown', .5); held = 1; };
  const tick = () => { if (window.__stop) return steer(0); requestAnimationFrame(tick); const g = __G, P = g.P; if (g.paused) { side = held = 0; return; } if (TutorialKit.step() === 3 && !window.__go) return steer(0);
    if (g.mode === 'dead') { side = held = 0; tgt = null; window.__deaths = (window.__deaths || 0) + 1; if (!el('summary').hidden) el('bAgain').click(); return; } if (!P) return;
    if (P.ground) { tgt = null; let best = 1e9; for (const p of g.plats) { const dy = P.y - p.y; if (p === P.ground || p.state >= 2 || dy < 26 || dy > 165) continue; const c = Math.abs(p.x + p.w / 2 - P.x) - dy + (p.type === 'crumble' ? 60 : 0) - (p.type === 'cp' ? 80 : 0); if (c < best) { best = c; tgt = p; } } }
    if (!tgt) return steer(0); const dx = tgt.x + tgt.w / 2 - P.x; steer(Math.abs(dx) < tgt.w * .25 ? 0 : Math.sign(dx));
    if (P.ground && Math.abs(dx) < tgt.w / 2 + 90) jump(); else if (!P.ground && P.vy > -60 && P.air > 0 && P.y > tgt.y - 10) jump(); };
  requestAnimationFrame(tick); };
const press = async (page, t, sel, ms) => { const b = await page.locator(sel).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await t.drag(x, y, x + 1, y, 60, ms); };
const see = (page, f) => page.evaluate(f), bubble = () => { const v = document.querySelector('#tutorial-kit').shadowRoot.querySelector('.v'); return !!v && getComputedStyle(v).visibility === 'visible'; };
export default {
  name: 'Stud Rush', root: 'stud-rush/www', orient: 'portrait', wait: 90000,
  start: async (page, t) => { const b = await page.locator('#bPlay').boundingBox(); await t.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(300); },
  steps: [
    async (page, t) => { await page.waitForTimeout(8000); t.ok(await see(page, () => __G.lava === 0 && __G.mode === 'play'), 'the magma waits while the player reads'); await press(page, t, '#padR', 900); },
    async (page, t) => { await press(page, t, '#tJump', 200); await page.waitForTimeout(300); await t.shot('2b-jump'); await see(page, climb); },
    async (page, t) => { await see(page, () => studRushBack()); await page.waitForTimeout(300); t.ok(await see(page, () => __G.paused) && !await see(page, bubble), 'Back pauses the game and the bubble hides'); await see(page, () => studRushBack()); await page.waitForTimeout(300); t.ok(await see(page, () => !__G.paused) && await see(page, bubble), 'Back again goes on with the step');
      await see(page, () => { window.__go = 1; }); await page.waitForTimeout(3500); await t.shot('3b-climbing'); await page.waitForFunction(() => __G.run && __G.run.cp > 0, null, { timeout: 85000 }).catch(() => {}); t.log(`falls on the way: ${await see(page, () => window.__deaths || 0)}`); await see(page, () => { window.__stop = 1; }); }
  ],
  saves: { 'sr.save': { v: 2, seq: 9, total: 412, life: 900, stars: 0, up: { speed: 1, jump: 1, magnet: 0, payout: 0 }, best: 74.5, bestCombo: 14, runs: 5, mute: false, music: true, haptics: true, lang: 'auto', seen: { tipMoveTouch: 1, tipJump: 1, tipBank: 1 } } },
  patch: { 'index.html': s => s.replace('/*@TEST_HOOK@*/', 'window.__G={get P(){return P},get run(){return run},get mode(){return mode},get paused(){return paused},get plats(){return plats},get lava(){return lavaSpeed()},get tip(){return tipKey}};') },
  after: async (page, t) => { await page.waitForTimeout(1200); t.ok(await see(page, () => ['play', 'dead'].includes(__G.mode)), 'the run goes on'); t.ok(!await see(page, () => __G.tip), 'no other tip on top'); },
  replay: async page => { await page.locator('#bGear').click(); await page.locator('#rowHow').scrollIntoViewIfNeeded(); await page.locator('#rowHow').click(); }
};
