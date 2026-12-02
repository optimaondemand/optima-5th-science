// 29.01 scenario for tools/sparkle/play.js (wrong answers first everywhere)
module.exports = {
  games: ['.nc-pz', '.nc-hp', '.nc-sun', '.nc-ocb', '.nc-jy'],
  gathered: ['WHERE DID THE PUDDLE GO', "TEND HALLEY'S PAN", 'DIM THE SUN', "THE OCEAN'S BOOKS", "THE DROP'S JOURNEY", 'PART A: MY WATER CYCLE MODEL'],
  again: ['.nc-hp-again', '.nc-sun-again', '.nc-ocb-again', '.nc-jy-again'],
  async afterAgain(t) {
    return t.page.evaluate(() => ({
      hp: !document.querySelector('.nc-hp').classList.contains('nc-done') && !document.querySelector('.nc-hp-start').hidden,
      sun: !document.querySelector('.nc-sun').classList.contains('nc-done') && !document.querySelector('.nc-sun-p').disabled,
      ocb: !document.querySelector('.nc-ocb').classList.contains('nc-done') && !document.querySelector('.nc-ocb-run').hidden,
      jy: !document.querySelector('.nc-jy').classList.contains('nc-done') && document.querySelectorAll('.nc-jy-trail .nc-jy-c').length === 1,
    }));
  },
  async persist(t) {
    return t.page.evaluate(() => ({
      pins: document.querySelector('.nc-pz').classList.contains('nc-pz-locked') && document.querySelectorAll('.nc-pz-marks i').length === 3,
      revealed: !document.querySelector('.nc-pz-truth').hidden && document.querySelectorAll('.nc-pz-real i').length === 3,
      pan: document.querySelector('.nc-hp').classList.contains('nc-done') && /233/.test(document.querySelector('.nc-hp-lost').textContent),
      sun: document.querySelector('.nc-sun').classList.contains('nc-done') && !document.querySelector('.nc-sun-stops').hidden,
      books: document.querySelector('.nc-ocb').classList.contains('nc-done') && !document.querySelector('.nc-ocb-quote').hidden,
      dice: document.querySelector('.nc-jy').classList.contains('nc-done') && document.querySelectorAll('.nc-jy-trail .nc-jy-c').length === 21,
    }));
  },
  async scenario(t) {
    const { page: p, ok } = t;
    /* Warm-Up: three pins */
    await t.center('.nc-pz-tiles'); await t.clearNotes();
    ok(await p.locator('.nc-pz-save').isDisabled(), 'pins: save off before pins');
    await t.tap('.nc-pz-tile[data-k="air"]');
    ok(/1 roll[^]*In the air/.test(await t.txt('.nc-pz-pin[data-t="t1"]')), 'pins: first pin on air');
    await t.center('.nc-pz-tiles'); await t.clearNotes();
    const pb = await t.box('.nc-pz-pin[data-t="t2"]'), tb = await t.box('.nc-pz-tile[data-k="ocean"]');
    await t.drag(pb.x + pb.width / 2, pb.y + pb.height / 2, tb.x + tb.width / 2, tb.y + tb.height / 2);
    ok(/In the ocean/.test(await t.txt('.nc-pz-pin[data-t="t2"]')), 'pins: dragged 2-roll pin to the ocean');
    ok(await p.locator('.nc-pz-save').isDisabled(), 'pins: save off with two pins');
    await t.tap('.nc-pz-pin[data-t="t20"]'); await t.tap('.nc-pz-tile[data-k="ground"]');
    await t.tap('.nc-pz-pin[data-t="t20"]'); await t.tap('.nc-pz-tile[data-k="ocean"]');
    ok(/In the ocean/.test(await t.txt('.nc-pz-pin[data-t="t20"]')), 'pins: moved the 20-roll pin');
    await p.locator('#pred-1').fill('I think the water rises into the air first, because the Sun dries puddles, and then it rains on the ocean.');
    await t.tap('.nc-pz-save'); ok(await p.evaluate(() => document.querySelector('.nc-pz').classList.contains('nc-pz-locked')), 'pins: locked after save');
    ok(await p.locator('.nc-pz-tile').first().isDisabled(), 'pins: tiles off when saved');
    await t.tap('.nc-pz-edit'); ok(!(await p.evaluate(() => document.querySelector('.nc-pz').classList.contains('nc-pz-locked'))), 'pins: change them unlocks');
    await t.tap('.nc-pz-save'); await t.center('.nc-pz'); await t.shot('pins');
    /* Part 1: Halley's pages + the pan */
    await t.tab('lesson');
    await t.tap('.nc-src-hl', 0); ok(/Not that one/.test(await t.txt('.nc-src-asks')), 'source: wrong line gives hint');
    await t.tap('.nc-src-hl', 4); await t.tap('.nc-src-hl', 6);
    ok(await p.evaluate(() => document.querySelectorAll('.nc-ask-done').length === 2), 'source: both hunts found');
    await t.center('.nc-src'); await t.shot('source');
    ok(await p.locator('.nc-hp-more').isDisabled(), 'pan: coal buttons off before start');
    await t.tap('.nc-hp-start');
    for (let i = 0; i < 4; i++) await t.tap('.nc-hp-more');
    await p.waitForFunction(() => /Too hot/.test(document.querySelector('.nc-hp-fb').textContent), null, { timeout: 8000 });
    ok(true, 'pan: too hot with all the coals');
    await t.tap('.nc-hp-less');
    await p.waitForFunction(() => /Cool breeze|breeze/i.test(document.querySelector('.nc-hp-fb').textContent) || /Too cool/.test(document.querySelector('.nc-hp-fb').textContent), null, { timeout: 25000 });
    await p.waitForFunction(() => /Too cool/.test(document.querySelector('.nc-hp-fb').textContent), null, { timeout: 8000 });
    ok(/1 h/.test(await t.txt('.nc-hp-clock')), 'pan: breeze at 1 hour makes it too cool ' + await t.txt('.nc-hp-clock'));
    await t.tap('.nc-hp-more');
    await p.waitForFunction(() => document.querySelector('.nc-hp-ask') && !document.querySelector('.nc-hp-ask').hidden, null, { timeout: 25000 });
    ok(/233 grains/.test(await t.txt('.nc-hp-lost')) && /2 h 0 min/.test(await t.txt('.nc-hp-clock')), 'pan: two hours, 233 grains');
    await t.center('.nc-hp-lab'); await t.shot('pan');
    await t.opt('.nc-hp-ask', 'only turns into vapor'); ok(/🤔/.test(await t.txt('.nc-hp-afb')), 'pan: wrong first');
    await t.opt('.nc-hp-ask', 'leaked'); ok(/233 grains/.test(await t.txt('.nc-hp-afb')), 'pan: second wrong hint');
    await t.opt('.nc-hp-ask', 'warms the whole sea'); ok(await t.vis('.nc-hp-wow'), 'pan: wow');
    /* Part 2: dim the Sun */
    await t.center('.nc-sun'); await t.clearNotes();
    ok(await p.locator('.nc-sun-r').isDisabled(), 'sun: slider off before prediction');
    await t.tap('.nc-sun-watch'); ok(/prediction first/.test(await t.txt('.nc-sun-fb')), 'sun: watch before predicting refused');
    await t.tap('.nc-sun-p[data-k="rain"]'); ok(/Precipitation stops first/.test(await t.txt('.nc-sun-pfb')), 'sun: prediction saved');
    await t.tap('.nc-sun-watch'); ok(/all the way down/.test(await t.txt('.nc-sun-fb')), 'sun: watch with Sun on refused');
    await p.locator('.nc-sun-r').fill('0'); ok(/Sun: 0%/.test(await t.txt('.nc-sun-v')), 'sun: slider to 0');
    await t.tap('.nc-sun-watch');
    await p.waitForFunction(() => !document.querySelector('.nc-sun-ask').hidden, null, { timeout: 8000 });
    const stops = await t.txt('.nc-sun-stops');
    ok(/Evaporation stopped on day 0[^]*Condensation stopped on day 4[^]*Precipitation stopped on day 10[^]*Runoff stopped on day 21/.test(stops), 'sun: stop order ' + stops.replace(/\n/g, ' | '));
    ok(/You predicted Precipitation/.test(await t.txt('.nc-sun-fb')), 'sun: wrong prediction explained');
    await t.center('.nc-sun-stage'); await t.shot('sun');
    await t.opt('.nc-sun-ask', 'Sun pushes'); ok(/🤔/.test(await t.txt('.nc-sun-afb')), 'sun: wrong first');
    await t.opt('.nc-sun-ask', 'runs downhill'); ok(await t.vis('.nc-sun-wow'), 'sun: wow');
    /* Part 3: the ocean's books */
    await t.center('.nc-ocb'); await t.clearNotes();
    await t.tap('.nc-ocb-run'); ok(/losing 8 drops/.test(await t.txt('.nc-ocb-fb')) && /falling/.test(await t.txt('.nc-ocb-needle')), 'books: 0 back, sea falls');
    for (let i = 0; i < 10; i++) await t.tap('.nc-ocb-m[data-d="1"]');
    await t.tap('.nc-ocb-run'); ok(/rising by 2/.test(await t.txt('.nc-ocb-fb')), 'books: 10 back, sea rises');
    await t.tap('.nc-ocb-m[data-d="-1"]'); await t.tap('.nc-ocb-m[data-d="-1"]');
    ok(/In: 86 drops/.test(await t.txt('.nc-ocb-sum')), 'books: 86 in, 86 out');
    await t.tap('.nc-ocb-run'); ok(/Steady/.test(await t.txt('.nc-ocb-fb')) && await t.vis('.nc-ocb-quote'), 'books: steady, Halley 1691 shown');
    await t.center('.nc-ocb-lab'); await t.shot('books');
    await t.opt('.nc-ocb-ask', 'enough by itself'); ok(/🤔/.test(await t.txt('.nc-ocb-afb')), 'books: wrong first');
    await t.opt('.nc-ocb-ask', 'Rivers and groundwater'); ok(await t.vis('.nc-ocb-wow'), 'books: wow');
    /* Part 4: the drop's journey */
    await p.evaluate(() => { let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; });
    await t.center('.nc-jy'); await t.clearNotes();
    ok(/The puddle/.test(await t.txt('.nc-jy-now')) && await p.locator('.nc-jy-f').count() === 10, 'dice: starts at the puddle with a 10-face die');
    for (let i = 0; i < 20; i++) await t.tap('.nc-jy-roll');
    ok(await p.locator('.nc-jy-trail .nc-jy-c').count() === 21 && /20 rolls done/.test(await t.txt('.nc-jy-fb')), 'dice: 20 rolls on the trail');
    ok(!(await t.vis('.nc-jy-roll')), 'dice: roll button gone after 20');
    await t.center('.nc-jy-lab'); await t.shot('dice-trail');
    await t.tap('.nc-jy-run');
    ok(/84/.test(await t.txt('.nc-jy-cols')) && /Match/.test(await t.txt('.nc-jy-rows')), 'dice: 100 drops, pins compared');
    ok(await p.evaluate(() => !document.querySelector('.nc-pz-truth').hidden), 'dice: Warm-Up revealed');
    await t.opt('.nc-jy-twist', 'magic'); ok(/🤔/.test(await t.txt('.nc-jy-tfb')), 'dice: twist wrong first');
    await t.opt('.nc-jy-twist', 'Most rain falls'); ok(await p.evaluate(() => document.querySelector('.nc-jy').classList.contains('nc-done')), 'dice: done');
    await t.center('.nc-jy-tally'); await t.shot('dice');
    await t.tab('assignment'); await p.locator('#parta-1').fill('My drawing shows the Sun warming the ocean. Water evaporates as a gas, condenses into liquid cloud drops, falls as rain, and runs off in rivers back to the sea.');
  },
};
