/* Notebook Chain · 30.01 games (Robert FitzRoy, The Weather Book, London 1863, pp. 16–17:
   "A rapid and considerable fall is a sign of stormy weather and rain (or snow)"; in winter a fall with the thermometer at 30°–40° foretells snow).
   Loaded before nc-sparkle.js; the layer runs these in boot() through window.NC_LESSON with its shared helpers (window.NC). */
(function () {
  'use strict';
  var D, store, save, esc, mk, $, $$, gameHead, job, after, putKeeper, hide, refresh, ping, note, bind, RM, EXTRA_LINES, setPredLine, ncDrag;
  function use(NC) {
    D = NC.D; store = NC.store; save = NC.save; esc = NC.esc; mk = NC.mk; $ = NC.$; $$ = NC.$$; gameHead = NC.gameHead; job = NC.job;
    after = NC.after; putKeeper = NC.putKeeper; hide = NC.hide; refresh = NC.refresh; ping = NC.ping; note = NC.note; bind = NC.bind;
    RM = NC.RM; EXTRA_LINES = NC.extraLines; setPredLine = NC.setPredLine; ncDrag = NC.ncDrag;
  }
  function partBody(n) {
    var l = $$('#tab-lesson .card-head-label').filter(function (e) { return new RegExp('Part ' + n + '|Section ' + n).test(e.textContent); })[0];
    var b = l && l.closest('.card').querySelector('.card-body'); if (!b) throw new Error('Part ' + n + ' card missing');
    return b;
  }
  function shake(x) { ping(true); x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); }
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

  /* ───────────── Warm-Up: set five gauges for a stormy day and a clear day (predict) ───────────── */
  function buildGauges() {
    var P = D.gauges; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.gauges = store.gauges || {}; var S = store.gauges; S.v = S.v || {};
    var DY = P.days, GG = P.gauges;
    function key(d, g) { return d + '.' + g; }
    function n() { var c = 0; DY.forEach(function (d) { GG.forEach(function (g) { if (S.v[key(d.k, g.k)]) c++; }); }); return c; }
    function matches() { var c = 0; DY.forEach(function (d) { GG.forEach(function (g) { if (S.v[key(d.k, g.k)] === d.real[g.k]) c++; }); }); return c; }
    var g = mk('div', 'nc-g nc-gz');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-gz-days">' + DY.map(function (d) {
        return '<div class="nc-gz-day" data-d="' + d.k + '"><figure><img src="' + esc(d.img) + '" alt="' + esc(d.alt) + '" loading="lazy"><figcaption>' + esc(d.name) + '</figcaption></figure>' +
          GG.map(function (q) { return '<div class="nc-gz-g" data-d="' + d.k + '" data-g="' + q.k + '"><span class="nc-gz-n">' + q.icon + ' ' + esc(q.name) + '</span>' +
            '<span class="nc-gz-sw"><button type="button" class="nc-gz-b" data-v="a">' + esc(q.a) + '</button><button type="button" class="nc-gz-b" data-v="b">' + esc(q.b) + '</button></span><span class="nc-gz-real"></span></div>'; }).join('') + '</div>';
      }).join('') + '</div>' +
      '<div class="nc-gz-read" aria-live="polite"></div>' +
      '<div class="nc-gz-truth" hidden><p class="nc-p"><b>' + esc(P.truthHead) + '</b></p><p class="nc-p nc-gz-score"></p></div>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>' +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-gz-save">' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-gz-edit" hidden>' + esc(P.editLabel) + '</button><div class="nc-fb nc-gz-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    function lbl(q, v) { return v === 'a' ? q.a : v === 'b' ? q.b : '—'; }
    setPredLine(function () {
      if (!S.saved) return [P.lineHead, '(not saved yet)'];
      return [P.lineHead].concat(DY.map(function (d) {
        return d.name + ': ' + GG.map(function (q) { return q.name.toLowerCase() + ' ' + lbl(q, S.v[key(d.k, q.k)]).toLowerCase(); }).join(', ') + '.' +
          (S.revealed ? ' Station: ' + GG.map(function (q) { return d.realTxt[q.k]; }).join('; ') + '.' : '');
      })).concat(S.revealed ? [P.matchSay.replace('{n}', matches())] : []);
    });
    function draw() {
      var saved = !!S.saved;
      $$('.nc-gz-g', g).forEach(function (row) {
        var k = key(row.dataset.d, row.dataset.g), v = S.v[k], day = DY.filter(function (d) { return d.k === row.dataset.d; })[0];
        $$('.nc-gz-b', row).forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); b.disabled = saved; b.setAttribute('aria-pressed', b.dataset.v === v ? 'true' : 'false'); });
        var rl = row.querySelector('.nc-gz-real'); rl.textContent = S.revealed ? (v === day.real[row.dataset.g] ? '✅ ' : '❌ ') + day.realTxt[row.dataset.g] : '';
      });
      g.querySelector('.nc-gz-read').textContent = P.countSay.replace('{n}', n());
      var sv = g.querySelector('.nc-gz-save'); sv.hidden = saved; sv.disabled = n() < 10;
      g.querySelector('.nc-gz-edit').hidden = !saved || !!S.revealed;
      g.querySelector('.nc-gz-sfb').innerHTML = saved ? '✅ ' + esc(S.revealed ? P.lockedNote : P.savedNote) : (n() < 10 ? esc(P.needSay) : '');
      var tr = g.querySelector('.nc-gz-truth'); tr.hidden = !S.revealed; if (S.revealed) tr.querySelector('.nc-gz-score').textContent = P.matchSay.replace('{n}', matches());
      g.classList.toggle('nc-done', saved); g.classList.toggle('nc-gz-locked', saved);
      refresh();
    }
    $$('.nc-gz-b', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; var row = b.closest('.nc-gz-g'); S.v[key(row.dataset.d, row.dataset.g)] = b.dataset.v; save(); ping(); draw(); }); });
    g.querySelector('.nc-gz-save').addEventListener('click', function () { if (S.saved || n() < 10) return; S.saved = 1; save(); ping(); bind({ gauges: 1 }); note('🌡️ ' + esc(P.savedNote)); draw(); });
    g.querySelector('.nc-gz-edit').addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:forecast', function () { if (!S.saved) return; S.revealed = 1; save(); draw(); });
    draw();
  }

  /* ───────────── Part 1: tap the barometer every 6 hours for 3 days, log it, find the rapid fall ───────────── */
  function buildBaro() {
    var B = D.barolog; if (!B) return;
    var host = $('.nc-src'); if (!host) throw new Error('source missing');
    store.barolog = store.barolog || {}; var S = store.barolog; S.log = S.log || [];
    var SR = B.series, TM = B.times, N = SR.length, MIN = 29.2, MAX = 30.3;
    var g = mk('div', 'nc-g nc-brm');
    g.innerHTML = gameHead(B.kicker, B.title) + '<p class="nc-p">' + esc(B.intro) + '</p>' + job(B.job) +
      '<div class="nc-brm-lab"><div class="nc-brm-dial"><svg viewBox="0 0 200 200" role="img" aria-label="A dial barometer marked from 29 to 31 inches, with Rain, Change and Fair.">' +
        '<circle cx="100" cy="100" r="92" fill="#f4efe4" stroke="#8b6b4a" stroke-width="8"/>' +
        '<path d="M 38 150 A 78 78 0 1 1 162 150" fill="none" stroke="#cdbfa6" stroke-width="10"/>' +
        '<text x="40" y="168" font-size="12" font-weight="800" fill="#3f86d9">RAIN</text><text x="100" y="36" text-anchor="middle" font-size="12" font-weight="800" fill="#7a6a58">CHANGE</text><text x="160" y="168" text-anchor="end" font-size="12" font-weight="800" fill="#d89a00">FAIR</text>' +
        '<text x="34" y="132" font-size="11" fill="#5a4d3e">29</text><text x="100" y="54" text-anchor="middle" font-size="11" fill="#5a4d3e">30</text><text x="166" y="132" text-anchor="end" font-size="11" fill="#5a4d3e">31</text>' +
        '<g class="nc-brm-needle"><line x1="100" y1="100" x2="100" y2="30" stroke="#0E1C42" stroke-width="3.5" stroke-linecap="round"/></g><circle cx="100" cy="100" r="7" fill="#0E1C42"/>' +
        '<g class="nc-brm-glass"><circle cx="100" cy="100" r="88" fill="rgba(255,255,255,.12)"/></g></svg>' +
        '<div class="nc-brm-now" aria-live="polite"></div></div>' +
        '<div class="nc-brm-side"><button type="button" class="nc-cup-edit nc-brm-next">' + esc(B.nextLabel) + '</button><button type="button" class="nc-cup-edit nc-brm-tap">' + esc(B.tapLabel) + '</button><button type="button" class="nc-btn nc-brm-log">' + esc(B.logLabel) + '</button><div class="nc-brm-cnt"></div></div></div>' +
      '<div class="nc-fb nc-brm-fb" aria-live="polite"></div>' +
      '<div class="nc-brm-chart"><svg viewBox="0 0 620 220" role="img" aria-label="Your strip chart of barometer readings over three days."></svg></div>' +
      '<div class="nc-brm-pick" hidden><div class="nc-q">' + esc(B.pickQ) + '</div><div class="nc-fb nc-brm-pfb" aria-live="polite"></div></div>' +
      '<p class="nc-ph-tag">' + esc(B.modelTag) + '</p>' +
      '<div class="nc-brm-ask" hidden><div class="nc-q">' + esc(B.q) + '</div>' + optsH(B.opts, 'nc-brm-o') + '<div class="nc-fb nc-brm-afb" aria-live="polite"></div></div>' +
      wowH(B.wow, 'nc-brm-wow') +
      '<button type="button" class="nc-cup-edit nc-brm-again" hidden>' + esc(B.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(B.credit) + '</p>';
    after(host, g);
    var fb = g.querySelector('.nc-brm-fb'), svgC = g.querySelector('.nc-brm-chart svg');
    var CW = 620, CH = 220, L = 54, R = 14, T = 14, Bm = 40;
    function cx(i) { return L + i * (CW - L - R) / (N - 1); }
    function cy(v) { return T + (MAX - v) / (MAX - MIN) * (CH - T - Bm); }
    function angle(v) { return -135 + (v - 29) / 2 * 270; }
    var big = 0, bigI = 0; for (var i = 1; i < N; i++) { var dr = SR[i - 1] - SR[i]; if (dr > big) { big = dr; bigI = i; } }
    function shown() { return S.step == null ? SR[0] : (S.tapped ? SR[S.step] : SR[Math.max(0, S.step - 1)]); }
    function chart() {
      var h = '', ticks = [29.4, 29.6, 29.8, 30.0, 30.2];
      ticks.forEach(function (t) { h += '<line x1="' + L + '" x2="' + (CW - R) + '" y1="' + cy(t) + '" y2="' + cy(t) + '" stroke="#e5dccd"/><text x="' + (L - 6) + '" y="' + (cy(t) + 4) + '" text-anchor="end" font-size="11" fill="#7a6a58">' + t.toFixed(1) + '</text>'; });
      ['Mon', 'Tue', 'Wed'].forEach(function (dname, k) { h += '<text x="' + cx(k * 4 + 1.5) + '" y="' + (CH - 12) + '" text-anchor="middle" font-size="12" font-weight="800" fill="#0E1C42">' + dname + '</text>'; });
      var lg = S.log;
      for (var j = 1; j < lg.length; j++) h += '<line class="nc-brm-seg' + (S.pick === j ? ' hit' : '') + '" data-j="' + j + '" x1="' + cx(j - 1) + '" y1="' + cy(lg[j - 1]) + '" x2="' + cx(j) + '" y2="' + cy(lg[j]) + '" stroke="' + (S.pick === j ? '#e0453a' : '#3f86d9') + '" stroke-width="' + (S.pick === j ? 5 : 3) + '"/>' +
        '<line class="nc-brm-hit" data-j="' + j + '" x1="' + cx(j - 1) + '" y1="' + cy(lg[j - 1]) + '" x2="' + cx(j) + '" y2="' + cy(lg[j]) + '" stroke="transparent" stroke-width="20"/>';
      lg.forEach(function (v, j) { h += '<circle cx="' + cx(j) + '" cy="' + cy(v) + '" r="4.5" fill="#0E1C42"/>'; });
      svgC.innerHTML = h;
      $$('.nc-brm-hit', svgC).forEach(function (el) { el.addEventListener('click', function () { pick(+el.dataset.j); }); });
    }
    function view() {
      var full = S.log.length >= N;
      g.querySelector('.nc-brm-needle').setAttribute('transform', 'rotate(' + angle(shown()).toFixed(1) + ' 100 100)');
      g.querySelector('.nc-brm-now').textContent = S.step == null ? '' : B.readSay.replace('{t}', TM[S.step]).replace('{v}', S.tapped ? SR[S.step].toFixed(2) : '?');
      g.querySelector('.nc-brm-cnt').textContent = S.log.length + ' of ' + N + ' logged';
      g.querySelector('.nc-brm-next').disabled = full || (S.step != null && S.log.length <= S.step);
      g.querySelector('.nc-brm-tap').disabled = full || S.step == null || S.log.length > S.step;
      g.querySelector('.nc-brm-log').disabled = full || S.step == null || S.log.length > S.step;
      g.querySelector('.nc-brm-pick').hidden = !full;
      if (S.pickOk) g.querySelector('.nc-brm-pfb').innerHTML = '✅ ' + esc(B.pickYes);
      g.querySelector('.nc-brm-ask').hidden = !S.pickOk;
      if (S.ans) { lockOpts(g, 'nc-brm-o', B.opts, true); g.querySelector('.nc-brm-afb').innerHTML = '✅ ' + esc(B.win); }
      g.querySelector('.nc-brm-wow').hidden = !S.ans;
      g.querySelector('.nc-brm-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      chart(); refresh();
    }
    function pick(j) {
      if (S.pickOk || S.log.length < N) return;
      S.pick = j; save();
      if (j === bigI) { S.pickOk = 1; save(); ping(); }
      else { ping(true); var d = SR[j] - SR[j - 1]; g.querySelector('.nc-brm-pfb').innerHTML = hint(B.pickNo.replace('{d}', d > 0 ? 'went up ' + d.toFixed(2) + ' inches' : d === 0 ? 'stayed the same' : 'fell only ' + (-d).toFixed(2) + ' inches')); }
      view();
    }
    g.querySelector('.nc-brm-next').addEventListener('click', function () {
      if (S.log.length >= N) return; if (S.step != null && S.log.length <= S.step) return;
      S.step = S.step == null ? 0 : S.step + 1; S.tapped = S.step === 0 ? 0 : 0; fb.textContent = ''; save(); ping(); view();
    });
    g.querySelector('.nc-brm-tap').addEventListener('click', function () {
      if (S.step == null) { fb.innerHTML = hint(B.needNext); return; }
      S.tapped = 1; save(); ping(); var gl = g.querySelector('.nc-brm-dial'); gl.classList.add('tapped'); setTimeout(function () { gl.classList.remove('tapped'); }, 400); view();
    });
    g.querySelector('.nc-brm-log').addEventListener('click', function () {
      if (S.step == null) { fb.innerHTML = hint(B.needNext); return; }
      if (!S.tapped) { shake(g.querySelector('.nc-brm-log')); fb.innerHTML = hint(B.stuckSay); return; }
      if (S.log.length > S.step) return;
      S.log.push(SR[S.step]); save(); ping(); fb.textContent = S.log.length >= N ? B.doneLog : ''; view();
    });
    wireOpts(g, 'nc-brm-o', B.opts, function () { return !!S.ans; }, '.nc-brm-afb', function () { S.ans = 1; save(); ping(); bind({ barolog: 1 }); note('⏲️ ' + esc(B.doneNote)); view(); });
    g.querySelector('.nc-brm-again').addEventListener('click', function () {
      S.log = []; S.step = null; S.tapped = 0; S.pick = null; S.pickOk = 0; S.ans = 0; save(); fb.textContent = ''; g.querySelector('.nc-brm-pfb').innerHTML = ''; g.querySelector('.nc-brm-afb').innerHTML = ''; lockOpts(g, 'nc-brm-o', B.opts, false); view();
    });
    EXTRA_LINES.push(function () { return ['--- PART 1: READ FITZROY\'S BAROMETER ---', S.ans ? B.line : '(not finished yet)']; });
    view();
  }

  /* ───────────── Part 2: build a weather station (put six tools on the factors they measure) ───────────── */
  function buildStation() {
    var W = D.station; if (!W) return;
    var body = partBody(2);
    store.station = store.station || {}; var S = store.station; S.in = S.in || {};
    var TL = W.tools, SL = W.slots;
    function tool(k) { return TL.filter(function (t) { return t.k === k; })[0]; }
    function slot(k) { return SL.filter(function (s) { return s.k === k; })[0]; }
    function nIn() { return SL.filter(function (s) { return S.in[s.k]; }).length; }
    var g = mk('div', 'nc-g nc-stn');
    g.innerHTML = gameHead(W.kicker, W.title) + '<p class="nc-p">' + esc(W.intro) + '</p>' + job(W.job) +
      '<div class="nc-stn-tools"></div>' +
      '<div class="nc-stn-mast">' + SL.map(function (s) { return '<button type="button" class="nc-stn-slot" data-k="' + s.k + '"><span class="nc-stn-f">' + s.icon + ' ' + esc(s.name) + '</span><span class="nc-stn-in"></span><span class="nc-stn-r"></span></button>'; }).join('') + '</div>' +
      '<div class="nc-fb nc-stn-fb" aria-live="polite"></div><p class="nc-credit">' + esc(W.photoCredit) + '</p>' +
      '<div class="nc-stn-ask" hidden><div class="nc-q">' + esc(W.q) + '</div>' + optsH(W.opts, 'nc-stn-o') + '<div class="nc-fb nc-stn-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-stn-again" hidden>' + esc(W.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(W.credit) + '</p>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-stn-fb');
    function put(tk, sk) {
      if (S.in[sk] || S.ans) return;
      var t = tool(tk), s = slot(sk);
      if (tk !== sk) { ping(true); fb.innerHTML = hint(W.noSay.replace('{t}', t.name.toLowerCase()).replace('{f}', s.name.toLowerCase())); var el = g.querySelector('.nc-stn-slot[data-k="' + sk + '"]'); shake(el); return; }
      S.in[sk] = 1; S.sel = null; save(); ping();
      fb.textContent = nIn() === SL.length ? W.allSay : W.rightSay.replace('{t}', t.name).replace('{f}', s.name.toLowerCase()).replace('{r}', s.reading);
      view();
    }
    function view() {
      var done = nIn() === SL.length;
      g.querySelector('.nc-stn-tools').innerHTML = TL.filter(function (t) { return !S.in[t.k]; }).map(function (t) {
        return '<button type="button" class="nc-stn-t' + (S.sel === t.k ? ' sel' : '') + '" data-k="' + t.k + '"><img src="' + esc(t.img) + '" alt="' + esc(t.alt) + '" draggable="false" loading="lazy"><span>' + esc(t.name) + '</span></button>';
      }).join('');
      $$('.nc-stn-t', g).forEach(function (b) {
        b.addEventListener('click', function () { if (b.dataset.dragged) return; S.sel = b.dataset.k; save(); fb.textContent = W.pickSay.replace('{n}', tool(S.sel).name.toLowerCase()); ping(); view(); });
        ncDrag(b, '.nc-stn-slot', function (sl) { put(b.dataset.k, sl.dataset.k); });
      });
      $$('.nc-stn-slot', g).forEach(function (s) {
        var k = s.dataset.k, on = !!S.in[k]; s.classList.toggle('in', on);
        s.querySelector('.nc-stn-in').innerHTML = on ? '<img src="' + esc(tool(k).img) + '" alt="" draggable="false">' + esc(tool(k).name) : '';
        s.querySelector('.nc-stn-r').textContent = on ? slot(k).reading : '';
      });
      g.querySelector('.nc-stn-ask').hidden = !done;
      if (S.ans) { lockOpts(g, 'nc-stn-o', W.opts, true); g.querySelector('.nc-stn-afb').innerHTML = '✅ ' + esc(W.win); }
      g.querySelector('.nc-stn-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    $$('.nc-stn-slot', g).forEach(function (s) { s.addEventListener('click', function () { if (!S.sel) return; put(S.sel, s.dataset.k); }); });
    wireOpts(g, 'nc-stn-o', W.opts, function () { return !!S.ans; }, '.nc-stn-afb', function () { S.ans = 1; save(); ping(); bind({ station: 1 }); note('🛰️ ' + esc(W.doneNote)); view(); });
    g.querySelector('.nc-stn-again').addEventListener('click', function () { S.in = {}; S.sel = null; S.ans = 0; save(); fb.textContent = ''; g.querySelector('.nc-stn-afb').innerHTML = ''; lockOpts(g, 'nc-stn-o', W.opts, false); view(); });
    EXTRA_LINES.push(function () { return ['--- PART 2: BUILD A WEATHER STATION ---', S.ans ? W.line : '(not finished yet)']; });
    view();
  }

  /* ───────────── Part 3: layer the sky (warm/cold layers decide what lands) + grow hail ───────────── */
  function buildLayers() {
    var Y = D.layers; if (!Y) return;
    var body = partBody(3);
    store.layers = store.layers || {}; var S = store.layers; S.t = S.t || { mid: 0, low: 0, ground: 0 }; S.found = S.found || {}; if (S.up == null) S.up = 20;
    var RW = Y.rows, O = Y.outcomes, anim = null;
    function outcome() {
      var m = S.t.mid, l = S.t.low, gr = S.t.ground;   // 1 = above freezing
      if (!m && !l && !gr) return 'snow';
      if (m && !l && !gr) return 'sleet';
      if (gr) return 'rain';
      return 'frz';   // warm above, only a thin cold layer at the ground
    }
    var g = mk('div', 'nc-g nc-lay');
    g.innerHTML = gameHead(Y.kicker, Y.title) + '<p class="nc-p">' + esc(Y.intro) + '</p>' + job(Y.job) +
      '<div class="nc-lay-lab"><div class="nc-lay-sky"><div class="nc-lay-cloud">☁️ Cloud: snow forms here (below freezing)</div>' +
        RW.map(function (r) { return '<button type="button" class="nc-lay-row" data-k="' + r.k + '"><span class="nc-lay-nm">' + esc(r.name) + '</span><b class="nc-lay-t"></b></button>'; }).join('') +
        '<div class="nc-lay-ground">⛰ The ground</div><i class="nc-lay-flake" aria-hidden="true">❄️</i></div>' +
        '<div class="nc-lay-side"><button type="button" class="nc-btn nc-lay-drop">' + esc(Y.dropLabel) + '</button><div class="nc-lay-badges">' +
          ['snow', 'sleet', 'frz', 'rain'].map(function (k) { return '<span class="nc-lay-badge" data-k="' + k + '">' + O[k].icon + ' ' + esc(O[k].name) + '</span>'; }).join('') + '</div><div class="nc-lay-found"></div></div></div>' +
      '<div class="nc-fb nc-lay-fb" aria-live="polite"></div>' +
      '<div class="nc-lay-hail" hidden><div class="nc-q">' + esc(Y.hail.title) + '</div><p class="nc-p">' + esc(Y.hail.intro) + '</p>' +
        '<label class="nc-lay-sl"><span>' + esc(Y.hail.label) + '</span><input type="range" class="nc-lay-r" min="0" max="180" step="10" aria-label="Updraft speed in miles per hour"><b class="nc-lay-v"></b></label>' +
        '<button type="button" class="nc-cup-edit nc-lay-grow">' + esc(Y.hail.growLabel) + '</button><div class="nc-lay-stone" aria-hidden="true"></div><div class="nc-fb nc-lay-hfb" aria-live="polite"></div></div>' +
      '<div class="nc-lay-ask" hidden><div class="nc-q">' + esc(Y.q) + '</div>' + optsH(Y.opts, 'nc-lay-o') + '<div class="nc-fb nc-lay-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-lay-again" hidden>' + esc(Y.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Y.credit) + '</p>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-lay-fb'), rng = g.querySelector('.nc-lay-r');
    function nFound() { return ['snow', 'sleet', 'frz', 'rain'].filter(function (k) { return S.found[k]; }).length; }
    function view() {
      var four = nFound() === 4;
      $$('.nc-lay-row', g).forEach(function (b) { var w = !!S.t[b.dataset.k]; b.classList.toggle('warm', w); b.querySelector('.nc-lay-t').textContent = w ? '🔥 above 32°F' : '❄️ below 32°F'; b.disabled = !!S.ans; });
      $$('.nc-lay-badge', g).forEach(function (b) { b.classList.toggle('on', !!S.found[b.dataset.k]); });
      g.querySelector('.nc-lay-found').textContent = Y.foundSay.replace('{n}', nFound());
      g.querySelector('.nc-lay-drop').disabled = !!anim || !!S.ans;
      g.querySelector('.nc-lay-hail').hidden = !four;
      rng.value = S.up; g.querySelector('.nc-lay-v').textContent = S.up + ' mph'; rng.disabled = !!S.ans;
      var st = g.querySelector('.nc-lay-stone'), sz = S.hail ? (S.up >= 150 ? 64 : S.up >= 60 ? 30 : 10) : 0; st.style.width = st.style.height = sz + 'px'; st.hidden = !S.hail;
      if (S.hail) g.querySelector('.nc-lay-hfb').innerHTML = S.up >= 150 ? '✅ ' + esc(Y.hail.huge) : esc(S.up >= 60 ? Y.hail.med : Y.hail.weak);
      g.querySelector('.nc-lay-ask').hidden = !(four && S.hailOk);
      if (S.ans) { lockOpts(g, 'nc-lay-o', Y.opts, true); g.querySelector('.nc-lay-afb').innerHTML = '✅ ' + esc(Y.win); }
      g.querySelector('.nc-lay-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    $$('.nc-lay-row', g).forEach(function (b) { b.addEventListener('click', function () { if (S.ans || anim) return; S.t[b.dataset.k] = S.t[b.dataset.k] ? 0 : 1; save(); ping(); view(); }); });
    g.querySelector('.nc-lay-drop').addEventListener('click', function () {
      if (anim || S.ans) return;
      var o = outcome(), fl = g.querySelector('.nc-lay-flake'), steps = ['mid', 'low', 'ground'], i = 0;
      fl.textContent = '❄️'; fl.className = 'nc-lay-flake go'; fl.style.top = '8%';
      anim = setInterval(function () {
        if (i < 3) { var k = steps[i]; fl.style.top = (30 + i * 22) + '%'; if (S.t[k] && fl.textContent === '❄️') fl.textContent = '💧'; else if (!S.t[k] && fl.textContent === '💧' && k !== 'ground' && o === 'sleet') fl.textContent = '🧊'; i++; return; }
        clearInterval(anim); anim = null; fl.style.top = '90%'; fl.textContent = O[o].icon;
        S.found[o] = 1; save(); ping(); fb.textContent = Y.gotSay.replace('{n}', O[o].name.toLowerCase()).replace('{w}', O[o].why); view();
      }, 260);
      view();
    });
    rng.addEventListener('input', function () { if (S.ans) return; S.up = +rng.value; S.hail = 0; save(); view(); });
    g.querySelector('.nc-lay-grow').addEventListener('click', function () { if (S.ans) return; S.hail = 1; if (S.up >= 150) S.hailOk = 1; else ping(true); save(); ping(); view(); });
    wireOpts(g, 'nc-lay-o', Y.opts, function () { return !!S.ans; }, '.nc-lay-afb', function () { S.ans = 1; save(); ping(); bind({ layers: 1 }); note('🧊 ' + esc(Y.doneNote)); view(); });
    g.querySelector('.nc-lay-again').addEventListener('click', function () { S.t = { mid: 0, low: 0, ground: 0 }; S.found = {}; S.up = 20; S.hail = 0; S.hailOk = 0; S.ans = 0; save(); fb.textContent = ''; g.querySelector('.nc-lay-hfb').innerHTML = ''; g.querySelector('.nc-lay-afb').innerHTML = ''; lockOpts(g, 'nc-lay-o', Y.opts, false); view(); });
    EXTRA_LINES.push(function () { return ['--- PART 3: LAYER THE SKY ---', S.ans ? Y.line : '(not finished yet)']; });
    view();
    // anchor for the climate data bars (shared wonder layer) at the end of Part 4 (Section 4: climate zones)
    try { var p4 = partBody(4); p4.appendChild(mk('div', 'nc-clim')); } catch (e) {}
  }

  /* ───────────── Part 5: be FitzRoy's forecaster for five days of station cards ───────────── */
  function buildForecast() {
    var F = D.forecast; if (!F) return;
    var g = partCard(5, F.icon, F.cardTitle, F.cardIntro, 'nc-fc');
    store.forecast = store.forecast || {}; var S = store.forecast; S.pick = S.pick || {}; S.flip = S.flip || {};
    var DY = F.days, SG = F.signals;
    function sig(k) { return SG.filter(function (s) { return s.k === k; })[0]; }
    function score() { return DY.filter(function (d) { return S.flip[d.k] && S.pick[d.k] === d.ans; }).length; }
    function allFlipped() { return DY.every(function (d) { return S.flip[d.k]; }); }
    g.innerHTML = gameHead(F.kicker, F.title) + '<p class="nc-p">' + esc(F.intro) + '</p>' + job(F.job) +
      '<div class="nc-fc-cards">' + DY.map(function (d) {
        return '<div class="nc-fc-card" data-k="' + d.k + '"><div class="nc-fc-h">' + esc(d.label) + '</div>' +
          '<ul class="nc-fc-data"><li>🌡️ ' + esc(d.temp) + '</li><li>⏲️ ' + esc(d.pres) + '</li><li>💧 ' + esc(d.hum) + '</li><li>🌬️ ' + esc(d.wind) + '</li><li>☁️ ' + esc(d.sky) + '</li></ul>' +
          '<div class="nc-fc-sigs">' + SG.map(function (s) { return '<button type="button" class="nc-fc-s" data-s="' + s.k + '" title="' + esc(s.name) + '">' + s.icon + '<small>' + esc(s.name) + '</small></button>'; }).join('') + '</div>' +
          '<button type="button" class="nc-cup-edit nc-fc-flip">' + esc(F.flipLabel) + '</button><div class="nc-fc-out" aria-live="polite"></div></div>';
      }).join('') + '</div>' +
      '<div class="nc-fc-score" aria-live="polite"></div>' +
      '<p class="nc-ph-tag">' + esc(F.modelTag) + '</p>' +
      '<div class="nc-fc-cmp" hidden><div class="nc-q">' + esc(F.compare.title) + '</div><div class="nc-fc-rows"></div></div>' +
      '<div class="nc-fc-twist" hidden><div class="nc-wow-k">' + esc(F.twist.k) + '</div><div class="nc-q">' + esc(F.twist.head) + '</div>' + optsH(F.twist.opts, 'nc-fc-t') + '<div class="nc-fb nc-fc-tfb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-fc-again" hidden>' + esc(F.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(F.credit) + '</p>';
    function view() {
      $$('.nc-fc-card', g).forEach(function (c) {
        var k = c.dataset.k, d = DY.filter(function (x) { return x.k === k; })[0], fl = !!S.flip[k];
        $$('.nc-fc-s', c).forEach(function (b) { b.classList.toggle('on', S.pick[k] === b.dataset.s); b.disabled = fl; });
        c.querySelector('.nc-fc-flip').hidden = fl; c.querySelector('.nc-fc-flip').disabled = !S.pick[k];
        c.classList.toggle('right', fl && S.pick[k] === d.ans); c.classList.toggle('wrong', fl && S.pick[k] !== d.ans);
        c.querySelector('.nc-fc-out').innerHTML = !fl ? '' : (S.pick[k] === d.ans ? esc(F.rightSay.replace('{w}', d.what)) : hint(F.wrongSay.replace('{w}', d.what))) + '<small class="nc-fc-why">' + esc(F.hints[k]) + '</small>';
      });
      var all = allFlipped();
      g.querySelector('.nc-fc-score').textContent = all ? F.scoreSay.replace('{n}', score()) : F.needAll;
      var cmp = g.querySelector('.nc-fc-cmp'); cmp.hidden = !all;
      if (all) {
        var P = store.gauges || {}, GZ = D.gauges;
        cmp.querySelector('.nc-fc-rows').innerHTML = !P.saved ? '<p class="nc-p">' + esc(F.compare.notSaved) + '</p>' :
          '<table class="nc-fc-tab"><thead><tr><th></th>' + GZ.days.map(function (d) { return '<th>' + esc(d.name) + ': you</th><th>' + esc(d.name) + ': station</th>'; }).join('') + '</tr></thead><tbody>' +
          GZ.gauges.map(function (q) { return '<tr><td>' + q.icon + ' ' + esc(q.name) + '</td>' + GZ.days.map(function (d) { var v = P.v && P.v[d.k + '.' + q.k], ok = v === d.real[q.k]; return '<td class="' + (ok ? 'ok' : 'no') + '">' + esc(v === 'a' ? q.a : v === 'b' ? q.b : '—') + (ok ? ' ✅' : '') + '</td><td>' + esc(d.realTxt[q.k]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
      }
      g.querySelector('.nc-fc-twist').hidden = !all;
      if (S.ans) { lockOpts(g, 'nc-fc-t', F.twist.opts, true); g.querySelector('.nc-fc-tfb').innerHTML = '✅ ' + esc(F.twist.win); }
      g.querySelector('.nc-fc-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    $$('.nc-fc-s', g).forEach(function (b) { b.addEventListener('click', function () { var k = b.closest('.nc-fc-card').dataset.k; if (S.flip[k]) return; S.pick[k] = b.dataset.s; save(); ping(); view(); }); });
    $$('.nc-fc-flip', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.closest('.nc-fc-card').dataset.k; if (!S.pick[k] || S.flip[k]) return;
        S.flip[k] = 1; save(); var d = DY.filter(function (x) { return x.k === k; })[0]; ping(S.pick[k] !== d.ans);
        if (allFlipped()) { try { var K = store.gauges; if (K && K.saved) { K.revealed = 1; save(); } document.dispatchEvent(new Event('nc:forecast')); } catch (er) {} }
        view();
      });
    });
    wireOpts(g, 'nc-fc-t', F.twist.opts, function () { return !!S.ans; }, '.nc-fc-tfb', function () { S.ans = 1; save(); ping(); bind({ forecast: 1 }); note('🚩 ' + esc(F.doneNote)); view(); });
    g.querySelector('.nc-fc-again').addEventListener('click', function () { S.pick = {}; S.flip = {}; S.ans = 0; save(); g.querySelector('.nc-fc-tfb').innerHTML = ''; lockOpts(g, 'nc-fc-t', F.twist.opts, false); view(); });
    EXTRA_LINES.push(function () {
      if (!S.ans) return ['--- PART 5: HOIST THE STORM CONE? ---', '(not finished yet)'];
      return ['--- PART 5: HOIST THE STORM CONE? ---', DY.map(function (d) { return d.label + ': my signal ' + sig(S.pick[d.k]).name.toLowerCase() + (S.pick[d.k] === d.ans ? ' (right)' : ' (what happened: ' + d.what.toLowerCase() + ')'); }).join('; ') + '.', F.scoreSay.replace('{n}', score())];
    });
    EXTRA_LINES.push(function () { var pa = $('#parta-1'), v = pa && pa.value.trim(); return [(D.partA && D.partA.head) || '--- PART A ---', v || '(not yet answered)']; });
    view();
  }

  var L = window.NC_LESSON = window.NC_LESSON || [];
  [['gauges', buildGauges], ['barolog', buildBaro], ['station', buildStation], ['layers', buildLayers], ['forecast', buildForecast]].forEach(function (m) {
    L.push({ key: m[0], build: function (NC) { use(NC); m[1](); } });
  });
})();
