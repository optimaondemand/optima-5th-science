// 30.02 scenario for tools/sparkle/play.js (wrong answers first everywhere), including the year-end slide studio and a real .pptx download
const fs = require('fs'), path = require('path');
module.exports = {
  games: ['.nc-rk', '.nc-ms', '.nc-sd', '.nc-kt', '.nc-rl', '.ys'],
  gathered: ['MY BEST CLUES FOR PRECIPITATION', "HOIST FITZROY'S SIGNALS", 'READ THE WEATHER BALLOON', 'MY KIT AND MY FAMILY PLAN', 'MY RAIN RULE', 'MY YEAR AS A SCIENTIST (SLIDES)'],
  again: ['.nc-ms-again', '.nc-sd-again', '.nc-kt-again', '.nc-rl-again'],
  async afterAgain(t) {
    return t.page.evaluate(() => ({
      ms: !document.querySelector('.nc-ms').classList.contains('nc-done') && /Telegram 1 of 5/.test(document.querySelector('.nc-ms-tg').textContent),
      sd: !document.querySelector('.nc-sd').classList.contains('nc-done') && !document.querySelector('.nc-sd-tab.ok'),
      kt: !document.querySelector('.nc-kt').classList.contains('nc-done') && !document.querySelector('.nc-kt-in'),
      rl: !document.querySelector('.nc-rl').classList.contains('nc-done') && document.querySelector('.nc-rl-p').value === 'any',
    }));
  },
  async persist(t) {
    return t.page.evaluate(() => ({
      rank: document.querySelector('.nc-rk').classList.contains('nc-rk-locked') && !document.querySelector('.nc-rk-truth').hidden,
      mast: document.querySelector('.nc-ms').classList.contains('nc-done'),
      snd: document.querySelector('.nc-sd').classList.contains('nc-done') && document.querySelectorAll('.nc-sd-tab.ok').length === 5,
      kit: document.querySelector('.nc-kt').classList.contains('nc-done') && document.querySelectorAll('.nc-kt-in').length === 11,
      rule: document.querySelector('.nc-rl').classList.contains('nc-done'),
      studio: /6 of 6 strong/.test(document.querySelector('.ys-meter').textContent) && !document.querySelector('.nc-ys-gold').hidden,
      noCER: !/--- CLAIM ---/.test((document.getElementById('gatheredOutput') || {}).value || ''),
    }));
  },
  async scenario(t) {
    const { page: p, ok } = t;
    const wait = ms => p.waitForTimeout(ms);
    /* Warm-Up: rank the clues */
    await t.center('.nc-rk-list'); await t.clearNotes();
    const order = () => p.evaluate(() => [...document.querySelectorAll('.nc-rk-it')].map(b => b.dataset.k).join(','));
    ok(await order() === 'wind,temp,hum,pres', 'rank: starting order');
    await p.locator('.nc-rk-it[data-k="pres"] [data-m="-1"]').click(); await wait(120);
    ok(await order() === 'wind,temp,pres,hum', 'rank: move up works');
    await t.tap('.nc-rk-it[data-k="hum"]'); await t.tap('.nc-rk-it[data-k="wind"]');
    ok(await order() === 'hum,temp,pres,wind', 'rank: tap-to-swap works');
    const a = await t.box('.nc-rk-it[data-k="pres"]'), b = await t.box('.nc-rk-it[data-k="temp"]');
    await t.drag(a.x + 40, a.y + a.height / 2, b.x + 40, b.y + b.height / 2);
    ok(await order() === 'hum,pres,temp,wind', 'rank: drag-to-swap works (' + await order() + ')');
    await p.locator('#pred-1').fill('Humidity, because rain needs lots of water vapor in the air. Falling pressure comes next.');
    await t.tap('.nc-rk-save'); ok(await p.evaluate(() => document.querySelector('.nc-rk').classList.contains('nc-rk-locked')), 'rank: locked after save');
    await t.tap('.nc-rk-edit'); await t.tap('.nc-rk-save');
    await t.center('.nc-rk'); await t.shot('rank');
    /* Part 1: FitzRoy's page + the signal pole */
    await t.tab('lesson');
    await t.tap('.nc-src-hl', 0); ok(/Not that one/.test(await t.txt('.nc-src-asks')), 'source: wrong line gives hint');
    await t.tap('.nc-src-hl', 4); await t.tap('.nc-src-hl', 7);
    ok(await p.evaluate(() => document.querySelectorAll('.nc-ask-done').length === 2), 'source: both hunts found');
    await t.center('.nc-src'); await t.shot('source');
    await t.center('.nc-ms-lab'); await t.clearNotes();
    await t.tap('.nc-ms-go'); ok(/empty/.test(await t.txt('.nc-ms-fb')), 'mast: empty pole refused');
    await t.tap('.nc-ms-add[data-t="cone"]'); await t.tap('.nc-ms-go'); ok(/point/.test(await t.txt('.nc-ms-fb')), 'mast: wrong cone direction refused');
    await t.tap('.nc-ms-sh'); await t.tap('.nc-ms-go'); ok(/South Cone/.test(await t.txt('.nc-ms-fb')), 'mast: 1 South Cone');
    await t.tap('.nc-ms-add[data-t="D"]'); await t.tap('.nc-ms-go'); ok(/Drum alone/.test(await t.txt('.nc-ms-fb')), 'mast: 2 Drum');
    await t.tap('.nc-ms-add[data-t="cone"]'); await t.tap('.nc-ms-go'); ok(/North Cone/.test(await t.txt('.nc-ms-fb')), 'mast: 3 North Cone');
    await t.tap('.nc-ms-add[data-t="cone"]'); await t.tap('.nc-ms-go'); ok(/TWO shapes/.test(await t.txt('.nc-ms-fb')), 'mast: dangerous needs two shapes');
    await t.tap('.nc-ms-clr'); await t.tap('.nc-ms-add[data-t="D"]'); await t.tap('.nc-ms-add[data-t="cone"]'); await t.tap('.nc-ms-go');
    ok(/wrong order/.test(await t.txt('.nc-ms-fb')), 'mast: wrong order refused');
    await t.tap('.nc-ms-clr'); await t.tap('.nc-ms-add[data-t="cone"]'); await t.tap('.nc-ms-add[data-t="D"]'); await t.tap('.nc-ms-go'); ok(/ABOVE/.test(await t.txt('.nc-ms-fb')), 'mast: 4 cone above drum');
    await t.tap('.nc-ms-add[data-t="D"]'); await t.tap('.nc-ms-add[data-t="cone"]'); await t.center('.nc-ms-pole'); await t.shot('mast');
    await t.tap('.nc-ms-sh', 1); await t.tap('.nc-ms-go'); ok(/All five/.test(await t.txt('.nc-ms-fb')), 'mast: 5 drum above south cone');
    await t.opt('.nc-ms-ask', 'easier to print'); ok(/🤔/.test(await t.txt('.nc-ms-afb')), 'mast: wrong first');
    await t.opt('.nc-ms-ask', 'from far away'); ok(await t.vis('.nc-ms-wow'), 'mast: wow');
    /* Part 2: weather balloons */
    await t.center('.nc-sd'); await t.clearNotes();
    const band = async i => { await p.locator(`.nc-sd-band[data-i="${i}"]`).dispatchEvent('click'); await wait(80); };
    await t.tap('.nc-sd-chk'); await t.tap('.nc-sd-ty[data-k="rain"]'); ok(/never melts/.test(await t.txt('.nc-sd-fb')), 'balloon A: rain refused');
    await t.tap('.nc-sd-ty[data-k="snow"]'); ok(/never melts/.test(await t.txt('.nc-sd-fb')) || /below freezing/.test(await t.txt('.nc-sd-fb')), 'balloon A: snow');
    await band(0); await t.tap('.nc-sd-chk'); ok(/3 warm bands/.test(await t.txt('.nc-sd-fb')), 'balloon B: one band is not enough');
    await band(1); await band(2); await t.tap('.nc-sd-chk'); await t.center('.nc-sd-lab'); await t.shot('balloon');
    await t.tap('.nc-sd-ty[data-k="rain"]'); ok(/near the ground/.test(await t.txt('.nc-sd-fb')), 'balloon B: rain');
    await band(2); await band(3); await t.tap('.nc-sd-chk'); await t.tap('.nc-sd-ty[data-k="frz"]'); ok(/DEEP cold/.test(await t.txt('.nc-sd-fb')), 'balloon C: freezing rain refused');
    await t.tap('.nc-sd-ty[data-k="sleet"]'); ok(/refreezes/.test(await t.txt('.nc-sd-fb')), 'balloon C: sleet');
    for (const i of [1, 2, 3]) await band(i); await t.tap('.nc-sd-chk'); await t.tap('.nc-sd-ty[data-k="sleet"]'); ok(/thin/.test(await t.txt('.nc-sd-fb')), 'balloon D: sleet refused');
    await t.tap('.nc-sd-ty[data-k="frz"]'); ok(/freezing rain/.test(await t.txt('.nc-sd-fb')), 'balloon D: freezing rain');
    await band(2); await band(3); await t.tap('.nc-sd-chk'); await t.tap('.nc-sd-ty[data-k="sleet"]'); ok(/Saturday/.test(await t.txt('.nc-sd-fb')), 'balloon E: Saturday sleet');
    await t.opt('.nc-sd-ask', 'Snow or sleet'); ok(/🤔/.test(await t.txt('.nc-sd-afb')), 'balloon: wrong first');
    await t.opt('.nc-sd-ask', 'Rain or hail'); ok(await p.evaluate(() => document.querySelector('.nc-sd').classList.contains('nc-done')), 'balloon: done');
    ok(await p.evaluate(() => !!document.querySelector('.nc-sd-bars ~ *, .nc-sd-bars + *') || !!document.querySelector('.nc-sd .nc-wx, .nc-sd-bars + div')), 'balloon: data bars placed');
    /* Part 3: kit + plan */
    await t.center('.nc-kt'); await t.clearNotes();
    const cell = async (c, r) => { await t.tap(`.nc-kt-cell[data-c="${c}"][data-r="${r}"]`); };
    const put = async (k, c, r) => { await t.tap(`.nc-kt-it[data-k="${k}"]`); await cell(c, r); };
    await put('toaster', 0, 0); await t.tap('.nc-kt-chk'); ok(/toaster/.test(await t.txt('.nc-kt-fb')), 'kit: toaster refused');
    await t.tap('.nc-kt-in[data-k="toaster"]'); await t.tap('.nc-kt-chk'); ok(/still on the shelf/.test(await t.txt('.nc-kt-fb')), 'kit: missing items flagged');
    await put('water', 0, 0); await t.tap('.nc-kt-it[data-k="food"]'); await t.tap('.nc-kt-in[data-k="water"]');
    ok(/space is taken/.test(await t.txt('.nc-kt-fb')), 'kit: taken space refused');
    await cell(5, 3); ok(/doesn't fit/.test(await t.txt('.nc-kt-fb')), 'kit: off the edge refused');
    await cell(2, 0);
    await t.tap('.nc-kt-rot[data-k="radio"]'); await t.tap('.nc-kt-rot[data-k="radio"]');
    for (const [k, c, r] of [['aid', 4, 0], ['light', 4, 1], ['batt', 5, 1], ['map', 0, 2], ['radio', 2, 2], ['whistle', 3, 2], ['opener', 4, 2], ['meds', 5, 2], ['charger', 0, 3]]) await put(k, c, r);
    await t.center('.nc-kt-lab'); await t.shot('kit');
    await t.tap('.nc-kt-chk'); ok(/Kit packed/.test(await t.txt('.nc-kt-fb')), 'kit: packed');
    for (const [i, bad, good] of [[0, 'front window', 'lowest floor'], [1, 'The beach', 'oak tree'], [2, 'The pier', 'inland'], [3, 'next-door', 'Aunt Rosa']]) {
      const sc = `.nc-kt-slot[data-i="${i}"]`; await t.opt(sc, bad); ok(/🤔/.test(await t.txt(sc + ' .nc-kt-pfb')), 'plan ' + i + ': wrong first'); await t.opt(sc, good);
    }
    await t.opt('.nc-kt-ask', 'What to buy'); ok(/🤔/.test(await t.txt('.nc-kt-afb')), 'kit question: wrong first');
    await t.opt('.nc-kt-ask', 'Where to go'); ok(await p.evaluate(() => document.querySelector('.nc-kt').classList.contains('nc-done')), 'kit: done');
    /* Part 4: tune the rule */
    await t.center('.nc-rl'); await t.clearNotes();
    const setH = async v => { await p.locator('.nc-rl-h').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v); await wait(120); };
    const setP = async v => { await p.locator('.nc-rl-p').selectOption(v); await wait(120); };
    ok(/6 of 7/.test(await t.txt('.nc-rl-wk[data-w="0"] .nc-rl-sc')), 'rule: start 6 of 7 on week 1');
    await t.tap('.nc-rl-test'); ok(/First get 7 of 7/.test(await t.txt('.nc-rl-fb')), 'rule: week 2 locked until 7 of 7');
    await setH(80); ok(/7 of 7/.test(await t.txt('.nc-rl-wk[data-w="0"] .nc-rl-sc')), 'rule: humidity 80 gives 7 of 7');
    await t.tap('.nc-rl-test'); ok(/fog/.test(await t.txt('.nc-rl-fb')), 'rule: humidity alone fooled by fog on week 2');
    await setP('today'); ok(/yesterday/.test(await t.txt('.nc-rl-fb')), 'rule: "today" misses Thursday snow');
    await setP('two'); ok(/6 of 7/.test(await t.txt('.nc-rl-wk[data-w="1"] .nc-rl-sc')), 'rule: humidity 80 still trips on Friday');
    await setH(86); ok(/BOTH weeks/.test(await t.txt('.nc-rl-fb')), 'rule: works on both weeks');
    await t.center('.nc-rl-wk[data-w="1"]'); await t.shot('rule');
    await t.tap('.nc-rl-kd[data-i="0"] .nc-rl-kb[data-t="snow"]'); ok(/55°F/.test(await t.txt('.nc-rl-kd[data-i="0"] .nc-rl-kf')), 'kinds: wrong first');
    await t.tap('.nc-rl-kd[data-i="0"] .nc-rl-kb[data-t="rain"]'); await t.tap('.nc-rl-kd[data-i="1"] .nc-rl-kb[data-t="snow"]'); await t.tap('.nc-rl-kd[data-i="2"] .nc-rl-kb[data-t="sleet"]');
    await t.opt('.nc-rl-twist', 'make the rain'); ok(/🤔/.test(await t.txt('.nc-rl-afb')), 'rule twist: wrong first');
    await t.opt('.nc-rl-twist', 'far away'); ok(await p.evaluate(() => document.querySelector('.nc-rl').classList.contains('nc-done')), 'rule: done');
    ok(await p.evaluate(() => !document.querySelector('.nc-rk-truth').hidden), 'rule: Warm-Up ranking revealed');
    /* the assignment: My Year as a Scientist */
    await t.tab('assignment');
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.cer-block')).display === 'none' && getComputedStyle(document.getElementById('parta-1').closest('.response-q')).display === 'none'), 'assignment: Part A and CER set aside');
    await t.center('.ys'); await t.shot('studio-intro');
    await t.tap('.ys-go'); await t.tap('.ys-sci[data-k="24-01"]');
    ok(/Galileo, 1610/.test(await t.txt('.ys-top')), 'studio: Galileo picked');
    const write = async (i, text, ph) => { await t.tap(`.ys-th[data-i="${i}"]`); await p.locator('#ys-text').fill(text); await wait(900); if (ph != null) { await t.tap('.ys-ph', ph); } };
    await write(0, 'This year I read real pages by fifteen scientists, from Van Helmont in 1648 to FitzRoy in 1863.', 3);
    await p.locator('#ys-name').fill('Sam'); await wait(200);
    await write(1, 'Galileo wanted to know what the Milky Way is made of.', null);
    ok(!(await p.evaluate(() => document.querySelector('.ys-th[data-i="1"]').classList.contains('ok'))), 'studio: slide 2 without a year is not strong yet');
    await p.locator('#ys-text').fill('In 1610, Galileo wanted to know what the Milky Way is made of.'); await wait(900);
    await write(2, 'Galileo counted 36 stars in the Beehive, so the milky glow is really stars.', 1);
    await write(3, 'When I tried it, I found that a fuzzy patch turned into lots of stars when I zoomed in.', 2);
    await write(4, 'Before this year I thought the Milky Way was a cloud. Now I know it is stars because Galileo counted them.', 0);
    await write(5, 'I still wonder how many stars are in the whole Milky Way', 4);
    ok(!(await p.evaluate(() => document.querySelector('.ys-th[data-i="5"]').classList.contains('ok'))), 'studio: question slide needs a question mark');
    await p.locator('#ys-text').fill('I still wonder how many stars are in the whole Milky Way?'); await wait(900);
    ok(/6 of 6 strong/.test(await t.txt('.ys-meter')), 'studio: all six slides strong ' + await t.txt('.ys-meter'));
    await t.center('.ys-main'); await t.shot('studio');
    await t.tap('.ys-present'); await t.tap('.ys-tipsbox [data-go]'); await wait(400);
    ok(/Slide 1 of 6/.test(await t.txt('.ys-show .ys-n')), 'studio: present mode opens');
    await p.locator('.ys-show [data-a="next"]').click(); await wait(150); await t.shot('studio-present');
    await p.locator('.ys-show [data-a="x"]').click(); await wait(300);
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), t.tap('.ys-dl')]);
    const f = path.join(__dirname, '..', '..', 'out', '30-02', 'play-' + t.W + '-my-year.pptx'); await dl.saveAs(f);
    const buf = fs.readFileSync(f); ok(buf.length > 50000 && buf.slice(0, 2).toString() === 'PK', 'studio: real .pptx downloaded (' + buf.length + ' bytes)');
    const txt = buf.toString('latin1'); ok(/ppt\/slides\/slide6\.xml/.test(txt) && !/slide7\.xml/.test(txt), 'studio: the file has six slides');
    await wait(800); ok(await t.vis('.nc-ys-gold'), 'studio: the chain turns gold');
    ok((await t.txt('.nc-ys-gold')).includes('1863 · FitzRoy, p. 347'), 'gold chain ends with page 30');
    await t.center('.nc-ys-gold'); await t.shot('gold');
  },
};
