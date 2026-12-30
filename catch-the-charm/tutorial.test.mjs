/* plays like a person: drags to wade, taps Stomp, then walks to the nearest charm */
const at = page => page.evaluate(() => __C()), step = page => page.evaluate(() => TutorialKit.step());
async function hold(page, t, dir, over, ms = 60000) {
  const v = page.viewportSize(), touch = t.size !== 'desktop', o = { x: v.width / 2, y: v.height * .66, id: 1 }, keys = new Set(), t0 = Date.now();
  const cdp = await page.context().newCDPSession(page), send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  if (touch) await send('touchStart', [o]);
  while (Date.now() - t0 < ms && !(await over())) {
    const [x, z] = dir(await at(page));
    if (touch) await send('touchMove', [{ ...o, x: o.x + x * 50, y: o.y + z * 50 }]);
    else for (const [k, on] of [['ArrowRight', x > .25], ['ArrowLeft', x < -.25], ['ArrowDown', z > .25], ['ArrowUp', z < -.25]]) { if (on && !keys.has(k)) { keys.add(k); await page.keyboard.down(k); } if (!on && keys.has(k)) { keys.delete(k); await page.keyboard.up(k); } }
    await page.waitForTimeout(40);
  }
  if (touch) await send('touchEnd', []); for (const k of keys) await page.keyboard.up(k);
}
const nearest = s => { const c = s.left.map(c => [c.x - s.x, c.z - s.z]).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0] || [0, 0], d = Math.hypot(...c) || 1; return [c[0] / d, c[1] / d]; };
const clear = async (page, t) => { const hit = await page.evaluate(() => { const b = document.querySelector('#tutorial-kit').shadowRoot.querySelector('.b').getBoundingClientRect(), o = q => { const r = document.querySelector(q).getBoundingClientRect(); return b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top; }; return ['#warm', '#stomp', '#want', '#timer'].filter(o); }); t.ok(!hit.length, `the bubble covers nothing ${hit.join(' ')}`); };
const start = async page => { await page.locator('#playbtn').click(); };
export default {
  name: 'Catch the Charm', root: 'catch-the-charm/www', orient: 'both', wait: 60000, settle: 5000, start, walkAll: true,
  steps: [
    async (page, t) => { await clear(page, t); const s = await at(page); t.ok(s.time === s.full, 'the clock waits'); await hold(page, t, () => [1, 0], async () => (await step(page)) !== 1); },
    async (page, t) => { if (t.size === 'desktop') return t.key(' '); const b = await page.locator('#stomp').boundingBox(); await t.tap(b.x + b.width / 2, b.y + b.height / 2); },
    async (page, t) => { await clear(page, t); await hold(page, t, nearest, async () => (await step(page)) !== 3); const s = await at(page); t.ok(s.found >= 1, `a charm was really found (${s.found})`); t.ok(s.full - s.time < 1.5, 'no time was lost while learning'); },
  ],
  after: async (page, t) => { const a = await at(page); t.ok(a.state === 'play', 'the level goes on'); await page.waitForTimeout(2500); const b = await at(page); t.log(`clock ${a.time.toFixed(1)} -> ${b.time.toFixed(1)}`); if (a.moved) t.ok(b.time < a.time, 'the clock runs after the tutorial'); },
  saves: { 'catch-the-charm-v1': { coins: 250, level: 2, best: 2, owned: [], eq: {}, found: { heart: 5 }, stars: { 1: 2 }, mute: true, v: 3 } },
  replay: async page => { await start(page); await page.waitForTimeout(800); await page.locator('#pausebtn').click(); await page.waitForTimeout(400); await page.locator('#howto').click(); },
  patch: { 'index.html': s => s.replace('Yf();$r();', 'window.__C=()=>({x:X.x,z:X.z,time:Di,full:Gt.time,found:is,state:jt,moved:Pi,left:Nn.filter(n=>!n.got).map(n=>({x:n.x,z:n.z}))});Yf();$r();')
    .replace('oi.render(Me,bn)', '(window.__f=(window.__f||0)+1)%15||oi.render(Me,bn)') /* software drawing is slow: draw every 15th picture */ },
};
