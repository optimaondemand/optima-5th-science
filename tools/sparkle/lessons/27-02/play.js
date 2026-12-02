// 27.02 scenario for tools/sparkle/play.js (wrong answers first everywhere)
const at = (p, svgSel, x, y, xMax = 40, yMax = 260) => p.evaluate(([s, x, y, xm, ym]) => {
  const svg = document.querySelector(s); svg.scrollIntoView({ block: 'center' });
  const m = svg.getScreenCTM(), X = 64 + x / xm * 516, Y = 318 - y / ym * 302;
  return [X * m.a + m.e, Y * m.d + m.f];
}, [svgSel, x, y, xMax, yMax]);
module.exports = {
  games: ['.nc-gs', '.nc-ea', '.nc-dv', '.nc-or', '.nc-gp'],
  gathered: ['SKETCH YOUR GUESS', 'HOW MANY EARTHS ACROSS', 'SLIDE THE DIVIDING LINE', 'THE ORBIT RACE', 'PLOT THE PLANETS'],
  again: ['.nc-ea-again', '.nc-dv-again', '.nc-or-again', '.nc-gp-again'],
  async afterAgain(t) {
    return t.page.evaluate(() => ({
      ea: !document.querySelector('.nc-ea').classList.contains('nc-done') && document.querySelectorAll('.nc-ea-e').length === 0,
      dv: !document.querySelector('.nc-dv').classList.contains('nc-done') && !document.querySelector('.nc-dv-line.set'),
      or: !document.querySelector('.nc-or').classList.contains('nc-done') && document.querySelectorAll('.nc-or-table .nc-mt-r').length === 0,
      gp: !document.querySelector('.nc-gp').classList.contains('nc-done') && document.querySelectorAll('.nc-gp-dots circle').length === 0,
    }));
  },
  async persist(t) {
    return t.page.evaluate(() => ({
      sketch: document.querySelector('.nc-gs').classList.contains('nc-gs-locked') && document.querySelector('.nc-gs-line').getAttribute('points').split(' ').length > 5,
      revealed: !document.querySelector('.nc-gs-truth').hidden && document.querySelectorAll('.nc-gs-real circle').length === 8,
      earths: document.querySelector('.nc-ea').classList.contains('nc-done') && document.querySelectorAll('.nc-ea-e').length === 9,
      divide: document.querySelector('.nc-dv').classList.contains('nc-done') && !!document.querySelector('.nc-dv-line.set'),
      race: document.querySelector('.nc-or').classList.contains('nc-done') && document.querySelectorAll('.nc-or-table .nc-mt-r').length === 9,
      plot: document.querySelector('.nc-gp').classList.contains('nc-done') && document.querySelectorAll('.nc-gp-dots circle').length === 8 && !!document.querySelector('.nc-gp-pl'),
    }));
  },
  async scenario(t) {
    const { page: p, ok } = t;
    /* Warm-Up: sketch the guess */
    await t.center('.nc-gs-stage'); await t.clearNotes();
    ok(await p.locator('.nc-gs-save').isDisabled(), 'sketch: save disabled at start');
    let q = await at(p, '.nc-gs-stage svg', 8, 20); await p.mouse.click(q[0], q[1]);
    ok(await p.locator('.nc-gs-save').isDisabled() && /past 25/.test(await t.txt('.nc-gs-sfb')), 'sketch: one short tap cannot be saved');
    const a = await at(p, '.nc-gs-stage svg', 1.2, 2), b = await at(p, '.nc-gs-stage svg', 36, 70);
    await t.drag(a[0], a[1], b[0], b[1]);
    ok(!(await p.locator('.nc-gs-save').isDisabled()), 'sketch: save enabled after drawing past 25');
    ok(/about \d+ Earth years/.test(await t.txt('.nc-gs-read')), 'sketch: readout ' + await t.txt('.nc-gs-read'));
    await p.locator('#pred-1').fill('Farther planets go around more slowly, so their years get longer.');
    await t.tap('.nc-gs-save'); ok(await p.evaluate(() => document.querySelector('.nc-gs').classList.contains('nc-gs-locked')), 'sketch: locked after save');
    await t.tap('.nc-gs-edit'); ok(!(await p.evaluate(() => document.querySelector('.nc-gs').classList.contains('nc-gs-locked'))), 'sketch: change it unlocks');
    await t.tap('.nc-gs-save'); await t.center('.nc-gs'); await t.shot('sketch');
    /* Part 1: Herschel's pages + Earths across */
    await t.tab('lesson');
    await t.tap('.nc-src-hl', 0); ok(/Not that one/.test(await t.txt('.nc-src-asks')), 'source: wrong line gives hint');
    await t.tap('.nc-src-hl', 6); await t.tap('.nc-src-hl', 8);
    ok(await p.evaluate(() => document.querySelectorAll('.nc-ask-done').length === 2), 'source: both hunts found');
    await t.center('.nc-src'); await t.shot('source');
    await t.tap('.nc-ea-check'); ok(/at least one/.test(await t.txt('.nc-ea-fb')), 'earths: empty check refused');
    for (let i = 0; i < 3; i++) await t.tap('.nc-ea-add');
    await t.tap('.nc-ea-check'); ok(/still a gap/.test(await t.txt('.nc-ea-fb')), 'earths: Uranus 3 leaves a gap');
    await t.center('.nc-ea-stage'); await t.clearNotes(); const tb = await t.box('.nc-ea-tray'), sb = await t.box('.nc-ea-stage');
    await t.drag(tb.x + tb.width / 2, tb.y + tb.height / 2, sb.x + sb.width / 2, sb.y + sb.height / 2);
    ok(/4 Earths/.test(await t.txt('.nc-ea-count')), 'earths: drag adds an Earth ' + await t.txt('.nc-ea-count'));
    await t.tap('.nc-ea-add'); await t.tap('.nc-ea-check'); ok(/sticks out/.test(await t.txt('.nc-ea-fb')), 'earths: Uranus 5 sticks out');
    await t.tap('.nc-ea-back'); await t.tap('.nc-ea-check'); ok(/✅/.test(await t.txt('.nc-ea-fb')), 'earths: Uranus 4 is right');
    await t.center('.nc-ea-stage'); await t.shot('earths-uranus');
    ok(await t.vis('.nc-ea-ask') && !(await t.vis('.nc-ea-next')), 'earths: Herschel question before Next');
    await t.opt('.nc-ea-ask', 'shrunk'); ok(/🤔/.test(await t.txt('.nc-ea-afb')), 'earths: Herschel wrong first');
    await t.opt('.nc-ea-ask', 'tiny dot'); ok(/✅/.test(await t.txt('.nc-ea-afb')), 'earths: Herschel right');
    await t.tap('.nc-ea-next');
    for (let i = 0; i < 11; i++) await t.tap('.nc-ea-add');
    await t.tap('.nc-ea-check'); ok(/✅/.test(await t.txt('.nc-ea-fb')) && /11\.2/.test(await t.txt('.nc-ea-fb')), 'earths: Jupiter 11');
    await t.center('.nc-ea-stage'); await t.shot('earths-jupiter');
    await t.tap('.nc-ea-next');
    for (let i = 0; i < 11; i++) await t.tap('.nc-ea-add');
    await t.tap('.nc-ea-check'); ok(/not the rings/.test(await t.txt('.nc-ea-fb')), 'earths: Saturn 11 gets the rings hint');
    for (let i = 0; i < 2; i++) await t.tap('.nc-ea-back');
    await t.tap('.nc-ea-check'); ok(/✅/.test(await t.txt('.nc-ea-fb')), 'earths: Saturn 9');
    ok(await t.vis('.nc-ea-wow'), 'earths: wow after three planets');
    await t.center('.nc-ea-stage'); await t.shot('earths-saturn');
    /* Part 2: dividing line */
    await t.tap('.nc-dv-pick'); ok(/Move the line down/.test(await t.txt('.nc-dv-fb')), 'divide: line after Venus is too high');
    await t.center('.nc-dv-line'); await t.clearNotes();
    const ln = await t.box('.nc-dv-line'), rows = await p.locator('.nc-dv-rows .nc-dv-row').all();
    const r6 = await rows[5].boundingBox();
    await t.drag(ln.x + ln.width / 2, ln.y + ln.height / 2, ln.x + ln.width / 2, r6.y + r6.height + 2);
    ok(await p.evaluate(() => /Saturn/.test(document.querySelector('.nc-dv-line').previousElementSibling.innerText)), 'divide: dragged the line below Saturn');
    ok(/mixed/.test(await t.txt('.nc-dv-groups')), 'divide: groups show mixed');
    await t.tap('.nc-dv-pick'); ok(/Move the line up/.test(await t.txt('.nc-dv-fb')), 'divide: line too low gets a hint');
    await t.tap('.nc-dv-up'); await t.tap('.nc-dv-up');
    await t.center('.nc-dv-table'); await t.shot('divide-line');
    await t.tap('.nc-dv-pick'); ok(/✅/.test(await t.txt('.nc-dv-fb')), 'divide: Mars | Jupiter is right');
    await t.opt('.nc-dv-gap', 'The Sun'); ok(/🤔/.test(await t.txt('.nc-dv-gfb')), 'divide: gap wrong first');
    await t.opt('.nc-dv-gap', 'asteroid belt'); ok(await t.vis('.nc-dv-all'), 'divide: all-eight cards open');
    for (const i of [0, 1, 2]) await t.tap(`.nc-dv-c[data-i="${i}"]`);
    await t.tap('.nc-dv-acheck'); ok(/giants have rings/.test(await t.txt('.nc-dv-afb')), 'divide: rings card refused');
    await t.tap('.nc-dv-c[data-i="1"]'); await t.tap('.nc-dv-acheck'); ok(/not picked yet/.test(await t.txt('.nc-dv-afb')), 'divide: missing card noted');
    await t.tap('.nc-dv-c[data-i="4"]'); await t.tap('.nc-dv-acheck'); ok(await p.evaluate(() => document.querySelector('.nc-dv').classList.contains('nc-done')), 'divide: done');
    await t.center('.nc-dv-groups'); await t.shot('divide');
    /* Part 3: orbit race */
    await t.opt('.nc-or-guess', 'Neptune'); ok(await t.vis('.nc-or-run'), 'race: clock opens after the pick');
    await p.locator('.nc-or-range').fill('0.3'); ok(/Mercury/.test(await t.txt('.nc-or-pop')) && /neptune/.test(await t.txt('.nc-or-pop')), 'race: Mercury first, pick named ' + await t.txt('.nc-or-pop'));
    await t.tap('.nc-or-play'); await p.waitForTimeout(1200); await t.tap('.nc-or-play');
    ok(parseFloat((await t.txt('.nc-or-clock')).replace(/[^\d.]/g, '')) > 0.3, 'race: play moves the clock ' + await t.txt('.nc-or-clock'));
    await t.center('.nc-or-stage'); await t.shot('race-inner');
    ok(!(await t.vis('.nc-or-fast')) || /4 of 8/.test(await t.txt('.nc-or-count')), 'race: fast clock hidden until the inner four lap');
    await p.locator('.nc-or-range').fill('2'); ok(/4 of 8/.test(await t.txt('.nc-or-count')) && await t.vis('.nc-or-fast'), 'race: inner four done, speed-up shown');
    await t.tap('.nc-or-fast'); await p.locator('.nc-or-range').fill('100'); ok(/7 of 8/.test(await t.txt('.nc-or-count')), 'race: by 100 years Uranus is done');
    await t.center('.nc-or-stage'); await t.shot('race-outer');
    await p.locator('.nc-or-range').fill('170'); ok(/8 of 8/.test(await t.txt('.nc-or-count')), 'race: all 8 laps');
    ok(await p.locator('.nc-or-table .nc-mt-r').count() === 9, 'race: lap table has 8 rows');
    await t.opt('.nc-or-ask', 'Bigger planets'); ok(/🤔/.test(await t.txt('.nc-or-afb')), 'race: wrong first');
    await t.opt('.nc-or-ask', 'farther a planet'); ok(await t.vis('.nc-or-wow'), 'race: wow');
    await t.center('.nc-or-table'); await t.shot('race');
    /* Part 4: plot */
    await t.center('.nc-gp-stage'); q = await at(p, '.nc-gp-stage svg', 20, 100); await p.mouse.click(q[0], q[1]);
    ok(/Tap a planet card/.test(await t.txt('.nc-gp-now')), 'plot: tapping the graph first asks for a card');
    await t.tap('.nc-gp-chip[data-k="neptune"]'); q = await at(p, '.nc-gp-stage svg', 30, 40); await p.mouse.click(q[0], q[1]);
    ok(/Not quite/.test(await t.txt('.nc-gp-now')), 'plot: wrong spot gets a hint');
    const P = [['mercury', 0.4, 0.24], ['venus', 0.7, 0.6], ['earth', 1, 1], ['mars', 1.5, 1.9], ['jupiter', 5.2, 11.9], ['uranus', 19.2, 84], ['neptune', 30.1, 165]];
    for (const [k, x, y] of P) {
      await t.tap(`.nc-gp-chip[data-k="${k}"]`);
      q = await at(p, '.nc-gp-stage svg', x, y); await t.clearNotes(); await p.mouse.click(q[0], q[1]);
      ok(/plotted/.test(await t.txt('.nc-gp-now')), 'plot: ' + k);
    }
    await t.clearNotes(); const cb = await t.box('.nc-gp-chip[data-k="saturn"]'); q = await at(p, '.nc-gp-stage svg', 9.5, 29.4);
    await t.drag(cb.x + cb.width / 2, cb.y + cb.height / 2, q[0], q[1]);
    ok(/8 of 8/.test(await t.txt('.nc-gp-count')), 'plot: Saturn dragged, 8 of 8');
    ok(await p.evaluate(() => document.querySelector('.nc-gp-sketch').getAttribute('points').length > 10), 'plot: Warm-Up sketch drawn over the data');
    ok(/Warm-Up sketch/.test(await t.txt('.nc-gp-say')), 'plot: sketch compared');
    await t.opt('.nc-gp-cmp', 'flat line'); ok(/🤔/.test(await t.txt('.nc-gp-sfb')), 'plot: shape wrong first');
    await t.opt('.nc-gp-cmp', 'rises and gets steeper'); ok(await t.vis('.nc-gp-twist'), 'plot: twist opens');
    await t.opt('.nc-gp-twist', 'About 100'); ok(/🤔/.test(await t.txt('.nc-gp-tfb')), 'plot: Pluto wrong first');
    await t.opt('.nc-gp-twist', 'About 250'); ok(await p.evaluate(() => !!document.querySelector('.nc-gp-pl')), 'plot: Pluto plotted');
    ok(await p.evaluate(() => !document.querySelector('.nc-gs-truth').hidden), 'plot: Warm-Up sketch revealed with the real points');
    await t.center('.nc-gp-stage'); await t.shot('plot');
  },
};
