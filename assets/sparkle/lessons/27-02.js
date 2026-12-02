/* Notebook Chain · 27.02 games (William Herschel, "On the Diameter and Magnitude of the Georgium Sidus," Phil. Trans. 73, 1783).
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

  /* ── a shared graph frame: distance (Earth = 1) across, years up ── */
  var GX0 = 64, GX1 = 580, GY0 = 16, GY1 = 318;
  function gX(G, v) { return GX0 + v / G.xMax * (GX1 - GX0); }
  function gY(G, v) { return GY1 - v / G.yMax * (GY1 - GY0); }
  function frameH(G) {
    var h = '<rect x="0" y="0" width="600" height="380" rx="14" class="nc-gx-bg"/>';
    G.yTicks.forEach(function (t) { var y = gY(G, t).toFixed(1); h += '<line x1="' + GX0 + '" x2="' + GX1 + '" y1="' + y + '" y2="' + y + '" class="nc-gx-grid"/><text x="' + (GX0 - 8) + '" y="' + (+y + 4) + '" class="nc-gx-t" text-anchor="end">' + t + '</text>'; });
    G.xTicks.forEach(function (t) { var x = gX(G, t).toFixed(1); h += '<line y1="' + GY0 + '" y2="' + GY1 + '" x1="' + x + '" x2="' + x + '" class="nc-gx-grid"/><text x="' + x + '" y="' + (GY1 + 18) + '" class="nc-gx-t" text-anchor="middle">' + t + '</text>'; });
    h += '<line x1="' + GX0 + '" x2="' + GX1 + '" y1="' + GY1 + '" y2="' + GY1 + '" class="nc-gx-axis"/><line x1="' + GX0 + '" x2="' + GX0 + '" y1="' + GY0 + '" y2="' + GY1 + '" class="nc-gx-axis"/>';
    h += '<text x="' + ((GX0 + GX1) / 2) + '" y="372" class="nc-gx-lab" text-anchor="middle">' + esc(G.xLabel) + ' →</text>';
    h += '<text transform="translate(16 ' + ((GY0 + GY1) / 2) + ') rotate(-90)" class="nc-gx-lab" text-anchor="middle">' + esc(G.yLabel) + ' →</text>';
    return h;
  }
  function svgPoint(svg, e) { var r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left) * 600 / r.width, y: (e.clientY - r.top) * 380 / r.height }; }
  function toData(G, p) { return [Math.max(0, Math.min(G.xMax, (p.x - GX0) / (GX1 - GX0) * G.xMax)), Math.max(0, Math.min(G.yMax, (GY1 - p.y) / (GY1 - GY0) * G.yMax))]; }
  function linePts(G, pts) { return pts.map(function (p) { return gX(G, p[0]).toFixed(1) + ',' + gY(G, p[1]).toFixed(1); }).join(' '); }
  function sketchAt(pts, x) {   // read the student's sketch at distance x (extend the last piece if the line stops short)
    if (!pts || pts.length < 2) return null;
    var i, a, b;
    for (i = 1; i < pts.length; i++) if (pts[i][0] >= x) { a = pts[i - 1]; b = pts[i]; break; }
    if (!a) { a = pts[pts.length - 2]; b = pts[pts.length - 1]; }
    var y = b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    return Math.max(0, Math.round(y / 5) * 5);
  }
  function guessY() { var S = store.guessline || {}; return S.saved ? sketchAt(S.pts, 30) : null; }

  /* ───────────── Warm-Up: sketch your guess on empty axes (predict) ───────────── */
  function buildGuess() {
    var G = D.guessline; if (!G) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.guessline = store.guessline || {}; var S = store.guessline; S.bins = S.bins || {};
    var g = mk('div', 'nc-g nc-gs');
    g.innerHTML = gameHead(G.kicker, G.title) + '<p class="nc-p">' + esc(G.intro) + '</p>' + job(G.job) +
      '<div class="nc-gs-now" aria-live="polite"></div>' +
      '<div class="nc-gs-stage"><svg viewBox="0 0 600 380" role="img" aria-label="' + esc(G.alt) + '">' + frameH(G) +
        '<g class="nc-gs-real"></g><polyline class="nc-gs-line" points=""/><g class="nc-gs-dots"></g>' +
        '<g class="nc-gs-earth"><circle cx="' + gX(G, G.earth[0]).toFixed(1) + '" cy="' + gY(G, G.earth[1]).toFixed(1) + '" r="8"/><text x="' + (gX(G, G.earth[0]) + 12).toFixed(1) + '" y="' + (gY(G, G.earth[1]) - 10).toFixed(1) + '">' + esc(G.earthLabel) + '</text></g>' +
      '</svg></div>' +
      '<div class="nc-gs-read" aria-live="polite"></div>' +
      '<div class="nc-gs-truth" hidden><p class="nc-p nc-gs-verdict"></p></div>' +
      (G.credit ? '<p class="nc-credit">' + esc(G.credit) + '</p>' : '') +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-gs-save">' + esc(G.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-gs-edit" hidden>' + esc(G.editLabel) + '</button><button type="button" class="nc-cup-edit nc-gs-clear">' + esc(G.clearLabel) + '</button><div class="nc-fb nc-gs-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(G.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    var svg = g.querySelector('.nc-gs-stage svg');
    function pts() {
      var p = [G.earth.slice()];
      Object.keys(S.bins).map(Number).sort(function (a, b) { return a - b; }).forEach(function (b) { var x = b / 2; if (x > G.earth[0]) p.push([x, S.bins[b]]); });
      return p;
    }
    function reach() { var p = pts(); return p[p.length - 1][0]; }
    function put(d) { if (d[0] <= G.earth[0]) return; S.bins[Math.round(d[0] * 2)] = Math.round(d[1]); }
    setPredLine(function () {
      if (!S.saved) return ['--- WARM-UP: SKETCH YOUR GUESS ---', '(not saved yet)'];
      return ['--- WARM-UP: SKETCH YOUR GUESS ---', G.lineSaved.replace('{y}', sketchAt(S.pts, 30))];
    });
    function draw() {
      var p = S.saved ? S.pts : pts(), saved = !!S.saved, ok = reach() >= G.needX || saved;
      svg.querySelector('.nc-gs-line').setAttribute('points', linePts(G, p));
      svg.querySelector('.nc-gs-dots').innerHTML = p.length < 12 ? p.slice(1).map(function (q) { return '<circle cx="' + gX(G, q[0]).toFixed(1) + '" cy="' + gY(G, q[1]).toFixed(1) + '" r="4"/>'; }).join('') : '';
      g.querySelector('.nc-gs-now').innerHTML = saved ? '' : esc(G.drawSay);
      var y = p.length > 1 && reach() >= G.needX || saved ? sketchAt(p, 30) : null;
      g.querySelector('.nc-gs-read').textContent = y != null ? G.readSay.replace('{y}', y) : '';
      var sv = g.querySelector('.nc-gs-save'); sv.hidden = saved; sv.disabled = !ok;
      g.querySelector('.nc-gs-clear').hidden = saved || p.length < 2;
      g.querySelector('.nc-gs-edit').hidden = !saved || !!S.revealed;
      g.querySelector('.nc-gs-sfb').innerHTML = saved ? '✅ ' + esc(S.revealed ? G.lockedNote : G.savedNote) : (p.length > 1 && !ok ? esc(G.needSay) : '');
      g.querySelector('.nc-gs-truth').hidden = !S.revealed;
      var real = svg.querySelector('.nc-gs-real');
      if (S.revealed && D.plotyear) {
        var P = D.plotyear.planets;
        real.innerHTML = '<polyline class="nc-gs-curve" points="' + linePts(G, P.map(function (q) { return [q.au, q.yr]; })) + '"/>' + P.map(function (q) { return '<circle cx="' + gX(G, q.au).toFixed(1) + '" cy="' + gY(G, q.yr).toFixed(1) + '" r="6"/>' + (q.au > 4 ? '<text x="' + (gX(G, q.au) + 9).toFixed(1) + '" y="' + (gY(G, q.yr) + 4).toFixed(1) + '">' + esc(q.name) + '</text>' : ''); }).join('');
        g.querySelector('.nc-gs-verdict').textContent = G.realSay.replace('{y}', sketchAt(S.pts, 30));
      } else real.innerHTML = '';
      g.classList.toggle('nc-done', saved); g.classList.toggle('nc-gs-locked', saved);
      refresh();
    }
    svg.addEventListener('pointerdown', function (e) {
      if (S.saved || e.button > 0) return; e.preventDefault();
      var sx = e.clientX, sy = e.clientY, moved = false, last = toData(G, svgPoint(svg, e));
      function mv(ev) {
        if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 6) moved = true;
        if (!moved) return;
        var d = toData(G, svgPoint(svg, ev));
        // fill every half-step bin between the last point and this one, so a fast stroke has no holes
        var a = last[0], b = d[0], n = Math.max(1, Math.ceil(Math.abs(b - a) * 2));
        for (var i = 1; i <= n; i++) put([a + (b - a) * i / n, last[1] + (d[1] - last[1]) * i / n]);
        last = d; draw();
      }
      function up() {
        document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
        if (!moved) put(last);
        save(); draw();
      }
      document.addEventListener('pointermove', mv, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    g.querySelector('.nc-gs-clear').addEventListener('click', function () { if (S.saved) return; S.bins = {}; save(); draw(); });
    g.querySelector('.nc-gs-save').addEventListener('click', function () {
      if (S.saved || reach() < G.needX) return;
      S.pts = pts(); S.saved = 1; save(); ping(); bind({ guessline: 1 }); note('📈 ' + esc(G.savedNote)); draw();
    });
    g.querySelector('.nc-gs-edit').addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:guessline', function () { S.revealed = 1; save(); draw(); });
    draw();
  }

  /* ───────────── Part 1: how many Earths across? Tile Earths over real planet photos at one scale ───────────── */
  function buildEarths() {
    var E = D.earths; if (!E) return;
    var host = $('.nc-src'); if (!host) throw new Error('source missing');
    store.earths = store.earths || {}; var S = store.earths; S.n = S.n || {}; S.ok = S.ok || {}; S.i = S.i || 0;
    var L = E.list, N = L.length, maxR = Math.max.apply(null, L.map(function (p) { return p.ratio; }));
    var g = mk('div', 'nc-g nc-ea');
    g.innerHTML = gameHead(E.kicker, E.title) + '<p class="nc-p">' + esc(E.intro) + '</p>' + job(E.job) +
      '<div class="nc-ea-steps"></div>' +
      '<div class="nc-ea-stage" role="img"><img class="nc-ea-pl" alt="" draggable="false"><div class="nc-ea-row"></div></div>' +
      '<div class="nc-ea-ctl"><button type="button" class="nc-ea-tray" aria-label="Add an Earth (or drag it onto the planet)"><span class="nc-ea-disc"><img src="' + esc(E.earthImg) + '" alt="" draggable="false"></span></button>' +
        '<button type="button" class="nc-btn nc-ea-add">' + esc(E.addLabel) + '</button><button type="button" class="nc-cup-edit nc-ea-back">' + esc(E.backLabel) + '</button><button type="button" class="nc-btn nc-ea-check">' + esc(E.checkLabel) + '</button></div>' +
      '<div class="nc-ea-count" aria-live="polite"></div>' +
      '<div class="nc-fb nc-ea-fb" aria-live="polite"></div>' +
      '<div class="nc-ea-ask" hidden><div class="nc-q">' + esc(E.herschelQ) + '</div>' + optsH(E.herschelOpts, 'nc-ea-o') + '<div class="nc-fb nc-ea-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-btn nc-ea-next" hidden>' + esc(E.nextLabel) + '</button>' +
      '<div class="nc-wow nc-ea-wow" hidden><div class="nc-wow-k">' + esc(E.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(E.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(E.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-ea-again" hidden>' + esc(E.againLabel) + '</button>' +
      '<p class="nc-ph-tag">' + esc(E.modelTag) + '</p>' +
      '<p class="nc-credit">' + esc(E.credit) + '</p>';
    after(host, g);
    var stage = g.querySelector('.nc-ea-stage'), fb = g.querySelector('.nc-ea-fb');
    function cur() { return L[Math.min(S.i, N - 1)]; }
    function cnt() { return S.n[cur().k] || 0; }
    function maxN() { return Math.ceil(cur().ratio) + 2; }
    function render() {
      var p = cur(), W = stage.clientWidth || 600, e = Math.max(14, Math.min(64, W * 0.92 / maxR)), body = p.ratio * e;
      var H = Math.max(body * 1.06, e * 2.2) + 8, cx = W / 2, cy = H / 2, iw = body / p.d;
      stage.style.height = H.toFixed(0) + 'px';
      var im = stage.querySelector('.nc-ea-pl');
      if (im.getAttribute('src') !== p.img) im.src = p.img;
      im.style.width = iw.toFixed(1) + 'px'; im.style.left = (cx - p.cx * iw).toFixed(1) + 'px'; im.style.top = (cy - p.cy * iw).toFixed(1) + 'px';
      stage.setAttribute('aria-label', p.alt + ' ' + E.countSay.replace('{n}', cnt()) + '.');
      var x0 = cx - body / 2, h = '', ed = e / E.earthD;
      for (var i = 0; i < cnt(); i++) h += '<span class="nc-ea-e" style="left:' + (x0 + i * e).toFixed(1) + 'px;top:' + (cy - e / 2).toFixed(1) + 'px;width:' + e.toFixed(1) + 'px;height:' + e.toFixed(1) + 'px"><img src="' + esc(E.earthImg) + '" alt="" style="width:' + ed.toFixed(1) + 'px;height:' + ed.toFixed(1) + 'px;margin:' + (-(ed - e) / 2).toFixed(1) + 'px"></span>';
      h += '<i class="nc-ea-edge l" style="left:' + x0.toFixed(1) + 'px;top:' + (cy - e).toFixed(1) + 'px;height:' + (2 * e).toFixed(1) + 'px"></i><i class="nc-ea-edge r" style="left:' + (x0 + body).toFixed(1) + 'px;top:' + (cy - e).toFixed(1) + 'px;height:' + (2 * e).toFixed(1) + 'px"></i>';
      stage.querySelector('.nc-ea-row').innerHTML = h;
    }
    function draw() {
      var p = cur(), done = !!S.ans, ok = !!S.ok[p.k];
      g.querySelector('.nc-ea-steps').innerHTML = L.map(function (x, j) { return '<span class="' + (S.ok[x.k] ? 'ok' : '') + (j === Math.min(S.i, N - 1) ? ' me' : '') + '">' + (S.ok[x.k] ? '✅ ' : '') + esc(x.name) + '</span>'; }).join('');
      g.querySelector('.nc-ea-count').textContent = p.name + ': ' + E.countSay.replace('{n}', cnt());
      ['.nc-ea-add', '.nc-ea-back', '.nc-ea-check', '.nc-ea-tray'].forEach(function (s) { g.querySelector(s).disabled = ok; });
      g.querySelector('.nc-ea-back').disabled = ok || !cnt();
      g.querySelector('.nc-ea-add').disabled = ok || cnt() >= maxN();
      if (ok) fb.innerHTML = '✅ ' + esc(p.say);
      var askOn = !!S.ok.uranus && p.k === 'uranus';
      g.querySelector('.nc-ea-ask').hidden = !askOn;
      if (S.hq) { lockOpts(g, 'nc-ea-o', E.herschelOpts, true); g.querySelector('.nc-ea-afb').innerHTML = '✅ ' + esc(E.herschelWin); }
      g.querySelector('.nc-ea-next').hidden = !ok || S.i >= N - 1 || (p.k === 'uranus' && !S.hq);
      g.querySelector('.nc-ea-wow').hidden = !done;
      g.querySelector('.nc-ea-again').hidden = !done;
      g.classList.toggle('nc-done', done);
      render(); refresh();
    }
    function add() {
      var p = cur(); if (S.ok[p.k]) return;
      if (cnt() >= maxN()) { ping(true); fb.innerHTML = hint(E.overSay); return; }
      S.n[p.k] = cnt() + 1; save(); ping(); fb.innerHTML = ''; draw();
    }
    g.querySelector('.nc-ea-add').addEventListener('click', add);
    g.querySelector('.nc-ea-tray').addEventListener('click', function () { if (g.querySelector('.nc-ea-tray').dataset.dragged) return; add(); });
    ncDrag(g.querySelector('.nc-ea-tray'), '.nc-ea-stage', function () { add(); });
    g.querySelector('.nc-ea-back').addEventListener('click', function () { var p = cur(); if (S.ok[p.k] || !cnt()) return; S.n[p.k] = cnt() - 1; save(); fb.innerHTML = ''; draw(); });
    g.querySelector('.nc-ea-check').addEventListener('click', function () {
      var p = cur(), n = cnt(); if (S.ok[p.k]) return;
      if (!n) { ping(true); fb.innerHTML = hint(E.emptySay); return; }
      if (n < p.ratio - 0.6) { ping(true); fb.innerHTML = hint(E.gapSay); return; }
      if (n > p.ratio + 0.6) { ping(true); fb.innerHTML = hint(E.overSay + (p.hint ? ' ' + p.hint : '')); return; }
      S.ok[p.k] = 1;
      if (L.every(function (x) { return S.ok[x.k]; })) { S.ans = 1; bind({ earths: 1 }); note('🌍 ' + esc(E.doneNote)); }
      save(); ping(); draw();
    });
    g.querySelector('.nc-ea-next').addEventListener('click', function () { if (S.i < N - 1) { S.i++; save(); fb.innerHTML = ''; draw(); } });
    wireOpts(g, 'nc-ea-o', E.herschelOpts, function () { return !!S.hq; }, '.nc-ea-afb', function () { S.hq = 1; save(); ping(); draw(); });
    g.querySelector('.nc-ea-again').addEventListener('click', function () {
      S.n = {}; S.ok = {}; S.i = 0; S.ans = 0; S.hq = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-ea-afb').innerHTML = '';
      lockOpts(g, 'nc-ea-o', E.herschelOpts, false); draw();
    });
    window.addEventListener('resize', function () { render(); });
    EXTRA_LINES.push(function () { return ['--- PART 1: HOW MANY EARTHS ACROSS? ---', S.ans ? E.line : '(not finished yet)']; });
    draw();
    var im = stage.querySelector('.nc-ea-pl'); im.addEventListener('load', render);
  }

  /* ───────────── Part 2: slide a dividing line through the real NASA table; live group summaries ───────────── */
  function buildDivide() {
    var V = D.divide; if (!V) return;
    var body = partBody(2);
    store.divide = store.divide || {}; var S = store.divide; if (S.k == null) S.k = V.start; S.sel = S.sel || {};
    var P = V.planets, N = P.length;
    var g = mk('div', 'nc-g nc-dv');
    function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    g.innerHTML = gameHead(V.kicker, V.title) + '<p class="nc-p">' + esc(V.intro) + '</p>' + job(V.job) +
      '<div class="nc-dv-table" role="table"><div class="nc-dv-row nc-dv-h" role="row"><span>' + V.head.map(esc).join('</span><span>') + '</span></div><div class="nc-dv-rows"></div></div>' +
      '<div class="nc-dv-ctl"><button type="button" class="nc-cup-edit nc-dv-up">' + esc(V.upLabel) + '</button><button type="button" class="nc-cup-edit nc-dv-down">' + esc(V.downLabel) + '</button><button type="button" class="nc-btn nc-dv-pick">' + esc(V.pickLabel) + '</button></div>' +
      '<div class="nc-dv-groups" aria-live="polite"></div>' +
      '<div class="nc-fb nc-dv-fb" aria-live="polite"></div>' +
      '<div class="nc-dv-gap" hidden><div class="nc-q">' + esc(V.gapQ) + '</div>' + optsH(V.gapOpts, 'nc-dv-o') + '<div class="nc-fb nc-dv-gfb" aria-live="polite"></div></div>' +
      '<div class="nc-dv-all" hidden><div class="nc-q">' + esc(V.allQ) + '</div><div class="nc-dv-cards">' + V.allCards.map(function (c, i) { return '<button type="button" class="nc-dv-c" data-i="' + i + '" aria-pressed="false">' + esc(c.t) + '</button>'; }).join('') + '</div>' +
        '<button type="button" class="nc-btn nc-dv-acheck">' + esc(V.allCheck) + '</button><div class="nc-fb nc-dv-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-dv-again" hidden>' + esc(V.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(V.credit) + '</p>';
    body.appendChild(g);
    var rows = g.querySelector('.nc-dv-rows'), fb = g.querySelector('.nc-dv-fb');
    function rowH(p) { return '<div class="nc-dv-row" role="row"><span class="nc-dv-pn"><img src="' + esc(p.img) + '" alt="">' + esc(p.name) + '</span><span>' + esc(p.type) + '</span><span>' + num(p.km) + ' km</span><span>' + p.au.toFixed(1) + '</span><span>' + esc(p.year) + '</span><span>' + (p.rings ? 'yes' : 'no') + '</span></div>'; }
    function stats(list) {
      if (!list.length) return { pure: true, h: esc(V.emptySay) };
      var r = list.filter(function (p) { return p.type === 'rocky'; }).length, k = list.filter(function (p) { return p.rings; }).length;
      var km = list.map(function (p) { return p.km; });
      return { pure: (r === 0 || r === list.length) && (k === 0 || k === list.length),
        h: esc(V.statSay.replace('{r}', r).replace('{g}', list.length - r).replace('{k}', k).replace('{n}', list.length).replace('{min}', num(Math.min.apply(null, km))).replace('{max}', num(Math.max.apply(null, km)))) };
    }
    function draw() {
      var locked = !!S.picked, h = '';
      P.forEach(function (p, i) { if (i === S.k) h += '<div class="nc-dv-line' + (locked ? ' set' : '') + '" tabindex="0" role="slider" aria-label="Dividing line" aria-valuemin="1" aria-valuemax="' + (N - 1) + '" aria-valuenow="' + S.k + '"><b>✂</b></div>'; h += rowH(p); });
      rows.innerHTML = h;
      var A = stats(P.slice(0, S.k)), B = stats(P.slice(S.k));
      g.querySelector('.nc-dv-groups').innerHTML = [A, B].map(function (s, j) { return '<div class="nc-dv-grp ' + (s.pure ? 'pure' : 'mix') + '"><b>' + esc(V.groupSay[j]) + '</b> ' + (s.pure ? V.pure : V.mixed) + '<span>' + s.h + '</span></div>'; }).join('');
      g.querySelector('.nc-dv-up').disabled = locked || S.k <= 1; g.querySelector('.nc-dv-down').disabled = locked || S.k >= N - 1; g.querySelector('.nc-dv-pick').disabled = locked;
      if (locked) fb.innerHTML = '✅ ' + esc(V.rightSay);
      g.querySelector('.nc-dv-gap').hidden = !locked;
      if (S.gap) { lockOpts(g, 'nc-dv-o', V.gapOpts, true); g.querySelector('.nc-dv-gfb').innerHTML = '✅ ' + esc(V.gapWin); }
      g.querySelector('.nc-dv-all').hidden = !S.gap;
      $$('.nc-dv-c', g).forEach(function (c) { var on = !!S.sel[c.dataset.i]; c.classList.toggle('sel', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); c.disabled = !!S.ans; c.classList.toggle('ok', !!S.ans && !!V.allCards[+c.dataset.i].ok); });
      g.querySelector('.nc-dv-acheck').hidden = !!S.ans;
      if (S.ans) g.querySelector('.nc-dv-afb').innerHTML = '✅ ' + esc(V.allWin);
      g.querySelector('.nc-dv-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      wireLine(); refresh();
    }
    function setK(k) { k = Math.max(1, Math.min(N - 1, k)); if (k === S.k || S.picked) return; S.k = k; fb.innerHTML = ''; save(); ping(); draw(); }
    function wireLine() {
      var ln = rows.querySelector('.nc-dv-line'); if (!ln || S.picked) return;
      ln.addEventListener('keydown', function (e) { var d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!d) return; e.preventDefault(); setK(S.k + d); var l2 = rows.querySelector('.nc-dv-line'); if (l2) l2.focus(); });
      ln.addEventListener('pointerdown', function (e) {
        if (e.button > 0) return; e.preventDefault(); ln.classList.add('drag');
        function mv(ev) {
          var rs = $$('.nc-dv-row', rows), best = S.k, bd = 1e9;
          for (var i = 1; i < rs.length; i++) { var a = rs[i - 1].getBoundingClientRect(), b = rs[i].getBoundingClientRect(), y = (a.bottom + b.top) / 2, dd = Math.abs(ev.clientY - y); if (dd < bd) { bd = dd; best = i; } }
          if (best !== S.k) { S.k = best; fb.innerHTML = ''; ping(); draw(); var l2 = rows.querySelector('.nc-dv-line'); if (l2) l2.classList.add('drag'); }
        }
        function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); save(); var l2 = rows.querySelector('.nc-dv-line'); if (l2) l2.classList.remove('drag'); }
        document.addEventListener('pointermove', mv, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
      });
    }
    g.querySelector('.nc-dv-up').addEventListener('click', function () { setK(S.k - 1); });
    g.querySelector('.nc-dv-down').addEventListener('click', function () { setK(S.k + 1); });
    g.querySelector('.nc-dv-pick').addEventListener('click', function () {
      if (S.picked) return;
      var right = P.filter(function (p) { return p.type === 'rocky'; }).length;
      if (S.k < right) { ping(true); fb.innerHTML = hint(V.upHint); return; }
      if (S.k > right) { ping(true); fb.innerHTML = hint(V.downHint); return; }
      S.picked = 1; save(); ping(); draw();
    });
    wireOpts(g, 'nc-dv-o', V.gapOpts, function () { return !!S.gap; }, '.nc-dv-gfb', function () { S.gap = 1; save(); ping(); draw(); });
    $$('.nc-dv-c', g).forEach(function (c) { c.addEventListener('click', function () { if (S.ans) return; var i = c.dataset.i; if (S.sel[i]) delete S.sel[i]; else S.sel[i] = 1; g.querySelector('.nc-dv-afb').innerHTML = ''; save(); draw(); }); });
    g.querySelector('.nc-dv-acheck').addEventListener('click', function () {
      if (S.ans) return;
      var wrong = V.allCards.filter(function (c, i) { return S.sel[i] && !c.ok; })[0];
      if (wrong) { ping(true); g.querySelector('.nc-dv-afb').innerHTML = hint(V.allMiss.replace('{why}', wrong.why)); return; }
      if (V.allCards.some(function (c, i) { return c.ok && !S.sel[i]; })) { ping(true); g.querySelector('.nc-dv-afb').innerHTML = hint(V.allFew); return; }
      S.ans = 1; save(); ping(); bind({ divide: 1 }); note('✂ ' + esc(V.doneNote)); draw();
    });
    g.querySelector('.nc-dv-again').addEventListener('click', function () {
      S.k = V.start; S.picked = 0; S.gap = 0; S.sel = {}; S.ans = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-dv-gfb').innerHTML = ''; g.querySelector('.nc-dv-afb').innerHTML = '';
      lockOpts(g, 'nc-dv-o', V.gapOpts, false); draw();
    });
    EXTRA_LINES.push(function () { return ['--- PART 2: SLIDE THE DIVIDING LINE ---', S.ans ? V.line : '(not finished yet)']; });
    draw();
  }

  /* ───────────── Part 3: the orbit race (planets lined up, true lap times, a year clock) ───────────── */
  function buildRace() {
    var Q = D.orbitrace; if (!Q) return;
    var g = partCard(3, Q.icon, Q.cardTitle, Q.cardIntro, 'nc-or');
    store.orbitrace = store.orbitrace || {}; var S = store.orbitrace; S.t = S.t || 0; S.lap = S.lap || {}; S.st = S.st || 'a';
    var P = Q.planets, N = P.length, CX = 300, CY = 300, timer = 0, last = 0;
    function R(i) { return 44 + i * 33; }
    g.innerHTML = gameHead(Q.kicker, Q.title) + '<p class="nc-p">' + esc(Q.intro) + '</p>' + job(Q.job) +
      '<div class="nc-or-guess"><div class="nc-q">' + esc(Q.guessQ) + '</div>' + optsH(Q.guess, 'nc-or-g') + '<div class="nc-fb nc-or-gfb" aria-live="polite"></div></div>' +
      '<div class="nc-or-run" hidden>' +
        '<div class="nc-or-stage"><svg viewBox="0 0 600 600" role="img" aria-label="' + esc(Q.alt) + '"><defs>' + P.map(function (p) { return '<clipPath id="nc-or-c-' + p.k + '"><circle r="' + sz(p) + '"/></clipPath>'; }).join('') + '</defs>' +
          '<rect width="600" height="600" rx="16" class="nc-or-bg"/>' + P.map(function (p, i) { return '<circle cx="' + CX + '" cy="' + CY + '" r="' + R(i) + '" class="nc-or-track"/>'; }).join('') +
          '<line x1="' + CX + '" y1="' + CY + '" x2="592" y2="' + CY + '" class="nc-or-start"/><text x="588" y="' + (CY - 8) + '" class="nc-or-st" text-anchor="end">start line</text>' +
          '<circle cx="' + CX + '" cy="' + CY + '" r="20" class="nc-or-sun"/><g class="nc-or-pl"></g></svg></div>' +
        '<div class="nc-or-ctl"><input type="range" class="nc-or-range" min="0" step="0.001" value="0" aria-label="Year clock"><button type="button" class="nc-btn nc-or-play">' + esc(Q.playLabel) + '</button></div>' +
        '<div class="nc-or-read" aria-live="polite"><b class="nc-or-clock"></b> · <span class="nc-or-count"></span></div>' +
        '<div class="nc-or-pop" aria-live="polite"></div>' +
        '<button type="button" class="nc-btn nc-or-fast" hidden>' + esc(Q.fastLabel) + '</button><button type="button" class="nc-cup-edit nc-or-slow" hidden>' + esc(Q.slowLabel) + '</button>' +
        '<p class="nc-ph-tag">' + esc(Q.modelTag) + '</p>' +
        '<div class="nc-or-table"></div>' +
      '</div>' +
      '<div class="nc-or-ask" hidden><div class="nc-q">' + esc(Q.q) + '</div>' + optsH(Q.opts, 'nc-or-o') + '<div class="nc-fb nc-or-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-or-wow" hidden><div class="nc-wow-k">' + esc(Q.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(Q.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(Q.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-or-again" hidden>' + esc(Q.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Q.credit) + '</p>';
    function sz(p) { return p.km > 40000 ? 13 : 9; }
    var range = g.querySelector('.nc-or-range');
    function max() { return S.st === 'b' ? Q.maxB : Q.maxA; }
    function nLap() { return P.filter(function (p) { return S.lap[p.k]; }).length; }
    function innerDone() { return P.slice(0, 4).every(function (p) { return S.lap[p.k]; }); }
    function gName() { var x = Q.guess.filter(function (o) { return o.k === S.g; })[0]; return x ? x.t : ''; }
    function fmtT(t) { return t < 10 ? t.toFixed(2) : t.toFixed(1); }
    function stop() { if (timer) { cancelAnimationFrame(timer); timer = 0; } g.querySelector('.nc-or-play').textContent = Q.playLabel; }
    function setT(t) {
      S.t = Math.max(0, Math.min(max(), t));
      var got = null;
      P.forEach(function (p) { if (!S.lap[p.k] && S.t >= p.yr) { S.lap[p.k] = 1; got = p; } });
      if (got) {
        ping();
        var msg = esc(Q.lapSay.replace(/\{p\}/g, got.name).replace('{y}', got.year));
        if (nLap() === 1 || (got.k === 'mercury')) msg += '<br>' + esc(Q.firstSay.replace('{p}', 'Mercury').replace('{g}', gName().toLowerCase()));
        g.querySelector('.nc-or-pop').innerHTML = msg;
      }
      if (S.st === 'a' && innerDone() && S.t >= Q.maxA - 1e-6) stop();
      save(); draw();
    }
    function draw() {
      var going = !!S.g, all = nLap() === N;
      g.querySelector('.nc-or-run').hidden = !going;
      $$('.nc-or-g', g).forEach(function (x) { x.disabled = going; x.classList.toggle('sel', going && Q.guess[+x.dataset.i].k === S.g); });
      g.querySelector('.nc-or-gfb').innerHTML = going ? '📌 ' + esc(Q.guessSaved.replace('{g}', gName())) : '';
      range.max = max(); range.step = S.st === 'b' ? 0.1 : 0.005; range.value = S.t;
      g.querySelector('.nc-or-clock').textContent = Q.clockSay.replace('{t}', fmtT(S.t));
      g.querySelector('.nc-or-count').textContent = Q.countSay.replace('{n}', nLap());
      g.querySelector('.nc-or-fast').hidden = S.st === 'b' || !innerDone();
      g.querySelector('.nc-or-slow').hidden = S.st !== 'b';
      if (S.st === 'a' && innerDone() && !g.querySelector('.nc-or-pop').textContent) g.querySelector('.nc-or-pop').textContent = Q.needFast;
      var pl = '';
      P.forEach(function (p, i) {
        var a = 2 * Math.PI * (S.t / p.yr), x = CX + R(i) * Math.cos(a), y = CY - R(i) * Math.sin(a), s = sz(p);
        pl += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" class="nc-or-p' + (S.lap[p.k] ? ' done' : '') + '"><circle r="' + (s + 2) + '" class="nc-or-ring"/><image href="' + esc(p.img) + '" x="' + (-s) + '" y="' + (-s) + '" width="' + (2 * s) + '" height="' + (2 * s) + '" clip-path="url(#nc-or-c-' + p.k + ')"/><text y="' + (s + 14) + '" class="nc-or-nm">' + esc(p.name) + '</text></g>';
      });
      g.querySelector('.nc-or-pl').innerHTML = pl;
      var done = P.filter(function (p) { return S.lap[p.k]; });
      g.querySelector('.nc-or-table').innerHTML = done.length ? '<div class="nc-mt-r nc-mt-rh"><span>' + Q.tableH.map(esc).join('</span><span>') + '</span></div>' +
        done.map(function (p) { return '<div class="nc-mt-r' + (p.k === 'earth' ? ' me' : '') + '"><b>' + esc(p.name) + '</b><span>' + p.au.toFixed(1) + '</span><span>' + esc(p.year) + '</span></div>'; }).join('') : '';
      g.querySelector('.nc-or-ask').hidden = !all;
      if (S.ans) lockOpts(g, 'nc-or-o', Q.opts, true), g.querySelector('.nc-or-afb').innerHTML = '✅ ' + esc(Q.win);
      g.querySelector('.nc-or-wow').hidden = !S.ans;
      g.querySelector('.nc-or-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    $$('.nc-or-g', g).forEach(function (x) { x.addEventListener('click', function () { if (S.g) return; S.g = Q.guess[+x.dataset.i].k; save(); ping(); draw(); }); });
    range.addEventListener('input', function () { stop(); setT(parseFloat(range.value) || 0); });
    g.querySelector('.nc-or-play').addEventListener('click', function () {
      if (timer) { stop(); return; }
      if (S.t >= max() - 1e-6) { if (S.st === 'a') S.t = 0; else S.t = 0; }
      g.querySelector('.nc-or-play').textContent = Q.pauseLabel; last = 0;
      function tick(ts) {
        if (!last) last = ts; var dt = Math.min(0.1, (ts - last) / 1000); last = ts;
        setT(S.t + dt * (S.st === 'b' ? 10 : 0.25) * (RM ? 2 : 1));
        if (S.t >= max() - 1e-6) { stop(); return; }
        if (timer) timer = requestAnimationFrame(tick);
      }
      timer = requestAnimationFrame(tick);
    });
    g.querySelector('.nc-or-fast').addEventListener('click', function () { stop(); S.st = 'b'; g.querySelector('.nc-or-pop').textContent = ''; save(); draw(); });
    g.querySelector('.nc-or-slow').addEventListener('click', function () { stop(); S.st = 'a'; S.t = Math.min(S.t, Q.maxA); save(); draw(); });
    wireOpts(g, 'nc-or-o', Q.opts, function () { return !!S.ans; }, '.nc-or-afb', function () { S.ans = 1; save(); ping(); bind({ orbitrace: 1 }); note('🏁 ' + esc(Q.doneNote)); draw(); });
    g.querySelector('.nc-or-again').addEventListener('click', function () {
      stop(); S.t = 0; S.lap = {}; S.st = 'a'; S.ans = 0; save(); g.querySelector('.nc-or-pop').textContent = ''; g.querySelector('.nc-or-afb').innerHTML = '';
      lockOpts(g, 'nc-or-o', Q.opts, false); draw();
    });
    EXTRA_LINES.push(function () { return ['--- PART 3: THE ORBIT RACE ---', S.ans ? Q.line + (S.g ? ' My pick was ' + gName().toLowerCase() + '.' : '') : '(not finished yet)']; });
    draw();
  }

  /* ───────────── Part 4: plot the real planets on the Warm-Up graph, compare, then predict Pluto ───────────── */
  function buildPlot() {
    var Q = D.plotyear; if (!Q) return;
    var g = partCard(4, Q.icon, Q.cardTitle, Q.cardIntro, 'nc-gp');
    store.plotyear = store.plotyear || {}; var S = store.plotyear; S.at = S.at || {};
    var P = Q.planets, N = P.length, sel = null;
    function yTxt(p) { return p.yr < 2 ? String(+p.yr.toFixed(2)) : String(Math.round(p.yr)); }
    g.innerHTML = gameHead(Q.kicker, Q.title) + '<p class="nc-p">' + esc(Q.intro) + '</p>' + job(Q.job) +
      '<div class="nc-gp-chips"></div>' +
      '<div class="nc-gp-now" aria-live="polite"></div>' +
      '<div class="nc-gp-stage"><svg viewBox="0 0 600 380" role="img" aria-label="' + esc(Q.alt) + '">' + frameH(Q) +
        '<polyline class="nc-gp-sketch" points=""/><polyline class="nc-gp-curve" points=""/><g class="nc-gp-dots"></g><g class="nc-gp-pluto"></g></svg></div>' +
      '<div class="nc-gp-read" aria-live="polite"><span class="nc-gp-count"></span></div>' +
      '<div class="nc-gp-cmp" hidden><p class="nc-p nc-gp-say"></p><div class="nc-q">' + esc(Q.shapeQ) + '</div>' + optsH(Q.shapeOpts, 'nc-gp-o') + '<div class="nc-fb nc-gp-sfb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-gp-twist" hidden><div class="nc-wow-k">' + esc(Q.twist.k) + '</div><blockquote class="nc-wow-q">' + esc(Q.twist.head) + '</blockquote>' + optsH(Q.twist.opts, 'nc-gp-t') + '<div class="nc-fb nc-gp-tfb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-gp-again" hidden>' + esc(Q.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Q.credit) + '</p>';
    var svg = g.querySelector('.nc-gp-stage svg'), now = g.querySelector('.nc-gp-now');
    function nAt() { return P.filter(function (p) { return S.at[p.k]; }).length; }
    function place(k, pt) {
      var p = P.filter(function (x) { return x.k === k; })[0]; if (!p || S.at[k]) return;
      var d = toData(Q, pt);
      if (Math.abs(d[0] - p.au) <= Q.tolX && Math.abs(d[1] - p.yr) <= Q.tolY) {
        S.at[k] = 1; sel = null; save(); ping(); now.innerHTML = esc(Q.hitSay.replace('{p}', p.name));
        if (nAt() === N) { try { var Gs = store.guessline; if (Gs && Gs.saved) { Gs.revealed = 1; save(); document.dispatchEvent(new Event('nc:guessline')); } } catch (e) {} }
      } else { ping(true); now.innerHTML = hint(Q.missSay.replace('{p}', p.name).replace('{d}', p.au.toFixed(1)).replace('{y}', yTxt(p))); }
      draw();
    }
    function draw() {
      var all = nAt() === N;
      g.querySelector('.nc-gp-chips').innerHTML = P.map(function (p) { return '<button type="button" class="nc-gp-chip' + (S.at[p.k] ? ' done' : '') + (sel === p.k ? ' sel' : '') + '" data-k="' + p.k + '"' + (S.at[p.k] ? ' disabled' : '') + '><img src="' + esc(p.img) + '" alt="" draggable="false"><b>' + esc(p.name) + '</b><span>' + p.au.toFixed(1) + ' · ' + yTxt(p) + ' yr</span></button>'; }).join('');
      if (!all && !now.innerHTML) now.innerHTML = esc(Q.pickSay);
      svg.querySelector('.nc-gp-dots').innerHTML = P.filter(function (p) { return S.at[p.k]; }).map(function (p) { return '<circle cx="' + gX(Q, p.au).toFixed(1) + '" cy="' + gY(Q, p.yr).toFixed(1) + '" r="6"/>' + (p.au > 4 ? '<text x="' + (gX(Q, p.au) + 9).toFixed(1) + '" y="' + (gY(Q, p.yr) + 4).toFixed(1) + '">' + esc(p.name) + '</text>' : ''); }).join('');
      svg.querySelector('.nc-gp-curve').setAttribute('points', all ? linePts(Q, P.map(function (p) { return [p.au, p.yr]; })) : '');
      var Gs = store.guessline || {};
      svg.querySelector('.nc-gp-sketch').setAttribute('points', all && Gs.saved ? linePts(Q, Gs.pts) : '');
      g.querySelector('.nc-gp-count').textContent = Q.countSay.replace('{n}', nAt());
      g.querySelector('.nc-gp-cmp').hidden = !all;
      var y = guessY();
      g.querySelector('.nc-gp-say').textContent = y != null ? Q.sketchSay.replace('{y}', y) : Q.noSketch;
      if (S.shape) { lockOpts(g, 'nc-gp-o', Q.shapeOpts, true); g.querySelector('.nc-gp-sfb').innerHTML = '✅ ' + esc(Q.shapeWin); }
      g.querySelector('.nc-gp-twist').hidden = !S.shape;
      if (S.ans) { lockOpts(g, 'nc-gp-t', Q.twist.opts, true); g.querySelector('.nc-gp-tfb').innerHTML = '✅ ' + esc(Q.twist.win); }
      var pk = Q.twist.pluto;
      svg.querySelector('.nc-gp-pluto').innerHTML = S.ans ? '<polyline class="nc-gp-ext" points="' + linePts(Q, [[P[N - 1].au, P[N - 1].yr], pk]) + '"/><circle cx="' + gX(Q, pk[0]).toFixed(1) + '" cy="' + gY(Q, pk[1]).toFixed(1) + '" r="7" class="nc-gp-pl"/><text x="' + (gX(Q, pk[0]) - 10).toFixed(1) + '" y="' + (gY(Q, pk[1]) - 10).toFixed(1) + '" text-anchor="end">Pluto</text>' : '';
      g.querySelector('.nc-gp-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      $$('.nc-gp-chip', g).forEach(function (b) {
        if (S.at[b.dataset.k]) return;
        b.addEventListener('click', function () { if (b.dataset.dragged) return; sel = sel === b.dataset.k ? null : b.dataset.k; var p = P.filter(function (x) { return x.k === sel; })[0]; now.innerHTML = p ? '👉 ' + esc(Q.placeSay.replace('{p}', p.name).replace('{d}', p.au.toFixed(1)).replace('{y}', yTxt(p))) : esc(Q.pickSay); draw(); });
        b.addEventListener('dragstart', function (e) { e.preventDefault(); });
        b.addEventListener('pointerdown', function (e) {
          if (e.button > 0) return;
          var sx = e.clientX, sy = e.clientY, ghost = null;
          function mv(ev) {
            if (!ghost && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 8) { ghost = mk('span', 'nc-gp-ghost'); document.body.appendChild(ghost); }
            if (!ghost) return; ev.preventDefault(); ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
          }
          function up(ev) {
            document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
            if (!ghost) return; ghost.remove(); b.dataset.dragged = '1'; setTimeout(function () { delete b.dataset.dragged; }, 80);
            var r = svg.getBoundingClientRect();
            if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) place(b.dataset.k, svgPoint(svg, ev));
          }
          document.addEventListener('pointermove', mv, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
        });
      });
      refresh();
    }
    svg.addEventListener('click', function (e) { if (!sel) { if (nAt() < N) { ping(true); now.innerHTML = esc(Q.pickSay); } return; } place(sel, svgPoint(svg, e)); });
    wireOpts(g, 'nc-gp-o', Q.shapeOpts, function () { return !!S.shape; }, '.nc-gp-sfb', function () { S.shape = 1; save(); ping(); draw(); });
    wireOpts(g, 'nc-gp-t', Q.twist.opts, function () { return !!S.ans; }, '.nc-gp-tfb', function () { S.ans = 1; save(); ping(); bind({ plotyear: 1 }); note('📈 ' + esc(Q.doneNote)); draw(); });
    g.querySelector('.nc-gp-again').addEventListener('click', function () {
      S.at = {}; S.shape = 0; S.ans = 0; sel = null; save(); now.innerHTML = ''; g.querySelector('.nc-gp-sfb').innerHTML = ''; g.querySelector('.nc-gp-tfb').innerHTML = '';
      lockOpts(g, 'nc-gp-o', Q.shapeOpts, false); lockOpts(g, 'nc-gp-t', Q.twist.opts, false); draw();
    });
    EXTRA_LINES.push(function () { var y = guessY(); return ['--- PART 4: PLOT THE PLANETS ---', S.ans ? Q.line + (y != null ? ' My Warm-Up sketch said about ' + y + ' Earth years at 30 times Earth\'s distance; the real answer is about 165.' : '') : '(not finished yet)']; });
    draw();
  }

  var L = window.NC_LESSON = window.NC_LESSON || [];
  [['guessline', buildGuess], ['earths', buildEarths], ['divide', buildDivide], ['orbitrace', buildRace], ['plotyear', buildPlot]].forEach(function (m) {
    L.push({ key: m[0], build: function (NC) { use(NC); m[1](); } });
  });
})();
