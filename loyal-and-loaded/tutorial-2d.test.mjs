// The 2D version: move, look, shoot. On a computer the same steps are done with keys and mouse.
const mid = async (page, sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const step = page => page.evaluate(() => TutorialKit.step());
const deploy = page => page.locator('#start-btn').click();
export default {
  name: 'Loyal & Loaded 2D', root: 'loyal-and-loaded/www', url: 'game/index.html', orient: 'landscape', walkAll: true,
  start: deploy,
  steps: [
    async (page, t) => {
      await page.evaluate(() => llPause()); await page.waitForTimeout(500); if (t.size === 'phone') await t.shot('1b-paused');
      t.ok(await page.waitForFunction(() => getComputedStyle(document.querySelector('#tutorial-kit').shadowRoot.querySelector('.v')).visibility === 'hidden', null, { timeout: 8000 }).then(() => true, () => false), 'pausing (Android Back) hides the step');
      if (t.size === 'desktop') await page.waitForTimeout(1500); await deploy(page); await page.waitForTimeout(600);
      if (t.size === 'desktop') return t.key('KeyW', 1500);
      const [x, y] = await mid(page, '#tc-move'); for (let i = 0; i < 8 && await step(page) === 1; i++) { await t.drag(x, y, x + (i % 2 ? 50 : 0), y - 50, 200, 1200); await page.waitForTimeout(600); } },
    async (page, t) => { const v = page.viewportSize(); for (let i = 0; i < 8 && await step(page) === 2; i++) { const a = i % 2 ? .35 : .6, b = i % 2 ? .6 : .35;
      if (t.size === 'desktop') { await page.mouse.move(v.width * a, v.height * .5); await page.mouse.move(v.width * b, v.height * .5, { steps: 15 }); } else await t.drag(v.width * a, v.height * .5, v.width * b, v.height * .5, 400); await page.waitForTimeout(700); } },
    async (page, t) => { t.ok(await page.locator('#health-val').innerText() === '100' && await page.locator('#armor-val').innerText() === '100', 'nobody hurt the player during the tutorial');
      const p = t.size === 'desktop' ? [640, 400] : await mid(page, '#tc-fire'); for (let i = 0; i < 8 && await step(page) === 3; i++) { await t.drag(p[0], p[1], p[0] + 1, p[1], 100, 500); if (!i && t.size === 'phone') await t.shot('3b-firing'); await page.waitForTimeout(700); } }
  ],
  saves: { ll_quality: 'low', ll_settings: { sens: 1.2, playerSkin: 'desert' } },
  after: async (page, t) => {
    t.ok(await page.evaluate(() => llRunning()), 'the match goes on'); if (t.size !== 'phone') return;
    const back = page.url(); await page.goto(back.replace('/game/', '/game3d/')); await page.waitForFunction(() => window.__llReady === true, null, { timeout: 90000 });
    await page.locator('#gfx-select [data-gfx="low"]').click(); await page.locator('#start-btn').click(); await page.waitForTimeout(3000);
    t.ok(await page.evaluate(() => !TutorialKit.active() && llRunning()), 'the 3D version does not show a second tutorial'); await t.shot('5-3d-no-tutorial'); await page.goto(back);
  },
  replay: async (page, t) => { await page.locator('#tutorial-btn').click(); if (t.size !== 'desktop') return; await page.waitForTimeout(1500); await t.key('Enter'); await page.waitForTimeout(300); t.ok(!(await page.evaluate(() => TutorialKit.active())) && await page.evaluate(() => llRunning()), 'on a computer Enter skips it'); await page.evaluate(() => llPause()); await page.waitForTimeout(1500); await page.locator('#tutorial-btn').click(); }
};
