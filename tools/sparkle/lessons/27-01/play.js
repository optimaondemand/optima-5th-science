// 27.01 scenario for tools/sparkle/play.js (wrong answers first everywhere)
module.exports = {
  games: ['.nc-ow', '.nc-cq', '.nc-rs', '.nc-ct', '.nc-ky'],
  gathered: ['WHO ORBITS WHOM', 'COMET OR PLANET', 'WALK THE REAL-SCALE LINE', "POINT THE COMET'S TAIL", 'MY SORTING KEY'],
  again: ['.nc-cq-again', '.nc-rs-again', '.nc-ct-again', '.nc-ky-again'],
  async afterAgain(t) {
    return t.page.evaluate(() => ({ cq: !document.querySelector('.nc-cq').classList.contains('nc-done'), rs: !document.querySelector('.nc-rs').classList.contains('nc-done'), ct: !document.querySelector('.nc-ct').classList.contains('nc-done'), ky: !document.querySelector('.nc-ky').classList.contains('nc-done') && !document.querySelector('.nc-ky-slot[data-i="2"]').classList.contains('full') }));
  },
  async persist(t) {
    return t.page.evaluate(() => ({
      tree: document.querySelectorAll('.nc-ow-tree .nc-ow-card').length === 8 && document.querySelector('.nc-ow').classList.contains('nc-ow-locked'),
      revealed: document.querySelectorAll('.nc-ow-card.bad').length === 1 && document.querySelectorAll('.nc-ow-card.ok').length === 6,
      clues: document.querySelector('.nc-cq').classList.contains('nc-done'),
      scale: document.querySelector('.nc-rs').classList.contains('nc-done') && document.querySelectorAll('.nc-rs-table .nc-mt-r').length === 9,
      tails: document.querySelector('.nc-ct').classList.contains('nc-done'),
      key: document.querySelector('.nc-ky').classList.contains('nc-done') && !document.querySelector('.nc-ky-pl').hidden,
    }));
  },
  async scenario(t) {
    const { page: p, ok } = t;
    const card = (where, k) => `.nc-ow-${where} .nc-ow-card[data-k="${k}"]`;
    /* Warm-Up: orbit tree */
    await t.center('.nc-ow-tree'); await t.clearNotes();
    ok(await p.locator('.nc-ow-save').isDisabled(), 'orbits: save disabled at start');
    await t.tap(card('tree', 'sun'));                       // earth is picked up first
    await t.tap(card('tree', 'sun'));                       // moon → sun (a wrong guess, fixed below)
    await t.tap(card('tree', 'sun'));                       // mars
    await t.tap(card('tree', 'sun'));                       // jupiter
    await t.tap(card('tree', 'jupiter'));                   // ganymede → jupiter
    await t.tap(card('tree', 'mars'));                      // vesta → mars (left wrong on purpose)
    const hb = await t.box(card('tray', 'halley')), sb = await t.box(card('tree', 'sun'));
    await t.drag(hb.x + hb.width / 2, hb.y + hb.height / 2, sb.x + sb.width / 2, sb.y + sb.height / 2);   // drag halley onto the Sun
    ok(await p.locator('.nc-ow-tray .nc-ow-card').count() === 0, 'orbits: all seven placed (one by drag)');
    await t.tap(card('tree', 'jupiter')); await t.tap(card('tree', 'ganymede'));
    ok(/loop/.test(await t.txt('.nc-ow-now')), 'orbits: loop refused');
    await t.tap(card('tree', 'jupiter'));                   // put it down again
    await t.tap(card('tree', 'moon')); await t.tap(card('tree', 'earth'));   // move the Moon under Earth
    ok(await p.evaluate(() => !!document.querySelector('.nc-ow-tree .nc-ow-card[data-k="earth"]').closest('.nc-ow-node').querySelector('.nc-ow-kids .nc-ow-card[data-k="moon"]')), 'orbits: moon moved under earth');
    ok(!(await p.locator('.nc-ow-save').isDisabled()), 'orbits: save enabled');
    await p.locator('#pred-1').fill('Moons go around planets, and planets go around the Sun.');
    await t.tap('.nc-ow-save'); ok(await p.evaluate(() => document.querySelector('.nc-ow').classList.contains('nc-ow-locked')), 'orbits: locked after save');
    await t.tap('.nc-ow-edit'); ok(!(await p.evaluate(() => document.querySelector('.nc-ow').classList.contains('nc-ow-locked'))), 'orbits: change it unlocks');
    await t.tap('.nc-ow-save'); await t.center('.nc-ow'); await t.shot('orbits');
    /* Part 1: Herschel's page + clue meter */
    await t.tab('lesson');
    await t.tap('.nc-src-hl', 2); ok(/Not that one/.test(await t.txt('.nc-src-asks')), 'source: wrong line gives hint');
    await t.tap('.nc-src-hl', 3); await t.tap('.nc-src-hl', 6);
    ok(await p.evaluate(() => document.querySelectorAll('.nc-ask-done').length === 2), 'source: both hunts found');
    await t.center('.nc-src'); await t.shot('source');
    const right = ['Could be either', 'Could be either', 'Points to a planet', 'Points to a planet', 'Points to a planet'];
    for (let i = 0; i < 5; i++) {
      await t.opt('.nc-cq-opts', 'Points to a comet'); ok(/🤔/.test(await t.txt('.nc-cq-fb')), 'clues ' + i + ': wrong hint');
      await t.opt('.nc-cq-opts', right[i]); ok(/✅/.test(await t.txt('.nc-cq-fb')), 'clues ' + i + ': right');
      if (i < 4) await t.tap('.nc-cq-next');
    }
    ok(await p.evaluate(() => document.querySelector('.nc-cq-needle').style.left === '100%'), 'clues: needle at planet');
    await t.opt('.nc-cq-ask', 'A star'); ok(/🤔/.test(await t.txt('.nc-cq-afb')), 'clues: final wrong');
    await t.opt('.nc-cq-ask', 'A new planet'); ok(await t.vis('.nc-cq-wow'), 'clues: wow');
    await t.center('.nc-cq'); await t.shot('clues');
    /* Part 2: real-scale walk */
    await t.opt('.nc-rs-guess', 'About 300 steps'); ok(await t.vis('.nc-rs-walk'), 'scale: walk opens after the guess');
    await p.locator('.nc-rs-range').fill('0.5'); ok(/Mercury/.test(await t.txt('.nc-rs-pop')), 'scale: Mercury pops');
    await t.tap('.nc-rs-go'); await p.waitForTimeout(1200); await t.tap('.nc-rs-go');
    ok(/Venus|Earth/.test(await t.txt('.nc-rs-pop')) || (await t.txt('.nc-rs-steps')) !== '0.5 steps from the Sun', 'scale: walk button moves the walker ' + await t.txt('.nc-rs-steps'));
    await t.center('.nc-rs-view'); await t.shot('scale-inner');
    await p.locator('.nc-rs-range').fill('25'); await t.center('.nc-rs-view'); await t.shot('scale-empty');
    await p.locator('.nc-rs-range').fill('31');
    ok(/8 of 8/.test(await t.txt('.nc-rs-count')), 'scale: all 8 found');
    await t.opt('.nc-rs-ask', 'Next to Jupiter'); ok(/🤔/.test(await t.txt('.nc-rs-afb')), 'scale: wrong first');
    await t.opt('.nc-rs-ask', 'Third from the Sun'); ok(await t.vis('.nc-rs-wow'), 'scale: wow');
    await t.center('.nc-rs-table'); await t.shot('scale');
    /* Part 3: comet tails */
    const aimAt = async (mode) => {
      await t.center('.nc-ct-stage'); await t.clearNotes();
      return p.evaluate(mode => {
        const svg = document.querySelector('.nc-ct svg'), head = svg.querySelector('.nc-ct-now .nc-ct-head'), sun = svg.querySelector('.nc-ct-sun');
        const hx = +head.getAttribute('cx'), hy = +head.getAttribute('cy'), sxx = +sun.getAttribute('cx'), syy = +sun.getAttribute('cy');
        let ang;
        if (mode === 'away') ang = Math.atan2(hy - syy, hx - sxx);
        else if (mode === 'sun') ang = Math.atan2(syy - hy, sxx - hx);
        else { const o = document.querySelector('.nc-ct-orbit'), cx = +o.getAttribute('cx'), cy = +o.getAttribute('cy'), A = +o.getAttribute('rx'), B = +o.getAttribute('ry'); const th = Math.atan2((hy - cy) / B, (hx - cx) / A); ang = Math.atan2(B * Math.cos(th), -A * Math.sin(th)); }
        const m = svg.getScreenCTM(), P = r => [(hx + r * Math.cos(ang)) * m.a + m.e, (hy + r * Math.sin(ang)) * m.d + m.f];
        return P(70).concat(P(30));
      }, mode);
    };
    await t.opt('.nc-ct-lens', 'Short tail'); await t.tap('.nc-ct-check'); ok(/🤔/.test(await t.txt('.nc-ct-fb')), 'tails 1: wrong length hint');
    await t.opt('.nc-ct-lens', 'No tail'); await t.tap('.nc-ct-check'); ok(/✅/.test(await t.txt('.nc-ct-fb')), 'tails 1: no tail far out');
    for (const [i, len, wrong] of [[2, 'Short tail', 'sun'], [3, 'Long tail', 'behind'], [4, 'Short tail', 'behind']]) {
      await t.tap('.nc-ct-next');
      await t.opt('.nc-ct-lens', len);
      let q = await aimAt(wrong); await p.mouse.click(q[0], q[1]); await t.tap('.nc-ct-check');
      ok(/🤔/.test(await t.txt('.nc-ct-fb')) && (wrong !== 'behind' || i < 4 || /smoke/.test(await t.txt('.nc-ct-fb'))), 'tails ' + i + ': pointing ' + wrong + ' gets a hint');
      q = await aimAt('away'); await t.drag(q[2], q[3], q[0], q[1]); await t.tap('.nc-ct-check');
      ok(/✅/.test(await t.txt('.nc-ct-fb')), 'tails ' + i + ': away from the Sun');
    }
    ok(await t.vis('.nc-ct-photo'), 'tails: real photo after four stops');
    await t.opt('.nc-ct-ask', 'trails behind'); ok(/🤔/.test(await t.txt('.nc-ct-afb')), 'tails: final wrong');
    await t.opt('.nc-ct-ask', "The Sun's light"); ok(await p.evaluate(() => document.querySelector('.nc-ct').classList.contains('nc-done')), 'tails: done');
    await t.center('.nc-ct-stage'); await t.shot('tails');
    /* Part 4: sorting key */
    await t.tap('.nc-ky-run'); ok(/Fill every slot/.test(await t.txt('.nc-ky-fb')), 'key: empty slots refused');
    await t.tap('.nc-ky-q[data-k="tail"]'); await t.tap('.nc-ky-slot[data-i="2"]');
    await t.tap('.nc-ky-q[data-k="cleared"]'); await t.tap('.nc-ky-slot[data-i="3"]');
    await t.tap('.nc-ky-run'); ok(/2 of 6/.test(await t.txt('.nc-ky-fb')) && /moon orbit/.test(await t.txt('.nc-ky-fb')), 'key: bad slot sends Mars and Jupiter to moon ' + await t.txt('.nc-ky-fb'));
    ok(await p.locator('.nc-ky-table .nc-mt-r.bad').count() === 2, 'key: two ❌ rows');
    await t.center('.nc-ky-table'); await t.shot('key-bad');
    await t.tap('.nc-ky-q[data-k="orbitp"]'); await t.tap('.nc-ky-slot[data-i="1"]');
    await t.tap('.nc-ky-run'); ok(/All six/.test(await t.txt('.nc-ky-fb')), 'key: fixed key sorts all six');
    ok(/6 of 7/.test(await t.txt('.nc-ky-verdict')), 'key: warm-up tree compared (6 of 7)');
    ok(await p.evaluate(() => document.querySelectorAll('.nc-ow-card.bad').length === 1), 'key: warm-up tree marks the one wrong orbit');
    await t.tap('.nc-ky-pluto'); ok(await t.vis('.nc-ky-pl'), 'key: Pluto twist');
    await t.center('.nc-ky-reveal'); await t.shot('key');
  },
};
