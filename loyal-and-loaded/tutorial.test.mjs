// The 3D battle royale: plane, move and look, shoot. The 2D version has its own test in tutorial-2d.test.mjs.
const mid = async (page, sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const step = page => page.evaluate(() => TutorialKit.step());
const health = page => page.locator('#health-val').innerText();
const deploy = async page => { await page.waitForFunction(() => window.__llReady === true, null, { timeout: 90000 }); await page.locator('#gfx-select [data-gfx="low"]').click(); await page.locator('#start-btn').click(); };
export default {
  name: 'Loyal & Loaded 3D', root: 'loyal-and-loaded/www', url: 'game3d/index.html', orient: 'landscape', wait: 90000, settle: 3000,
  start: deploy,
  steps: [
    async (page, t) => {
      await page.evaluate(() => llPause()); await page.waitForTimeout(1200); await t.shot('1b-paused');
      t.ok(await page.evaluate(() => getComputedStyle(document.querySelector('#tutorial-kit').shadowRoot.querySelector('.v')).visibility === 'hidden'), 'pausing (Android Back) hides the step');
      await page.locator('#start-btn').click(); await page.waitForTimeout(1200); await t.tap(...await mid(page, '#tc-jump')); },
    async (page, t) => { const [x, y] = await mid(page, '#tc-move'), v = page.viewportSize();
      for (let i = 0; i < 12 && await step(page) === 2; i++) { await t.drag(x, y, x + 20, y - 55, 200, 2500); await t.drag(v.width * .4, v.height * .5, v.width * .62, v.height * .5, 500, 200); if (!i) await t.shot('2b-moving'); await page.waitForTimeout(700); } },
    async (page, t) => { t.ok(await health(page) === '100', 'nobody hurt the player during the tutorial'); const p = await mid(page, '#tc-fire'); for (let i = 0; i < 8 && await step(page) === 3; i++) { await t.drag(p[0], p[1], p[0] + 1, p[1], 100, 900); if (!i) await t.shot('3b-firing'); await page.waitForTimeout(900); } }
  ],
  saves: { ll_quality: 'low', ll_settings: { sens: 1.2, playerSkin: 'desert' } },
  after: async (page, t) => { t.ok(await page.evaluate(() => llRunning()), 'the match goes on'); },
  replay: async (page, t) => { await page.waitForFunction(() => window.__llReady === true, null, { timeout: 90000 }); await page.locator('#settings-btn').click(); await page.locator('#tutorial-btn').scrollIntoViewIfNeeded(); await page.waitForTimeout(400); await t.shot('5-settings'); await page.locator('#tutorial-btn').click(); }
};
