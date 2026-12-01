/* Notebook Chain · 26.02 games (Copernicus, 1543, Book 1 Ch. 5). Loaded before nc-sparkle.js; the layer runs these
   in boot() through window.NC_LESSON with its shared helpers (window.NC). Keep each lesson's games in its own file. */
(function () {
  'use strict';
  var D, store, save, esc, mk, $, $$, gameHead, job, after, putKeeper, hide, refresh, ping, note, bind, RM, EXTRA_LINES, setPredLine;
  function use(NC) {
    D = NC.D; store = NC.store; save = NC.save; esc = NC.esc; mk = NC.mk; $ = NC.$; $$ = NC.$$; gameHead = NC.gameHead; job = NC.job;
    after = NC.after; putKeeper = NC.putKeeper; hide = NC.hide; refresh = NC.refresh; ping = NC.ping; note = NC.note; bind = NC.bind;
    RM = NC.RM; EXTRA_LINES = NC.extraLines; setPredLine = NC.setPredLine;
  }
  /* ───────────── 26.02 (Copernicus, 1543, Book 1 Ch. 5: the watcher or the thing watched?) ───────────── */

  // shared sun helpers: D.sun.days[k].pts = [[clock hour, altitude°, azimuth°], ...] from USNO tables (Orlando)
  function suDay(k) { return D.sun && D.sun.days && D.sun.days[k]; }
  function suAt(day, t) {
    var p = day.pts; if (t <= p[0][0]) return { t: p[0][0], alt: p[0][1], az: p[0][2] };
    for (var i = 1; i < p.length; i++) if (t <= p[i][0]) { var a = p[i - 1], b = p[i], f = (t - a[0]) / (b[0] - a[0]); return { t: t, alt: a[1] + f * (b[1] - a[1]), az: a[2] + f * (b[2] - a[2]) }; }
    var z = p[p.length - 1]; return { t: z[0], alt: z[1], az: z[2] };
  }
  // the shadow of a stick of height h (meters): x east, y north, len, dir (degrees from north)
  function suShadow(alt, az, h) {
    if (alt <= 0.5) return null;
    var L = (h || 1) / Math.tan(alt * Math.PI / 180), d = (az + 180) % 360, r = d * Math.PI / 180;
    return { x: L * Math.sin(r), y: L * Math.cos(r), len: L, dir: d };
  }
  function suDir(deg) { var w = (D.sun && D.sun.dirs) || ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']; return w[Math.round((((deg % 360) + 360) % 360) / 45) % 8]; }
  function suClock(t) { var h = Math.floor(t), m = Math.round((t - h) * 60); if (m === 60) { h++; m = 0; } var ap = h < 12 ? 'a.m.' : 'p.m.', hh = h % 12 === 0 ? 12 : h % 12; return hh + ':' + (m < 10 ? '0' : '') + m + ' ' + ap; }
  function suLen(L) { if (L >= 10) return Math.round(L) + ' m'; if (L >= 1) return L.toFixed(1) + ' m'; return Math.round(L * 100) + ' cm'; }
  // ground plot: meters → percent of a square stage that shows ±range meters around the stick (north up)
  function suPct(x, y, range) { return { l: 50 + x / range * 50, t: 50 - y / range * 50 }; }

  /* Warm-Up: plant three shadow tips (9 a.m., noon, 3 p.m.) around a model stick on a real photo of the ground */
  function buildTips() {
    var P = D.tips; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.tips = store.tips || {}; var S = store.tips; S.at = S.at || {};
    var R = P.range, sel = null, byK = {}; P.times.forEach(function (t) { byK[t.k] = t; });
    var g = mk('div', 'nc-g nc-tp');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-tp-chips">' + P.times.map(function (t) { return '<button type="button" class="nc-opt nc-tp-chip" data-k="' + t.k + '" style="--c:' + t.color + '"><i></i>' + esc(t.label) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-tp-now" aria-live="polite"></div>' +
      '<div class="nc-tp-stage" role="img" aria-label="' + esc(P.alt) + '"><img src="' + esc(P.img) + '" alt="" draggable="false">' +
        '<svg class="nc-tp-svg" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>' +
        '<span class="nc-tp-n nc-tp-N">N</span><span class="nc-tp-n nc-tp-S">S</span><span class="nc-tp-n nc-tp-E">E</span><span class="nc-tp-n nc-tp-W">W</span>' +
        '<span class="nc-tp-stick" title="' + esc(P.stickLabel) + '"></span>' +
        '<span class="nc-tp-sun" aria-hidden="true">☀️ ' + esc(P.sunSide) + '</span></div>' +
      '<p class="nc-ph-tag">' + esc(P.modelTag) + '</p>' +
      '<ul class="nc-tp-read"></ul>' +
      '<div class="nc-tp-truth" hidden><p class="nc-p nc-tp-verdict"></p></div>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>' +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-tp-save">' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-tp-edit" hidden>' + esc(P.editLabel) + '</button><button type="button" class="nc-cup-edit nc-tp-clear">' + esc(P.clearLabel) + '</button><div class="nc-fb nc-tp-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = P.placeholder || '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    var stage = g.querySelector('.nc-tp-stage'), svg = g.querySelector('.nc-tp-svg');
    function real(k) { var d = suDay(P.day), s = suAt(d, byK[k].hour); return suShadow(s.alt, s.az, 1); }
    function placed() { return P.times.filter(function (t) { return S.at[t.k]; }).length; }
    function lenOf(p) { return Math.sqrt(p.x * p.x + p.y * p.y); }
    function dirOf(p) { return (Math.atan2(p.x, p.y) * 180 / Math.PI + 360) % 360; }
    function angDiff(a, b) { var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
    function verdict() {
      var good = 0, lines = [];
      P.times.forEach(function (t) {
        var me = S.at[t.k], r = real(t.k); if (!me || !r) return;
        var dOk = angDiff(dirOf(me), r.dir) <= P.tolDir, lOk = Math.abs(lenOf(me) - r.len) <= Math.max(P.tolLen, r.len * 0.35);
        if (dOk && lOk) good++;
        lines.push(t.label + ': ' + (dOk ? P.dirYes : P.dirNo.replace('{dir}', suDir(r.dir))) + ' ' + (lOk ? P.lenYes : P.lenNo.replace('{len}', suLen(r.len))));
      });
      return { good: good, lines: lines };
    }
    window.NC_TIPS = function () {
      if (!S.saved) return null;
      var o = {}; P.times.forEach(function (t) { var p = S.at[t.k]; o[t.k] = p ? { len: lenOf(p), dir: dirOf(p), word: suDir(dirOf(p)) } : null; });
      var v = verdict(); o.good = v.good; o.lines = v.lines; o.noonLonger = o.noon && o.am && o.noon.len > o.am.len; return o;
    };
    setPredLine(function () {
      if (!S.saved) return ['--- WARM-UP: PLANT THREE SHADOW TIPS ---', '(not saved yet)'];
      return ['--- WARM-UP: PLANT THREE SHADOW TIPS ---', P.lineSaved + ' ' + P.times.map(function (t) { var p = S.at[t.k]; return t.label + ': ' + suLen(lenOf(p)) + ', ' + suDir(dirOf(p)); }).join('; ') + '.'];
    });
    function draw() {
      var saved = !!S.saved, h = '';
      // the real tips (after Part 4)
      if (S.revealed) P.times.forEach(function (t) { var r = real(t.k); if (!r) return; var q = suPct(r.x, r.y, R); h += '<line x1="50" y1="50" x2="' + q.l.toFixed(2) + '" y2="' + q.t.toFixed(2) + '" class="nc-tp-real" style="stroke:' + t.color + '"/><circle cx="' + q.l.toFixed(2) + '" cy="' + q.t.toFixed(2) + '" r="1.6" class="nc-tp-rdot" style="fill:' + t.color + '"/>'; });
      P.times.forEach(function (t) { var p = S.at[t.k]; if (!p) return; var q = suPct(p.x, p.y, R); h += '<line x1="50" y1="50" x2="' + q.l.toFixed(2) + '" y2="' + q.t.toFixed(2) + '" class="nc-tp-sh"/>'; });
      svg.innerHTML = h;
      $$('.nc-tp-tip', stage).forEach(function (e) { e.remove(); });
      P.times.forEach(function (t) {
        var p = S.at[t.k]; if (!p) return; var q = suPct(p.x, p.y, R);
        var e = mk('span', 'nc-tp-tip' + (sel === t.k ? ' sel' : ''), esc(t.short)); e.dataset.k = t.k; e.style.left = q.l + '%'; e.style.top = q.t + '%'; e.style.setProperty('--c', t.color);
        if (!saved) { e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', P.moveSay.replace('{t}', t.label)); }
        stage.appendChild(e);
      });
      $$('.nc-tp-chip', g).forEach(function (b) { b.classList.toggle('sel', sel === b.dataset.k); b.classList.toggle('done', !!S.at[b.dataset.k]); b.disabled = saved; });
      g.querySelector('.nc-tp-now').innerHTML = saved ? '' : (sel ? '👉 ' + esc(P.placeSay.replace('{t}', byK[sel].label)) : '👆 ' + esc(P.pickSay));
      g.querySelector('.nc-tp-read').innerHTML = P.times.map(function (t) { var p = S.at[t.k]; return '<li style="--c:' + t.color + '"><b>' + esc(t.label) + '</b> ' + (p ? esc(P.readSay.replace('{len}', suLen(lenOf(p))).replace('{dir}', suDir(dirOf(p)))) : '<em>' + esc(P.notYet) + '</em>') + '</li>'; }).join('');
      var ok = placed() === P.times.length;
      var sv = g.querySelector('.nc-tp-save'); sv.hidden = saved; sv.disabled = !ok;
      g.querySelector('.nc-tp-clear').hidden = saved || !placed();
      g.querySelector('.nc-tp-edit').hidden = !saved || !!S.revealed;
      g.querySelector('.nc-tp-sfb').innerHTML = saved ? '✅ ' + esc(S.revealed ? P.lockedNote : P.savedNote) : (ok ? '' : esc(P.needSay));
      g.querySelector('.nc-tp-truth').hidden = !S.revealed;
      if (S.revealed) { var v = verdict(); g.querySelector('.nc-tp-verdict').innerHTML = esc(P.truthSay.replace('{n}', v.good)) + '<br>' + v.lines.map(esc).join('<br>'); }
      g.classList.toggle('nc-done', saved);
      g.classList.toggle('nc-tp-locked', saved);
      refresh();
    }
    function toMeters(cx, cy) {
      var b = stage.getBoundingClientRect(), x = ((cx - b.left) / b.width - 0.5) * 2 * R, y = -((cy - b.top) / b.height - 0.5) * 2 * R;
      var L = Math.sqrt(x * x + y * y), m = R * 0.96; if (L > m) { x *= m / L; y *= m / L; }
      return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
    }
    stage.addEventListener('pointerdown', function (e) {
      if (S.saved || e.button > 0) return;
      var tip = e.target.closest('.nc-tp-tip'), k = tip ? tip.dataset.k : sel;
      if (!k) { g.querySelector('.nc-tp-now').innerHTML = '👆 ' + esc(P.pickFirst); ping(true); return; }
      e.preventDefault(); sel = k; S.at[k] = toMeters(e.clientX, e.clientY); draw();
      function mv(ev) { S.at[k] = toMeters(ev.clientX, ev.clientY); draw(); }
      function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); save(); var nx = P.times.filter(function (t) { return !S.at[t.k]; })[0]; sel = nx ? nx.k : null; draw(); }
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    stage.addEventListener('keydown', function (e) {
      var tip = e.target.closest('.nc-tp-tip'); if (!tip || S.saved) return;
      var k = tip.dataset.k, p = S.at[k], st = 0.1, m = { ArrowUp: [0, st], ArrowDown: [0, -st], ArrowLeft: [-st, 0], ArrowRight: [st, 0] }[e.key];
      if (!m) return; e.preventDefault(); S.at[k] = { x: Math.round((p.x + m[0]) * 100) / 100, y: Math.round((p.y + m[1]) * 100) / 100 }; save(); draw(); var t2 = stage.querySelector('.nc-tp-tip[data-k="' + k + '"]'); if (t2) t2.focus();
    });
    $$('.nc-tp-chip', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; sel = b.dataset.k; draw(); }); });
    g.querySelector('.nc-tp-clear').addEventListener('click', function () { if (S.saved) return; S.at = {}; sel = P.times[0].k; save(); draw(); });
    g.querySelector('.nc-tp-save').addEventListener('click', function () { if (placed() < P.times.length) return; S.saved = 1; sel = null; save(); ping(); bind({ tips: 1 }); note('📏 ' + esc(P.savedNote)); draw(); });
    g.querySelector('.nc-tp-edit').addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:tips', function () { S.revealed = 1; save(); draw(); });
    if (!S.saved) { var nx = P.times.filter(function (t) { return !S.at[t.k]; })[0]; sel = nx ? nx.k : null; }
    draw();
  }

  /* Part 1: who moved? Flip between two real pictures taken some time apart; decide what really moved */
  function buildBlink() {
    var B = D.blink; if (!B) return;
    var host = $('.nc-src'); if (!host) throw new Error('source missing');
    store.blink = store.blink || {}; var S = store.blink; S.got = S.got || {}; S.i = S.i || 0;
    var g = mk('div', 'nc-g nc-wk'), auto = 0, autoN = 0, showB = false;
    g.innerHTML = gameHead(B.kicker, B.title) + '<p class="nc-p">' + esc(B.intro) + '</p>' + job(B.job) +
      '<div class="nc-wk-steps"></div>' +
      '<div class="nc-wk-view"><img class="nc-wk-a" alt=""><img class="nc-wk-b" alt=""><span class="nc-wk-lab"></span></div>' +
      '<div class="nc-wk-ctl"><button type="button" class="nc-btn nc-wk-flip">' + esc(B.flipLabel) + '</button><button type="button" class="nc-cup-edit nc-wk-auto">' + esc(B.autoLabel) + '</button></div>' +
      '<p class="nc-p nc-wk-cap"></p>' +
      '<div class="nc-q nc-wk-q"></div><div class="nc-opts nc-wk-opts"></div><div class="nc-fb nc-wk-fb" aria-live="polite"></div>' +
      '<button type="button" class="nc-btn nc-wk-next" hidden>' + esc(B.nextLabel) + '</button>' +
      '<div class="nc-wow nc-wk-rule" hidden><div class="nc-wow-k">' + esc(B.rule.k) + '</div><blockquote class="nc-wow-q">' + esc(B.rule.head) + '</blockquote><p class="nc-wow-nums">' + esc(B.rule.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-wk-again" hidden>' + esc(B.againLabel) + '</button>' +
      '<p class="nc-credit nc-wk-credit"></p>';
    after(host, g);
    var imA = g.querySelector('.nc-wk-a'), imB = g.querySelector('.nc-wk-b'), fb = g.querySelector('.nc-wk-fb');
    function done() { return B.rounds.every(function (r, i) { return S.got[i]; }); }
    function stopAuto() { if (auto) { clearInterval(auto); auto = 0; } g.querySelector('.nc-wk-auto').textContent = B.autoLabel; }
    function flip() { showB = !showB; imB.classList.toggle('on', showB); g.querySelector('.nc-wk-lab').textContent = showB ? r().labB : r().labA; }
    function r() { return B.rounds[Math.min(S.i, B.rounds.length - 1)]; }
    function load() {
      var R0 = r(); stopAuto(); showB = false;
      imA.src = R0.a; imA.alt = R0.altA; imB.src = R0.b; imB.alt = R0.altB; imB.classList.remove('on');
      g.querySelector('.nc-wk-lab').textContent = R0.labA;
      g.querySelector('.nc-wk-cap').textContent = R0.cap;
      g.querySelector('.nc-wk-q').textContent = R0.q;
      g.querySelector('.nc-wk-credit').textContent = R0.credit;
      var oc = g.querySelector('.nc-wk-opts');
      oc.innerHTML = R0.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-wk-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('');
      $$('.nc-wk-o', oc).forEach(function (x) {
        x.addEventListener('click', function () {
          if (S.got[S.i]) return;
          var o = R0.opts[+x.dataset.i];
          if (o.ok) { S.got[S.i] = 1; save(); ping(); fb.innerHTML = '✅ ' + esc(R0.yes); if (done()) { bind({ blink: 1 }); note('👀 ' + esc(B.doneNote)); } draw(); }
          else { ping(true); x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        });
      });
      fb.innerHTML = S.got[S.i] ? '✅ ' + esc(R0.yes) : '';
      draw();
    }
    function draw() {
      var R0 = r();
      g.querySelector('.nc-wk-steps').innerHTML = B.rounds.map(function (x, i) { return '<span class="' + (S.got[i] ? 'ok' : '') + (i === S.i ? ' me' : '') + '">' + (S.got[i] ? '✅ ' : (i + 1) + '. ') + esc(x.name) + '</span>'; }).join('');
      $$('.nc-wk-o', g).forEach(function (x) { if (S.got[S.i]) { x.disabled = true; x.classList.toggle('ok', !!R0.opts[+x.dataset.i].ok); } });
      g.querySelector('.nc-wk-next').hidden = !S.got[S.i] || S.i >= B.rounds.length - 1;
      g.querySelector('.nc-wk-rule').hidden = !done();
      g.querySelector('.nc-wk-again').hidden = !done();
      g.classList.toggle('nc-done', done());
      refresh();
    }
    g.querySelector('.nc-wk-flip').addEventListener('click', function () { stopAuto(); flip(); });
    g.querySelector('.nc-wk-auto').addEventListener('click', function () {
      if (auto) { stopAuto(); return; }
      autoN = 0; g.querySelector('.nc-wk-auto').textContent = B.stopLabel;
      auto = setInterval(function () { flip(); if (++autoN >= 12) stopAuto(); }, RM ? 1200 : 700);
    });
    g.querySelector('.nc-wk-next').addEventListener('click', function () { if (S.i < B.rounds.length - 1) { S.i++; save(); load(); } });
    g.querySelector('.nc-wk-again').addEventListener('click', function () { S.got = {}; S.i = 0; save(); load(); });
    EXTRA_LINES.push(function () { return ['--- PART 1: WHO MOVED? ---', done() ? B.line : '(not finished yet)']; });
    load();
  }

  /* Part 2: drag the Sun along its real path (USNO, Orlando); the stick's shadow follows on a top-down ground */
  function buildSunPath() {
    var Q = D.sunpath; if (!Q) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.sunpath = store.sunpath || {}; var S = store.sunpath; S.got = S.got || {}; S.step = S.step || 0; S.day = S.day || Q.day;
    var g = mk('div', 'nc-g nc-su'), Rg = Q.range;
    g.innerHTML = gameHead(Q.kicker, Q.title) + '<p class="nc-p">' + esc(Q.intro) + '</p>' + job(Q.job) +
      '<div class="nc-su-day"></div>' +
      '<div class="nc-su-row"><div class="nc-su-sky"><svg viewBox="0 0 400 200" role="img" aria-label="' + esc(Q.altSky) + '"><defs><linearGradient id="ncSuSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d7fd1"/><stop offset="1" stop-color="#bfe3ff"/></linearGradient></defs>' +
          '<rect x="0" y="0" width="400" height="170" fill="url(#ncSuSky)"/><rect x="0" y="170" width="400" height="30" fill="#7a6a4f"/>' +
          '<path class="nc-su-path" d=""/><g class="nc-su-ticks"></g><circle class="nc-su-sun" r="11"/></svg>' +
          '<span class="nc-su-cmp" data-az="90">' + esc(Q.east) + '</span><span class="nc-su-cmp" data-az="180">' + esc(Q.south) + '</span><span class="nc-su-cmp" data-az="270">' + esc(Q.west) + '</span></div>' +
        '<div class="nc-su-ground"><img src="' + esc(Q.img) + '" alt="" draggable="false"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><line class="nc-su-sh" x1="50" y1="50" x2="50" y2="50"/></svg>' +
          '<span class="nc-tp-n nc-tp-N">N</span><span class="nc-tp-n nc-tp-S">S</span><span class="nc-tp-n nc-tp-E">E</span><span class="nc-tp-n nc-tp-W">W</span><span class="nc-tp-stick"></span></div></div>' +
      '<p class="nc-ph-tag">' + esc(Q.modelTag) + '</p>' +
      '<div class="nc-su-read" aria-live="polite"></div>' +
      '<div class="nc-su-goal"></div><button type="button" class="nc-btn nc-su-check">' + esc(Q.checkLabel) + '</button><div class="nc-fb nc-su-fb" aria-live="polite"></div>' +
      '<ul class="nc-td-found nc-su-done"></ul>' +
      '<div class="nc-su-ask" hidden><div class="nc-q">' + esc(Q.q) + '</div><div class="nc-opts">' + Q.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-su-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-su-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-su-wow" hidden><div class="nc-wow-k">' + esc(Q.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(Q.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(Q.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-su-again" hidden>' + esc(Q.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Q.credit) + '</p>';
    body.appendChild(g);
    var svg = g.querySelector('.nc-su-sky svg'), sun = g.querySelector('.nc-su-sun'), fb = g.querySelector('.nc-su-fb');
    function day() { return suDay(S.day); }
    function X(az) { return 400 * (az - Q.az0) / (Q.az1 - Q.az0); }
    function Y(alt) { return 170 - alt / 90 * 156; }
    $$('.nc-su-cmp', g).forEach(function (e) { e.style.left = (X(+e.dataset.az) / 4) + '%'; });
    if (S.t == null) S.t = day().rise + 1.5;
    function path() {
      var d = day(), s = '', n = 60;
      for (var i = 0; i <= n; i++) { var t = d.rise + (d.set - d.rise) * i / n, p = suAt(d, t); s += (i ? 'L' : 'M') + X(p.az).toFixed(1) + ' ' + Y(p.alt).toFixed(1); }
      g.querySelector('.nc-su-path').setAttribute('d', s);
      var tk = ''; for (var h = Math.ceil(d.rise); h <= d.set; h++) { var q = suAt(d, h); tk += '<circle cx="' + X(q.az).toFixed(1) + '" cy="' + Y(q.alt).toFixed(1) + '" r="2.2"/><text x="' + X(q.az).toFixed(1) + '" y="' + (Y(q.alt) - 6).toFixed(1) + '">' + (h % 12 === 0 ? 12 : h % 12) + '</text>'; }
      g.querySelector('.nc-su-ticks').innerHTML = tk;
    }
    function render() {
      var d = day(), p = suAt(d, S.t), sh = suShadow(p.alt, p.az, 1);
      sun.setAttribute('cx', X(p.az).toFixed(1)); sun.setAttribute('cy', Y(p.alt).toFixed(1));
      var ln = g.querySelector('.nc-su-sh');
      if (sh) { var L = Math.min(sh.len, Rg * 0.98), q = suPct(sh.x * L / sh.len, sh.y * L / sh.len, Rg); ln.setAttribute('x2', q.l.toFixed(2)); ln.setAttribute('y2', q.t.toFixed(2)); }
      else { ln.setAttribute('x2', 50); ln.setAttribute('y2', 50); }
      g.querySelector('.nc-su-read').innerHTML = '<span><b>' + esc(Q.timeLabel) + '</b> ' + esc(suClock(S.t)) + '</span><span><b>' + esc(Q.highLabel) + '</b> ' + Math.round(p.alt) + '°</span><span><b>' + esc(Q.lenLabel) + '</b> ' + (sh ? esc(suLen(sh.len)) : '—') + '</span><span><b>' + esc(Q.dirLabel) + '</b> ' + (sh ? esc(suDir(sh.dir)) : '—') + '</span>';
    }
    function goals() { return Q.goals.filter(function (x) { return x.day === S.day; }); }
    function draw() {
      var all = Q.goals, G0 = all[S.step];
      g.querySelector('.nc-su-day').innerHTML = esc(Q.dayLabel) + ' <b>' + esc(day().label) + '</b> · ' + esc(Q.riseSay.replace('{rise}', suClock(day().rise)).replace('{set}', suClock(day().set)));
      g.querySelector('.nc-su-goal').innerHTML = G0 ? '🎯 ' + esc(G0.goal) : '';
      g.querySelector('.nc-su-check').hidden = !G0;
      g.querySelector('.nc-su-done').innerHTML = all.map(function (x, i) { return S.got[i] ? '<li>✅ ' + esc(x.done) + '</li>' : ''; }).join('');
      var fin = S.step >= all.length;
      g.querySelector('.nc-su-ask').hidden = !fin;
      if (S.answered) { $$('.nc-su-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!Q.opts[+x.dataset.i].ok); }); g.querySelector('.nc-su-afb').innerHTML = '✅ ' + esc(Q.win); }
      g.querySelector('.nc-su-wow').hidden = !S.answered;
      g.querySelector('.nc-su-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    function setDay(k) { if (S.day === k) return; S.day = k; var d = day(); S.t = Math.max(d.rise, Math.min(d.set, S.t)); save(); path(); render(); draw(); }
    function nearestT(cx, cy) {
      var b = svg.getBoundingClientRect(), x = (cx - b.left) / b.width * 400, y = (cy - b.top) / b.height * 200, d = day(), best = null;
      for (var i = 0; i <= 240; i++) { var t = d.rise + (d.set - d.rise) * i / 240, p = suAt(d, t), dx = X(p.az) - x, dy = Y(p.alt) - y, e = dx * dx + dy * dy; if (!best || e < best[0]) best = [e, t]; }
      return best[1];
    }
    svg.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return; e.preventDefault(); fb.innerHTML = '';
      S.t = nearestT(e.clientX, e.clientY); render();
      var raf = 0;
      function mv(ev) { S.t = nearestT(ev.clientX, ev.clientY); if (!raf) raf = requestAnimationFrame(function () { raf = 0; render(); }); }
      function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); save(); render(); }
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    svg.setAttribute('tabindex', '0');
    svg.addEventListener('keydown', function (e) { var st = { ArrowRight: 0.25, ArrowLeft: -0.25 }[e.key]; if (!st) return; e.preventDefault(); var d = day(); S.t = Math.max(d.rise, Math.min(d.set, S.t + st)); save(); render(); });
    g.querySelector('.nc-su-check').addEventListener('click', function () {
      var G0 = Q.goals[S.step]; if (!G0) return;
      var d = day(), p = suAt(d, S.t), sh = suShadow(p.alt, p.az, 1), ok = false;
      if (G0.test === 'long') ok = sh && sh.len >= G0.min;
      if (G0.test === 'short') ok = Math.abs(S.t - d.noon) <= G0.tol;
      if (G0.test === 'dir') ok = sh && suDir(sh.dir) === G0.word;
      if (G0.test === 'gone') ok = Math.abs(S.t - d.noon) <= G0.tol;
      if (ok) {
        S.got[S.step] = 1; S.step++; save(); ping(); fb.innerHTML = '✅ ' + esc(G0.yes.replace('{len}', sh ? suLen(sh.len) : '').replace('{t}', suClock(S.t)));
        var nx = Q.goals[S.step]; if (nx && nx.day !== S.day) setDay(nx.day);
      } else { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(G0.hint) + '</span>'; }
      draw();
    });
    $$('.nc-su-o', g).forEach(function (x) {
      x.addEventListener('click', function () {
        if (S.answered) return;
        var o = Q.opts[+x.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ sunpath: 1 }); note('☀️ ' + esc(Q.doneNote)); }
        else { ping(true); x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); g.querySelector('.nc-su-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-su-again').addEventListener('click', function () { S.got = {}; S.step = 0; S.answered = 0; S.day = Q.day; S.t = day().rise + 1.5; save(); fb.innerHTML = ''; g.querySelector('.nc-su-afb').innerHTML = ''; $$('.nc-su-o', g).forEach(function (x) { x.disabled = false; x.classList.remove('ok'); }); path(); render(); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 2: DRAG THE SUN ---', S.answered ? Q.line : '(not finished yet)']; });
    var cur = Q.goals[S.step]; if (cur && cur.day !== S.day) S.day = cur.day;
    path(); render(); draw();
  }

  /* Part 3: a protractor on a real star-trail photo. Find the center, measure two trails, turn degrees into hours */
  function buildTrail() {
    var T = D.trail; if (!T) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.trail = store.trail || {}; var S = store.trail; S.got = S.got || {};
    var W = T.w, H = T.h, C = T.center;
    var g = mk('div', 'nc-g nc-pt');
    g.innerHTML = gameHead(T.kicker, T.title) + '<p class="nc-p">' + esc(T.intro) + '</p>' + job(T.job) +
      '<div class="nc-pt-steps"></div>' +
      '<div class="nc-pt-stage"><img src="' + esc(T.img) + '" alt="' + esc(T.alt) + '" draggable="false"><svg viewBox="0 0 ' + W + ' ' + H + '"></svg></div>' +
      '<div class="nc-pt-read" aria-live="polite"></div>' +
      '<div class="nc-pt-ctl"><button type="button" class="nc-btn nc-pt-check" hidden>' + esc(T.checkLabel) + '</button></div>' +
      '<div class="nc-fb nc-pt-fb" aria-live="polite"></div>' +
      '<div class="nc-pt-ask" hidden><div class="nc-q nc-pt-q"></div><div class="nc-opts nc-pt-opts"></div><div class="nc-fb nc-pt-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-pt-wow" hidden><div class="nc-wow-k">' + esc(T.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(T.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(T.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-pt-again" hidden>' + esc(T.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(T.credit) + '</p>';
    body.appendChild(g);
    var svg = g.querySelector('svg'), fb = g.querySelector('.nc-pt-fb');
    // stage: 0 find center, 1 measure trail A, 2 hours question, 3 measure trail B, 4 pattern question, 5 done
    S.stage = S.stage || 0;
    function tr() { return T.trails[S.stage >= 3 ? 1 : 0]; }
    function ang(x, y) { return (Math.atan2(y - C[1], x - C[0]) * 180 / Math.PI + 360) % 360; }
    function adiff(a, b) { var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
    function pt(a, r) { var t = a * Math.PI / 180; return [C[0] + r * Math.cos(t), C[1] + r * Math.sin(t)]; }
    function arms() { if (!S.arms || S.arms.k !== S.stage) { var t = tr(), mid = (t.a0 + t.a1) / 2; S.arms = { k: S.stage, a: mid - 8, b: mid + 8 }; } return S.arms; }
    function measured() { var A = arms(); return Math.round(adiff(A.a, A.b)); }
    function render() {
      var h = '';
      if (S.stage === 0 && S.miss) h += '<circle cx="' + S.miss[0] + '" cy="' + S.miss[1] + '" r="10" class="nc-pt-miss"/>';
      if (S.stage >= 1) h += '<circle cx="' + C[0] + '" cy="' + C[1] + '" r="9" class="nc-pt-c"/>';
      if (S.stage === 1 || S.stage === 3) {
        var t = tr(), A = arms(), r = t.r, a = pt(A.a, r + 40), b = pt(A.b, r + 40);
        var p0 = pt(t.a0, r), p1 = pt(t.a1, r);
        h += '<path class="nc-pt-glow" d="M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + '"/>';
        var s0 = pt(A.a, 46), s1 = pt(A.b, 46), sweep = ((A.b - A.a + 360) % 360) < 180 ? 1 : 0;
        h += '<path class="nc-pt-wedge" d="M' + C[0] + ' ' + C[1] + ' L' + s0[0].toFixed(1) + ' ' + s0[1].toFixed(1) + ' A46 46 0 0 ' + sweep + ' ' + s1[0].toFixed(1) + ' ' + s1[1].toFixed(1) + ' Z"/>';
        h += '<line class="nc-pt-arm" x1="' + C[0] + '" y1="' + C[1] + '" x2="' + a[0].toFixed(1) + '" y2="' + a[1].toFixed(1) + '"/><line class="nc-pt-arm" x1="' + C[0] + '" y1="' + C[1] + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '"/>';
        h += '<circle class="nc-pt-h" data-arm="a" cx="' + a[0].toFixed(1) + '" cy="' + a[1].toFixed(1) + '" r="18"/><circle class="nc-pt-h" data-arm="b" cx="' + b[0].toFixed(1) + '" cy="' + b[1].toFixed(1) + '" r="18"/>';
      }
      if (S.stage >= 2) T.trails.forEach(function (t, i) { if (S.got['m' + i] == null) return; var p0 = pt(t.a0, t.r), p1 = pt(t.a1, t.r); h += '<path class="nc-pt-done" d="M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A' + t.r + ' ' + t.r + ' 0 0 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + '"/>'; });
      svg.innerHTML = h;
      g.querySelector('.nc-pt-read').innerHTML = (S.stage === 1 || S.stage === 3) ? '📐 ' + esc(T.readSay.replace('{deg}', measured())) : '';
    }
    function draw() {
      g.querySelector('.nc-pt-steps').innerHTML = T.steps.map(function (s, i) { return '<span class="' + (S.stage > i ? 'ok' : '') + (S.stage === i ? ' me' : '') + '">' + (S.stage > i ? '✅ ' : (i + 1) + '. ') + esc(s) + '</span>'; }).join('');
      g.classList.toggle('nc-pt-tapping', S.stage === 0);
      g.querySelector('.nc-pt-check').hidden = !(S.stage === 1 || S.stage === 3);
      var q = S.stage === 2 ? T.hoursQ : (S.stage === 4 ? T.patternQ : null), ask = g.querySelector('.nc-pt-ask');
      ask.hidden = !q && S.stage < 5;
      if (q) {
        var oc = g.querySelector('.nc-pt-opts');
        if (oc.dataset.s !== String(S.stage)) {
          oc.dataset.s = S.stage; g.querySelector('.nc-pt-afb').innerHTML = '';
          g.querySelector('.nc-pt-q').textContent = q.q.replace('{deg}', S.got.m0 || '');
          oc.innerHTML = q.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-pt-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('');
          $$('.nc-pt-o', oc).forEach(function (x) {
            x.addEventListener('click', function () {
              var o = q.opts[+x.dataset.i];
              if (o.ok) { S.stage++; save(); ping(); fb.innerHTML = '✅ ' + esc(q.yes); if (S.stage === 5) { bind({ trail: S.got.m0 }); note('🌌 ' + esc(T.doneNote)); } render(); draw(); }
              else { ping(true); x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); g.querySelector('.nc-pt-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
            });
          });
        }
      }
      if (S.stage >= 5) { var oc5 = g.querySelector('.nc-pt-opts'); g.querySelector('.nc-pt-q').textContent = T.patternQ.q; oc5.dataset.s = '5'; oc5.innerHTML = T.patternQ.opts.map(function (o) { return '<button type="button" class="nc-opt' + (o.ok ? ' ok' : '') + '" disabled>' + esc(o.t) + '</button>'; }).join(''); g.querySelector('.nc-pt-afb').innerHTML = '✅ ' + esc(T.patternQ.yes); fb.innerHTML = ''; }
      g.querySelector('.nc-pt-wow').hidden = S.stage < 5;
      g.querySelector('.nc-pt-again').hidden = S.stage < 5;
      g.classList.toggle('nc-done', S.stage >= 5);
      refresh();
    }
    function toImg(cx, cy) { var b = svg.getBoundingClientRect(); return [(cx - b.left) / b.width * W, (cy - b.top) / b.height * H]; }
    svg.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      var p = toImg(e.clientX, e.clientY);
      if (S.stage === 0) {
        var d = Math.hypot(p[0] - C[0], p[1] - C[1]);
        if (d <= T.tolCenter) { S.stage = 1; S.miss = null; save(); ping(); fb.innerHTML = '✅ ' + esc(T.centerYes); }
        else { S.miss = [Math.round(p[0]), Math.round(p[1])]; ping(true); var nearP = T.polaris && Math.hypot(p[0] - T.polaris[0], p[1] - T.polaris[1]) <= 34; fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(nearP ? T.polarisHint : T.centerHint) + '</span>'; }
        render(); draw(); return;
      }
      if (!(S.stage === 1 || S.stage === 3)) return;
      var A = arms(), a = ang(p[0], p[1]), h = e.target.closest('.nc-pt-h'), which = h ? h.dataset.arm : (adiff(a, A.a) < adiff(a, A.b) ? 'a' : 'b');
      e.preventDefault(); A[which] = a; render();
      function mv(ev) { var q = toImg(ev.clientX, ev.clientY); A[which] = ang(q[0], q[1]); render(); }
      function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); save(); render(); }
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    g.querySelector('.nc-pt-check').addEventListener('click', function () {
      var t = tr(), A = arms(), lo = Math.min(adiff(A.a, t.a0) + adiff(A.b, t.a1), adiff(A.a, t.a1) + adiff(A.b, t.a0));
      var okEnds = adiff(A.a, t.a0) <= T.tolEnd && adiff(A.b, t.a1) <= T.tolEnd || adiff(A.a, t.a1) <= T.tolEnd && adiff(A.b, t.a0) <= T.tolEnd;
      if (okEnds) { var k = S.stage === 1 ? 'm0' : 'm1'; S.got[k] = measured(); S.stage++; save(); ping(); fb.innerHTML = '✅ ' + esc((S.stage === 2 ? T.measureYes : T.measure2Yes).replace('{deg}', S.got[k]).replace('{deg1}', S.got.m0)); }
      else { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(lo > 40 ? T.armsFar : T.armsHint) + '</span>'; }
      render(); draw();
    });
    g.querySelector('.nc-pt-again').addEventListener('click', function () { S.stage = 0; S.got = {}; S.arms = null; S.miss = null; save(); fb.innerHTML = ''; g.querySelector('.nc-pt-opts').dataset.s = ''; render(); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 3: STAR-TRAIL PROTRACTOR ---', S.stage >= 5 ? T.line.replace('{deg}', S.got.m0).replace('{deg2}', S.got.m1) : '(not finished yet)']; });
    render(); draw();
  }

  /* Part 4: the shadow-tip map. Model yard (USNO, Orlando) hour by hour, or the student's own outdoor readings; then 6 p.m. and the Warm-Up check */
  function buildTipMap() {
    var M = D.tipmap; if (!M) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    store.tipmap = store.tipmap || {}; var S = store.tipmap; S.n = S.n || 0; S.mine = S.mine || [];
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(M.icon) + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(M.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(M.cardIntro) + '</p><div class="nc-g nc-tk"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-tk'), Rg = M.range, d = suDay(M.day);
    g.innerHTML = gameHead(M.kicker, M.title) + '<p class="nc-p">' + esc(M.intro) + '</p>' + job(M.job) +
      '<div class="nc-tk-row"><div class="nc-tk-stage" role="img" aria-label="' + esc(M.alt) + '"><img src="' + esc(M.img) + '" alt="" draggable="false"><svg viewBox="0 0 100 100" preserveAspectRatio="none"></svg>' +
        '<span class="nc-tp-n nc-tp-N">N</span><span class="nc-tp-n nc-tp-S">S</span><span class="nc-tp-n nc-tp-E">E</span><span class="nc-tp-n nc-tp-W">W</span><span class="nc-tp-stick"></span></div>' +
        '<div class="nc-tk-side"><button type="button" class="nc-btn nc-tk-next">' + esc(M.nextLabel) + '</button><div class="nc-tk-table"></div></div></div>' +
      '<p class="nc-ph-tag">' + esc(M.modelTag) + '</p>' +
      '<details class="nc-tk-own"><summary>' + esc(M.ownTitle) + '</summary><p class="nc-p">' + esc(M.ownIntro) + '</p>' +
        '<div class="nc-tk-form"><label>' + esc(M.ownH) + ' <input type="number" class="nc-tk-h" min="5" max="300" inputmode="decimal"></label><label>' + esc(M.ownTime) + ' <select class="nc-tk-t">' + M.ownTimes.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select></label>' +
        '<label>' + esc(M.ownLen) + ' <input type="number" class="nc-tk-l" min="0" max="2000" inputmode="decimal"></label><label>' + esc(M.ownDir) + ' <select class="nc-tk-d">' + (D.sun.dirs).map(function (w, i) { return '<option value="' + (i * 45) + '">' + esc(w) + '</option>'; }).join('') + '</select></label>' +
        '<button type="button" class="nc-cup-edit nc-tk-add">' + esc(M.ownAdd) + '</button></div><div class="nc-fb nc-tk-ofb" aria-live="polite"></div><ul class="nc-tk-mine"></ul></details>' +
      '<div class="nc-tk-ask" hidden><div class="nc-q">' + esc(M.q) + '</div><div class="nc-opts">' + M.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-tk-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-tk-afb" aria-live="polite"></div></div>' +
      '<div class="nc-reveal nc-tk-reveal" hidden><h5>' + esc(M.reveal.title) + '</h5><p class="nc-p nc-tk-verdict"></p></div>' +
      '<div class="nc-wow nc-tk-twist" hidden><div class="nc-wow-k">' + esc(M.twist.k) + '</div><blockquote class="nc-wow-q">' + esc(M.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(M.twist.line) + '</p><button type="button" class="nc-cup-edit nc-tk-eq">' + esc(M.twist.btn) + '</button></div>' +
      '<button type="button" class="nc-cup-edit nc-tk-again" hidden>' + esc(M.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(M.credit) + '</p>';
    var svg = g.querySelector('.nc-tk-stage svg');
    function reading(i) { var t = M.hours[i], p = suAt(d, t), sh = suShadow(p.alt, p.az, 1); return { t: t, sh: sh }; }
    function render() {
      var h = '', pts = [];
      for (var i = 0; i < S.n; i++) { var r = reading(i); if (!r.sh) continue; var q = suPct(r.sh.x, r.sh.y, Rg); pts.push(q); h += '<line x1="50" y1="50" x2="' + q.l.toFixed(2) + '" y2="' + q.t.toFixed(2) + '" class="nc-tk-sh' + (i === S.n - 1 ? ' now' : '') + '"/>'; }
      if (pts.length > 1) h += '<polyline class="nc-tk-curve" points="' + pts.map(function (q) { return q.l.toFixed(2) + ',' + q.t.toFixed(2); }).join(' ') + '"/>';
      pts.forEach(function (q) { h += '<circle cx="' + q.l.toFixed(2) + '" cy="' + q.t.toFixed(2) + '" r="1.5" class="nc-tk-dot"/>'; });
      S.mine.forEach(function (m) { var r = m.len / m.h, a = m.dir * Math.PI / 180, q = suPct(r * Math.sin(a), r * Math.cos(a), Rg); h += '<circle cx="' + Math.max(1, Math.min(99, q.l)).toFixed(2) + '" cy="' + Math.max(1, Math.min(99, q.t)).toFixed(2) + '" r="1.7" class="nc-tk-mdot"/>'; });
      if (S.eq) { var e = suDay(M.eqDay), ep = []; for (var t = 9; t <= 17; t++) { var p = suAt(e, t), s = suShadow(p.alt, p.az, 1); if (s && s.len < Rg) { var q2 = suPct(s.x, s.y, Rg); ep.push(q2.l.toFixed(2) + ',' + q2.t.toFixed(2)); } } h += '<polyline class="nc-tk-eqline" points="' + ep.join(' ') + '"/>'; }
      svg.innerHTML = h;
      g.querySelector('.nc-tk-table').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span>' + esc(M.colT) + '</span><span>' + esc(M.colL) + '</span><span>' + esc(M.colD) + '</span></div>' +
        M.hours.slice(0, S.n).map(function (t, i) { var r = reading(i); return '<div class="nc-mt-r"><b>' + esc(suClock(t)) + '</b><span>' + esc(suLen(r.sh.len)) + '</span><span>' + esc(suDir(r.sh.dir)) + '</span></div>'; }).join('');
      g.querySelector('.nc-tk-mine').innerHTML = S.mine.map(function (m) { return '<li>' + esc(m.t) + ': ' + esc(M.mineSay.replace('{len}', m.len).replace('{h}', m.h).replace('{dir}', suDir(m.dir))) + '</li>'; }).join('');
    }
    function draw() {
      var full = S.n >= M.hours.length, nb = g.querySelector('.nc-tk-next');
      nb.hidden = full; nb.textContent = S.n ? M.nextLabel : M.firstLabel;
      g.querySelector('.nc-tk-ask').hidden = !full;
      if (S.answered) {
        $$('.nc-tk-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!M.opts[+x.dataset.i].ok); }); g.querySelector('.nc-tk-afb').innerHTML = '✅ ' + esc(M.win);
        var tp = window.NC_TIPS && window.NC_TIPS();
        g.querySelector('.nc-tk-verdict').innerHTML = tp ? esc(M.reveal.score.replace('{n}', tp.good)) + ' ' + esc(tp.noonLonger ? M.reveal.noonNo : M.reveal.noonYes) : esc(M.reveal.notSaved);
      }
      g.querySelector('.nc-tk-reveal').hidden = !S.answered;
      g.querySelector('.nc-tk-twist').hidden = !S.answered;
      g.querySelector('.nc-tk-eq').textContent = S.eq ? M.twist.btnOff : M.twist.btn;
      g.querySelector('.nc-tk-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    g.querySelector('.nc-tk-next').addEventListener('click', function () { if (S.n >= M.hours.length) return; S.n++; save(); ping(); render(); draw(); });
    g.querySelector('.nc-tk-add').addEventListener('click', function () {
      var h = parseFloat(g.querySelector('.nc-tk-h').value), l = parseFloat(g.querySelector('.nc-tk-l').value), ofb = g.querySelector('.nc-tk-ofb');
      if (!(h > 0) || !(l >= 0)) { ping(true); ofb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(M.ownNeed) + '</span>'; return; }
      S.mine.push({ t: g.querySelector('.nc-tk-t').value, h: h, len: l, dir: +g.querySelector('.nc-tk-d').value }); if (S.mine.length > 8) S.mine.shift();
      save(); ping(); ofb.innerHTML = '✅ ' + esc(M.ownYes); render();
    });
    $$('.nc-tk-o', g).forEach(function (x) {
      x.addEventListener('click', function () {
        if (S.answered) return;
        var o = M.opts[+x.dataset.i];
        if (o.ok) {
          S.answered = 1; save(); ping(); bind({ tipmap: S.n }); note('🗺️ ' + esc(M.doneNote));
          try { store.tips = store.tips || {}; store.tips.revealed = 1; save(); document.dispatchEvent(new Event('nc:tips')); } catch (e) {}
        } else { ping(true); x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); g.querySelector('.nc-tk-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-tk-eq').addEventListener('click', function () { S.eq = !S.eq; save(); render(); draw(); });
    g.querySelector('.nc-tk-again').addEventListener('click', function () { S.n = 0; S.answered = 0; S.eq = 0; save(); g.querySelector('.nc-tk-afb').innerHTML = ''; $$('.nc-tk-o', g).forEach(function (x) { x.disabled = false; x.classList.remove('ok'); }); render(); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 4: MY SHADOW-TIP MAP ---', S.answered ? M.line + (S.mine.length ? ' ' + M.mineLine.replace('{n}', S.mine.length) : '') : '(not finished yet)']; });
    render(); draw();
  }

  var L = window.NC_LESSON = window.NC_LESSON || [];
  [['tips', buildTips], ['blink', buildBlink], ['sunpath', buildSunPath], ['trail', buildTrail], ['tipmap', buildTipMap]].forEach(function (m) {
    L.push({ key: m[0], build: function (NC) { use(NC); m[1](); } });
  });
})();
