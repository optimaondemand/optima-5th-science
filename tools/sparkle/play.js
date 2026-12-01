// Notebook Chain play-through harness (G5 science).
// usage (repo root served on localhost:8765):  node tools/sparkle/play.js <WW-LL> [1150|420 ...]
//
// The shared part (this file) does what every lesson needs: a fresh browser at ?steps=0, every planned game rendered
// (D.games in tools/sparkle/lessons/<WW-LL>/play.js), no NC_FAILED, then runs the lesson's own scenario, then the
// shared end checks: Gathered Answers lines, the journal page, reload (the scenario's persist() must still hold),
// every Listen clip played to the end, NC_FAILED after the clips, no sideways scroll, the try-again buttons, no page errors.
// A lesson only writes its own game steps (wrong answers first) in lessons/<WW-LL>/play.js:
//   module.exports = { games: ['.nc-xx', ...], gathered: ['HEADING', ...], scenario: async (t) => {...},
//                      persist: async (t) => ({ name: bool, ... }), again: ['.nc-xx-again', ...] }
// The helper object t: page, ok(cond, msg), center(sel), clearNotes(), tap(sel, i), opt(scope, text), txt(sel),
//   vis(sel), drag(x0, y0, x1, y1), box(sel), tab(id), shot(name).
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const key = process.argv[2]; if (!key) { console.log('usage: play.js WW-LL [widths]'); process.exit(2); }
const widths = process.argv.slice(3).map(Number).filter(Boolean); if (!widths.length) widths.push(1150, 420);
const ROOT = path.resolve(__dirname, '..', '..');
const L = require(path.join(__dirname, 'lessons', key, 'play.js'));
const [w, l] = key.split('-');
const page = fs.readdirSync(ROOT).find(f => f.startsWith(`lesson-${+w}-${l}-`) && f.endsWith('.html'));
const URL = `http://localhost:8765/${page}?steps=0`;
const OUT = path.join(__dirname, 'out', key); fs.mkdirSync(OUT, { recursive: true });

async function run(W) {
  const log = [], fails = [];
  const ok = (c, m) => (c ? log : fails).push((c ? 'PASS ' : 'FAIL ') + m);
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: W, height: 900 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  const ready = async () => { await p.waitForFunction(() => document.documentElement.classList.contains('nc-on'), null, { timeout: 15000 }); await p.waitForTimeout(800); };
  const t = {
    page: p, ctx, W, ok,
    center: async sel => { await p.evaluate(s => { const e = document.querySelector(s); e && e.scrollIntoView({ block: 'center' }); }, sel); await p.waitForTimeout(150); },
    clearNotes: () => p.evaluate(() => document.querySelectorAll('.nc-note').forEach(n => n.remove())),
    tap: async (sel, i = 0) => { await p.evaluate(([s, i]) => document.querySelectorAll(s)[i].scrollIntoView({ block: 'center' }), [sel, i]); await t.clearNotes(); await p.locator(sel).nth(i).click(); await p.waitForTimeout(120); },
    opt: async (scope, text) => { await t.clearNotes(); const x = p.locator(scope + ' .nc-opt', { hasText: text }).first(); await x.evaluate(e => e.scrollIntoView({ block: 'center' })); await x.click(); await p.waitForTimeout(150); },
    txt: s => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : null; }, s),
    vis: s => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && e.offsetParent !== null; }, s),
    box: s => p.locator(s).first().boundingBox(),
    drag: async (x0, y0, x1, y1) => { await p.mouse.move(x0, y0); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); await p.mouse.up(); await p.waitForTimeout(150); },
    tab: async id => { await p.evaluate(i => switchTab(i), id); await p.waitForTimeout(350); },
    shot: async name => p.screenshot({ path: path.join(OUT, `play-${W}-${name}.png`) }),
  };
  try {
    await p.goto(URL); await ready();
    for (const c of L.games) ok(await p.locator(c).count() === 1, 'game rendered ' + c);
    ok(await p.evaluate(() => (window.NC_FAILED || []).length === 0), 'NC_FAILED empty on load');
    await L.scenario(t);
    // shared end checks
    await t.tab('assignment');
    await p.evaluate(() => window.refreshGathered && window.refreshGathered());
    const g = await p.evaluate(() => (document.getElementById('gatheredOutput') || {}).value || '');
    for (const h of L.gathered || []) ok(g.includes(h), 'gathered: ' + h);
    const [pop] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null), p.evaluate(() => { const j = document.querySelector('.nc-journal-btn'); j && j.click(); })]);
    ok(!!pop, 'journal opens a page'); if (pop) await pop.close();
    await p.reload(); await ready();
    if (L.persist) { const per = await L.persist(t); ok(Object.values(per).every(Boolean), 'reload keeps everything ' + JSON.stringify(per)); }
    for (const id of ['vocab', 'lesson', 'quiz', 'assignment']) {
      await t.tab(id);
      const n = await p.locator('#tab-' + id + ' .nc-k-play').count();
      for (let i = 0; i < n; i++) {
        const btn = p.locator('#tab-' + id + ' .nc-k-play').nth(i);
        await btn.evaluate(e => e.scrollIntoView({ block: 'center' })); await t.clearNotes(); await btn.click();
        const ended = await p.waitForFunction(e => !e.closest('.nc-k').classList.contains('nc-k-on'), await btn.elementHandle(), { timeout: 40000, polling: 300 }).then(() => true).catch(() => false);
        ok(ended, 'Listen clip played to the end on ' + id);
      }
    }
    const nf = await p.evaluate(() => window.NC_FAILED || []); ok(nf.length === 0, 'NC_FAILED after clips: ' + JSON.stringify(nf));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll');
    if (L.again && L.again.length) {
      await t.tab('lesson');
      for (const s of L.again) if (await t.vis(s)) await t.tap(s); else ok(false, 'try again visible: ' + s);
      if (L.afterAgain) { const r = await L.afterAgain(t); ok(Object.values(r).every(Boolean), 'try again resets ' + JSON.stringify(r)); }
    }
  } catch (e) { fails.push('CRASH ' + (e && e.message || e).split('\n')[0]); }
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close();
  console.log(fails.join('\n') + (fails.length ? '\n' : '') + `${key} @ ${W}: ${log.length} pass, ${fails.length} fail`);
  return fails.length;
}
(async () => { let f = 0; for (const W of widths) f += await run(W); process.exit(f ? 1 : 0); })();
