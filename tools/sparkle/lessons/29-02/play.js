// 29.02 scenario for tools/sparkle/play.js (wrong answers first everywhere)
module.exports = {
  games: ['.nc-pc', '.nc-dew', '.nc-stp', '.nc-rt', '.nc-map'],
  gathered: ['WHAT DOES YOUR MODEL NEED', "WIPE HALLEY'S LENS", 'SOLID, LIQUID OR GAS', 'ROUTE A DROP TO THE SEA', 'MY WATER CYCLE MODEL', 'PART A: MY MODEL & CAPTION'],
  again: ['.nc-dew-again', '.nc-stp-again', '.nc-rt-again', '.nc-map-again'],
  async afterAgain(t) {
    return t.page.evaluate(() => ({
      dew: !document.querySelector('.nc-dew').classList.contains('nc-done') && !document.querySelector('.nc-dew-start').hidden,
      stp: !document.querySelector('.nc-stp').classList.contains('nc-done') && !document.querySelector('.nc-stp-marks i'),
      rt: !document.querySelector('.nc-rt').classList.contains('nc-done') && /Glacier/.test(document.querySelector('.nc-rt-at').textContent),
      map: !document.querySelector('.nc-map').classList.contains('nc-done') && document.querySelectorAll('.nc-map-a').length === 0,
    }));
  },
  async persist(t) {
    return t.page.evaluate(() => ({
      picks: document.querySelector('.nc-pc').classList.contains('nc-pc-locked') && document.querySelectorAll('.nc-pc-card.on').length === 4,
      revealed: !document.querySelector('.nc-pc-truth').hidden,
      dew: document.querySelector('.nc-dew').classList.contains('nc-done'),
      stamps: document.querySelector('.nc-stp').classList.contains('nc-done') && document.querySelectorAll('.nc-stp-marks i').length >= 6,
      route: document.querySelector('.nc-rt').classList.contains('nc-done') && !document.querySelector('.nc-rt-bars').hidden,
      map: document.querySelector('.nc-map').classList.contains('nc-done') && document.querySelectorAll('.nc-map-a').length === 10,
    }));
  },
  async scenario(t) {
    const { page: p, ok } = t;
    /* Warm-Up: pick the places */
    await t.center('.nc-pc-grid'); await t.clearNotes();
    ok(await p.locator('.nc-pc-save').isDisabled(), 'picks: save off at start');
    await t.tap('.nc-pc-pick[data-k="air"]'); await t.tap('.nc-pc-pick[data-k="river"]'); await t.tap('.nc-pc-pick[data-k="glacier"]'); await t.tap('.nc-pc-pick[data-k="plants"]');
    await t.tap('.nc-pc-pick[data-k="plants"]');
    ok(await p.locator('.nc-pc-card.on').count() === 3, 'picks: tap again takes a place out');
    ok(await p.locator('.nc-pc-save').isDisabled(), 'picks: save off with no star');
    await t.tap('.nc-pc-star[data-k="glacier"]'); await t.tap('.nc-pc-star[data-k="ocean"]');
    ok(await p.locator('.nc-pc-card.star').count() === 1 && await p.locator('.nc-pc-card.on').count() === 4 && /Biggest: Ocean/.test(await t.txt('.nc-pc-read')), 'picks: one star, starring picks the ocean');
    await p.locator('#pred-1').fill('A good model needs the ocean, the air, rivers and glaciers, because water is stored in all of them.');
    await t.tap('.nc-pc-save'); ok(await p.evaluate(() => document.querySelector('.nc-pc').classList.contains('nc-pc-locked')), 'picks: locked after save');
    await t.tap('.nc-pc-edit'); ok(!(await p.evaluate(() => document.querySelector('.nc-pc').classList.contains('nc-pc-locked'))), 'picks: change them unlocks');
    await t.tap('.nc-pc-save'); await t.center('.nc-pc'); await t.shot('picks');
    /* Part 1: Halley's pages + the dewy lens */
    await t.tab('lesson');
    await t.tap('.nc-src-hl', 0); ok(/Not that one/.test(await t.txt('.nc-src-asks')), 'source: wrong line gives hint');
    await t.tap('.nc-src-hl', 1); await t.tap('.nc-src-hl', 9);
    ok(await p.evaluate(() => document.querySelectorAll('.nc-ask-done').length === 2), 'source: both hunts found');
    await t.center('.nc-src'); await t.shot('source');
    ok(await p.locator('.nc-dew-wipe').isDisabled(), 'dew: wipe off before start');
    await t.tap('.nc-dew-start');
    await p.waitForFunction(() => /covered in drops/.test(document.querySelector('.nc-dew-fb').textContent), null, { timeout: 6000 });
    ok(await p.evaluate(() => document.querySelector('.nc-dew-lens').classList.contains('fogged')), 'dew: lens fogs up');
    await t.center('.nc-dew-lens'); await t.clearNotes();
    const lb = await t.box('.nc-dew-lens');
    await t.drag(lb.x + 30, lb.y + lb.height / 2, lb.x + lb.width - 30, lb.y + lb.height / 2);
    ok(/Wipes: 1/.test(await t.txt('.nc-dew-wipes')), 'dew: rubbing the lens wipes it ' + await t.txt('.nc-dew-wipes'));
    for (let i = 0; i < 6; i++) { await p.waitForTimeout(1500); await t.tap('.nc-dew-wipe'); }
    await p.waitForFunction(() => !document.querySelector('.nc-dew-ask').hidden, null, { timeout: 15000 });
    ok(/wiped the lens \d+ times/.test(await t.txt('.nc-dew-fb')), 'dew: one hour done ' + await t.txt('.nc-dew-fb'));
    await t.center('.nc-dew-lab'); await t.shot('dew');
    await t.opt('.nc-dew-ask', 'leaking'); ok(/🤔/.test(await t.txt('.nc-dew-afb')), 'dew: wrong first');
    await t.opt('.nc-dew-ask', 'turns back into liquid'); ok(await t.vis('.nc-dew-wow'), 'dew: wow');
    /* Part 2: stamps */
    await t.center('.nc-stp-photo'); await t.clearNotes();
    await t.tap('.nc-stp-spot[data-k="cloud"]'); ok(/Pick a stamp/.test(await t.txt('.nc-stp-fb')), 'stamps: no stamp picked refused');
    await t.tap('.nc-stp-tool[data-s="G"]'); await t.tap('.nc-stp-spot[data-k="cloud"]');
    await t.tap('.nc-stp-check'); ok(/Not yet/.test(await t.txt('.nc-stp-fb')) && /tiny drops/.test(await t.txt('.nc-stp-fb')), 'stamps: wrong cloud stamp flagged');
    await t.tap('.nc-stp-spot[data-k="cloud"]'); await t.tap('.nc-stp-spot[data-k="air"]'); await t.tap('.nc-stp-spot[data-k="grass"]');
    await t.tap('.nc-stp-tool[data-s="L"]');
    for (const k of ['cloud', 'lake', 'fall', 'grass', 'glacier']) await t.tap(`.nc-stp-spot[data-k="${k}"]`);
    await t.tap('.nc-stp-tool[data-s="S"]'); await t.tap('.nc-stp-spot[data-k="glacier"]'); await t.tap('.nc-stp-spot[data-k="lake"]');
    ok(/L \+ S|L\+S|L \+ S/.test(await t.txt('.nc-stp-list li[data-k="lake"]')) || /L.*S/.test(await t.txt('.nc-stp-list li[data-k="lake"]')), 'stamps: two stamps on the lake');
    await t.tap('.nc-stp-check'); ok(/All six spots are right/.test(await t.txt('.nc-stp-fb')) && /3 of 3/.test(await t.txt('.nc-stp-fb')), 'stamps: all right, three two-stamp spots ' + await t.txt('.nc-stp-fb'));
    await t.center('.nc-stp-photo'); await t.shot('stamps');
    await t.opt('.nc-stp-ask', 'The cloud'); ok(/🤔/.test(await t.txt('.nc-stp-afb')), 'stamps: wrong first');
    await t.opt('.nc-stp-ask', 'clear air'); ok(await p.evaluate(() => document.querySelector('.nc-stp').classList.contains('nc-done')), 'stamps: done');
    /* Part 3: route a drop */
    await t.center('.nc-rt'); await t.clearNotes();
    const mv = async (txt) => { const x = p.locator('.nc-rt-m', { hasText: txt }).first(); await x.evaluate(e => e.scrollIntoView({ block: 'center' })); await t.clearNotes(); await x.click(); await p.waitForTimeout(120); };
    await mv('Melt into'); await mv('Evaporate'); await mv('Snow on'); await mv('Melt into'); await mv('Flow to the sea');
    ok(/51 years/.test(await t.txt('.nc-rt-fb')) && /under 1 year or one over 100/.test(await t.txt('.nc-rt-fb')), 'route: middle route, try again ' + await t.txt('.nc-rt-fb'));
    await t.tap('.nc-rt-new'); await mv('Melt into'); await mv('Flow to the sea');
    ok(/Fast route found: 4 months/.test(await t.txt('.nc-rt-fb')), 'route: fast route ' + await t.txt('.nc-rt-fb'));
    await t.tap('.nc-rt-new'); await mv('Melt into'); await mv('Soak into'); await mv('Seep slowly');
    ok(/Slow route found: 150 years/.test(await t.txt('.nc-rt-fb')) && await t.vis('.nc-rt-bars'), 'route: slow route, bars shown ' + await t.txt('.nc-rt-fb'));
    await t.center('.nc-rt-bars'); await t.shot('route');
    await t.opt('.nc-rt-ask', 'In the air'); ok(/🤔/.test(await t.txt('.nc-rt-afb')), 'route: wrong first');
    await t.opt('.nc-rt-ask', 'Underground and in ice'); ok(await p.evaluate(() => document.querySelector('.nc-rt').classList.contains('nc-done')), 'route: done');
    /* Part 4: build the model */
    await t.center('.nc-map-stage'); await t.clearNotes();
    const arrow = async (a, b, l) => { await t.tap(`.nc-map-n[data-k="${a}"]`); await t.tap(`.nc-map-n[data-k="${b}"]`); await t.tap(`.nc-map-lb[data-l="${l}"]`); };
    await arrow('cloud', 'ocean', 'runoff');
    await t.tap('.nc-map-test'); const f1 = await t.txt('.nc-map-tfb');
    ok(/can't be "runoff"/.test(f1) && /No path to the ocean yet from: .*Water vapor/.test(f1) && /Add the Sun/.test(f1), 'map: wrong label, missing paths and Sun flagged');
    ok(await p.locator('.nc-map-a.bad').count() === 1, 'map: bad arrow shown in red');
    await p.locator('.nc-map-a[data-i="0"]').dispatchEvent('click'); await p.waitForTimeout(120); await t.tap('.nc-map-lb[data-l="precipitation"]');
    await t.tap('.nc-map-n[data-k="ocean"]'); await t.tap('.nc-map-n[data-k="ocean"]');
    ok(await p.locator('.nc-map-a').count() === 1, 'map: tapping a place twice cancels');
    await arrow('ocean', 'vapor', 'evaporation'); await arrow('vapor', 'cloud', 'condensation'); await arrow('cloud', 'glacier', 'precipitation');
    await arrow('glacier', 'river', 'melting'); await arrow('river', 'ocean', 'runoff'); await arrow('river', 'ground', 'soaking in');
    await arrow('ground', 'river', 'spring'); await arrow('plants', 'vapor', 'from leaves'); await arrow('ground', 'plants', 'roots take it up');
    await t.tap('.nc-map-n[data-k="ocean"]'); await t.tap('.nc-map-n[data-k="vapor"]');
    ok(/already have an arrow/.test(await t.txt('.nc-map-fb')), 'map: duplicate arrow refused');
    const st = { vapor: ['G'], cloud: ['L'], glacier: ['S'], plants: ['L'], river: ['L'], ground: ['L'], ocean: ['L'] };
    for (const [k, ss] of Object.entries(st)) for (const s of ss) await t.tap(`.nc-map-sb[data-k="${k}"][data-s="${s}"]`);
    await t.tap('.nc-map-sb[data-k="ground"][data-s="G"]');
    await t.tap('.nc-map-test'); ok(/state \(S, L or G\) of: Groundwater/.test(await t.txt('.nc-map-tfb')) && /Add the Sun/.test(await t.txt('.nc-map-tfb')), 'map: wrong state and no Sun flagged');
    await t.tap('.nc-map-sb[data-k="ground"][data-s="G"]'); await t.tap('.nc-map-sunb');
    await t.tap('.nc-map-test'); ok(/Your model works/.test(await t.txt('.nc-map-tfb')), 'map: model works ' + await t.txt('.nc-map-tfb'));
    ok(/You picked 4 of 8/.test(await t.txt('.nc-map-rows')) && /Ocean/.test(await t.txt('.nc-map-rows')), 'map: picks compared');
    ok(await p.evaluate(() => !document.querySelector('.nc-pc-truth').hidden), 'map: Warm-Up revealed');
    await t.center('.nc-map-stage'); await t.shot('map');
    await t.opt('.nc-map-twist', 'seawater pushed up'); ok(/🤔/.test(await t.txt('.nc-map-twfb')), 'map: twist wrong first');
    await t.opt('.nc-map-twist', 'rain and snow that soak'); ok(await p.evaluate(() => document.querySelector('.nc-map').classList.contains('nc-done')), 'map: done');
    await t.center('.nc-map-twist'); await t.shot('map-done');
    await t.tab('assignment'); await p.locator('#parta-1').fill('My model has the ocean, water vapor, clouds, a glacier, plants, a river and groundwater. Arrows: evaporation, condensation, precipitation, melting, runoff, soaking in, a spring and from leaves.');
  },
};
