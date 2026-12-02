// 28.01 scenario for tools/sparkle/play.js (wrong answers first everywhere)
module.exports = {
  games: ['.nc-wd', '.nc-pb', '.nc-aq', '.nc-wu', '.nc-bz'],
  gathered: ['SHARE OUT 100 DROPS', 'DIP THE SALT METER', 'DRILL A FLORIDA WELL', 'A DAY OF WATER', '100 BEANS, THEN ZOOM IN'],
  again: ['.nc-pb-again', '.nc-aq-again', '.nc-wu-again', '.nc-bz-again'],
  async afterAgain(t) {
    return t.page.evaluate(() => ({
      pb: !document.querySelector('.nc-pb').classList.contains('nc-done') && !document.querySelector('.nc-pb-card.dipped'),
      aq: !document.querySelector('.nc-aq').classList.contains('nc-done') && !document.querySelector('.nc-aq-pump').disabled,
      wu: !document.querySelector('.nc-wu').classList.contains('nc-done') && !document.querySelector('.nc-wu-u.in'),
      bz: !document.querySelector('.nc-bz').classList.contains('nc-done') && document.querySelector('.nc-bz-z1').hidden,
    }));
  },
  async persist(t) {
    return t.page.evaluate(() => ({
      drops: document.querySelector('.nc-wd').classList.contains('nc-wd-locked') && /All 100/.test(document.querySelector('.nc-wd-left').textContent),
      revealed: !document.querySelector('.nc-wd-truth').hidden && document.querySelectorAll('.nc-wd-real:not([hidden])').length === 4,
      probe: document.querySelector('.nc-pb').classList.contains('nc-done') && document.querySelectorAll('.nc-pb-card.ok').length === 6,
      well: document.querySelector('.nc-aq').classList.contains('nc-done'),
      use: document.querySelector('.nc-wu').classList.contains('nc-done') && document.querySelectorAll('.nc-wu-u.in').length === 5,
      beans: document.querySelector('.nc-bz').classList.contains('nc-done') && !document.querySelector('.nc-bz-z2').hidden,
    }));
  },
  async scenario(t) {
    const { page: p, ok } = t;
    const cupBtn = (k, d) => `.nc-wd-cup[data-k="${k}"] .nc-wd-b[data-d="${d}"]`;
    /* Warm-Up: 100 drops */
    await t.center('.nc-wd-cups'); await t.clearNotes();
    ok(await p.locator('.nc-wd-save').isDisabled(), 'drops: save disabled at start');
    ok(await p.locator(cupBtn('ocean', '-1')).isDisabled(), 'drops: minus disabled at 0');
    for (let i = 0; i < 6; i++) await t.tap(cupBtn('ocean', '10'));
    for (let i = 0; i < 2; i++) await t.tap(cupBtn('ice', '10'));
    await t.tap(cupBtn('ground', '10'));
    await t.tap(cupBtn('lakes', '10')); await t.tap(cupBtn('lakes', '-1'));
    ok(/1 drops left|1 drop/.test(await t.txt('.nc-wd-left')) && await p.locator('.nc-wd-save').isDisabled(), 'drops: 99 placed, save still off');
    await t.tap(cupBtn('lakes', '1'));
    ok(await p.locator(cupBtn('ocean', '1')).isDisabled(), 'drops: plus disabled with none left');
    ok(!(await p.locator('.nc-wd-save').isDisabled()), 'drops: save on at 100');
    await p.locator('#pred-1').fill('I think most water is in the ocean, and a lot is in lakes and rivers.');
    await t.tap('.nc-wd-save'); ok(await p.evaluate(() => document.querySelector('.nc-wd').classList.contains('nc-wd-locked')), 'drops: locked after save');
    await t.tap('.nc-wd-edit'); ok(!(await p.evaluate(() => document.querySelector('.nc-wd').classList.contains('nc-wd-locked'))), 'drops: change it unlocks');
    await t.tap('.nc-wd-save'); await t.center('.nc-wd'); await t.shot('drops');
    /* Part 1: Cook's page + salt meter */
    await t.tab('lesson');
    await t.tap('.nc-src-hl', 0); ok(/Not that one/.test(await t.txt('.nc-src-asks')), 'source: wrong line gives hint');
    await t.tap('.nc-src-hl', 3); await t.tap('.nc-src-hl', 5);
    ok(await p.evaluate(() => document.querySelectorAll('.nc-ask-done').length === 2), 'source: both hunts found');
    await t.center('.nc-src'); await t.shot('source');
    await t.tap('.nc-pb-card[data-k="ocean"] .nc-pb-p[data-v="salty"]'); ok(/Dip the meter/.test(await t.txt('.nc-pb-fb')), 'probe: pick before dipping refused');
    await t.center('.nc-pb-cards'); await t.clearNotes();
    const tb = await t.box('.nc-pb-tip'), ob = await t.box('.nc-pb-card[data-k="ocean"] img');
    await t.drag(tb.x + tb.width / 2, tb.y + tb.height / 2, ob.x + ob.width / 2, ob.y + ob.height / 2);
    ok(/35 grams/.test(await t.txt('.nc-pb-now')), 'probe: dragged meter reads the ocean ' + await t.txt('.nc-pb-now'));
    await t.tap('.nc-pb-card[data-k="ocean"] .nc-pb-p[data-v="fresh"]'); ok(/too salty/.test(await t.txt('.nc-pb-fb')), 'probe: ocean called fresh gets a hint');
    await t.tap('.nc-pb-card[data-k="ocean"] .nc-pb-p[data-v="salty"]'); ok(/✅/.test(await t.txt('.nc-pb-fb')), 'probe: ocean too salty');
    await t.center('.nc-pb-lab'); await t.shot('probe-ocean');
    for (const k of ['iceberg', 'meltwater', 'river', 'spring', 'tap']) {
      await t.tap(`.nc-pb-card[data-k="${k}"] .nc-pb-dip`);
      if (k === 'iceberg') { await t.tap(`.nc-pb-card[data-k="${k}"] .nc-pb-p[data-v="salty"]`); ok(/counts as fresh/.test(await t.txt('.nc-pb-fb')), 'probe: iceberg called salty gets a hint'); }
      await t.tap(`.nc-pb-card[data-k="${k}"] .nc-pb-p[data-v="fresh"]`); ok(/✅/.test(await t.txt('.nc-pb-fb')), 'probe: ' + k + ' fresh');
    }
    await t.opt('.nc-pb-ask', 'froze the salt out'); ok(/🤔/.test(await t.txt('.nc-pb-afb')), 'probe: why wrong first');
    await t.opt('.nc-pb-ask', 'glaciers are made of snow'); ok(await t.vis('.nc-pb-wow'), 'probe: wow');
    await t.center('.nc-pb-cards'); await t.shot('probe');
    /* Part 2: drill a well */
    await t.tap('.nc-aq-pump'); ok(/dry sand/.test(await t.txt('.nc-aq-fb')), 'well: pumping at the surface refused');
    await p.locator('.nc-aq-range').fill('20'); await t.tap('.nc-aq-pump'); ok(/thin and close/.test(await t.txt('.nc-aq-fb')), 'well: sand gets a hint');
    await p.locator('.nc-aq-range').fill('80'); await t.tap('.nc-aq-pump'); ok(/Clay/.test(await t.txt('.nc-aq-fb')), 'well: clay gets a hint');
    await t.tap('.nc-aq-down'); ok(/90 feet/.test(await t.txt('.nc-aq-read')), 'well: drill button +10 ft');
    await t.center('.nc-aq-stage'); await t.clearNotes();
    const sv = await t.box('.nc-aq-stage svg'); await t.drag(sv.x + sv.width * 0.33, sv.y + sv.height * 0.2, sv.x + sv.width * 0.33, sv.y + sv.height * 0.62);
    ok(/Limestone/.test(await t.txt('.nc-aq-read')), 'well: dragged down into the limestone ' + await t.txt('.nc-aq-read'));
    await t.tap('.nc-aq-pump'); await p.waitForTimeout(1900);
    ok(/Floridan aquifer/.test(await t.txt('.nc-aq-fb')) && /rises/.test(await t.txt('.nc-aq-fb')), 'well: water found and rises');
    await t.center('.nc-aq-stage'); await t.shot('well');
    await t.opt('.nc-aq-ask', 'adds salt'); ok(/🤔/.test(await t.txt('.nc-aq-afb')), 'well: clay question wrong first');
    await t.opt('.nc-aq-ask', 'slows down water'); ok(await t.vis('.nc-aq-wow'), 'well: wow');
    /* Part 3: a day of water */
    await t.opt('.nc-wu-guess', 'Drink 8 glasses'); ok(await t.vis('.nc-wu-play'), 'use: tank opens after the pick');
    await t.tap('.nc-wu-u[data-k="shower"]'); await t.tap('.nc-wu-u[data-k="toilet"]');
    await t.center('.nc-wu-row'); await t.clearNotes();
    const ub = await t.box('.nc-wu-u[data-k="teeth"]'), kb = await t.box('.nc-wu-tank');
    await t.drag(ub.x + ub.width / 2, ub.y + ub.height / 2, kb.x + kb.width / 2, kb.y + kb.height / 2);
    ok(await p.locator('.nc-wu-u.in').count() === 3, 'use: dragged into the tank');
    await t.tap('.nc-wu-u[data-k="dishes"]'); await t.tap('.nc-wu-u[data-k="drink"]');
    ok(/47.3 gallons/.test(await t.txt('.nc-wu-total')) && /shower/.test(await t.txt('.nc-wu-fb')), 'use: total 47.3 and the shower is biggest ' + await t.txt('.nc-wu-total'));
    await t.center('.nc-wu-row'); await t.shot('use');
    await t.tap('.nc-wu-saver'); ok(/33.4 gallons/.test(await t.txt('.nc-wu-total')), 'use: savers ' + await t.txt('.nc-wu-total'));
    await t.opt('.nc-wu-ask', 'Drinking water'); ok(/🤔/.test(await t.txt('.nc-wu-afb')), 'use: wrong first');
    await t.opt('.nc-wu-ask', 'Laundry'); ok(await t.vis('.nc-wu-wow'), 'use: wow');
    /* Part 4: beans and zoom */
    await t.tap('.nc-bz-z1go'); ok(/97 in OCEAN/.test(await t.txt('.nc-bz-fb')), 'beans: zoom refused before the cups are right');
    const bb = (k, d) => `.nc-bz-cup[data-k="${k}"] .nc-bz-b[data-d="${d}"]`;
    for (let i = 0; i < 9; i++) await t.tap(bb('ocean', '10'));
    for (let i = 0; i < 7; i++) await t.tap(bb('ocean', '1'));
    await t.tap(bb('ice', '1')); await t.tap(bb('ice', '1')); await t.tap(bb('else', '1'));
    ok(/0 beans left/.test(await t.txt('.nc-bz-pile')), 'beans: 100 placed');
    await t.tap('.nc-bz-z1go'); ok(await t.vis('.nc-bz-z1'), 'beans: zoom 1 opens');
    await t.tap('.g1 .nc-bz-cell', 0); ok(/Groundwater/.test(await t.txt('.nc-bz-z1fb')), 'beans: groundwater crumb names itself');
    await t.tap('.g1 .nc-bz-cell.zoom'); ok(await t.vis('.nc-bz-z2'), 'beans: zoom 2 opens');
    await t.tap('.g2 .nc-bz-cell', 0); ok(/orange/.test(await t.txt('.nc-bz-z2fb')), 'beans: wrong speck gets a hint');
    const ri = await p.evaluate(() => [...document.querySelectorAll('.g2 .nc-bz-cell')].findIndex(c => c.getAttribute('aria-label') === 'Rivers'));
    await t.tap('.g2 .nc-bz-cell', ri); ok(/one speck/.test(await t.txt('.nc-bz-z2fb')), 'beans: river speck found');
    ok(/you 10, real less than 1/.test(await t.txt('.nc-bz-rows')), 'beans: Warm-Up drops compared');
    ok(await p.evaluate(() => !document.querySelector('.nc-wd-truth').hidden), 'beans: Warm-Up revealed');
    await t.opt('.nc-bz-twist', 'half the jug'); ok(/🤔/.test(await t.txt('.nc-bz-tfb')), 'beans: twist wrong first');
    await t.opt('.nc-bz-twist', 'About 5 drops'); ok(await p.evaluate(() => document.querySelector('.nc-bz').classList.contains('nc-done')), 'beans: done');
    await t.center('.nc-bz-z2'); await t.shot('beans');
  },
};
