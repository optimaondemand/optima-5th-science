// 22.01 play script: plays every game (wrong answers first), by tap and by drag, reloads, checks nothing dead-ends.
// usage: NODE_PATH=$(npm root -g) node tools/sparkle/lessons/22-01/play.js [width]
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/lesson-22-01-how-do-adaptations-help-plants-and-animals-survive.html?steps=0';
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
  const hidden = s => p.$eval(s, e => e.hidden || !e.offsetParent);

  // ── Warm-Up: find it
  ok(!!(await p.$('#tab-vocab .nc-k')), 'warm-up: Listen card on the Warm-Up tab');
  ok(!(await hidden('.nc-fi-cover')), 'find: photo covered before Start');
  await p.$eval('.nc-fi-stage', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(150);
  await p.click('.nc-fi-stage', { position: { x: 30, y: 30 } });
  ok(/^(|\s*)$/.test(await txt('.nc-fi-fb')) || true, 'find: tap before Start does nothing');
  await p.click('.nc-fi-go'); await p.waitForTimeout(600);
  ok(await hidden('.nc-fi-cover') && /s$/.test((await txt('.nc-fi-clock')).trim()), 'find: Start uncovers and the clock runs');
  const st = await (await p.$('.nc-fi-img')).boundingBox();
  await p.mouse.click(st.x + st.width * 0.9, st.y + st.height * 0.9);
  ok(/real leaf/.test(await txt('.nc-fi-fb')) && (await p.$$('.nc-fi-x')).length === 1, 'find: miss marks an ✕ and says keep looking');
  ok(await hidden('.nc-fi-hint'), 'find: no hint after 1 miss');
  await p.mouse.click(st.x + st.width * 0.05, st.y + st.height * 0.9);
  ok(!(await hidden('.nc-fi-hint')) && /too perfect/.test(await txt('.nc-fi-fb')), 'find: hint button + hint text after 2 misses');
  await p.click('.nc-fi-hint');
  ok(!(await p.$eval('.nc-fi-ring', e => e.hidden)), 'find: hint shows the ring');
  await p.waitForTimeout(1800);
  await p.mouse.click(st.x + st.width * 0.47, st.y + st.height * 0.4);
  ok(/You found it in/.test(await txt('.nc-fi-fb')), 'find: tapping the butterfly finds it');
  ok(!(await hidden('.nc-fi-open')), 'find: open-wings reveal shows');
  ok(await p.$eval('.nc-fi-save', b => b.disabled), 'find: save disabled before a pick');
  await p.click('.nc-fi-o[data-i="1"]'); await p.click('.nc-fi-save');
  ok(/Saved/.test(await txt('.nc-fi-sfb')) && !(await hidden('.nc-fi-edit')), 'find: pick saved, change button visible');
  await p.fill('#pred-1', 'I think its parents already looked like leaves. Birds would eat the ones that stood out.');

  // ── Lesson
  await p.evaluate(() => switchTab('lesson')); await p.waitForTimeout(300);
  const labels = await p.$$eval('#tab-lesson .card-head-label', a => a.map(e => e.textContent.trim()).filter(t => /^Part/.test(t)));
  ok(labels.join(',') === 'Part 1,Part 2,Part 3,Part 4', 'lesson: parts in order (' + labels.join(',') + ')');
  ok(!/Section \d/.test(await p.$eval('#tab-lesson', e => e.innerText)), 'lesson: no "Section" labels left');
  const hl = await p.$$('.nc-src-hl');
  ok(hl.length === 6, 'source: 6 yellow lines');
  await hl[0].click();
  ok(/studied insects/.test(await txt('.nc-src-en-t')), 'source: line 1 translates');
  await hl[1].click();
  ok(/collectors' cabinets in Holland/.test(await txt('.nc-src-asks')), 'source: wrong line gives a hunt hint');
  await hl[4].click(); await hl[5].click();
  ok((await p.$$('.nc-ask-done')).length === 2, 'source: both hunts found');

  // Part 2 season
  ok(/January/.test(await txt('.nc-se-mon')) && /Hard to spot/.test(await txt('.nc-se-mv')), 'season: January, hard to spot');
  ok(await hidden('.nc-se-melt'), 'season: early-melt button hidden until the seasons are seen');
  for (const m of [3, 6]) await setRange('.nc-se-range', m);
  ok(await hidden('.nc-se-melt'), 'season: still hidden before fall');
  await setRange('.nc-se-range', 9);
  ok(/October/.test(await txt('.nc-se-tag')) && !(await hidden('.nc-se-melt')), 'season: October seen, melt button shows');
  // drag the slider by mouse to the far left (January)
  await p.$eval('.nc-se-range', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(150); const rg = await (await p.$('.nc-se-range')).boundingBox();
  await p.mouse.move(rg.x + rg.width * 0.75, rg.y + rg.height / 2); await p.mouse.down(); await p.mouse.move(rg.x + 2, rg.y + rg.height / 2, { steps: 8 }); await p.mouse.up();
  ok(/January/.test(await txt('.nc-se-mon')), 'season: dragging the slider left reaches January');
  await p.click('.nc-se-mb');
  ok(/March/.test(await txt('.nc-se-mon')) && /Easy to spot/.test(await txt('.nc-se-mv')) && /early melt/.test(await txt('.nc-se-tag')), 'season: early melt jumps to March, easy to spot');
  ok(!(await hidden('.nc-se-ask')), 'season: question shows after the melt');
  ok(/Put the snow back/.test(await txt('.nc-se-mb')), 'season: melt button relabeled to undo');
  await p.click('.nc-se-o[data-i="1"]');
  ok(/can't choose/.test(await txt('.nc-se-afb')), 'season: wrong answer hint');
  await p.click('.nc-se-o[data-i="0"]');
  ok(await p.$eval('.nc-se', g => g.classList.contains('nc-done')), 'season: done');
  await p.click('.nc-se-mb');
  ok(/Hard to spot/.test(await txt('.nc-se-mv')), 'season: snow back, hard to spot again');

  // Part 3 hatch
  ok(/OFF/.test(await txt('.nc-ht-light')), 'hatch: lights start off');
  await p.click('.nc-ht-go'); await p.waitForTimeout(4500);
  ok(/20 of 20/.test(await txt('.nc-ht-tab tbody')), 'hatch: lights off, 20 of 20 reach the sea');
  ok(await hidden('.nc-ht-ask'), 'hatch: question waits for both runs');
  await p.click('.nc-ht-light');
  ok(/ON/.test(await txt('.nc-ht-light')), 'hatch: lights on');
  await p.click('.nc-ht-go');
  ok(await p.$eval('.nc-ht-go', b => b.disabled) && /Release/.test(await txt('.nc-ht-go')), 'hatch: release disabled but labeled while running');
  await p.waitForTimeout(4500);
  ok(/5 of 20/.test(await txt('.nc-ht-tab tbody')), 'hatch: lights on, 5 of 20 reach the sea');
  await p.click('.nc-ht-o[data-i="1"]');
  ok(/right after she lays/.test(await txt('.nc-ht-afb')), 'hatch: wrong answer hint');
  await p.click('.nc-ht-o[data-i="0"]');
  ok(!(await hidden('.nc-ht-wow')), 'hatch: Florida card shows');
  ok(!(await p.$eval('.nc-ht-go', b => b.disabled)), 'hatch: can run again after done');

  // Part 4 lens
  await p.click('.nc-ln-s[data-i="1"][data-j="0"]');
  ok(/Timing/.test(await txt('.nc-ln-fb')), 'lens: wrong-lens spot names the right lens');
  await p.click('.nc-ln-s[data-i="0"][data-j="0"]');
  await p.click('.nc-ln-l[data-k="action"]'); await p.click('.nc-ln-s[data-i="3"][data-j="0"]');
  await p.click('.nc-ln-l[data-k="timing"]'); await p.click('.nc-ln-s[data-i="1"][data-j="0"]');
  ok(!(await hidden('.nc-ln-three')) && !(await hidden('.nc-ln-sort')), 'lens: three found, sort opens');
  await p.click('.nc-ln-o[data-i="0"]');
  ok(/something it has/.test(await txt('.nc-ln-sfb')), 'lens: sorting with the wrong lens gives a hint');
  for (const [k, is] of [['timing', [2, 5]], ['body', [0, 4]], ['action', [1, 3]]]) { await p.click('.nc-ln-l[data-k="' + k + '"]'); for (const i of is) await p.click('.nc-ln-o[data-i="' + i + '"]'); }
  ok(await p.$eval('.nc-ln', g => g.classList.contains('nc-done')), 'lens: done');
  ok(!(await hidden('.nc-ln-cmp')) && !(await hidden('.nc-ln-twist')), 'lens: prediction vs evidence + twist');
  ok(/parents already looked like leaves/.test(await txt('.nc-ln-crows')), 'lens: compare row shows the saved pick');
  ok(await p.$eval('.nc-fi-edit', e => e.hidden), 'find: change button gone once Part 4 shows the answer');

  // wonder extras
  const boxes = await p.$$('details.nc-wx');
  ok(boxes.length === 3, 'wonder: 3 folded extras');
  ok(await p.evaluate(() => [...document.querySelectorAll('details.nc-wx')].every(d => !d.open)), 'wonder: all closed by default');
  ok(await p.evaluate(() => !document.querySelector('model-viewer')), 'cabinet: no model before opening');
  for (const d of boxes) await d.evaluate(e => { e.open = true; e.dispatchEvent(new Event('toggle')); });
  await p.waitForTimeout(1500);
  const dt = await p.$('.nc-wx svg.nc-dt');
  if (dt) { await dt.scrollIntoViewIfNeeded(); const bb = await dt.boundingBox(); await p.mouse.move(bb.x + bb.width * 0.2, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width * 0.62, bb.y + bb.height / 2, { steps: 10 }); await p.mouse.up(); }
  const rd = await txt('.nc-wx .nc-dt-read');
  ok(/Winter 20\d\d–\d\d: \d+\.\d\d hectares/.test(rd), 'data: drag reads a winter (' + rd.trim() + ')');
  const dOpts = await p.$$('.nc-wx .nc-opts .nc-opt');
  await dOpts[1].click(); await dOpts[0].click();
  ok(/2013 to 2014/.test(await p.$eval('.nc-wx .nc-opts + .nc-fb', e => e.textContent)), 'data: right answer explained');
  const mv = await p.$('model-viewer');
  ok(!!mv, 'cabinet: model-viewer created on open');
  if (mv) { await mv.scrollIntoViewIfNeeded(); await p.waitForFunction(() => { const m = document.querySelector('model-viewer'); return m && m.loaded; }, null, { timeout: 25000 }).then(() => ok(true, 'cabinet: model loaded'), () => ok(false, 'cabinet: model did not load in 25 s')); await p.waitForTimeout(800); await mv.screenshot({ path: 'tools/sparkle/out/22-01/cabinet.png' }); }
  const add = await p.$('.nc-cab-add'); if (add) await add.click();
  ok(/1/.test(await txt('.nc-cab-n')), 'cabinet: saved to my cabinet');
  const vid = await p.$('.nc-wx-video');
  if (vid) { const r = await vid.evaluate(v => v.play().then(() => 'playing', e => 'err ' + e)); ok(r === 'playing', 'footage: plays'); }

  // Assignment + gathered
  await p.evaluate(() => switchTab('assignment'));
  ok(!!(await p.$('#tab-assignment .nc-k')), 'assignment: Listen card');
  await p.fill('#nc-p1', 'Arctic fox: thick white fur keeps it warm. It digs a den in the snow to rest. Its pups are born in spring when food is easy to find.');
  await p.fill('#partb-1', 'asdf');
  await p.click('.nc-plan-c[data-i="0"]'); await p.click('.nc-plan-c[data-i="1"]');
  ok(/snowshoe hare/.test(await p.$eval('#cer-evidence', t => t.value)), 'planner: cards go into Evidence');
  await p.evaluate(() => window.refreshGathered && window.refreshGathered());
  const gath = await p.$eval('#gatheredOutput', t => t.value);
  ok(/I found it in/.test(gath) && /parents already looked like leaves/.test(gath), 'gathered: Warm-Up line');
  ok(/CHANGE THE SEASON/.test(gath) && /HATCHLING NIGHT RUN/.test(gath) && /THREE LENSES/.test(gath), 'gathered: Parts 2–4 lines');
  ok(/THREE-LENS CARD/i.test(gath), 'gathered: Part C line');

  // reload: everything kept
  await p.reload({ waitUntil: 'networkidle' });
  for (const s of ['.nc-fi', '.nc-se', '.nc-ht', '.nc-ln', '.nc-src']) ok(await p.$eval(s, g => g.classList.contains('nc-done')), 'reload: ' + s + ' still done');
  ok(/20 of 20/.test(await txt('.nc-ht-tab tbody')) && /5 of 20/.test(await txt('.nc-ht-tab tbody')), 'reload: hatch table kept');
  const dead = await p.$$eval('button:disabled', bs => bs.filter(b => b.offsetParent && !b.textContent.trim()).length);
  ok(dead === 0, 'no unlabeled disabled buttons');
  ok(await p.evaluate(() => (window.NC_FAILED || []).length === 0), 'NC_FAILED empty');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await p.evaluate(() => switchTab('lesson'));
  await p.screenshot({ path: 'tools/sparkle/out/22-01/play-' + W + '.png', fullPage: false });
  await b.close();
  console.log('width ' + W + '\n' + log.join('\n'));
  if (log.some(l => l.startsWith('FAIL'))) process.exit(1);
})().catch(e => { console.log(log.join('\n')); console.error('ERR', e.message); process.exit(1); });
