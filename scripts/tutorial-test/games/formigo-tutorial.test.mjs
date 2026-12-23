// Formigo: tap to help the queen dig, drop sugar on the grass, dig a room.
const state = p => p.evaluate(() => { const S = __S(); return S ? { phase: S.phase, dig: S.dig.length, speed: S.speed, preds: S.preds.length } : null; });
const step = p => p.evaluate(() => TutorialKit.active() ? TutorialKit.step() : 0);
const hand = p => p.evaluate(() => { const h = document.querySelector('#tutorial-kit').shadowRoot.querySelector('.hand'); return h && h.style.display !== 'none' ? { x: parseFloat(h.style.left) + 21, y: parseFloat(h.style.top) + 3 } : null; });
const bubbleY = p => p.evaluate(() => document.querySelector('#tutorial-kit').shadowRoot.querySelector('.b').getBoundingClientRect().top);
async function start(page) {
  await page.locator('#bStart').click();
  await page.waitForTimeout(300); /* a jungle that was started before asks first: Continue */
  if (await page.evaluate(() => !document.querySelector('#sheet').hidden)) await page.locator('#sheet .opt.primary').first().click();
}
export default {
  name: 'Formigo', root: 'www', orient: 'both', wait: 60000, start,
  steps: [
    async (page, t) => {
      const v = page.viewportSize(), x = v.width / 2, y = v.height * .55;
      for (let i = 0; i < 60 && await step(page) === 1; i++) { await t.tap(x + (i % 3) * 14, y); await page.waitForTimeout(120); if (i === 2) await t.shot('1b-digging'); }
      const wait = async w => { for (let i = 0; i < 400 && (await state(page)).speed !== w; i++) { await page.locator('#bSpeed').click(); await page.waitForTimeout(100); } };
      await wait(4); /* the first babies: the player keeps tapping, nothing of the tutorial is on the screen */
      for (let i = 0; i < 400 && (await state(page)).phase !== 'colony'; i++) { await t.tap(x, y); await page.waitForTimeout(150); if (i === 12) await t.shot('1c-between'); }
      for (let i = 0; i < 4; i++) await t.tap(x, y); /* the player is still tapping when the first worker hatches */
      await wait(1); await page.waitForTimeout(800);
      t.ok(await page.evaluate(() => document.querySelector('#follow').hidden), 'fast taps do not open something else over step 2');
    },
    async (page, t) => { const h = await hand(page); t.ok(!!h && h.y < await bubbleY(page), 'step 2 points at the grass, above the bubble'); await t.tap(h.x, h.y); },
    async (page, t) => {
      await page.locator('#bDig').click(); await page.waitForTimeout(500); await t.shot('3b-rooms');
      t.ok(await page.evaluate(() => document.querySelector('#tutorial-kit').shadowRoot.querySelector('.v').style.visibility === 'hidden'), 'the bubble steps aside while a menu is open');
      await page.locator('#sheet .opt').nth(5).click(); await page.waitForTimeout(900); await t.shot('3c-place');
      const v = page.viewportSize(); /* tap underground, like a player looking for a free spot */
      for (let i = 0; i < 12 && await page.evaluate(() => !document.querySelector('#place').hidden); i++) { await t.tap(v.width * (.25 + .5 * (i % 2)), v.height * (.6 + .04 * (i >> 1))); await page.waitForTimeout(250); }
    }
  ],
  saves: { /* a colony from version 1.2.0, in the middle of the old seven tips */
    'pedro-ant-kingdom-slots': [{ id: 'cold1', name: 'Red Hill', sp: 'fire', day: 4, ants: 23, queens: 1, at: 1766000000000, mode: 'free' }],
    'pedro-ant-kingdom-meta': { badges: {}, owned: [], news: '2026-12-art' }
  },
  patch: { 'index.html': s => s.replace('let placing=null;', 'window.__S=()=>S;let placing=null;') },
  after: async (page, t) => {
    if (await page.evaluate(() => __S() && __S().phase === 'colony')) {
      t.ok(await page.evaluate(() => { const b = document.querySelector('#bPower').getBoundingClientRect(); return b.bottom <= innerHeight && b.top > 0; }), 'the power button is on the screen');
      t.ok((await state(page)).dig > 0, 'the ants have the new room to dig');
      await page.waitForTimeout(4000); await t.shot('5-later'); t.ok(await page.evaluate(() => !document.querySelector('.toast.tip')), 'no other tip right after it');
      /* the same colony as version 1.2.0 saved it, halfway through the old tips: it opens as a finished one */
      const n = await page.evaluate(() => { Object.assign(__S(), { tut: 3, _tutI: 3, _tutN: 9, tutDig: 1 }); localStorage.removeItem('formigo-tutorial'); return __S().ants.length; });
      await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500); await start(page); await page.waitForTimeout(2500);
      t.ok(await page.evaluate(n => __S() && __S().ants.length >= n && __S().tut === undefined && !TutorialKit.active(), n), 'an old save halfway through the old tips opens cleanly, with no tutorial');
    } else t.ok(await page.evaluate(() => !!__S()), 'the game goes on');
  },
  replay: async page => { await start(page); await page.waitForTimeout(800); await page.locator('#bMenu').click(); await page.locator('#sheet .opt', { hasText: /How to play|Como jogar|Cómo jugar/ }).click(); await page.locator('#sheet .opt', { hasText: /tutorial/ }).click(); }
};
