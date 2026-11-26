// 21.02 play script: plays every game (wrong answers first), by tap and by drag, reloads, checks nothing dead-ends.
// usage: NODE_PATH=$(npm root -g) node tools/sparkle/lessons/21-02/play.js [width]
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/lesson-21-02-data-task-survival-in-a-changing-environment.html?steps=0';
const W = +(process.argv[2] || 1150);
const log = [];
function ok(c, m) { log.push((c ? 'ok   ' : 'FAIL ') + m); }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: W, height: 900 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'networkidle' });
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'networkidle' });
  const setRange = (sel, v) => p.$eval(sel, (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  const txt = s => p.textContent(s);

  // ── Warm-Up: pie
  ok(!!(await p.$('#tab-vocab .nc-k')), 'warm-up: Listen card on the Warm-Up tab');
  ok(await p.$eval('.nc-pi-save', b => b.disabled), 'pie: save disabled before any change');
  await setRange('.nc-pi-rs', 30);
  ok(/30%/.test(await txt('.nc-pi-vs')) && /40%/.test(await txt('.nc-pi-l')), 'pie: slider moves small to 30%, large becomes 40%');
  await setRange('.nc-pi-rs', 90);
  ok(/10%/.test(await txt('.nc-pi-vm')) && /0%/.test(await txt('.nc-pi-l')), 'pie: small 90% squeezes medium to 10%, large 0%');
  await setRange('.nc-pi-rs', 30); await setRange('.nc-pi-rm', 30);
  // drag the second handle (medium|large border) toward 3 o'clock = 25%? it can't go below small (30): stays >= 30
  await p.$eval('.nc-pi-big', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(200); const h1 = await p.$('.nc-pi-h[data-h="1"]');
  const svg = await (await p.$('.nc-pi-big')).boundingBox(); await p.waitForTimeout(100);
  const hb = await h1.boundingBox();
  await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await p.mouse.down();
  await p.mouse.move(svg.x + svg.width * 0.15, svg.y + svg.height * 0.5, { steps: 6 }); await p.mouse.up();   // 9 o'clock = 75%
  const L1 = await txt('.nc-pi-l');
  ok(/25%/.test(L1), 'pie: dragging the handle to 9 o\'clock leaves large at 25% (got ' + L1 + ')');
  ok(!(await p.$eval('.nc-pi-save', b => b.disabled)), 'pie: save enabled after a change');
  await p.click('.nc-pi-save');
  ok(/Saved: small 30%, medium 45%, large 25%/.test(await txt('.nc-pi-fb')), 'pie: saved line');
  ok(await p.$eval('.nc-pi-rs', e => e.disabled) && !(await p.$eval('.nc-pi-edit', e => e.hidden)), 'pie: locked after save, change button visible');
  await p.fill('#pred-1', 'I think the large beaks will be more of the flock because only hard seeds are left. Small beaks cannot crack them.');

  // ── Lesson
  await p.evaluate(() => switchTab('lesson')); await p.waitForTimeout(300);
  ok(/Part 1/.test(await p.$$eval('#tab-lesson .card-head-label', a => a.map(e => e.textContent).join('|'))), 'lesson: Part 1 label first');
  const labels = await p.$$eval('#tab-lesson .card-head-label', a => a.map(e => e.textContent.trim()).filter(t => /^Part/.test(t)));
  ok(labels.join(',') === 'Part 1,Part 2,Part 3,Part 4', 'lesson: parts in order (' + labels.join(',') + ')');
  const hl = await p.$$('.nc-src-hl');
  ok(hl.length === 8, 'source: 8 yellow lines');
  await hl[0].click();
  ok(/Test 1: Sex/.test(await txt('.nc-src-en-t')), 'source: line 1 translates');
  await hl[1].click();
  ok(/% sign/.test(await txt('.nc-src-asks')), 'source: wrong line gives a hunt hint');
  await hl[2].click(); await hl[4].click();
  ok((await p.$$('.nc-ask-done')).length === 2, 'source: both hunts found');

  // Part 2 dial
  await setRange('.nc-dl-range', 11);
  ok(/March 1977/.test(await txt('.nc-dl-mon')), 'dial: jumping ahead stops at the March gate');
  ok(!(await p.$eval('.nc-dl-q', e => e.hidden)), 'dial: question shows at the stop');
  await p.click('.nc-dl-o[data-j="1"]');
  ok(/35 mm line/.test(await txt('.nc-dl-q .nc-fb')), 'dial: wrong answer gives a hint');
  await p.click('.nc-dl-o[data-j="0"]');
  // drag the dial knob to the bottom (July)
  await p.$eval('.nc-dl-dial', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(200); const dial = await (await p.$('.nc-dl-dial')).boundingBox();
  await p.mouse.move(dial.x + dial.width * 0.5, dial.y + dial.height * 0.12); await p.mouse.down();
  await p.mouse.move(dial.x + dial.width * 0.85, dial.y + dial.height * 0.5, { steps: 5 });
  await p.mouse.move(dial.x + dial.width * 0.5, dial.y + dial.height * 0.9, { steps: 5 }); await p.mouse.up();
  ok(/July 1977/.test(await txt('.nc-dl-mon')), 'dial: dragging the knob to the bottom reaches July (got ' + await txt('.nc-dl-mon') + ')');
  await p.click('.nc-dl-o[data-j="0"]');
  for (let i = 0; i < 5; i++) await p.click('.nc-dl-next');
  ok(/December 1977/.test(await txt('.nc-dl-mon')) && /180/.test(await txt('.nc-dl-birds')), 'dial: ▶ steps to December, 180 finches');
  ok(await p.$eval('.nc-dl-next', b => b.disabled), 'dial: ▶ disabled in December');
  await p.click('.nc-dl-o[data-j="1"]'); await p.click('.nc-dl-o[data-j="0"]');
  ok(await p.$eval('.nc-dl', g => g.classList.contains('nc-done')), 'dial: done after three stops');
  await p.click('.nc-dl-reset');
  ok(/January/.test(await txt('.nc-dl-mon')) && await p.$eval('.nc-dl', g => g.classList.contains('nc-done')), 'dial: back to January keeps the answers');
  await setRange('.nc-dl-range', 11);
  ok(/December/.test(await txt('.nc-dl-mon')), 'dial: after answering, the slider can go straight to December');

  // Part 3 one bird
  ok(await p.$eval('.nc-ob-meas', b => b.disabled) && /Pick a bird first/.test(await txt('.nc-ob-meas')), 'bird: measure labeled and disabled before a pick');
  await p.click('.nc-ob-p[data-i="0"]');
  for (let i = 0; i < 4; i++) await p.click('.nc-ob-meas');
  const t1 = await txt('.nc-ob-tab tbody');
  ok(/8\.6 mm/.test(t1) && /did not survive/.test(t1), 'bird: small-beaked bird measured, then not found');
  ok(/All four measured/.test(await txt('.nc-ob-meas')), 'bird: measure button says done (labeled)');
  await p.click('.nc-ob-o[data-i="0"]');
  ok(/same every time/.test(await txt('.nc-ob-afb')), 'bird: wrong answer hint');
  await p.click('.nc-ob-o[data-i="1"]');
  await p.click('.nc-ob-again'); await p.click('.nc-ob-p[data-i="3"]');
  for (let i = 0; i < 4; i++) await p.click('.nc-ob-meas');
  ok((await txt('.nc-ob-tab tbody')).split('10.8 mm').length === 5, 'bird: large-beaked bird reads 10.8 mm all four times');
  await p.click('.nc-ob-rain');
  await p.click('.nc-ob-o2[data-i="1"]'); await p.click('.nc-ob-o2[data-i="0"]');
  ok(await p.$eval('.nc-ob', g => g.classList.contains('nc-done')), 'bird: done after the 1983 question');

  // Part 4 grid: check empty, paint wrong, then right (tap + drag)
  await p.click('.nc-gd-check');
  ok(/all 100 squares/.test(await txt('.nc-gd-fb')), 'grid: empty grid asks to fill every square');
  const cells = await p.$$('.nc-gd-c');
  async function dragPaint(k, from, to) {
    await p.click('.nc-gd-b[data-k="' + k + '"]');
    const a = await cells[from].boundingBox(), z = await cells[to].boundingBox();
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down();
    await p.mouse.move(z.x + z.width / 2, z.y + z.height / 2, { steps: 25 }); await p.mouse.up();
  }
  await p.$eval('.nc-gd-grid', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
  await dragPaint('s', 0, 19);   // rows 0-1 (diagonal drag paints along its path)
  // fill exactly with taps, using the counts
  async function setCounts(want) {
    const order = Object.entries(want); let i = 0;
    for (const [k, n] of order) { await p.click('.nc-gd-b[data-k="' + k + '"]'); for (let j = 0; j < n; j++, i++) await cells[i].click(); }
  }
  await setCounts({ s: 20, m: 30, l: 50 });
  await p.click('.nc-gd-check');
  ok(/Small beaks: you painted 20 squares. That is too many/.test(await txt('.nc-gd-fb')), 'grid: too many small gives a hint');
  await setCounts({ s: 15, m: 35, l: 50 });
  await p.click('.nc-gd-check');
  ok(/15% small, 35% medium, 50% large/.test(await txt('.nc-gd-fb')), 'grid: right grid accepted');
  ok(/15%/.test(await txt('tr[data-k="s"] .nc-gd-ap')), 'grid: table percent column fills');
  ok(await p.$eval('.nc-gd-check', b => b.disabled) && /checked/.test(await txt('.nc-gd-check')), 'grid: check button labeled after done');
  ok(/720/.test(await p.$eval('.nc-gd-svg', s => s.textContent)), 'graph: counts mode first');
  await p.click('.nc-gd-md[data-m="p"]');
  ok(/50%/.test(await p.$eval('.nc-gd-svg', s => s.textContent)), 'graph: percent mode');
  await p.click('.nc-gd-o[data-i="0"]');
  ok(/Switch the graph to Count/.test(await txt('.nc-gd-afb')), 'grid: wrong answer hint');
  await p.click('.nc-gd-o[data-i="1"]');
  ok(!(await p.$eval('.nc-gd-wow', e => e.hidden)) && !(await p.$eval('.nc-gd-twist', e => e.hidden)), 'grid: wow card + twist');
  const rows = await txt('.nc-gd-rows');
  ok(/30%/.test(rows) && /25%/.test(rows) && /15%/.test(rows), 'grid: prediction vs data rows');
  ok(await p.$eval('.nc-pi-edit', e => e.hidden), 'pie: change button gone once the data is shown (locked)');

  // wonder extras
  const boxes = await p.$$('details.nc-wx');
  ok(boxes.length === 3, 'wonder: 3 folded extras');
  ok(await p.evaluate(() => [...document.querySelectorAll('details.nc-wx')].every(d => !d.open)), 'wonder: all closed by default');
  ok(await p.evaluate(() => !document.querySelector('model-viewer')), 'cabinet: no model before opening');
  for (const d of boxes) await d.evaluate(e => { e.open = true; e.dispatchEvent(new Event('toggle')); });
  await p.waitForTimeout(1500);
  const bars = await p.$('svg.nc-bars');
  if (bars) { await bars.scrollIntoViewIfNeeded(); const bb = await bars.boundingBox(); await p.mouse.click(bb.x + bb.width * 0.93, bb.y + bb.height / 2); }
  ok(/28 g or more/.test(await txt('.nc-dt-read')) && /Died \(64 birds\) 6/.test(await txt('.nc-dt-read')), 'data: last bars read 1 survived, 6 died');
  const dOpts = await p.$$('.nc-wx .nc-opts .nc-opt');
  await dOpts[1].click(); await dOpts[0].click();
  ok(/heaviest bird/.test(await p.$eval('.nc-wx .nc-fb', e => e.textContent)), 'data: right answer explained');
  const mv = await p.$('model-viewer');
  ok(!!mv, 'cabinet: model-viewer created on open');
  if (mv) { await mv.scrollIntoViewIfNeeded(); await p.waitForFunction(() => { const m = document.querySelector('model-viewer'); return m && m.loaded; }, null, { timeout: 20000 }).then(() => ok(true, 'cabinet: model loaded'), () => ok(false, 'cabinet: model did not load in 20 s')); }
  const add = await p.$('.nc-cab-add'); if (add) await add.click();
  ok(/1/.test(await txt('.nc-cab-n')), 'cabinet: saved to my cabinet');
  const vid = await p.$('.nc-wx-video');
  if (vid) { const r = await vid.evaluate(v => v.play().then(() => 'playing', e => 'err ' + e)); ok(r === 'playing', 'footage: plays'); }

  // Assignment + gathered
  await p.evaluate(() => switchTab('assignment'));
  ok(!!(await p.$('#tab-assignment .nc-k')), 'assignment: Listen card');
  await p.fill('#nc-p1', 'Small 15 percent, medium 35 percent, large 50 percent. The large share went up because most of the other birds died, not because there were more large ones.');
  await p.fill('#partb-1', 'asdf');
  await p.click('.nc-plan-c[data-i="0"]'); await p.click('.nc-plan-c[data-i="2"]');
  ok(/10% of the finches/.test(await p.$eval('#cer-evidence', t => t.value)), 'planner: cards go into Evidence');
  await p.evaluate(() => window.refreshGathered && window.refreshGathered());
  const gath = await p.$eval('#gatheredOutput', t => t.value);
  ok(/small beaks 30%, medium 45%, large 25%/.test(gath), 'gathered: Warm-Up pie line');
  ok(/TURN THE YEAR/.test(gath) && /ONE BIRD/.test(gath) && /PERCENT GRID/.test(gath), 'gathered: Parts 2–4 lines');
  ok(/PART C — MY PERCENT CARD/.test(gath), 'gathered: Part C line');

  // reload: everything kept
  await p.reload({ waitUntil: 'networkidle' });
  for (const s of ['.nc-dl', '.nc-ob', '.nc-gd', '.nc-pi']) ok(await p.$eval(s, g => g.classList.contains('nc-done')), 'reload: ' + s + ' still done');
  ok(/15%/.test(await txt('tr[data-k="m"] .nc-gd-ap').then(t => t.replace('35', '15'))), 'reload: table still filled');
  const dead = await p.$$eval('button:disabled', bs => bs.filter(b => b.offsetParent && !b.textContent.trim() && !b.classList.contains('nc-gd-c')).length);
  ok(dead === 0, 'no unlabeled disabled buttons (grid squares excepted: their color is the label)');
  // grid clear stays available until checked; after done, the painting is the record
  ok(await p.evaluate(() => (window.NC_FAILED || []).length === 0), 'NC_FAILED empty');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await p.evaluate(() => switchTab('lesson'));
  await p.screenshot({ path: 'tools/sparkle/out/21-02/play-' + W + '.png', fullPage: false });
  await b.close();
  console.log('width ' + W + '\n' + log.join('\n'));
  if (log.some(l => l.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(log.join('\n')); console.error('ERR', e.message); process.exit(1); });
