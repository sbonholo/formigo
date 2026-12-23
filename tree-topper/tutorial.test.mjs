/* plays like a person with two thumbs: the left one steers to the next thing to stand on, the right one taps Jump */
const step = page => page.evaluate(() => TutorialKit.step());
async function climb(page, t, over) {
  const touch = t.size !== 'desktop', v = page.viewportSize(), o = { x: v.width * .24, y: v.height * .7, id: 1 }, keys = new Set();
  const cdp = await page.context().newCDPSession(page), send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const j = touch ? await page.locator('#jumpBtn').boundingBox() : null, J = j && { x: j.x + j.width / 2, y: j.y + j.height / 2, id: 2 };
  if (touch) await send('touchStart', [o]);
  const t0 = Date.now(); let logs = 0;
  for (let i = 0; Date.now() - t0 < 150000 && !(await over()); i++) {
    const m = await page.evaluate(() => { const s = __T(), dx = s.to.x - s.x, dz = s.to.z - s.z, d = Math.hypot(dx, dz), k = d < .15 ? 0 : Math.min(1, d * 1.5); /* world direction, seen from the camera */
      const X = dx / (d || 1) * k, Z = dz / (d || 1) * k; return { s: Math.cos(s.yaw) * X - Math.sin(s.yaw) * Z, r: -Math.sin(s.yaw) * X - Math.cos(s.yaw) * Z, at: [s.x, s.y, s.z, d].map(q => +q.toFixed(1)).join(' '), jump: s.ground && d < 3 && s.to.top > s.y + .3 }; });
    if (touch) { const p = { ...o, x: o.x + m.s * 55, y: o.y - m.r * 55 }; await send('touchMove', [p]); if (m.jump) { await send('touchStart', [p, J]); await page.waitForTimeout(40); await send('touchEnd', []); await send('touchStart', [o]); await send('touchMove', [p]); } }
    else { for (const [k, on] of [['w', m.r > .2], ['s', m.r < -.2], ['d', m.s > .2], ['a', m.s < -.2]]) { if (on && !keys.has(k)) { keys.add(k); await page.keyboard.down(k); } if (!on && keys.has(k)) { keys.delete(k); await page.keyboard.up(k); } } if (m.jump) await t.key(' ', 40); }
    if (m.jump && logs++ < 6) t.log(`jump from ${m.at}`);
    if (i === 3) await t.shot(`${await step(page)}b-doing`);
    await page.waitForTimeout(30);
  }
  if (touch) await send('touchEnd', []); for (const k of keys) await page.keyboard.up(k);
}
/* the test machine draws 3D in software: play on the game's own Fast graphics */
const start = async page => { const g = page.locator('#start .gfxBtn'); if (/Fancy/.test(await g.textContent())) await g.evaluate(b => b.click()); await page.locator('#play').click(); };
export default {
  name: 'Tree Topper', root: 'tree-topper/www', orient: 'portrait', wait: 60000, settle: 4000, start,
  steps: [1, 2, 3].map(n => (page, t) => climb(page, t, async () => (await step(page)) !== n)),
  saves: { 'pedro-tree-topper-v1': { cp: 12, got: [0, 1, 2, 4], time: 96.4, best: 0, wins: 1, diff: 'normal', bests: { normal: 171.2 }, bank: 34, owned: ['classic'], outfit: 'classic', runDiff: 'normal', stats: { jumps: 140, wins: 1 }, badges: ['star1', 'win1'], maxWon: 1, won1: true, fast: true } },
  patch: { 'index.html': s => s.replace('Yi=i?1:', 'Yi=i?.6:').replace('else Fr.render()', 'else (window.__f=(window.__f||0)+1)%20||Fr.render()') /* software drawing takes a second per picture: draw every 20th, so the game itself runs at normal speed */
    .replace('location.hash==="#debug"&&', 'window.__T=()=>{let p=xe===Ue[0]?Ue[1]:xe===Ue[1]?Ue[2]:xe?xe:(U.y<1.3||ie?Ue[0]:__T.p||Ue[0]);__T.p=p;return{x:U.x,y:U.y,z:U.z,yaw:Oe,ground:ie,state:De,paused:ts,two:Ee,to:{x:p.c.x,z:p.c.z,top:p.c.y+(p.hh||p.r)}}};location.hash==="#debug"&&') },
  after: async (page, t) => {
    t.ok(await page.evaluate(() => __T().state === 'play' && !__T().paused), 'the climb goes on'); await t.shot('5-climb');
  },
  walkAll: true,
  startReturning: async page => { const c = page.locator('#continue'); if (await c.isVisible()) await c.click(); else await start(page); },
  replay: async (page, t) => { await start(page); await page.waitForTimeout(500); await page.locator('#pauseBtn').click(); await page.waitForTimeout(400); await t.shot('6a-pause'); await page.locator('#learnBtn').click(); },
};
