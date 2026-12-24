// Moatwarden: drag to look around, hire a spearman, plant a farm.
const S = p => p.evaluate(() => ({ units: __sk.units.filter(u => u.team === 0 && u.type === 'spear').length, farms: __sk.S.farms, wave: __sk.S.waveT, frozen: __sk.tut.freeze }));
const ready = p => p.waitForFunction(() => document.getElementById('loading').textContent === '' && window.__sk, null, { timeout: 90000 });
const tabThen = async (page, t, tab, sel, n) => { await page.locator(`#nav [data-p=${tab}]`).click(); await page.waitForSelector(`#sheet ${sel}`); await page.waitForTimeout(1500); await t.shot(n); await page.locator(`#sheet ${sel}`).click(); };
let s0;
async function goOn(page) { await ready(page); if (await page.locator('#bContinue').isVisible()) await page.locator('#bContinue').click(); else { await page.locator('#bNew').click(); await page.locator('#cYes').click(); } }
export default {
  name: 'Moatwarden', root: 'moatwarden/www', url: 'index.html?debug=1', orient: 'portrait', wait: 90000, settle: 3000,
  start: async page => { await ready(page); await page.locator('#bNew').click(); await page.waitForTimeout(300); await page.locator('#cYes').click(); },
  startReturning: goOn,
  steps: [
    async (page, t) => { s0 = await S(page); t.ok(s0.frozen, 'the first attack waits'); const v = page.viewportSize(); await t.drag(v.width * .7, v.height * .5, v.width * .25, v.height * .5, 900); },
    async (page, t) => { await tabThen(page, t, 'army', '[data-act="rec:spear"]', '2b-army'); },
    async (page, t) => { await tabThen(page, t, 'build', '[data-act=farm]', '3b-build'); }
  ],
  saves: { /* a kingdom from the version with the old seven-step guide, stopped halfway */
    'pedro-stonekeep-settings': { quality: 'low', sound: true, diff: 'easy' },
    'pedro-stonekeep': { v: 2, diff: 'easy', gold: 240, food: 160, stone: 120, treasure: 4, people: 16, time: 130, waveN: 0, waveT: 240, army: { spear: 7, knight: 1, archer: 3 }, wallArchers: 4, tutI: 3 }
  },
  after: async (page, t) => { const s = await S(page); t.ok(!s.frozen, 'the game goes on: the clock to the first attack runs'); if (s0 && s.farms > s0.farms) t.ok(s.units > s0.units, 'a spearman and a farm are really there'); await page.waitForTimeout(3000); t.ok((await S(page)).wave < s.wave, 'the first attack comes nearer'); await t.shot('5-later'); },
  replay: async page => { await goOn(page); await page.waitForTimeout(1500); await page.locator('#menuBtn').click(); await page.locator('[data-m=help]').click(); await page.locator('#bTut').click(); }
};
