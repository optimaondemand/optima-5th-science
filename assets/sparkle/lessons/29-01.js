/* Notebook Chain · 29.01 games (Edmond Halley, "An Estimate of the Quantity of Vapour Raised out of the Sea by the Warmth of the Sun,"
   Philosophical Transactions vol. 16, 1687, pp. 366–367: a pan of water kept at summer heat lost 233 grains in two hours).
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
  function placeName(k) { var p = (D.pins.places || []).filter(function (x) { return x.k === k; })[0]; return p ? p.name : k; }

  /* ───────────── Warm-Up: drop three pins on real photos (where is the puddle's water later?) ───────────── */
  function buildPins() {
    var P = D.pins; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.pins = store.pins || {}; var S = store.pins; S.at = S.at || {}; if (!S.sel) S.sel = P.times[0].k;
    var TM = P.times, PL = P.places;
    function tm(k) { return TM.filter(function (t) { return t.k === k; })[0]; }
    function allSet() { return TM.every(function (t) { return !!S.at[t.k]; }); }
    var g = mk('div', 'nc-g nc-pz');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-pz-pins" role="group" aria-label="Your three pins">' + TM.map(function (t) {
        return '<button type="button" class="nc-pz-pin" data-t="' + t.k + '" style="--pc:' + t.color + '"><i aria-hidden="true">📍</i><b>' + esc(t.label) + '</b><small></small></button>';
      }).join('') + '</div>' +
      '<div class="nc-fb nc-pz-fb" aria-live="polite"></div>' +
      '<div class="nc-pz-tiles">' + PL.map(function (p) {
        return '<button type="button" class="nc-pz-tile" data-k="' + p.k + '"><img src="' + esc(p.img) + '" alt="' + esc(p.alt) + '" loading="lazy" draggable="false"><span class="nc-pz-nm">' + p.icon + ' ' + esc(p.name) + '</span><span class="nc-pz-marks"></span><span class="nc-pz-real"></span></button>';
      }).join('') + '</div>' +
      '<div class="nc-pz-truth" hidden><p class="nc-p"><b>' + esc(P.truthHead) + '</b></p><ul class="nc-pz-tl"></ul></div>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>' +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-pz-save">' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-pz-edit" hidden>' + esc(P.editLabel) + '</button><div class="nc-fb nc-pz-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    function model() { return (D.dice && D.dice.tally) || {}; }
    function most(t) { var T = model()[t] || {}, best = null; Object.keys(T).forEach(function (k) { if (best == null || T[k] > T[best]) best = k; }); return best; }
    setPredLine(function () {
      if (!S.saved) return [P.lineHead, '(not saved yet)'];
      return [P.lineHead].concat(TM.map(function (t) {
        var m = most(t.k);
        return t.long + ': my pin ' + placeName(S.at[t.k]).toLowerCase() + '.' + (S.revealed && m ? ' Model: most drops ' + placeName(m).toLowerCase() + ' (' + model()[t.k][m] + ' of 100).' : '');
      }));
    });
    function draw() {
      var saved = !!S.saved;
      $$('.nc-pz-pin', g).forEach(function (b) {
        var k = b.dataset.t; b.classList.toggle('sel', !saved && S.sel === k); b.classList.toggle('set', !!S.at[k]); b.disabled = saved;
        b.setAttribute('aria-pressed', S.sel === k ? 'true' : 'false');
        b.querySelector('small').textContent = S.at[k] ? placeName(S.at[k]) : '—';
      });
      $$('.nc-pz-tile', g).forEach(function (tl) {
        var k = tl.dataset.k; tl.disabled = saved;
        tl.querySelector('.nc-pz-marks').innerHTML = TM.filter(function (t) { return S.at[t.k] === k; }).map(function (t) { return '<i style="--pc:' + t.color + '">📍' + esc(t.label) + '</i>'; }).join('');
        var r = '';
        if (S.revealed) TM.forEach(function (t) { if (most(t.k) === k) r += '<i style="--pc:' + t.color + '">⭐ ' + esc(t.label) + ': ' + model()[t.k][k] + '</i>'; });
        tl.querySelector('.nc-pz-real').innerHTML = r;
      });
      var sv = g.querySelector('.nc-pz-save'); sv.hidden = saved; sv.disabled = !allSet();
      g.querySelector('.nc-pz-edit').hidden = !saved || !!S.revealed;
      g.querySelector('.nc-pz-sfb').innerHTML = saved ? '✅ ' + esc(S.revealed ? P.lockedNote : P.savedNote) : (allSet() ? '' : esc(P.needSay));
      var tr = g.querySelector('.nc-pz-truth'); tr.hidden = !S.revealed;
      if (S.revealed) tr.querySelector('.nc-pz-tl').innerHTML = TM.map(function (t) {
        var m = most(t.k), hit = S.at[t.k] === m;
        return '<li>' + esc(t.long) + ': <b>' + esc(placeName(m)) + '</b> (' + model()[t.k][m] + ' of 100). Your pin: ' + esc(placeName(S.at[t.k])) + (hit ? ' ✅' : '') + '</li>';
      }).join('');
      g.classList.toggle('nc-done', saved); g.classList.toggle('nc-pz-locked', saved);
      refresh();
    }
    function put(k) {
      if (S.saved) return;
      S.at[S.sel] = k; S.touched = 1;
      g.querySelector('.nc-pz-fb').textContent = P.placedSay.replace('{t}', tm(S.sel).long).replace('{p}', placeName(k));
      var nx = TM.filter(function (t) { return !S.at[t.k]; })[0]; if (nx) S.sel = nx.k;
      save(); ping(); draw();
    }
    $$('.nc-pz-pin', g).forEach(function (b) {
      b.addEventListener('click', function () { if (S.saved || b.dataset.dragged) return; S.sel = b.dataset.t; g.querySelector('.nc-pz-fb').textContent = P.pickSay.replace('{t}', tm(S.sel).label); save(); draw(); });
      ncDrag(b, '.nc-pz-tile', function (tile) { if (S.saved) return; S.sel = b.dataset.t; put(tile.dataset.k); });
    });
    $$('.nc-pz-tile', g).forEach(function (tl) { tl.addEventListener('click', function () { put(tl.dataset.k); }); });
    g.querySelector('.nc-pz-save').addEventListener('click', function () { if (S.saved || !allSet()) return; S.saved = 1; save(); ping(); bind({ pins: 1 }); note('📍 ' + esc(P.savedNote)); draw(); });
    g.querySelector('.nc-pz-edit').addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:dice', function () { if (!S.saved) return; S.revealed = 1; save(); draw(); });
    draw();
  }

  /* ───────────── Part 1: tend Halley's pan at summer heat for two hours ───────────── */
  function buildPan() {
    var H = D.halleypan; if (!H) return;
    var host = $('.nc-src'); if (!host) throw new Error('source missing');
    store.halleypan = store.halleypan || {}; var S = store.halleypan;
    var LV = H.levels, live = null, timer = null;
    var g = mk('div', 'nc-g nc-hp');
    g.innerHTML = gameHead(H.kicker, H.title) + '<p class="nc-p">' + esc(H.intro) + '</p>' + job(H.job) +
      '<div class="nc-hp-lab">' +
        '<svg class="nc-hp-svg" viewBox="0 0 320 220" role="img" aria-label="A model of Halley\'s experiment: a pan of water with a thermometer hangs from one end of a balance scale, with a pan of hot coals under it.">' +
          '<rect x="154" y="20" width="12" height="150" fill="#8b6b4a"/><rect x="110" y="168" width="100" height="12" rx="4" fill="#8b6b4a"/>' +
          '<g class="nc-hp-beam"><rect x="40" y="16" width="240" height="8" rx="4" fill="#6b4f33"/>' +
            '<line x1="70" y1="24" x2="70" y2="70" stroke="#555" stroke-width="2"/><line x1="250" y1="24" x2="250" y2="88" stroke="#555" stroke-width="2"/>' +
            '<g class="nc-hp-panL"><path d="M 34 70 L 106 70 L 100 112 L 40 112 Z" fill="#c9cfd6" stroke="#555" stroke-width="2"/>' +
              '<rect class="nc-hp-water" x="40" y="78" width="60" height="32" fill="#5aa0e6"/>' +
              '<rect x="84" y="46" width="6" height="58" rx="3" fill="#fff" stroke="#555"/><rect class="nc-hp-merc" x="85.5" y="80" width="3" height="22" fill="#e0453a"/>' +
              '<g class="nc-hp-vap"><circle cx="52" cy="66" r="3" fill="#cfe3f7"/><circle cx="66" cy="58" r="2.5" fill="#cfe3f7"/><circle cx="58" cy="48" r="2" fill="#cfe3f7"/></g></g>' +
            '<g><rect x="232" y="88" width="36" height="22" rx="3" fill="#9a8a6a" stroke="#555"/><text x="250" y="104" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">⚖</text></g></g>' +
          '<g class="nc-hp-coals"><rect x="30" y="196" width="80" height="14" rx="4" fill="#555"/>' +
            '<circle cx="46" cy="194" r="7" fill="#e0453a"/><circle cx="62" cy="192" r="7" fill="#ff7a2a"/><circle cx="78" cy="194" r="7" fill="#e0453a"/><circle cx="94" cy="192" r="7" fill="#ff9a3c"/></g>' +
        '</svg>' +
        '<div class="nc-hp-side">' +
          '<div class="nc-hp-therm"><div class="nc-hp-tube"><i class="nc-hp-band"></i><b class="nc-hp-fill"></b></div><div class="nc-hp-tread" aria-live="polite"></div></div>' +
          '<div class="nc-hp-clock" aria-live="polite"></div><div class="nc-hp-lost"></div>' +
          '<div class="nc-hp-btns"><button type="button" class="nc-cup-edit nc-hp-less">' + esc(H.coalLess) + '</button><button type="button" class="nc-cup-edit nc-hp-more">' + esc(H.coalMore) + '</button></div>' +
          '<div class="nc-hp-lvl" aria-live="polite"></div>' +
          '<button type="button" class="nc-btn nc-hp-start">' + esc(H.startLabel) + '</button>' +
        '</div></div>' +
      '<div class="nc-fb nc-hp-fb" aria-live="polite"></div>' +
      '<p class="nc-ph-tag">' + esc(H.modelTag) + '</p>' +
      '<div class="nc-hp-ask" hidden><div class="nc-q">' + esc(H.q) + '</div>' + optsH(H.opts, 'nc-hp-o') + '<div class="nc-fb nc-hp-afb" aria-live="polite"></div></div>' +
      wowH(H.wow, 'nc-hp-wow') +
      '<button type="button" class="nc-cup-edit nc-hp-again" hidden>' + esc(H.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(H.credit) + '</p>';
    after(host, g);
    var fb = g.querySelector('.nc-hp-fb'), T0 = 50, T1 = 110;
    function inBand(t) { return t >= H.band[0] && t <= H.band[1]; }
    function pct(t) { return Math.max(0, Math.min(100, (t - T0) / (T1 - T0) * 100)); }
    var band = g.querySelector('.nc-hp-band'); band.style.bottom = pct(H.band[0]) + '%'; band.style.height = (pct(H.band[1]) - pct(H.band[0])) + '%';
    function view() {
      var done = !!S.done, L = live || { t: done ? 88 : H.start, lv: 0, min: done ? 120 : 0 };
      var t = L.t, min = Math.min(120, L.min), lost = Math.round(233 * min / 120);
      g.querySelector('.nc-hp-fill').style.height = pct(t) + '%';
      g.querySelector('.nc-hp-fill').classList.toggle('ok', inBand(t));
      g.querySelector('.nc-hp-tread').textContent = Math.round(t) + ' °F';
      g.querySelector('.nc-hp-merc').setAttribute('height', String(6 + pct(t) * 0.2));
      g.querySelector('.nc-hp-merc').setAttribute('y', String(102 - (6 + pct(t) * 0.2)));
      g.querySelector('.nc-hp-clock').textContent = '⏱ ' + H.clockSay.replace('{h}', Math.floor(min / 60)).replace('{m}', Math.floor(min % 60));
      g.querySelector('.nc-hp-lost').textContent = H.lostSay.replace('{g}', lost);
      var wl = g.querySelector('.nc-hp-water'), dh = 10 * min / 120; wl.setAttribute('y', String(78 + dh)); wl.setAttribute('height', String(32 - dh));
      g.querySelector('.nc-hp-beam').setAttribute('transform', 'rotate(' + (4 * min / 120).toFixed(2) + ' 160 20)');
      g.querySelector('.nc-hp-coals').setAttribute('transform', 'translate(0,' + ((LV - L.lv) * 3) + ')');
      g.querySelector('.nc-hp-coals').style.opacity = String(0.35 + 0.65 * L.lv / LV);
      g.querySelector('.nc-hp-vap').style.opacity = live && inBand(t) ? '1' : '0';
      g.querySelector('.nc-hp-lvl').textContent = 'Coals: ' + '🔥'.repeat(L.lv) + '·'.repeat(LV - L.lv);
      g.querySelector('.nc-hp-less').disabled = !live || L.lv <= 0;
      g.querySelector('.nc-hp-more').disabled = !live || L.lv >= LV;
      g.querySelector('.nc-hp-start').hidden = !!live || done;
      g.querySelector('.nc-hp-ask').hidden = !done;
      if (S.ans) { lockOpts(g, 'nc-hp-o', H.opts, true); g.querySelector('.nc-hp-afb').innerHTML = '✅ ' + esc(H.win); }
      g.querySelector('.nc-hp-wow').hidden = !S.ans;
      g.querySelector('.nc-hp-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    function tick() {
      var L = live; if (!L) return;
      var base = L.min < 60 ? H.base1 : H.base2;
      if (L.min >= 60 && !L.breeze) { L.breeze = 1; fb.innerHTML = '🌬️ ' + esc(H.breezeSay); }
      var target = base + H.per * L.lv;
      L.t += (target - L.t) * 0.12;
      if (inBand(L.t)) { L.min += 60 / (H.secsPerHour * 4); if (!L.breeze || L.min > 62) fb.innerHTML = '✅ ' + esc(H.goodSay); }
      else fb.innerHTML = hint(L.t < H.band[0] ? H.coldSay : H.hotSay);
      if (L.min >= 120) {
        clearInterval(timer); timer = null; live = null; S.done = 1; save(); ping();
        fb.innerHTML = '⚖️ ' + esc(H.doneSay);
      }
      view();
    }
    g.querySelector('.nc-hp-start').addEventListener('click', function () {
      if (live || S.done) return; live = { t: H.start, lv: 0, min: 0 }; fb.textContent = '';
      timer = setInterval(tick, 250); ping(); view();
    });
    g.querySelector('.nc-hp-less').addEventListener('click', function () { if (live && live.lv > 0) { live.lv--; ping(); view(); } });
    g.querySelector('.nc-hp-more').addEventListener('click', function () { if (live && live.lv < LV) { live.lv++; ping(); view(); } });
    wireOpts(g, 'nc-hp-o', H.opts, function () { return !!S.ans; }, '.nc-hp-afb', function () { S.ans = 1; save(); ping(); bind({ halleypan: 1 }); note('⚖️ ' + esc(H.doneNote)); view(); });
    g.querySelector('.nc-hp-again').addEventListener('click', function () {
      S.done = 0; S.ans = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-hp-afb').innerHTML = ''; lockOpts(g, 'nc-hp-o', H.opts, false); view();
    });
    EXTRA_LINES.push(function () { return ['--- PART 1: TEND HALLEY\'S PAN ---', S.ans ? H.line : '(not finished yet)']; });
    view();
  }

  /* ───────────── Part 2: dim the Sun and watch which arrow stops first ───────────── */
  function buildSun() {
    var U = D.sundim; if (!U) return;
    var body = partBody(2);
    store.sundim = store.sundim || {}; var S = store.sundim; if (S.sun == null) S.sun = 100;
    var ST = U.steps, anim = null;
    function step(k) { return ST.filter(function (s) { return s.k === k; })[0]; }
    // stocks model: vapor V, cloud water C, land water L; daily flows E = 10·sun, Cn = 0.5·V, P = 0.25·C, R = 0.15·L
    function simulate() {
      var V = 10, C = 20, L = 40, stop = {}, days = [];
      for (var d = 0; d <= 30; d++) {
        var E = 0, Cn = 0.5 * V, P = 0.25 * C, R = 0.15 * L;
        var f = { evap: E, cond: Cn, rain: P, run: R };
        Object.keys(f).forEach(function (k) { if (stop[k] == null && f[k] < 0.6) stop[k] = d; });
        days.push(f);
        V += E - Cn; C += Cn - P; L += P - R;
      }
      return { stop: stop, days: days };
    }
    var SIM = simulate();
    var g = mk('div', 'nc-g nc-sun');
    var arrows = {
      evap: 'M 70 150 C 60 110 70 80 95 62', cond: 'M 112 56 C 140 40 170 40 196 52', rain: 'M 230 70 C 240 92 244 108 246 124', run: 'M 236 168 C 200 186 140 190 104 172'
    };
    var lbl = { evap: [8, 104, 'start'], cond: [150, 26, 'middle'], rain: [236, 98, 'end'], run: [180, 152, 'middle'] };
    g.innerHTML = gameHead(U.kicker, U.title) + '<p class="nc-p">' + esc(U.intro) + '</p>' + job(U.job) +
      '<div class="nc-sun-pred"><div class="nc-q">' + esc(U.predQ) + '</div><div class="nc-sun-pb">' + ST.map(function (s) { return '<button type="button" class="nc-opt nc-sun-p" data-k="' + s.k + '">' + s.icon + ' ' + esc(s.name) + '</button>'; }).join('') + '</div><div class="nc-fb nc-sun-pfb" aria-live="polite"></div></div>' +
      '<div class="nc-sun-stage"><svg viewBox="0 0 320 220" role="img" aria-label="A model water cycle: the ocean on the left, a cloud at the top, a mountain on the right, and four arrows for evaporation, condensation, precipitation and runoff. The Sun shines from the top left.">' +
        '<defs><marker id="nc-sun-ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#0E1C42"/></marker></defs>' +
        '<rect x="0" y="0" width="320" height="220" fill="#eaf4fc"/>' +
        '<circle class="nc-sun-disc" cx="30" cy="30" r="18" fill="#ffc94d"/>' +
        '<path d="M 0 160 L 150 160 L 150 220 L 0 220 Z" fill="#3f86d9"/><text x="40" y="196" font-size="13" font-weight="800" fill="#fff">🌊 Ocean</text>' +
        '<path d="M 150 220 L 150 172 L 230 172 L 270 110 L 320 150 L 320 220 Z" fill="#7a9a5a"/><text x="250" y="200" font-size="12" font-weight="800" fill="#fff">Land</text>' +
        '<g class="nc-sun-cloud"><ellipse cx="150" cy="48" rx="36" ry="16" fill="#fff"/><ellipse cx="186" cy="54" rx="34" ry="15" fill="#fff"/><ellipse cx="214" cy="58" rx="22" ry="12" fill="#fff"/></g>' +
        Object.keys(arrows).map(function (k) { return '<path class="nc-sun-a" data-k="' + k + '" d="' + arrows[k] + '" fill="none" stroke="#0E1C42" stroke-width="4" stroke-linecap="round" marker-end="url(#nc-sun-ah)"/>' +
          '<text class="nc-sun-l" data-k="' + k + '" x="' + lbl[k][0] + '" y="' + lbl[k][1] + '" text-anchor="' + lbl[k][2] + '" font-size="10" font-weight="800" fill="#0E1C42">' + step(k).icon + ' ' + esc(step(k).name) + '</text>'; }).join('') +
        '<text class="nc-sun-day" x="300" y="22" text-anchor="end" font-size="13" font-weight="900" fill="#0E1C42"></text>' +
      '</svg></div>' +
      '<div class="nc-sun-ctl"><label class="nc-sun-sl"><span>' + esc(U.sunLabel) + '</span><input type="range" class="nc-sun-r" min="0" max="100" step="10" aria-label="Sun brightness"><b class="nc-sun-v"></b></label>' +
        '<button type="button" class="nc-btn nc-sun-watch">' + esc(U.watchLabel) + '</button></div>' +
      '<div class="nc-fb nc-sun-fb" aria-live="polite"></div>' +
      '<ul class="nc-sun-stops" hidden></ul>' +
      '<p class="nc-ph-tag">' + esc(U.modelTag) + '</p>' +
      '<div class="nc-sun-ask" hidden><div class="nc-q">' + esc(U.q) + '</div>' + optsH(U.opts, 'nc-sun-o') + '<div class="nc-fb nc-sun-afb" aria-live="polite"></div></div>' +
      wowH(U.wow, 'nc-sun-wow') +
      '<button type="button" class="nc-cup-edit nc-sun-again" hidden>' + esc(U.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(U.credit) + '</p>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-sun-fb'), rng = g.querySelector('.nc-sun-r');
    function drawArrows(f) {
      $$('.nc-sun-a', g).forEach(function (a) { var v = f[a.dataset.k]; a.setAttribute('stroke-width', String(v < 0.6 ? 1 : Math.min(7, 1.5 + v * 0.4))); a.style.opacity = v < 0.6 ? '0.15' : '1'; });
      $$('.nc-sun-l', g).forEach(function (a) { a.style.opacity = f[a.dataset.k] < 0.6 ? '0.35' : '1'; });
    }
    function steady() { var s = S.sun / 100; return { evap: 10 * s, cond: 10 * s, rain: 10 * s, run: 6 * s }; }
    function stopsH() {
      return ST.map(function (s) { return { s: s, d: SIM.stop[s.k] }; }).sort(function (a, b) { return a.d - b.d; })
        .map(function (o) { return '<li>' + o.s.icon + ' ' + esc(U.stopSay.replace('{n}', o.s.name).replace('{d}', o.d)) + '</li>'; }).join('');
    }
    function view() {
      var watched = !!S.watched;
      $$('.nc-sun-p', g).forEach(function (b) { b.disabled = !!S.pred; b.classList.toggle('sel', S.pred === b.dataset.k); });
      if (S.pred) g.querySelector('.nc-sun-pfb').textContent = U.predSay.replace('{n}', step(S.pred).name);
      rng.value = S.sun; rng.disabled = !S.pred || watched || !!anim;
      g.querySelector('.nc-sun-v').textContent = U.sunSay.replace('{s}', S.sun);
      g.querySelector('.nc-sun-disc').style.opacity = String(0.15 + 0.85 * S.sun / 100);
      g.querySelector('.nc-sun-watch').hidden = watched;
      g.querySelector('.nc-sun-watch').disabled = !!anim;
      if (!anim) drawArrows(watched ? SIM.days[30] : steady());
      if (!anim) g.querySelector('.nc-sun-day').textContent = watched ? U.daySay.replace('{d}', 30) : '';
      var st = g.querySelector('.nc-sun-stops'); st.hidden = !watched; if (watched) st.innerHTML = stopsH();
      if (watched && !anim) fb.innerHTML = esc(U.order) + ' ' + (S.pred === 'evap' ? '✅ ' + esc(U.rightSay) : esc(U.wrongSay.replace('{n}', step(S.pred).name)));
      g.querySelector('.nc-sun-ask').hidden = !watched || !!anim;
      if (S.ans) { lockOpts(g, 'nc-sun-o', U.opts, true); g.querySelector('.nc-sun-afb').innerHTML = '✅ ' + esc(U.win); }
      g.querySelector('.nc-sun-wow').hidden = !S.ans;
      g.querySelector('.nc-sun-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    $$('.nc-sun-p', g).forEach(function (b) { b.addEventListener('click', function () { if (S.pred) return; S.pred = b.dataset.k; save(); ping(); view(); }); });
    rng.addEventListener('input', function () { if (!S.pred || S.watched) return; S.sun = +rng.value; save(); view(); });
    g.querySelector('.nc-sun-watch').addEventListener('click', function () {
      var w = g.querySelector('.nc-sun-watch');
      if (!S.pred) { shake(w); fb.innerHTML = hint(U.needPred); return; }
      if (S.sun > 0) { shake(w); fb.innerHTML = hint(U.needSun); return; }
      if (anim) return; var d = 0; fb.textContent = '';
      anim = setInterval(function () {
        drawArrows(SIM.days[d]); g.querySelector('.nc-sun-day').textContent = U.daySay.replace('{d}', d);
        d++; if (d > 30) { clearInterval(anim); anim = null; S.watched = 1; save(); ping(); view(); }
      }, 90);
      view();
    });
    wireOpts(g, 'nc-sun-o', U.opts, function () { return !!S.ans; }, '.nc-sun-afb', function () { S.ans = 1; save(); ping(); bind({ sundim: 1 }); note('☀️ ' + esc(U.doneNote)); view(); });
    g.querySelector('.nc-sun-again').addEventListener('click', function () {
      S.pred = null; S.sun = 100; S.watched = 0; S.ans = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-sun-pfb').textContent = ''; g.querySelector('.nc-sun-afb').innerHTML = '';
      lockOpts(g, 'nc-sun-o', U.opts, false); view();
    });
    EXTRA_LINES.push(function () { return ['--- PART 2: DIM THE SUN ---', S.ans ? U.line.replace('{p}', step(S.pred).name.toLowerCase()) : '(not finished yet)']; });
    view();
  }

  /* ───────────── Part 3: balance the ocean's books (86 out, 78 back as rain, rivers bring the rest) ───────────── */
  function buildBooks() {
    var B = D.oceanbooks; if (!B) return;
    var body = partBody(3);
    store.oceanbooks = store.oceanbooks || {}; var S = store.oceanbooks; if (S.b == null) S.b = 0;
    var g = mk('div', 'nc-g nc-ocb');
    function row(cls, label, v, sign) { return '<div class="nc-ocb-row ' + cls + '"><span>' + esc(label) + '</span><b>' + sign + '<em>' + v + '</em></b></div>'; }
    g.innerHTML = gameHead(B.kicker, B.title) + '<p class="nc-p">' + esc(B.intro) + '</p>' + job(B.job) +
      '<div class="nc-ocb-lab"><div class="nc-ocb-book">' +
        row('out', B.outLabel, B.out, '−') + row('in', B.rainLabel, B.rain, '+') +
        '<div class="nc-ocb-row back"><span>' + esc(B.backLabel) + '</span><b>+<em class="nc-ocb-bv"></em></b><span class="nc-ocb-bb"><button type="button" class="nc-ocb-m" data-d="-1" aria-label="One less drop">−</button><button type="button" class="nc-ocb-m" data-d="1" aria-label="One more drop">+</button></span></div>' +
        '<div class="nc-ocb-sum" aria-live="polite"></div>' +
        '<button type="button" class="nc-btn nc-ocb-run">' + esc(B.runLabel) + '</button></div>' +
        '<div class="nc-ocb-gauge"><div class="nc-ocb-sea"><b class="nc-ocb-lvl"></b><i class="nc-ocb-mark"></i></div><div class="nc-ocb-needle" aria-live="polite"></div></div></div>' +
      '<div class="nc-fb nc-ocb-fb" aria-live="polite"></div>' +
      '<div class="nc-ocb-quote" hidden><img src="' + esc(B.quote.img) + '" alt="' + esc(B.quote.alt) + '" width="' + B.quote.w + '" height="' + B.quote.h + '" loading="lazy"><p class="nc-p nc-ocb-en">' + esc(B.quote.en) + '</p><p class="nc-credit">' + esc(B.quote.credit) + '</p></div>' +
      '<p class="nc-ph-tag">' + esc(B.modelTag) + '</p>' +
      '<div class="nc-ocb-ask" hidden><div class="nc-q">' + esc(B.q) + '</div>' + optsH(B.opts, 'nc-ocb-o') + '<div class="nc-fb nc-ocb-afb" aria-live="polite"></div></div>' +
      wowH(B.wow, 'nc-ocb-wow') +
      '<button type="button" class="nc-cup-edit nc-ocb-again" hidden>' + esc(B.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(B.credit) + '</p>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-ocb-fb');
    function net() { return B.rain + S.b - B.out; }
    function view() {
      var ok = !!S.ok;
      g.querySelector('.nc-ocb-bv').textContent = S.b;
      $$('.nc-ocb-m', g).forEach(function (m) { var d = +m.dataset.d; m.disabled = ok || (d < 0 ? S.b <= 0 : S.b >= 15); });
      g.querySelector('.nc-ocb-sum').textContent = B.sumSay.replace('{i}', B.rain + S.b).replace('{o}', B.out);
      var n = S.ran ? S.ranNet : 0;
      g.querySelector('.nc-ocb-lvl').style.height = Math.max(8, Math.min(92, 60 + n * 4)) + '%';
      g.querySelector('.nc-ocb-needle').textContent = B.needleSay.replace('{s}', !S.ran ? '…' : n < 0 ? B.fall : n > 0 ? B.rise : B.steady);
      g.querySelector('.nc-ocb-gauge').classList.toggle('ok', S.ran && n === 0);
      g.querySelector('.nc-ocb-run').hidden = ok;
      g.querySelector('.nc-ocb-quote').hidden = !ok;
      g.querySelector('.nc-ocb-ask').hidden = !ok;
      if (S.ans) { lockOpts(g, 'nc-ocb-o', B.opts, true); g.querySelector('.nc-ocb-afb').innerHTML = '✅ ' + esc(B.win); }
      g.querySelector('.nc-ocb-wow').hidden = !S.ans;
      g.querySelector('.nc-ocb-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    $$('.nc-ocb-m', g).forEach(function (m) { m.addEventListener('click', function () { if (S.ok) return; S.b = Math.max(0, Math.min(15, S.b + (+m.dataset.d))); S.ran = 0; save(); ping(); view(); }); });
    g.querySelector('.nc-ocb-run').addEventListener('click', function () {
      if (S.ok) return; var n = net(); S.ran = 1; S.ranNet = n;
      if (n < 0) { ping(true); fb.innerHTML = hint(B.fallSay.replace('{n}', -n)); }
      else if (n > 0) { ping(true); fb.innerHTML = hint(B.riseSay.replace('{n}', n)); }
      else { S.ok = 1; ping(); fb.innerHTML = '✅ ' + esc(B.steadySay); }
      save(); view();
    });
    wireOpts(g, 'nc-ocb-o', B.opts, function () { return !!S.ans; }, '.nc-ocb-afb', function () { S.ans = 1; save(); ping(); bind({ oceanbooks: 1 }); note('🌊 ' + esc(B.doneNote)); view(); });
    g.querySelector('.nc-ocb-again').addEventListener('click', function () {
      S.b = 0; S.ok = 0; S.ran = 0; S.ans = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-ocb-afb').innerHTML = ''; lockOpts(g, 'nc-ocb-o', B.opts, false); view();
    });
    if (S.ok) fb.innerHTML = '✅ ' + esc(B.steadySay);
    EXTRA_LINES.push(function () { return ['--- PART 3: THE OCEAN\'S BOOKS ---', S.ans ? B.line : '(not finished yet)']; });
    view();
  }

  /* ───────────── Part 4: roll one drop through the cycle on real-odds dice, then run 100 drops ───────────── */
  function buildDice() {
    var X = D.dice; if (!X) return;
    var g = partCard(4, X.icon, X.cardTitle, X.cardIntro, 'nc-jy');
    store.dice = store.dice || {}; var S = store.dice; S.trail = S.trail || [];
    var PLC = X.places, N = X.rolls, TM = (D.pins && D.pins.times) || [];
    function plc(k) { return k === 'puddle' ? X.start : PLC.filter(function (p) { return p.k === k; })[0]; }
    function pos() { return S.trail.length ? S.trail[S.trail.length - 1].to : 'puddle'; }
    function faces(k) { var f = []; X.dice[k].forEach(function (d) { for (var i = 0; i < d[1]; i++) f.push(d); }); return f; }
    g.innerHTML = gameHead(X.kicker, X.title) + '<p class="nc-p">' + esc(X.intro) + '</p>' + job(X.job) +
      '<div class="nc-jy-lab"><div class="nc-jy-at"><div class="nc-jy-now" aria-live="polite"></div><div class="nc-jy-die" aria-label="The die for this place"></div>' +
        '<button type="button" class="nc-btn nc-jy-roll">' + esc(X.rollLabel) + '</button><div class="nc-jy-cnt"></div></div>' +
        '<div class="nc-jy-trailbox"><div class="nc-jy-trail" aria-label="Your drop\'s trail"></div><div class="nc-jy-time"></div></div></div>' +
      '<div class="nc-fb nc-jy-fb" aria-live="polite"></div>' +
      '<button type="button" class="nc-btn nc-jy-run" hidden>' + esc(X.runLabel) + '</button>' +
      '<div class="nc-jy-tally" hidden><div class="nc-q">' + esc(X.tallyHead) + '</div><div class="nc-jy-cols"></div><p class="nc-ph-tag">' + esc(X.tallyNote) + '</p>' +
        '<div class="nc-jy-cmp"><div class="nc-q">' + esc(X.compare.title) + '</div><ul class="nc-jy-rows"></ul></div></div>' +
      '<div class="nc-jy-twist" hidden><div class="nc-wow-k">' + esc(X.twist.k) + '</div><div class="nc-q">' + esc(X.twist.head) + '</div>' + optsH(X.twist.opts, 'nc-jy-t') + '<div class="nc-fb nc-jy-tfb" aria-live="polite"></div></div>' +
      '<p class="nc-ph-tag">' + esc(X.modelTag) + '</p>' +
      '<button type="button" class="nc-cup-edit nc-jy-again" hidden>' + esc(X.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(X.credit) + '</p>';
    var fb = g.querySelector('.nc-jy-fb');
    function dieH(k, hi) {
      return faces(k).map(function (f, i) { var p = plc(f[0]); return '<span class="nc-jy-f' + (i === hi ? ' hit' : '') + '" title="' + esc(f[2]) + '">' + p.icon + '</span>'; }).join('') +
        '<small class="nc-jy-key">' + X.dice[k].map(function (d) { return plc(d[0]).icon + ' ' + d[1] + ' of 10: ' + esc(d[2]); }).join(' · ') + '</small>';
    }
    function counts() { var c = {}; PLC.forEach(function (p) { c[p.k] = 0; }); S.trail.forEach(function (s) { c[s.to]++; }); return c; }
    function view(hi) {
      var here = pos(), p = plc(here), n = S.trail.length, full = n >= N;
      g.querySelector('.nc-jy-now').innerHTML = 'Your drop is: <b>' + p.icon + ' ' + esc(p.name) + '</b>';
      g.querySelector('.nc-jy-die').innerHTML = full ? '' : dieH(here, hi == null ? -1 : hi);
      g.querySelector('.nc-jy-roll').hidden = full;
      g.querySelector('.nc-jy-cnt').textContent = 'Roll ' + n + ' of ' + N;
      g.querySelector('.nc-jy-trail').innerHTML = '<span class="nc-jy-c start">' + X.start.icon + '</span>' + S.trail.map(function (s, i) {
        var q = plc(s.to); return '<span class="nc-jy-c" style="--jc:' + q.color + '" title="Roll ' + (i + 1) + ': ' + esc(s.f) + '">' + q.icon + '<small>' + (i + 1) + '</small></span>';
      }).join('');
      var c = counts();
      g.querySelector('.nc-jy-time').textContent = n ? 'Rolls in each place: ' + PLC.map(function (q) { return q.icon + ' ' + c[q.k]; }).join('  ') : '';
      g.querySelector('.nc-jy-run').hidden = !full || !!S.ran;
      var ty = g.querySelector('.nc-jy-tally'); ty.hidden = !S.ran;
      if (S.ran) {
        ty.querySelector('.nc-jy-cols').innerHTML = TM.map(function (t) {
          var T = X.tally[t.k];
          return '<div class="nc-jy-col"><b>' + esc(t.long) + '</b>' + PLC.map(function (q) { return '<div class="nc-jy-bar"><span>' + q.icon + ' ' + esc(q.name) + '</span><i style="width:' + T[q.k] + '%;background:' + q.color + '"></i><em>' + T[q.k] + '</em></div>'; }).join('') + '</div>';
        }).join('');
        var P = store.pins || {};
        ty.querySelector('.nc-jy-rows').innerHTML = !P.saved ? '<li>' + esc(X.compare.notSaved) + '</li>' : TM.map(function (t) {
          var T = X.tally[t.k], m = Object.keys(T).reduce(function (a, k) { return T[k] > T[a] ? k : a; }, PLC[0].k), mine = P.at && P.at[t.k];
          return '<li><b>' + esc(t.label) + '</b>: ' + esc(X.compare.you.replace('{p}', placeName(mine))) + ' · ' + esc(X.compare.most.replace('{p}', placeName(m)).replace('{n}', T[m])) + ' · ' + (mine === m ? X.compare.hit : esc(X.compare.miss)) + '</li>';
        }).join('');
      }
      g.querySelector('.nc-jy-twist').hidden = !S.ran;
      if (S.ans) { lockOpts(g, 'nc-jy-t', X.twist.opts, true); g.querySelector('.nc-jy-tfb').innerHTML = '✅ ' + esc(X.twist.win); }
      g.querySelector('.nc-jy-again').hidden = !S.ans;
      g.classList.toggle('nc-done', !!S.ans);
      refresh();
    }
    g.querySelector('.nc-jy-roll').addEventListener('click', function () {
      if (S.trail.length >= N) return;
      var here = pos(), f = faces(here), i = Math.floor(Math.random() * f.length), face = f[i];
      S.trail.push({ to: face[0], f: face[2] }); save(); ping();
      var n = S.trail.length;
      fb.textContent = n >= N ? X.doneRolls.replace('{p}', plc(face[0]).name) : X.rollSay.replace('{n}', n).replace('{f}', face[2]).replace('{p}', plc(face[0]).name);
      view(i);
    });
    g.querySelector('.nc-jy-run').addEventListener('click', function () {
      if (S.ran || S.trail.length < N) return; S.ran = 1; save(); ping();
      try { var K = store.pins; if (K && K.saved) { K.revealed = 1; save(); } document.dispatchEvent(new Event('nc:dice')); } catch (er) {}
      view();
    });
    wireOpts(g, 'nc-jy-t', X.twist.opts, function () { return !!S.ans; }, '.nc-jy-tfb', function () { S.ans = 1; save(); ping(); bind({ dice: 1 }); note('🎲 ' + esc(X.doneNote)); view(); });
    g.querySelector('.nc-jy-again').addEventListener('click', function () {
      S.trail = []; S.ran = 0; S.ans = 0; save(); fb.textContent = ''; g.querySelector('.nc-jy-tfb').innerHTML = ''; lockOpts(g, 'nc-jy-t', X.twist.opts, false); view();
    });
    EXTRA_LINES.push(function () {
      if (!S.ans) return ['--- PART 4: THE DROP\'S JOURNEY ---', '(not finished yet)'];
      var c = counts();
      return ['--- PART 4: THE DROP\'S JOURNEY ---', 'My drop\'s trail (20 rolls, about 9 days each): puddle → ' + S.trail.map(function (s) { return plc(s.to).name.toLowerCase(); }).join(' → ') + '. Rolls in each place: ' + PLC.map(function (q) { return q.name.toLowerCase() + ' ' + c[q.k]; }).join(', ') + '. In the 100-drop model, most drops were in the ocean after 20 rolls (' + X.tally.t20.ocean + ' of 100).'];
    });
    EXTRA_LINES.push(function () { var pa = $('#parta-1'), v = pa && pa.value.trim(); return [(D.partA && D.partA.head) || '--- PART A ---', v || '(not yet answered)']; });
    view();
  }

  var L = window.NC_LESSON = window.NC_LESSON || [];
  [['pins', buildPins], ['halleypan', buildPan], ['sundim', buildSun], ['oceanbooks', buildBooks], ['dice', buildDice]].forEach(function (m) {
    L.push({ key: m[0], build: function (NC) { use(NC); m[1](); } });
  });
})();
