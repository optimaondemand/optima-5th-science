// 26.02 scenario for tools/sparkle/play.js (wrong answers first everywhere)
module.exports = {
  games: ['.nc-tp', '.nc-wk', '.nc-su', '.nc-pt', '.nc-tk'],
  gathered: ['PLANT THREE SHADOW TIPS', 'WHO MOVED', 'DRAG THE SUN', 'STAR-TRAIL PROTRACTOR', 'SHADOW-TIP MAP'],
  again: ['.nc-wk-again', '.nc-su-again', '.nc-pt-again', '.nc-tk-again'],
  async afterAgain(t) {
    return t.page.evaluate(() => ({ wk: !document.querySelector('.nc-wk').classList.contains('nc-done'), su: !document.querySelector('.nc-su').classList.contains('nc-done'), pt: !document.querySelector('.nc-pt').classList.contains('nc-done'), tk: document.querySelectorAll('.nc-tk-table .nc-mt-r').length === 1 }));
  },
  async persist(t) {
    return t.page.evaluate(() => ({ tips: document.querySelectorAll('.nc-tp-tip').length === 3, truth: !document.querySelector('.nc-tp-truth').hidden, blink: document.querySelector('.nc-wk').classList.contains('nc-done'), sun: document.querySelector('.nc-su').classList.contains('nc-done'), trail: document.querySelector('.nc-pt').classList.contains('nc-done'), tk: document.querySelectorAll('.nc-tk-table .nc-mt-r').length === 9, eq: document.querySelectorAll('.nc-tk-eqline').length === 1, mine: document.querySelectorAll('.nc-tk-mdot').length === 1 }));
  },
  async scenario(t) {
    const { page: p, ok } = t;
    /* Warm-Up: tips */
    await t.center('.nc-tp-stage'); await t.clearNotes();
    ok(await p.locator('.nc-tp-save').isDisabled(), 'tips: save disabled before tips');
    for (const [k, fx, fy] of [['9 a.m.', 0.5, 0.8], ['Noon', 0.45, 0.95], ['3 p.m.', 0.55, 0.85]]) { await t.opt('.nc-tp', k); const bb = await t.box('.nc-tp-stage'); await p.mouse.click(bb.x + bb.width * fx + 3, bb.y + bb.height * fy + 3); await p.waitForTimeout(120); }
    ok(await p.locator('.nc-tp-tip').count() === 3, 'tips: three tips planted');
    let bb = await t.box('.nc-tp-stage'); const nt = await t.box('.nc-tp-tip[data-k="noon"]');
    await t.drag(nt.x + nt.width / 2 + 2, nt.y + nt.height / 2 + 2, bb.x + bb.width * 0.47, bb.y + bb.height * 0.9);
    ok(!(await p.locator('.nc-tp-save').isDisabled()), 'tips: save enabled with three tips');
    await p.locator('#pred-1').fill('Shadows point away from the Sun, and the Sun is low in the morning.');
    await t.tap('.nc-tp-save'); ok(await p.evaluate(() => document.querySelector('.nc-tp').classList.contains('nc-tp-locked')), 'tips: locked after save');
    await t.tap('.nc-tp-edit'); ok(!(await p.evaluate(() => document.querySelector('.nc-tp').classList.contains('nc-tp-locked'))), 'tips: change it unlocks');
    await t.tap('.nc-tp-save'); await t.center('.nc-tp'); await t.shot('tips');
    /* Part 1 */
    await t.tab('lesson');
    await t.tap('.nc-src-hl', 0); ok(/Not that one/.test(await t.txt('.nc-src-asks')), 'source: wrong line gives hint');
    await t.tap('.nc-src-hl', 4); await t.tap('.nc-src-hl', 1); await t.tap('.nc-src-hl', 12);
    ok(await p.evaluate(() => document.querySelectorAll('.nc-ask-done').length === 2), 'source: both hunts found');
    const pairs = [['The camera moved', 'The Moon really moved'], ['The clouds raced', 'The camera moved, riding'], ['The stars raced', 'Earth turned']];
    for (let r = 0; r < 3; r++) {
      await t.tap('.nc-wk-flip'); ok(await p.evaluate(() => document.querySelector('.nc-wk-b').classList.contains('on')), 'blink ' + r + ': flip');
      await t.opt('.nc-wk', pairs[r][0]); ok(/🤔/.test(await t.txt('.nc-wk-fb')), 'blink ' + r + ': wrong hint');
      await t.opt('.nc-wk', pairs[r][1]); ok(/✅/.test(await t.txt('.nc-wk-fb')), 'blink ' + r + ': right');
      if (r < 2) await t.tap('.nc-wk-next');
    }
    ok(await t.vis('.nc-wk-rule'), 'blink: rule card');
    await t.tap('.nc-wk-auto'); await p.waitForTimeout(1600); await t.tap('.nc-wk-auto'); ok((await t.txt('.nc-wk-auto')).includes('Blink'), 'blink: auto stops');
    await t.center('.nc-wk'); await t.shot('blink');
    /* Part 2: sun path */
    const sunTo = async q => { const s = await t.box('.nc-su-sun'); await t.clearNotes(); await t.drag(s.x + s.width / 2, s.y + s.height / 2, q[0], q[1]); };
    const tick = async h => { await t.center('.nc-su-sky'); return p.evaluate(h => { const ts = [...document.querySelectorAll('.nc-su-ticks text')]; const i = ts.findIndex(x => x.textContent === h); const r = document.querySelectorAll('.nc-su-ticks circle')[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, h); };
    const top = async () => { await t.center('.nc-su-sky'); return p.evaluate(() => { const pa = document.querySelector('.nc-su-path'), L = pa.getTotalLength(); let best = null; for (let i = 0; i <= 200; i++) { const pt = pa.getPointAtLength(L * i / 200); if (!best || pt.y < best.y) best = pt; } const m = pa.getScreenCTM(); return [best.x * m.a + m.e, best.y * m.d + m.f]; }); };
    const edge = async () => { await t.center('.nc-su-sky'); return p.evaluate(() => { const pa = document.querySelector('.nc-su-path'), pt = pa.getPointAtLength(4), m = pa.getScreenCTM(); return [pt.x * m.a + m.e, pt.y * m.d + m.f]; }); };
    const check = async (good, msg) => { await t.tap('.nc-su-check'); ok((good ? /✅/ : /🤔/).test(await t.txt('.nc-su-fb')), 'sunpath: ' + msg + ' ' + (await t.txt('.nc-su-read')).replace(/\n/g, ' ')); };
    await check(false, 'goal 1 wrong first'); await sunTo(await edge()); await check(true, 'long shadow');
    await check(false, 'goal 2 wrong first'); await sunTo(await top()); await check(true, 'shortest');
    await check(false, 'goal 3 wrong first'); await sunTo(await tick('3')); await check(true, 'northeast');
    ok(/June 21/.test(await t.txt('.nc-su-day')), 'sunpath: June 21');
    await sunTo(await edge()); await check(false, 'June wrong first'); await sunTo(await top()); await check(true, 'June noon shadow still there');
    await t.opt('.nc-su-ask', 'When the Sun rises'); ok(/🤔/.test(await t.txt('.nc-su-afb')), 'sunpath: final wrong');
    await t.opt('.nc-su-ask', 'highest'); ok(await t.vis('.nc-su-wow'), 'sunpath: wow');
    await t.center('.nc-su'); await t.shot('sunpath');
    /* Part 3: protractor */
    await t.center('.nc-pt-stage');
    const S = async () => p.evaluate(() => { const s = document.querySelector('.nc-pt-stage svg').getBoundingClientRect(); return { x: s.x, y: s.y, w: s.width, h: s.height }; });
    const ip = async (x, y) => { const s = await S(); return [s.x + x / 1320 * s.w, s.y + y / 1080 * s.h]; };
    await t.clearNotes();
    let q = await ip(150, 950); await p.mouse.click(q[0], q[1]); ok(/smallest circles/.test(await t.txt('.nc-pt-fb')), 'trail: far miss hint');
    q = await ip(640, 395); await p.mouse.click(q[0], q[1]); ok(/Polaris/.test(await t.txt('.nc-pt-fb')), 'trail: Polaris hint');
    q = await ip(660, 465); await p.mouse.click(q[0], q[1]); ok(/✅/.test(await t.txt('.nc-pt-fb')), 'trail: center');
    await t.tap('.nc-pt-check'); ok(/🤔/.test(await t.txt('.nc-pt-fb')), 'trail: default arms wrong');
    const arm = async (a, ang, r) => { const s = await S(); const h = await t.box('.nc-pt-h[data-arm="' + a + '"]'); const rad = ang * Math.PI / 180; await t.clearNotes(); await t.drag(h.x + h.width / 2, h.y + h.height / 2, s.x + (657 + (r + 40) * Math.cos(rad)) / 1320 * s.w, s.y + (462 + (r + 40) * Math.sin(rad)) / 1080 * s.h); };
    for (const [i, tr] of [[0, [300, 108.5, 154]], [1, [201, 29.3, 74.2]]]) {
      await t.center('.nc-pt-stage'); await arm('a', tr[1] + 1, tr[0]); await arm('b', tr[2] - 1, tr[0]);
      const rd = await t.txt('.nc-pt-read'); await t.tap('.nc-pt-check'); ok(/✅/.test(await t.txt('.nc-pt-fb')), 'trail: measured ' + (i + 1) + ' ' + rd);
      if (i === 0) { await t.opt('.nc-pt-ask', 'About 12 hours'); ok(/🤔/.test(await t.txt('.nc-pt-afb')), 'trail: hours wrong'); await t.opt('.nc-pt-ask', 'About 3 hours'); }
    }
    await t.opt('.nc-pt-ask', 'stay put'); ok(/🤔/.test(await t.txt('.nc-pt-afb')), 'trail: stars stay put fails');
    await t.opt('.nc-pt-ask', 'whole sky turned'); ok(await t.vis('.nc-pt-wow'), 'trail: wow');
    await t.center('.nc-pt'); await t.shot('trail');
    /* footage */
    await t.tap('.nc-wx summary', 0);
    const vid = await p.evaluate(async () => { const v = document.querySelector('.nc-wx video'); if (!v) return { t: 0 }; v.muted = true; try { await v.play(); } catch (e) {} await new Promise(r => setTimeout(r, 1500)); return { t: v.currentTime, muted: v.muted }; });
    ok(vid.t > 0.3 && vid.muted, 'footage plays muted');
    /* Part 4: tip map */
    await t.center('.nc-tk'); for (let i = 0; i < 8; i++) await t.tap('.nc-tk-next');
    ok(await p.locator('.nc-tk-table .nc-mt-r').count() === 9, 'tipmap: 8 readings');
    await t.tap('.nc-tk-own summary'); await t.tap('.nc-tk-add'); ok(/🤔/.test(await t.txt('.nc-tk-ofb')), 'tipmap: own reading needs values');
    await p.locator('.nc-tk-h').fill('15'); await p.locator('.nc-tk-l').fill('38'); await p.locator('.nc-tk-d').selectOption('315'); await t.tap('.nc-tk-add');
    ok(await p.locator('.nc-tk-mdot').count() === 1, 'tipmap: own reading plotted');
    await t.opt('.nc-tk-ask', 'Very long'); ok(/5:28/.test(await t.txt('.nc-tk-afb')), 'tipmap: 6 pm hint');
    await t.opt('.nc-tk-ask', 'Sun has set'); ok(await t.vis('.nc-tk-reveal') && await t.vis('.nc-tk-twist'), 'tipmap: reveal + twist');
    ok(/of 3 matched/.test(await t.txt('.nc-tk-verdict')), 'tipmap: verdict reads the Warm-Up');
    await t.tap('.nc-tk-eq'); ok(await p.locator('.nc-tk-eqline').count() === 1, 'tipmap: March 20 line');
    await t.center('.nc-tk'); await t.shot('tipmap');
    /* data extra */
    ok(await p.locator('.nc-wx').count() === 2, 'two wonder extras');
    await t.tap('.nc-wx summary', 1); await t.clearNotes();
    const hit = await t.box('.nc-wx .nc-dt-hit'); await p.mouse.click(hit.x + hit.width * 0.45, hit.y + hit.height * 0.5);
    await t.opt('.nc-wx[open]', 'December'); await t.opt('.nc-wx[open]', 'June');
    ok(/85°/.test(await p.evaluate(() => [...document.querySelectorAll('.nc-wx .nc-fb')].map(e => e.innerText).join(' '))), 'data: right answer');
    /* the Warm-Up after Part 4 */
    await t.tab('vocab'); ok(await t.vis('.nc-tp-truth') && await p.locator('.nc-tp-real').count() === 3, 'tips: real shadows revealed');
    /* Assignment */
    await t.tab('assignment');
    const ab = await p.evaluate(() => { const v = id => { const e = document.getElementById(id); return !!e && e.offsetParent !== null; }; return { b1: v('partb-1'), b2: v('partb-2'), b3: v('partb-3'), a: v('parta-1') }; });
    ok(ab.b1 && ab.b3 && !ab.b2 && !ab.a, 'assignment: Part B keeps Q2 + Q4 only');
    await p.locator('#nc-p1').fill('The shadow pointed northwest at 9, north at noon and northeast at 3, and it was shortest at noon.');
    await p.locator('#nc-p3').fill('The model leaves out the real distance to the Sun and the stars.');
  },
};
