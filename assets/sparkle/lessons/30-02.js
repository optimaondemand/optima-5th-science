/* Notebook Chain · 30.02 games — the last page of the year.
   FitzRoy, The Weather Book (London, 1863), p. 347 and the Cautionary Signals plate: "A cone, with the point upwards,
   shows that a gale is probable; at first from the northward." Plus the year-end slide studio "My Year as a Scientist"
   (a port of 3rd grade's Park Slide Studio, wf-studio.js, Nov 2026). Loaded before nc-sparkle.js; runs through window.NC_LESSON. */
(function () {
  'use strict';
  var D, store, save, esc, mk, $, $$, gameHead, job, after, putKeeper, hide, refresh, ping, note, bind, EXTRA_LINES, setPredLine, ncDrag;
  function use(NC) {
    D = NC.D; store = NC.store; save = NC.save; esc = NC.esc; mk = NC.mk; $ = NC.$; $$ = NC.$$; gameHead = NC.gameHead; job = NC.job;
    after = NC.after; putKeeper = NC.putKeeper; hide = NC.hide; refresh = NC.refresh; ping = NC.ping; note = NC.note; bind = NC.bind;
    EXTRA_LINES = NC.extraLines; setPredLine = NC.setPredLine; ncDrag = NC.ncDrag;
  }
  function partBody(n) {
    var l = $$('#tab-lesson .card-head-label').filter(function (e) { return new RegExp('Part ' + n + '|Section ' + n).test(e.textContent); })[0];
    var b = l && l.closest('.card').querySelector('.card-body'); if (!b) throw new Error('Part ' + n + ' card missing');
    return b;
  }
  function shake(x) { ping(true); if (!x) return; x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); }
  function hint(t) { return '<span class="nc-ask-no">🤔 ' + esc(t) + '</span>'; }
  function partCard(n, icon, title, intro, cls) {
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    var sec = mk('div', 'nc-part' + n);
    sec.innerHTML = '<div class="card theme-earth nc-p' + n + 'card"><div class="card-head"><div class="card-head-icon">' + esc(icon) + '</div><div><div class="card-head-label">Part ' + n + '</div><div class="card-head-title">' + esc(title) + '</div></div></div><div class="card-body"><p>' + esc(intro) + '</p><div class="nc-g ' + cls + '"></div></div></div>';
    act.appendChild(sec);
    return sec.querySelector('.' + cls);
  }
  function optsH(list, cls) { return '<div class="nc-opts">' + list.map(function (o, i) { return '<button type="button" class="nc-opt ' + cls + '" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div>'; }
  function wireOpts(g, cls, list, isDone, fbSel, onWin) {
    $$('.' + cls, g).forEach(function (x) {
      x.addEventListener('click', function () {
        if (isDone()) return; var o = list[+x.dataset.i];
        if (o.ok) onWin(); else { shake(x); g.querySelector(fbSel).innerHTML = hint(o.hint); }
      });
    });
  }
  function lockOpts(g, cls, list, on) { $$('.' + cls, g).forEach(function (x) { x.disabled = on; x.classList.toggle('ok', on && !!list[+x.dataset.i].ok); }); }
  function wowH(w, cls) { return '<div class="nc-wow ' + cls + '" hidden><div class="nc-wow-k">' + esc(w.k) + '</div><blockquote class="nc-wow-q">' + esc(w.head) + '</blockquote><p class="nc-wow-nums">' + esc(w.line) + '</p></div>'; }

  /* ───────────── Warm-Up: rank the four clues (predict) ───────────── */
  function buildRank() {
    var P = D.rank; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode, card = pred.closest('.activity-card') || rq.parentNode, actBody = pred.closest('.act-body') || card;
    store.rank = store.rank || {}; var S = store.rank; if (!S.order) S.order = P.start.slice();
    function it(k) { return P.items.filter(function (x) { return x.k === k; })[0]; }
    var g = mk('div', 'nc-g nc-rk');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<ol class="nc-rk-list" aria-label="Your ranking, best clue first"></ol>' +
      '<div class="nc-rk-truth" hidden><p class="nc-p"><b>What the data showed</b></p><p class="nc-p nc-rk-score"></p><p class="nc-p">' + esc(P.reveal) + '</p></div>' +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-rk-save">' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-rk-edit" hidden>' + esc(P.editLabel) + '</button><div class="nc-fb nc-rk-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    function top2() { return S.order.slice(0, 2); }
    function hits() { return top2().filter(function (k) { return P.best.indexOf(k) > -1; }).length; }
    setPredLine(function () {
      if (!S.saved) return [P.lineHead, '(not saved yet)'];
      return [P.lineHead, 'My ranking: ' + S.order.map(function (k, i) { return (i + 1) + '. ' + it(k).name; }).join(', ') + '.' + (S.revealed ? ' The data: humidity and air pressure were the best clues; my top two had ' + hits() + ' of them.' : '')];
    });
    var sel = null;
    function draw() {
      var saved = !!S.saved, ol = g.querySelector('.nc-rk-list');
      ol.innerHTML = S.order.map(function (k, i) { var x = it(k);
        return '<li><button type="button" class="nc-rk-it' + (sel === k ? ' sel' : '') + (S.revealed && P.best.indexOf(k) > -1 ? ' best' : '') + '" data-k="' + k + '"' + (saved ? ' disabled' : '') + '><b class="nc-rk-n">' + (i + 1) + '</b><span>' + x.icon + ' ' + esc(x.name) + '</span>' + (saved ? '' : '<i class="nc-rk-ud"><span data-m="-1" aria-label="Move up">▲</span><span data-m="1" aria-label="Move down">▼</span></i>') + '</button></li>'; }).join('');
      $$('.nc-rk-it', ol).forEach(function (b) {
        b.addEventListener('click', function (e) {
          if (S.saved) return; var k = b.dataset.k, m = e.target.closest('[data-m]');
          if (m) { var i = S.order.indexOf(k), j = i + (+m.dataset.m); if (j < 0 || j >= S.order.length) return; S.order[i] = S.order[j]; S.order[j] = k; sel = null; save(); ping(); draw(); return; }
          if (b.dataset.dragged) return;
          if (sel && sel !== k) { var a = S.order.indexOf(sel), c = S.order.indexOf(k); S.order[a] = k; S.order[c] = sel; sel = null; save(); ping(); } else sel = sel === k ? null : k;
          draw();
        });
        if (!S.saved) ncDrag(b, '.nc-rk-it', function (t) { var a = S.order.indexOf(b.dataset.k), c = S.order.indexOf(t.dataset.k); if (a < 0 || c < 0 || a === c) return; var tmp = S.order[a]; S.order[a] = S.order[c]; S.order[c] = tmp; sel = null; save(); ping(); draw(); });
      });
      g.querySelector('.nc-rk-save').hidden = saved;
      g.querySelector('.nc-rk-edit').hidden = !saved || !!S.revealed;
      g.querySelector('.nc-rk-sfb').innerHTML = saved ? '✅ ' + esc(S.revealed ? P.lockedNote : P.savedNote) : '';
      var tr = g.querySelector('.nc-rk-truth'); tr.hidden = !S.revealed;
      if (S.revealed) tr.querySelector('.nc-rk-score').textContent = 'Your top two clues: ' + top2().map(function (k) { return it(k).name.toLowerCase(); }).join(' and ') + '. ' + (hits() === 2 ? 'Both were the best clues in the data!' : hits() === 1 ? 'One of them was a best clue in the data.' : 'Neither was a best clue in the data. Forecasters learn from data like this.');
      g.classList.toggle('nc-done', saved); g.classList.toggle('nc-rk-locked', saved);
      refresh();
    }
    g.querySelector('.nc-rk-save').addEventListener('click', function () { if (S.saved) return; S.saved = 1; save(); ping(); bind({ rank: S.order.slice() }); note('🔮 ' + esc(P.savedNote)); draw(); });
    g.querySelector('.nc-rk-edit').addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:rule', function () { if (!S.saved) return; S.revealed = 1; save(); draw(); });
    draw();
  }

  /* ───────────── Part 1: hoist FitzRoy's signal for each telegram ───────────── */
  function shapeSVG(t) {
    if (t === 'D') return '<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="8" y="8" width="44" height="44" fill="#1b1b1b"/><g stroke="#4a4a4a" stroke-width="2">' + [16, 24, 32, 40].map(function (x) { return '<line x1="' + x + '" y1="10" x2="' + x + '" y2="50"/>'; }).join('') + '</g></svg>';
    var up = t === 'N';
    return '<svg viewBox="0 0 60 60" aria-hidden="true"><polygon points="' + (up ? '30,6 54,54 6,54' : '6,6 54,6 30,54') + '" fill="#1b1b1b"/></svg>';
  }
  var SHAPE_NAME = { N: 'North Cone (point up)', S: 'South Cone (point down)', D: 'Drum' };
  function buildMast() {
    var M = D.mast; if (!M) return;
    var host = $('.nc-src'); if (!host) throw new Error('source missing');
    store.mast = store.mast || {}; var S = store.mast; S.ok = S.ok || {}; S.pole = S.pole || [];
    var TG = M.tgs;
    function cur() { for (var i = 0; i < TG.length; i++) if (!S.ok[i]) return i; return -1; }
    var g = mk('div', 'nc-g nc-ms');
    g.innerHTML = gameHead(M.kicker, M.title) + '<p class="nc-p">' + esc(M.intro) + '</p>' + job(M.job) +
      '<div class="nc-ms-lab"><div class="nc-ms-left"><div class="nc-ms-tg" aria-live="polite"></div>' +
        '<div class="nc-ms-tray"><span class="nc-ms-tl">Shapes:</span><button type="button" class="nc-ms-add" data-t="cone">' + shapeSVG('N') + '<small>Cone</small></button><button type="button" class="nc-ms-add" data-t="D">' + shapeSVG('D') + '<small>Drum</small></button></div>' +
        '<div class="nc-ms-btns"><button type="button" class="nc-btn nc-ms-go">🚩 Hoist</button><button type="button" class="nc-cup-edit nc-ms-clr">✕ Clear the pole</button></div><div class="nc-fb nc-ms-fb" aria-live="polite"></div>' +
        '<ol class="nc-ms-log"></ol></div>' +
        '<div class="nc-ms-scene"><div class="nc-ms-pole" aria-label="The signal pole"><i class="nc-ms-yard"></i><div class="nc-ms-slot" data-s="0"></div><div class="nc-ms-slot" data-s="1"></div></div><div class="nc-ms-sea" aria-hidden="true">⛵</div></div></div>' +
      '<div class="nc-ms-ask" hidden><div class="nc-q">' + esc(M.q) + '</div>' + optsH(M.opts, 'nc-ms-o') + '<div class="nc-fb nc-ms-afb" aria-live="polite"></div></div>' +
      wowH(M.wow, 'nc-ms-wow') +
      '<button type="button" class="nc-cup-edit nc-ms-again" hidden>' + esc(M.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(M.credit) + '</p>';
    after(host, g);
    var fb = g.querySelector('.nc-ms-fb');
    function view() {
      var c = cur(), all = c < 0;
      g.querySelector('.nc-ms-tg').innerHTML = all ? '<b>📨 All five telegrams answered.</b>' : '<span class="nc-ms-tk">📨 Telegram ' + (c + 1) + ' of ' + TG.length + ' · from London</span><b>' + esc(TG[c].t.toUpperCase()) + '</b>';
      $$('.nc-ms-slot', g).forEach(function (sl, i) {
        var t = S.pole[i]; sl.innerHTML = t ? '<button type="button" class="nc-ms-sh" data-i="' + i + '" aria-label="' + esc(SHAPE_NAME[t]) + (t === 'D' ? '' : '. Tap to flip it.') + '">' + shapeSVG(t) + '</button>' : '';
        sl.classList.toggle('empty', !t);
      });
      $$('.nc-ms-sh', g).forEach(function (b) { b.addEventListener('click', function () { var i = +b.dataset.i, t = S.pole[i]; if (t === 'D') { S.pole.splice(i, 1); } else S.pole[i] = t === 'N' ? 'S' : 'N'; save(); ping(); view(); }); });
      g.querySelector('.nc-ms-log').innerHTML = TG.map(function (t, i) { return S.ok[i] ? '<li>✅ ' + esc(t.t) + ' <i>' + esc(t.say) + '</i></li>' : ''; }).join('');
      $$('.nc-ms-add, .nc-ms-go, .nc-ms-clr', g).forEach(function (b) { b.disabled = all; });
      g.querySelector('.nc-ms-ask').hidden = !all;
      if (S.ans) { lockOpts(g, 'nc-ms-o', M.opts, true); g.querySelector('.nc-ms-afb').innerHTML = '✅ ' + esc(M.win); }
      g.querySelector('.nc-ms-wow').hidden = !S.ans; g.querySelector('.nc-ms-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans); refresh();
    }
    $$('.nc-ms-add', g).forEach(function (b) { b.addEventListener('click', function () { if (cur() < 0) return; if (S.pole.length >= 2) { fb.innerHTML = hint('The pole holds two shapes at most. Tap a drum to take it off, or Clear the pole.'); return; } S.pole.push(b.dataset.t === 'D' ? 'D' : 'N'); fb.textContent = ''; save(); ping(); view(); }); });
    g.querySelector('.nc-ms-clr').addEventListener('click', function () { S.pole = []; fb.textContent = ''; save(); view(); });
    g.querySelector('.nc-ms-go').addEventListener('click', function () {
      var c = cur(); if (c < 0) return; var a = TG[c].ans, p = S.pole, H = M.hints, why = null;
      if (!p.length) why = H.none;
      else if (p.join() === a.join()) { S.ok[c] = 1; S.pole = []; save(); ping(); fb.innerHTML = '✅ ' + esc(TG[c].say) + (cur() < 0 ? ' All five done!' : ' Next telegram.'); view(); return; }
      else if (a.length === 2 && p.length < 2) why = H.need2;
      else if (a.length === 1 && p.length === 2) why = H.one;
      else if (a.length === 2 && p.slice().sort().join() === a.slice().sort().join()) why = H.order;
      else if (a.length === 1 && a[0] !== 'D' && p[0] === 'D') why = H.drum;
      else why = H.dir;
      shake(g.querySelector('.nc-ms-pole')); fb.innerHTML = hint(why);
    });
    wireOpts(g, 'nc-ms-o', M.opts, function () { return !!S.ans; }, '.nc-ms-afb', function () { S.ans = 1; save(); ping(); bind({ mast: 1 }); note('🚩 ' + esc(M.doneNote)); view(); });
    g.querySelector('.nc-ms-again').addEventListener('click', function () { S.ok = {}; S.pole = []; S.ans = 0; save(); fb.textContent = ''; g.querySelector('.nc-ms-afb').innerHTML = ''; lockOpts(g, 'nc-ms-o', M.opts, false); view(); });
    EXTRA_LINES.push(function () { return ['--- PART 1: HOIST FITZROY\'S SIGNALS ---', S.ans ? M.line : '(not finished yet)']; });
    view();
  }

  /* ───────────── Part 2: read the weather balloon (shade the warm air, name what lands) ───────────── */
  function buildSnd() {
    var Q = D.snd; if (!Q) return;
    var body = partBody(2);
    store.snd = store.snd || {}; var S = store.snd; S.done = S.done || {}; S.warm = S.warm || {};
    var B = Q.balloons, Hs = Q.h, NB = Hs.length - 1;
    function warmTrue(b, i) { return (b.t[i] + b.t[i + 1]) / 2 > 32; }
    function cur() { if (S.at != null && !S.done[B[S.at].k]) return S.at; for (var i = 0; i < B.length; i++) if (!S.done[B[i].k]) return i; return -1; }
    var g = mk('div', 'nc-g nc-sd');
    g.innerHTML = gameHead(Q.kicker, Q.title) + '<p class="nc-p">' + esc(Q.intro) + '</p>' + job(Q.job) +
      '<div class="nc-sd-tabs"></div>' +
      '<div class="nc-sd-lab"><div class="nc-sd-chart"><svg viewBox="0 0 420 330" role="img" aria-label="A weather balloon temperature line: height going up, temperature going right, with a dashed line at 32 degrees F."></svg></div>' +
        '<div class="nc-sd-side"><div class="nc-sd-step1"></div><div class="nc-sd-types">' + Q.types.map(function (t) { return '<button type="button" class="nc-sd-ty" data-k="' + t.k + '">' + t.icon + ' ' + esc(t.name) + '</button>'; }).join('') + '</div><div class="nc-fb nc-sd-fb" aria-live="polite"></div></div></div>' +
      '<div class="nc-sd-ask" hidden><div class="nc-q">' + esc(Q.q) + '</div>' + optsH(Q.opts, 'nc-sd-o') + '<div class="nc-fb nc-sd-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-sd-again" hidden>' + esc(Q.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Q.credit) + '</p><div class="nc-sd-bars"></div>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-sd-fb'), svg = g.querySelector('svg');
    var X0 = 60, X1 = 400, Y0 = 290, Y1 = 20, TMIN = 10, TMAX = 50;
    function x(t) { return X0 + (t - TMIN) / (TMAX - TMIN) * (X1 - X0); }
    function y(h) { return Y0 - h / 3 * (Y0 - Y1); }
    function marked(b) { var w = S.warm[b.k] || {}; return w; }
    function shadeOk(b) { var w = marked(b); for (var i = 0; i < NB; i++) if (!!w[i] !== warmTrue(b, i)) return false; return true; }
    function chart(b) {
      var w = marked(b), h = '';
      for (var i = 0; i < NB; i++) h += '<rect class="nc-sd-band' + (w[i] ? ' warm' : '') + '" data-i="' + i + '" x="' + X0 + '" y="' + y(Hs[i + 1]) + '" width="' + (X1 - X0) + '" height="' + (y(Hs[i]) - y(Hs[i + 1])) + '"/>';
      [10, 20, 30, 40, 50].forEach(function (t) { h += '<text x="' + x(t) + '" y="' + (Y0 + 18) + '" text-anchor="middle" font-size="12" fill="#5a4d3e">' + t + '°</text>'; });
      Hs.forEach(function (v) { h += '<text x="' + (X0 - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="12" fill="#5a4d3e">' + v + ' km</text>'; });
      h += '<line x1="' + x(32) + '" y1="' + Y1 + '" x2="' + x(32) + '" y2="' + Y0 + '" stroke="#3f86d9" stroke-width="2.5" stroke-dasharray="6 5"/><text x="' + (x(32) + 4) + '" y="' + (Y1 + 12) + '" font-size="12" font-weight="800" fill="#3f86d9">32°F freezing</text>';
      h += '<rect x="' + X0 + '" y="' + Y0 + '" width="' + (X1 - X0) + '" height="6" fill="#8b6b4a"/><text x="' + X1 + '" y="' + (Y0 + 32) + '" text-anchor="end" font-size="12" fill="#5a4d3e">temperature (°F) →</text>';
      h += '<polyline fill="none" stroke="#e0453a" stroke-width="4" stroke-linejoin="round" points="' + b.t.map(function (t, i) { return x(t) + ',' + y(Hs[i]); }).join(' ') + '"/>';
      b.t.forEach(function (t, i) { h += '<circle cx="' + x(t) + '" cy="' + y(Hs[i]) + '" r="4.5" fill="#e0453a"/>'; });
      h += '<text x="' + (x(b.t[NB]) + 8) + '" y="' + (y(3) + 4) + '" font-size="18">🎈</text>';
      svg.innerHTML = h;
      $$('.nc-sd-band', svg).forEach(function (r) { r.addEventListener('click', function () { if (S.done[b.k] || S.shadeOk === b.k) return; var w = S.warm[b.k] = S.warm[b.k] || {}, i = +r.dataset.i; w[i] = w[i] ? 0 : 1; save(); ping(); view(); }); });
    }
    function view() {
      var c = cur(), all = c < 0;
      g.querySelector('.nc-sd-tabs').innerHTML = B.map(function (b, i) { return '<button type="button" class="nc-sd-tab' + (i === (all ? -1 : c) ? ' on' : '') + (S.done[b.k] ? ' ok' : '') + '" data-i="' + i + '">' + (S.done[b.k] ? '✅ ' : '🎈 ') + esc(b.name) + '</button>'; }).join('');
      $$('.nc-sd-tab', g).forEach(function (t) { t.addEventListener('click', function () { var i = +t.dataset.i; if (S.done[B[i].k]) return; S.at = i; save(); view(); }); });
      var b = all ? B[B.length - 1] : B[c]; chart(b);
      var sOk = all || S.done[b.k] || S.shadeOk === b.k;
      g.querySelector('.nc-sd-step1').innerHTML = all ? '<p class="nc-p">✅ All five balloons read.</p>' : sOk ? '<p class="nc-p">✅ Warm air marked. Now: what lands on the ground?</p>' : '<p class="nc-p"><b>Step 1:</b> tap every band of air that is above freezing. Tap again to unmark.</p><button type="button" class="nc-cup-edit nc-sd-chk">✓ Check my bands</button>';
      var ck = g.querySelector('.nc-sd-chk'); if (ck) ck.addEventListener('click', function () {
        if (shadeOk(b)) { S.shadeOk = b.k; save(); ping(); fb.textContent = ''; view(); }
        else { shake(ck); var n = 0; for (var i = 0; i < NB; i++) if (warmTrue(b, i)) n++; fb.innerHTML = hint(n ? 'Not quite. A band is warm when the red line is to the RIGHT of the blue 32°F line there. This balloon has ' + n + ' warm band' + (n > 1 ? 's' : '') + '.' : 'Look again: is the red line ever to the right of the 32°F line?'); }
      });
      $$('.nc-sd-ty', g).forEach(function (t) { t.disabled = all || !sOk; });
      g.querySelector('.nc-sd-ask').hidden = !all;
      if (S.ans) { lockOpts(g, 'nc-sd-o', Q.opts, true); g.querySelector('.nc-sd-afb').innerHTML = '✅ ' + esc(Q.win); }
      g.querySelector('.nc-sd-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans); refresh();
    }
    $$('.nc-sd-ty', g).forEach(function (t) { t.addEventListener('click', function () {
      var c = cur(); if (c < 0) return; var b = B[c];
      if (t.dataset.k === b.ans) { S.done[b.k] = 1; S.at = null; S.shadeOk = null; save(); ping(); fb.innerHTML = '✅ ' + esc(b.why); view(); }
      else { shake(t); var w = 0, lowCold = 0; for (var i = 0; i < NB; i++) if (warmTrue(b, i)) w++; for (i = 0; i < NB && !warmTrue(b, i); i++) lowCold++;
        fb.innerHTML = hint(!w ? 'No band is warm, so nothing melts. What falls from a cloud when it never melts?' : warmTrue(b, 0) ? 'The air right by the ground is warm. What happens to melted snow that stays warm all the way down?' : lowCold >= 2 ? 'It melts up high, then falls through a DEEP cold layer near the ground. It has time to refreeze in the air.' : 'It melts up high, but the cold air at the ground is very thin. It can\'t refreeze in the air: it freezes when it hits the ground.'); }
    }); });
    wireOpts(g, 'nc-sd-o', Q.opts, function () { return !!S.ans; }, '.nc-sd-afb', function () { S.ans = 1; save(); ping(); bind({ snd: 1 }); note('🎈 ' + esc(Q.doneNote)); view(); });
    g.querySelector('.nc-sd-again').addEventListener('click', function () { S.done = {}; S.warm = {}; S.at = null; S.shadeOk = null; S.ans = 0; save(); fb.textContent = ''; g.querySelector('.nc-sd-afb').innerHTML = ''; lockOpts(g, 'nc-sd-o', Q.opts, false); view(); });
    EXTRA_LINES.push(function () { return ['--- PART 2: READ THE WEATHER BALLOON ---', S.ans ? Q.line : '(not finished yet)']; });
    view();
  }

  /* ───────────── Part 3: pack the kit (shapes in a grid), then make the plan ───────────── */
  function buildKit() {
    var K = D.readykit; if (!K) return;
    var body = partBody(3);
    store.kit = store.kit || {}; var S = store.kit; S.at = S.at || {}; S.plan = S.plan || {};
    var C = K.cols, R = K.rows, IT = K.items, sel = null;
    function item(k) { return IT.filter(function (x) { return x.k === k; })[0]; }
    function dims(k) { var x = item(k), r = (S.rot || {})[k]; return r ? [x.h, x.w] : [x.w, x.h]; }
    function cells(k, c, r) { var d = dims(k), o = []; for (var i = 0; i < d[0]; i++) for (var j = 0; j < d[1]; j++) o.push([c + i, r + j]); return o; }
    function occ(skip) { var m = {}; Object.keys(S.at).forEach(function (k) { if (k === skip) return; var p = S.at[k]; cells(k, p[0], p[1]).forEach(function (q) { m[q[0] + ',' + q[1]] = k; }); }); return m; }
    function fits(k, c, r) { var m = occ(k); return cells(k, c, r).every(function (q) { return q[0] < C && q[1] < R && !m[q[0] + ',' + q[1]]; }); }
    function packedOk() { return IT.every(function (x) { return !!S.at[x.k] === !!x.need; }); }
    var g = mk('div', 'nc-g nc-kt');
    g.innerHTML = gameHead(K.kicker, K.title) + '<p class="nc-p">' + esc(K.intro) + '</p>' + job(K.job) +
      '<div class="nc-kt-lab"><div class="nc-kt-shelf" aria-label="Things you could pack"></div><div class="nc-kt-bagw"><div class="nc-kt-bag" style="--c:' + C + ';--r:' + R + '"></div><div class="nc-kt-cnt"></div></div></div>' +
      '<div class="nc-kt-btns"><button type="button" class="nc-btn nc-kt-chk">✓ Check my kit</button></div><div class="nc-fb nc-kt-fb" aria-live="polite"></div>' +
      '<div class="nc-kt-plan" hidden><div class="nc-q">' + esc(K.plan.title) + '</div><p class="nc-p">' + esc(K.plan.intro) + '</p>' +
        K.plan.slots.map(function (s, i) { return '<div class="nc-kt-slot" data-i="' + i + '"><div class="nc-kt-sq">' + esc(s.q) + '</div>' + optsH(s.opts, 'nc-kt-po') + '<div class="nc-fb nc-kt-pfb" aria-live="polite"></div></div>'; }).join('') + '</div>' +
      '<div class="nc-kt-ask" hidden><div class="nc-q">' + esc(K.q) + '</div>' + optsH(K.opts, 'nc-kt-o') + '<div class="nc-fb nc-kt-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-kt-again" hidden>' + esc(K.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(K.credit) + '</p>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-kt-fb');
    function view() {
      var locked = !!S.packed;
      g.querySelector('.nc-kt-shelf').innerHTML = IT.filter(function (x) { return !S.at[x.k]; }).map(function (x) { var d = dims(x.k);
        return '<div class="nc-kt-sh' + (sel === x.k ? ' sel' : '') + '"><button type="button" class="nc-kt-it" data-k="' + x.k + '" style="--w:' + d[0] + ';--h:' + d[1] + '"' + (locked ? ' disabled' : '') + '><i>' + x.icon + '</i><small>' + esc(x.name) + '</small></button>' + (x.w !== x.h && !locked ? '<button type="button" class="nc-kt-rot" data-k="' + x.k + '" aria-label="Turn ' + esc(x.name) + '">⟳</button>' : '') + '</div>'; }).join('') || '<p class="nc-p">Everything is in the bag.</p>';
      var bag = g.querySelector('.nc-kt-bag'), h = '';
      for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) h += '<button type="button" class="nc-kt-cell" data-c="' + c + '" data-r="' + r + '" style="grid-column:' + (c + 1) + ';grid-row:' + (r + 1) + '" aria-label="Backpack square ' + (r * C + c + 1) + '"' + (locked ? ' disabled' : '') + '></button>';
      Object.keys(S.at).forEach(function (k) { var p = S.at[k], d = dims(k), x = item(k);
        h += '<button type="button" class="nc-kt-in' + (S.checked && !x.need ? ' bad' : '') + '" data-k="' + k + '" title="' + esc(x.name) + '" style="grid-column:' + (p[0] + 1) + ' / span ' + d[0] + ';grid-row:' + (p[1] + 1) + ' / span ' + d[1] + '"' + (locked ? ' disabled' : '') + '><i>' + x.icon + '</i><small>' + esc(x.name) + '</small></button>'; });
      bag.innerHTML = h;
      var used = Object.keys(S.at).reduce(function (a, k) { var d = dims(k); return a + d[0] * d[1]; }, 0);
      g.querySelector('.nc-kt-cnt').textContent = used + ' of ' + (C * R) + ' squares used';
      $$('.nc-kt-it', g).forEach(function (b) { b.addEventListener('click', function () { if (S.packed) return; sel = sel === b.dataset.k ? null : b.dataset.k; fb.textContent = sel ? 'Now tap a square in the backpack for the ' + item(sel).name.toLowerCase() + '.' : ''; view(); }); });
      $$('.nc-kt-rot', g).forEach(function (b) { b.addEventListener('click', function () { S.rot = S.rot || {}; S.rot[b.dataset.k] = S.rot[b.dataset.k] ? 0 : 1; save(); ping(); view(); }); });
      $$('.nc-kt-cell', g).forEach(function (b) { b.addEventListener('click', function () {
        if (S.packed || !sel) return; var c = +b.dataset.c, r = +b.dataset.r;
        if (!fits(sel, c, r)) { shake(b); fb.innerHTML = hint('It doesn\'t fit there. Try another square, or turn it with ⟳.'); return; }
        S.at[sel] = [c, r]; sel = null; S.checked = 0; save(); ping(); fb.textContent = ''; view(); }); });
      $$('.nc-kt-in', g).forEach(function (b) { b.addEventListener('click', function () { if (S.packed) return;
        if (sel) { shake(b); fb.innerHTML = hint('That space is taken by the ' + item(b.dataset.k).name.toLowerCase() + '. Tap an empty square, or turn it with ⟳.'); return; }
        delete S.at[b.dataset.k]; S.checked = 0; save(); ping(); view(); }); });
      g.querySelector('.nc-kt-chk').disabled = locked;
      var pl = g.querySelector('.nc-kt-plan'); pl.hidden = !locked;
      $$('.nc-kt-slot', g).forEach(function (sl) { var i = +sl.dataset.i, s = K.plan.slots[i]; if (S.plan[s.k]) { lockOpts(sl, 'nc-kt-po', s.opts, true); sl.querySelector('.nc-kt-pfb').innerHTML = '✅ Decided.'; } });
      var planned = K.plan.slots.every(function (s) { return S.plan[s.k]; });
      g.querySelector('.nc-kt-ask').hidden = !planned;
      if (S.ans) { lockOpts(g, 'nc-kt-o', K.opts, true); g.querySelector('.nc-kt-afb').innerHTML = '✅ ' + esc(K.win); }
      g.querySelector('.nc-kt-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans); refresh();
    }
    g.querySelector('.nc-kt-chk').addEventListener('click', function () {
      if (S.packed) return; S.checked = 1; save();
      var bad = IT.filter(function (x) { return S.at[x.k] && !x.need; }), miss = IT.filter(function (x) { return x.need && !S.at[x.k]; });
      if (bad.length) { shake(g.querySelector('.nc-kt-bag')); fb.innerHTML = hint('Take out the ' + bad[0].name.toLowerCase() + ': ' + bad[0].why + ' (Tap it to unpack it.)'); view(); return; }
      if (miss.length) { shake(g.querySelector('.nc-kt-bag')); fb.innerHTML = hint(miss.length + ' item' + (miss.length > 1 ? 's' : '') + ' from the official list ' + (miss.length > 1 ? 'are' : 'is') + ' still on the shelf, like the ' + miss[0].name.toLowerCase() + (miss[0].why ? ' (' + miss[0].why.toLowerCase().replace(/\.$/, '') + ')' : '') + '. Make room!'); view(); return; }
      S.packed = 1; save(); ping(); fb.innerHTML = '✅ Kit packed: everything from the official list, and nothing that doesn\'t belong. Now the plan.'; view();
    });
    $$('.nc-kt-slot', g).forEach(function (sl) { var s = K.plan.slots[+sl.dataset.i];
      wireOpts(sl, 'nc-kt-po', s.opts, function () { return !!S.plan[s.k]; }, '.nc-kt-pfb', function () { S.plan[s.k] = 1; save(); ping(); view(); }); });
    wireOpts(g, 'nc-kt-o', K.opts, function () { return !!S.ans; }, '.nc-kt-afb', function () { S.ans = 1; save(); ping(); bind({ kit: 1 }); note('🎒 ' + esc(K.doneNote)); view(); });
    g.querySelector('.nc-kt-again').addEventListener('click', function () { S.at = {}; S.rot = {}; S.plan = {}; S.packed = 0; S.checked = 0; S.ans = 0; sel = null; save(); fb.textContent = '';
      $$('.nc-kt-pfb, .nc-kt-afb', g).forEach(function (e) { e.innerHTML = ''; }); $$('.nc-kt-slot', g).forEach(function (sl) { lockOpts(sl, 'nc-kt-po', K.plan.slots[+sl.dataset.i].opts, false); }); lockOpts(g, 'nc-kt-o', K.opts, false); view(); });
    EXTRA_LINES.push(function () { return ['--- PART 3: MY KIT AND MY FAMILY PLAN ---', S.ans ? K.line : '(not finished yet)']; });
    view();
  }

  /* ───────────── Part 4: tune a rain rule on week 1, test it on week 2, then name the kind ───────────── */
  function buildRule() {
    var U = D.rule; if (!U) return;
    var g = partCard(4, U.icon, U.cardTitle, U.cardIntro, 'nc-rl');
    store.rule = store.rule || {}; var S = store.rule; if (!S.p) S.p = 'any'; if (S.h == null) S.h = U.hstart; S.kind = S.kind || {};
    var W = U.weeks;
    function falling(w, i) { var d = W[w].days; if (d[i].tr === 'falling') return true; if (S.p !== 'two') return false; if (i > 0) return d[i - 1].tr === 'falling'; return w === 1 ? W[0].days[6].tr === 'falling' : false; }
    function predict(w, i) { var d = W[w].days[i]; if (d.hum < S.h) return false; return S.p === 'any' ? true : falling(w, i); }
    function score(w) { return W[w].days.filter(function (d, i) { return predict(w, i) === !!d.wet; }).length; }
    g.innerHTML = gameHead(U.kicker, U.title) + '<p class="nc-p">' + esc(U.intro) + '</p>' + job(U.job) +
      '<div class="nc-rl-ctl"><label><span>⏲️ Pressure clue</span><select class="nc-rl-p">' + U.pres.map(function (o) { return '<option value="' + o.k + '">' + esc(o.t) + '</option>'; }).join('') + '</select></label>' +
        '<label><span>💧 Humidity at least <b class="nc-rl-hv"></b></span><input type="range" class="nc-rl-h" min="' + U.hmin + '" max="' + U.hmax + '" step="' + U.hstep + '" aria-label="Humidity at least, in percent"></label>' +
        '<p class="nc-rl-say" aria-live="polite"></p></div>' +
      W.map(function (wk, w) { return '<div class="nc-rl-wk" data-w="' + w + '"' + (w ? ' hidden' : '') + '><div class="nc-rl-wh"><b>' + esc(wk.name) + '</b><span class="nc-rl-sc"></span></div><div class="nc-rl-tw"><table class="nc-rl-t"><thead><tr><th>Day</th><th>Temp</th><th>Pressure</th><th>Humidity</th><th>Wind</th><th>What happened</th><th>Rule says</th></tr></thead><tbody></tbody></table></div></div>'; }).join('') +
      '<div class="nc-rl-btns"><button type="button" class="nc-btn nc-rl-test">▶ Test on week 2</button></div><div class="nc-fb nc-rl-fb" aria-live="polite"></div>' +
      '<p class="nc-ph-tag">' + esc(U.modelTag) + '</p>' +
      '<div class="nc-rl-kinds" hidden><div class="nc-q">' + esc(U.kinds.q) + '</div>' + U.kinds.days.map(function (k, i) { return '<div class="nc-rl-kd" data-i="' + i + '"><b>' + esc(k.d) + '</b>' + ['rain', 'snow', 'sleet'].map(function (t) { return '<button type="button" class="nc-rl-kb" data-t="' + t + '">' + ({ rain: '🌧️ Rain', snow: '❄️ Snow', sleet: '🧊 Sleet' })[t] + '</button>'; }).join('') + '<span class="nc-rl-kf"></span></div>'; }).join('') + '</div>' +
      '<div class="nc-rl-twist" hidden><div class="nc-wow-k">' + esc(U.twist.k) + '</div><div class="nc-q">' + esc(U.twist.head) + '</div>' + optsH(U.twist.opts, 'nc-rl-o') + '<div class="nc-fb nc-rl-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-rl-again" hidden>' + esc(U.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(U.credit) + '</p>';
    var fb = g.querySelector('.nc-rl-fb'), ps = g.querySelector('.nc-rl-p'), hs = g.querySelector('.nc-rl-h');
    function both() { return score(0) === 7 && score(1) === 7; }
    function view() {
      var lock = !!S.ruleOk;
      ps.value = S.p; hs.value = S.h; ps.disabled = hs.disabled = lock;
      g.querySelector('.nc-rl-hv').textContent = S.h + '%';
      g.querySelector('.nc-rl-say').textContent = 'My rule: precipitation when humidity is at least ' + S.h + '%' + (S.p === 'today' ? ' AND the pressure is falling today.' : S.p === 'two' ? ' AND the pressure fell today or yesterday.' : '.');
      W.forEach(function (wk, w) {
        var box = g.querySelector('.nc-rl-wk[data-w="' + w + '"]'); box.hidden = w === 1 && !S.tested;
        box.querySelector('tbody').innerHTML = wk.days.map(function (d, i) { var p = predict(w, i), ok = p === !!d.wet;
          return '<tr class="' + (d.wet ? 'wet' : '') + '"><td>' + d.d + '</td><td>' + esc(d.t) + '</td><td>' + d.p.toFixed(2) + ' in, ' + d.tr + '</td><td>' + d.hum + '%</td><td>' + esc(d.wind) + '</td><td>' + esc(d.pr) + '</td><td class="' + (ok ? 'ok' : 'no') + '">' + (p ? '☔' : '☀️') + ' ' + (ok ? '✅' : '❌') + '</td></tr>'; }).join('');
        box.querySelector('.nc-rl-sc').textContent = score(w) + ' of 7 right';
      });
      g.querySelector('.nc-rl-test').hidden = !!S.tested || lock;
      g.querySelector('.nc-rl-kinds').hidden = !lock;
      U.kinds.days.forEach(function (k, i) { var row = g.querySelector('.nc-rl-kd[data-i="' + i + '"]'), v = S.kind[i];
        $$('.nc-rl-kb', row).forEach(function (b) { b.disabled = !!v; b.classList.toggle('ok', v === b.dataset.t); });
        if (v) row.querySelector('.nc-rl-kf').textContent = '✅ ' + k.why; });
      var kindsOk = U.kinds.days.every(function (k, i) { return S.kind[i]; });
      g.querySelector('.nc-rl-twist').hidden = !kindsOk;
      if (S.ans) { lockOpts(g, 'nc-rl-o', U.twist.opts, true); g.querySelector('.nc-rl-afb').innerHTML = '✅ ' + esc(U.twist.win); }
      g.querySelector('.nc-rl-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans); refresh();
    }
    function feedback() {
      if (S.ruleOk) return;
      var a = score(0), b = score(1);
      if (!S.tested) { fb.innerHTML = a === 7 ? '✅ 7 of 7 on week 1! Now test the same rule on new data: press Test on week 2.' : esc('Week 1: ' + a + ' of 7. Keep tuning.') + (S.p === 'today' && W[0].days[3].hum >= S.h ? ' ' + hint(U.thuHint) : ''); return; }
      if (a === 7 && b === 7) { S.ruleOk = 1; save(); ping(); fb.innerHTML = '✅ 7 of 7 on BOTH weeks. That rule is a real pattern, not luck. Now: what kind fell?'; document.dispatchEvent(new Event('nc:rule')); view(); return; }
      var why = [];
      if (S.p === 'any' && W[1].days[0].hum >= S.h) why.push(U.fogHint);
      if (S.p === 'today' && W[0].days[3].hum >= S.h) why.push(U.thuHint);
      fb.innerHTML = esc('Week 1: ' + a + ' of 7. Week 2: ' + b + ' of 7. ') + (why.length ? hint(why[0]) : hint('Look at the ❌ days. What was different about the pressure or humidity those days?'));
    }
    ps.addEventListener('change', function () { if (S.ruleOk) return; S.p = ps.value; save(); ping(); view(); feedback(); });
    hs.addEventListener('input', function () { if (S.ruleOk) return; S.h = +hs.value; save(); view(); });
    hs.addEventListener('change', function () { feedback(); });
    g.querySelector('.nc-rl-test').addEventListener('click', function () { if (score(0) < 7) { shake(g.querySelector('.nc-rl-test')); fb.innerHTML = hint('First get 7 of 7 on week 1. Look at the ❌ days.'); return; } S.tested = 1; save(); ping(); view(); feedback(); });
    $$('.nc-rl-kd', g).forEach(function (row) { var i = +row.dataset.i, k = U.kinds.days[i];
      $$('.nc-rl-kb', row).forEach(function (b) { b.addEventListener('click', function () { if (S.kind[i]) return; if (b.dataset.t === k.ans) { S.kind[i] = k.ans; save(); ping(); view(); } else { shake(b); row.querySelector('.nc-rl-kf').innerHTML = hint('Check ' + k.d + '\'s temperature: ' + W[0].days.filter(function (d) { return d.d === k.d; })[0].t + '.'); } }); }); });
    wireOpts(g, 'nc-rl-o', U.twist.opts, function () { return !!S.ans; }, '.nc-rl-afb', function () { S.ans = 1; save(); ping(); bind({ rule: { p: S.p, h: S.h } }); note('📊 ' + esc(U.doneNote)); view(); });
    g.querySelector('.nc-rl-again').addEventListener('click', function () { S.p = 'any'; S.h = U.hstart; S.tested = 0; S.ruleOk = 0; S.kind = {}; S.ans = 0; save(); fb.textContent = ''; g.querySelector('.nc-rl-afb').innerHTML = ''; lockOpts(g, 'nc-rl-o', U.twist.opts, false); view(); });
    EXTRA_LINES.push(function () { return ['--- PART 4: MY RAIN RULE ---', S.ans ? 'My rule: precipitation when humidity is at least ' + S.h + '%' + (S.p === 'two' ? ' and the pressure fell today or yesterday' : S.p === 'today' ? ' and the pressure is falling today' : '') + '. It was right on 7 of 7 days in week 1 and 7 of 7 in week 2. Temperature told the kind: Wednesday rain (55°F), Thursday snow (30°F), Saturday sleet (38°F up high, 30°F at the ground).' : '(not finished yet)']; });
    view(); if (S.tested || S.p !== 'any') feedback();
  }

  /* ═════════════ My Year as a Scientist: the year-end slide studio (port of G3's Park Slide Studio) ═════════════ */
  function buildStudio() {
    var ST = D.studio; if (!ST) return;
    var tab = $('#tab-assignment'); if (!tab) return;
    var KEY = 'oao.nc.g5sci.studio', S = {};
    try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { S = {}; }
    S.slides = S.slides || {};
    var warned = false;
    function sv() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { if (!warned) { warned = true; note('Your slides are too big to save in this browser. Finish and download them before you close the page.'); } } refresh(); }
    function words(t) { return ((t || '').trim().match(/[A-Za-z0-9'’]+/g) || []).length; }
    function bookAll() { try { return JSON.parse(localStorage.getItem('oao.nc.g5sci.notebook') || '{}') || {}; } catch (e) { return {}; } }
    var CR = ST.criteria, MAXW = ST.words || 35, MINW = ST.minWords || 6, SCI = ST.sci, REC = {}, recNow = null, MAXREC = 30;
    function sci() { return SCI.filter(function (x) { return x.k === S.sci; })[0] || null; }
    function deck() { var p = sci(); if (!p) return null; var d = S.slides[p.k]; if (!d) d = S.slides[p.k] = CR.map(function () { return { text: '', img: null, up: null }; }); return d; }
    function allPhotos() { var o = []; SCI.forEach(function (x) { x.photos.forEach(function (ph) { o.push(ph); }); }); return o; }
    function photo(img) { var all = allPhotos(); return all.filter(function (x) { return x.img === img; })[0] || null; }
    function picSrc(s) { return s.up || s.img || ''; }
    function fill(t, p) { return (t || '').replace(/\{name\}/g, p.name).replace(/\{year\}/g, p.year).replace(/\{page\}/g, p.page); }
    function named(p, t) { t = (t || '').toLowerCase(); return p.names.some(function (n) { return t.indexOf(n) > -1; }); }
    function specific(t) { return /\d/.test(t) || /\b(because|so|since|which|when|by)\b/i.test(t); }
    function check(i) {   // [words ok, picture ok, criterion ok, criterion label]
      var p = sci(), s = deck()[i], c = CR[i], t = s.text.trim(), w = words(t), wok = w >= MINW && w <= MAXW, pic = !!picSrc(s), ok, lab;
      if (c.k === 'sci') { ok = named(p, t) && /\d/.test(t); lab = 'Names ' + p.name + ' and a year or number'; }
      else if (c.k === 'change') { ok = /\bnow\b/i.test(t) && /\b(because|so|since)\b/i.test(t); lab = 'Uses "now" and "because"'; }
      else if (c.k === 'next') { ok = /\?\s*$/.test(t); lab = 'Ends with a question mark'; }
      else { ok = specific(t) || named(p, t); lab = 'A specific detail (a number, a name, or "because")'; }
      return [wok, pic, ok, lab];
    }
    function slideOk(i) { var r = check(i); return r[0] && r[1] && r[2]; }
    function nDone() { return deck() ? CR.filter(function (c, i) { return slideOk(i); }).length : 0; }
    var root = mk('div', 'ys');
    var wrap = mk('section', 'nc-ys-card');
    wrap.innerHTML = '<div class="nc-ys-head"><div class="nc-ys-k">📓 The Notebook Chain · Page 30 · The last page</div><h3>Final assignment: My Year as a Scientist</h3><p>Make a 3 minute slide show about <b>one scientist from your Notebook Chain</b> and what you learned from them. Your six slides tell one story: who they were and what they asked, what they found, what YOU found when you tried it, how your thinking changed, and what you still wonder. Then practice it out loud and download your PowerPoint (or a video) to turn in on Canvas.</p></div>';
    wrap.appendChild(root);
    var gold = mk('div', 'nc-ys-gold'); gold.hidden = true; wrap.appendChild(gold);
    var gc = $('.gathered-card', tab); if (gc) gc.parentNode.insertBefore(wrap, gc); else tab.appendChild(wrap);
    putKeeper('k-assign', wrap.querySelector('.nc-ys-head'), 'after');

    function slideHTML(i) {
      var p = sci(), d = deck(), s = d[i], c = CR[i], pic = picSrc(s), ph = s.img ? photo(s.img) : null, t = esc(s.text.trim()), nm = esc((S.name || '').trim());
      var cap = s.up ? 'My own picture' : (ph ? ph.cap : '');
      if (c.k === 'title') return '<div class="ys-sl ys-title">' + (pic ? '<img class="ys-bg" src="' + esc(pic) + '" alt="' + esc(cap) + '">' : '') +
        '<div class="ys-tt"><small>' + esc(ST.deckKicker) + ' · Grade 5</small><h4>' + esc(c.name) + '</h4><p>' + (t || '<i>' + esc(c.hint) + '</i>') + '</p>' + (nm ? '<em>by ' + nm + '</em>' : '') + '</div>' + (cap ? '<span class="ys-cap">📷 ' + esc(cap) + '</span>' : '') + '</div>';
      return '<div class="ys-sl ys-std"><div class="ys-pic">' + (pic ? '<img src="' + esc(pic) + '" alt="' + esc(cap) + '">' + (cap ? '<span class="ys-cap">📷 ' + esc(cap) + '</span>' : '') : '<span class="ys-nopic">📷 Pick a picture</span>') + '</div>' +
        '<div class="ys-side"><div class="ys-k">' + c.icon + ' ' + esc(c.name) + '</div><p class="ys-tx">' + (t || '<i>' + esc(fill(c.hint, p)) + '</i>') + '</p><div class="ys-who">' + esc(p.name + ', ' + p.year) + ' · page ' + p.page + '</div></div></div>';
    }
    function path(at) { return '<ol class="ys-path" aria-label="Your steps">' + ST.steps.map(function (t, i) { return '<li class="' + (i < at ? 'done' : i === at ? 'now' : '') + '"><b>' + (i < at ? '✓' : i + 1) + '</b>' + esc(t) + '</li>'; }).join('') + '</ol>'; }
    function intro() { var I = ST.intro, ex = function (o, img) { return '<figure class="ys-ex"><div class="ys-sl ys-std">' + (img ? '<div class="ys-pic"><img src="' + esc(I.img) + '" alt="' + esc(I.imgCap) + '"><span class="ys-cap">📷 ' + esc(I.imgCap) + '</span></div>' : '<div class="ys-pic"><span class="ys-nopic">no picture</span></div>') +
        '<div class="ys-side"><div class="ys-k">' + esc(o.kicker) + '</div><p class="ys-tx' + (img ? '' : ' ys-tiny') + '">' + esc(o.text) + '</p></div></div><figcaption>' + esc(o.why) + '</figcaption></figure>'; };
      root.innerHTML = path(0) + '<div class="ys-intro"><h4>' + esc(I.title) + '</h4><ul>' + I.points.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul><div class="ys-exs">' + ex(I.good, true) + ex(I.bad, false) + '</div><div style="text-align:center"><button type="button" class="nc-btn ys-go">' + esc(I.go) + '</button></div></div>';
      root.querySelector('.ys-go').onclick = function () { S.intro = 1; sv(); draw(); }; }
    var cur = Math.min(S.cur || 0, CR.length - 1);
    function draw() {
      var p = sci();
      if (!p && !S.intro) { intro(); return; }
      if (!p) {
        var bk = bookAll();
        root.innerHTML = path(0) + '<div class="ys-pick"><p class="ys-lead">' + esc(ST.pickLead) + '</p><div class="ys-scis">' + SCI.map(function (q) {
          var mine = bk[q.page] ? ' mine' : '';
          return '<button type="button" class="ys-sci' + mine + '" data-k="' + q.k + '"><img src="' + esc(q.photos[0].thumb) + '" alt="" loading="lazy"><span class="ys-pg">Page ' + q.page + (mine ? ' · ✓ my page' : '') + '</span><b>' + esc(q.name) + ', ' + esc(q.year) + '</b><span>' + esc(q.q) + '</span></button>'; }).join('') + '</div>' +
          '<p class="ys-foot"><button type="button" class="ys-link ys-reintro">What\'s a strong slide? See the example again</button></p></div>';
        root.querySelector('.ys-reintro').onclick = function () { S.intro = 0; sv(); draw(); };
        $$('.ys-sci', root).forEach(function (b) { b.onclick = function () { S.sci = b.dataset.k; S.cur = cur = 0; var d = deck(), q = sci(); if (!d[1].img) d[1].img = q.photos[0].img; sv(); draw(); }; });
        return;
      }
      var d = deck(), s = d[cur], c = CR[cur], w = words(s.text), n = nDone(), ck = check(cur);
      var meter = '<div class="ys-meter" role="img" aria-label="' + n + ' of ' + CR.length + ' slides strong">' + CR.map(function (x, i) { return '<i class="' + (slideOk(i) ? 'on' : '') + '" title="' + esc(x.name) + '">' + x.icon + '</i>'; }).join('') + '<span>' + n + ' of ' + CR.length + ' strong</span></div>';
      var rail = '<div class="ys-rail" role="tablist" aria-label="My slides">' + CR.map(function (x, i) { return '<button type="button" role="tab" class="ys-th' + (i === cur ? ' cur' : '') + (slideOk(i) ? ' ok' : '') + '" data-i="' + i + '" aria-selected="' + (i === cur) + '"><span>' + (i + 1) + '</span>' + x.icon + '<small>' + esc(x.short) + '</small></button>'; }).join('') + '</div>';
      var count = '<div class="ys-count' + (w > MAXW ? ' over' : w >= MINW ? ' good' : '') + '">' + w + ' of ' + MAXW + ' words' + (w > MAXW ? ' · too many! Cut ' + (w - MAXW) + '.' : w < MINW ? ' · write at least ' + MINW : ' ✓') + '</div>';
      var checks = '<ul class="ys-checks" aria-label="Strong slide checklist"><li class="' + (ck[0] ? 'ok' : '') + '">' + MINW + ' to ' + MAXW + ' words</li><li class="' + (ck[1] ? 'ok' : '') + '">A picture</li><li class="' + (ck[2] ? 'ok' : '') + '">' + esc(ck[3]) + '</li></ul>';
      var notes = [], lead = '';
      if (c.k === 'sci') { notes = (p.facts || []).slice(); lead = ST.notesLead.sci; }
      if (c.k === 'ev') { notes = (p.quotes || []).slice(); lead = ST.notesLead.ev; }
      if (c.k === 'me') { lead = ST.notesLead.me; var bp = bookAll()[p.page] || {}, np = Object.assign({}, bp.np || {}, ((bp.part1 || {}).np) || {}, ((bp.part2 || {}).np) || {}); Object.keys(np).forEach(function (k) { if ((np[k] || '').trim()) notes.push('You wrote: "' + np[k].trim().slice(0, 220) + '"'); }); if (!notes.length) notes.push('Think back to the games on page ' + p.page + ' (' + p.title + '). What did you try, and what happened?'); }
      var fnotes = notes.length ? '<details class="ys-notes" open><summary>' + esc(fill(lead, p)) + '</summary><ul>' + notes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p>' + esc(ST.notesTip) + '</p></details>' : '';
      var starter = !s.text.trim() && c.starter ? '<button type="button" class="ys-mini ys-start">✏️ Use a sentence starter</button>' : '';
      var bank = p.photos;
      function short(x) { return x.tag === 'sci' ? 'The real page' : x.cap.split(':')[0]; }
      var tools = fnotes + '<label class="ys-lab" for="ys-text">' + c.icon + ' Slide ' + (cur + 1) + ': ' + esc(fill(c.ask, p)) + '</label><textarea id="ys-text" rows="3" placeholder="' + esc(fill(c.hint, p)) + '">' + esc(s.text) + '</textarea>' + starter + count + checks +
        (c.k === 'title' ? '<label class="ys-lab" for="ys-name">Presenter (your first name)</label><input id="ys-name" class="ys-name" maxlength="20" autocomplete="off" value="' + esc(S.name || '') + '">' : '') +
        '<p class="ys-lab">📷 Pick a picture from page ' + p.page + ' (' + esc(p.name) + '\'s lesson), or upload your own. Pick one that shows what this slide says.</p><div class="ys-bank" role="listbox" aria-label="Picture bank">' +
        bank.map(function (x) { return '<button type="button" role="option" class="ys-ph' + (s.img === x.img && !s.up ? ' on' : '') + '" data-k="' + esc(x.img) + '" aria-selected="' + (s.img === x.img && !s.up) + '" title="' + esc(x.cap) + '"><img loading="lazy" src="' + esc(x.thumb) + '" alt="' + esc(x.cap) + '"><small>' + esc(short(x)) + '</small></button>'; }).join('') + '</div>' +
        '<div class="ys-uprow"><label class="ys-mini ys-up">⬆️ Upload my own picture<input type="file" accept="image/*" class="ys-file" hidden></label>' + (s.up ? '<button type="button" class="ys-mini ys-unup">✕ Remove my picture</button>' : '') + '</div>';
      var r0 = (REC[p.k] || {})[cur];
      tools += '<div class="ys-rec"><p class="ys-lab">🎙️ Your voice (optional)</p>' + (recNow ? '<button type="button" class="ys-mini ys-recon ys-recstop">⏹ Stop recording <span class="ys-rect">0</span>s</button>' :
        r0 ? '<audio controls src="' + r0.url + '"></audio><div><button type="button" class="ys-mini ys-recgo">↻ Record again</button><button type="button" class="ys-mini ys-recdel">✕ Delete my recording</button></div>' :
        '<button type="button" class="ys-mini ys-recgo">🎙️ Record my voice for this slide</button>') +
        '<p class="ys-note">Talk for up to ' + MAXREC + ' seconds. Your voice goes inside your downloaded slides. It is not saved anywhere else, so download before you close this page.</p><p class="ys-ev ys-recmsg" hidden></p></div>';
      root.innerHTML = path(S.dl ? 4 : S.practiced ? 3 : n === CR.length ? 2 : 1) + '<div class="ys-top"><b>' + esc(p.name + ', ' + p.year) + '</b>' + meter + '</div>' + rail +
        '<div class="ys-main"><div class="ys-view" aria-live="polite">' + slideHTML(cur) + '</div><div class="ys-tools">' + tools + '</div></div>' +
        '<div class="ys-acts">' + (cur ? '<button type="button" class="nc-cup-edit ys-prev">◂ Slide ' + cur + '</button>' : '') + (cur < CR.length - 1 ? '<button type="button" class="nc-cup-edit ys-next">Next: slide ' + (cur + 2) + ' ▸</button>' : '') +
        '<button type="button" class="nc-btn ys-present">▶ Practice (' + ST.minutes + ' min)</button><button type="button" class="nc-btn ys-dl">⬇️ Download my PowerPoint</button><button type="button" class="nc-btn ys-vid">🎬 Make my video</button><button type="button" class="nc-cup-edit ys-print">🖨️ Print or save as PDF</button></div>' +
        '<p class="ys-foot">' + (S.dl ? '✅ Downloaded. Upload the file to Canvas. ' : n < CR.length ? 'Make all six slides strong (✓ on every slide), then download. ' : '') + '<button type="button" class="ys-link ys-switch">Pick a different scientist</button> · Your words and pictures save in this browser. <button type="button" class="ys-link ys-clear">🧹 Clear my slides</button></p>';
      wire();
    }
    function preview() { var v = $('.ys-view', root); if (v) v.innerHTML = slideHTML(cur); }
    function go(i) { if (i < 0 || i >= CR.length) return; cur = S.cur = i; sv(); draw(); }
    function wire() {
      var d = deck(), s = d[cur], p = sci();
      $$('.ys-th', root).forEach(function (b) { b.onclick = function () { go(+b.dataset.i); }; });
      var ta = $('#ys-text', root);
      if (ta) ta.addEventListener('input', function () { s.text = ta.value; preview(); clearTimeout(ta._t); ta._t = setTimeout(function () { sv(); var pos = ta.selectionStart; draw(); var t2 = $('#ys-text', root); if (t2) { t2.focus(); t2.setSelectionRange(pos, pos); } }, 700); });
      var sb = $('.ys-start', root); if (sb) sb.onclick = function () { s.text = fill(CR[cur].starter, p); sv(); draw(); var t2 = $('#ys-text', root); if (t2) { t2.focus(); t2.setSelectionRange(t2.value.length, t2.value.length); } };
      var nm = $('#ys-name', root); if (nm) nm.addEventListener('input', function () { S.name = nm.value; preview(); sv(); });
      $$('.ys-ph', root).forEach(function (b) { b.onclick = function () { s.img = b.dataset.k; s.up = null; sv(); draw(); }; });
      var f = $('.ys-file', root); if (f) f.onchange = function () { var file = f.files && f.files[0]; if (!file) return; shrink(file, function (url) { if (!url) { note('That picture could not be opened. Try a JPG or PNG.'); return; } s.up = url; sv(); draw(); }); };
      var un = $('.ys-unup', root); if (un) un.onclick = function () { s.up = null; sv(); draw(); };
      var pv = $('.ys-prev', root), nx = $('.ys-next', root); if (pv) pv.onclick = function () { go(cur - 1); }; if (nx) nx.onclick = function () { go(cur + 1); };
      $('.ys-present', root).onclick = function () { tips(show); }; $('.ys-dl', root).onclick = download; $('.ys-vid', root).onclick = movie; $('.ys-print', root).onclick = print;
      var rg = $('.ys-recgo', root), rs = $('.ys-recstop', root), rd = $('.ys-recdel', root), ix = cur, pk = p.k;
      if (rg) rg.onclick = function () { record(pk, ix); }; if (rs) rs.onclick = function () { if (recNow) recNow.stop(); };
      if (rd) rd.onclick = function () { var r = (REC[pk] || {})[ix]; if (r) URL.revokeObjectURL(r.url); if (REC[pk]) delete REC[pk][ix]; draw(); };
      var cl = $('.ys-clear', root); cl.onclick = function () { if (!cl.dataset.sure) { cl.dataset.sure = 1; cl.textContent = 'Tap again to erase all your slides on this computer'; setTimeout(function () { if (cl.isConnected) { delete cl.dataset.sure; cl.textContent = '🧹 Clear my slides'; } }, 5000); return; }
        REC = {}; S = { slides: {}, intro: 1 }; cur = 0; sv(); draw(); drawGold(); note('🧹 Cleared. Your slides are erased from this computer.'); };
      $('.ys-switch', root).onclick = function () { S.sci = null; sv(); draw(); };
    }
    function shrink(file, cb) { var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); try { cb(c.toDataURL('image/jpeg', .72)); } catch (e) { cb(null); } }; im.onerror = function () { cb(null); }; im.src = r.result; }; r.onerror = function () { cb(null); }; r.readAsDataURL(file); }
    function tips(next) { var T = ST.tips, o = mk('div', 'ys-show ys-tipsbox'); o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', T.title);
      o.innerHTML = '<div class="ys-tips"><h4>' + esc(T.title) + '</h4><ol>' + T.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><p>' + esc(T.who) + '</p><div class="ys-tipsb"><button type="button" class="nc-cup-edit" data-x>Not yet</button><button type="button" class="nc-btn" data-go>' + esc(T.go) + '</button></div></div>';
      document.body.appendChild(o); o.querySelector('[data-x]').onclick = function () { o.remove(); }; o.querySelector('[data-go]').onclick = function () { o.remove(); S.practiced = 1; sv(); draw(); next(); }; }
    function show() {
      var i = 0, left = ST.minutes * 60, o = mk('div', 'ys-show'); o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Present my slides');
      o.innerHTML = '<div class="ys-stage"></div><div class="ys-bar"><button type="button" class="ys-b" data-a="prev" aria-label="Previous slide">◂</button><span class="ys-n"></span><button type="button" class="ys-b" data-a="next" aria-label="Next slide">▸</button><span class="ys-clock"></span><button type="button" class="ys-b" data-a="x">✕ Done</button></div>';
      document.body.appendChild(o); var stage = $('.ys-stage', o), clock = $('.ys-clock', o);
      function paint() { stage.innerHTML = slideHTML(i); $('.ys-n', o).textContent = 'Slide ' + (i + 1) + ' of ' + CR.length; }
      function tick() { left--; var m = Math.max(0, left); clock.textContent = '⏱ ' + Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2); clock.classList.toggle('low', m <= 30); if (left === 0) clock.textContent = '⏰ Time!'; }
      function close() { clearInterval(tm); document.removeEventListener('keydown', key); if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); o.remove(); }
      function key(e) { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); i = Math.min(CR.length - 1, i + 1); paint(); } else if (e.key === 'ArrowLeft') { i = Math.max(0, i - 1); paint(); } else if (e.key === 'Escape') close(); }
      o.addEventListener('click', function (e) { var a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'x') close(); else { i = Math.max(0, Math.min(CR.length - 1, i + (a.dataset.a === 'next' ? 1 : -1))); paint(); } });
      document.addEventListener('keydown', key); paint(); left++; tick(); var tm = setInterval(tick, 1000);
      try { if (o.requestFullscreen) o.requestFullscreen().catch(function () {}); } catch (e) {}
    }
    function print() {
      var w = window.open(''); if (!w) { note('Your browser blocked the print window. Allow pop-ups, then try again.'); return; }
      var css = [].slice.call(document.styleSheets).map(function (sh) { try { return [].slice.call(sh.cssRules).map(function (r) { return r.cssText; }).join('\n'); } catch (e) { return ''; } }).join('\n');
      w.document.write('<!doctype html><html><head><meta charset="utf-8"><base href="' + esc(document.baseURI) + '"><title>My Year as a Scientist</title><style>' + css + '\nbody{margin:0;background:#fff}.ys-print{width:960px;margin:0 auto}.ys-print .ys-sl{margin:0 0 18px;break-inside:avoid}@page{size:landscape;margin:10mm}</style></head><body><div class="ys-print">' + CR.map(function (c, i) { return slideHTML(i); }).join('') + '</div></body></html>');
      w.document.close(); setTimeout(function () { w.focus(); w.print(); }, 700);
    }
    function recMsg(t) { var m = $('.ys-recmsg', root); if (m) { m.hidden = false; m.innerHTML = t; } }
    function record(pk, ix) {
      var blocked = 'The microphone is blocked here, so the studio can\'t record. That\'s OK: your slides still work. If your teacher asks for your voice, use <b>Record media</b> on the Canvas assignment.';
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { recMsg(blocked); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        var chunks = [], mr; try { mr = new MediaRecorder(stream); } catch (e) { stream.getTracks().forEach(function (t) { t.stop(); }); recMsg(blocked); return; }
        var t0 = Date.now(), tm = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000), e = $('.ys-rect', root); if (e) e.textContent = s; if (s >= MAXREC && mr.state === 'recording') mr.stop(); }, 250);
        mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        mr.onstop = function () { clearInterval(tm); stream.getTracks().forEach(function (t) { t.stop(); }); recNow = null;
          var blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' }), old = (REC[pk] || {})[ix]; if (old) URL.revokeObjectURL(old.url);
          if (blob.size) { REC[pk] = REC[pk] || {}; REC[pk][ix] = { blob: blob, url: URL.createObjectURL(blob) }; } draw(); };
        recNow = mr; mr.start(); draw();
      }, function () { recMsg(blocked); });
    }
    function wav(blob, cb) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC || !blob) return cb(null);
      blob.arrayBuffer().then(function (buf) { var ac = new AC(); return ac.decodeAudioData(buf).then(function (ab) { try { ac.close(); } catch (e) {}
        var rate = 22050, n = Math.ceil(ab.duration * rate), oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, n, rate), src = oc.createBufferSource(); src.buffer = ab; src.connect(oc.destination); src.start(0); return oc.startRendering(); }); }).then(function (r) {
        var d = r.getChannelData(0), b = new ArrayBuffer(44 + d.length * 2), v = new DataView(b), w = function (o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
        w(0, 'RIFF'); v.setUint32(4, 36 + d.length * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 22050, true); v.setUint32(28, 44100, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, d.length * 2, true);
        for (var i = 0; i < d.length; i++) { var x = Math.max(-1, Math.min(1, d[i])); v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7FFF, true); }
        var fr = new FileReader(); fr.onload = function () { cb(fr.result); }; fr.onerror = function () { cb(null); }; fr.readAsDataURL(new Blob([b], { type: 'audio/wav' }));
      }).catch(function () { cb(null); });
    }
    /* video: each slide painted on a canvas, recorded in the browser (.mp4 or .webm); nothing is uploaded */
    function loadImg(src) { return new Promise(function (ok) { if (!src) return ok(null); var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = src; }); }
    function cover(x, im, X0, Y0, Wd, Ht) { var r = Wd / Ht, iw = im.naturalWidth, ih = im.naturalHeight, sw = iw, sh = ih; if (iw / ih > r) sw = ih * r; else sh = iw / r; x.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, X0, Y0, Wd, Ht); }
    function wrapT(x, t, X0, Y0, Wd, maxH, size, font, lh) { var s = size, lines;
      for (;;) { x.font = font.replace('{s}', s); lines = []; var line = ''; t.split(/\s+/).forEach(function (w) { var tt = line ? line + ' ' + w : w; if (x.measureText(tt).width > Wd && line) { lines.push(line); line = w; } else line = tt; }); if (line) lines.push(line);
        if (lines.length * s * lh <= maxH || s <= 16) break; s -= 2; }
      lines.forEach(function (l, i) { x.fillText(l, X0, Y0 + s + i * s * lh); }); return Y0 + lines.length * s * lh; }
    function paint(x, i, im) { var p = sci(), d = deck(), c = CR[i], s = d[i], t = s.text.trim() || c.hint, ph = s.img ? photo(s.img) : null, cap = s.up ? 'My own picture' : ph ? ph.cap : '';
      x.fillStyle = '#0E1C42'; x.fillRect(0, 0, 1280, 720); x.textBaseline = 'alphabetic';
      if (c.k === 'title') { if (im) cover(x, im, 0, 0, 1280, 720); var g = x.createLinearGradient(0, 330, 0, 720); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.35, 'rgba(0,0,0,.78)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); x.fillStyle = g; x.fillRect(0, 330, 1280, 390);
        x.fillStyle = '#ffc94d'; x.font = 'bold 24px Arial'; x.fillText((ST.deckKicker + ' · Grade 5').toUpperCase(), 60, 500); x.fillStyle = '#fff'; x.font = 'bold 60px Georgia'; x.fillText(c.name, 60, 568);
        x.fillStyle = '#fff'; var y = wrapT(x, t, 60, 584, 1160, 90, 32, '{s}px Arial', 1.3); if ((S.name || '').trim()) { x.fillStyle = '#ffc94d'; x.font = 'italic 26px Georgia'; x.fillText('by ' + S.name.trim(), 60, Math.min(700, y + 34)); } }
      else { if (im) cover(x, im, 0, 0, 666, 720); else { x.fillStyle = '#081129'; x.fillRect(0, 0, 666, 720); } x.fillStyle = '#ffc94d'; x.fillRect(666, 0, 10, 720);
        x.fillStyle = '#ffc94d'; x.font = 'bold 26px Arial'; x.fillText(c.icon + '  ' + c.name.toUpperCase(), 712, 90); x.fillStyle = '#fff'; wrapT(x, t, 712, 120, 520, 500, 40, '{s}px Arial', 1.32);
        x.fillStyle = '#b9c4dd'; x.font = 'italic 22px Georgia'; x.fillText(p.name + ', ' + p.year + ' · page ' + p.page, 712, 680); }
      if (cap) { x.font = '16px Arial'; var w = x.measureText('📷 ' + cap).width + 16, X0 = c.k === 'title' ? 1264 - w : 12; x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(X0, 690, w, 24); x.fillStyle = '#fff'; x.fillText('📷 ' + cap, X0 + 8, 708); } }
    function movie() {
      var d = deck(); if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { note('This browser can\'t make videos. Use Download my PowerPoint instead.'); return; }
      var types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'], type = types.filter(function (t) { return MediaRecorder.isTypeSupported(t); })[0];
      if (!type) { note('This browser can\'t make videos. Use Download my PowerPoint instead.'); return; }
      var o = mk('div', 'ys-show ys-making'); o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Making my video');
      o.innerHTML = '<div class="ys-mk"><h4>🎬 Making your video…</h4><canvas width="1280" height="720"></canvas><div class="ys-bar2"><i></i></div><p class="ys-mkt">Getting ready…</p><p class="ys-note">Keep this page open. Your video is made on this computer and isn\'t uploaded anywhere.</p><button type="button" class="nc-cup-edit" data-x>Cancel</button></div>';
      document.body.appendChild(o); var cv = o.querySelector('canvas'), x = cv.getContext('2d'), bar = o.querySelector('.ys-bar2 i'), msg = o.querySelector('.ys-mkt'), stop = false, mr = null, AC = null, pk = sci().k;
      o.querySelector('[data-x]').onclick = function () { stop = true; if (mr && mr.state === 'recording') mr.stop(); o.remove(); try { AC && AC.close(); } catch (e) {} };
      var AudioC = window.AudioContext || window.webkitAudioContext; AC = AudioC ? new AudioC() : null; var dest = AC ? AC.createMediaStreamDestination() : null;
      if (AC && dest) { try { var hum = AC.createOscillator(), hz = AC.createGain(); hz.gain.value = 0; hum.connect(hz); hz.connect(dest); hum.start(); } catch (e) {} }   // keeps the audio track running with no voice (G3 fix, Nov 2026)
      Promise.all(CR.map(function (c, i) { return loadImg(picSrc(d[i])); })).then(function (ims) {
        return Promise.all(CR.map(function (c, i) { var r = (REC[pk] || {})[i]; return r && AC ? r.blob.arrayBuffer().then(function (b) { return AC.decodeAudioData(b); }).catch(function () { return null; }) : Promise.resolve(null); })).then(function (bufs) { return [ims, bufs]; });
      }).then(function (res) { if (stop) return; var ims = res[0], bufs = res[1];
        var durs = CR.map(function (c, i) { return bufs[i] ? bufs[i].duration + 1.2 : 6; }), total = durs.reduce(function (a, b) { return a + b; }, 0) + 1;
        paint(x, 0, ims[0]); var stream = cv.captureStream(30); if (dest) dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
        var chunks = []; mr = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 2500000 }); mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        mr.onstop = function () { clearInterval(tk); if (stop) return; try { AC && AC.close(); } catch (e) {} var ext = /mp4/.test(type) ? 'mp4' : 'webm', blob = new Blob(chunks, { type: type.split(';')[0] }), a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = 'Lesson-30-02-my-year-as-a-scientist.' + ext; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 5000);
          o.remove(); finished('video'); };
        if (AC && AC.state === 'suspended') AC.resume();
        mr.start(1000); var t0 = performance.now(), cu = -1, starts = [], acc = 0; durs.forEach(function (v) { starts.push(acc); acc += v; });
        var tk = setInterval(function () { var t = (performance.now() - t0) / 1000, i = 0; while (i < CR.length - 1 && t >= starts[i + 1]) i++;
          if (i !== cu) { cu = i; if (bufs[i] && AC) { var src = AC.createBufferSource(); src.buffer = bufs[i]; src.connect(dest); src.start(AC.currentTime + .4); } msg.textContent = 'Slide ' + (i + 1) + ' of ' + CR.length + (bufs[i] ? ' · with your voice' : ''); }
          paint(x, i, ims[i]); bar.style.width = Math.min(100, t / total * 100) + '%'; if (t >= total && mr.state === 'recording') mr.stop(); }, 100);
      });
    }
    /* a real PowerPoint file (PptxGenJS, loaded only when needed) */
    function lib(cb) { if (window.PptxGenJS) return cb(); var sc = document.createElement('script'); sc.src = new URL(ST.lib, document.baseURI).href; sc.onload = cb; sc.onerror = function () { note('The slide maker could not load. Check your internet, or use Print or save as PDF.'); }; document.head.appendChild(sc); }
    function boxed(src, bw, bh, cb) { if (!src) return cb(null); var im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = function () { var r = bw / bh, Wd = im.naturalWidth, Ht = im.naturalHeight, sw = Wd, sh = Ht; if (Wd / Ht > r) sw = Ht * r; else sh = Wd / r;
        var c = document.createElement('canvas'), px = Math.min(1400, Math.round(sw)); c.width = px; c.height = Math.round(px / r);
        c.getContext('2d').drawImage(im, (Wd - sw) / 2, (Ht - sh) / 2, sw, sh, 0, 0, c.width, c.height); try { cb(c.toDataURL('image/jpeg', .85)); } catch (e) { cb(null); } };
      im.onerror = function () { cb(null); }; im.src = src; }
    function download() {
      var btn = $('.ys-dl', root); if (btn) { btn.disabled = true; btn.textContent = '⏳ Making your file…'; }
      var d = deck(), p = sci(), pics = [], left = CR.length, pk = p.k;
      CR.forEach(function (c, i) { boxed(picSrc(d[i]), c.k === 'title' ? 10 : 5.2, 5.625, function (u) { pics[i] = u; if (!--left) build(); }); });
      function done(ok) { if (btn) { btn.disabled = false; btn.textContent = '⬇️ Download my PowerPoint'; } if (ok) finished('pptx'); }
      function build() { var auds = [], l2 = CR.length; CR.forEach(function (c, i) { var r = (REC[pk] || {})[i]; if (!r) { if (!--l2) go2(); return; } wav(r.blob, function (u) { auds[i] = u; if (!--l2) go2(); }); });
        function go2() { lib(function () { try { make(p, d, pics, auds).then(function () { done(true); }, function () { note('The file did not save. Try again, or use Print or save as PDF.'); done(false); }); } catch (e) { note('The file did not save. Try again, or use Print or save as PDF.'); done(false); } }); } }
    }
    function make(p, d, pics, auds) {
      var X = new window.PptxGenJS(); X.layout = 'LAYOUT_16x9'; X.title = 'My Year as a Scientist'; X.author = (S.name || '').trim() || 'Grade 5 scientist';
      var F = 'Georgia', nm = (S.name || '').trim();
      CR.forEach(function (c, i) {
        var s = d[i], sl = X.addSlide(), tx = s.text.trim() || c.hint, ph = s.img ? photo(s.img) : null, cap = s.up ? 'Picture: my own' : ph ? 'Picture: ' + ph.cap : '';
        sl.background = { color: '0E1C42' };
        if (c.k === 'title') {
          if (pics[i]) sl.addImage({ data: pics[i], x: 0, y: 0, w: 10, h: 5.625 });
          sl.addShape('rect', { x: 0, y: 3.0, w: 10, h: 2.625, fill: { color: '000000', transparency: 35 }, line: { color: '000000', transparency: 100 } });
          sl.addText((ST.deckKicker + ' · Grade 5').toUpperCase(), { x: .5, y: 3.1, w: 9, h: .35, fontFace: 'Arial', fontSize: 12, bold: true, color: 'FFC94D', charSpacing: 2 });
          sl.addText(c.name, { x: .5, y: 3.4, w: 9, h: .75, fontFace: F, fontSize: 34, bold: true, color: 'FFFFFF', fit: 'shrink' });
          sl.addText(tx, { x: .5, y: 4.15, w: 9, h: .9, fontFace: 'Arial', fontSize: 18, color: 'FFFFFF', fit: 'shrink', valign: 'top' });
          if (nm) sl.addText('by ' + nm, { x: .5, y: 5.05, w: 5, h: .35, fontFace: F, fontSize: 14, italic: true, color: 'FFC94D' });
        } else {
          if (pics[i]) sl.addImage({ data: pics[i], x: 0, y: 0, w: 5.2, h: 5.625 });
          sl.addShape('rect', { x: 5.2, y: 0, w: .08, h: 5.625, fill: { color: 'FFC94D' }, line: { color: 'FFC94D' } });
          sl.addText(c.icon + '  ' + c.name.toUpperCase(), { x: 5.55, y: .35, w: 4.2, h: .7, fontFace: 'Arial', fontSize: 14, bold: true, color: 'FFC94D', fit: 'shrink' });
          sl.addText(tx, { x: 5.55, y: 1.1, w: 4.15, h: 3.7, fontFace: 'Arial', fontSize: 22, color: 'FFFFFF', valign: 'top', fit: 'shrink' });
          sl.addText(p.name + ', ' + p.year + ' · Notebook Chain page ' + p.page, { x: 5.55, y: 4.85, w: 4.2, h: .35, fontFace: F, fontSize: 12, italic: true, color: 'B9C4DD' });
        }
        if (cap) sl.addText(cap, { x: .15, y: 5.3, w: c.k === 'title' ? 9.7 : 5.0, h: .28, fontFace: 'Arial', fontSize: 8, color: 'FFFFFF', align: c.k === 'title' ? 'right' : 'left', fit: 'shrink' });
        if (auds && auds[i]) sl.addMedia({ type: 'audio', data: auds[i].replace(/^data:/, ''), extn: 'wav', x: 9.2, y: 4.85, w: .5, h: .5 });
        sl.addNotes(c.name + ': ' + fill(c.ask, p) + (auds && auds[i] ? ' (My voice is on this slide: click the speaker to play it.)' : ''));
      });
      var name = 'Lesson-30-02-my-year-as-a-scientist.pptx';
      if (!auds || !auds.some(Boolean) || !window.JSZip) return X.writeFile({ fileName: name });
      return X.write({ outputType: 'blob' }).then(function (blob) { return window.JSZip.loadAsync(blob); }).then(function (z) {   // PowerPoint wants <a:audioFile> for sounds
        var jobs = Object.keys(z.files).filter(function (f) { return /^ppt\/slides\/slide\d+\.xml$/.test(f); }).map(function (f) { var rel = f.replace('slides/', 'slides/_rels/') + '.rels';
          return Promise.all([z.file(f).async('string'), z.file(rel) ? z.file(rel).async('string') : '']).then(function (r) { var xml = r[0], ids = (r[1].match(/Id="rId\d+" Type="[^"]*relationships\/audio"/g) || []).map(function (m) { return m.match(/rId\d+/)[0]; });
            ids.forEach(function (id) { xml = xml.split('<a:videoFile r:link="' + id + '"').join('<a:audioFile r:link="' + id + '"'); }); if (ids.length) z.file(f, xml); }); });
        return Promise.all(jobs).then(function () { return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }); });
      }).then(function (out) { var a = document.createElement('a'); a.href = URL.createObjectURL(out); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); });
    }
    function finished(kind) {
      var first = !S.dl; S.dl = kind; sv(); draw(); drawGold();
      bind({ studio: { sci: S.sci, file: kind, strong: nDone() } });
      note(kind === 'video' ? '🎬 Your video is in your Downloads. Upload it to Canvas.' : '⬇️ Downloaded! Find the file in your Downloads, then upload it to Canvas.');
      if (first && nDone() === CR.length) setTimeout(function () { gold.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 600);
    }
    /* the chain turns gold: every page of the year, the student's saved pages marked */
    function drawGold() {
      var G = ST.gold, on = !!S.dl && nDone() === CR.length; gold.hidden = !on; if (!on) return;
      var bk = bookAll(), mine = Object.keys(bk).length;
      gold.innerHTML = '<div class="nc-ys-gk">' + esc(G.title) + '</div><p>' + esc(G.intro) + (mine ? ' (' + mine + (mine === 1 ? ' page' : ' pages') + ' saved on this computer)' : '') + '</p><div class="nc-ys-scroll">' + D.chain.map(function (c) {
        return '<div class="nc-ys-link' + (bk[c.page] ? ' mine' : '') + '"><b>Page ' + c.page + '</b><span>' + esc(c.who) + '</span><i>' + esc(c.what) + '</i></div>'; }).join('<i class="nc-ys-ring" aria-hidden="true"></i>') +
        '<i class="nc-ys-ring" aria-hidden="true"></i><div class="nc-ys-link you"><b>The end</b><span>' + esc((S.name || '').trim() || 'You') + '</span><i>' + esc('My Year as a Scientist: ' + ((sci() || {}).name || '') + ' and me') + '</i></div></div>';
    }
    window.NCStudio = { done: function () { return !!S.dl && nDone() === CR.length; },
      summary: function () { var p = sci(); if (!p) return ['--- MY YEAR AS A SCIENTIST (SLIDES) ---', '(not started yet)'];
        var d = deck(); return ['--- MY YEAR AS A SCIENTIST (SLIDES) ---', 'My scientist: ' + p.name + ', ' + p.year + ' (page ' + p.page + '). ' + nDone() + ' of ' + CR.length + ' slides strong' + (S.dl ? '; ' + (S.dl === 'video' ? 'video made' : 'PowerPoint downloaded') + '.' : '; not downloaded yet.') + '\n' + CR.map(function (c, i) { return (i + 1) + '. ' + c.name + ': ' + (d[i].text.trim() || '(empty)'); }).join('\n')]; } };
    EXTRA_LINES.push(function () { return window.NCStudio.summary(); });
    draw(); drawGold();
  }

  /* the assignment is the slide show: Parts A, B, C, CER and Revise step aside; Gathered Answers keeps only what's asked */
  function trimAssignment() {
    var tab = $('#tab-assignment'); if (!tab) return;
    $$('p', tab).forEach(function (p) { if (/Part B — Evidence Questions|Part C — Claim|Claim · Evidence · Reasoning/.test(p.textContent) && !p.closest('.cer-block') && !p.closest('.nc-ys-card')) { hide(p); var n = p.nextElementSibling; if (n && n.tagName === 'P') hide(n); } });
    var og = window.refreshGathered;
    if (og && !og._ys) {
      var ng = function () { og(); var out = document.getElementById('gatheredOutput'); if (!out) return; var v = out.value, i = v.indexOf('--- CLAIM ---'); if (i > -1) out.value = v.slice(0, i).replace(/\s+$/, '\n'); };
      ng._ys = 1; window.refreshGathered = ng; try { refresh(); } catch (e) {}
    }
  }

  var L = window.NC_LESSON = window.NC_LESSON || [];
  [['rank', buildRank], ['mast', buildMast], ['snd', buildSnd], ['readykit', buildKit], ['rule', buildRule], ['studio', function () { buildStudio(); setTimeout(trimAssignment, 0); }]].forEach(function (m) {
    L.push({ key: m[0], build: function (NC) { use(NC); m[1](); } });
  });
})();
