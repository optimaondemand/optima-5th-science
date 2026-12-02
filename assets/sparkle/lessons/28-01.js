/* Notebook Chain · 28.01 games (James Cook, A Voyage Towards the South Pole, 1777, vol. 1 pp. 37-38: fresh water from icebergs).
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
  function fmtG(g) { return g === 0 ? '0.0' : (g < 1 ? g.toFixed(1) : String(Math.round(g))); }

  /* ───────────── Warm-Up: share out 100 drops among four real places (predict) ───────────── */
  function buildDrops() {
    var P = D.drops; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.drops = store.drops || {}; var S = store.drops; S.n = S.n || {};
    var g = mk('div', 'nc-g nc-wd');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-wd-left" aria-live="polite"></div>' +
      '<div class="nc-wd-cups">' + P.cups.map(function (c) {
        return '<div class="nc-wd-cup" data-k="' + c.k + '"><img src="' + esc(c.img) + '" alt="' + esc(c.alt) + '" draggable="false"><b>' + esc(c.name) + '</b>' +
          '<div class="nc-wd-n" aria-live="polite"></div><div class="nc-wd-bar"><i></i></div>' +
          '<div class="nc-wd-btns"><button type="button" class="nc-wd-b" data-d="-10" aria-label="Take 10 drops from ' + esc(c.name) + '">−10</button><button type="button" class="nc-wd-b" data-d="-1" aria-label="Take 1 drop from ' + esc(c.name) + '">−1</button><button type="button" class="nc-wd-b" data-d="1" aria-label="Add 1 drop to ' + esc(c.name) + '">+1</button><button type="button" class="nc-wd-b" data-d="10" aria-label="Add 10 drops to ' + esc(c.name) + '">+10</button></div>' +
          '<div class="nc-wd-real" hidden></div></div>';
      }).join('') + '</div>' +
      '<div class="nc-wd-truth" hidden><p class="nc-p nc-wd-verdict"></p></div>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>' +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-wd-save">' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-wd-edit" hidden>' + esc(P.editLabel) + '</button><button type="button" class="nc-cup-edit nc-wd-clear">' + esc(P.clearLabel) + '</button><div class="nc-fb nc-wd-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    function used() { return P.cups.reduce(function (a, c) { return a + (S.n[c.k] || 0); }, 0); }
    function left() { return P.total - used(); }
    setPredLine(function () {
      var h = '--- WARM-UP: SHARE OUT 100 DROPS ---';
      if (!S.saved) return [h, '(not saved yet)'];
      return [h, P.lineSaved + ' ' + P.cups.map(function (c) { return c.name + ' ' + (S.n[c.k] || 0); }).join(', ') + '.'];
    });
    function draw() {
      var saved = !!S.saved, l = left();
      g.querySelector('.nc-wd-left').textContent = l ? P.leftSay.replace('{n}', l) : P.fullSay;
      $$('.nc-wd-cup', g).forEach(function (el) {
        var c = P.cups.filter(function (x) { return x.k === el.dataset.k; })[0], n = S.n[c.k] || 0;
        el.querySelector('.nc-wd-n').textContent = (S.revealed ? P.youSay.replace('{n}', n) : n + (n === 1 ? ' drop' : ' drops'));
        el.querySelector('.nc-wd-bar i').style.width = n + '%';
        $$('.nc-wd-b', el).forEach(function (b) { var d = +b.dataset.d; b.disabled = saved || (d < 0 ? n <= 0 : l <= 0); });
        var r = el.querySelector('.nc-wd-real'); r.hidden = !S.revealed; r.textContent = P.realSay.replace('{r}', c.realTxt);
      });
      var sv = g.querySelector('.nc-wd-save'); sv.hidden = saved; sv.disabled = l !== 0;
      g.querySelector('.nc-wd-clear').hidden = saved || !used();
      g.querySelector('.nc-wd-edit').hidden = !saved || !!S.revealed;
      g.querySelector('.nc-wd-sfb').innerHTML = saved ? '✅ ' + esc(S.revealed ? P.lockedNote : P.savedNote) : (l ? esc(P.needSay) : '');
      g.querySelector('.nc-wd-truth').hidden = !S.revealed;
      if (S.revealed) {
        var best = P.cups.slice().sort(function (a, b) { return Math.abs((S.n[a.k] || 0) - a.real) - Math.abs((S.n[b.k] || 0) - b.real); })[0];
        g.querySelector('.nc-wd-verdict').textContent = P.truthSay.replace('{p}', best.name);
      }
      g.classList.toggle('nc-done', saved); g.classList.toggle('nc-wd-locked', saved);
      refresh();
    }
    $$('.nc-wd-b', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.saved) return; var k = b.closest('.nc-wd-cup').dataset.k, d = +b.dataset.d, n = S.n[k] || 0;
        var nn = Math.max(0, Math.min(n + left(), n + d)); if (nn === n) { ping(true); return; }
        S.n[k] = nn; save(); ping(); draw();
      });
    });
    g.querySelector('.nc-wd-clear').addEventListener('click', function () { if (S.saved) return; S.n = {}; save(); draw(); });
    g.querySelector('.nc-wd-save').addEventListener('click', function () { if (S.saved || left()) return; S.saved = 1; save(); ping(); bind({ drops: 1 }); note('💧 ' + esc(P.savedNote)); draw(); });
    g.querySelector('.nc-wd-edit').addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:drops', function () { S.revealed = 1; save(); draw(); });
    draw();
  }

  /* ───────────── Part 1: dip a salt meter into real waters, then call each fresh or too salty ───────────── */
  function buildProbe() {
    var Q = D.saltprobe; if (!Q) return;
    var host = $('.nc-src'); if (!host) throw new Error('source missing');
    store.saltprobe = store.saltprobe || {}; var S = store.saltprobe; S.dip = S.dip || {}; S.pick = S.pick || {};
    var W = Q.waters, N = W.length, cur = null;
    function pos(gm) { return Math.sqrt(Math.max(0, gm) / Q.max); }
    var ticks = [0, 1, 10, 20, 40];
    var g = mk('div', 'nc-g nc-pb');
    g.innerHTML = gameHead(Q.kicker, Q.title) +
      '<figure class="nc-pb-photo"><img src="' + esc(Q.photo.img) + '" alt="' + esc(Q.photo.alt) + '" loading="lazy"><figcaption>' + esc(Q.photo.cap) + ' <span class="nc-credit">' + esc(Q.photo.credit) + '</span></figcaption></figure>' +
      '<p class="nc-p">' + esc(Q.intro) + '</p>' + job(Q.job) +
      '<div class="nc-pb-lab">' +
        '<div class="nc-pb-meter" role="img" aria-label="Salt meter"><div class="nc-pb-scale">' +
          ticks.map(function (t) { return '<span style="bottom:' + (pos(t) * 100).toFixed(1) + '%">' + t + ' g</span>'; }).join('') +
          '<i class="nc-pb-limit" style="bottom:' + (pos(Q.limit) * 100).toFixed(1) + '%"><em>' + esc(Q.limitLabel) + '</em></i>' +
          '<b class="nc-pb-fill"></b></div>' +
          '<button type="button" class="nc-pb-tip" aria-label="Salt meter tip: drag it onto a photo, or tap a photo">🧪<small>drag me</small></button></div>' +
        '<div class="nc-pb-cards">' + W.map(function (w) {
          return '<div class="nc-pb-card" data-k="' + w.k + '"><button type="button" class="nc-pb-dip" aria-label="Dip the meter in: ' + esc(w.name) + '"><img src="' + esc(w.img) + '" alt="" draggable="false"><span>' + esc(w.name) + '</span></button>' +
            '<div class="nc-pb-read"></div><div class="nc-pb-picks"><button type="button" class="nc-pb-p" data-v="fresh">' + esc(Q.pickFresh) + '</button><button type="button" class="nc-pb-p" data-v="salty">' + esc(Q.pickSalty) + '</button></div></div>';
        }).join('') + '</div>' +
      '</div>' +
      '<div class="nc-pb-now" aria-live="polite"></div>' +
      '<div class="nc-fb nc-pb-fb" aria-live="polite"></div>' +
      '<div class="nc-pb-count"></div>' +
      '<p class="nc-ph-tag">' + esc(Q.modelTag) + '</p>' +
      '<div class="nc-pb-ask" hidden><div class="nc-q">' + esc(Q.q) + '</div>' + optsH(Q.opts, 'nc-pb-o') + '<div class="nc-fb nc-pb-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-pb-wow" hidden><div class="nc-wow-k">' + esc(Q.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(Q.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(Q.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-pb-again" hidden>' + esc(Q.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Q.credit) + '</p>';
    after(host, g);
    var fb = g.querySelector('.nc-pb-fb');
    function W_(k) { return W.filter(function (w) { return w.k === k; })[0]; }
    function nOk() { return W.filter(function (w) { return S.pick[w.k]; }).length; }
    function dip(k) {
      var w = W_(k); if (!w) return; cur = k;
      if (!S.dip[k]) { S.dip[k] = 1; save(); }
      ping(); fb.innerHTML = ''; draw();
    }
    function draw() {
      var w = cur ? W_(cur) : null;
      g.querySelector('.nc-pb-fill').style.height = (w ? pos(w.g) * 100 : 0).toFixed(1) + '%';
      g.querySelector('.nc-pb-fill').classList.toggle('salty', !!w && w.g >= Q.limit);
      g.querySelector('.nc-pb-now').textContent = w ? Q.readSay.replace('{n}', w.name).replace('{g}', fmtG(w.g)) : '';
      $$('.nc-pb-card', g).forEach(function (el) {
        var k = el.dataset.k, x = W_(k), dp = !!S.dip[k], pk = S.pick[k];
        el.classList.toggle('dipped', dp); el.classList.toggle('cur', cur === k); el.classList.toggle('ok', !!pk);
        el.querySelector('.nc-pb-read').textContent = dp ? fmtG(x.g) + ' g/L' : '';
        $$('.nc-pb-p', el).forEach(function (b) { b.disabled = !!pk; b.classList.toggle('sel', pk === b.dataset.v); });
      });
      g.querySelector('.nc-pb-count').textContent = Q.countSay.replace('{n}', Object.keys(S.dip).length);
      g.querySelector('.nc-pb-ask').hidden = nOk() < N;
      if (S.ans) { lockOpts(g, 'nc-pb-o', Q.opts, true); g.querySelector('.nc-pb-afb').innerHTML = '✅ ' + esc(Q.win); }
      g.querySelector('.nc-pb-wow').hidden = !S.ans;
      g.querySelector('.nc-pb-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    $$('.nc-pb-dip', g).forEach(function (b) { b.addEventListener('click', function () { dip(b.closest('.nc-pb-card').dataset.k); }); });
    var tip = g.querySelector('.nc-pb-tip');
    ncDrag(tip, '.nc-pb-card', function (t) { dip(t.dataset.k); });
    tip.addEventListener('click', function () { if (tip.dataset.dragged) return; g.querySelector('.nc-pb-now').textContent = Q.job[0]; });
    $$('.nc-pb-p', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.closest('.nc-pb-card').dataset.k, w = W_(k);
        if (S.pick[k]) return;
        if (!S.dip[k]) { shake(b); fb.innerHTML = hint(Q.dipFirst); return; }
        var fresh = b.dataset.v === 'fresh';
        if (fresh !== w.fresh) { shake(b); fb.innerHTML = hint((fresh ? Q.wrongFresh : Q.wrongSalty).replace('{g}', fmtG(w.g))); return; }
        S.pick[k] = b.dataset.v; cur = k; save(); ping(); fb.innerHTML = '✅ ' + esc(w.say); draw();
      });
    });
    wireOpts(g, 'nc-pb-o', Q.opts, function () { return !!S.ans; }, '.nc-pb-afb', function () { S.ans = 1; save(); ping(); bind({ saltprobe: 1 }); note('🧪 ' + esc(Q.doneNote)); draw(); });
    g.querySelector('.nc-pb-again').addEventListener('click', function () {
      S.dip = {}; S.pick = {}; S.ans = 0; cur = null; save(); fb.innerHTML = ''; g.querySelector('.nc-pb-afb').innerHTML = '';
      lockOpts(g, 'nc-pb-o', Q.opts, false); draw();
    });
    EXTRA_LINES.push(function () { return ['--- PART 1: DIP THE SALT METER ---', S.ans ? Q.line : '(not finished yet)']; });
    draw();
  }

  /* ───────────── Part 2: drill a well down a model slice of Florida to the aquifer ───────────── */
  function buildAquifer() {
    var A = D.aquifer; if (!A) return;
    var body = partBody(2);
    store.aquifer = store.aquifer || {}; var S = store.aquifer; if (S.d == null) S.d = 0; S.tried = S.tried || {};
    var Y0 = 70, Y1 = 410, X0 = 20, X1 = 470, WX = 200, PX = 1 * (Y1 - Y0) / A.maxFt, rise = 0, raf = 0;
    function y(ft) { return Y0 + ft * PX; }
    var g = mk('div', 'nc-g nc-aq');
    var lay = A.layers.map(function (L, i) {
      var h = '<rect x="' + X0 + '" y="' + y(L.top).toFixed(1) + '" width="' + (X1 - X0) + '" height="' + ((L.bot - L.top) * PX).toFixed(1) + '" fill="' + L.color + '"/>';
      var k, s = '';
      if (L.k === 'sand') for (k = 0; k < 90; k++) s += '<circle cx="' + (X0 + (k * 53.3) % (X1 - X0)).toFixed(1) + '" cy="' + (y(L.top) + 4 + (k * 17.7) % ((L.bot - L.top) * PX - 8)).toFixed(1) + '" r="1.6" fill="#b89a5e"/>';
      if (L.k === 'clay') for (k = 1; k < 7; k++) s += '<path d="M ' + X0 + ' ' + (y(L.top) + k * 12).toFixed(1) + ' q 40 -4 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 50 0" stroke="#7d6c5e" stroke-width="1.4" fill="none"/>';
      if (L.k === 'lime') for (k = 0; k < 60; k++) s += '<ellipse cx="' + (X0 + 10 + (k * 71.7) % (X1 - X0 - 20)).toFixed(1) + '" cy="' + (y(L.top) + 10 + (k * 29.3) % ((L.bot - L.top) * PX - 20)).toFixed(1) + '" rx="' + (3 + k % 4 * 2) + '" ry="' + (2 + k % 3) + '" class="nc-aq-hole"/>';
      return h + s + '<text x="' + (X1 + 8) + '" y="' + (y((L.top + L.bot) / 2) + 4).toFixed(1) + '" class="nc-aq-lab">' + esc(L.name.split(':')[0]) + '</text>';
    }).join('');
    g.innerHTML = gameHead(A.kicker, A.title) + '<p class="nc-p">' + esc(A.intro) + '</p>' + job(A.job) +
      '<div class="nc-aq-stage"><svg viewBox="0 0 600 420" role="img" aria-label="A model slice of the ground in north Florida: sand on top, then clay, then limestone, with a drill going down.">' +
        '<rect width="600" height="420" rx="14" fill="#dff0fb"/><rect x="' + X0 + '" y="' + (Y0 - 8) + '" width="' + (X1 - X0) + '" height="8" fill="#6cab4f"/>' + lay +
        '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + y(A.waterTable).toFixed(1) + '" y2="' + y(A.waterTable).toFixed(1) + '" class="nc-aq-wt"/><text x="' + (X0 + 6) + '" y="' + (y(A.waterTable) - 4).toFixed(1) + '" class="nc-aq-wtl">water table</text>' +
        '<g class="nc-aq-rig"><rect x="' + (WX - 22) + '" y="' + (Y0 - 52) + '" width="44" height="10" rx="2" fill="#6b7280"/><path d="M ' + (WX - 18) + ' ' + (Y0 - 42) + ' L ' + WX + ' ' + (Y0 - 66) + ' L ' + (WX + 18) + ' ' + (Y0 - 42) + '" stroke="#4b5563" stroke-width="3" fill="none"/></g>' +
        '<rect class="nc-aq-pipe" x="' + (WX - 6) + '" y="' + (Y0 - 42) + '" width="12" height="0"/><rect class="nc-aq-water" x="' + (WX - 4) + '" width="8" y="0" height="0"/><path class="nc-aq-bit" d=""/>' +
        '<g class="nc-aq-ft"></g></svg></div>' +
      '<div class="nc-aq-ctl"><input type="range" class="nc-aq-range" min="0" max="' + A.maxFt + '" step="1" value="0" aria-label="Drill depth in feet"><button type="button" class="nc-cup-edit nc-aq-up">' + esc(A.upLabel) + '</button><button type="button" class="nc-cup-edit nc-aq-down">' + esc(A.drillLabel) + '</button><button type="button" class="nc-btn nc-aq-pump">' + esc(A.pumpLabel) + '</button></div>' +
      '<div class="nc-aq-read" aria-live="polite"></div>' +
      '<div class="nc-fb nc-aq-fb" aria-live="polite"></div>' +
      '<p class="nc-ph-tag">' + esc(A.modelTag) + '</p>' +
      '<div class="nc-aq-ask" hidden><div class="nc-q">' + esc(A.q) + '</div>' + optsH(A.opts, 'nc-aq-o') + '<div class="nc-fb nc-aq-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-aq-wow" hidden><div class="nc-wow-k">' + esc(A.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(A.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(A.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-aq-again" hidden>' + esc(A.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(A.credit) + '</p>';
    body.appendChild(g);
    var svg = g.querySelector('.nc-aq-stage svg'), range = g.querySelector('.nc-aq-range'), fb = g.querySelector('.nc-aq-fb');
    function layerAt(ft) { return A.layers.filter(function (L) { return ft >= L.top && ft < L.bot; })[0] || A.layers[A.layers.length - 1]; }
    function setD(ft) { if (S.ok) return; S.d = Math.max(0, Math.min(A.maxFt, Math.round(ft))); fb.innerHTML = ''; draw(); }
    function draw() {
      var d = S.d, L = layerAt(d);
      svg.querySelector('.nc-aq-pipe').setAttribute('height', (d * PX + 42).toFixed(1));
      var by = y(d);
      svg.querySelector('.nc-aq-bit').setAttribute('d', 'M ' + (WX - 7) + ' ' + by.toFixed(1) + ' L ' + WX + ' ' + (by + 9).toFixed(1) + ' L ' + (WX + 7) + ' ' + by.toFixed(1) + ' Z');
      var wr = S.ok ? (RM ? 1 : rise) : 0, top = y(A.layers[A.layers.length - 1].top), wy = top - (top - y(A.riseTo)) * wr;
      var wat = svg.querySelector('.nc-aq-water'); wat.setAttribute('y', (S.ok ? wy : by).toFixed(1)); wat.setAttribute('height', S.ok ? (by - wy).toFixed(1) : 0);
      var ft = ''; [0, 50, 100, 150, 200, 250, 300].forEach(function (f) { ft += '<text x="' + (X0 + 4) + '" y="' + (y(f) + (f ? 4 : 14)).toFixed(1) + '" class="nc-aq-tick">' + f + ' ft</text>'; });
      svg.querySelector('.nc-aq-ft').innerHTML = ft;
      range.value = d; range.disabled = !!S.ok;
      g.querySelector('.nc-aq-read').textContent = A.depthSay.replace('{d}', d).replace('{l}', d < A.waterTable && L.k === 'sand' ? L.name + ' (dry)' : L.name);
      ['.nc-aq-up', '.nc-aq-down', '.nc-aq-pump'].forEach(function (s) { g.querySelector(s).disabled = !!S.ok; });
      if (S.ok) fb.innerHTML = '✅ ' + esc(layerAt(S.d).pump) + ' ' + esc(A.riseSay.replace('{r}', A.riseTo));
      g.querySelector('.nc-aq-ask').hidden = !S.ok;
      if (S.ans) { lockOpts(g, 'nc-aq-o', A.opts, true); g.querySelector('.nc-aq-afb').innerHTML = '✅ ' + esc(A.win); }
      g.querySelector('.nc-aq-wow').hidden = !S.ans;
      g.querySelector('.nc-aq-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    range.addEventListener('input', function () { setD(+range.value); });
    g.querySelector('.nc-aq-down').addEventListener('click', function () { setD(S.d + 10); save(); });
    g.querySelector('.nc-aq-up').addEventListener('click', function () { setD(S.d - 10); save(); });
    svg.addEventListener('pointerdown', function (e) {
      if (S.ok || e.button > 0) return; e.preventDefault();
      function at(ev) { var r = svg.getBoundingClientRect(), yy = (ev.clientY - r.top) * 420 / r.height; setD((yy - Y0) / PX); }
      at(e);
      function mv(ev) { at(ev); }
      function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); save(); }
      document.addEventListener('pointermove', mv, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    g.querySelector('.nc-aq-pump').addEventListener('click', function () {
      if (S.ok) return; var L = layerAt(S.d);
      if (S.d < A.waterTable) { ping(true); fb.innerHTML = hint('Only dry sand so far. Drill deeper.'); return; }
      S.tried[L.k] = 1;
      if (!L.ok) { ping(true); fb.innerHTML = hint(L.pump + ' Keep drilling.'); save(); return; }
      S.ok = 1; save(); ping(); rise = 0;
      if (!RM) { var t0 = 0; var step = function (ts) { if (!t0) t0 = ts; rise = Math.min(1, (ts - t0) / 1600); draw(); if (rise < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
      draw();
    });
    wireOpts(g, 'nc-aq-o', A.opts, function () { return !!S.ans; }, '.nc-aq-afb', function () { S.ans = 1; save(); ping(); bind({ aquifer: 1 }); note('💧 ' + esc(A.doneNote)); draw(); });
    g.querySelector('.nc-aq-again').addEventListener('click', function () {
      cancelAnimationFrame(raf); S.d = 0; S.ok = 0; S.ans = 0; S.tried = {}; rise = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-aq-afb').innerHTML = '';
      lockOpts(g, 'nc-aq-o', A.opts, false); draw();
    });
    rise = S.ok ? 1 : 0;
    EXTRA_LINES.push(function () { return ['--- PART 2: DRILL A FLORIDA WELL ---', S.ans ? A.line : '(not finished yet)']; });
    draw();
  }

  /* ───────────── Part 3: fill a day's water tank, then switch on the savers ───────────── */
  function buildUse() {
    var U = D.wateruse; if (!U) return;
    var body = partBody(3);
    store.wateruse = store.wateruse || {}; var S = store.wateruse; S.in = S.in || {};
    var L = U.uses, N = L.length;
    function gal(u) { return S.saver ? u.saver : u.gal; }
    function total(sv) { return L.reduce(function (a, u) { return a + (S.in[u.k] ? (sv ? u.saver : u.gal) : 0); }, 0); }
    function f1(x) { return (Math.round(x * 10) / 10).toString(); }
    var g = mk('div', 'nc-g nc-wu');
    g.innerHTML = gameHead(U.kicker, U.title) + '<p class="nc-p">' + esc(U.intro) + '</p>' + job(U.job) +
      '<div class="nc-wu-guess"><div class="nc-q">' + esc(U.guessQ) + '</div><div class="nc-opts">' + L.map(function (u, i) { return '<button type="button" class="nc-opt nc-wu-g" data-i="' + i + '">' + u.icon + ' ' + esc(u.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-wu-gfb" aria-live="polite"></div></div>' +
      '<div class="nc-wu-play" hidden><div class="nc-wu-row"><div class="nc-wu-uses"></div>' +
        '<div class="nc-wu-tank" role="img" aria-label="Water tank"><div class="nc-wu-water"></div><i class="nc-wu-avg"><em>82 gal</em></i><span class="nc-wu-t100">100 gal</span><span class="nc-wu-t0">0</span></div></div>' +
        '<div class="nc-wu-total" aria-live="polite"></div><div class="nc-wu-avgsay">' + esc(U.avgSay) + '</div>' +
        '<div class="nc-fb nc-wu-fb" aria-live="polite"></div>' +
        '<button type="button" class="nc-btn nc-wu-saver" hidden>' + esc(U.saverLabel) + '</button>' +
        '<p class="nc-ph-tag">' + esc(U.modelTag) + '</p></div>' +
      '<div class="nc-wu-ask" hidden><div class="nc-q">' + esc(U.q) + '</div>' + optsH(U.opts, 'nc-wu-o') + '<div class="nc-fb nc-wu-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-wu-wow" hidden><div class="nc-wow-k">' + esc(U.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(U.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(U.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-wu-again" hidden>' + esc(U.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(U.credit) + '</p>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-wu-fb');
    function nIn() { return L.filter(function (u) { return S.in[u.k]; }).length; }
    function gName() { var u = L.filter(function (x) { return x.k === S.g; })[0]; return u ? u.t.toLowerCase() : ''; }
    function addUse(k) { if (S.in[k] || S.saver) return; S.in[k] = 1; save(); ping(); var u = L.filter(function (x) { return x.k === k; })[0]; fb.textContent = u.icon + ' ' + u.t + ': ' + f1(u.gal) + ' gallons (' + u.how + ')'; if (nIn() === N) fb.textContent = U.biggestSay.replace('{p}', gName()); draw(); }
    function draw() {
      var going = !!S.g, all = nIn() === N;
      g.querySelector('.nc-wu-play').hidden = !going;
      $$('.nc-wu-g', g).forEach(function (x) { x.disabled = going; x.classList.toggle('sel', going && L[+x.dataset.i].k === S.g); });
      g.querySelector('.nc-wu-gfb').innerHTML = going ? '📌 ' + esc(U.pickedSay.replace('{p}', gName())) : '';
      g.querySelector('.nc-wu-uses').innerHTML = L.map(function (u) {
        var on = !!S.in[u.k];
        return '<button type="button" class="nc-wu-u' + (on ? ' in' : '') + '" data-k="' + u.k + '"' + (on ? ' disabled' : '') + '><span class="nc-wu-ic">' + u.icon + '</span><span class="nc-wu-tx">' + esc(S.saver && u.saverT ? u.saverT : u.t) + '</span><b>' + (on ? f1(gal(u)) + ' gal' : '?') + '</b></button>';
      }).join('');
      var t = total(!!S.saver), pct = Math.min(100, t / U.tankMax * 100);
      g.querySelector('.nc-wu-water').style.height = pct.toFixed(1) + '%';
      g.querySelector('.nc-wu-avg').style.bottom = (U.avg / U.tankMax * 100) + '%';
      g.querySelector('.nc-wu-total').textContent = S.saver ? U.savedSay.replace('{g}', f1(total(true))).replace('{s}', f1(total(false) - total(true))) : U.totalSay.replace('{g}', f1(t));
      g.querySelector('.nc-wu-saver').hidden = !all || !!S.saver;
      g.querySelector('.nc-wu-ask').hidden = !S.saver;
      if (S.ans) { lockOpts(g, 'nc-wu-o', U.opts, true); g.querySelector('.nc-wu-afb').innerHTML = '✅ ' + esc(U.win); }
      g.querySelector('.nc-wu-wow').hidden = !S.ans;
      g.querySelector('.nc-wu-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      $$('.nc-wu-u', g).forEach(function (b) {
        if (b.disabled) return;
        b.addEventListener('click', function () { if (b.dataset.dragged) return; addUse(b.dataset.k); });
        ncDrag(b, '.nc-wu-tank', function () { addUse(b.dataset.k); });
      });
      refresh();
    }
    $$('.nc-wu-g', g).forEach(function (x) { x.addEventListener('click', function () { if (S.g) return; S.g = L[+x.dataset.i].k; save(); ping(); draw(); }); });
    g.querySelector('.nc-wu-saver').addEventListener('click', function () { S.saver = 1; save(); ping(); fb.textContent = ''; draw(); });
    wireOpts(g, 'nc-wu-o', U.opts, function () { return !!S.ans; }, '.nc-wu-afb', function () { S.ans = 1; save(); ping(); bind({ wateruse: 1 }); note('🚿 ' + esc(U.doneNote)); draw(); });
    g.querySelector('.nc-wu-again').addEventListener('click', function () {
      S.in = {}; S.saver = 0; S.ans = 0; save(); fb.textContent = ''; g.querySelector('.nc-wu-afb').innerHTML = '';
      lockOpts(g, 'nc-wu-o', U.opts, false); draw();
    });
    EXTRA_LINES.push(function () { return ['--- PART 3: A DAY OF WATER ---', S.ans ? U.line.replace('{g}', f1(total(false))).replace('{s}', f1(total(true))) + (S.g ? ' My guess for the biggest use was ' + gName() + '.' : '') : '(not finished yet)']; });
    draw();
  }

  /* ───────────── Part 4: the 100-bean model, then zoom into the last bean twice ───────────── */
  function buildBeans() {
    var B = D.beanzoom; if (!B) return;
    var g = partCard(4, B.icon, B.cardTitle, B.cardIntro, 'nc-bz');
    store.beanzoom = store.beanzoom || {}; var S = store.beanzoom; S.c = S.c || {};
    function grid(parts, seed) {   // spread small parts through a 10 x 10 grid at fixed spots
      var cells = [], fixed = { 0: [73], 1: [18, 73], 2: [] }, i;
      parts.forEach(function (p) { for (i = 0; i < p.n; i++) cells.push(p); });
      var big = parts[0], small = cells.filter(function (c) { return c !== big; }), out = [];
      for (i = 0; i < 100; i++) out.push(big);
      var spots = seed === 1 ? [73, 18] : [57, 12, 33, 88, 24, 66, 91, 45, 79, 5, 38, 61, 97, 14, 52, 70, 29, 84, 9, 47, 93];
      var si = 0;
      small.forEach(function (c) { var s = spots[si++ % spots.length]; while (out[s] !== big) s = (s + 7) % 100; out[s] = c; });
      return out;
    }
    var Z1 = grid(B.zoom1.parts.slice().sort(function (a, b) { return b.n - a.n; }), 1), Z2 = grid(B.zoom2.parts.slice().sort(function (a, b) { return b.n - a.n; }), 2);
    g.innerHTML = gameHead(B.kicker, B.title) + '<p class="nc-p">' + esc(B.intro) + '</p>' + job(B.job) +
      '<div class="nc-bz-pile" aria-live="polite"></div>' +
      '<div class="nc-bz-cups">' + B.cups.map(function (c) { return '<div class="nc-bz-cup" data-k="' + c.k + '"><b>' + esc(c.name) + '</b><div class="nc-bz-beans"></div><div class="nc-bz-n"></div><div class="nc-bz-btns"><button type="button" class="nc-bz-b" data-d="-1">−1</button><button type="button" class="nc-bz-b" data-d="1">+1</button><button type="button" class="nc-bz-b" data-d="10">+10</button></div></div>'; }).join('') + '</div>' +
      '<button type="button" class="nc-btn nc-bz-z1go">🔍 Zoom into the last bean</button><div class="nc-fb nc-bz-fb" aria-live="polite"></div>' +
      '<div class="nc-bz-z1" hidden><div class="nc-bz-zt">' + esc(B.zoom1.title) + '</div><div class="nc-bz-grid g1"></div><div class="nc-bz-key k1"></div><div class="nc-fb nc-bz-z1fb" aria-live="polite"></div></div>' +
      '<div class="nc-bz-z2" hidden><div class="nc-bz-zt">' + esc(B.zoom2.title) + '</div><p class="nc-p">' + esc(B.zoom2.q) + '</p><div class="nc-bz-grid g2"></div><div class="nc-bz-key k2"></div><div class="nc-fb nc-bz-z2fb" aria-live="polite"></div></div>' +
      '<div class="nc-bz-cmp" hidden><div class="nc-q">' + esc(B.compare.title) + '</div><div class="nc-bz-rows"></div></div>' +
      '<p class="nc-ph-tag">' + esc(B.modelTag) + '</p>' +
      '<div class="nc-wow nc-bz-twist" hidden><div class="nc-wow-k">' + esc(B.twist.k) + '</div><blockquote class="nc-wow-q">' + esc(B.twist.head) + '</blockquote>' + optsH(B.twist.opts, 'nc-bz-t') + '<div class="nc-fb nc-bz-tfb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-bz-again" hidden>' + esc(B.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(B.credit) + '</p>';
    var fb = g.querySelector('.nc-bz-fb');
    function used() { return B.cups.reduce(function (a, c) { return a + (S.c[c.k] || 0); }, 0); }
    function right() { return B.cups.every(function (c) { return (S.c[c.k] || 0) === c.need; }); }
    function keyH(parts) { return parts.map(function (p) { return '<span><i style="background:' + p.color + '"></i>' + esc(p.name) + ' · ' + p.n + '</span>'; }).join(''); }
    function draw() {
      var locked = !!S.z1;
      g.querySelector('.nc-bz-pile').textContent = '🫘 ' + B.fillSay.replace('{n}', 100 - used());
      $$('.nc-bz-cup', g).forEach(function (el) {
        var n = S.c[el.dataset.k] || 0;
        el.querySelector('.nc-bz-n').textContent = n + (n === 1 ? ' bean' : ' beans');
        el.querySelector('.nc-bz-beans').innerHTML = new Array(Math.min(n, 100) + 1).join('<i></i>');
        $$('.nc-bz-b', el).forEach(function (b) { var d = +b.dataset.d; b.disabled = locked || (d < 0 ? n <= 0 : used() + d > 100); });
      });
      g.querySelector('.nc-bz-z1go').disabled = locked;
      g.querySelector('.nc-bz-z1').hidden = !S.z1;
      g.querySelector('.g1').innerHTML = Z1.map(function (p, i) { return '<button type="button" class="nc-bz-cell' + (p.zoom ? ' zoom' : '') + (S.z2 && p.zoom ? ' found' : '') + '" data-i="' + i + '" style="background:' + p.color + '" aria-label="' + esc(p.name) + '"></button>'; }).join('');
      g.querySelector('.k1').innerHTML = keyH(B.zoom1.parts);
      g.querySelector('.nc-bz-z1fb').innerHTML = S.z1 ? esc(B.zoom1.say) : '';
      g.querySelector('.nc-bz-z2').hidden = !S.z2;
      g.querySelector('.g2').innerHTML = Z2.map(function (p, i) { return '<button type="button" class="nc-bz-cell s' + (S.river && p.goal ? ' found' : '') + '" data-i="' + i + '" style="background:' + p.color + '" aria-label="' + esc(p.name) + '"></button>'; }).join('');
      g.querySelector('.k2').innerHTML = keyH(B.zoom2.parts);
      if (S.river) g.querySelector('.nc-bz-z2fb').innerHTML = '✅ ' + esc(B.zoom2.say);
      g.querySelector('.nc-bz-cmp').hidden = !S.river;
      var Dd = store.drops || {}, P = D.drops;
      g.querySelector('.nc-bz-rows').innerHTML = !S.river ? '' : (Dd.saved && P ? P.cups.map(function (c) { return '<div>' + esc(B.compare.row.replace('{p}', c.name).replace('{y}', Dd.n[c.k] || 0).replace('{r}', c.realTxt)) + '</div>'; }).join('') : '<div>' + esc(B.compare.notSaved) + '</div>');
      g.querySelector('.nc-bz-twist').hidden = !S.river;
      if (S.ans) { lockOpts(g, 'nc-bz-t', B.twist.opts, true); g.querySelector('.nc-bz-tfb').innerHTML = '✅ ' + esc(B.twist.win); }
      g.querySelector('.nc-bz-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      $$('.g1 .nc-bz-cell', g).forEach(function (c) { c.addEventListener('click', function () { var p = Z1[+c.dataset.i]; if (p.zoom) { if (!S.z2) { S.z2 = 1; save(); ping(); draw(); } } else { ping(true); g.querySelector('.nc-bz-z1fb').innerHTML = hint(p.name + '. ' + B.zoom1.say); } }); });
      $$('.g2 .nc-bz-cell', g).forEach(function (c) { c.addEventListener('click', function () { if (S.river) return; var p = Z2[+c.dataset.i]; if (p.goal) { S.river = 1; save(); ping(); try { var Dd2 = store.drops; if (Dd2 && Dd2.saved) { Dd2.revealed = 1; save(); document.dispatchEvent(new Event('nc:drops')); } } catch (e) {} draw(); } else { ping(true); g.querySelector('.nc-bz-z2fb').innerHTML = hint(B.zoom2.miss.replace('{p}', p.name)); } }); });
      refresh();
    }
    $$('.nc-bz-b', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.z1) return; var k = b.closest('.nc-bz-cup').dataset.k, d = +b.dataset.d, n = S.c[k] || 0;
        if (d > 0 && used() + d > 100) { ping(true); return; }
        S.c[k] = Math.max(0, n + d); fb.innerHTML = ''; save(); ping(); draw();
      });
    });
    g.querySelector('.nc-bz-z1go').addEventListener('click', function () {
      if (S.z1) return;
      if (!right()) { ping(true); fb.innerHTML = hint(B.wrongSay); return; }
      S.z1 = 1; save(); ping(); fb.innerHTML = '✅ 97 + 2 + 1 = 100'; draw();
    });
    wireOpts(g, 'nc-bz-t', B.twist.opts, function () { return !!S.ans; }, '.nc-bz-tfb', function () { S.ans = 1; save(); ping(); bind({ beanzoom: 1 }); note('🫘 ' + esc(B.doneNote)); draw(); });
    g.querySelector('.nc-bz-again').addEventListener('click', function () {
      S.c = {}; S.z1 = 0; S.z2 = 0; S.river = 0; S.ans = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-bz-tfb').innerHTML = ''; g.querySelector('.nc-bz-z2fb').innerHTML = '';
      lockOpts(g, 'nc-bz-t', B.twist.opts, false); draw();
    });
    EXTRA_LINES.push(function () { return ['--- PART 4: 100 BEANS, THEN ZOOM IN ---', S.ans ? B.line : '(not finished yet)']; });
    draw();
  }

  var L = window.NC_LESSON = window.NC_LESSON || [];
  [['drops', buildDrops], ['saltprobe', buildProbe], ['aquifer', buildAquifer], ['wateruse', buildUse], ['beanzoom', buildBeans]].forEach(function (m) {
    L.push({ key: m[0], build: function (NC) { use(NC); m[1](); } });
  });
})();
