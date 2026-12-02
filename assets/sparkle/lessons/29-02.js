/* Notebook Chain · 29.02 games (Edmond Halley, "An Account of the Circulation of the Watry Vapours of the Sea, and of the Cause of Springs,"
   Philosophical Transactions vol. 16, 1691, pp. 471–472: vapor to the mountains, springs, rivers, St Helena's dew, every particle returned to the sea).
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
  function timeTxt(y) {   // years -> friendly text
    if (y < 1 / 12) { var d = Math.max(1, Math.round(y * 365)); return d + (d === 1 ? ' day' : ' days'); }
    if (y < 1) { var m = Math.max(1, Math.round(y * 12)); return m + (m === 1 ? ' month' : ' months'); }
    var r = y < 10 ? Math.round(y * 10) / 10 : Math.round(y); return r.toLocaleString('en-US') + (r === 1 ? ' year' : ' years');
  }

  /* ───────────── Warm-Up: pick the places a model needs, star the biggest (predict) ───────────── */
  function buildPicks() {
    var P = D.picks; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.picks = store.picks || {}; var S = store.picks; S.on = S.on || {};
    var C = P.cards;
    function name(k) { var c = C.filter(function (x) { return x.k === k; })[0]; return c ? c.name : '—'; }
    function n() { return C.filter(function (c) { return S.on[c.k]; }).length; }
    function ready() { return n() >= 2 && !!S.star; }
    var g = mk('div', 'nc-g nc-pc');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-pc-read" aria-live="polite"></div>' +
      '<div class="nc-pc-grid">' + C.map(function (c) {
        return '<div class="nc-pc-card" data-k="' + c.k + '"><button type="button" class="nc-pc-pick" data-k="' + c.k + '" aria-pressed="false"><img src="' + esc(c.img) + '" alt="' + esc(c.alt) + '" loading="lazy" draggable="false"><span class="nc-pc-nm">' + esc(c.name) + '</span><i class="nc-pc-tick" aria-hidden="true">✓</i></button>' +
          '<button type="button" class="nc-pc-star" data-k="' + c.k + '" aria-label="Star ' + esc(c.name) + ' as the biggest">☆</button></div>';
      }).join('') + '</div>' +
      '<div class="nc-pc-truth" hidden><p class="nc-p"><b>' + esc(P.truthAll) + '</b></p><p class="nc-p">' + esc(P.truthBig) + '</p></div>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>' +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-pc-save">' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-pc-edit" hidden>' + esc(P.editLabel) + '</button><div class="nc-fb nc-pc-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    setPredLine(function () {
      if (!S.saved) return [P.lineHead, '(not saved yet)'];
      var l = ['My picks: ' + C.filter(function (c) { return S.on[c.k]; }).map(function (c) { return c.name.toLowerCase(); }).join(', ') + '. Biggest (my star): ' + name(S.star).toLowerCase() + '.'];
      if (S.revealed) l.push('Real: all 8 are reservoirs; the ocean is biggest (about 97% of Earth\'s water).');
      return [P.lineHead].concat(l);
    });
    function draw() {
      var saved = !!S.saved;
      $$('.nc-pc-card', g).forEach(function (cd) {
        var k = cd.dataset.k, on = !!S.on[k], st = S.star === k;
        cd.classList.toggle('on', on); cd.classList.toggle('star', st); cd.classList.toggle('real', !!S.revealed);
        cd.querySelector('.nc-pc-pick').setAttribute('aria-pressed', on ? 'true' : 'false'); cd.querySelector('.nc-pc-pick').disabled = saved;
        var sb = cd.querySelector('.nc-pc-star'); sb.textContent = st ? '★' : '☆'; sb.disabled = saved;
      });
      g.querySelector('.nc-pc-read').textContent = P.countSay.replace('{n}', n()).replace('{b}', S.star ? name(S.star) : '—');
      var sv = g.querySelector('.nc-pc-save'); sv.hidden = saved; sv.disabled = !ready();
      g.querySelector('.nc-pc-edit').hidden = !saved || !!S.revealed;
      g.querySelector('.nc-pc-sfb').innerHTML = saved ? '✅ ' + esc(S.revealed ? P.lockedNote : P.savedNote) : (ready() ? '' : esc(P.needSay));
      g.querySelector('.nc-pc-truth').hidden = !S.revealed;
      g.classList.toggle('nc-done', saved); g.classList.toggle('nc-pc-locked', saved);
      refresh();
    }
    $$('.nc-pc-pick', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; var k = b.dataset.k; S.on[k] = S.on[k] ? 0 : 1; if (!S.on[k] && S.star === k) S.star = null; save(); ping(); draw(); }); });
    $$('.nc-pc-star', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; var k = b.dataset.k; S.star = S.star === k ? null : k; if (S.star) S.on[k] = 1; save(); ping(); draw(); }); });
    g.querySelector('.nc-pc-save').addEventListener('click', function () { if (S.saved || !ready()) return; S.saved = 1; save(); ping(); bind({ picks: 1 }); note('📸 ' + esc(P.savedNote)); draw(); });
    g.querySelector('.nc-pc-edit').addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:map', function () { if (!S.saved) return; S.revealed = 1; save(); draw(); });
    draw();
  }

  /* ───────────── Part 1: wipe the dew off Halley's telescope glass for one model hour ───────────── */
  function buildLens() {
    var W = D.dewlens; if (!W) return;
    var host = $('.nc-src'); if (!host) throw new Error('source missing');
    store.dewlens = store.dewlens || {}; var S = store.dewlens;
    var live = null, timer = null, TICK = 100, FOGT = W.secsPerFog * 1000, TOTAL = W.fogs * FOGT;
    var g = mk('div', 'nc-g nc-dew');
    var stars = '';
    [[22, 30], [64, 22], [40, 58], [76, 66], [30, 78], [55, 40], [84, 38], [16, 52]].forEach(function (p, i) { stars += '<i class="nc-dew-s" style="left:' + p[0] + '%;top:' + p[1] + '%;animation-delay:' + (i * 0.3) + 's"></i>'; });
    g.innerHTML = gameHead(W.kicker, W.title) + '<p class="nc-p">' + esc(W.intro) + '</p>' + job(W.job) +
      '<div class="nc-dew-lab"><div class="nc-dew-lens" role="img" aria-label="The telescope glass: a round view of the night sky that fogs with dew drops."><div class="nc-dew-sky">' + stars + '</div><div class="nc-dew-fog"></div><div class="nc-dew-drops"></div></div>' +
        '<div class="nc-dew-side"><div class="nc-dew-clock" aria-live="polite"></div><div class="nc-dew-wipes"></div><div class="nc-dew-seen"></div>' +
          '<button type="button" class="nc-btn nc-dew-start">' + esc(W.startLabel) + '</button><button type="button" class="nc-cup-edit nc-dew-wipe" disabled>' + esc(W.wipeLabel) + '</button></div></div>' +
      '<div class="nc-fb nc-dew-fb" aria-live="polite"></div>' +
      '<p class="nc-ph-tag">' + esc(W.modelTag) + '</p>' +
      '<div class="nc-dew-ask" hidden><div class="nc-q">' + esc(W.q) + '</div>' + optsH(W.opts, 'nc-dew-o') + '<div class="nc-fb nc-dew-afb" aria-live="polite"></div></div>' +
      wowH(W.wow, 'nc-dew-wow') +
      '<button type="button" class="nc-cup-edit nc-dew-again" hidden>' + esc(W.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(W.credit) + '</p>';
    after(host, g);
    var fb = g.querySelector('.nc-dew-fb'), lens = g.querySelector('.nc-dew-lens'), dropsEl = g.querySelector('.nc-dew-drops');
    var dropsH = ''; for (var i = 0; i < 46; i++) dropsH += '<b style="left:' + ((i * 37) % 96 + 2) + '%;top:' + ((i * 53) % 92 + 3) + '%;width:' + (6 + (i * 7) % 9) + 'px;height:' + (6 + (i * 7) % 9) + 'px"></b>';
    dropsEl.innerHTML = dropsH;
    function view() {
      var done = !!S.done, L = live;
      var fog = L ? L.fog : (done ? 0 : 0), t = L ? L.t : (done ? TOTAL : 0);
      g.querySelector('.nc-dew-fog').style.opacity = String(Math.min(0.92, fog * 0.92));
      dropsEl.style.opacity = String(Math.min(1, fog * 1.1));
      lens.classList.toggle('fogged', !!(L && fog >= 1));
      g.querySelector('.nc-dew-clock').textContent = W.clockSay.replace('{m}', Math.min(60, Math.floor(t / TOTAL * 60)));
      g.querySelector('.nc-dew-wipes').textContent = W.wipeSay.replace('{n}', L ? L.wipes : (S.wipes || 0));
      g.querySelector('.nc-dew-seen').textContent = W.starSay.replace('{n}', L ? L.seen : (S.seen || 0));
      g.querySelector('.nc-dew-start').hidden = !!L || done;
      g.querySelector('.nc-dew-wipe').disabled = !L;
      g.querySelector('.nc-dew-ask').hidden = !done;
      if (S.ans) { lockOpts(g, 'nc-dew-o', W.opts, true); g.querySelector('.nc-dew-afb').innerHTML = '✅ ' + esc(W.win); }
      g.querySelector('.nc-dew-wow').hidden = !S.ans;
      g.querySelector('.nc-dew-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    function wipe() {
      if (!live || live.fog < 0.25) return;
      live.fog = 0; live.wipes++; fb.textContent = W.clearSay; ping(); view();
    }
    function tick() {
      var L = live; if (!L) return;
      L.t += TICK; L.fog = Math.min(1, L.fog + TICK / FOGT);
      if (L.fog < 1) { L.acc += TICK; if (L.acc >= 1000) { L.acc = 0; L.seen++; } }
      else fb.innerHTML = hint(W.foggedSay);
      if (L.t >= TOTAL) {
        clearInterval(timer); timer = null; S.done = 1; S.wipes = L.wipes; S.seen = L.seen; live = null; save(); ping();
        fb.textContent = W.doneSay.replace('{n}', S.wipes);
      }
      view();
    }
    g.querySelector('.nc-dew-start').addEventListener('click', function () {
      if (live || S.done) return; live = { t: 0, fog: 0, wipes: 0, seen: 0, acc: 0 }; fb.textContent = '';
      timer = setInterval(tick, TICK); ping(); view();
    });
    g.querySelector('.nc-dew-wipe').addEventListener('click', wipe);
    lens.addEventListener('pointerdown', function (e) {
      if (!live) return; e.preventDefault(); var sx = e.clientX, sy = e.clientY, dist = 0;
      function mv(ev) { dist += Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy); sx = ev.clientX; sy = ev.clientY; if (dist > 60) { dist = 0; wipe(); } }
      function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); }
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    wireOpts(g, 'nc-dew-o', W.opts, function () { return !!S.ans; }, '.nc-dew-afb', function () { S.ans = 1; save(); ping(); bind({ dewlens: 1 }); note('🔭 ' + esc(W.doneNote)); view(); });
    g.querySelector('.nc-dew-again').addEventListener('click', function () {
      S.done = 0; S.ans = 0; S.wipes = 0; S.seen = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-dew-afb').innerHTML = ''; lockOpts(g, 'nc-dew-o', W.opts, false); view();
    });
    EXTRA_LINES.push(function () { return ['--- PART 1: WIPE HALLEY\'S LENS ---', S.ans ? W.line.replace('{n}', S.wipes) : '(not finished yet)']; });
    view();
  }

  /* ───────────── Part 2: stamp S, L or G on six spots of a real glacier photo ───────────── */
  function buildStamps() {
    var T = D.stamps; if (!T) return;
    var body = partBody(2);
    store.stamps = store.stamps || {}; var S = store.stamps; S.at = S.at || {};
    var SP = T.spots, SL = T.stampsList;
    function sname(k) { return SL.filter(function (s) { return s.k === k; })[0].t; }
    var g = mk('div', 'nc-g nc-stp');
    g.innerHTML = gameHead(T.kicker, T.title) + '<p class="nc-p">' + esc(T.intro) + '</p>' + job(T.job) +
      '<div class="nc-stp-tools" role="group" aria-label="Stamps">' + SL.map(function (s) { return '<button type="button" class="nc-stp-tool" data-s="' + s.k + '" style="--sc:' + s.c + '">' + esc(s.t) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-stp-photo"><img src="' + esc(T.img) + '" alt="' + esc(T.alt) + '" width="' + T.w + '" height="' + T.h + '" draggable="false">' +
        SP.map(function (p) { return '<button type="button" class="nc-stp-spot" data-k="' + p.k + '" style="left:' + (p.x * 100) + '%;top:' + (p.y * 100) + '%" aria-label="Spot ' + p.n + ': ' + esc(p.name) + '"><span class="nc-stp-n">' + p.n + '</span><span class="nc-stp-marks"></span></button>'; }).join('') +
      '</div><p class="nc-credit">' + esc(T.photoCredit) + '</p>' +
      '<ul class="nc-stp-list">' + SP.map(function (p) { return '<li data-k="' + p.k + '"><b>' + p.n + '</b> ' + esc(p.name) + ': <span class="nc-stp-got">—</span></li>'; }).join('') + '</ul>' +
      '<button type="button" class="nc-btn nc-stp-check">' + esc(T.checkLabel) + '</button><div class="nc-fb nc-stp-fb" aria-live="polite"></div>' +
      '<div class="nc-stp-ask" hidden><div class="nc-q">' + esc(T.q) + '</div>' + optsH(T.opts, 'nc-stp-o') + '<div class="nc-fb nc-stp-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-stp-again" hidden>' + esc(T.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(T.credit) + '</p>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-stp-fb');
    function good(p) { var a = S.at[p.k] || []; return p.need.every(function (s) { return a.indexOf(s) >= 0; }) && a.every(function (s) { return p.ok.indexOf(s) >= 0; }); }
    function bonus() { return SP.filter(function (p) { var a = S.at[p.k] || []; return a.length > 1 && good(p); }).length; }
    function view() {
      var ok = !!S.ok;
      $$('.nc-stp-tool', g).forEach(function (b) { b.classList.toggle('sel', S.sel === b.dataset.s); b.disabled = ok; b.setAttribute('aria-pressed', S.sel === b.dataset.s ? 'true' : 'false'); });
      $$('.nc-stp-spot', g).forEach(function (b) {
        var k = b.dataset.k, a = S.at[k] || []; b.disabled = ok;
        b.querySelector('.nc-stp-marks').innerHTML = a.map(function (s) { var c = SL.filter(function (x) { return x.k === s; })[0].c; return '<i style="--sc:' + c + '">' + s + '</i>'; }).join('');
        b.classList.toggle('bad', !!S.tried && !good(SP.filter(function (p) { return p.k === k; })[0]));
      });
      $$('.nc-stp-list li', g).forEach(function (li) { var a = S.at[li.dataset.k] || []; li.querySelector('.nc-stp-got').textContent = a.length ? a.join(' + ') : '—'; });
      g.querySelector('.nc-stp-check').hidden = ok;
      g.querySelector('.nc-stp-ask').hidden = !ok;
      if (S.ans) { lockOpts(g, 'nc-stp-o', T.opts, true); g.querySelector('.nc-stp-afb').innerHTML = '✅ ' + esc(T.win); }
      g.querySelector('.nc-stp-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    $$('.nc-stp-tool', g).forEach(function (b) { b.addEventListener('click', function () { if (S.ok) return; S.sel = b.dataset.s; fb.textContent = T.pickSay.replace('{s}', sname(S.sel)); save(); ping(); view(); }); });
    $$('.nc-stp-spot', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.ok) return;
        if (!S.sel) { shake(b); fb.innerHTML = hint(T.noStamp); return; }
        var a = S.at[b.dataset.k] = S.at[b.dataset.k] || [], i = a.indexOf(S.sel);
        if (i >= 0) a.splice(i, 1); else a.push(S.sel);
        a.sort(); save(); ping(); view();
      });
    });
    g.querySelector('.nc-stp-check').addEventListener('click', function () {
      if (S.ok) return; S.tried = 1;
      var bad = SP.filter(function (p) { return !good(p); });
      if (bad.length) { ping(true); fb.innerHTML = hint(T.missSay.replace('{list}', bad.map(function (p) { return p.n + ' (' + p.name + '): ' + p.hint; }).join(' '))); save(); view(); return; }
      S.ok = 1; save(); ping(); fb.innerHTML = esc(T.goodSay) + ' ' + esc(T.bonusSay.replace('{n}', bonus())); view();
    });
    wireOpts(g, 'nc-stp-o', T.opts, function () { return !!S.ans; }, '.nc-stp-afb', function () { S.ans = 1; save(); ping(); bind({ stamps: 1 }); note('🖋 ' + esc(T.doneNote)); view(); });
    g.querySelector('.nc-stp-again').addEventListener('click', function () {
      S.at = {}; S.ok = 0; S.ans = 0; S.tried = 0; S.sel = null; save(); fb.innerHTML = ''; g.querySelector('.nc-stp-afb').innerHTML = ''; lockOpts(g, 'nc-stp-o', T.opts, false); view();
    });
    if (S.ok) fb.innerHTML = esc(T.goodSay);
    EXTRA_LINES.push(function () { return ['--- PART 2: SOLID, LIQUID OR GAS? ---', S.ans ? T.line : '(not finished yet)']; });
    view();
  }

  /* ───────────── Part 3: route a drop from the glacier to the sea; find a fast and a slow route ───────────── */
  function buildRoute() {
    var R = D.route; if (!R) return;
    var body = partBody(3);
    store.route = store.route || {}; var S = store.route; S.path = S.path || ['glacier']; if (S.t == null) S.t = 0;
    var NN = R.nodes;
    function rTxt(p) { return p.map(function (k) { return NN[k].icon + ' ' + NN[k].name; }).join(' → '); }
    var g = mk('div', 'nc-g nc-rt');
    g.innerHTML = gameHead(R.kicker, R.title) + '<p class="nc-p">' + esc(R.intro) + '</p>' + job(R.job) +
      '<div class="nc-rt-lab"><div class="nc-rt-at"></div><div class="nc-rt-moves"></div></div>' +
      '<div class="nc-rt-path" aria-live="polite"></div><div class="nc-rt-time"></div>' +
      '<div class="nc-fb nc-rt-fb" aria-live="polite"></div>' +
      '<button type="button" class="nc-cup-edit nc-rt-new" hidden>' + esc(R.againRoute) + '</button>' +
      '<div class="nc-rt-found"><div class="nc-rt-fast">⚡ —</div><div class="nc-rt-slow">🐢 —</div></div>' +
      '<div class="nc-rt-bars" hidden><div class="nc-q">' + esc(R.bars.title) + '</div><div class="nc-rt-rows"></div><p class="nc-ph-tag">' + esc(R.bars.note) + '</p></div>' +
      '<div class="nc-rt-ask" hidden><div class="nc-q">' + esc(R.q) + '</div>' + optsH(R.opts, 'nc-rt-o') + '<div class="nc-fb nc-rt-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-rt-again" hidden>' + esc(R.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(R.credit) + '</p>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-rt-fb');
    var mx = Math.log10(R.bars.rows[R.bars.rows.length - 1][2]);
    g.querySelector('.nc-rt-rows').innerHTML = R.bars.rows.map(function (r) { var w = Math.max(4, Math.log10(r[2]) / mx * 100); return '<div class="nc-rt-row"><span>' + esc(r[0]) + '</span><i style="width:' + w.toFixed(1) + '%"></i><em>' + esc(r[1]) + '</em></div>'; }).join('');
    function here() { return S.path[S.path.length - 1]; }
    function both() { return !!S.fast && !!S.slow; }
    function view() {
      var k = here(), n = NN[k], arrived = k === 'ocean';
      g.querySelector('.nc-rt-at').innerHTML = '<span class="nc-rt-icon">' + n.icon + '</span><b>' + esc(n.name) + '</b>' + (n.stayTxt && S.path.length > 1 ? '<small>stays ' + esc(n.stayTxt) + '</small>' : '');
      g.querySelector('.nc-rt-moves').innerHTML = arrived ? '' : (R.moves[k] || []).map(function (m, i) { return '<button type="button" class="nc-opt nc-rt-m" data-i="' + i + '">' + NN[m[0]].icon + ' ' + esc(m[2]) + ' <small>(' + esc(m[1]) + ')</small></button>'; }).join('');
      $$('.nc-rt-m', g).forEach(function (b) { b.addEventListener('click', function () { go(+b.dataset.i); }); });
      g.querySelector('.nc-rt-path').textContent = R.pathSay.replace('{r}', rTxt(S.path));
      g.querySelector('.nc-rt-time').textContent = R.timeSay.replace('{t}', timeTxt(S.t));
      g.querySelector('.nc-rt-new').hidden = !arrived || both();
      g.querySelector('.nc-rt-fast').textContent = '⚡ ' + (S.fast ? S.fast.txt + ' (' + S.fast.route + ')' : '—');
      g.querySelector('.nc-rt-slow').textContent = '🐢 ' + (S.slow ? S.slow.txt + ' (' + S.slow.route + ')' : '—');
      g.querySelector('.nc-rt-bars').hidden = !both();
      g.querySelector('.nc-rt-ask').hidden = !both();
      if (S.ans) { lockOpts(g, 'nc-rt-o', R.opts, true); g.querySelector('.nc-rt-afb').innerHTML = '✅ ' + esc(R.win); }
      g.querySelector('.nc-rt-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    function go(i) {
      var k = here(); if (k === 'ocean' || S.ans) return;
      var m = R.moves[k][i]; if (!m) return;
      if (S.path.length > 1) S.t += NN[k].stay;   // the starting glacier's time is not counted: the drop starts as it leaves
      S.path.push(m[0]); ping();
      if (m[0] === 'ocean') {
        var tt = timeTxt(S.t), route = S.path.map(function (x) { return NN[x].name.toLowerCase(); }).join(' → ');
        if (S.t < R.fast) { S.fast = { txt: tt, route: route }; fb.textContent = R.fastSay.replace('{t}', tt); }
        else if (S.t > R.slow) { S.slow = { txt: tt, route: route }; fb.textContent = R.slowSay.replace('{t}', tt); }
        else fb.textContent = R.midSay.replace('{t}', tt);
        if (!both()) fb.textContent += ' ' + R.needBoth;
      } else fb.textContent = '';
      save(); view();
    }
    g.querySelector('.nc-rt-new').addEventListener('click', function () { S.path = ['glacier']; S.t = 0; save(); fb.textContent = ''; ping(); view(); });
    wireOpts(g, 'nc-rt-o', R.opts, function () { return !!S.ans; }, '.nc-rt-afb', function () { S.ans = 1; save(); ping(); bind({ route: 1 }); note('🧭 ' + esc(R.doneNote)); view(); });
    g.querySelector('.nc-rt-again').addEventListener('click', function () {
      S.path = ['glacier']; S.t = 0; S.fast = null; S.slow = null; S.ans = 0; save(); fb.textContent = ''; g.querySelector('.nc-rt-afb').innerHTML = ''; lockOpts(g, 'nc-rt-o', R.opts, false); view();
    });
    EXTRA_LINES.push(function () { return ['--- PART 3: ROUTE A DROP TO THE SEA ---', S.ans ? R.line.replace('{f}', S.fast.txt + ' (' + S.fast.route + ')').replace('{s}', S.slow.txt + ' (' + S.slow.route + ')') : '(not finished yet)']; });
    view();
  }

  /* ───────────── Part 4: build a labeled arrow model and test that every path reaches the sea ───────────── */
  function buildMapper() {
    var M = D.mapper; if (!M) return;
    var g = partCard(4, M.icon, M.cardTitle, M.cardIntro, 'nc-map');
    store.mapper = store.mapper || {}; var S = store.mapper; S.arrows = S.arrows || []; S.states = S.states || {};
    var NS = M.nodes, VW = 680, VH = 400, BW = 128, BH = 42, from = null, selA = -1;
    function node(k) { return NS.filter(function (n) { return n.k === k; })[0]; }
    function nm(k) { return node(k).name; }
    function valid(a) { var v = M.valid[a.f + '>' + a.t]; return !!(a.l && v && v.indexOf(a.l) >= 0); }
    g.innerHTML = gameHead(M.kicker, M.title) + '<p class="nc-p">' + esc(M.intro) + '</p>' + job(M.job) +
      '<div class="nc-map-stage"><svg viewBox="0 0 ' + VW + ' ' + VH + '" role="img" aria-label="Your water cycle model: seven places you can connect with labeled arrows.">' +
        '<defs><marker id="nc-map-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#0E1C42"/></marker>' +
        '<marker id="nc-map-ahb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#e0453a"/></marker></defs>' +
        '<rect x="0" y="0" width="' + VW + '" height="' + VH + '" fill="#eaf4fc"/>' +
        '<path d="M 0 300 L 220 300 L 260 ' + VH + ' L 0 ' + VH + ' Z" fill="#cfe3f7"/><path d="M 220 300 L 300 230 L 620 120 L 680 160 L 680 ' + VH + ' L 260 ' + VH + ' Z" fill="#dfe9d2"/>' +
        '<path d="M 300 318 L 680 300 L 680 ' + VH + ' L 260 ' + VH + ' Z" fill="#cdb79a" opacity=".55"/>' +
        '<g class="nc-map-sun" opacity=".18"><circle cx="58" cy="52" r="26" fill="#ffc94d"/><text x="58" y="58" text-anchor="middle" font-size="18">☀️</text></g>' +
        '<g class="nc-map-arrows"></g><g class="nc-map-nodes"></g></svg></div>' +
      '<div class="nc-fb nc-map-fb" aria-live="polite"></div>' +
      '<div class="nc-map-pick" hidden><div class="nc-map-pickh"></div><div class="nc-map-lbs">' + M.labels.map(function (l) { return '<button type="button" class="nc-map-lb" data-l="' + esc(l) + '">' + esc(l) + '</button>'; }).join('') + '</div><button type="button" class="nc-cup-edit nc-map-del">' + esc(M.delLabel) + '</button></div>' +
      '<div class="nc-map-states">' + NS.map(function (n) { return '<div class="nc-map-sr" data-k="' + n.k + '"><span>' + n.icon + ' ' + esc(n.name) + '</span>' + ['S', 'L', 'G'].map(function (s) { return '<button type="button" class="nc-map-sb" data-k="' + n.k + '" data-s="' + s + '" aria-pressed="false">' + s + '</button>'; }).join('') + '</div>'; }).join('') + '</div>' +
      '<div class="nc-map-row"><button type="button" class="nc-cup-edit nc-map-sunb">' + esc(M.sunLabel) + '</button><button type="button" class="nc-btn nc-map-test">' + esc(M.testLabel) + '</button></div>' +
      '<div class="nc-fb nc-map-tfb" aria-live="polite"></div>' +
      '<div class="nc-map-cmp" hidden><div class="nc-q">' + esc(M.compare.title) + '</div><ul class="nc-map-rows"></ul></div>' +
      '<div class="nc-map-twist" hidden><div class="nc-wow-k">' + esc(M.twist.k) + '</div><div class="nc-q">' + esc(M.twist.head) + '</div>' + optsH(M.twist.opts, 'nc-map-t') + '<div class="nc-fb nc-map-twfb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-map-again" hidden>' + esc(M.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(M.credit) + '</p>';
    var fb = g.querySelector('.nc-map-fb'), tfb = g.querySelector('.nc-map-tfb'), svgA = g.querySelector('.nc-map-arrows'), svgN = g.querySelector('.nc-map-nodes');
    function edge(a, b) {   // point on the box around a, toward b
      var dx = b.x - a.x, dy = b.y - a.y, sx = (BW / 2 + 4) / Math.abs(dx || 1e-6), sy = (BH / 2 + 4) / Math.abs(dy || 1e-6), s = Math.min(sx, sy);
      return { x: a.x + dx * s, y: a.y + dy * s };
    }
    function drawSvg() {
      var ok = !!S.ok, bad = S.badIdx || {};
      svgA.innerHTML = S.arrows.map(function (a, i) {
        var A = node(a.f), B = node(a.t), p = edge(A, B), q = edge(B, A), dx = q.x - p.x, dy = q.y - p.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
        var two = S.arrows.some(function (b) { return b.f === a.t && b.t === a.f; }), off = two ? 34 : 10, ox = -dy / len * off, oy = dx / len * off, mx = (p.x + q.x) / 2 + ox, my = (p.y + q.y) / 2 + oy, isBad = !!bad[i];
        var lab = a.l || '?', tw = lab.length * 6.2 + 12;
        return '<g class="nc-map-a' + (i === selA ? ' sel' : '') + (isBad ? ' bad' : '') + '" data-i="' + i + '" tabindex="0" role="button" aria-label="Arrow ' + esc(nm(a.f)) + ' to ' + esc(nm(a.t)) + ', ' + esc(lab) + '">' +
          '<path d="M ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' Q ' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + q.x.toFixed(1) + ' ' + q.y.toFixed(1) + '" fill="none" stroke="' + (isBad ? '#e0453a' : '#0E1C42') + '" stroke-width="2.5" marker-end="url(#' + (isBad ? 'nc-map-ahb' : 'nc-map-ah') + ')"/>' +
          '<path d="M ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' Q ' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + q.x.toFixed(1) + ' ' + q.y.toFixed(1) + '" fill="none" stroke="transparent" stroke-width="16"/>' +
          '<rect x="' + (mx - tw / 2).toFixed(1) + '" y="' + (my - 9).toFixed(1) + '" width="' + tw.toFixed(1) + '" height="17" rx="8" fill="' + (a.l ? '#fff' : '#ffe9a8') + '" stroke="' + (isBad ? '#e0453a' : '#9fb3cc') + '"/>' +
          '<text x="' + mx.toFixed(1) + '" y="' + (my + 4).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0E1C42">' + esc(lab) + '</text></g>';
      }).join('');
      svgN.innerHTML = NS.map(function (n) {
        var st = (S.states[n.k] || []).join(''), np = !!(S.noPath || {})[n.k];
        return '<g class="nc-map-n' + (from === n.k ? ' from' : '') + (np ? ' nopath' : '') + '" data-k="' + n.k + '" tabindex="0" role="button" aria-label="' + esc(n.name) + '">' +
          '<rect x="' + (n.x - BW / 2) + '" y="' + (n.y - BH / 2) + '" width="' + BW + '" height="' + BH + '" rx="12" fill="#fff" stroke="' + (np ? '#e0453a' : from === n.k ? '#ffb400' : '#0E1C42') + '" stroke-width="' + (from === n.k ? 4 : 2) + '"/>' +
          '<text x="' + n.x + '" y="' + (n.y + 4) + '" text-anchor="middle" font-size="13" font-weight="800" fill="#0E1C42">' + n.icon + ' ' + esc(n.name) + '</text>' +
          (st ? '<text x="' + (n.x + BW / 2 - 6) + '" y="' + (n.y - BH / 2 + 12) + '" text-anchor="end" font-size="10" font-weight="900" fill="#7d5fff">' + st + '</text>' : '') + '</g>';
      }).join('');
      g.querySelector('.nc-map-sun').setAttribute('opacity', S.sun ? '1' : '.18');
      $$('.nc-map-n', g).forEach(function (el) { el.addEventListener('click', function () { tapNode(el.dataset.k); }); el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapNode(el.dataset.k); } }); });
      $$('.nc-map-a', g).forEach(function (el) { el.addEventListener('click', function (e) { e.stopPropagation(); if (S.ok) return; selA = +el.dataset.i; from = null; view(); }); });
    }
    function tapNode(k) {
      if (S.ok) return;
      if (!from) { from = k; selA = -1; fb.textContent = M.pickSay.replace('{a}', nm(k)); ping(); view(); return; }
      if (from === k) { from = null; fb.textContent = ''; view(); return; }
      if (S.arrows.some(function (a) { return a.f === from && a.t === k; })) { fb.innerHTML = hint(M.dupSay.replace('{a}', nm(from)).replace('{b}', nm(k))); from = null; view(); return; }
      S.arrows.push({ f: from, t: k, l: '' }); selA = S.arrows.length - 1; from = null; S.badIdx = {}; save(); ping(); view();
    }
    function view() {
      var ok = !!S.ok;
      drawSvg();
      var pk = g.querySelector('.nc-map-pick'), a = S.arrows[selA];
      pk.hidden = ok || !a;
      if (a) { pk.querySelector('.nc-map-pickh').textContent = M.labelSay.replace('{a}', nm(a.f)).replace('{b}', nm(a.t)); $$('.nc-map-lb', g).forEach(function (b) { b.classList.toggle('sel', b.dataset.l === a.l); }); }
      $$('.nc-map-sb', g).forEach(function (b) { var on = (S.states[b.dataset.k] || []).indexOf(b.dataset.s) >= 0; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.disabled = ok; });
      $$('.nc-map-sr', g).forEach(function (r) { r.classList.toggle('bad', !!(S.badState || {})[r.dataset.k]); });
      var sb = g.querySelector('.nc-map-sunb'); sb.textContent = S.sun ? M.sunOn : M.sunLabel; sb.classList.toggle('on', !!S.sun); sb.disabled = ok;
      g.querySelector('.nc-map-test').hidden = ok;
      var cmp = g.querySelector('.nc-map-cmp'); cmp.hidden = !ok;
      if (ok) {
        var P = store.picks || {}, D2 = D.picks;
        cmp.querySelector('.nc-map-rows').innerHTML = !P.saved ? '<li>' + esc(M.compare.notSaved) + '</li>' :
          '<li>' + esc(M.compare.you.replace('{n}', D2.cards.filter(function (c) { return P.on && P.on[c.k]; }).length)) + '</li><li>' + esc(M.compare.star.replace('{s}', (D2.cards.filter(function (c) { return c.k === P.star; })[0] || { name: '—' }).name)) + (P.star === 'ocean' ? ' ✅' : '') + '</li>';
      }
      g.querySelector('.nc-map-twist').hidden = !ok;
      if (S.ans) { lockOpts(g, 'nc-map-t', M.twist.opts, true); g.querySelector('.nc-map-twfb').innerHTML = '✅ ' + esc(M.twist.win); }
      g.querySelector('.nc-map-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    $$('.nc-map-lb', g).forEach(function (b) { b.addEventListener('click', function () { var a = S.arrows[selA]; if (!a || S.ok) return; a.l = b.dataset.l; S.badIdx = {}; save(); ping(); selA = -1; fb.textContent = ''; view(); }); });
    g.querySelector('.nc-map-del').addEventListener('click', function () { if (selA < 0 || S.ok) return; S.arrows.splice(selA, 1); selA = -1; S.badIdx = {}; save(); ping(); view(); });
    $$('.nc-map-sb', g).forEach(function (b) { b.addEventListener('click', function () { if (S.ok) return; var a = S.states[b.dataset.k] = S.states[b.dataset.k] || [], i = a.indexOf(b.dataset.s); if (i >= 0) a.splice(i, 1); else a.push(b.dataset.s); a.sort(); save(); ping(); view(); }); });
    g.querySelector('.nc-map-sunb').addEventListener('click', function () { if (S.ok) return; S.sun = S.sun ? 0 : 1; save(); ping(); view(); });
    g.querySelector('.nc-map-test').addEventListener('click', function () {
      if (S.ok) return;
      var probs = [], bad = {}, badS = {}, noP = {};
      S.arrows.forEach(function (a, i) {
        if (!a.l) { bad[i] = 1; probs.push(M.noLabel.replace('{a}', nm(a.f)).replace('{b}', nm(a.t))); }
        else if (!valid(a)) { bad[i] = 1; probs.push(M.badArrow.replace('{a}', nm(a.f)).replace('{b}', nm(a.t)).replace('{l}', a.l)); }
      });
      var miss = M.mustLabels.filter(function (l) { return !S.arrows.some(function (a) { return a.l === l && valid(a); }); });
      var reach = { ocean: 1 }, grew = true;
      while (grew) { grew = false; S.arrows.forEach(function (a) { if (valid(a) && reach[a.t] && !reach[a.f]) { reach[a.f] = 1; grew = true; } }); }
      NS.forEach(function (n) { if (!reach[n.k]) noP[n.k] = 1; });
      if (Object.keys(noP).length) probs.push(M.noPath.replace('{p}', NS.filter(function (n) { return noP[n.k]; }).map(function (n) { return n.name; }).join(', ')));
      if (!S.sun) probs.push(M.noSun);
      NS.forEach(function (n) { var a = S.states[n.k] || []; var okS = n.need.every(function (s) { return a.indexOf(s) >= 0; }) && a.every(function (s) { return n.ok.indexOf(s) >= 0; }); if (!okS) badS[n.k] = 1; });
      if (Object.keys(badS).length) probs.push(M.badState.replace('{p}', NS.filter(function (n) { return badS[n.k]; }).map(function (n) { return n.name; }).join(', ')));
      if (miss.length) probs.push(M.missLabel.replace('{l}', miss.join(', ')));
      S.badIdx = bad; S.badState = badS; S.noPath = noP;
      if (probs.length) { ping(true); tfb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(M.fixHead) + '</span><ul class="nc-map-probs">' + probs.slice(0, 8).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + (probs.length > 8 ? '<li>…and ' + (probs.length - 8) + ' more.</li>' : '') + '</ul>'; save(); view(); return; }
      S.ok = 1; selA = -1; from = null; save(); ping(); tfb.innerHTML = esc(M.goodSay);
      try { var K = store.picks; if (K && K.saved) { K.revealed = 1; save(); } document.dispatchEvent(new Event('nc:map')); } catch (er) {}
      view();
    });
    wireOpts(g, 'nc-map-t', M.twist.opts, function () { return !!S.ans; }, '.nc-map-twfb', function () { S.ans = 1; save(); ping(); bind({ mapper: 1 }); note('🗺️ ' + esc(M.doneNote)); view(); });
    g.querySelector('.nc-map-again').addEventListener('click', function () {
      S.arrows = []; S.states = {}; S.sun = 0; S.ok = 0; S.ans = 0; S.badIdx = {}; S.badState = {}; S.noPath = {}; selA = -1; from = null; save();
      fb.textContent = ''; tfb.innerHTML = ''; g.querySelector('.nc-map-twfb').innerHTML = ''; lockOpts(g, 'nc-map-t', M.twist.opts, false); view();
    });
    if (S.ok) tfb.innerHTML = esc(M.goodSay);
    EXTRA_LINES.push(function () {
      if (!S.ans) return ['--- PART 4: MY WATER CYCLE MODEL ---', '(not finished yet)'];
      return ['--- PART 4: MY WATER CYCLE MODEL ---', 'Arrows: ' + S.arrows.map(function (a) { return nm(a.f).toLowerCase() + ' → ' + nm(a.t).toLowerCase() + ' (' + a.l + ')'; }).join('; ') + '.',
        'States: ' + NS.map(function (n) { return n.name.toLowerCase() + ' ' + (S.states[n.k] || []).join('+'); }).join(', ') + '. The Sun powers the cycle. Every place has a path to the ocean.'];
    });
    EXTRA_LINES.push(function () { var pa = $('#parta-1'), v = pa && pa.value.trim(); return [(D.partA && D.partA.head) || '--- PART A ---', v || '(not yet answered)']; });
    view();
  }

  var L = window.NC_LESSON = window.NC_LESSON || [];
  [['picks', buildPicks], ['dewlens', buildLens], ['stamps', buildStamps], ['route', buildRoute], ['mapper', buildMapper]].forEach(function (m) {
    L.push({ key: m[0], build: function (NC) { use(NC); m[1](); } });
  });
})();
