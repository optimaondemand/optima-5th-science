/* Notebook Chain · 28.02 games (James Cook, A Voyage Towards the South Pole, 1777, vol. 1 p. 54: an island of ice, February 17, 1773).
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
  function fmt(v) {   // 9700 -> "9,700"; 0.07 -> "0.07"; 7 -> "7"
    if (v >= 1000) return Math.round(v).toLocaleString('en-US');
    return String(+v.toFixed(3));
  }

  /* ───────────── Warm-Up: mark how many of 1,000 drops are lakes and rivers (predict) ───────────── */
  function buildBracket() {
    var P = D.bracket; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.bracket = store.bracket || {}; var S = store.bracket; if (S.n == null) S.n = 0;
    var T = P.total, COLS = P.cols, ROWS = T / COLS;
    var g = mk('div', 'nc-g nc-bk');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-bk-read" aria-live="polite"></div>' +
      '<div class="nc-bk-strip" role="slider" tabindex="0" aria-label="1,000 drops: drag to mark your guess" aria-valuemin="0" aria-valuemax="1000" style="grid-template-columns:repeat(' + COLS + ',1fr)">' + new Array(T + 1).join('<i></i>') + '</div>' +
      '<div class="nc-bk-btns">' + [-100, -10, -1, 1, 10, 100].map(function (d) { return '<button type="button" class="nc-bk-b" data-d="' + d + '" aria-label="' + (d > 0 ? 'Add ' : 'Take away ') + Math.abs(d) + '">' + (d > 0 ? '+' : '−') + Math.abs(d) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-bk-truth" hidden><p class="nc-p nc-bk-real"></p><p class="nc-p nc-bk-verdict"></p></div>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>' +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-bk-save">' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-bk-edit" hidden>' + esc(P.editLabel) + '</button><button type="button" class="nc-cup-edit nc-bk-clear">' + esc(P.clearLabel) + '</button><div class="nc-fb nc-bk-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    var strip = g.querySelector('.nc-bk-strip'), cells = $$('i', strip);
    var sliver = mk('b', 'nc-bk-sliver'); cells[0].appendChild(sliver);
    setPredLine(function () {
      var h = '--- WARM-UP: MARK YOUR DROPS ---';
      if (!S.saved) return [h, '(not saved yet)'];
      return [h, P.lineSaved.replace('{n}', S.n) + (S.revealed ? ' ' + P.lineReal : '')];
    });
    var shown = -1;
    function paint() {
      if (shown === S.n) return;
      for (var i = 0; i < T; i++) { var on = i < S.n; if (cells[i].classList.contains('on') !== on) cells[i].classList.toggle('on', on); }
      shown = S.n;
    }
    function draw() {
      var saved = !!S.saved;
      paint();
      strip.setAttribute('aria-valuenow', S.n);
      g.querySelector('.nc-bk-read').textContent = S.n ? P.readSay.replace('{n}', S.n.toLocaleString('en-US')) : P.zeroSay;
      $$('.nc-bk-b', g).forEach(function (b) { var d = +b.dataset.d; b.disabled = saved || (d < 0 ? S.n <= 0 : S.n >= T); });
      var sv = g.querySelector('.nc-bk-save'); sv.hidden = saved; sv.disabled = !S.touched;
      g.querySelector('.nc-bk-clear').hidden = saved || !S.touched;
      g.querySelector('.nc-bk-edit').hidden = !saved || !!S.revealed;
      g.querySelector('.nc-bk-sfb').innerHTML = saved ? '✅ ' + esc(S.revealed ? P.lockedNote : P.savedNote) : (S.touched ? '' : esc(P.needSay));
      g.querySelector('.nc-bk-truth').hidden = !S.revealed;
      sliver.hidden = !S.revealed;
      if (S.revealed) { g.querySelector('.nc-bk-real').textContent = P.realSay; g.querySelector('.nc-bk-verdict').textContent = P.truthSay.replace('{n}', S.n.toLocaleString('en-US')); }
      g.classList.toggle('nc-done', saved); g.classList.toggle('nc-bk-locked', saved);
      refresh();
    }
    function setN(n) { if (S.saved) return; S.n = Math.max(0, Math.min(T, Math.round(n))); S.touched = 1; draw(); }
    function at(ev) {
      var a = cells[0].getBoundingClientRect(), z = cells[T - 1].getBoundingClientRect(), cw = (z.right - a.left) / COLS, ch = (z.bottom - a.top) / ROWS;
      var col = Math.floor((ev.clientX - a.left) / cw), row = Math.floor((ev.clientY - a.top) / ch);
      col = Math.max(0, Math.min(COLS - 1, col)); row = Math.max(0, Math.min(ROWS - 1, row));
      setN(row * COLS + col + 1);
    }
    strip.addEventListener('pointerdown', function (e) {
      if (S.saved || e.button > 0) return; e.preventDefault(); at(e);
      function mv(ev) { ev.preventDefault(); at(ev); }
      function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); save(); ping(); }
      document.addEventListener('pointermove', mv, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    strip.addEventListener('keydown', function (e) {
      var k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
      if (k == null || S.saved) return; e.preventDefault(); setN(S.n + k); save();
    });
    $$('.nc-bk-b', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; setN(S.n + (+b.dataset.d)); save(); ping(); }); });
    g.querySelector('.nc-bk-clear').addEventListener('click', function () { if (S.saved) return; S.n = 0; S.touched = 0; save(); draw(); });
    g.querySelector('.nc-bk-save').addEventListener('click', function () { if (S.saved || !S.touched) return; S.saved = 1; save(); ping(); bind({ bracket: 1 }); note('💧 ' + esc(P.savedNote)); draw(); });
    g.querySelector('.nc-bk-edit').addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:axis', function () { if (!S.saved) return; S.revealed = 1; save(); draw(); });
    draw();
  }

  /* ───────────── Part 1: the ×10 machine turns each percent into drops out of 1,000 ───────────── */
  function buildMachine() {
    var X = D.xmachine; if (!X) return;
    var host = $('.nc-src'); if (!host) throw new Error('source missing');
    store.xmachine = store.xmachine || {}; var S = store.xmachine; S.done = S.done || {};
    var RW = X.rows, N = RW.length;
    function row(k) { return RW.filter(function (r) { return r.k === k; })[0]; }
    function outTxt(r, d) { var v = r.pct * d; return (r.less ? 'less than ' : '') + fmt(v); }
    var g = mk('div', 'nc-g nc-xm');
    g.innerHTML = gameHead(X.kicker, X.title) + '<p class="nc-p">' + esc(X.intro) + '</p>' + job(X.job) +
      '<div class="nc-xm-lab"><div class="nc-xm-cards"></div>' +
        '<div class="nc-xm-box" aria-label="' + esc(X.machineLabel) + '"><div class="nc-xm-name">⚙️ ' + esc(X.machineLabel) + '</div>' +
          '<div class="nc-xm-hop">' + esc(X.slotLabel) + '</div>' +
          '<div class="nc-xm-dials" role="group" aria-label="Dial">' + X.dials.map(function (d) { return '<button type="button" class="nc-xm-d" data-d="' + d + '">×' + d + '</button>'; }).join('') + '</div>' +
          '<button type="button" class="nc-btn nc-xm-run">' + esc(X.runLabel) + '</button>' +
          '<div class="nc-xm-out" aria-live="polite"></div></div></div>' +
      '<div class="nc-fb nc-xm-fb" aria-live="polite"></div>' +
      '<table class="nc-xm-tab"><thead><tr>' + X.tableHead.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        RW.map(function (r) { return '<tr data-k="' + r.k + '"><td>' + r.icon + ' ' + esc(r.name) + '</td><td>' + esc(r.pctTxt) + '</td><td class="nc-xm-cell"></td></tr>'; }).join('') + '</tbody></table>' +
      '<p class="nc-ph-tag">' + esc(X.modelTag) + '</p>' +
      '<div class="nc-xm-ask" hidden><div class="nc-q">' + esc(X.q) + '</div>' + optsH(X.opts, 'nc-xm-o') + '<div class="nc-fb nc-xm-afb" aria-live="polite"></div></div>' +
      wowH(X.wow, 'nc-xm-wow') +
      '<button type="button" class="nc-cup-edit nc-xm-again" hidden>' + esc(X.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(X.credit) + '</p>';
    after(host, g);
    var fb = g.querySelector('.nc-xm-fb'), out = g.querySelector('.nc-xm-out');
    function nDone() { return RW.filter(function (r) { return S.done[r.k]; }).length; }
    function load(k) { if (S.done[k]) return; S.load = k; out.textContent = ''; var r = row(k); fb.textContent = X.loadSay.replace('{n}', r.name).replace('{p}', r.pctTxt); save(); ping(); draw(); }
    function draw() {
      g.querySelector('.nc-xm-cards').innerHTML = RW.map(function (r) {
        var dn = !!S.done[r.k];
        return '<button type="button" class="nc-xm-card' + (S.load === r.k ? ' sel' : '') + (dn ? ' in' : '') + '" data-k="' + r.k + '"' + (dn ? ' disabled' : '') + '><span>' + r.icon + '</span><b>' + esc(r.pctTxt) + '</b><small>' + esc(r.name) + '</small></button>';
      }).join('');
      var r = S.load ? row(S.load) : null;
      var hop = g.querySelector('.nc-xm-hop'); hop.innerHTML = r ? r.icon + ' <b>' + esc(r.pctTxt) + '</b> ' + esc(r.name) : esc(X.slotLabel); hop.classList.toggle('full', !!r);
      $$('.nc-xm-d', g).forEach(function (b) { b.classList.toggle('sel', +b.dataset.d === S.dial); b.setAttribute('aria-pressed', +b.dataset.d === S.dial ? 'true' : 'false'); });
      $$('.nc-xm-tab tr[data-k]', g).forEach(function (tr) { var k = tr.dataset.k, dn = !!S.done[k]; tr.classList.toggle('ok', dn); tr.querySelector('.nc-xm-cell').textContent = dn ? row(k).out : ''; });
      g.querySelector('.nc-xm-ask').hidden = nDone() < N;
      if (S.ans) { lockOpts(g, 'nc-xm-o', X.opts, true); g.querySelector('.nc-xm-afb').innerHTML = '✅ ' + esc(X.win); }
      g.querySelector('.nc-xm-wow').hidden = !S.ans;
      g.querySelector('.nc-xm-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      $$('.nc-xm-card', g).forEach(function (c) {
        if (c.disabled) return;
        c.addEventListener('click', function () { if (c.dataset.dragged) return; load(c.dataset.k); });
        ncDrag(c, '.nc-xm-box', function () { load(c.dataset.k); });
      });
      refresh();
    }
    $$('.nc-xm-d', g).forEach(function (b) { b.addEventListener('click', function () { S.dial = +b.dataset.d; save(); ping(); draw(); }); });
    g.querySelector('.nc-xm-run').addEventListener('click', function () {
      if (!S.load) { shake(g.querySelector('.nc-xm-run')); fb.innerHTML = hint(X.emptySay); return; }
      if (!S.dial) { shake(g.querySelector('.nc-xm-run')); fb.innerHTML = hint(X.noDialSay); return; }
      var r = row(S.load), o = outTxt(r, S.dial);
      out.textContent = X.outSay.replace('{p}', r.pctTxt.replace(/^about /, '')).replace('{d}', S.dial).replace('{o}', o);
      if (S.dial === 1) { ping(true); fb.innerHTML = hint(X.wrong1); return; }
      if (S.dial === 100) { ping(true); fb.innerHTML = hint(X.wrong100.replace('{o}', o)); return; }
      S.done[r.k] = 1; S.load = null; save(); ping();
      fb.innerHTML = esc(X.rightSay.replace('{n}', r.name).replace('{o}', r.out));
      draw();
    });
    wireOpts(g, 'nc-xm-o', X.opts, function () { return !!S.ans; }, '.nc-xm-afb', function () { S.ans = 1; save(); ping(); bind({ xmachine: 1 }); note('⚙️ ' + esc(X.doneNote)); draw(); });
    g.querySelector('.nc-xm-again').addEventListener('click', function () {
      S.done = {}; S.load = null; S.dial = 0; S.ans = 0; save(); fb.innerHTML = ''; out.textContent = ''; g.querySelector('.nc-xm-afb').innerHTML = '';
      lockOpts(g, 'nc-xm-o', X.opts, false); draw();
    });
    EXTRA_LINES.push(function () { return ['--- PART 1: THE ×10 MACHINE ---', S.ans ? X.line : '(not finished yet)']; });
    draw();
  }

  /* ───────────── Part 2: pour 1,000 drops through three filters and watch the count shrink ───────────── */
  function buildFunnel() {
    var F = D.funnel; if (!F) return;
    var body = partBody(2);
    store.funnel = store.funnel || {}; var S = store.funnel; S.order = S.order || [];
    var FL = F.filters, COLS = 40;
    function fil(k) { return FL.filter(function (f) { return f.k === k; })[0]; }
    function count(list) { return F.cats.reduce(function (a, c) { return a + (list.some(function (k) { return c[k]; }) ? 0 : c.v); }, 0); }
    function cTxt(c) { return c >= 999.5 ? '1,000' : c >= 10 ? Math.round(c).toLocaleString('en-US') : c >= 1 ? 'about ' + Math.round(c) : 'about ' + (Math.max(0.1, Math.round(c * 10) / 10)); }
    var g = mk('div', 'nc-g nc-ff');
    g.innerHTML = gameHead(F.kicker, F.title) +
      '<figure class="nc-pb-photo"><img src="' + esc(F.photo.img) + '" alt="' + esc(F.photo.alt) + '" loading="lazy"><figcaption>' + esc(F.photo.cap) + ' <span class="nc-credit">' + esc(F.photo.credit) + '</span></figcaption></figure>' +
      '<p class="nc-p">' + esc(F.intro) + '</p>' + job(F.job) +
      '<div class="nc-ff-lab"><div class="nc-ff-fils"></div>' +
        '<div class="nc-ff-funnel"><div class="nc-ff-start">💧 ' + esc(F.startSay) + '</div>' +
          [0, 1, 2].map(function (i) { return '<div class="nc-ff-slot" data-i="' + i + '"></div><div class="nc-ff-cnt" data-i="' + i + '"></div>'; }).join('') + '</div></div>' +
      '<div class="nc-ff-left" aria-live="polite"></div>' +
      '<div class="nc-ff-dots" aria-hidden="true">' + new Array(1001).join('<i></i>') + '</div>' +
      '<div class="nc-fb nc-ff-fb" aria-live="polite"></div>' +
      '<button type="button" class="nc-cup-edit nc-ff-clear" hidden>' + esc(F.clearLabel) + '</button>' +
      '<p class="nc-ph-tag">' + esc(F.modelTag) + '</p>' +
      '<div class="nc-ff-ask" hidden><div class="nc-q">' + esc(F.q) + '</div>' + optsH(F.opts, 'nc-ff-o') + '<div class="nc-fb nc-ff-afb" aria-live="polite"></div></div>' +
      wowH(F.wow, 'nc-ff-wow') +
      '<button type="button" class="nc-cup-edit nc-ff-again" hidden>' + esc(F.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(F.credit) + '</p>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-ff-fb'), dots = $$('.nc-ff-dots i', g), part = mk('b', 'nc-ff-part'); dots[0].appendChild(part);
    function add(k) {
      if (S.order.length >= 3 || S.order.indexOf(k) > -1) return;
      S.order.push(k); save(); ping();
      fb.textContent = fil(k).icon + ' ' + fil(k).say;
      if (S.order.length === 3) fb.textContent = F.endSay;
      draw();
    }
    function draw() {
      var full = S.order.length === 3, c = count(S.order);
      g.querySelector('.nc-ff-fils').innerHTML = FL.map(function (f) {
        var used = S.order.indexOf(f.k) > -1;
        return '<button type="button" class="nc-ff-f' + (used ? ' in' : '') + '" data-k="' + f.k + '"' + (used ? ' disabled' : '') + '><span>' + f.icon + '</span>' + esc(f.t) + '</button>';
      }).join('');
      $$('.nc-ff-slot', g).forEach(function (s) {
        var i = +s.dataset.i, k = S.order[i], f = k && fil(k);
        s.innerHTML = f ? f.icon + ' ' + esc(f.t) : esc(F.slotEmpty.replace('{i}', i + 1)); s.classList.toggle('full', !!f);
        s.classList.toggle('next', !f && i === S.order.length);
        g.querySelector('.nc-ff-cnt[data-i="' + i + '"]').textContent = f ? '⬇ ' + F.countSay.replace('{c}', cTxt(count(S.order.slice(0, i + 1)))) : '';
      });
      g.querySelector('.nc-ff-left').textContent = F.leftSay.replace('{c}', cTxt(c));
      var whole = Math.floor(c + 1e-9);
      for (var i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i < whole);
      part.style.width = (whole < 1 ? Math.max(8, c * 100) : 0) + '%';
      g.querySelector('.nc-ff-clear').hidden = !S.order.length || full;
      g.querySelector('.nc-ff-ask').hidden = !full;
      if (S.ans) { lockOpts(g, 'nc-ff-o', F.opts, true); g.querySelector('.nc-ff-afb').innerHTML = '✅ ' + esc(F.win); }
      g.querySelector('.nc-ff-wow').hidden = !S.ans;
      g.querySelector('.nc-ff-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      $$('.nc-ff-f', g).forEach(function (b) {
        if (b.disabled) return;
        b.addEventListener('click', function () { if (b.dataset.dragged) return; add(b.dataset.k); });
        ncDrag(b, '.nc-ff-funnel', function () { add(b.dataset.k); });
      });
      refresh();
    }
    g.querySelector('.nc-ff-clear').addEventListener('click', function () { if (S.order.length === 3) return; S.order = []; save(); fb.textContent = ''; draw(); });
    wireOpts(g, 'nc-ff-o', F.opts, function () { return !!S.ans; }, '.nc-ff-afb', function () { S.ans = 1; save(); ping(); bind({ funnel: 1 }); note('🧂 ' + esc(F.doneNote)); draw(); });
    g.querySelector('.nc-ff-again').addEventListener('click', function () {
      S.order = []; S.ans = 0; save(); fb.textContent = ''; g.querySelector('.nc-ff-afb').innerHTML = '';
      lockOpts(g, 'nc-ff-o', F.opts, false); draw();
    });
    EXTRA_LINES.push(function () {
      if (!S.ans) return ['--- PART 2: THE FILTER FUNNEL ---', '(not finished yet)'];
      var o = S.order.map(function (k) { return fil(k).t.toLowerCase(); }).join(', then ');
      var cs = ['1,000'].concat(S.order.map(function (k, i) { return cTxt(count(S.order.slice(0, i + 1))); })).join(' → ');
      return ['--- PART 2: THE FILTER FUNNEL ---', F.line.replace('{o}', o).replace('{c}', cs)];
    });
    draw();
  }

  /* ───────────── Part 3: count a faucet's drips for 10 seconds, then scale up to a year ───────────── */
  function buildDrip() {
    var R = D.drip; if (!R) return;
    var body = partBody(3);
    store.drip = store.drip || {}; var S = store.drip; if (S.step == null) S.step = 0;
    var ST = R.steps, run = null, tick = null, dripT = null, live = 0, t0 = 0;
    function vals() { var v = [S.n || 0]; ST.forEach(function (s, i) { v.push(v[i] * s.x); }); return v; }
    function gals() { return Math.round(vals()[4] / R.perGal); }
    function n0(x) { return Math.round(x).toLocaleString('en-US'); }
    var g = mk('div', 'nc-g nc-dr');
    g.innerHTML = gameHead(R.kicker, R.title) + '<p class="nc-p">' + esc(R.intro) + '</p>' + job(R.job) +
      '<div class="nc-dr-lab"><figure class="nc-dr-photo"><img src="' + esc(R.photo.img) + '" alt="' + esc(R.photo.alt) + '" loading="lazy"><figcaption class="nc-credit">' + esc(R.photo.credit) + '</figcaption></figure>' +
        '<div class="nc-dr-play"><svg class="nc-dr-svg" viewBox="0 0 200 200" role="img" aria-label="A model faucet that drips once a second into a sink.">' +
          '<rect x="20" y="22" width="110" height="26" rx="10" fill="#b8c2cc" stroke="#6b7280" stroke-width="2"/><rect x="104" y="38" width="26" height="34" rx="6" fill="#b8c2cc" stroke="#6b7280" stroke-width="2"/>' +
          '<rect x="60" y="8" width="30" height="14" rx="4" fill="#d0d6dc" stroke="#6b7280" stroke-width="2"/>' +
          '<path d="M 20 176 L 180 176 L 168 196 L 32 196 Z" fill="#dfe8ef" stroke="#6b7280" stroke-width="2"/>' +
          '<path class="nc-dr-drop" d="M117 76 C 112 84 110 88 110 92 A 7 7 0 0 0 124 92 C 124 88 122 84 117 76 Z" fill="#3f86d9"/>' +
          '<ellipse class="nc-dr-splash" cx="117" cy="176" rx="0" ry="0" fill="none" stroke="#3f86d9" stroke-width="2"/></svg>' +
          '<div class="nc-dr-time" aria-live="polite"></div>' +
          '<div class="nc-dr-btns"><button type="button" class="nc-btn nc-dr-start">' + esc(R.startLabel) + '</button><button type="button" class="nc-dr-tap" disabled>' + esc(R.tapLabel) + '</button><button type="button" class="nc-cup-edit nc-dr-re" hidden>' + esc(R.recountLabel) + '</button></div></div></div>' +
      '<div class="nc-fb nc-dr-fb" aria-live="polite"></div>' +
      '<div class="nc-dr-ladder"></div>' +
      '<button type="button" class="nc-btn nc-dr-gal" hidden>' + esc(R.galLabel) + '</button><div class="nc-dr-galsay" aria-live="polite"></div>' +
      '<p class="nc-ph-tag">' + esc(R.modelTag) + '</p>' +
      '<div class="nc-dr-ask" hidden><div class="nc-q">' + esc(R.q) + '</div>' + optsH(R.opts, 'nc-dr-o') + '<div class="nc-fb nc-dr-afb" aria-live="polite"></div></div>' +
      wowH(R.wow, 'nc-dr-wow') +
      '<button type="button" class="nc-cup-edit nc-dr-again" hidden>' + esc(R.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(R.credit) + '</p>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-dr-fb'), drop = g.querySelector('.nc-dr-drop'), splash = g.querySelector('.nc-dr-splash');
    function fall() {   // one drop falls from the spout to the sink
      if (RM) { drop.style.opacity = '1'; setTimeout(function () { drop.style.opacity = '.35'; }, 300); return; }
      drop.classList.remove('go'); void drop.getBBox(); drop.classList.add('go');
      splash.classList.remove('go'); void splash.getBBox(); setTimeout(function () { splash.classList.add('go'); }, 520);
    }
    function idle() { if (dripT) clearInterval(dripT); dripT = setInterval(fall, R.every * 1000); }
    function stopAll() { clearInterval(tick); tick = null; run = null; }
    function draw() {
      var counted = S.n != null && S.n >= R.low && S.n <= R.high, v = vals();
      g.querySelector('.nc-dr-start').hidden = !!run || counted;
      g.querySelector('.nc-dr-tap').disabled = !run;
      g.querySelector('.nc-dr-re').hidden = !!run || !(S.n != null && !counted);
      g.querySelector('.nc-dr-time').textContent = run ? R.timeSay.replace('{s}', Math.max(0, Math.ceil(R.secs - (Date.now() - t0) / 1000))).replace('{n}', live) : (counted ? R.countSay.replace('{n}', S.n) : '');
      var lad = '';
      if (counted) {
        lad = '<div class="nc-dr-row nc-dr-base">' + esc(R.stepSay.replace('{n}', n0(v[0])).replace('{t}', '10 seconds')) + '</div>';
        ST.forEach(function (s, i) {
          if (i > S.step) return;
          var dn = i < S.step;
          lad += '<div class="nc-dr-row' + (dn ? ' ok' : '') + '" data-i="' + i + '"><span class="nc-dr-q">' + esc(s.from) + ' → ' + esc(s.to) + ': ×</span>' +
            s.opts.map(function (o) { return '<button type="button" class="nc-dr-x' + (dn && o === s.x ? ' sel' : '') + '" data-x="' + o + '"' + (dn ? ' disabled' : '') + '>' + o + '</button>'; }).join('') +
            (dn ? '<b class="nc-dr-v">= ' + esc(R.stepSay.replace('{n}', n0(v[i + 1])).replace('{t}', s.to)) + '</b>' : '') + '</div>';
        });
      }
      g.querySelector('.nc-dr-ladder').innerHTML = lad;
      g.querySelector('.nc-dr-gal').hidden = !counted || S.step < ST.length || !!S.gal;
      g.querySelector('.nc-dr-galsay').textContent = S.gal ? R.galSay.replace('{d}', n0(v[4])).replace('{g}', gals().toLocaleString('en-US')).replace('{s}', Math.round(gals() / 20)) : '';
      g.querySelector('.nc-dr-ask').hidden = !S.gal;
      if (S.ans) { lockOpts(g, 'nc-dr-o', R.opts, true); g.querySelector('.nc-dr-afb').innerHTML = '✅ ' + esc(R.win); }
      g.querySelector('.nc-dr-wow').hidden = !S.ans;
      g.querySelector('.nc-dr-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      $$('.nc-dr-x', g).forEach(function (b) {
        if (b.disabled) return;
        b.addEventListener('click', function () {
          var i = +b.closest('.nc-dr-row').dataset.i, s = ST[i];
          if (i !== S.step) return;
          if (+b.dataset.x !== s.x) { shake(b); fb.innerHTML = hint(s.hint); return; }
          S.step = i + 1; save(); ping(); fb.innerHTML = ''; draw();
        });
      });
      refresh();
    }
    function begin() {
      if (run) return; live = 0; S.n = null; S.step = 0; S.gal = 0; t0 = Date.now(); fb.innerHTML = '';
      run = 1; clearInterval(dripT); fall(); dripT = setInterval(fall, R.every * 1000);
      tick = setInterval(function () {
        if (Date.now() - t0 >= R.secs * 1000) {
          stopAll(); S.n = live; save();
          if (live < R.low || live > R.high) { ping(true); fb.innerHTML = hint(R.offSay.replace('{n}', live)); }
          else { ping(); fb.innerHTML = '✅ ' + esc(R.countSay.replace('{n}', live)); }
        }
        draw();
      }, 200);
      draw();
    }
    g.querySelector('.nc-dr-start').addEventListener('click', begin);
    g.querySelector('.nc-dr-re').addEventListener('click', function () { S.n = null; save(); begin(); });
    g.querySelector('.nc-dr-tap').addEventListener('click', function () { if (!run) return; live++; ping(); draw(); });
    g.querySelector('.nc-dr-gal').addEventListener('click', function () { S.gal = 1; save(); ping(); draw(); });
    wireOpts(g, 'nc-dr-o', R.opts, function () { return !!S.ans; }, '.nc-dr-afb', function () { S.ans = 1; save(); ping(); bind({ drip: 1 }); note('💧 ' + esc(R.doneNote)); draw(); });
    g.querySelector('.nc-dr-again').addEventListener('click', function () {
      stopAll(); S.n = null; S.step = 0; S.gal = 0; S.ans = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-dr-afb').innerHTML = '';
      lockOpts(g, 'nc-dr-o', R.opts, false); draw();
    });
    EXTRA_LINES.push(function () {
      if (!S.ans) return ['--- PART 3: COUNT THE DRIPS ---', '(not finished yet)'];
      var v = vals();
      return ['--- PART 3: COUNT THE DRIPS ---', R.line.replace('{n}', S.n).replace('{m}', n0(v[1])).replace('{h}', n0(v[2])).replace('{dd}', n0(v[3])).replace('{y}', n0(v[4])).replace('{g}', gals().toLocaleString('en-US')).replace('{s}', Math.round(gals() / 20))];
    });
    if (S.n != null && (S.n < R.low || S.n > R.high)) S.n = null;
    idle();
    draw();
  }

  /* ───────────── Part 4: build the 1,000-drop bar graph and zoom the axis until the tiny bars show ───────────── */
  function buildAxis() {
    var A = D.axiszoom; if (!A) return;
    var g = partCard(4, A.icon, A.cardTitle, A.cardIntro, 'nc-az');
    store.axiszoom = store.axiszoom || {}; var S = store.axiszoom; S.v = S.v || {}; if (S.z == null) S.z = 0;
    var B = A.bars, Z = A.zooms, W = 600, H = 330, GL = 58, GR = 12, GT = 22, GB = 58, PH = H - GT - GB, slot = (W - GL - GR) / B.length, bw = slot * 0.56, sel = 0;
    var DEC = [0, 0, 1, 2];
    function top() { return 1000 / Z[S.z]; }
    function snap() { return top() / 100; }
    function val(k) { return S.v[k] || 0; }
    function setV(i, v) {
      if (S.ok) return; var t = top(), sp = snap();
      v = Math.max(0, Math.min(t, v)); v = +(Math.round(v / sp) * sp).toFixed(DEC[S.z]);
      S.v[B[i].k] = v; sel = i;
      var b = B[i], rd = g.querySelector('.nc-az-read');
      rd.textContent = (v === 0 && b.goal > 0 && b.goal < sp) ? A.tinySay.replace('{n}', b.name) : A.readSay.replace('{n}', b.name).replace('{v}', fmt(v));
      draw();
    }
    g.innerHTML = gameHead(A.kicker, A.title) + '<p class="nc-p">' + esc(A.intro) + '</p>' + job(A.job) +
      '<div class="nc-az-zooms" role="group" aria-label="Zoom the axis">' + Z.map(function (z, i) { return '<button type="button" class="nc-az-z" data-i="' + i + '">🔍 ×' + z.toLocaleString('en-US') + '</button>'; }).join('') + '</div>' +
      '<div class="nc-az-zsay" aria-live="polite"></div>' +
      '<div class="nc-az-stage"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Your bar graph of Earth\'s water as drops out of 1,000. Drag a bar\'s top to set it."></svg></div>' +
      '<div class="nc-az-read" aria-live="polite"></div>' +
      '<div class="nc-az-ctl">' + B.map(function (b, i) { return '<div class="nc-az-c" data-i="' + i + '"><b><i style="background:' + b.color + '"></i>' + esc(b.short) + '</b><span><button type="button" class="nc-az-b" data-d="-1" aria-label="Lower ' + esc(b.name) + '">−</button><button type="button" class="nc-az-b" data-d="1" aria-label="Raise ' + esc(b.name) + '">+</button></span></div>'; }).join('') + '</div>' +
      '<button type="button" class="nc-btn nc-az-check">' + esc(A.checkLabel) + '</button><div class="nc-fb nc-az-fb" aria-live="polite"></div>' +
      '<div class="nc-az-cmp" hidden><div class="nc-q">' + esc(A.compare.title) + '</div><div class="nc-az-rows"></div></div>' +
      '<p class="nc-ph-tag">' + esc(A.modelTag) + '</p>' +
      '<div class="nc-wow nc-az-twist" hidden><div class="nc-wow-k">' + esc(A.twist.k) + '</div><blockquote class="nc-wow-q">' + esc(A.twist.head) + '</blockquote>' + optsH(A.twist.opts, 'nc-az-t') + '<div class="nc-fb nc-az-tfb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-az-again" hidden>' + esc(A.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(A.credit) + '</p>';
    var svg = g.querySelector('.nc-az-stage svg'), fb = g.querySelector('.nc-az-fb');
    function y(v) { return GT + PH - Math.min(v, top()) / top() * PH; }
    function good(b) { return Math.abs(val(b.k) - b.goal) <= b.goal * 0.06 + 1e-9; }
    function draw() {
      var t = top(), h = '';
      for (var k = 0; k <= 5; k++) { var tv = t / 5 * k, ty = y(tv); h += '<line x1="' + GL + '" x2="' + (W - GR) + '" y1="' + ty.toFixed(1) + '" y2="' + ty.toFixed(1) + '" class="nc-az-grid"/><text x="' + (GL - 6) + '" y="' + (ty + 4).toFixed(1) + '" class="nc-az-tick" text-anchor="end">' + fmt(tv) + '</text>'; }
      h += '<text x="8" y="14" class="nc-az-yl">drops out of 1,000</text>';
      B.forEach(function (b, i) {
        var v = val(b.k), x = GL + i * slot + (slot - bw) / 2, yy = y(v), hh = GT + PH - yy, cx = x + bw / 2;
        h += '<rect x="' + (GL + i * slot).toFixed(1) + '" y="' + GT + '" width="' + slot.toFixed(1) + '" height="' + PH + '" class="nc-az-col' + (i === sel ? ' on' : '') + '"/>';
        if (hh > 0.01) h += '<rect x="' + x.toFixed(1) + '" y="' + yy.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(1.2, hh).toFixed(1) + '" rx="3" fill="' + b.color + '"/>';
        if (v > t) h += '<text x="' + cx.toFixed(1) + '" y="' + (GT - 6) + '" class="nc-az-off" text-anchor="middle">' + esc(A.offTop) + '</text>';
        else if (v > 0) h += '<text x="' + cx.toFixed(1) + '" y="' + (yy - 5).toFixed(1) + '" class="nc-az-val" text-anchor="middle">' + fmt(v) + '</text>';
        h += '<line x1="' + x.toFixed(1) + '" x2="' + (x + bw).toFixed(1) + '" y1="' + Math.min(yy, GT + PH).toFixed(1) + '" y2="' + Math.min(yy, GT + PH).toFixed(1) + '" class="nc-az-handle"/>';
        h += '<text x="' + cx.toFixed(1) + '" y="' + (H - GB + 18) + '" class="nc-az-lab" text-anchor="middle">' + esc(b.short) + '</text>';
        h += '<text x="' + cx.toFixed(1) + '" y="' + (H - GB + 34) + '" class="nc-az-goal' + (S.ok || good(b) && S.tried ? ' ok' : '') + '" text-anchor="middle">' + esc(A.goalSay.replace('{g}', b.goalTxt)) + '</text>';
      });
      h += '<line x1="' + GL + '" x2="' + (W - GR) + '" y1="' + (GT + PH) + '" y2="' + (GT + PH) + '" class="nc-az-axis"/><line x1="' + GL + '" x2="' + GL + '" y1="' + GT + '" y2="' + (GT + PH) + '" class="nc-az-axis"/>';
      svg.innerHTML = h;
      $$('.nc-az-z', g).forEach(function (b) { b.classList.toggle('sel', +b.dataset.i === S.z); b.setAttribute('aria-pressed', +b.dataset.i === S.z ? 'true' : 'false'); });
      g.querySelector('.nc-az-zsay').textContent = A.zoomSay.replace('{t}', fmt(t));
      $$('.nc-az-b', g).forEach(function (b) { b.disabled = !!S.ok; });
      g.querySelector('.nc-az-check').hidden = !!S.ok;
      if (S.ok) fb.innerHTML = esc(A.goodSay);
      g.querySelector('.nc-az-cmp').hidden = !S.ok;
      var K = store.bracket || {};
      g.querySelector('.nc-az-rows').innerHTML = !S.ok ? '' : (K.saved ? '<div>' + esc(A.compare.you.replace('{n}', (K.n || 0).toLocaleString('en-US'))) + '</div><div>' + esc(A.compare.real) + '</div>' : '<div>' + esc(A.compare.notSaved) + '</div>');
      g.querySelector('.nc-az-twist').hidden = !S.ok;
      if (S.ans) { lockOpts(g, 'nc-az-t', A.twist.opts, true); g.querySelector('.nc-az-tfb').innerHTML = '✅ ' + esc(A.twist.win); }
      g.querySelector('.nc-az-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    $$('.nc-az-z', g).forEach(function (b) { b.addEventListener('click', function () { S.z = +b.dataset.i; save(); ping(); g.querySelector('.nc-az-read').textContent = ''; draw(); }); });
    $$('.nc-az-b', g).forEach(function (b) {
      b.addEventListener('click', function () { var i = +b.closest('.nc-az-c').dataset.i; setV(i, val(B[i].k) > top() ? top() : val(B[i].k) + (+b.dataset.d) * snap()); save(); ping(); });
    });
    svg.addEventListener('pointerdown', function (e) {
      if (S.ok || e.button > 0) return; e.preventDefault();
      var r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(B.length - 1, Math.floor(((e.clientX - r.left) * W / r.width - GL) / slot)));
      function at(ev) { var yy = (ev.clientY - r.top) * H / r.height; setV(i, (GT + PH - yy) / PH * top()); }
      at(e);
      function mv(ev) { ev.preventDefault(); at(ev); }
      function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); save(); ping(); }
      document.addEventListener('pointermove', mv, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    g.querySelector('.nc-az-check').addEventListener('click', function () {
      if (S.ok) return; S.tried = 1;
      var bad = B.filter(function (b) { return !good(b); });
      if (bad.length) { ping(true); fb.innerHTML = hint(A.fixSay.replace('{list}', bad.map(function (b) { return b.name.toLowerCase() + ' (' + b.goalTxt + ')'; }).join(', '))); save(); draw(); return; }
      S.ok = 1; S.z = 3; save(); ping();
      try { var K = store.bracket; if (K && K.saved) { K.revealed = 1; save(); } document.dispatchEvent(new Event('nc:axis')); } catch (er) {}
      draw();
    });
    wireOpts(g, 'nc-az-t', A.twist.opts, function () { return !!S.ans; }, '.nc-az-tfb', function () { S.ans = 1; save(); ping(); bind({ axiszoom: 1 }); note('📊 ' + esc(A.doneNote)); draw(); });
    g.querySelector('.nc-az-again').addEventListener('click', function () {
      S.v = {}; S.z = 0; S.ok = 0; S.ans = 0; S.tried = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-az-tfb').innerHTML = ''; g.querySelector('.nc-az-read').textContent = '';
      lockOpts(g, 'nc-az-t', A.twist.opts, false); draw();
    });
    EXTRA_LINES.push(function () { return ['--- PART 4: ZOOM THE AXIS ---', S.ans ? A.line : '(not finished yet)']; });
    EXTRA_LINES.push(function () { var pa = $('#parta-1'), v = pa && pa.value.trim(); return [(D.partA && D.partA.head) || '--- PART A: MY BAR GRAPH ---', v || '(not yet answered)']; });
    draw();
  }

  var L = window.NC_LESSON = window.NC_LESSON || [];
  [['bracket', buildBracket], ['xmachine', buildMachine], ['funnel', buildFunnel], ['drip', buildDrip], ['axiszoom', buildAxis]].forEach(function (m) {
    L.push({ key: m[0], build: function (NC) { use(NC); m[1](); } });
  });
})();
