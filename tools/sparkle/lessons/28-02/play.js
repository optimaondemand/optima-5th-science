// 28.02 scenario for tools/sparkle/play.js (wrong answers first everywhere)
module.exports = {
  games: ['.nc-bk', '.nc-xm', '.nc-ff', '.nc-dr', '.nc-az'],
  gathered: ['MARK YOUR DROPS', 'THE ×10 MACHINE', 'THE FILTER FUNNEL', 'COUNT THE DRIPS', 'ZOOM THE AXIS', 'PART A: MY BAR GRAPH'],
  again: ['.nc-xm-again', '.nc-ff-again', '.nc-dr-again', '.nc-az-again'],
  async afterAgain(t) {
    return t.page.evaluate(() => ({
      xm: !document.querySelector('.nc-xm').classList.contains('nc-done') && !document.querySelector('.nc-xm-tab tr.ok'),
      ff: !document.querySelector('.nc-ff').classList.contains('nc-done') && !document.querySelector('.nc-ff-slot.full'),
      dr: !document.querySelector('.nc-dr').classList.contains('nc-done') && !document.querySelector('.nc-dr-start').hidden,
      az: !document.querySelector('.nc-az').classList.contains('nc-done') && !document.querySelector('.nc-az-check').hidden,
    }));
  },
  async persist(t) {
    return t.page.evaluate(() => ({
      bracket: document.querySelector('.nc-bk').classList.contains('nc-bk-locked') && document.querySelectorAll('.nc-bk-strip i.on').length === 25,
      revealed: !document.querySelector('.nc-bk-truth').hidden && !document.querySelector('.nc-bk-sliver').hidden,
      machine: document.querySelector('.nc-xm').classList.contains('nc-done') && document.querySelectorAll('.nc-xm-tab tr.ok').length === 5,
      funnel: document.querySelector('.nc-ff').classList.contains('nc-done') && document.querySelectorAll('.nc-ff-slot.full').length === 3,
      drip: document.querySelector('.nc-dr').classList.contains('nc-done') && /gallons/.test(document.querySelector('.nc-dr-galsay').textContent),
      axis: document.querySelector('.nc-az').classList.contains('nc-done') && !document.querySelector('.nc-az-cmp').hidden,
    }));
  },
  async scenario(t) {
    const { page: p, ok } = t;
    /* Warm-Up: mark your drops */
    await t.center('.nc-bk-strip'); await t.clearNotes();
    ok(await p.locator('.nc-bk-save').isDisabled(), 'bracket: save disabled before marking');
    const c1 = await p.locator('.nc-bk-strip i').nth(0).boundingBox(), c30 = await p.locator('.nc-bk-strip i').nth(29).boundingBox();
    await t.drag(c1.x + c1.width / 2, c1.y + c1.height / 2, c30.x + c30.width / 2, c30.y + c30.height / 2);
    const n1 = await p.evaluate(() => document.querySelectorAll('.nc-bk-strip i.on').length);
    ok(n1 >= 28 && n1 <= 32, 'bracket: drag marked about 30 drops (' + n1 + ')');
    await t.tap('.nc-bk-b[data-d="-10"]');
    const n2 = await p.evaluate(() => document.querySelectorAll('.nc-bk-strip i.on').length);
    for (let i = n2; i > 25; i--) await t.tap('.nc-bk-b[data-d="-1"]');
    for (let i = n2; i < 25; i++) await t.tap('.nc-bk-b[data-d="1"]');
    ok(/25 of 1,000/.test(await t.txt('.nc-bk-read')), 'bracket: buttons set 25 ' + await t.txt('.nc-bk-read'));
    await p.locator('#pred-1').fill('I think about 25 drops, because lakes and rivers are big but the ocean is bigger.');
    await t.tap('.nc-bk-save'); ok(await p.evaluate(() => document.querySelector('.nc-bk').classList.contains('nc-bk-locked')), 'bracket: locked after save');
    ok(await p.locator('.nc-bk-b[data-d="1"]').isDisabled(), 'bracket: buttons off when saved');
    await t.tap('.nc-bk-edit'); ok(!(await p.evaluate(() => document.querySelector('.nc-bk').classList.contains('nc-bk-locked'))), 'bracket: change it unlocks');
    await t.tap('.nc-bk-save'); await t.center('.nc-bk'); await t.shot('bracket');
    /* Part 1: Cook's page + the ×10 machine */
    await t.tab('lesson');
    await t.tap('.nc-src-hl', 0); ok(/Not that one/.test(await t.txt('.nc-src-asks')), 'source: wrong line gives hint');
    await t.tap('.nc-src-hl', 1); await t.tap('.nc-src-hl', 5);
    ok(await p.evaluate(() => document.querySelectorAll('.nc-ask-done').length === 2), 'source: both hunts found');
    await t.center('.nc-src'); await t.shot('source');
    await t.tap('.nc-xm-run'); ok(/card in the machine/.test(await t.txt('.nc-xm-fb')), 'machine: run empty refused');
    await t.center('.nc-xm-lab'); await t.clearNotes();
    const cb = await t.box('.nc-xm-card[data-k="ocean"]'), mb = await t.box('.nc-xm-hop');
    await t.drag(cb.x + cb.width / 2, cb.y + cb.height / 2, mb.x + mb.width / 2, mb.y + mb.height / 2);
    ok(/Oceans/.test(await t.txt('.nc-xm-hop')), 'machine: dragged card loads');
    await t.tap('.nc-xm-run'); ok(/dial first/.test(await t.txt('.nc-xm-fb')), 'machine: no dial refused');
    await t.tap('.nc-xm-d[data-d="1"]'); await t.tap('.nc-xm-run'); ok(/out of 100/.test(await t.txt('.nc-xm-fb')) && /97 drops/.test(await t.txt('.nc-xm-out')), 'machine: ×1 hint');
    await t.tap('.nc-xm-d[data-d="100"]'); await t.tap('.nc-xm-run'); ok(/9,700/.test(await t.txt('.nc-xm-fb')), 'machine: ×100 hint ' + await t.txt('.nc-xm-out'));
    await t.tap('.nc-xm-d[data-d="10"]'); await t.tap('.nc-xm-run'); ok(/970/.test(await t.txt('.nc-xm-tab tr[data-k="ocean"]')), 'machine: oceans 970 in the table');
    for (const k of ['ice', 'ground', 'lakes', 'air']) { await t.tap(`.nc-xm-card[data-k="${k}"]`); await t.tap('.nc-xm-run'); }
    ok(await p.locator('.nc-xm-tab tr.ok').count() === 5, 'machine: all five rows filled');
    ok(/less than 0.1/.test(await t.txt('.nc-xm-tab tr[data-k="lakes"]')) && /\b7\b/.test(await t.txt('.nc-xm-tab tr[data-k="ground"]')), 'machine: lakes and groundwater values');
    await t.center('.nc-xm-lab'); await t.shot('machine');
    await t.opt('.nc-xm-ask', '10 oceans'); ok(/🤔/.test(await t.txt('.nc-xm-afb')), 'machine: why wrong first');
    await t.opt('.nc-xm-ask', '10 times 100'); ok(await t.vis('.nc-xm-wow'), 'machine: wow');
    /* Part 2: filter funnel */
    await t.center('.nc-ff-lab'); await t.clearNotes();
    const fb1 = await t.box('.nc-ff-f[data-k="frozen"]'), fn = await t.box('.nc-ff-funnel');
    await t.drag(fb1.x + fb1.width / 2, fb1.y + fb1.height / 2, fn.x + fn.width / 2, fn.y + fn.height / 2);
    ok(/982/.test(await t.txt('.nc-ff-left')), 'funnel: dragged frozen filter, 982 left ' + await t.txt('.nc-ff-left'));
    await t.tap('.nc-ff-clear'); ok(/1,000/.test(await t.txt('.nc-ff-left')), 'funnel: empty the funnel');
    await t.tap('.nc-ff-f[data-k="salty"]'); ok(/\b25\b/.test(await t.txt('.nc-ff-left')), 'funnel: salty first leaves 25');
    await t.tap('.nc-ff-f[data-k="frozen"]'); ok(/about 8/.test(await t.txt('.nc-ff-left')), 'funnel: then frozen leaves about 8');
    await t.tap('.nc-ff-f[data-k="under"]'); ok(/about 0.1/.test(await t.txt('.nc-ff-left')), 'funnel: then underground leaves about 0.1');
    ok(await p.evaluate(() => document.querySelectorAll('.nc-ff-dots i.on').length === 0), 'funnel: no whole dots left');
    await t.center('.nc-ff-lab'); await t.shot('funnel');
    await t.opt('.nc-ff-ask', 'frozen filter'); ok(/🤔/.test(await t.txt('.nc-ff-afb')), 'funnel: wrong first');
    await t.opt('.nc-ff-ask', 'salty filter'); ok(await t.vis('.nc-ff-wow'), 'funnel: wow');
    /* Part 3: count the drips */
    await t.center('.nc-dr-play'); await t.clearNotes();
    ok(await p.locator('.nc-dr-tap').isDisabled(), 'drip: tap off before start');
    await t.tap('.nc-dr-start');
    for (let i = 0; i < 3; i++) { await t.tap('.nc-dr-tap'); await p.waitForTimeout(300); }
    await p.waitForTimeout(10600);
    ok(/doesn't match/.test(await t.txt('.nc-dr-fb')) && await t.vis('.nc-dr-re'), 'drip: 3 drips refused, count again');
    await t.tap('.nc-dr-re');
    for (let i = 0; i < 10; i++) { await t.tap('.nc-dr-tap'); await p.waitForTimeout(700); }
    await p.waitForTimeout(3800);
    ok(/10 drips in 10 seconds/.test(await t.txt('.nc-dr-time')), 'drip: 10 counted ' + await t.txt('.nc-dr-time'));
    await t.tap('.nc-dr-row[data-i="0"] .nc-dr-x[data-x="10"]'); ok(/60 seconds/.test(await t.txt('.nc-dr-fb')), 'drip: wrong multiplier hint');
    for (const [i, x] of [[0, 6], [1, 60], [2, 24], [3, 365]]) await t.tap(`.nc-dr-row[data-i="${i}"] .nc-dr-x[data-x="${x}"]`);
    ok(/31,536,000 drips in 1 year/.test(await t.txt('.nc-dr-ladder')), 'drip: scaled to a year');
    await t.tap('.nc-dr-gal'); ok(/2,083 gallons/.test(await t.txt('.nc-dr-galsay')) && /104 eight-minute/.test(await t.txt('.nc-dr-galsay')), 'drip: gallons ' + await t.txt('.nc-dr-galsay'));
    await t.center('.nc-dr-ladder'); await t.shot('drip');
    await t.opt('.nc-dr-ask', 'bucket'); ok(/🤔/.test(await t.txt('.nc-dr-afb')), 'drip: wrong first');
    await t.opt('.nc-dr-ask', 'Fix the leaky'); ok(await t.vis('.nc-dr-wow'), 'drip: wow');
    /* Part 4: zoom the axis */
    await t.center('.nc-az-stage'); await t.clearNotes();
    let ab = await t.box('.nc-az-stage svg');
    const X = (i) => ab.x + ab.width * (58 + (i + 0.5) * 106) / 600, Y = (f) => ab.y + ab.height * (22 + 250 * (1 - f)) / 330;
    await t.drag(X(0), Y(0.3), X(0), Y(0.97));
    ok(/Oceans: 970/.test(await t.txt('.nc-az-read')), 'axis: dragged ocean to 970 ' + await t.txt('.nc-az-read'));
    await t.tap('.nc-az-c[data-i="1"] .nc-az-b[data-d="1"]'); await t.tap('.nc-az-c[data-i="1"] .nc-az-b[data-d="1"]');
    ok(/Ice and glaciers: 20/.test(await t.txt('.nc-az-read')), 'axis: ice 20 with + at ×1');
    await t.tap('.nc-az-c[data-i="3"] .nc-az-b[data-d="1"]'); await t.tap('.nc-az-c[data-i="3"] .nc-az-b[data-d="-1"]');
    ok(/too small/.test(await t.txt('.nc-az-read')), 'axis: lakes too small at ×1');
    await t.tap('.nc-az-check'); ok(/groundwater/.test(await t.txt('.nc-az-fb')), 'axis: check lists what is wrong');
    await t.tap('.nc-az-z[data-i="1"]'); for (let i = 0; i < 7; i++) await t.tap('.nc-az-c[data-i="2"] .nc-az-b[data-d="1"]');
    ok(/Groundwater: 7/.test(await t.txt('.nc-az-read')), 'axis: groundwater 7 at ×10');
    await t.tap('.nc-az-z[data-i="3"]'); await t.center('.nc-az-stage'); await t.clearNotes(); ab = await t.box('.nc-az-stage svg');
    await t.drag(X(3), Y(0.5), X(3), Y(0.07));
    ok(/Lakes and rivers: 0.07/.test(await t.txt('.nc-az-read')), 'axis: dragged lakes to 0.07 at ×1,000 ' + await t.txt('.nc-az-read'));
    await t.tap('.nc-az-c[data-i="4"] .nc-az-b[data-d="1"]');
    await t.center('.nc-az-stage'); await t.shot('axis-zoomed');
    await t.tap('.nc-az-check'); ok(await t.vis('.nc-az-cmp') && /25 of 1,000/.test(await t.txt('.nc-az-rows')), 'axis: graph right, guess compared');
    ok(await p.evaluate(() => !document.querySelector('.nc-bk-truth').hidden), 'axis: Warm-Up revealed');
    await t.opt('.nc-az-twist', 'nobody has ever'); ok(/🤔/.test(await t.txt('.nc-az-tfb')), 'axis: twist wrong first');
    await t.opt('.nc-az-twist', 'so tiny'); ok(await p.evaluate(() => document.querySelector('.nc-az').classList.contains('nc-done')), 'axis: done');
    await t.center('.nc-az'); await t.shot('axis');
    await t.tab('assignment'); await p.locator('#parta-1').fill('Oceans: 970. Ice: 20. Groundwater: 7. Almost all the water is in the ocean.');
  },
};
