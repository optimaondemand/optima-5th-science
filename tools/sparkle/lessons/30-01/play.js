// 30.01 scenario for tools/sparkle/play.js (wrong answers first everywhere)
module.exports = {
  games: ['.nc-gz', '.nc-brm', '.nc-stn', '.nc-lay', '.nc-fc'],
  gathered: ['SET THE GAUGES', "READ FITZROY'S BAROMETER", 'BUILD A WEATHER STATION', 'LAYER THE SKY', 'HOIST THE STORM CONE', 'PART A: MY WEATHER REPORT'],
  again: ['.nc-brm-again', '.nc-stn-again', '.nc-lay-again', '.nc-fc-again'],
  async afterAgain(t) {
    return t.page.evaluate(() => ({
      brm: !document.querySelector('.nc-brm').classList.contains('nc-done') && /0 of 12/.test(document.querySelector('.nc-brm-cnt').textContent),
      stn: !document.querySelector('.nc-stn').classList.contains('nc-done') && document.querySelectorAll('.nc-stn-t').length === 6,
      lay: !document.querySelector('.nc-lay').classList.contains('nc-done') && !document.querySelector('.nc-lay-badge.on'),
      fc: !document.querySelector('.nc-fc').classList.contains('nc-done') && !document.querySelector('.nc-fc-s.on'),
    }));
  },
  async persist(t) {
    return t.page.evaluate(() => ({
      gauges: document.querySelector('.nc-gz').classList.contains('nc-gz-locked') && document.querySelectorAll('.nc-gz-b.on').length === 10,
      revealed: !document.querySelector('.nc-gz-truth').hidden,
      baro: document.querySelector('.nc-brm').classList.contains('nc-done') && /12 of 12/.test(document.querySelector('.nc-brm-cnt').textContent),
      station: document.querySelector('.nc-stn').classList.contains('nc-done') && document.querySelectorAll('.nc-stn-slot.in').length === 6,
      layers: document.querySelector('.nc-lay').classList.contains('nc-done') && document.querySelectorAll('.nc-lay-badge.on').length === 4,
      forecast: document.querySelector('.nc-fc').classList.contains('nc-done') && document.querySelectorAll('.nc-fc-card.right').length === 4,
    }));
  },
  async scenario(t) {
    const { page: p, ok } = t;
    /* Warm-Up: set the gauges */
    await t.center('.nc-gz-days'); await t.clearNotes();
    ok(await p.locator('.nc-gz-save').isDisabled(), 'gauges: save off at start');
    const set = { d1: { temp: 'b', pres: 'a', hum: 'b', wind: 'b', prec: 'b' }, d2: { temp: 'a', pres: 'b', hum: 'a', wind: 'a', prec: 'b' } };
    for (const [d, gs] of Object.entries(set)) for (const [g, v] of Object.entries(gs)) await t.tap(`.nc-gz-g[data-d="${d}"][data-g="${g}"] .nc-gz-b[data-v="${v}"]`);
    ok(/10 of 10/.test(await t.txt('.nc-gz-read')), 'gauges: all ten set');
    await t.tap('.nc-gz-g[data-d="d2"][data-g="prec"] .nc-gz-b[data-v="a"]');
    await p.locator('#pred-1').fill('Monday had falling pressure and sticky air, so it stormed. Tuesday the pressure rose and the air dried out.');
    await t.tap('.nc-gz-save'); ok(await p.evaluate(() => document.querySelector('.nc-gz').classList.contains('nc-gz-locked')), 'gauges: locked after save');
    await t.tap('.nc-gz-edit'); ok(!(await p.evaluate(() => document.querySelector('.nc-gz').classList.contains('nc-gz-locked'))), 'gauges: change them unlocks');
    await t.tap('.nc-gz-save'); await t.center('.nc-gz'); await t.shot('gauges');
    /* Part 1: FitzRoy's pages + the barometer */
    await t.tab('lesson');
    await t.tap('.nc-src-hl', 0); ok(/Not that one/.test(await t.txt('.nc-src-asks')), 'source: wrong line gives hint');
    await t.tap('.nc-src-hl', 10); await t.tap('.nc-src-hl', 1);
    ok(await p.evaluate(() => document.querySelectorAll('.nc-ask-done').length === 2), 'source: both hunts found');
    await t.center('.nc-src'); await t.shot('source');
    await t.center('.nc-brm-lab'); await t.clearNotes();
    await t.tap('.nc-brm-next'); await t.tap('.nc-brm-tap'); await t.tap('.nc-brm-log');
    await t.tap('.nc-brm-next'); await t.tap('.nc-brm-log');
    ok(/stuck/.test(await t.txt('.nc-brm-fb')), 'baro: logging before tapping refused');
    await t.tap('.nc-brm-tap'); await t.tap('.nc-brm-log');
    for (let i = 2; i < 12; i++) { await t.tap('.nc-brm-next'); await t.tap('.nc-brm-tap'); await t.tap('.nc-brm-log'); }
    ok(/12 of 12/.test(await t.txt('.nc-brm-cnt')) && await t.vis('.nc-brm-pick'), 'baro: 12 readings logged');
    await p.locator('.nc-brm-hit[data-j="10"]').dispatchEvent('click'); await p.waitForTimeout(120);
    ok(/went up/.test(await t.txt('.nc-brm-pfb')), 'baro: rising segment refused');
    await p.locator('.nc-brm-hit[data-j="5"]').dispatchEvent('click'); await p.waitForTimeout(120);
    ok(/fell only 0.12/.test(await t.txt('.nc-brm-pfb')), 'baro: smaller fall refused');
    await p.locator('.nc-brm-hit[data-j="7"]').dispatchEvent('click'); await p.waitForTimeout(120);
    ok(/0.17 inches/.test(await t.txt('.nc-brm-pfb')), 'baro: rapid fall found');
    await t.center('.nc-brm-chart'); await t.shot('baro');
    await t.opt('.nc-brm-ask', 'Calm, sunny'); ok(/🤔/.test(await t.txt('.nc-brm-afb')), 'baro: wrong first');
    await t.opt('.nc-brm-ask', 'Strong wind'); ok(await t.vis('.nc-brm-wow'), 'baro: wow');
    /* Part 2: weather station */
    await t.center('.nc-stn'); await t.clearNotes();
    await t.tap('.nc-stn-t[data-k="baro"]'); await t.tap('.nc-stn-slot[data-k="therm"]');
    ok(/doesn't measure air temperature/.test(await t.txt('.nc-stn-fb')), 'station: wrong slot refused');
    await t.tap('.nc-stn-slot[data-k="baro"]'); ok(/29.62/.test(await t.txt('.nc-stn-slot[data-k="baro"]')), 'station: barometer placed with reading');
    await t.center('.nc-stn'); await t.clearNotes();
    const tb = await t.box('.nc-stn-t[data-k="therm"]'), sb = await t.box('.nc-stn-slot[data-k="therm"]');
    await t.drag(tb.x + tb.width / 2, tb.y + tb.height / 2, sb.x + sb.width / 2, sb.y + sb.height / 2);
    ok(/84°F/.test(await t.txt('.nc-stn-slot[data-k="therm"]')), 'station: dragged thermometer');
    for (const k of ['hygro', 'anemo', 'vane', 'gauge']) { await t.tap(`.nc-stn-t[data-k="${k}"]`); await t.tap(`.nc-stn-slot[data-k="${k}"]`); }
    ok(/complete/.test(await t.txt('.nc-stn-fb')), 'station: complete');
    await t.center('.nc-stn-mast'); await t.shot('station');
    await t.opt('.nc-stn-ask', 'rain gauge'); ok(/🤔/.test(await t.txt('.nc-stn-afb')), 'station: wrong first');
    await t.opt('.nc-stn-ask', 'barometer'); ok(await p.evaluate(() => document.querySelector('.nc-stn').classList.contains('nc-done')), 'station: done');
    /* Part 3: layer the sky */
    await t.center('.nc-lay'); await t.clearNotes();
    const drop = async () => { await t.tap('.nc-lay-drop'); await p.waitForTimeout(1300); };
    await drop(); ok(/landed as snow/.test(await t.txt('.nc-lay-fb')), 'layers: all cold makes snow');
    await t.tap('.nc-lay-row[data-k="mid"]'); await drop(); ok(/landed as sleet/.test(await t.txt('.nc-lay-fb')), 'layers: warm middle makes sleet');
    await t.tap('.nc-lay-row[data-k="low"]'); await drop(); ok(/landed as freezing rain/.test(await t.txt('.nc-lay-fb')), 'layers: thin cold ground makes freezing rain');
    await t.tap('.nc-lay-row[data-k="ground"]'); await drop(); ok(/landed as rain/.test(await t.txt('.nc-lay-fb')), 'layers: warm all the way makes rain');
    ok(await t.vis('.nc-lay-hail'), 'layers: hail unlocked after all four');
    await p.locator('.nc-lay-r').fill('40'); await t.tap('.nc-lay-grow'); ok(/Too weak/.test(await t.txt('.nc-lay-hfb')), 'layers: weak updraft');
    await p.locator('.nc-lay-r').fill('170'); await t.tap('.nc-lay-grow'); ok(/Huge hail/.test(await t.txt('.nc-lay-hfb')), 'layers: huge hail');
    await t.center('.nc-lay-lab'); await t.shot('layers');
    await t.opt('.nc-lay-ask', 'only falls in winter'); ok(/🤔/.test(await t.txt('.nc-lay-afb')), 'layers: wrong first');
    await t.opt('.nc-lay-ask', 'grows high inside'); ok(await p.evaluate(() => document.querySelector('.nc-lay').classList.contains('nc-done')), 'layers: done');
    ok(await p.evaluate(() => !!document.querySelector('.nc-clim + .nc-wx, .nc-clim ~ *')), 'climate bars placed after Part 4');
    /* Part 5: forecaster */
    await t.center('.nc-fc'); await t.clearNotes();
    ok(await p.locator('.nc-fc-card[data-k="1"] .nc-fc-flip').isDisabled(), 'forecast: flip off before a pick');
    const pk = { 1: 'storm', 2: 'storm', 3: 'storm', 4: 'snow', 5: 'fine' };
    for (const [k, s] of Object.entries(pk)) { await t.tap(`.nc-fc-card[data-k="${k}"] .nc-fc-s[data-s="${s}"]`); await t.tap(`.nc-fc-card[data-k="${k}"] .nc-fc-flip`); }
    ok(/Not quite/.test(await t.txt('.nc-fc-card[data-k="1"] .nc-fc-out')) && /Good call/.test(await t.txt('.nc-fc-card[data-k="2"] .nc-fc-out')), 'forecast: wrong and right calls checked');
    ok(/4 of 5/.test(await t.txt('.nc-fc-score')), 'forecast: score ' + await t.txt('.nc-fc-score'));
    ok(await p.evaluate(() => !document.querySelector('.nc-gz-truth').hidden), 'forecast: Warm-Up revealed');
    ok(/84°F/.test(await t.txt('.nc-fc-rows')), 'forecast: gauges compared with station data');
    await t.center('.nc-fc-cards'); await t.shot('forecast');
    await t.opt('.nc-fc-twist', 'random'); ok(/🤔/.test(await t.txt('.nc-fc-tfb')), 'forecast: twist wrong first');
    await t.opt('.nc-fc-twist', 'many factors'); ok(await p.evaluate(() => document.querySelector('.nc-fc').classList.contains('nc-done')), 'forecast: done');
    await t.tab('assignment'); await p.locator('#parta-1').fill('Today: 72°F, pressure falling a little, humidity about 60%, wind from the south at 10 mph, no rain yet. The sky has puffy clouds.');
  },
};
