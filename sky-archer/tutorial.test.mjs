/* one finger that can stay down between steps: pull back, look at the bubble, then let go */
const fingers = new WeakMap();
async function finger(page, t) {
  if (fingers.has(page)) return fingers.get(page);
  const cdp = await page.context().newCDPSession(page), send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] }), mouse = t.size === 'desktop';
  const f = mouse ? { down: async (x, y) => { await page.mouse.move(x, y); await page.mouse.down(); }, move: (x, y) => page.mouse.move(x, y, { steps: 6 }), up: () => page.mouse.up() }
    : { down: (x, y) => send('touchStart', { x, y }), move: (x, y) => send('touchMove', { x, y }), up: () => send('touchEnd') };
  fingers.set(page, f); return f;
}
const step = page => page.evaluate(() => TutorialKit.step());
const pull = page => page.evaluate(() => { const a = __S().aim(); return { dx: -Math.cos(a) * 140, dy: -Math.sin(a) * 140 }; });
const start = async page => { const v = page.viewportSize(); return { x: v.width * .5, y: v.height * .5 }; };
async function shootUntil(page, t, over) {
  const f = await finger(page, t), o = await start(page);
  for (let i = 0; i < 40 && !(await over()); i++) {
    if (await page.evaluate(() => __S().state === 'fight' && __S().ready)) { const d = await pull(page); await f.down(o.x, o.y); await f.move(o.x + d.dx, o.y + d.dy); await page.waitForTimeout(120); await f.up(); }
    await page.waitForTimeout(500);
  }
}
export default {
  name: 'Sky Archer', root: 'sky-archer/www', orient: 'landscape', walkAll: true,
  start: page => page.locator('#playB').click(),
  steps: [
    async (page, t) => { const f = await finger(page, t), o = await start(page); await page.waitForTimeout(900); await t.shot('1b-hand');
      await f.down(o.x, o.y); await f.move(o.x - 60, o.y + 20); await f.move(o.x - 120, o.y + 40); await page.waitForTimeout(1500); await t.shot('1c-pulled'); },
    async (page, t) => { const f = await finger(page, t), o = await start(page), d = await pull(page); await f.move(o.x + d.dx, o.y + d.dy); await page.waitForTimeout(200); await f.up(); await page.waitForTimeout(1800);
      t.ok(await page.evaluate(() => __S().foeShots === 0), 'nobody shoots at the player before the third step'); await shootUntil(page, t, async () => (await step(page)) !== 2); },
    async (page, t) => { if (t.size === 'desktop') return t.key(' '); const b = await page.locator('#jumpB').boundingBox(); await t.tap(b.x + b.width / 2, b.y + b.height / 2); }
  ],
  saves: { 'pedro-sky-archer-v1-active': 1, 'pedro-sky-archer-v1-slot1': { level: 6, best: 6, coins: 420, up: { dmg: 2, rate: 1 }, bows: [0, 1], bow: 1, seen: { start: 1, tut: 1 }, stats: { heads: 9, kills: 11, dailies: 0 } } },
  patch: { 'index.html': s => s.replace('/* ---------- special arrows ---------- */', "window.__S=()=>({state,paused,level:save.level,story:!$('ovStory').hidden,shop:!$('ovShop').hidden,ready:player.rl<=0,foeShots:window.__foe||0,aim:()=>{const e=enemies.find(q=>!q.dead);return e?aimAt(player,e.x,e.y-40*e.big,PS.speed):-.3}});\n/* */")
    .replace("e.aiming=true;e.draw=0;gapT=ES.gap+.7", "window.__foe=(window.__foe||0)+(TutorialKit.active()&&TutorialKit.step()<3?1:0);e.aiming=true;e.draw=0;gapT=ES.gap+.7") },
  after: async (page, t) => {
    t.ok(await page.evaluate(() => __S().state === 'fight' && !__S().paused), 'the fight goes on');
    if (t.size !== 'phone') return;
    t.ok(await page.evaluate(() => skyBack() === true && __S().paused), 'Android Back still pauses the fight'); await page.locator('#resumeB').click();
    if (!t.ok(await page.evaluate(() => TutorialKit.active()) === false, 'no tutorial left over')) return;
    if (await page.evaluate(() => !TutorialKit.seen())) return;
    await shootUntil(page, t, () => page.evaluate(() => __S().shop || !document.querySelector('#ovLost').hidden));
    if (await page.evaluate(() => __S().shop)) { await t.shot('5-shop'); await page.locator('#nextB').click(); await page.waitForTimeout(500); t.ok(await page.evaluate(() => __S().story), 'the story comes after the first win'); await t.shot('5b-story'); await page.locator('#stSkip').click(); await page.waitForTimeout(500); t.ok(await page.evaluate(() => __S().state === 'fight' && __S().level === 2 && !TutorialKit.active()), 'then the second fight starts'); }
    else t.log('lost the first fight, story not checked');
  },
  replay: async (page, t) => { await page.locator('#helpB').click(); await t.shot('6a-help'); await page.locator('#learnB').click(); },
};
