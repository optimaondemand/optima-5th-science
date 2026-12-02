/* Notebook Chain · 27.01 games (William Herschel, "Account of a Comet," Phil. Trans. 71, 1781). Loaded before nc-sparkle.js;
   the layer runs these in boot() through window.NC_LESSON with its shared helpers (window.NC). Keep each lesson's games in its own file. */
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

  /* ───────────── Warm-Up: who orbits whom? Build an orbit tree from real photos (predict) ───────────── */
  function buildOrbits() {
    var P = D.orbits; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.orbits = store.orbits || {}; var S = store.orbits; S.par = S.par || {};
    var O = P.objs, sel = null;
    var g = mk('div', 'nc-g nc-ow');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-ow-now" aria-live="polite"></div>' +
      '<div class="nc-ow-tree"></div>' +
      '<div class="nc-ow-trayk">' + esc(P.tray) + '</div><div class="nc-ow-tray"></div>' +
      '<div class="nc-ow-truth" hidden><p class="nc-p nc-ow-verdict"></p></div>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>' +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-ow-save">' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-ow-edit" hidden>' + esc(P.editLabel) + '</button><button type="button" class="nc-cup-edit nc-ow-clear">' + esc(P.clearLabel) + '</button><div class="nc-fb nc-ow-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    function placed() { return P.order.filter(function (k) { return S.par[k]; }).length; }
    function isDesc(a, b) { var x = b, n = 0; while (x && n++ < 20) { if (x === a) return true; x = S.par[x]; } return false; }  // is b inside a's branch?
    function inTree(k) { return k === P.root || !!S.par[k]; }
    function score() { var good = 0, wrong = []; P.order.forEach(function (k) { if (S.par[k] === P.truth[k]) good++; else wrong.push(k); }); return { good: good, wrong: wrong }; }
    window.NC_ORBITS = function () { if (!S.saved) return null; return score(); };
    setPredLine(function () {
      if (!S.saved) return ['--- WARM-UP: WHO ORBITS WHOM? ---', '(not saved yet)'];
      return ['--- WARM-UP: WHO ORBITS WHOM? ---', P.lineSaved + ' ' + P.order.map(function (k) { return O[k].name + ' ' + P.orbitsWord + ' ' + O[S.par[k]].name; }).join('; ') + '.'];
    });
    function cardH(k) {
      var o = O[k], cls = 'nc-ow-card' + (k === P.root ? ' root' : '') + (sel === k ? ' sel' : '');
      if (S.revealed && k !== P.root) cls += S.par[k] === P.truth[k] ? ' ok' : ' bad';
      return '<button type="button" class="' + cls + '" data-k="' + k + '"><img src="' + esc(o.img) + '" alt="' + esc(o.alt) + '" draggable="false"><span>' + esc(o.name) + '</span></button>';
    }
    function nodeH(k) {
      var kids = P.order.filter(function (c) { return S.par[c] === k; });
      return '<div class="nc-ow-node">' + cardH(k) + (kids.length ? '<div class="nc-ow-kids">' + kids.map(nodeH).join('') + '</div>' : '') + '</div>';
    }
    function attach(k, to) {
      if (S.saved || !k || k === P.root) return false;
      if (k === to) { g.querySelector('.nc-ow-now').innerHTML = hint(P.selfSay); ping(true); return false; }
      if (!inTree(to)) return false;
      if (isDesc(k, to)) { g.querySelector('.nc-ow-now').innerHTML = hint(P.loopSay); ping(true); return false; }
      S.par[k] = to; save(); ping();
      var nx = P.order.filter(function (c) { return !S.par[c]; })[0]; sel = nx || null; draw(); return true;
    }
    function draw() {
      var saved = !!S.saved;
      g.querySelector('.nc-ow-tree').innerHTML = nodeH(P.root);
      var left = P.order.filter(function (k) { return !S.par[k]; });
      g.querySelector('.nc-ow-tray').innerHTML = left.map(cardH).join('');
      g.querySelector('.nc-ow-tray').hidden = !left.length; g.querySelector('.nc-ow-trayk').hidden = !left.length;
      g.querySelector('.nc-ow-now').innerHTML = saved ? '' : (sel ? '👉 ' + esc(P.placeSay.replace('{n}', O[sel].name)) : '👆 ' + esc(P.pickSay));
      var ok = placed() === P.order.length, sv = g.querySelector('.nc-ow-save');
      sv.hidden = saved; sv.disabled = !ok;
      g.querySelector('.nc-ow-clear').hidden = saved || !placed();
      g.querySelector('.nc-ow-edit').hidden = !saved || !!S.revealed;
      g.querySelector('.nc-ow-sfb').innerHTML = saved ? '✅ ' + esc(S.revealed ? P.lockedNote : P.savedNote) : (ok ? '' : esc(P.needSay));
      g.querySelector('.nc-ow-truth').hidden = !S.revealed;
      if (S.revealed) { var v = score(); g.querySelector('.nc-ow-verdict').innerHTML = esc(P.truthSay.replace('{n}', v.good)) + (v.wrong.length ? '<br>' + v.wrong.map(function (k) { return esc(P.wrongSay.replace('{a}', O[k].name).replace('{b}', O[P.truth[k]].name)); }).join('<br>') : ''); }
      g.classList.toggle('nc-done', saved); g.classList.toggle('nc-ow-locked', saved);
      $$('.nc-ow-card', g).forEach(function (b) {
        b.disabled = saved;
        b.addEventListener('click', function () {
          if (S.saved || b.dataset.dragged) return;
          var k = b.dataset.k;
          if (sel && sel !== k && inTree(k)) { attach(sel, k); return; }
          if (k === P.root) { g.querySelector('.nc-ow-now').innerHTML = '👆 ' + esc(P.pickSay); ping(true); return; }
          sel = sel === k ? null : k; draw();
        });
        if (b.dataset.k !== P.root && !saved) ncDrag(b, '.nc-ow-tree .nc-ow-card', function (t) { attach(b.dataset.k, t.dataset.k); });
      });
      refresh();
    }
    g.querySelector('.nc-ow-clear').addEventListener('click', function () { if (S.saved) return; S.par = {}; sel = P.order[0]; save(); draw(); });
    g.querySelector('.nc-ow-save').addEventListener('click', function () { if (placed() < P.order.length) return; S.saved = 1; sel = null; save(); ping(); bind({ orbits: 1 }); note('🌳 ' + esc(P.savedNote)); draw(); });
    g.querySelector('.nc-ow-edit').addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:orbits', function () { S.revealed = 1; save(); draw(); });
    if (!S.saved) { var nx = P.order.filter(function (k) { return !S.par[k]; })[0]; sel = nx || null; }
    draw();
  }

  /* ───────────── Part 1: clue by clue, comet or planet? A meter moves with each clue (Herschel 1781) ───────────── */
  function buildClues() {
    var Q = D.clues; if (!Q) return;
    var host = $('.nc-src'); if (!host) throw new Error('source missing');
    store.clues = store.clues || {}; var S = store.clues; S.got = S.got || {}; S.i = S.i || 0;
    var g = mk('div', 'nc-g nc-cq');
    g.innerHTML = gameHead(Q.kicker, Q.title) + '<p class="nc-p">' + esc(Q.intro) + '</p>' + job(Q.job) +
      '<div class="nc-cq-meter" role="img"><span class="nc-cq-end l">☄️ ' + esc(Q.left) + '</span><div class="nc-cq-bar"><i class="nc-cq-needle"></i></div><span class="nc-cq-end r">' + esc(Q.right) + ' 🪐</span></div>' +
      '<div class="nc-cq-say"></div>' +
      '<div class="nc-cq-card"><div class="nc-cq-n"></div><div class="nc-cq-from"></div><blockquote class="nc-cq-clue"></blockquote></div>' +
      '<div class="nc-opts nc-cq-opts">' + Q.picks.map(function (p) { return '<button type="button" class="nc-opt nc-cq-o" data-k="' + p.k + '">' + esc(p.t) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-fb nc-cq-fb" aria-live="polite"></div>' +
      '<button type="button" class="nc-btn nc-cq-next" hidden>' + esc(Q.nextLabel) + '</button>' +
      '<ol class="nc-cq-done"></ol>' +
      '<div class="nc-cq-ask" hidden><div class="nc-q">' + esc(Q.q) + '</div><div class="nc-opts">' + Q.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-cq-f" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-cq-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-cq-wow" hidden><div class="nc-wow-k">' + esc(Q.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(Q.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(Q.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-cq-again" hidden>' + esc(Q.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Q.credit) + '</p>';
    after(host, g);
    var fb = g.querySelector('.nc-cq-fb'), N = Q.list.length;
    function all() { return Q.list.every(function (c, i) { return S.got[i]; }); }
    function pos() { var p = Q.start; Q.list.forEach(function (c, i) { if (S.got[i]) p += c.move; }); return Math.max(0, Math.min(1, p)); }
    function pickName(k) { return Q.picks.filter(function (p) { return p.k === k; })[0].t; }
    function draw() {
      var i = Math.min(S.i, N - 1), c = Q.list[i], p = pos();
      g.querySelector('.nc-cq-needle').style.left = (p * 100) + '%';
      g.querySelector('.nc-cq-meter').setAttribute('aria-label', 'Meter from comet to planet, now at ' + Math.round(p * 100) + ' percent toward planet');
      g.querySelector('.nc-cq-say').textContent = Object.keys(S.got).length ? '' : Q.startSay;
      g.querySelector('.nc-cq-n').textContent = 'Clue ' + (i + 1) + ' of ' + N;
      g.querySelector('.nc-cq-from').textContent = c.from;
      g.querySelector('.nc-cq-clue').textContent = c.clue;
      $$('.nc-cq-o', g).forEach(function (x) { x.disabled = !!S.got[i]; x.classList.toggle('ok', !!S.got[i] && x.dataset.k === c.k); });
      if (S.got[i]) fb.innerHTML = '✅ ' + esc(c.yes);
      g.querySelector('.nc-cq-next').hidden = !S.got[i] || i >= N - 1;
      g.querySelector('.nc-cq-done').innerHTML = Q.list.map(function (x, j) { return S.got[j] && j !== i ? '<li>✅ ' + esc(x.clue) + ' <b>' + esc(pickName(x.k)) + '</b></li>' : ''; }).join('');
      g.querySelector('.nc-cq-ask').hidden = !all();
      if (S.ans) { $$('.nc-cq-f', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!Q.opts[+x.dataset.i].ok); }); g.querySelector('.nc-cq-afb').innerHTML = '✅ ' + esc(Q.win); }
      g.querySelector('.nc-cq-wow').hidden = !S.ans;
      g.querySelector('.nc-cq-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    $$('.nc-cq-o', g).forEach(function (x) {
      x.addEventListener('click', function () {
        var i = S.i, c = Q.list[i]; if (S.got[i]) return;
        if (x.dataset.k === c.k) { S.got[i] = 1; save(); ping(); draw(); }
        else { shake(x); fb.innerHTML = hint(c.hints[x.dataset.k] || ''); }
      });
    });
    g.querySelector('.nc-cq-next').addEventListener('click', function () { if (S.i < N - 1) { S.i++; save(); fb.innerHTML = ''; draw(); } });
    $$('.nc-cq-f', g).forEach(function (x) {
      x.addEventListener('click', function () {
        if (S.ans) return; var o = Q.opts[+x.dataset.i];
        if (o.ok) { S.ans = 1; save(); ping(); bind({ clues: 1 }); note('🪐 ' + esc(Q.doneNote)); draw(); }
        else { shake(x); g.querySelector('.nc-cq-afb').innerHTML = hint(o.hint); }
      });
    });
    g.querySelector('.nc-cq-again').addEventListener('click', function () {
      S.got = {}; S.i = 0; S.ans = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-cq-afb').innerHTML = '';
      $$('.nc-cq-f', g).forEach(function (x) { x.disabled = false; x.classList.remove('ok'); }); draw();
    });
    EXTRA_LINES.push(function () { return ['--- PART 1: COMET OR PLANET? ---', S.ans ? Q.line : '(not finished yet)']; });
    draw();
  }

  /* ───────────── Part 2: walk the real-scale line (NASA distances; Sun to Earth = one step) ───────────── */
  function buildScale() {
    var Z = D.scale; if (!Z) return;
    var body = partBody(2);
    store.scale = store.scale || {}; var S = store.scale; S.found = S.found || {}; S.x = S.x || 0;
    var g = mk('div', 'nc-g nc-rs'), W = 4, timer = 0, last = 0;
    var planets = Z.planets;
    g.innerHTML = gameHead(Z.kicker, Z.title) + '<p class="nc-p">' + esc(Z.intro) + '</p>' + job(Z.job) +
      '<div class="nc-rs-guess"><div class="nc-q">' + esc(Z.guessQ) + '</div><div class="nc-opts">' + Z.guess.map(function (o, i) { return '<button type="button" class="nc-opt nc-rs-g" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-rs-gfb" aria-live="polite"></div></div>' +
      '<div class="nc-rs-walk" hidden>' +
        '<div class="nc-rs-view" aria-hidden="true"><div class="nc-rs-ruler"></div><div class="nc-rs-belt"><span>' + esc(Z.beltLabel) + '</span></div><div class="nc-rs-things"></div><span class="nc-rs-me">🚶</span></div>' +
        '<div class="nc-rs-ctl"><input type="range" class="nc-rs-range" min="0" max="' + Z.max + '" step="0.01" value="0" aria-label="Steps from the Sun"><button type="button" class="nc-btn nc-rs-go">' + esc(Z.walkLabel) + '</button></div>' +
        '<div class="nc-rs-read" aria-live="polite"><b class="nc-rs-steps"></b> · <span class="nc-rs-count"></span></div>' +
        '<div class="nc-rs-pop" aria-live="polite"></div>' +
        '<div class="nc-rs-mini" aria-hidden="true"><i class="nc-rs-mbar"></i><span class="nc-rs-msun">☀️</span><span class="nc-rs-mme"></span></div>' +
        '<p class="nc-ph-tag">' + esc(Z.modelTag) + '</p>' +
        '<div class="nc-rs-table"></div>' +
      '</div>' +
      '<div class="nc-rs-ask" hidden><p class="nc-p nc-rs-after"></p><div class="nc-q">' + esc(Z.q) + '</div><div class="nc-opts">' + Z.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-rs-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-rs-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-rs-wow" hidden><div class="nc-wow-k">' + esc(Z.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(Z.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(Z.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-rs-again" hidden>' + esc(Z.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Z.credit) + '</p>';
    body.appendChild(g);
    var view = g.querySelector('.nc-rs-view'), range = g.querySelector('.nc-rs-range');
    function fmt(v) { return v < 10 ? v.toFixed(2).replace(/0$/, '') : v.toFixed(1); }
    function nFound() { return planets.filter(function (p) { return S.found[p.k]; }).length; }
    function gText() { return S.g != null ? Z.guess[S.g].t : ''; }
    function stopWalk() { if (timer) { cancelAnimationFrame(timer); timer = 0; } g.querySelector('.nc-rs-go').textContent = Z.walkLabel; }
    function setX(x, user) {
      S.x = Math.max(0, Math.min(Z.max, x));
      var popped = null;
      planets.forEach(function (p) { if (!S.found[p.k] && S.x >= p.au) { S.found[p.k] = 1; popped = p; } });
      if (popped) { ping(); g.querySelector('.nc-rs-pop').innerHTML = '✨ ' + esc(Z.popSay.replace('{p}', popped.name).replace('{s}', fmt(popped.au)).replace('{mi}', popped.mi)); }
      if (popped && nFound() === planets.length) { bind({ scale: 1 }); stopWalk(); }
      save(); draw();
    }
    function render() {
      W = view.clientWidth && view.clientWidth < 520 ? 2 : 4;
      var x0 = S.x - W / 2, pct = function (v) { return ((v - x0) / W * 100).toFixed(2) + '%'; }, h = '';
      // the Sun's glowing edge at step 0, then each found planet at its true distance
      h += '<span class="nc-rs-sun" style="left:' + pct(0) + '"><img src="' + esc(Z.sunImg) + '" alt=""></span>';
      planets.forEach(function (p) { if (S.found[p.k] && Math.abs(p.au - S.x) < W) h += '<span class="nc-rs-pl" style="left:' + pct(p.au) + '"><img src="' + esc(p.img) + '" alt=""><b>' + esc(p.name) + '</b></span>'; });
      g.querySelector('.nc-rs-things').innerHTML = h;
      var r = ''; for (var s = Math.ceil(x0); s <= x0 + W; s++) if (s >= 0) r += '<span style="left:' + pct(s) + '">' + s + '</span>';
      g.querySelector('.nc-rs-ruler').innerHTML = r;
      var bl = g.querySelector('.nc-rs-belt'); bl.style.left = pct(Z.belt[0]); bl.style.width = (((Z.belt[1] - Z.belt[0]) / W) * 100).toFixed(2) + '%';
      var m = g.querySelector('.nc-rs-mini'); $$('.nc-rs-md', m).forEach(function (e) { e.remove(); });
      planets.forEach(function (p) { if (!S.found[p.k]) return; var e = mk('span', 'nc-rs-md', '<i></i>' + (p.au > 2 ? '<b>' + esc(p.name) + '</b>' : (p.k === 'mars' ? '<b class="nc-rs-in">' + esc(Z.innerLabel) + '</b>' : ''))); e.style.left = (p.au / Z.max * 100) + '%'; m.appendChild(e); });
      m.querySelector('.nc-rs-mme').style.left = (S.x / Z.max * 100) + '%';
    }
    function draw() {
      var walking = S.g != null, all = nFound() === planets.length;
      g.querySelector('.nc-rs-walk').hidden = !walking;
      $$('.nc-rs-g', g).forEach(function (x) { x.disabled = walking; x.classList.toggle('sel', walking && +x.dataset.i === S.g); });
      g.querySelector('.nc-rs-gfb').innerHTML = walking ? '📌 ' + esc(Z.guessSaved.replace('{g}', gText())) : '';
      range.value = S.x;
      g.querySelector('.nc-rs-steps').textContent = Z.stepsSay.replace('{s}', fmt(S.x));
      g.querySelector('.nc-rs-count').textContent = Z.foundSay.replace('{n}', nFound());
      g.querySelector('.nc-rs-table').innerHTML = nFound() ? '<div class="nc-mt-r nc-mt-rh"><span>' + Z.tableH.map(esc).join('</span><span>') + '</span></div>' +
        planets.filter(function (p) { return S.found[p.k]; }).map(function (p) { return '<div class="nc-mt-r' + (p.k === 'earth' ? ' me' : '') + '"><b>' + esc(p.name) + '</b><span>' + fmt(p.au) + '</span><span>' + esc(p.mi) + '</span></div>'; }).join('') : '';
      g.querySelector('.nc-rs-ask').hidden = !all;
      g.querySelector('.nc-rs-after').textContent = all ? Z.after.replace('{g}', gText().toLowerCase()) : '';
      if (S.ans) { $$('.nc-rs-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!Z.opts[+x.dataset.i].ok); }); g.querySelector('.nc-rs-afb').innerHTML = '✅ ' + esc(Z.win); }
      g.querySelector('.nc-rs-wow').hidden = !S.ans;
      g.querySelector('.nc-rs-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      render(); refresh();
    }
    $$('.nc-rs-g', g).forEach(function (x) { x.addEventListener('click', function () { if (S.g != null) return; S.g = +x.dataset.i; save(); ping(); draw(); }); });
    range.addEventListener('input', function () { stopWalk(); setX(parseFloat(range.value) || 0, true); });
    g.querySelector('.nc-rs-go').addEventListener('click', function () {
      if (timer) { stopWalk(); return; }
      if (S.x >= Z.max) setX(0);
      g.querySelector('.nc-rs-go').textContent = Z.stopLabel; last = 0;
      function tick(ts) {
        if (!last) last = ts; var dt = Math.min(0.1, (ts - last) / 1000); last = ts;
        var v = Math.max(0.3, S.x * 0.25) * (RM ? 2 : 1);
        setX(S.x + v * dt);
        if (S.x >= Z.max) { stopWalk(); return; }
        if (timer) timer = requestAnimationFrame(tick);
      }
      timer = requestAnimationFrame(tick);
    });
    $$('.nc-rs-o', g).forEach(function (x) {
      x.addEventListener('click', function () {
        if (S.ans) return; var o = Z.opts[+x.dataset.i];
        if (o.ok) { S.ans = 1; save(); ping(); note('🚶 ' + esc(Z.doneNote)); draw(); }
        else { shake(x); g.querySelector('.nc-rs-afb').innerHTML = hint(o.hint); }
      });
    });
    g.querySelector('.nc-rs-again').addEventListener('click', function () {
      stopWalk(); S.found = {}; S.x = 0; S.ans = 0; save(); g.querySelector('.nc-rs-afb').innerHTML = ''; g.querySelector('.nc-rs-pop').innerHTML = '';
      $$('.nc-rs-o', g).forEach(function (x) { x.disabled = false; x.classList.remove('ok'); }); draw();
    });
    EXTRA_LINES.push(function () { return ['--- PART 2: WALK THE REAL-SCALE LINE ---', S.ans ? Z.line + (S.g != null ? ' My guess was ' + gText().toLowerCase() + '.' : '') : '(not finished yet)']; });
    draw();
  }

  /* ───────────── Part 3: point the comet's tail at four stops on a model orbit ───────────── */
  function buildTails() {
    var T = D.tails; if (!T) return;
    var body = partBody(3);
    store.tails = store.tails || {}; var S = store.tails; S.ang = S.ang || {}; S.len = S.len || {}; S.ok = S.ok || {}; S.i = S.i || 0;
    var CX = 356, CY = 180, A = 236, B = 108, SX = CX - Math.sqrt(A * A - B * B), SY = CY, LEN = { none: 0, short: 44, long: 84 };
    var g = mk('div', 'nc-g nc-ct');
    g.innerHTML = gameHead(T.kicker, T.title) + '<p class="nc-p">' + esc(T.intro) + '</p>' + job(T.job) +
      '<div class="nc-ct-steps"></div>' +
      '<div class="nc-ct-stage"><svg viewBox="0 0 600 360" role="img" aria-label="' + esc(T.alt) + '"><rect width="600" height="360" rx="14" fill="#0b1533"/><g class="nc-ct-stars"></g>' +
        '<ellipse cx="' + CX + '" cy="' + CY + '" rx="' + A + '" ry="' + B + '" class="nc-ct-orbit"/><g class="nc-ct-arrows"></g>' +
        '<circle cx="' + SX.toFixed(1) + '" cy="' + SY + '" r="15" class="nc-ct-sun"/><text x="' + SX.toFixed(1) + '" y="' + (SY + 34) + '" class="nc-ct-lab">Sun</text>' +
        '<g class="nc-ct-old"></g><g class="nc-ct-now"></g></svg></div>' +
      '<div class="nc-opts nc-ct-lens">' + T.lens.map(function (l) { return '<button type="button" class="nc-opt nc-ct-l" data-k="' + l.k + '">' + esc(l.t) + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="nc-btn nc-ct-check">' + esc(T.checkLabel) + '</button><div class="nc-fb nc-ct-fb" aria-live="polite"></div>' +
      '<button type="button" class="nc-btn nc-ct-next" hidden>' + esc(T.nextLabel) + '</button>' +
      '<p class="nc-ph-tag">' + esc(T.modelTag) + '</p>' +
      '<figure class="nc-ct-photo" hidden><img src="' + esc(T.photo.img) + '" alt="' + esc(T.photo.alt) + '" loading="lazy"><figcaption>' + esc(T.photo.cap) + ' <span class="nc-credit">' + esc(T.photo.credit) + '</span></figcaption></figure>' +
      '<div class="nc-ct-ask" hidden><div class="nc-q">' + esc(T.q) + '</div><div class="nc-opts">' + T.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-ct-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-ct-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-ct-again" hidden>' + esc(T.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(T.credit) + '</p>';
    body.appendChild(g);
    var svg = g.querySelector('svg'), fb = g.querySelector('.nc-ct-fb'), N = T.stops.length;
    // a few fixed background stars (model)
    var st = ''; for (var k = 0; k < 40; k++) { var sx = (k * 137.5) % 600, sy = (k * 73.3 + 19) % 360; st += '<circle cx="' + sx.toFixed(1) + '" cy="' + sy.toFixed(1) + '" r="' + (k % 3 ? 0.9 : 1.4) + '"/>'; }
    svg.querySelector('.nc-ct-stars').innerHTML = st;
    function at(deg) { var r = deg * Math.PI / 180; return { x: CX + A * Math.cos(r), y: CY + B * Math.sin(r), r: r }; }
    function away(p) { return Math.atan2(p.y - SY, p.x - SX) * 180 / Math.PI; }
    function behind(p) { var vx = A * Math.sin(p.r), vy = -B * Math.cos(p.r); return Math.atan2(-vy, -vx) * 180 / Math.PI; }  // motion: the angle on the ellipse gets smaller
    function diff(a, b) { var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
    // little arrows along the path show which way the comet moves
    var ar = ''; [-75, 150, 60].forEach(function (dg) { var p = at(dg), q = at(dg - 6), an = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI; ar += '<path d="M -7 -5 L 4 0 L -7 5" transform="translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ') rotate(' + an.toFixed(1) + ')" class="nc-ct-arrow"/>'; });
    svg.querySelector('.nc-ct-arrows').innerHTML = ar;
    function tailH(p, ang, len, cls) {
      var L = LEN[len] || 0, r = ang * Math.PI / 180, x2 = p.x + L * Math.cos(r), y2 = p.y + L * Math.sin(r), h = '';
      if (L) h += '<path d="M ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' L ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" class="nc-ct-tail ' + (cls || '') + '" style="stroke-width:' + (len === 'long' ? 10 : 7) + '"/>';
      return h + '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="6.5" class="nc-ct-head ' + (cls || '') + '"/>';
    }
    function cur() { return Math.min(S.i, N - 1); }
    function draw() {
      var i = cur(), s = T.stops[i], p = at(s.deg), done = Object.keys(S.ok).length >= N;
      if (S.ang[i] == null) S.ang[i] = -90;
      var old = ''; T.stops.forEach(function (x, j) { var q = at(x.deg); old += '<text x="' + q.x.toFixed(1) + '" y="' + (q.y + (q.y < CY ? -14 : 24)).toFixed(1) + '" class="nc-ct-num">' + (j + 1) + '</text>'; if (S.ok[j] && j !== i) old += tailH(q, S.ang[j], S.len[j], 'done'); });
      svg.querySelector('.nc-ct-old').innerHTML = old;
      svg.querySelector('.nc-ct-now').innerHTML = done && S.ok[i] && S.ans ? tailH(p, S.ang[i], S.len[i], 'done') : tailH(p, S.ang[i], S.len[i] || 'short', S.ok[i] ? 'done' : 'live') + (S.ok[i] ? '' : '<circle cx="' + (p.x + 56 * Math.cos(S.ang[i] * Math.PI / 180)).toFixed(1) + '" cy="' + (p.y + 56 * Math.sin(S.ang[i] * Math.PI / 180)).toFixed(1) + '" r="9" class="nc-ct-grip" tabindex="0" role="slider" aria-label="Tail direction" aria-valuenow="' + Math.round(S.ang[i]) + '"/>');
      g.querySelector('.nc-ct-steps').innerHTML = T.stops.map(function (x, j) { return '<span class="' + (S.ok[j] ? 'ok' : '') + (j === i ? ' me' : '') + '">' + (S.ok[j] ? '✅ ' : '') + esc(x.name) + '</span>'; }).join('');
      $$('.nc-ct-l', g).forEach(function (x) { x.classList.toggle('sel', S.len[i] === x.dataset.k); x.disabled = !!S.ok[i]; });
      g.querySelector('.nc-ct-check').hidden = !!S.ok[i];
      g.querySelector('.nc-ct-next').hidden = !S.ok[i] || done;
      g.querySelector('.nc-ct-photo').hidden = !done; g.querySelector('.nc-ct-ask').hidden = !done;
      if (S.ans) { $$('.nc-ct-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!T.opts[+x.dataset.i].ok); }); g.querySelector('.nc-ct-afb').innerHTML = '✅ ' + esc(T.win); }
      g.querySelector('.nc-ct-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    function aim(e) {
      var i = cur(); if (S.ok[i]) return;
      var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * 600 / r.width, y = (e.clientY - r.top) * 360 / r.height, p = at(T.stops[i].deg);
      if (Math.abs(x - p.x) + Math.abs(y - p.y) < 4) return;
      S.ang[i] = Math.atan2(y - p.y, x - p.x) * 180 / Math.PI; draw();
    }
    svg.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || S.ok[cur()]) return; e.preventDefault(); aim(e);
      function mv(ev) { aim(ev); }
      function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); save(); }
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    svg.addEventListener('keydown', function (e) {
      var i = cur(), d = { ArrowLeft: -15, ArrowDown: -15, ArrowRight: 15, ArrowUp: 15 }[e.key]; if (!d || S.ok[i]) return;
      e.preventDefault(); S.ang[i] = (S.ang[i] || 0) + d; save(); draw(); var gp = svg.querySelector('.nc-ct-grip'); if (gp) gp.focus();
    });
    $$('.nc-ct-l', g).forEach(function (x) { x.addEventListener('click', function () { var i = cur(); if (S.ok[i]) return; S.len[i] = x.dataset.k; save(); draw(); }); });
    g.querySelector('.nc-ct-check').addEventListener('click', function () {
      var i = cur(), s = T.stops[i], p = at(s.deg);
      if (!S.len[i] || S.len[i] !== s.len) { ping(true); fb.innerHTML = hint(T.lenHint); return; }
      if (s.len !== 'none') {
        var dA = diff(S.ang[i], away(p));
        if (dA > T.tol) { ping(true); fb.innerHTML = hint(diff(S.ang[i], behind(p)) <= 35 ? T.backHint : T.dirHint); return; }
        S.ang[i] = away(p);   // snap to the true direction once it is close
      }
      S.ok[i] = 1; save(); ping(); fb.innerHTML = '✅ ' + esc(s.len === 'none' ? T.noneOk + ' ' + s.say : s.say); draw();
    });
    g.querySelector('.nc-ct-next').addEventListener('click', function () { if (S.i < N - 1) { S.i++; save(); fb.innerHTML = ''; draw(); } });
    $$('.nc-ct-o', g).forEach(function (x) {
      x.addEventListener('click', function () {
        if (S.ans) return; var o = T.opts[+x.dataset.i];
        if (o.ok) { S.ans = 1; save(); ping(); bind({ tails: 1 }); note('☄️ ' + esc(T.doneNote)); draw(); }
        else { shake(x); g.querySelector('.nc-ct-afb').innerHTML = hint(o.hint); }
      });
    });
    g.querySelector('.nc-ct-again').addEventListener('click', function () {
      S.ang = {}; S.len = {}; S.ok = {}; S.i = 0; S.ans = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-ct-afb').innerHTML = '';
      $$('.nc-ct-o', g).forEach(function (x) { x.disabled = false; x.classList.remove('ok'); }); draw();
    });
    EXTRA_LINES.push(function () { return ['--- PART 3: POINT THE COMET\'S TAIL ---', S.ans ? T.line : '(not finished yet)']; });
    draw();
  }

  /* ───────────── Part 4: build and run a yes/no sorting key on the six mystery objects ───────────── */
  function buildKey() {
    var K = D.keygame; if (!K) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    store.keygame = store.keygame || {}; var S = store.keygame;
    if (!S.slots) S.slots = K.slots.map(function (s) { return s.fixed || s.start || null; });
    var QK = {}; K.qs.forEach(function (q) { QK[q.k] = q; });
    var sel = null;
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-earth nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(K.icon) + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(K.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(K.cardIntro) + '</p><div class="nc-g nc-ky"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-ky');
    g.innerHTML = gameHead(K.kicker, K.title) + '<p class="nc-p">' + esc(K.intro) + '</p>' + job(K.job) +
      '<div class="nc-ky-objs">' + K.objs.map(function (o) { return '<figure><img src="' + esc(o.img) + '" alt="" loading="lazy"><figcaption>' + esc(o.name) + '</figcaption></figure>'; }).join('') + '</div>' +
      '<div class="nc-ky-now" aria-live="polite"></div>' +
      '<div class="nc-ky-pool"></div>' +
      '<ol class="nc-ky-slots"></ol>' +
      '<button type="button" class="nc-btn nc-ky-run">' + esc(K.runLabel) + '</button><div class="nc-fb nc-ky-fb" aria-live="polite"></div>' +
      '<div class="nc-ky-table"></div>' +
      '<div class="nc-reveal nc-ky-reveal" hidden><h5>' + esc(K.reveal.title) + '</h5><p class="nc-p nc-ky-verdict"></p></div>' +
      '<div class="nc-wow nc-ky-twist" hidden><div class="nc-wow-k">' + esc(K.twist.k) + '</div><blockquote class="nc-wow-q">' + esc(K.twist.head) + '</blockquote><button type="button" class="nc-cup-edit nc-ky-pluto">' + esc(K.twist.btn) + '</button><p class="nc-wow-nums nc-ky-pl" hidden>' + esc(K.twist.pluto) + '<br>' + esc(K.twist.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-ky-again" hidden>' + esc(K.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(K.credit) + '</p>';
    var fb = g.querySelector('.nc-ky-fb');
    function run() {
      return K.objs.map(function (o) {
        var path = [], bin = K.lastBin;
        for (var i = 0; i < S.slots.length; i++) { var q = QK[S.slots[i]], y = q.yes.indexOf(o.k) >= 0; path.push(y ? K.yesWord : K.noWord); if (y) { bin = K.slots[i].bin; break; } }
        return { o: o, path: path, bin: bin, ok: bin === o.is };
      });
    }
    function keyText() { return S.slots.map(function (k, i) { return (i + 1) + '. ' + QK[k].t + ' (yes: ' + K.slots[i].bin + ')'; }).join(' ') + ' Otherwise: ' + K.lastBin + '.'; }
    function draw() {
      var used = {}; S.slots.forEach(function (k) { if (k) used[k] = 1; });
      g.querySelector('.nc-ky-pool').innerHTML = K.qs.map(function (q) { return '<button type="button" class="nc-opt nc-ky-q' + (sel === q.k ? ' sel' : '') + (used[q.k] ? ' used' : '') + '" data-k="' + q.k + '"' + (S.ok ? ' disabled' : '') + '>' + esc(q.t) + '</button>'; }).join('');
      g.querySelector('.nc-ky-slots').innerHTML = K.slots.map(function (s, i) {
        var k = S.slots[i];
        return '<li><button type="button" class="nc-ky-slot' + (s.fixed ? ' fixed' : '') + (k ? ' full' : '') + '" data-i="' + i + '"' + (S.ok || s.fixed ? ' disabled' : '') + '>' + (k ? esc(QK[k].t) : '＿＿＿') + '</button><span class="nc-ky-bin">' + esc(K.yesWord) + ' ➜ <b>' + esc(s.bin) + '</b> · ' + esc(K.noWord) + ' ⬇</span></li>';
      }).join('') + '<li class="nc-ky-last">' + esc(K.lastSay) + ' <b>' + esc(K.lastBin) + '</b></li>';
      g.querySelector('.nc-ky-now').innerHTML = S.ok ? '' : '👆 ' + esc(K.pickSay);
      g.querySelector('.nc-ky-run').hidden = !!S.ok;
      var R = S.ran ? run() : null;
      g.querySelector('.nc-ky-table').innerHTML = R ? '<div class="nc-mt-r nc-mt-rh"><span>' + K.tableH.map(esc).join('</span><span>') + '</span></div>' + R.map(function (r) { return '<div class="nc-mt-r ' + (r.ok ? 'ok' : 'bad') + '"><b>' + esc(r.o.name) + '</b><span>' + esc(r.path.join(', ')) + '</span><span>' + (r.ok ? '✅ ' : '❌ ') + esc(r.bin) + '</span></div>'; }).join('') : '';
      if (S.ok) {
        fb.innerHTML = '✅ ' + esc(K.allOk);
        var v = window.NC_ORBITS && window.NC_ORBITS();
        g.querySelector('.nc-ky-verdict').innerHTML = v ? esc(K.reveal.score.replace('{n}', v.good)) + ' ' + esc(v.good === 7 ? K.reveal.good : K.reveal.fix) : esc(K.reveal.notSaved);
      }
      g.querySelector('.nc-ky-reveal').hidden = !S.ok; g.querySelector('.nc-ky-twist').hidden = !S.ok; g.querySelector('.nc-ky-again').hidden = !S.ok;
      g.querySelector('.nc-ky-pl').hidden = !S.pluto;
      g.classList.toggle('nc-done', !!S.ok);
      $$('.nc-ky-q', g).forEach(function (b) { b.addEventListener('click', function () { if (S.ok) return; sel = sel === b.dataset.k ? null : b.dataset.k; draw(); }); });
      $$('.nc-ky-slot', g).forEach(function (b) {
        b.addEventListener('click', function () {
          var i = +b.dataset.i; if (S.ok || K.slots[i].fixed) return;
          if (sel) { S.slots = S.slots.map(function (k) { return k === sel ? null : k; }); S.slots[i] = sel; sel = null; ping(); }
          else S.slots[i] = null;
          S.ran = 0; fb.innerHTML = ''; save(); draw();
        });
      });
      refresh();
    }
    g.querySelector('.nc-ky-run').addEventListener('click', function () {
      if (S.slots.some(function (k) { return !k; })) { ping(true); fb.innerHTML = hint(K.emptySay); return; }
      S.ran = 1; var R = run(), bad = R.filter(function (r) { return !r.ok; }).length;
      if (!bad) {
        S.ok = 1; save(); ping(); bind({ keygame: keyText() }); note('🗝️ ' + esc(K.doneNote));
        try { store.orbits = store.orbits || {}; if (store.orbits.saved) { store.orbits.revealed = 1; save(); document.dispatchEvent(new Event('nc:orbits')); } } catch (e) {}
      } else {
        ping(true); save();
        fb.innerHTML = hint(K.someBad.replace('{n}', bad) + (S.slots.indexOf('big') >= 0 ? ' ' + K.stuckHint : ''));
      }
      draw();
    });
    g.querySelector('.nc-ky-pluto').addEventListener('click', function () { S.pluto = 1; save(); ping(); draw(); });
    g.querySelector('.nc-ky-again').addEventListener('click', function () { S.slots = K.slots.map(function (s) { return s.fixed || s.start || null; }); S.ok = 0; S.ran = 0; S.pluto = 0; save(); fb.innerHTML = ''; draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 4: MY SORTING KEY ---', S.ok ? K.line.replace('{key}', keyText()) : '(not finished yet)']; });
    draw();
  }

  var L = window.NC_LESSON = window.NC_LESSON || [];
  [['orbits', buildOrbits], ['clues', buildClues], ['scale', buildScale], ['tails', buildTails], ['keygame', buildKey]].forEach(function (m) {
    L.push({ key: m[0], build: function (NC) { use(NC); m[1](); } });
  });
})();
