export default {
  name: "Santa's Big Night", root: 'santas-big-night/www', orient: 'portrait',
  start: page => page.locator('button[data-a="play"]').click(),
  steps: [
    (page, t) => page.locator('#panel button[data-a="plus"]').first().click(),
    async (page, t) => { const b = await page.locator('#cv').boundingBox(); const p = await page.evaluate(() => { const h = document.querySelector('#tutorial-kit').shadowRoot.querySelector('.hand'); return { x: parseFloat(h.style.left) + 21, y: parseFloat(h.style.top) + 3 }; }); for (let i = 0; i < 4; i++) { await t.tap(p.x, p.y); await page.waitForTimeout(250); }
      /* get to the flight the way a player does: load the sleigh, take off */
      await page.waitForTimeout(700); await t.shot('2b-between'); await page.locator('button[data-a="fly"]').click(); await page.waitForTimeout(500); await page.locator('button[data-a="fly1"],button[data-a="fly2"]').first().click(); await page.waitForTimeout(500); const f = page.locator('button[data-a="fly2"]'); if (await f.count()) await f.click(); },
    async (page, t) => { const v = page.viewportSize(); const cx = v.width / 2, cy = v.height * .74; for (let i = 0; i < 10 && await page.evaluate(() => TutorialKit.active()); i++) { const a = [[70, 40], [0, 70], [-70, 30], [60, -30], [70, 20]][i % 5]; await t.drag(cx, cy, cx + a[0], cy + a[1], 300, 1600); if (!i) await t.shot('3b-flying'); } }
  ],
  saves: { 'pedro-santas-big-night-v1': { night: 3, cookies: 40, elves: 4, wsT: 0, phase: 'workshop', assign: {}, stock: {}, up: {}, stars: { 1: 3, 2: 2 }, seen: {}, tipWs: true, tipNight: true } },
  after: async (page, t) => t.ok(await page.evaluate(() => !!document.querySelector('#cv')), 'the game is running'),
};
