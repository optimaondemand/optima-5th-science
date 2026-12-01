/* The Notebook Chain — G5 Science sparkle layer (OAO).
   Everything comes from <script type="application/json" id="nc-data">. A missing key turns off only its own part.
   Parts: opener (cinematic Powers of Ten zoom), source (a real notebook page, tap to translate),
   nextPage (the student's own page in the chain, fed into Gathered Answers). */
(function () {
  'use strict';
  var dataEl = document.getElementById('nc-data');
  if (!dataEl) return;
  var D;
  try { D = JSON.parse(dataEl.textContent); } catch (e) { console.error('[nc] bad data', e); return; }
  window.NC_FAILED = [];
  function guard(name, fn) { try { fn(); } catch (e) { console.error('[nc] ' + name, e); window.NC_FAILED.push(name); } }

  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KEY = 'oao.nc.' + (D.prefix || 'lesson');
  var store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { store = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mk(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  document.documentElement.classList.add('nc-on');
  document.documentElement.classList.add('nc-boot');   /* the page shows only once the layer has set it up (no re-flow on load) */

  /* ───────────── Sound: short whooshes and an end chime (no files, no background hum; only after the student turns it on) ───────────── */
  var Snd = (function () {
    var ctx = null, master = null, pad = [], on = false, air = null;
    function ensure() {
      if (ctx) return true;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(master);
      // No background drone or room tone (Bethany, 9 Nov 2026: "keeps playing this low humming").
      // Only short one-off sounds: a soft whoosh between pictures and a chime at the end.
      var len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      air = { buf: buf };
      return true;
    }
    function set(v) {
      if (v && !ensure()) return false;
      on = v;
      if (!ctx) return false;
      if (ctx.state === 'suspended') ctx.resume();
      var t = ctx.currentTime;
      master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(v ? 0.55 : 0, t + (v ? 1.6 : 0.5));
      return on;
    }
    function whoosh() {
      if (!on || !ctx) return;
      var t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = air.buf;
      var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
      f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(2400, t + 1.6);
      var g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 1.9);
      src.connect(f); f.connect(g); g.connect(master); src.start(t); src.stop(t + 2);
    }
    function chime() {
      if (!on || !ctx) return;
      var t = ctx.currentTime;
      [[523.25, 0.08, 2.6, 'sine'], [659.25, 0.07, 3, 'sine'], [987.77, 0.05, 3.4, 'sine'], [1318.5, 0.035, 3.8, 'sine']].forEach(function (n, i) {
        var o = ctx.createOscillator(); o.type = n[3]; o.frequency.value = n[0];
        var g = ctx.createGain(); g.gain.setValueAtTime(0, t + i * 0.12); g.gain.linearRampToValueAtTime(n[1], t + i * 0.12 + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + n[2]);
        o.connect(g); g.connect(master); o.start(t + i * 0.12); o.stop(t + i * 0.12 + n[2] + 0.1);
      });
    }
    return { set: set, isOn: function () { return on; }, whoosh: whoosh, chime: chime };
  })();

  /* ───────────── Voice: one clip at a time (narration, Keeper, Word Lens, 1648 lines) ───────────── */
  var Voice = (function () {
    // One shared <audio> element. Safari and iPads only let a page play sound from an element that was first
    // started inside a tap, so unlock() runs in the Start/Sound/Listen tap and every clip reuses that element.
    var el = null, seq = 0, cur = null, curKey = null, onEnd = null;
    var SILENT = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABgAAAykAWlpaWlpaWlpaWlpaWlpaWnt7e3t7e3t7e3t7e3t7e3t7nJycnJycnJycnJycnJycnL29vb29vb29vb29vb29vb293t7e3t7e3t7e3t7e3t7e3t7/////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQCowAAAAAAAAMpso+sIAAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsRbAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=';
    function getEl() { if (!el) { el = new Audio(); el.preload = 'auto'; } return el; }
    function src(key) { return (D.audio || '') + D.prefix + '-' + key + '.mp3'; }
    function unlock() {
      if (cur) return;
      var a = getEl(); a.onended = a.ontimeupdate = null; a.src = SILENT;
      try { var pr = a.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
    }
    function stop() {
      seq++;
      if (cur) { try { cur.pause(); } catch (e) {} }
      if (onEnd) { var f = onEnd; onEnd = null; f(true); }
      cur = null; curKey = null;
    }
    function play(key, opts) {
      opts = opts || {};
      stop();
      try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
      var a = getEl(), my = ++seq;
      a.onended = function () { if (my === seq) { var f = onEnd; onEnd = null; cur = null; curKey = null; if (f) f(false); } };
      a.ontimeupdate = opts.onTime ? function () { if (my === seq) opts.onTime(a.currentTime, a.duration || 0); } : null;
      a.src = src(key);
      cur = a; curKey = key; onEnd = opts.onEnd || null;
      var pr = a.play(); if (pr && pr.catch) pr.catch(function () { if (my === seq) { var f = onEnd; onEnd = null; cur = null; curKey = null; if (f) f(true); } });
      return a;
    }
    return { play: play, stop: stop, unlock: unlock, key: function () { return curKey; }, src: src };
  })();

  /* ───────────── 1. The opener ───────────── */
  function buildOpener() {
    var O = D.opener;
    if (!O || !O.frames || !O.frames.length) return;
    var hero = document.querySelector('.hero-visual') || document.querySelector('.tab-bar');
    if (!hero) return;
    var F = O.frames, N = F.length, OUT = !!O.out, G = OUT ? F.slice().reverse() : F, R = O.zoom || 6, STEP = O.step || 3.9, PRE = 1.6, TITLE_AT = (N - 1) + 0.0;
    var voiceOn = true, lastFront = -1;
    function stepFor(i) { var d = (F[i] && F[i].dur) || 0; return Math.max(STEP, d / 0.68 + 0.4); }
    function frontAt(zz) { var i = Math.floor(zz), t = zz - i; if (zz < 0) return 0; if (i >= N - 1) return N - 1; return t > 0.9 ? i + 1 : i; }

    var wrap = mk('section', 'nc-op');
    wrap.setAttribute('aria-label', 'Opening film');
    var meter = F.map(function (f, i) { return '<i data-i="' + i + '"></i>'; }).join('');
    wrap.innerHTML =
      '<div class="nc-op-stage" role="img" aria-label="' + esc(O.alt) + '">' +
        '<div class="nc-op-frames"></div>' +
        '<div class="nc-op-grain" aria-hidden="true"></div><div class="nc-op-vig" aria-hidden="true"></div>' +
        '<div class="nc-op-bar nc-op-bar-t" aria-hidden="true"></div><div class="nc-op-bar nc-op-bar-b" aria-hidden="true"></div>' +
        '<div class="nc-op-meter" aria-hidden="true"><span class="nc-op-meter-k">Zoom</span>' + meter + '</div>' +
        '<div class="nc-op-cap" aria-hidden="true"><div class="nc-op-cap-t"></div><div class="nc-op-cap-s"><span class="nc-op-rule"></span><span class="nc-op-scale"></span></div></div>' +
        '<div class="nc-op-sub" aria-live="polite"></div>' +
        '<div class="nc-op-title">' +
          '<div class="nc-op-tk">' + esc(O.kicker) + ' · Big Question</div>' +
          '<h2 class="nc-op-tt">' + esc(O.question) + '</h2>' +
          '<button type="button" class="nc-op-again">↺ Watch the opening again</button>' +
        '</div>' +
        '<button type="button" class="nc-op-start" hidden><span class="nc-op-start-i">▶</span><span>Play the opening</span><small>about 1 minute · sound on</small></button>' +
        '<div class="nc-op-ctl">' +
          '<button type="button" class="nc-op-b nc-op-pp" aria-label="Pause">❚❚</button>' +
          '<button type="button" class="nc-op-b nc-op-snd" aria-label="Turn sound on" aria-pressed="false">🔈<span>Sound</span></button>' +
          '<button type="button" class="nc-op-b nc-op-skip" aria-label="Skip the opening">Skip ⏭</button>' +
          '<button type="button" class="nc-op-b nc-op-cr" aria-label="Show where the pictures come from" aria-expanded="false">ⓘ<span>Pictures</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="nc-op-credits" hidden></div>';
    hero.parentNode.insertBefore(wrap, hero);

    var stage = wrap.querySelector('.nc-op-stage'), box = wrap.querySelector('.nc-op-frames');
    stage.setAttribute('data-kicker', O.kicker || '');
    var capT = wrap.querySelector('.nc-op-cap-t'), capS = wrap.querySelector('.nc-op-scale'), cap = wrap.querySelector('.nc-op-cap');
    var sub = wrap.querySelector('.nc-op-sub'), title = wrap.querySelector('.nc-op-title');
    var pp = wrap.querySelector('.nc-op-pp'), snd = wrap.querySelector('.nc-op-snd'), skip = wrap.querySelector('.nc-op-skip');
    var crB = wrap.querySelector('.nc-op-cr'), crBox = wrap.querySelector('.nc-op-credits'), startB = wrap.querySelector('.nc-op-start');
    var ticks = wrap.querySelectorAll('.nc-op-meter i');

    // credits + a written version of the film (for anyone who can't watch it)
    crBox.innerHTML = '<h3>Where the pictures come from</h3><ol>' + (O.credits || []).map(function (c) {
      return '<li><b>' + esc(c[0]) + '.</b> ' + esc(c[1]) + (c[2] ? ' · ' + esc(c[2]) : '') + (c[3] ? ' · <a href="' + esc(c[3]) + '" target="_blank" rel="noopener">source</a>' : '') + '</li>';
    }).join('') + '</ol><h3>What the film says</h3><p>' + F.map(function (f) { return esc(f.line); }).join(' ') + ' ' + esc(O.question) + '</p>';

    // frames
    // OUT (near to far): the frames are listed in playing order, smallest first; G holds them biggest first,
    // and each frame's fx/fy says where the frame played just before it sits inside it.
    var els = G.map(function (f) {
      var e;
      if (f.type === 'air') { e = mk('canvas', 'nc-op-f nc-op-air'); }
      else { e = mk('img', 'nc-op-f'); e.alt = ''; e.decoding = 'async'; e.src = f.img; e.draggable = false; }
      e.style.opacity = '0';
      box.appendChild(e);
      return e;
    });

    var Sw = 0, Sh = 0, base = [];
    function layout() {
      Sw = stage.clientWidth; Sh = stage.clientHeight;
      base = G.map(function (f, i) {
        var w = f.w || Sw, h = f.h || Sh;
        if (f.type === 'air') { w = Sw; h = Sh; sizeAir(els[i]); }
        var c = f.fit === 'contain' ? Math.min(Sw / w, Sh / h) : Math.max(Sw / w, Sh / h);
        if (f.fit === 'contain') c *= 1.05;
        var bw = w * c, bh = h * c;
        els[i].style.width = bw + 'px'; els[i].style.height = bh + 'px';
        return { w: bw, h: bh };
      });
      render(z);
    }

    // the air: drifting CO2 (and a few water) molecules, drawn as a model
    var mol = [], airCtx = null, airW = 0, airH = 0;
    function sizeAir(cv) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(Sw * dpr); cv.height = Math.round(Sh * dpr);
      airCtx = cv.getContext('2d'); airCtx.setTransform(dpr, 0, 0, dpr, 0, 0); airW = Sw; airH = Sh;
      if (!mol.length) {
        for (var i = 0; i < 26; i++) {
          mol.push({ x: Math.random(), y: Math.random(), d: 0.35 + Math.random() * 0.9, a: Math.random() * 6.28,
            vx: (Math.random() - 0.5) * 0.012, vy: (Math.random() - 0.5) * 0.01, va: (Math.random() - 0.5) * 0.4, w: i % 5 === 4 });
        }
        mol.sort(function (p, q) { return p.d - q.d; });
      }
    }
    function atom(x, y, r, c1, c2, blur) {
      var g = airCtx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, c1); g.addColorStop(1, c2);
      airCtx.fillStyle = g; airCtx.globalAlpha = blur;
      airCtx.beginPath(); airCtx.arc(x, y, r, 0, 6.2832); airCtx.fill();
    }
    function drawAir(dt) {
      if (!airCtx) return;
      var g = airCtx.createRadialGradient(airW / 2, airH / 2, 10, airW / 2, airH / 2, Math.max(airW, airH) * 0.7);
      g.addColorStop(0, '#16324a'); g.addColorStop(1, '#05070d');
      airCtx.globalAlpha = 1; airCtx.fillStyle = g; airCtx.fillRect(0, 0, airW, airH);
      var u = Math.min(airW, airH) / 9;
      mol.forEach(function (m) {
        m.x = (m.x + m.vx * dt + 1.2) % 1.2; m.y = (m.y + m.vy * dt + 1.2) % 1.2; m.a += m.va * dt;
        var x = (m.x - 0.1) * airW, y = (m.y - 0.1) * airH, r = u * 0.32 * m.d, al = 0.35 + 0.65 * (1 - Math.abs(m.d - 0.9));
        var cx = Math.cos(m.a), sy = Math.sin(m.a);
        if (m.w) { // water: O in the middle, two small H
          atom(x + cx * r * 1.1 - sy * r * 0.7, y + sy * r * 1.1 + cx * r * 0.7, r * 0.62, '#ffffff', '#9fb3c8', al);
          atom(x - cx * r * 1.1 - sy * r * 0.7, y - sy * r * 1.1 + cx * r * 0.7, r * 0.62, '#ffffff', '#9fb3c8', al);
          atom(x, y, r * 1.05, '#ff8a80', '#b3261e', al);
        } else {   // carbon dioxide: O = C = O in a line
          atom(x - cx * r * 1.75, y - sy * r * 1.75, r * 1.05, '#ff8a80', '#b3261e', al);
          atom(x + cx * r * 1.75, y + sy * r * 1.75, r * 1.05, '#ff8a80', '#b3261e', al);
          atom(x, y, r * 0.95, '#8d99a6', '#1d232b', al);
        }
      });
      airCtx.globalAlpha = 1;
    }

    // z runs from -1 (black) to N-1 (the air); the title appears after that
    var z = -1, playing = false, last = 0, held = 0, ended = false, lastStep = -2, subI = -1;
    function ease(u) { return u - Math.sin(u * 6.2832) / 6.2832 * 0.55; } // lingers at each picture
    function render(zz) {
      var gz = OUT ? (zz < 0 ? N - 1 : (N - 1) - zz) : zz;
      var i = Math.floor(gz), t = gz - i;
      if (gz < 0) { i = 0; t = 0; }
      if (i >= N - 1) { i = N - 1; t = 0; }
      // captions follow the playing order
      var iL = Math.floor(zz), tL = zz - iL;
      if (zz < 0) { iL = 0; tL = 0; }
      if (iL >= N - 1) { iL = N - 1; tL = 0; }
      for (var k = 0; k < N; k++) {
        var e = els[k];
        if (k !== i && k !== i + 1) { if (e.style.opacity !== '0') e.style.opacity = '0'; continue; }
        var f = G[k], b = base[k];
        var s, cx, cy, op = 1;
        if (k === i) {
          var tz = zz < 0 ? 0 : t;
          s = Math.pow(R, tz);
          var p = smooth(0, 1, tz);
          cx = lerp(0.5, f.fx, p); cy = lerp(0.5, f.fy, p);
          if (zz < 0) { s = lerp(0.82, 1, smooth(-1, 0, zz)); op = smooth(-1, -0.45, zz); }
          var left = Sw / 2 - cx * b.w * s, top = Sh / 2 - cy * b.h * s;
          e.style.transform = 'translate3d(' + left.toFixed(1) + 'px,' + top.toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
          e.style.opacity = String(op);
          e.style.zIndex = '1';
          e.classList.remove('nc-feather');
          e.style.webkitMaskImage = e.style.maskImage = '';
          e._P = { x: Sw / 2 + (f.fx - cx) * b.w * s, y: Sh / 2 + (f.fy - cy) * b.h * s, s: s };
        } else {
          var P = els[i]._P; if (!P) continue;
          var s2 = P.s / R, l2 = P.x - 0.5 * b.w * s2, t2 = P.y - 0.5 * b.h * s2;
          e.style.transform = 'translate3d(' + l2.toFixed(1) + 'px,' + t2.toFixed(1) + 'px,0) scale(' + s2.toFixed(4) + ')';
          e.style.opacity = String(smooth(0.35, 0.8, t));
          e.style.zIndex = '2';
          // a soft rectangular edge that shrinks to nothing by the time this picture fills the screen
          var fe = (lerp(26, 0, smooth(0.8, 1, t))).toFixed(1);
          var g1 = 'linear-gradient(to right, transparent 0%, #000 ' + fe + '%, #000 ' + (100 - fe) + '%, transparent 100%)';
          var g2 = 'linear-gradient(to bottom, transparent 0%, #000 ' + fe + '%, #000 ' + (100 - fe) + '%, transparent 100%)';
          e.style.webkitMaskImage = e.style.maskImage = g1 + ',' + g2;
          e.style.webkitMaskComposite = 'source-in'; e.style.maskComposite = 'intersect';
        }
      }
      // captions belong to the picture in front
      var front = zz < 0 ? 0 : (tL > 0.9 && iL < N - 1 ? iL + 1 : iL);
      var cOp;
      if (zz < 0) cOp = smooth(-0.45, 0, zz);
      else if (iL >= N - 1) cOp = 1;
      else if (tL < 0.62) cOp = 1;
      else if (tL < 0.9) cOp = 1 - smooth(0.62, 0.8, tL);
      else cOp = smooth(0.9, 1, tL);
      if (cap._i !== front) { cap._i = front; capT.textContent = F[front].label; capS.textContent = F[front].scale; for (var q = 0; q < ticks.length; q++) ticks[q].classList.toggle('on', q <= front); }
      cap.style.opacity = String(ended ? 0 : cOp);
      var subOp = zz < -0.2 ? 0 : (iL >= N - 1 ? 1 : (tL < 0.7 ? 1 : 1 - smooth(0.7, 0.86, tL)));
      if (tL > 0.92 && iL < N - 1) subOp = 0;
      var sI = (tL > 0.92 && iL < N - 1) ? -1 : (zz < -0.2 ? -1 : iL);
      if (sI !== subI) { subI = sI; sub.textContent = sI < 0 ? '' : F[sI].line; }
      sub.style.opacity = String(ended ? 0 : subOp);
      if (iL !== lastStep && zz >= 0 && tL > 0.35 && iL < N - 1) { lastStep = iL; Snd.whoosh(); }
    }

    var rafId = 0;
    function tick(now) {
      rafId = requestAnimationFrame(tick);
      var dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
      // the air keeps drifting even when the film is finished
      if (els[N - 1].style.opacity !== '0' || ended) drawAir(dt * 4);
      if (!playing) return;
      // wait for the next picture to load before zooming into it
      var nextI = Math.min(N - 1, Math.floor(z) + 1), ne = els[OUT ? N - 1 - nextI : nextI];
      if (ne.tagName === 'IMG' && !ne.complete && z - Math.floor(z) > 0.3) { return; }
      var fr = frontAt(z);
      if (fr !== lastFront) { lastFront = fr; if (voiceOn && F[fr].clip) Voice.play(F[fr].clip); }
      if (z < 0) z = Math.min(0, z + dt / PRE);
      else if (z < TITLE_AT) {
        var u = (z - Math.floor(z)) ; // position within the step
        var raw = (Math.floor(z) + invEase(u)) + dt / stepFor(Math.floor(z));
        z = Math.min(TITLE_AT, Math.floor(raw) + ease(raw - Math.floor(raw)));
      } else {
        held += dt;
        var holdFor = Math.max(1.6, ((F[N - 1].dur || 0) + 0.8) - (stepFor(N - 2) * 0.1));
        if (held > holdFor && !ended) { finish(); if (voiceOn && O.titleClip) setTimeout(function () { if (ended) Voice.play(O.titleClip); }, 700); }
      }
      render(z);
    }
    // ease() is monotonic; invert it numerically so pause/resume keeps its place
    function invEase(y) { var lo = 0, hi = 1; for (var k = 0; k < 18; k++) { var m = (lo + hi) / 2; if (ease(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; }

    function finish() {
      ended = true; playing = false; wrap.classList.add('nc-op-end'); wrap.classList.remove('nc-op-poster'); startB.hidden = true;
      z = N - 1; render(z);
      Snd.chime();
      store.seen = 1; save();
      pp.hidden = true; skip.hidden = true;
    }
    function play(fromStart) {
      if (fromStart) { z = -1; held = 0; ended = false; lastStep = -2; lastFront = -1; wrap.classList.remove('nc-op-end'); }
      startB.hidden = true; pp.hidden = false; skip.hidden = false; wrap.classList.remove('nc-op-poster');
      playing = true; last = 0; wrap.classList.add('nc-op-playing'); wrap.classList.remove('nc-op-paused');
      pp.textContent = '❚❚'; pp.setAttribute('aria-label', 'Pause');
      if (!rafId) rafId = requestAnimationFrame(tick);
    }
    function pause() {
      playing = false; wrap.classList.add('nc-op-paused'); Voice.stop(); lastFront = -1;
      pp.textContent = '▶'; pp.setAttribute('aria-label', 'Play');
    }
    pp.addEventListener('click', function () { playing ? pause() : play(false); });
    skip.addEventListener('click', function () { Voice.stop(); finish(); });
    function soundUI() {
      snd.setAttribute('aria-pressed', voiceOn ? 'true' : 'false');
      snd.innerHTML = (voiceOn ? '🔊' : '🔈') + '<span>' + (voiceOn ? 'Sound on' : 'Sound off') + '</span>';
    }
    function begin() { if (voiceOn) { Snd.set(true); Voice.unlock(); } soundUI(); if (RM) return stillsStart(); play(true); }
    wrap.querySelector('.nc-op-again').addEventListener('click', begin);
    startB.addEventListener('click', begin);
    snd.addEventListener('click', function () {
      var v = !voiceOn; voiceOn = v; Snd.set(v); if (!v) Voice.stop(); else Voice.unlock();
      snd.setAttribute('aria-pressed', v ? 'true' : 'false');
      snd.innerHTML = (v ? '🔊' : '🔈') + '<span>' + (v ? 'Sound on' : 'Sound') + '</span>';
      snd.setAttribute('aria-label', v ? 'Turn sound off' : 'Turn sound on');
    });
    crB.addEventListener('click', function () {
      var open = crBox.hidden; crBox.hidden = !open; crB.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden && playing) pause(); });
    document.addEventListener('optima:quiet', function () { if (playing) pause(); });  // tab change (assets/tab-quiet.js)

    // reduced motion: no zooming. The pictures appear one at a time, at the student's pace.
    var stillI = -1;
    function stillsStart() {
      ended = false; wrap.classList.remove('nc-op-end'); wrap.classList.add('nc-op-stills');
      startB.hidden = true; stillI = -1; stillsNext();
    }
    function stillsNext() {
      stillI++;
      if (stillI >= N) { wrap.classList.remove('nc-op-stills'); finish(); return; }
      z = stillI; render(z); if (voiceOn && F[stillI].clip) Voice.play(F[stillI].clip);
    }
    stage.addEventListener('click', function (e) {
      if (wrap.classList.contains('nc-op-stills') && !e.target.closest('button')) stillsNext();
    });
    var nextStill = mk('button', 'nc-op-b nc-op-next', 'Next picture →'); nextStill.type = 'button';
    nextStill.addEventListener('click', function (e) { e.stopPropagation(); stillsNext(); });
    wrap.querySelector('.nc-op-ctl').insertBefore(nextStill, skip);

    // only on the first tab (the banner rule)
    var origSwitch = window.switchTab;
    if (typeof origSwitch === 'function') {
      window.switchTab = function (id) {
        origSwitch.apply(this, arguments);
        var first = id === 'vocab';
        wrap.hidden = !first;
        if (!first && playing) pause();
      };
    }

    window.addEventListener('resize', function () { layout(); });
    layout();
    rafId = requestAnimationFrame(tick);

    if (RM) { ended = true; wrap.classList.add('nc-op-end'); z = N - 1; render(z); pp.hidden = true; skip.hidden = true; startB.hidden = false; return; }
    if (store.seen) { finish(); soundUI(); }
    else { z = 0; render(0); pp.hidden = true; skip.hidden = true; startB.hidden = false; wrap.classList.add('nc-op-poster'); soundUI(); }
    window.__ncOpener = { play: play, pause: pause, finish: finish, seek: function (v) { z = v; render(z); }, state: function () { return { z: z, playing: playing, ended: ended }; } };
  }

  /* ───────────── Shared helpers ───────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function words(s) { return (String(s).trim().match(/[A-Za-z0-9'’]+/g) || []).length; }
  function hide(el) { if (el) el.classList.add('nc-hide'); }
  function job(list) { return '<ol class="nc-job">' + list.map(function (j) { return '<li>' + esc(j) + '</li>'; }).join('') + '</ol>'; }
  function gameHead(kicker, title) { return '<div class="nc-g-k">' + esc(kicker) + '</div><h4 class="nc-g-t">' + esc(title) + '</h4>'; }
  function after(ref, el) { ref.parentNode.insertBefore(el, ref.nextSibling); return el; }
  function before(ref, el) { ref.parentNode.insertBefore(el, ref); return el; }
  function textEl(root, needle) {
    var all = $$('p, div', root).filter(function (e) { return e.children.length < 6 && e.textContent.indexOf(needle) > -1; });
    all.sort(function (a, b) { return a.textContent.length - b.textContent.length; });
    return all[0] || null;
  }
  function refresh() { if (typeof window.refreshGathered === 'function') { try { window.refreshGathered(); } catch (e) {} } }

  // a short success sound (only after a tap, never on load)
  var pctx = null;
  function ping(bad) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      pctx = pctx || new AC();
      var t = pctx.currentTime, notes = bad ? [220, 196] : [784, 1175];
      notes.forEach(function (f, i) {
        var o = pctx.createOscillator(), g = pctx.createGain(); o.type = bad ? 'triangle' : 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t + i * 0.09); g.gain.linearRampToValueAtTime(bad ? 0.06 : 0.12, t + i * 0.09 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.45);
        o.connect(g); g.connect(pctx.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.5);
      });
    } catch (e) {}
  }

  // notes that stay until the student closes them (at most 3)
  var noteBox = null;
  function note(html) {
    if (!noteBox) { noteBox = mk('div', 'nc-notes'); noteBox.setAttribute('aria-live', 'polite'); document.body.appendChild(noteBox); }
    var n = mk('div', 'nc-note', '<div>' + html + '</div><button type="button" aria-label="Close">✕</button>');
    n.querySelector('button').addEventListener('click', function () { n.remove(); });
    noteBox.appendChild(n);
    while (noteBox.children.length > 3) noteBox.firstChild.remove();
    return n;
  }

  /* ───────────── The Keeper: a clip card with Spotlight ───────────── */
  var KEEPER_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#18295a"/><path d="M14 27v-3a10 10 0 0 1 20 0v3" fill="none" stroke="#cfe8ff" stroke-width="2.6" stroke-linecap="round"/><rect x="11.5" y="26" width="6" height="9" rx="2.5" fill="#7fe0a8"/><rect x="30.5" y="26" width="6" height="9" rx="2.5" fill="#7fe0a8"/></svg>';
  function keeperCard(key) {
    var K = D.keeper && D.keeper.clips && D.keeper.clips[key];
    if (!K) return null;
    var c = mk('div', 'nc-k');
    c.innerHTML = '<div class="nc-k-face">' + KEEPER_SVG + '</div>' +
      '<div class="nc-k-body"><div class="nc-k-name">' + esc(D.keeper.name) + (D.keeper.role ? ' <span>' + esc(D.keeper.role) + '</span>' : '') + '</div>' +
      '<div class="nc-k-row"><button type="button" class="nc-k-play">▶ Listen</button><button type="button" class="nc-k-read" aria-expanded="false">Read the words</button><span class="nc-k-bar"><i></i></span></div>' +
      '<p class="nc-k-text" hidden>' + esc(K.text) + '</p></div>';
    var play = c.querySelector('.nc-k-play'), read = c.querySelector('.nc-k-read'), txt = c.querySelector('.nc-k-text'), bar = c.querySelector('.nc-k-bar i');
    var fired = [];
    function clear() { $$('.nc-cue-now').forEach(function (e) { e.classList.remove('nc-cue-now', 'nc-fx-glow', 'nc-fx-pop', 'nc-fx-wiggle', 'nc-fx-point', 'nc-fx-trace', 'nc-fx-reveal'); }); }
    function cueAt(t, d) {
      var cues = K.cues || [], plain = K.text.replace(/[^A-Za-z0-9' ]/g, ' ');
      cues.forEach(function (q, i) {
        if (fired[i]) return;
        var at = plain.toLowerCase().indexOf(q.at.toLowerCase().replace(/[^a-z0-9' ]/g, ' '));
        if (at < 0) { if (!fired[i]) { fired[i] = 1; window.NC_FAILED.push('cue:' + key + ':' + q.at); } return; }
        var when = (at / plain.length) * (d || K.dur);
        if (t >= when) {
          fired[i] = 1;
          var els = $$(q.sel); if (!els.length) return;
          if (!q.all) els = [els[q.i || 0] || els[0]];
          if (q.scroll !== false && els[0] && i === 0) { try { els[0].scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }); } catch (e) {} }
          els.forEach(function (e) {
            e.classList.add('nc-cue-now', 'nc-fx-' + (RM ? 'glow' : (q.fx || 'glow')));
            setTimeout(function () { e.classList.remove('nc-cue-now', 'nc-fx-' + (q.fx || 'glow'), 'nc-fx-glow'); }, 2600);
          });
        }
      });
    }
    function stopUI() { play.textContent = '▶ Listen'; c.classList.remove('nc-k-on'); bar.style.width = '0'; }
    play.addEventListener('click', function () {
      if (Voice.key() === key) { Voice.stop(); return; }
      fired = []; clear();
      play.textContent = '❚❚ Pause'; c.classList.add('nc-k-on');
      Voice.play(key, {
        onTime: function (t, d) { bar.style.width = (d ? (t / d * 100) : 0) + '%'; cueAt(t, d); },
        onEnd: function () { stopUI(); }
      });
      store.heard = store.heard || {}; store.heard[key] = 1; save();
    });
    read.addEventListener('click', function () { txt.hidden = !txt.hidden; read.setAttribute('aria-expanded', String(!txt.hidden)); read.textContent = txt.hidden ? 'Read the words' : 'Hide the words'; });
    return c;
  }
  function putKeeper(key, ref, where) {
    var c = keeperCard(key); if (!c || !ref) return null;
    return where === 'before' ? before(ref, c) : (where === 'prepend' ? ref.insertBefore(c, ref.firstChild) : after(ref, c));
  }

  /* ───────────── The year-long notebook (bound pages across lessons) ───────────── */
  var BOOK = 'oao.nc.g5sci.notebook';
  function book() { try { return JSON.parse(localStorage.getItem(BOOK) || '{}') || {}; } catch (e) { return {}; } }
  // a week can have two lessons on one page: D.part (2 = day 2) keeps day 2's work beside day 1's instead of over it
  function slot(b) { var s = b[D.page] = b[D.page] || {}; s.page = D.page; if (!D.part) return s; return (s['part' + D.part] = s['part' + D.part] || {}); }
  function cabinetCount(bk) {
    var n = 0;
    Object.keys(bk).forEach(function (k) { var p = bk[k] || {}; if (p.cabinet) n++; Object.keys(p).forEach(function (q) { if (/^part\d/.test(q) && p[q] && p[q].cabinet) n++; }); });
    return n;
  }
  function bind(extra) {
    var b = book(); Object.assign(slot(b), { title: D.title, lesson: D.lesson, at: Date.now() }, extra || {});
    try { localStorage.setItem(BOOK, JSON.stringify(b)); } catch (e) {}
    renderRibbon();
  }
  var ribbon = null;
  function renderRibbon() {
    if (!ribbon) return;
    var b = book(), n = Object.keys(b).length, P = D.pages || 30, dots = '';
    for (var i = 1; i <= P; i++) dots += '<i class="' + (b[i] ? 'on' : '') + (i === D.page ? ' me' : '') + '" title="Page ' + i + '"></i>';
    ribbon.innerHTML = '<span class="nc-rb-k">📓 My Notebook Chain</span><span class="nc-rb-dots" aria-hidden="true">' + dots + '</span><span class="nc-rb-n">' + n + ' of ' + P + ' pages</span>';
  }
  function buildRibbon(parent) {
    if (!parent) return;
    ribbon = mk('div', 'nc-ribbon'); parent.appendChild(ribbon); renderRibbon();
  }

  /* ───────────── Lean shape: tabs, cuts, figure ───────────── */
  function buildLean() {
    var T = D.tabs || {};
    (T.hide || []).forEach(function (id) { var b = $('.tab-btn[data-tab="' + id + '"]'); if (b) b.hidden = true; });
    Object.keys(T.labels || {}).forEach(function (id) {
      var b = $('.tab-btn[data-tab="' + id + '"]'); if (!b) return;
      var chk = b.querySelector('.tab-check');
      b.textContent = T.labels[id]; if (chk) b.appendChild(chk);
    });
    var orig = window.switchTab, intro = $('.intro-2col');
    if (typeof orig === 'function') {
      window.switchTab = function (id) {
        id = (T.redirect || {})[id] || id;
        var r = orig.call(this, id);
        if (intro) intro.classList.toggle('nc-hide', id !== 'vocab');
        return r;
      };
    }
    // progress bar: count only the tabs students can see (with a hidden tab, the last step stopped at 80%)
    if (typeof window.updateProgress === 'function' && window.tabProgress) {
      window.updateProgress = function () {
        var ids = Object.keys(window.tabProgress).filter(function (k) { return (T.hide || []).indexOf(k) < 0; });
        var n = ids.filter(function (k) { return window.tabProgress[k]; }).length;
        var pct = Math.round(n / Math.max(1, ids.length) * 100);
        var f = document.getElementById('progressFill'), pc = document.getElementById('progressPct');
        if (f) f.style.width = pct + '%'; if (pc) pc.textContent = pct + '%';
      };
      window.updateProgress();
    }
    // next buttons: the Lesson goes straight to Self-Check
    $$('#tab-lesson .tab-next-btn').forEach(function (b) { b.setAttribute('onclick', "switchTab('quiz')"); b.textContent = 'Continue to 🧠 Self-Check →'; });
    $$('#tab-vocab .tab-next-btn').forEach(function (b) { b.textContent = 'Continue to 📖 The Lesson →'; });
    // the photo at the top of the Lesson
    var FG = D.figure;
    if (FG) {
      var fig = $(FG.sel);
      if (fig) {
        fig.innerHTML = '<div class="lesson-figure-label">' + esc(FG.label) + '</div><img src="' + esc(FG.img) + '" alt="' + esc(FG.alt) + '"><div class="lesson-figure-caption">' + esc(FG.caption) + ' <span class="nc-credit">' + esc(FG.credit) + '</span></div>';
      }
    }
    // the lean cuts in the Lesson (one thinking stop per tab, no extra callouts)
    $$('#tab-lesson .socratic-q').forEach(hide);
    hide($('#tab-lesson .mind-blow')); hide($('#tab-lesson .go-deeper'));
    var rw = textEl($('#tab-lesson'), 'Real-World Connection'); if (rw && rw.tagName === 'P') hide(rw);
    // the Investigate tab's content lives in Part 4 now
    var ex = $('#tab-explore'); if (ex) ex.classList.add('nc-merged');
    // Warm-Up: the "copy this sentence" box gives the answer away before the bets
    var copy = textEl($('#tab-vocab'), 'Copy this sentence');
    if (copy) { var c2 = copy; while (c2.parentNode && !c2.parentNode.classList.contains('card-body') && c2.parentNode.id !== 'tab-vocab') c2 = c2.parentNode; hide(c2); }
    // clean top: everything is answered on the page, details live in the info strip
    hide($('.need-strip')); hide($('.info-strip'));
    (D.leanHide || []).forEach(function (sel) { $$(sel).forEach(hide); });
    (D.leanHideText || []).forEach(function (needle) {
      var e = textEl($('#tab-lesson'), needle); if (!e) return;
      while (e.parentNode && !e.parentNode.classList.contains('act-body') && e.parentNode.id !== 'tab-lesson') e = e.parentNode;
      hide(e);
    });
    if (D.opener) { var bq = $$('.intro-2col .card').filter(function (c) { return /Big Question/i.test(c.textContent); })[0]; if (bq) { hide(bq); var i2 = $('.intro-2col'); if (i2) i2.classList.add('nc-one'); } }
  }

  /* ───────────── Warm-Up: Build the tree (a prediction) ───────────── */
  var PRED_LINE = null; // set by a warm-up module that is not the tree: returns [heading, summary]
  var PRED_COL = { soil: '#8d6e63', water: '#3498db', air: '#a6dcef', sun: '#f5b041' };
  function buildBets() {
    var W = D.warmup; if (!W || !W.predict) return;
    var B = W.predict, pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var host = pred.closest('.response-q') || pred.parentNode;
    var card = host.closest('.activity-card') || host.parentNode;
    $$('.callout, .socratic-q', card).forEach(hide);
    // store.tree = the source chosen for each of the 10 pieces, bottom to top
    store.tree = store.tree || [];
    var g = mk('div', 'nc-g nc-pred');
    var pieces = '', cx = 200, cy = 200, R = 182;
    for (var i = 0; i < 10; i++) {
      var a0 = (-90 + i * 36) * Math.PI / 180, a1 = (-90 + (i + 1) * 36) * Math.PI / 180;
      var x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0), x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
      pieces += '<path class="nc-pc" data-i="' + i + '" d="M' + cx + ' ' + cy + ' L' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' A' + R + ' ' + R + ' 0 0 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Z"/>';
    }
    g.innerHTML = '<div class="nc-g-k">Warm-Up game</div><h4 class="nc-g-t nc-pred-title">' + esc(B.title) + '</h4><p class="nc-p">' + esc(B.intro) + '</p>' + job(B.job) +
      '<div class="nc-pred-stage">' +
        '<figure class="nc-pred-fig"><svg class="nc-pred-tree" viewBox="0 0 400 400" role="img" aria-label="A real slice of a tree trunk, cut into 10 equal pieces. Each piece stands for about 16 pounds of the willow.">' +
          '<defs><clipPath id="ncSliceClip"><circle cx="200" cy="200" r="190"/></clipPath><radialGradient id="ncBark" cx="50%" cy="50%" r="50%"><stop offset="0.93" stop-color="#5d4037" stop-opacity="0"/><stop offset="1" stop-color="#3e2723"/></radialGradient></defs>' +
          '<circle cx="200" cy="200" r="196" fill="#4e342e"/>' +
          '<image href="' + esc(B.slice) + '" x="10" y="10" width="380" height="380" clip-path="url(#ncSliceClip)" preserveAspectRatio="xMidYMid slice"/>' +
          '<circle cx="200" cy="200" r="190" fill="url(#ncBark)"/>' +
          pieces +
        '</svg><figcaption class="nc-credit">' + esc(B.sliceCredit) + '</figcaption></figure>' +
        '<div class="nc-pred-side">' +
          '<div class="nc-q" style="margin-top:0">Fill the next piece with…</div>' +
          '<div class="nc-pred-srcs">' + B.sources.map(function (p) {
            return '<button type="button" class="nc-pred-src" data-k="' + p.k + '"><span class="nc-sw" style="background:' + PRED_COL[p.k] + '"></span><span class="nc-bet-ic">' + p.icon + '</span><b>' + esc(p.label) + '</b><span class="nc-pred-n">0 pieces</span></button>';
          }).join('') + '</div>' +
          '<div class="nc-bet-foot"><button type="button" class="nc-pred-undo">↶ Undo</button><button type="button" class="nc-bet-reset">↺ Start over</button><span class="nc-bet-left"></span></div>' +
        '</div>' +
      '</div>' +
      '<div class="nc-bet-seal" hidden>' + esc(B.saved) + '</div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(B.reasonPrompt) + '</label>';
    before(host, g);
    pred.placeholder = 'I think most of the tree came from ___ because…';
    var left = g.querySelector('.nc-bet-left'), seal = g.querySelector('.nc-bet-seal');
    function counts() { var c = { soil: 0, water: 0, air: 0, sun: 0 }; store.tree.forEach(function (k) { c[k]++; }); store.bets = c; return c; }
    function draw() {
      var c = counts();
      $$('.nc-pc', g).forEach(function (r) {
        var k = store.tree[+r.dataset.i];
        r.setAttribute('fill', k ? PRED_COL[k] : 'rgba(255,255,255,0)'); r.setAttribute('fill-opacity', k ? '0.82' : '0');
        r.setAttribute('stroke', 'rgba(255,255,255,0.9)'); r.setAttribute('stroke-width', '2');
        r.classList.toggle('next', !k && +r.dataset.i === store.tree.length);
      });
      $$('.nc-pred-src', g).forEach(function (b) { var n = c[b.dataset.k]; b.querySelector('.nc-pred-n').textContent = n + (n === 1 ? ' piece' : ' pieces'); });
      var rest = 10 - store.tree.length;
      left.textContent = rest ? rest + ' pieces left' : 'Your tree is built.';
      seal.hidden = !!rest; g.classList.toggle('nc-done', !rest);
      if (!rest && !store.betsDone) { store.betsDone = 1; save(); ping(); bind({ prediction: c }); }
      refresh();
    }
    function add(k) {
      if (store.tree.length >= 10) { ping(true); return; }
      store.tree.push(k); save(); draw();
      var r = $('.nc-pc[data-i="' + (store.tree.length - 1) + '"]', g);
      if (r && !RM) { r.classList.remove('pop'); void r.getBBox(); r.classList.add('pop'); }
    }
    $$('.nc-pred-src', g).forEach(function (b) { b.addEventListener('click', function () { add(b.dataset.k); }); });
    g.querySelector('.nc-pred-undo').addEventListener('click', function () { store.tree.pop(); store.betsDone = 0; save(); draw(); });
    g.querySelector('.nc-bet-reset').addEventListener('click', function () { store.tree = []; store.betsDone = 0; save(); draw(); });
    draw();
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
  }

  /* ───────────── Word Lens ───────────── */
  function buildWordLens() {
    var L = D.wordlens; if (!L) return;
    var grid = $('#tab-vocab .vocab-grid'); if (!grid) return;
    var heard = store.words || {};
    var w = mk('div', 'nc-wl');
    w.innerHTML = '<p class="nc-p">' + esc(L.intro) + '</p>' +
      '<div class="nc-wl-card" aria-live="polite"><div class="nc-wl-lens" aria-hidden="true">🔎</div><div class="nc-wl-word">Pick a word</div><div class="nc-wl-def">Tap a word sticker below.</div></div>' +
      '<div class="nc-wl-stickers">' + L.words.map(function (x, i) { return '<button type="button" class="nc-wl-st" data-i="' + i + '"><span>' + x.icon + '</span>' + esc(x.w) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-wl-dots"></div>';
    grid.parentNode.insertBefore(w, grid); hide(grid);
    var oldP = grid.parentNode.querySelector(':scope > p'); if (oldP && /flip/i.test(oldP.textContent)) hide(oldP);
    putKeeper('k-words', w, 'before');
    var cardW = w.querySelector('.nc-wl-word'), cardD = w.querySelector('.nc-wl-def'), card = w.querySelector('.nc-wl-card'), dots = w.querySelector('.nc-wl-dots');
    function drawDots() {
      var n = 0; dots.innerHTML = L.words.map(function (x, i) { if (heard[i]) n++; return '<i class="' + (heard[i] ? 'on' : '') + '"></i>'; }).join('') + '<span>' + n + ' of ' + L.words.length + ' words</span>';
      $$('.nc-wl-st', w).forEach(function (b) { b.classList.toggle('seen', !!heard[b.dataset.i]); });
    }
    $$('.nc-wl-st', w).forEach(function (b) {
      b.addEventListener('click', function () {
        var x = L.words[+b.dataset.i];
        card.classList.remove('nc-wl-go'); void card.offsetWidth; card.classList.add('nc-wl-go');
        cardW.textContent = x.w; cardD.textContent = x.def;
        heard[b.dataset.i] = 1; store.words = heard; save(); drawDots();
        if (x.clip) Voice.play(x.clip);
        if (Object.keys(heard).length === L.words.length && !store.wordsDone) { store.wordsDone = 1; save(); ping(); note('📚 You heard all six words.'); }
      });
    });
    drawDots();
  }

  /* ───────────── Part 1: the real 1648 page ───────────── */
  function buildSource() {
    var S = D.source; if (!S) return;
    var p1 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 1|Section 1/.test(e.textContent); })[0];
    var body = p1 && p1.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 1 card missing');
    var card = mk('div', 'nc-g nc-src' + (S.w > S.h ? ' nc-src-wide' : ''));
    var rows = S.lines.map(function (l, i) {
      var top = (l.y[0] / S.h * 100).toFixed(2), hgt = ((l.y[1] - l.y[0]) / S.h * 100).toFixed(2);
      var xs = l.x ? ';left:' + (l.x[0] / S.w * 100).toFixed(2) + '%;width:' + ((l.x[1] - l.x[0]) / S.w * 100).toFixed(2) + '%' : '';
      return '<button type="button" class="nc-src-hl" data-i="' + i + '" style="top:' + top + '%;height:' + hgt + '%' + xs + '" aria-label="Line ' + (i + 1) + ': hear it in plain English"><span>' + (i + 1) + '</span></button>';
    }).join('');
    card.innerHTML = gameHead(S.kicker, S.title) + '<p class="nc-p">' + esc(S.intro) + '</p>' + job(S.job) +
      '<div class="nc-src-grid">' +
        '<div class="nc-src-page"><div class="nc-src-paper"><img src="' + esc(S.img) + '" alt="' + esc(S.alt || 'A printed page in Latin from 1648, describing the willow experiment.') + '" width="' + S.w + '" height="' + S.h + '">' + rows + '</div>' +
          '<div class="nc-src-tag">' + esc(S.tag || 'Real source from 1648') + '</div></div>' +
        '<div class="nc-src-side">' +
          '<div class="nc-src-en" aria-live="polite"><div class="nc-src-en-k">Plain English</div><div class="nc-src-en-t">Tap a yellow line on the page.</div></div>' +
          '<div class="nc-src-read"><span class="nc-src-count">0</span> of ' + S.lines.length + ' lines read</div>' +
          '<div class="nc-src-asks"></div>' +
        '</div>' +
      '</div>' +
      (S.plate ? '<figure class="nc-src-plate"><img src="' + esc(S.plate.img) + '" alt="' + esc(S.plate.alt) + '" loading="lazy"><figcaption>' + esc(S.plate.cap) + '</figcaption></figure>' : '') +
      (S.wow ? '<div class="nc-wow"><div class="nc-wow-k">' + esc(S.wow.k || 'Wait, really?') + '</div><blockquote class="nc-wow-q">' + esc(S.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(S.wow.line) + '</p></div>' : '') +
      '<p class="nc-credit">' + esc(S.credit) + '</p>';
    body.appendChild(card);
    putKeeper('k-part1', card.querySelector('.nc-src-grid'), 'before');
    var en = card.querySelector('.nc-src-en-t'), cnt = card.querySelector('.nc-src-count'), asksBox = card.querySelector('.nc-src-asks');
    var read = store.read || {}, asks = S.asks || []; store.asks = store.asks || {};
    function askI() { var i = 0; while (i < asks.length && store.asks[i]) i++; return i; }
    function renderAsk(msg) {
      var now = askI();
      asksBox.innerHTML = asks.map(function (a, i) {
        if (i > now) return '<div class="nc-ask nc-ask-later">' + esc(a.q) + '</div>';
        var done = store.asks[i];
        return '<div class="nc-ask' + (done ? ' nc-ask-done' : ' nc-ask-now') + '"><div class="nc-ask-q">' + (done ? '✅ ' : '🔎 ') + esc(a.q) + '</div>' +
          '<div class="nc-ask-fb">' + (done ? esc(a.yes) : (msg ? '<span class="nc-ask-no">🤔 ' + esc(msg) + '</span>' : '')) + '</div></div>';
      }).join('');
      if (asks.length) card.classList.toggle('nc-done', now >= asks.length);
    }
    function mark() {
      var n = 0;
      $$('.nc-src-hl', card).forEach(function (b) { var r = !!read[b.dataset.i]; b.classList.toggle('nc-read', r); if (r) n++; });
      cnt.textContent = n;
      if (!asks.length) card.classList.toggle('nc-done', n >= S.lines.length); // no hunts: done when every line is read
    }
    $$('.nc-src-hl', card).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.dataset.i, L = S.lines[i];
        $$('.nc-src-hl', card).forEach(function (x) { x.classList.toggle('nc-now', x === b); });
        en.innerHTML = '<span class="nc-src-ln">Line ' + (i + 1) + '</span> “' + esc(L.en) + '”';
        if (L.clip) Voice.play(L.clip);
        read[i] = 1; store.read = read; save(); mark();
        var a = asks[askI()];
        if (!a) return;
        if (L.tag === a.tag) {
          store.asks[askI()] = 1; save(); ping(); b.classList.add('nc-hit'); setTimeout(function () { b.classList.remove('nc-hit'); }, 900);
          renderAsk();
          if (askI() >= asks.length) note('📜 Part 1 done: you found both lines on the real page.');
        } else renderAsk(a.no);
      });
    });
    mark(); renderAsk();
  }

  /* ───────────── Part 2: Weigh the air ───────────── */
  function buildAir() {
    var A = D.air; if (!A) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    var g = mk('div', 'nc-g nc-air');
    g.innerHTML = gameHead(A.kicker, A.title) + '<div class="nc-why">' + esc(A.why) + '</div>' + job(A.job) +
      '<div class="nc-air-stage">' +
        '<svg class="nc-air-svg" viewBox="0 0 420 230" role="img" aria-label="A soccer ball on a digital kitchen scale, with a hand pump connected by a hose.">' +
          '<defs>' +
            '<radialGradient id="ncBall" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#e9edf2"/><stop offset="1" stop-color="#9aa6b2"/></radialGradient>' +
            '<radialGradient id="ncBallShade" cx="40%" cy="30%" r="75%"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/></radialGradient>' +
            '<linearGradient id="ncSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset="0.5" stop-color="#c3cad2"/><stop offset="1" stop-color="#8b96a3"/></linearGradient>' +
            '<linearGradient id="ncBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a5a6d"/><stop offset="1" stop-color="#26313e"/></linearGradient>' +
            '<linearGradient id="ncPump" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c0392b"/><stop offset="0.45" stop-color="#ff6f5e"/><stop offset="1" stop-color="#922b21"/></linearGradient>' +
            '<linearGradient id="ncTable" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7b98c"/><stop offset="1" stop-color="#b48a57"/></linearGradient>' +
            '<clipPath id="ncBallClip"><ellipse class="nc-air-clip" cx="205" cy="118" rx="44" ry="36"/></clipPath>' +
          '</defs>' +
          '<rect x="0" y="196" width="420" height="34" fill="url(#ncTable)"/>' +
          '<ellipse cx="205" cy="200" rx="110" ry="7" fill="#000" opacity="0.18"/>' +
          '<rect x="110" y="164" width="190" height="34" rx="9" fill="url(#ncBody)"/>' +
          '<rect x="104" y="152" width="202" height="13" rx="5" fill="url(#ncSteel)" stroke="#7d8894" stroke-width="0.8"/>' +
          '<rect x="146" y="171" width="118" height="22" rx="4" fill="#06140b" stroke="#000" stroke-width="1"/>' +
          '<text class="nc-air-read" x="205" y="188" text-anchor="middle" font-family="\'Courier New\',monospace" font-weight="700" font-size="17" fill="#7dffb0">410.0 g</text>' +
          '<circle cx="282" cy="181" r="5" fill="#9aa6b2"/><text x="282" y="196" text-anchor="middle" font-size="6" fill="#c9d2dc" font-family="Nunito,sans-serif">TARE</text>' +
          '<ellipse cx="205" cy="153" rx="34" ry="5" fill="#000" opacity="0.22"/>' +
          '<g class="nc-air-ball">' +
            '<ellipse class="nc-air-blob" cx="205" cy="118" rx="44" ry="36" fill="url(#ncBall)"/>' +
            '<g clip-path="url(#ncBallClip)" fill="#1f252c">' +
              '<path d="M205 104 l12 9 -5 14 h-14 l-5 -14z"/>' +
              '<path d="M167 104 l10 -4 8 9 -4 12 -12 2 -6 -9z" opacity="0.92"/>' +
              '<path d="M243 104 l-10 -4 -8 9 4 12 12 2 6 -9z" opacity="0.92"/>' +
              '<path d="M188 146 l6 -12 h22 l6 12 -10 8 h-14z" opacity="0.85"/>' +
              '<path d="M195 80 l10 -4 10 4 -2 10 h-16z" opacity="0.85"/>' +
            '</g>' +
            '<g clip-path="url(#ncBallClip)" fill="none" stroke="#9aa6b2" stroke-width="0.9" opacity="0.8"><path d="M217 113 L238 108 M212 127 L222 142 M198 127 L188 142 M193 113 L172 108 M205 104 L205 90"/></g>' +
            '<ellipse class="nc-air-shade" cx="205" cy="118" rx="44" ry="36" fill="url(#ncBallShade)"/>' +
            '<ellipse cx="190" cy="99" rx="13" ry="7" fill="#fff" opacity="0.55" transform="rotate(-25 190 99)"/>' +
          '</g>' +
          '<path d="M247 124 C 290 126, 300 168, 336 166" fill="none" stroke="#1f2a36" stroke-width="4.5" stroke-linecap="round"/>' +
          '<path d="M247 124 C 290 126, 300 168, 336 166" fill="none" stroke="#4a5a6d" stroke-width="2" stroke-linecap="round"/>' +
          '<g class="nc-air-pumpgfx">' +
            '<rect x="331" y="186" width="40" height="8" rx="3" fill="#2c3440"/>' +
            '<rect x="338" y="116" width="26" height="72" rx="6" fill="url(#ncPump)"/>' +
            '<rect x="338" y="132" width="26" height="4" fill="#fff" opacity="0.25"/>' +
            '<rect class="nc-air-rod" x="347" y="74" width="8" height="46" rx="2" fill="url(#ncSteel)"/>' +
            '<rect class="nc-air-handle" x="326" y="68" width="50" height="10" rx="5" fill="#1f2a36"/>' +
          '</g>' +
        '</svg>' +
        '<div class="nc-air-side"><button type="button" class="nc-btn nc-air-pump">💨 Pump</button><div class="nc-air-count">0 of ' + A.pumps + ' pumps</div><div class="nc-air-log"></div><button type="button" class="nc-air-reset" hidden>↺ Let the air out and try again</button></div>' +
      '</div>' +
      '<p class="nc-credit">' + esc(A.note) + '</p>' +
      '<div class="nc-air-q" hidden><div class="nc-q">' + esc(A.q) + '</div><div class="nc-opts">' + A.options.map(function (o, i) { return '<button type="button" class="nc-opt" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb" aria-live="polite"></div></div>';
    body.appendChild(g);
    putKeeper('k-part2', g.querySelector('.nc-air-stage'), 'before');
    var n = store.pumps || 0, readT = g.querySelector('.nc-air-read'), cnt = g.querySelector('.nc-air-count'), log = g.querySelector('.nc-air-log'), q = g.querySelector('.nc-air-q'), blob = g.querySelector('.nc-air-blob');
    function draw(anim) {
      var grams = (A.start + n * A.per).toFixed(1);
      readT.textContent = grams + ' g';
      cnt.textContent = n + ' of ' + A.pumps + ' pumps';
      var rx = 40 + n * 0.4, ry = 30 + n * 0.6; [blob, g.querySelector('.nc-air-clip'), g.querySelector('.nc-air-shade')].forEach(function (e) { if (e) { e.setAttribute('rx', rx.toFixed(1)); e.setAttribute('ry', ry.toFixed(1)); } });
      log.innerHTML = '<div>Start: <b>' + A.start.toFixed(1) + ' g</b></div>' + (n ? '<div>Now: <b>' + grams + ' g</b></div><div class="nc-air-diff">+' + (n * A.per).toFixed(1) + ' g of air</div>' : '');
      var full = n >= A.pumps, pb = g.querySelector('.nc-air-pump');
      pb.disabled = full; pb.textContent = full ? '💨 Pump (the ball is full)' : '💨 Pump';
      g.querySelector('.nc-air-reset').hidden = !n;
      if (full || store.airDone) q.hidden = false;
      if (anim && !RM) { g.classList.remove('nc-pumping'); void g.offsetWidth; g.classList.add('nc-pumping'); }
    }
    g.querySelector('.nc-air-reset').addEventListener('click', function () { n = 0; store.pumps = 0; save(); draw(false); });
    // the pump drawing works like the button
    var pg = g.querySelector('.nc-air-pumpgfx'); pg.style.cursor = 'pointer'; pg.addEventListener('click', function () { g.querySelector('.nc-air-pump').click(); });
    g.querySelector('.nc-air-pump').addEventListener('click', function () {
      if (n >= A.pumps) return; n++; store.pumps = n; save(); draw(true);
      try { var AC = window.AudioContext || window.webkitAudioContext; pctx = pctx || new AC(); var t = pctx.currentTime, src = pctx.createBufferSource(), len = pctx.sampleRate * 0.25, buf = pctx.createBuffer(1, len, pctx.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len); src.buffer = buf; var f = pctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; var gg = pctx.createGain(); gg.gain.value = 0.08; src.connect(f); f.connect(gg); gg.connect(pctx.destination); src.start(t); } catch (e) {}
    });
    var fb = g.querySelector('.nc-fb');
    $$('.nc-opt', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = A.options[+b.dataset.i];
        if (o.ok) { b.classList.add('ok'); fb.innerHTML = '✅ ' + esc(A.win); store.airDone = 1; save(); ping(); g.classList.add('nc-done'); }
        else { b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; ping(true); }
      });
    });
    draw(false);
    if (store.airDone) { var okb = $$('.nc-opt', g).filter(function (b) { return A.options[+b.dataset.i].ok; })[0]; if (okb) okb.classList.add('ok'); fb.innerHTML = '✅ ' + esc(A.win); g.classList.add('nc-done'); }
  }

  /* ───────────── Part 3: Read the bag ───────────── */
  function buildBag() {
    var B = D.bag; if (!B) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    var g = mk('div', 'nc-g nc-bag');
    var numsSvg = B.nums.map(function (x, i) { return '<g class="nc-bag-n" data-i="' + i + '" tabindex="0" role="button" aria-label="Number ' + (i + 1) + ' on the label"><rect x="' + (78 + i * 52) + '" y="128" width="44" height="40" rx="8" fill="#fff" stroke="#2e7d32" stroke-width="2.5"/><text x="' + (100 + i * 52) + '" y="157" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="22" fill="#1b5e20">' + x.n + '</text></g>'; }).join('<text x="0" y="0"></text>');
    g.innerHTML = gameHead(B.kicker, B.title) + '<div class="nc-why">' + esc(B.why) + '</div>' + job(B.job) +
      '<div class="nc-bag-stage">' +
        '<svg class="nc-bag-svg" viewBox="0 0 320 320" role="img" aria-label="A fertilizer bag labeled 10-10-10, net weight 20 pounds. An example made for this lesson.">' +
          '<defs><linearGradient id="ncBagG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9dcb8"/><stop offset="0.35" stop-color="#f8efd6"/><stop offset="0.7" stop-color="#efe2bf"/><stop offset="1" stop-color="#d8c79c"/></linearGradient>' +
          '<linearGradient id="ncBand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8f46"/><stop offset="1" stop-color="#2e6b33"/></linearGradient>' +
          '<filter id="ncBagSh" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-opacity="0.28"/></filter></defs>' +
          '<g filter="url(#ncBagSh)">' +
          '<path d="M46 34 L274 34 L286 296 Q160 310 34 296 Z" fill="url(#ncBagG)" stroke="#b39b6a" stroke-width="1.5"/>' +
          '<path d="M46 34 L274 34 L276 52 L44 52 Z" fill="#d3c08f"/>' +
          '<path d="M52 43 H268" stroke="#9c8655" stroke-width="1.5" stroke-dasharray="5 4"/>' +
          '<path d="M40 70 L280 70 L282 118 L38 118 Z" fill="url(#ncBand)"/>' +
          '<path d="M60 110 C 90 80 120 80 140 104" fill="none" stroke="#a5d6a7" stroke-width="3" opacity="0.6"/>' +
          '<text x="160" y="100" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="27" fill="#fff" letter-spacing="1">' + esc(B.brand) + '</text>' +
          '<text x="160" y="140" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="13" fill="#5d4037" letter-spacing="1.5">ALL-PURPOSE “PLANT FOOD”</text>' +
          '<rect x="68" y="150" width="184" height="66" rx="10" fill="#fffdf5" stroke="#c9b48a"/>' +
          '<text x="160" y="164" text-anchor="middle" font-family="Nunito,sans-serif" font-size="9" font-weight="800" fill="#8d6e63" letter-spacing="2">GUARANTEED ANALYSIS</text>' +
          B.nums.map(function (x, i) { return '<g class="nc-bag-n" data-i="' + i + '" tabindex="0" role="button" aria-label="Number ' + (i + 1) + ' on the label"><rect x="' + (84 + i * 52) + '" y="170" width="44" height="38" rx="8" fill="#fff" stroke="#2e7d32" stroke-width="2.5"/><text x="' + (106 + i * 52) + '" y="197" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="22" fill="#1b5e20">' + x.n + '</text></g>'; }).join('') +
          '<text x="160" y="232" text-anchor="middle" font-family="Nunito,sans-serif" font-size="11" font-weight="800" fill="#6d4c41" letter-spacing="3">N  ·  P  ·  K</text>' +
          '<text x="160" y="268" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="16" fill="#3e2723">NET WT. ' + B.netLb + ' LB</text>' +
          '<text x="160" y="288" text-anchor="middle" font-family="Nunito,sans-serif" font-size="9.5" fill="#8d6e63">Example label made for this lesson</text>' +
          '</g>' +
        '</svg>' +
        '<div class="nc-bag-side">' +
          '<div class="nc-bag-tips"></div>' +
          '<div class="nc-bag-ask" hidden><div class="nc-q">' + esc(B.ask) + '</div><div class="nc-bag-row"><input class="nc-num" type="number" inputmode="decimal" min="0" step="0.5" aria-label="Pounds of nutrients"> <span>pounds</span> <button type="button" class="nc-btn nc-bag-check">Check</button></div><div class="nc-fb nc-bag-fb" aria-live="polite"></div></div>' +
        '</div>' +
      '</div>' +
      '<p class="nc-credit">' + esc(B.exampleNote) + '</p>' +
      '<div class="nc-bag-cmp" hidden>' +
        '<div class="nc-bal"><div class="nc-bal-l"><b>6 lb</b><span>nutrients in a whole bag</span><i style="height:6px"></i></div><div class="nc-bal-r"><b>164 lb</b><span>new willow (with 0 lb fertilizer)</span><i style="height:120px"></i></div></div>' +
        '<p class="nc-p">' + esc(B.compare) + '</p>' +
        '<div class="nc-q">' + esc(B.stampQ) + '</div><div class="nc-opts">' + B.stamps.map(function (o, i) { return '<button type="button" class="nc-opt nc-stamp" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-stamp-fb" aria-live="polite"></div>' +
      '</div>';
    body.appendChild(g);
    putKeeper('k-part3', g.querySelector('.nc-bag-stage'), 'before');
    var seen = store.bagSeen || {}, tips = g.querySelector('.nc-bag-tips'), ask = g.querySelector('.nc-bag-ask'), cmp = g.querySelector('.nc-bag-cmp');
    function drawTips() {
      tips.innerHTML = B.nums.map(function (x, i) { return '<div class="nc-bag-tip' + (seen[i] ? ' on' : '') + '">' + (seen[i] ? '<b>' + x.n + '% ' + esc(x.name) + '</b><br>' + esc(x.tip) : 'Number ' + (i + 1) + ': tap it on the bag') + '</div>'; }).join('');
      $$('.nc-bag-n', g).forEach(function (n) { n.classList.toggle('on', !!seen[n.dataset.i]); });
      if (Object.keys(seen).length >= B.nums.length) ask.hidden = false;
    }
    $$('.nc-bag-n', g).forEach(function (n) {
      function go() { seen[n.dataset.i] = 1; store.bagSeen = seen; save(); drawTips(); }
      n.addEventListener('click', go); n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    var inp = g.querySelector('.nc-num'), fb = g.querySelector('.nc-bag-fb');
    function okNum() { cmp.hidden = false; fb.innerHTML = '✅ Right: about ' + B.answer + ' pounds of the 20 are nutrients. The rest is filler that helps spread it.'; inp.value = B.answer; }
    g.querySelector('.nc-bag-check').addEventListener('click', function () {
      var v = parseFloat(inp.value);
      if (Math.abs(v - B.answer) < 0.01) { store.bagNum = 1; save(); ping(); okNum(); }
      else { fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(B.answerHint) + '</span>'; ping(true); }
    });
    var sfb = g.querySelector('.nc-stamp-fb');
    $$('.nc-stamp', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = B.stamps[+b.dataset.i];
        if (o.ok) { b.classList.add('ok', 'nc-stamped'); sfb.innerHTML = '✅ ' + esc(B.win); store.bagDone = 1; save(); ping(); g.classList.add('nc-done'); }
        else { b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); sfb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; ping(true); }
      });
    });
    drawTips();
    if (store.bagNum) okNum();
    if (store.bagDone) { var okb = $$('.nc-stamp', g).filter(function (b) { return B.stamps[+b.dataset.i].ok; })[0]; if (okb) okb.classList.add('ok', 'nc-stamped'); sfb.innerHTML = '✅ ' + esc(B.win); g.classList.add('nc-done'); }
  }

  /* ───────────── Part 4: the five-year time-lapse, the prediction check, the wow ───────────── */
  function buildTimelapse() {
    var T = D.timelapse; if (!T) return;
    var anchor = $('#tab-lesson .diagram-wrap') || $('#tab-lesson .key-concept');
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    var sec = mk('div', 'nc-part4');
    sec.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">🔬</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">The Willow Tree Data</div></div></div><div class="card-body"><p>' + esc(T.intro) + '</p><div class="nc-g nc-tl"></div></div></div>';
    act.appendChild(sec);
    var g = sec.querySelector('.nc-tl');
    var P = D.warmup && D.warmup.predict ? D.warmup.predict.sources : [];
    g.innerHTML = gameHead(T.kicker, 'Run the five years') + job(T.job) +
      '<div class="nc-tl-stage">' +
        '<div class="nc-tl-scale nc-tl-tree"><div class="nc-tl-sk">🌳 Tree</div><div class="nc-tl-val">' + esc(T.tree.start) + '</div></div>' +
        '<figure class="nc-tl-svg nc-tl-photo"><img class="nc-tl-a" src="' + esc(T.photos.start) + '" alt="' + esc(T.photos.startAlt) + '"><img class="nc-tl-b" src="' + esc(T.photos.end) + '" alt="' + esc(T.photos.endAlt) + '">' +
          '<div class="nc-tl-year">Year 0</div><div class="nc-tl-air" style="opacity:0"><span>💧 rain</span><span>💨 air</span><span>☀️ light</span></div>' +
          '<figcaption>' + esc(T.photos.caption) + '</figcaption></figure>' +
        '<div class="nc-tl-scale nc-tl-soil"><div class="nc-tl-sk">🪨 Soil (dried)</div><div class="nc-tl-val">' + esc(T.soil.start) + '</div></div>' +
      '</div>' +
      '<label class="nc-tl-sl">Year <input class="nc-tl-slider" type="range" min="0" max="5" step="1" value="0" aria-label="Year, from 0 to 5"> <b class="nc-tl-y">0</b></label>' +
      '<div class="nc-tl-not"><span>💧 Rainwater added: not weighed</span><span>💨 Air around the leaves: not weighed</span><span>🍂 Fallen leaves: not weighed</span></div>' +
      '<p class="nc-tl-note">' + esc(T.note) + '</p>' +
      '<div class="nc-tl-table"><div class="nc-tl-th">What he measured</div><div class="nc-tl-th">Start</div><div class="nc-tl-th">After 5 years</div><div class="nc-tl-th">Change</div>' +
        T.inputs.map(function (x) {
          var row = x.k === 'tree' ? T.tree : T.soil;
          return '<div class="nc-tl-td">' + (x.k === 'tree' ? '🌳 Willow tree' : '🪨 Soil in the pot') + '</div><div class="nc-tl-td">' + esc(row.start) + '</div><div class="nc-tl-td nc-tl-end">?</div>' +
            '<div class="nc-tl-td"><input class="nc-num nc-tl-in" data-k="' + x.k + '" type="number" inputmode="decimal" step="0.5" min="0" aria-label="' + esc(x.label) + ' in ' + esc(x.unit) + '" disabled> <span class="nc-tl-u">' + esc(x.unit) + '</span><div class="nc-tl-fb" data-k="' + x.k + '"></div></div>';
        }).join('') +
      '</div>' +
      '<button type="button" class="nc-btn nc-tl-open" disabled>🌳 Compare my tree with the evidence</button>' +
      '<div class="nc-reveal" hidden><h5>Your prediction vs. the evidence</h5><div class="nc-rv-rows">' + P.map(function (p) {
        return '<div class="nc-rv-row" data-k="' + p.k + '"><div class="nc-rv-lb">' + p.icon + ' ' + esc(p.label) + '</div><div class="nc-rv-bars"><div class="nc-rv-b nc-rv-me"><i></i><span></span></div><div class="nc-rv-b nc-rv-real"><i></i><span></span></div></div><div class="nc-rv-note">' + esc(T.realNotes[p.k] || '') + '</div></div>';
      }).join('') + '</div><div class="nc-rv-key"><span class="me">Your tree</span><span class="real">What the evidence shows</span></div></div>' +
      '<div class="nc-wow" hidden>' +
        '<div class="nc-wow-k">The twist</div>' +
        '<blockquote class="nc-wow-q">“' + esc(T.wow.quote) + ' <span class="nc-wow-strike">' + esc(T.wow.strike) + '</span><span class="nc-wow-add">' + esc(T.wow.add) + '</span>”</blockquote>' +
        '<p class="nc-wow-nums">' + esc(T.wow.line) + '</p>' +
        '<p class="nc-wow-chain">📓 That’s why the Notebook Chain keeps going: the next scientist checks the last one. Next week, a new page.</p>' +
      '</div>';
    putKeeper('k-part4', g.querySelector('.nc-tl-stage'), 'before');
    var sl = g.querySelector('.nc-tl-slider'), yb = g.querySelector('.nc-tl-y'), yt = g.querySelector('.nc-tl-year'), air = g.querySelector('.nc-tl-air'), imB = g.querySelector('.nc-tl-b'), imA = g.querySelector('.nc-tl-a');
    var tv = g.querySelector('.nc-tl-tree .nc-tl-val'), sv = g.querySelector('.nc-tl-soil .nc-tl-val');
    var maxY = store.tlMax || 0;
    function drawY(y) {
      yb.textContent = y; yt.textContent = 'Year ' + y;
      imB.style.opacity = String(y / 5); imA.style.transform = 'scale(' + (1 + y * 0.03) + ')';
      air.style.opacity = y > 0 && y < 5 ? '1' : '0';
      tv.textContent = y === 0 ? T.tree.start : (y === 5 ? T.tree.end : T.between);
      sv.textContent = y === 0 ? T.soil.start : (y === 5 ? T.soil.end : T.between);
      tv.classList.toggle('nc-tl-nw', y > 0 && y < 5); sv.classList.toggle('nc-tl-nw', y > 0 && y < 5);
      if (y > maxY) { maxY = y; store.tlMax = y; save(); }
      if (maxY >= 5) {
        $$('.nc-tl-end', g).forEach(function (e, i) { e.textContent = i === 0 ? T.tree.end : T.soil.end; });
        $$('.nc-tl-in', g).forEach(function (e) { e.disabled = false; });
      }
    }
    sl.addEventListener('input', function () { drawY(+sl.value); });
    var got = store.tlIn || {};
    function checkIns() {
      T.inputs.forEach(function (x) {
        var inp = $('.nc-tl-in[data-k="' + x.k + '"]', g), fb = $('.nc-tl-fb[data-k="' + x.k + '"]', g);
        if (got[x.k]) { inp.value = x.answer; inp.classList.add('ok'); fb.innerHTML = '✅'; return; }
        if (inp.value === '') { fb.innerHTML = ''; return; }
        var v = parseFloat(inp.value);
        if (Math.abs(v - x.answer) <= x.tol) { got[x.k] = 1; store.tlIn = got; save(); ping(); inp.classList.add('ok'); fb.innerHTML = '✅'; }
        else fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(x.hint) + '</span>';
      });
      var all = T.inputs.every(function (x) { return got[x.k]; });
      g.querySelector('.nc-tl-open').disabled = !all;
    }
    $$('.nc-tl-in', g).forEach(function (inp) { inp.addEventListener('change', checkIns); inp.addEventListener('keyup', function (e) { if (e.key === 'Enter') checkIns(); }); });
    var openB = g.querySelector('.nc-tl-open'), rv = g.querySelector('.nc-reveal'), wow = g.querySelector('.nc-wow');
    function reveal(anim) {
      rv.hidden = false; openB.hidden = true;
      var bets = store.bets || {};
      $$('.nc-rv-row', g).forEach(function (r) {
        var k = r.dataset.k, me = bets[k] || 0, real = T.real[k] || 0;
        var mi = r.querySelector('.nc-rv-me i'), ri = r.querySelector('.nc-rv-real i');
        r.querySelector('.nc-rv-me span').textContent = me + (me === 1 ? ' piece' : ' pieces');
        r.querySelector('.nc-rv-real span').textContent = (real ? 'about ' + real : '0') + ' pieces';
        if (anim && !RM) { mi.style.width = '0'; ri.style.width = '0'; setTimeout(function () { mi.style.width = (me * 10) + '%'; ri.style.width = (real * 10) + '%'; }, 60); }
        else { mi.style.width = (me * 10) + '%'; ri.style.width = (real * 10) + '%'; }
      });
      wow.hidden = false;
      if (!wow.querySelector('.nc-k')) putKeeper('k-wow', wow, 'prepend');
      g.classList.add('nc-done');
    }
    openB.addEventListener('click', function () { store.revealed = 1; save(); ping(); reveal(true); bind({ prediction: store.bets, revealed: 1 }); note('🌳 Compared. Read the twist below.'); });
    sl.value = maxY >= 5 ? 5 : 0; drawY(+sl.value); checkIns();
    if (store.revealed) reveal(false);
  }

  /* ───────────── Warm-Up: the soil-cup slider (a prediction on a real photo) ───────────── */
  function cupSVG(full) {
    // a glass measuring cup, filled with soil when "full"
    return '<svg class="nc-cup' + (full ? ' on' : '') + '" viewBox="0 0 40 46" aria-hidden="true">' +
      '<path d="M6 6 h26 l-3 34 a4 4 0 0 1 -4 4 h-12 a4 4 0 0 1 -4 -4 z" fill="url(#ncCupGlass)" stroke="#8aa0b4" stroke-width="1.4"/>' +
      (full ? '<path d="M7.4 14 h23.2 l-2.4 26 a3 3 0 0 1 -3 3 h-12.4 a3 3 0 0 1 -3 -3 z" fill="url(#ncCupSoil)"/><ellipse cx="19" cy="14.5" rx="11.4" ry="2" fill="#7b5a40"/>' : '') +
      '<path d="M32 12 q7 1 6 9 q-1 7 -8 8" fill="none" stroke="#8aa0b4" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M10 10 v26" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M26 20 h4 M26 27 h3.5 M26 34 h3" stroke="#6d8296" stroke-width="1.2"/></svg>';
  }
  function buildCups() {
    var C = D.cups; if (!C) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var host = pred.closest('.response-q') || pred.parentNode;
    var card = host.closest('.activity-card') || host.parentNode;
    $$('.callout, .socratic-q', card).forEach(hide);
    var MAX = C.max || 10;
    var g = mk('div', 'nc-g nc-cups');
    g.innerHTML = '<div class="nc-g-k">Warm-Up game</div><h4 class="nc-g-t nc-cup-title">' + esc(C.title) + '</h4><p class="nc-p">' + esc(C.intro) + '</p>' + job(C.job) +
      '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
        '<linearGradient id="ncCupGlass" x1="0" x2="1"><stop offset="0" stop-color="#eef6fb" stop-opacity=".9"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".55"/><stop offset="1" stop-color="#d5e4ee" stop-opacity=".9"/></linearGradient>' +
        '<linearGradient id="ncCupSoil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6448"/><stop offset="1" stop-color="#4e3626"/></linearGradient></defs></svg>' +
      '<div class="nc-cup-stage">' +
        '<figure class="nc-cup-fig"><img src="' + esc(C.img) + '" alt="' + esc(C.imgAlt) + '"><figcaption class="nc-credit">' + esc(C.credit) + '</figcaption></figure>' +
        '<div class="nc-cup-side">' +
          '<div class="nc-cup-read" aria-live="polite"><b class="nc-cup-n">0</b><span class="nc-cup-u">cups of soil</span></div>' +
          '<div class="nc-cup-row"></div>' +
          '<div class="nc-cup-ctl"><button type="button" class="nc-cup-b nc-cup-minus" aria-label="One cup fewer">−</button>' +
            '<input class="nc-cup-sl" type="range" min="0" max="' + MAX + '" step="1" value="0" aria-label="Cups of soil the lettuce used up, from 0 to ' + MAX + '">' +
            '<button type="button" class="nc-cup-b nc-cup-plus" aria-label="One cup more">+</button></div>' +
          '<div class="nc-cup-scale"><span>0</span><span>' + MAX + ' cups</span></div>' +
          '<button type="button" class="nc-btn nc-cup-save">🔒 Save my prediction</button>' +
          '<button type="button" class="nc-cup-edit" hidden>✎ Change my prediction</button>' +
        '</div>' +
      '</div>' +
      '<div class="nc-bet-seal nc-cup-seal" hidden></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(C.reasonPrompt) + '</label>';
    before(host, g);
    pred.placeholder = C.placeholder || 'I think the lettuce used up ___ cups of soil because…';
    var sl = g.querySelector('.nc-cup-sl'), nEl = g.querySelector('.nc-cup-n'), row = g.querySelector('.nc-cup-row'), saveB = g.querySelector('.nc-cup-save'), editB = g.querySelector('.nc-cup-edit'), seal = g.querySelector('.nc-cup-seal');
    store.cups = store.cups == null ? null : store.cups;
    var cur = store.cups == null ? 0 : store.cups;
    PRED_LINE = function () { return ['--- WARM-UP: MY PREDICTION ---', 'Cups of soil I predicted the lettuce used up: ' + (store.cups == null ? '(not saved yet)' : store.cups)]; };
    function draw() {
      sl.value = cur; nEl.textContent = cur;
      g.querySelector('.nc-cup-u').textContent = cur === 1 ? 'cup of soil' : 'cups of soil';
      var h = ''; for (var i = 0; i < MAX; i++) h += cupSVG(i < cur); row.innerHTML = h;
      var saved = store.cups != null, locked = !!store.cupsRevealed;
      [sl, g.querySelector('.nc-cup-minus'), g.querySelector('.nc-cup-plus')].forEach(function (e) { e.disabled = saved; });
      saveB.hidden = saved; editB.hidden = !saved || locked;
      seal.hidden = !saved;
      seal.textContent = !saved ? '' : (locked ? (C.lockedNote || '') .replace('{n}', store.cups) : C.saved.replace('{n}', store.cups));
      g.classList.toggle('nc-done', saved);
      refresh();
    }
    function set(v) { if (store.cups != null) return; cur = clamp(v, 0, MAX); draw(); }
    sl.addEventListener('input', function () { set(+sl.value); });
    g.querySelector('.nc-cup-minus').addEventListener('click', function () { set(cur - 1); });
    g.querySelector('.nc-cup-plus').addEventListener('click', function () { set(cur + 1); });
    saveB.addEventListener('click', function () { store.cups = cur; save(); ping(); bind({ prediction: { cups: cur } }); draw(); });
    editB.addEventListener('click', function () { if (store.cupsRevealed) return; store.cups = null; save(); draw(); });
    document.addEventListener('nc:cups', draw);
    draw();
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
  }

  /* ───────────── Part 1 game: sort the scientist's sentences (claim / evidence), then pick the reasoning ───────────── */
  function buildSort() {
    var S = D.sort; if (!S) return;
    var src = $('.nc-src'), body = src ? src.parentNode : null;
    if (!body) { var p1 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 1|Section 1/.test(e.textContent); })[0]; body = p1 && p1.closest('.card').querySelector('.card-body'); }
    if (!body) throw new Error('Part 1 card missing');
    var g = mk('div', 'nc-g nc-sort');
    g.innerHTML = gameHead(S.kicker, S.title) + '<p class="nc-p">' + esc(S.intro) + '</p>' + job(S.job) +
      '<div class="nc-sort-pile" aria-label="Sentences to sort"></div>' +
      '<div class="nc-sort-bins">' + S.bins.map(function (b) {
        return '<div class="nc-sort-bin" data-k="' + b.k + '" role="button" tabindex="0" aria-label="Put the chosen sentence in ' + esc(b.label) + '"><div class="nc-sort-bh"><b>' + esc(b.label) + '</b><span>' + esc(b.sub) + '</span></div><div class="nc-sort-in"></div></div>';
      }).join('') + '</div>' +
      '<div class="nc-fb nc-sort-fb" aria-live="polite"></div>' +
      '<div class="nc-sort-reason" hidden><div class="nc-q">' + esc(S.reason.q) + '</div><div class="nc-opts">' + S.reason.opts.map(function (o, i) { return '<button type="button" class="nc-opt" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-sort-rfb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-sort-again" hidden>↺ Sort them again</button>';
    after(src || body.lastChild, g);
    var pile = g.querySelector('.nc-sort-pile'), fb = g.querySelector('.nc-sort-fb'), rs = g.querySelector('.nc-sort-reason'), rfb = g.querySelector('.nc-sort-rfb');
    store.sort = store.sort || {}; var placed = store.sort.placed || (store.sort.placed = {});
    var sel = null;
    function cardEl(i) {
      var c = S.cards[i], e = mk('button', 'nc-sort-c', '<span class="nc-sort-ln">Line ' + c.line + '</span>' + esc(c.t));
      e.type = 'button'; e.dataset.i = i; return e;
    }
    function draw() {
      pile.innerHTML = ''; $$('.nc-sort-in', g).forEach(function (b) { b.innerHTML = ''; });
      S.cards.forEach(function (c, i) {
        var e = cardEl(i);
        if (placed[i]) { e.classList.add('nc-sort-placed'); e.disabled = true; g.querySelector('.nc-sort-bin[data-k="' + c.k + '"] .nc-sort-in').appendChild(e); }
        else { if (sel === i) e.classList.add('sel'); pile.appendChild(e); wire(e); }
      });
      var left = S.cards.filter(function (c, i) { return !placed[i]; }).length;
      if (!left) { pile.innerHTML = '<div class="nc-sort-empty">' + esc(S.sortedNote) + '</div>'; rs.hidden = false; }
      else rs.hidden = true;
      g.querySelector('.nc-sort-again').hidden = !store.sort.done;
      g.classList.toggle('nc-done', !!store.sort.done);
      if (store.sort.done) { var ok = $$('.nc-opt', rs).filter(function (b) { return S.reason.opts[+b.dataset.i].ok; })[0]; if (ok) ok.classList.add('ok'); rfb.innerHTML = '✅ ' + esc(S.reason.win); }
    }
    function drop(i, k) {
      var c = S.cards[i];
      if (c.k === k) { placed[i] = k; save(); ping(); fb.innerHTML = '✅ ' + esc(c.yes); sel = null; draw(); }
      else {
        ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(S.no[k] || 'Read the line again.') + '</span>';
        var e = $('.nc-sort-c[data-i="' + i + '"]', pile); if (e && !RM) { e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }
      }
    }
    // tap a sentence, then tap a box; or drag the sentence onto a box
    function wire(e) {
      var i = +e.dataset.i, sx = 0, sy = 0, ghost = null, moved = false;
      e.addEventListener('click', function () { if (moved) { moved = false; return; } sel = sel === i ? null : i; draw(); if (sel != null) fb.textContent = 'Now tap Claim or Evidence.'; });
      e.addEventListener('pointerdown', function (ev) { if (ev.button) return; sx = ev.clientX; sy = ev.clientY; moved = false; e.setPointerCapture(ev.pointerId); });
      e.addEventListener('pointermove', function (ev) {
        if (!e.hasPointerCapture(ev.pointerId)) return;
        if (!ghost && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 8) { ghost = e.cloneNode(true); ghost.className = 'nc-sort-c nc-sort-ghost'; ghost.style.width = e.offsetWidth + 'px'; document.body.appendChild(ghost); moved = true; }
        if (ghost) { ghost.style.left = (ev.clientX - 20) + 'px'; ghost.style.top = (ev.clientY - 16) + 'px'; $$('.nc-sort-bin', g).forEach(function (b) { var r = b.getBoundingClientRect(); b.classList.toggle('over', ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom); }); }
      });
      e.addEventListener('pointerup', function (ev) {
        if (!ghost) return;
        ghost.remove(); ghost = null;
        var over = $$('.nc-sort-bin', g).filter(function (b) { return b.classList.contains('over'); })[0];
        $$('.nc-sort-bin', g).forEach(function (b) { b.classList.remove('over'); });
        if (over) drop(i, over.dataset.k);
      });
    }
    $$('.nc-sort-bin', g).forEach(function (b) {
      function go() { if (sel == null) { fb.textContent = 'First tap a sentence above.'; return; } drop(sel, b.dataset.k); }
      b.addEventListener('click', go); b.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') go(); });
    });
    $$('.nc-opt', rs).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = S.reason.opts[+b.dataset.i];
        if (o.ok) { b.classList.add('ok'); rfb.innerHTML = '✅ ' + esc(S.reason.win); if (!store.sort.done) { store.sort.done = 1; save(); ping(); note('📜 Part 1 done: claim, evidence, and the reasoning Priestley left out.'); } draw(); }
        else { b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); rfb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; ping(true); }
      });
    });
    g.querySelector('.nc-sort-again').addEventListener('click', function () { store.sort = { placed: {} }; placed = store.sort.placed; save(); sel = null; fb.textContent = ''; rfb.textContent = ''; $$('.nc-opt', rs).forEach(function (b) { b.classList.remove('ok'); }); draw(); });
    draw();
  }

  /* ───────────── Part 2 game: run Priestley's jars, day by day ───────────── */
  function buildJars() {
    var J = D.jars; if (!J) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    var g = mk('div', 'nc-g nc-jar');
    function jarSVG(id, x, label) {
      return '<g class="nc-jar-j nc-jar-' + id + '" transform="translate(' + x + ',0)">' +
        '<rect x="22" y="186" width="96" height="10" rx="3" fill="#6b4f36"/>' +                                     // stand
        '<rect class="nc-jar-wax" x="64" y="146" width="12" height="40" rx="2" fill="url(#ncWax)"/>' +              // candle
        '<line x1="70" y1="146" x2="70" y2="139" stroke="#2b1d12" stroke-width="1.6"/>' +
        '<g class="nc-jar-flame"><path d="M70 112 C 62 126, 63 138, 70 140 C 77 138, 78 126, 70 112 Z" fill="url(#ncFlame)"/><path d="M70 124 C 67 131, 68 137, 70 138 C 72 137, 73 131, 70 124 Z" fill="#fff6c8"/></g>' +
        '<g class="nc-jar-smoke"><path d="M70 136 q-6 -12 0 -22 q6 -10 0 -20" fill="none" stroke="#9aa4ad" stroke-width="2.4" stroke-linecap="round" opacity=".7"/></g>' +
        (id === 'a' ? '<g class="nc-jar-mint">' +
          '<path d="M44 186 C 46 160, 44 132, 48 102" fill="none" stroke="#3f7d3a" stroke-width="3" stroke-linecap="round"/>' +
          ['M48 104 c -14 -6 -18 6 -6 10 z', 'M48 104 c 12 -10 18 2 6 8 z', 'M47 124 c -15 -4 -17 9 -4 10 z', 'M47 124 c 13 -8 18 5 5 9 z', 'M46 146 c -14 -3 -15 10 -3 10 z', 'M46 146 c 13 -6 16 6 4 9 z', 'M45 166 c -12 -2 -12 9 -2 8 z'].map(function (d) { return '<path d="' + d + '" fill="url(#ncMint)" stroke="#2f6a2b" stroke-width=".8"/>'; }).join('') +
          '</g>' : '') +
        '<path d="M14 196 V58 C14 30 126 30 126 58 V196" fill="url(#ncGlass)" stroke="#9fb6c7" stroke-width="2"/>' +        // bell jar
        '<path d="M26 182 V64 C26 46 44 40 54 40" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="4" stroke-linecap="round"/>' +
        '<ellipse cx="70" cy="32" rx="12" ry="5" fill="#cfe0ea" stroke="#9fb6c7"/>' +
        '<text x="70" y="226" text-anchor="middle" font-size="13" font-weight="800" fill="#2B1D12">' + esc(label) + '</text>' +
        '</g>';
    }
    g.innerHTML = gameHead(J.kicker, J.title) + '<div class="nc-why">' + esc(J.why) + '</div>' + job(J.job) +
      '<figure class="nc-jar-plate"><img src="' + esc(J.plate.img) + '" alt="' + esc(J.plate.alt) + '"><figcaption>' + esc(J.plate.caption) + ' <span class="nc-credit">' + esc(J.plate.credit) + '</span></figcaption></figure>' +
      '<div class="nc-jar-stage">' +
        '<div class="nc-jar-date"><span class="nc-jar-day">' + esc(J.dates[0]) + '</span><small>Day <b class="nc-jar-dn">0</b></small></div>' +
        '<svg class="nc-jar-svg" viewBox="0 0 330 236" role="img" aria-label="A model of Priestley\'s two glass jars over water, each with a candle inside. Jar A can hold a sprig of mint.">' +
          '<defs><linearGradient id="ncGlass" x1="0" x2="1"><stop offset="0" stop-color="#e3f1f8" stop-opacity=".55"/><stop offset=".45" stop-color="#ffffff" stop-opacity=".18"/><stop offset="1" stop-color="#cfe2ee" stop-opacity=".6"/></linearGradient>' +
            '<linearGradient id="ncWax" x1="0" x2="1"><stop offset="0" stop-color="#f6ecd2"/><stop offset=".5" stop-color="#fffaf0"/><stop offset="1" stop-color="#d9c9a3"/></linearGradient>' +
            '<radialGradient id="ncFlame" cx="50%" cy="70%" r="60%"><stop offset="0" stop-color="#fff3a6"/><stop offset=".55" stop-color="#ffb43a"/><stop offset="1" stop-color="#e2541c"/></radialGradient>' +
            '<linearGradient id="ncMint" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fd06f"/><stop offset="1" stop-color="#3f8f3a"/></linearGradient>' +
            '<linearGradient id="ncTrough" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9d9ea"/><stop offset="1" stop-color="#6f9fbd"/></linearGradient></defs>' +
          '<rect x="0" y="190" width="330" height="22" rx="4" fill="url(#ncTrough)"/><rect x="0" y="190" width="330" height="3" fill="#e9f6fc" opacity=".8"/>' +
          jarSVG('a', 14, 'Jar A') + jarSVG('b', 176, 'Jar B') +
        '</svg>' +
        '<div class="nc-jar-model">Model of Priestley\'s jars</div>' +
      '</div>' +
      '<div class="nc-jar-panel" aria-live="polite"></div>';
    body.appendChild(g);
    putKeeper('k-part2', g.querySelector('.nc-jar-stage'), 'before');
    var panel = g.querySelector('.nc-jar-panel'), dayEl = g.querySelector('.nc-jar-day'), dn = g.querySelector('.nc-jar-dn');
    store.jar = store.jar || { step: 0, day: 0, picks: {} };
    var st = store.jar;
    function setScene() {
      g.classList.toggle('nc-jar-mintin', st.step >= 2);
      var a = g.querySelector('.nc-jar-a'), b = g.querySelector('.nc-jar-b');
      // flames: step 0 burning in A only (the first candle); 1 both out; 4 test: A burns, B out
      a.classList.toggle('lit', st.step === 0 || st.step >= 4); a.classList.toggle('out', st.step >= 1 && st.step < 4);
      b.classList.toggle('out', st.step >= 1 && st.step < 4); b.classList.toggle('fail', st.step >= 4);
      b.classList.toggle('hidejar', st.step < 1);
      a.classList.toggle('grow', st.step >= 3);
      dn.textContent = st.day; dayEl.textContent = J.dates[Math.min(st.day, J.dates.length - 1)] || J.dates[0];
    }
    function predBlock(k) {
      var P = J.predict[k], picked = st.picks[k];
      return '<div class="nc-q">' + esc(P.q) + '</div><div class="nc-opts nc-jar-opts" data-k="' + k + '">' + P.opts.map(function (o, i) {
        return '<button type="button" class="nc-opt' + (picked === i ? ' sel' : '') + '" data-i="' + i + '"' + (picked != null ? ' disabled' : '') + '>' + esc(o) + '</button>';
      }).join('') + '</div>';
    }
    function verdict(k) { var P = J.predict[k], p = st.picks[k]; return p == null ? '' : '<p class="nc-jar-you">You predicted: <b>' + esc(P.opts[p]) + '</b> ' + (p === P.ans ? '✅' : '· ' + esc(P.miss)) + '</p>'; }
    function draw() {
      setScene();
      var h = '';
      if (st.step === 0) {
        h = '<p class="nc-p">' + esc(J.text[0]) + '</p><button type="button" class="nc-btn nc-jar-go" data-a="burn">🕯️ Let the candle burn out</button>';
      } else if (st.step === 1) {
        h = '<p class="nc-p">' + esc(J.text[1]) + '</p>' + predBlock('relight') +
          (st.picks.relight != null ? verdict('relight') + '<p class="nc-p">' + esc(J.text[2]) + '</p><button type="button" class="nc-btn nc-jar-go" data-a="mint">🌿 Put the mint in Jar A</button>' : '');
      } else if (st.step === 2) {
        h = '<p class="nc-p">' + esc(J.text[3]) + '</p>' + predBlock('test') +
          (st.picks.test != null ? '<p class="nc-p">' + esc(J.text[4]) + '</p><div class="nc-jar-row"><button type="button" class="nc-btn nc-jar-go" data-a="day">⏩ Wait one day</button><button type="button" class="nc-cup-edit nc-jar-go" data-a="skip">⏭ Skip to day 10</button></div>' : '');
      } else if (st.step === 3) {
        h = '<p class="nc-p">' + esc(J.text[5]) + '</p><button type="button" class="nc-btn nc-jar-go" data-a="test">🕯️ Lower a lit candle into each jar</button>';
      } else {
        h = verdict('test') + '<blockquote class="nc-jar-quote">“' + esc(J.quote) + '” <span>Joseph Priestley, 1772</span></blockquote><p class="nc-p">' + esc(J.win) + '</p>' +
          '<button type="button" class="nc-cup-edit nc-jar-go" data-a="again">↺ Run it again</button>';
      }
      panel.innerHTML = h;
      g.classList.toggle('nc-done', st.step >= 4);
      $$('.nc-jar-go', panel).forEach(function (b) { b.addEventListener('click', function () { act(b.dataset.a); }); });
      $$('.nc-jar-opts .nc-opt', panel).forEach(function (b) {
        b.addEventListener('click', function () { var k = b.parentNode.dataset.k; if (st.picks[k] != null) return; st.picks[k] = +b.dataset.i; save(); ping(); draw(); });
      });
    }
    function act(a) {
      if (a === 'burn') {
        g.querySelector('.nc-jar-a').classList.add('dying'); panel.querySelector('.nc-jar-go').disabled = true; panel.querySelector('.nc-jar-go').textContent = '🕯️ Burning…';
        setTimeout(function () { g.querySelector('.nc-jar-a').classList.remove('dying'); st.step = 1; save(); draw(); }, RM ? 50 : 2600);
      }
      else if (a === 'mint') { st.step = 2; save(); ping(); draw(); }
      else if (a === 'day' || a === 'skip') { st.day = a === 'skip' ? 10 : st.day + 1; if (st.day >= 10) { st.day = 10; st.step = 3; } save(); draw(); }
      else if (a === 'test') { st.step = 4; save(); ping(); draw(); bind({ jars: st.picks }); if (!store.jarNote) { store.jarNote = 1; save(); note('🕯️ The candle burned in Jar A. The mint changed the air.'); } }
      else if (a === 'again') { store.jar = st = { step: 0, day: 0, picks: {} }; save(); draw(); }
    }
    draw();
  }

  /* ───────────── Part 3 game: hear the other side, answer each line with evidence ───────────── */
  function buildOtherSide() {
    var O = D.otherside; if (!O) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    var g = mk('div', 'nc-g nc-os');
    g.innerHTML = gameHead(O.kicker, O.title) + '<div class="nc-why">' + esc(O.why) + '</div>' + job(O.job) +
      '<div class="nc-os-grid"><div class="nc-os-qs"></div><div class="nc-os-cards">' + O.cards.map(function (c, i) {
        return '<button type="button" class="nc-os-c" data-i="' + i + '">' + (c.img ? '<img src="' + esc(c.img) + '" alt="' + esc(c.alt || '') + '">' : '<span class="nc-os-ic" aria-hidden="true">' + c.icon + '</span>') + '<b>' + esc(c.title) + '</b><span>' + esc(c.text) + '</span></button>';
      }).join('') + '</div></div>' +
      '<div class="nc-fb nc-os-fb" aria-live="polite"></div>' +
      '<div class="nc-os-reveal" hidden></div>' +
      '<button type="button" class="nc-cup-edit nc-os-again" hidden>↺ Answer them again</button>' +
      (O.credit ? '<p class="nc-credit">' + esc(O.credit) + '</p>' : '');
    body.appendChild(g);
    putKeeper('k-part3', g.querySelector('.nc-os-grid'), 'before');
    var qs = g.querySelector('.nc-os-qs'), fb = g.querySelector('.nc-os-fb'), rv = g.querySelector('.nc-os-reveal');
    store.os = store.os || {}; var got = store.os;
    function now() { var i = 0; while (i < O.quotes.length && got[i]) i++; return i; }
    function draw() {
      var n = now();
      qs.innerHTML = O.quotes.map(function (q, i) {
        var state = got[i] ? 'done' : (i === n ? 'now' : 'later');
        return '<div class="nc-os-q nc-os-' + state + '"><button type="button" class="nc-os-play" data-i="' + i + '" aria-label="Play the quote">▶</button><div><div class="nc-os-qt">“' + esc(q.t) + '”</div>' +
          (got[i] ? '<div class="nc-os-ans">✅ ' + esc(q.yes) + '</div>' : (i === n ? '<div class="nc-os-hint">Tap the evidence card that answers this.</div>' : '')) + '</div></div>';
      }).join('');
      $$('.nc-os-play', qs).forEach(function (b) { b.addEventListener('click', function () { var q = O.quotes[+b.dataset.i]; if (q.clip) Voice.play(q.clip); }); });
      $$('.nc-os-c', g).forEach(function (b) { var c = O.cards[+b.dataset.i]; b.classList.toggle('used', O.quotes.some(function (q, i) { return got[i] && q.ans === c.k; })); });
      var all = n >= O.quotes.length;
      g.classList.toggle('nc-done', all); g.querySelector('.nc-os-again').hidden = !all;
      if (store.cupsRevealed) showCups();
    }
    function showCups() {
      var R = O.cupsReveal; if (!R) return;
      var me = store.cups;
      rv.hidden = false;
      rv.innerHTML = '<div class="nc-os-rk">' + esc(R.kicker) + '</div><div class="nc-os-rrow"><div><small>You predicted</small><b>' + (me == null ? '—' : me + (me === 1 ? ' cup' : ' cups')) + '</b></div><div class="nc-os-real"><small>The evidence</small><b>0 cups</b></div></div><p>' + esc(R.text) + '</p>';
    }
    $$('.nc-os-c', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var n = now(); if (n >= O.quotes.length) return;
        var c = O.cards[+b.dataset.i], q = O.quotes[n];
        if (c.k === q.ans) {
          got[n] = 1; save(); ping(); fb.innerHTML = '';
          if (q.reveal && !store.cupsRevealed) { store.cupsRevealed = 1; save(); document.dispatchEvent(new Event('nc:cups')); }
          if (now() >= O.quotes.length && !store.osNote) { store.osNote = 1; save(); note('⚖️ All three answered with evidence.'); }
          draw();
        } else {
          ping(true); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
          fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(c.decoy ? c.hint : O.wrong) + '</span>';
        }
      });
    });
    g.querySelector('.nc-os-again').addEventListener('click', function () { store.os = got = {}; save(); fb.textContent = ''; draw(); });
    draw();
  }

  /* ───────────── Part 4: the last two witnesses (sealed-jar CO₂ meter, the dark box), then prediction vs evidence ───────────── */
  function buildMeter() {
    var M = D.meter; if (!M) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    var sec = mk('div', 'nc-part4');
    sec.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">🔬</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(M.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(M.intro) + '</p><div class="nc-g nc-mt"></div></div></div>';
    act.appendChild(sec);
    var g = sec.querySelector('.nc-mt');
    var J = M.jar, T = M.trays;
    var GW = 560, GH = 170, GL = 42, GR = 10, GT = 10, GB = 26, HMAX = J.hours, CLO = 0, CHI = 450;
    function GX(h) { return GL + h * (GW - GL - GR) / HMAX; }
    function GY(c) { return GT + (CHI - c) * (GH - GT - GB) / (CHI - CLO); }
    var axis = ''; for (var h = 0; h <= HMAX; h++) axis += '<text x="' + GX(h).toFixed(1) + '" y="' + (GH - 8) + '" font-size="10" fill="#7a6a58" text-anchor="middle">' + h + '</text>';
    for (var c = 0; c <= 400; c += 100) axis += '<line x1="' + GL + '" x2="' + (GW - GR) + '" y1="' + GY(c).toFixed(1) + '" y2="' + GY(c).toFixed(1) + '" stroke="#f0e8dc"/><text x="' + (GL - 6) + '" y="' + (GY(c) + 3).toFixed(1) + '" font-size="10" fill="#7a6a58" text-anchor="end">' + c + '</text>';
    g.innerHTML = gameHead(M.kicker, J.title) + job(J.job) +
      '<div class="nc-mt-pred"></div>' +
      '<div class="nc-mt-lab" hidden>' +
        '<div class="nc-mt-rig">' +
          '<svg class="nc-mt-svg" viewBox="0 0 200 200" role="img" aria-label="A model: a potted plant sealed inside a clear jar with a carbon dioxide sensor, under a lamp.">' +
            '<defs><radialGradient id="ncLamp" cx="50%" cy="0%" r="90%"><stop offset="0" stop-color="#fff6c4" stop-opacity=".95"/><stop offset="1" stop-color="#fff6c4" stop-opacity="0"/></radialGradient>' +
              '<linearGradient id="ncPot" x1="0" x2="1"><stop offset="0" stop-color="#b5653c"/><stop offset=".5" stop-color="#d98a5c"/><stop offset="1" stop-color="#97502c"/></linearGradient>' +
              '<linearGradient id="ncLeaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7cc95f"/><stop offset="1" stop-color="#2f7d34"/></linearGradient></defs>' +
            '<rect class="nc-mt-dark" x="0" y="0" width="200" height="200" rx="12" fill="#1b2433"/>' +
            '<path class="nc-mt-beam" d="M70 22 L130 22 L178 196 L22 196 Z" fill="url(#ncLamp)"/>' +
            '<path d="M76 6 h48 l-8 18 h-32 z" fill="#3d4a5c"/><rect x="96" y="0" width="8" height="8" fill="#2a3442"/>' +
            '<path d="M40 192 V74 C40 50 160 50 160 74 V192 Z" fill="url(#ncGlass)" stroke="#9fb6c7" stroke-width="2"/>' +
            '<rect x="34" y="188" width="132" height="8" rx="3" fill="#7d8a99"/>' +
            '<path d="M80 188 l-6 -34 h52 l-6 34 z" fill="url(#ncPot)"/><rect x="72" y="150" width="56" height="8" rx="2" fill="#a85a33"/><ellipse cx="100" cy="151" rx="26" ry="3" fill="#4e3626"/>' +
            '<path d="M100 150 C 99 132, 101 116, 100 98" stroke="#3f7d3a" stroke-width="3" fill="none"/>' +
            ['M100 104 c -26 -12 -32 10 -6 12 z', 'M100 104 c 24 -16 32 8 6 12 z', 'M100 122 c -28 -6 -28 14 -4 12 z', 'M100 122 c 26 -10 30 10 4 12 z', 'M100 138 c -22 -4 -22 12 -2 10 z', 'M100 138 c 20 -8 24 8 2 10 z'].map(function (d) { return '<path d="' + d + '" fill="url(#ncLeaf)" stroke="#2a6a2c" stroke-width=".8"/>'; }).join('') +
            '<rect x="132" y="160" width="22" height="26" rx="3" fill="#20262e"/><rect x="135" y="164" width="16" height="9" rx="1.5" fill="#7fe0a8"/><circle cx="143" cy="180" r="2.2" fill="#9aa4ad"/>' +
          '</svg>' +
          '<div class="nc-mt-meter"><small>CO₂ sensor</small><b class="nc-mt-ppm">' + J.start + '</b><span>ppm</span><div class="nc-mt-hr">Hour <b>0</b></div></div>' +
        '</div>' +
        '<div class="nc-mt-ctl"><button type="button" class="nc-mt-light" aria-pressed="true">💡 Light is ON</button><button type="button" class="nc-btn nc-mt-run">▶ Run</button><button type="button" class="nc-cup-edit nc-mt-reset">↺ Reset the jar</button></div>' +
        '<svg class="nc-mt-graph" viewBox="0 0 ' + GW + ' ' + GH + '" role="img" aria-label="A graph of the carbon dioxide in the jar, hour by hour.">' + axis +
          '<g class="nc-mt-bands"></g><polyline class="nc-mt-line" fill="none" stroke="#2e86c1" stroke-width="2.6" stroke-linejoin="round" points=""/>' +
          '<text x="' + GL + '" y="9" font-size="9.5" fill="#7a6a58">CO₂ in the jar (ppm)</text><text x="' + (GW - GR) + '" y="' + (GH - 8) + '" font-size="9.5" fill="#7a6a58" text-anchor="end">hours</text></svg>' +
        '<div class="nc-mt-need"></div>' +
        '<p class="nc-mt-note">' + esc(J.note) + '</p>' +
        '<div class="nc-mt-q" hidden><div class="nc-q">' + esc(J.q) + '</div><div class="nc-opts">' + J.opts.map(function (o, i) { return '<button type="button" class="nc-opt" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-mt-fb" aria-live="polite"></div></div>' +
      '</div>' +
      '<div class="nc-mt-trays" hidden><h4 class="nc-g-t">' + esc(T.title) + '</h4><p class="nc-p">' + esc(T.intro) + '</p><div class="nc-mt-tpred"></div>' +
        '<div class="nc-mt-box"><button type="button" class="nc-btn nc-mt-open" disabled>📦 Open the dark box</button></div>' +
        '<div class="nc-mt-treveal" hidden><figure class="nc-mt-photo"><img src="' + esc(T.img) + '" alt="' + esc(T.alt) + '"><figcaption>' + esc(T.caption) + ' <span class="nc-credit">' + esc(T.credit) + '</span></figcaption></figure><p class="nc-p nc-mt-tres"></p><p class="nc-mt-light-note">' + esc(T.lightNote) + '</p></div>' +
      '</div>' +
      '<div class="nc-reveal nc-mt-cmp" hidden><h5>' + esc(M.compareTitle) + '</h5><div class="nc-mt-rows"></div></div>' +
      '<div class="nc-wow nc-mt-wow" hidden><div class="nc-wow-k">The twist</div><blockquote class="nc-wow-q">“' + esc(M.twist.quote) + '”</blockquote><p class="nc-wow-nums">' + esc(M.twist.line) + '</p><p class="nc-wow-chain">' + esc(M.twist.chain) + '</p></div>';
    putKeeper('k-part4', g.querySelector('.nc-job'), 'after');
    store.mt = store.mt || {}; var S = store.mt;
    if (!S.pts) S.pts = [[0, J.start, 1]];
    var predBox = g.querySelector('.nc-mt-pred'), lab = g.querySelector('.nc-mt-lab'), lightB = g.querySelector('.nc-mt-light'), runB = g.querySelector('.nc-mt-run');
    var ppm = g.querySelector('.nc-mt-ppm'), hrEl = g.querySelector('.nc-mt-hr b'), line = g.querySelector('.nc-mt-line'), bands = g.querySelector('.nc-mt-bands'), need = g.querySelector('.nc-mt-need');
    var light = S.light == null ? true : !!S.light, timer = null;
    function opts(P, k, cls) {
      var picked = S[k];
      return '<div class="nc-q">' + esc(P.q) + '</div><div class="nc-opts ' + cls + '">' + P.opts.map(function (o, i) { return '<button type="button" class="nc-opt' + (picked === i ? ' sel' : '') + '" data-i="' + i + '"' + (picked != null ? ' disabled' : '') + '>' + esc(o) + '</button>'; }).join('') + '</div>' +
        (picked != null ? '<p class="nc-jar-you">Your prediction is saved: <b>' + esc(P.opts[picked]) + '</b></p>' : '');
    }
    function lightH() { var t = 0; for (var i = 1; i < S.pts.length; i++) if (S.pts[i][2]) t += S.pts[i][0] - S.pts[i - 1][0]; return t; }
    function darkH() { var t = 0; for (var i = 1; i < S.pts.length; i++) if (!S.pts[i][2]) t += S.pts[i][0] - S.pts[i - 1][0]; return t; }
    function drawGraph() {
      var last = S.pts[S.pts.length - 1];
      line.setAttribute('points', S.pts.map(function (p) { return GX(p[0]).toFixed(1) + ',' + GY(p[1]).toFixed(1); }).join(' '));
      var b = ''; for (var i = 1; i < S.pts.length; i++) if (!S.pts[i][2]) b += '<rect x="' + GX(S.pts[i - 1][0]).toFixed(1) + '" y="' + GT + '" width="' + (GX(S.pts[i][0]) - GX(S.pts[i - 1][0])).toFixed(1) + '" height="' + (GH - GT - GB) + '" fill="#1b2433" opacity=".12"/>';
      bands.innerHTML = b;
      ppm.textContent = Math.round(last[1]); hrEl.textContent = last[0].toFixed(1).replace('.0', '');
      lightB.textContent = light ? '💡 Light is ON' : '🌑 Light is OFF'; lightB.setAttribute('aria-pressed', String(light));
      g.querySelector('.nc-mt-rig').classList.toggle('dark', !light);
      var full = last[0] >= HMAX - 1e-6;
      runB.disabled = full; runB.textContent = full ? '▶ Run (the 8 hours are up)' : (timer ? '❚❚ Pause' : '▶ Run');
      var lh = lightH(), dh = darkH(), ready = lh >= J.needLight && dh >= J.needDark;
      need.innerHTML = '<span class="' + (lh >= J.needLight ? 'ok' : '') + '">💡 In the light: ' + lh.toFixed(1).replace('.0', '') + ' of ' + J.needLight + ' hours</span><span class="' + (dh >= J.needDark ? 'ok' : '') + '">🌑 In the dark: ' + dh.toFixed(1).replace('.0', '') + ' of ' + J.needDark + ' hours</span>' +
        (full && !ready ? '<span class="nc-ask-no">Reset the jar and try again: you need time in the light and in the dark.</span>' : '');
      g.querySelector('.nc-mt-q').hidden = !(ready || S.jarDone);
    }
    function step() {
      var last = S.pts[S.pts.length - 1]; if (last[0] >= HMAX) { stop(); return; }
      var dt = 0.25, cN = light ? last[1] - (last[1] - J.floor) * J.k * dt : Math.min(J.start + 40, last[1] + J.rise * dt);
      S.pts.push([+(last[0] + dt).toFixed(2), +cN.toFixed(1), light ? 1 : 0]); save(); drawGraph();
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } drawGraph(); }
    runB.addEventListener('click', function () { if (timer) { stop(); return; } timer = setInterval(step, RM ? 60 : 280); drawGraph(); });
    lightB.addEventListener('click', function () { light = !light; S.light = light; save(); drawGraph(); });
    g.querySelector('.nc-mt-reset').addEventListener('click', function () { stop(); S.pts = [[0, J.start, 1]]; light = true; S.light = true; save(); drawGraph(); });
    var fb = g.querySelector('.nc-mt-fb');
    $$('.nc-mt-q .nc-opt', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = J.opts[+b.dataset.i];
        if (o.ok) { b.classList.add('ok'); fb.innerHTML = '✅ ' + esc(J.win); if (!S.jarDone) { S.jarDone = 1; save(); ping(); } drawAll(); }
        else { b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; ping(true); }
      });
    });
    var tpred = g.querySelector('.nc-mt-tpred'), openB = g.querySelector('.nc-mt-open');
    openB.addEventListener('click', function () { S.trayOpen = 1; save(); ping(); drawAll(); });
    function drawAll() {
      predBox.innerHTML = opts(J.predict, 'jarPred', 'nc-mt-p1');
      $$('.nc-mt-p1 .nc-opt', predBox).forEach(function (b) { b.addEventListener('click', function () { if (S.jarPred != null) return; S.jarPred = +b.dataset.i; save(); ping(); drawAll(); }); });
      lab.hidden = S.jarPred == null;
      if (S.jarDone) { var ok = $$('.nc-mt-q .nc-opt', g).filter(function (b) { return J.opts[+b.dataset.i].ok; })[0]; if (ok) ok.classList.add('ok'); fb.innerHTML = '✅ ' + esc(J.win); }
      g.querySelector('.nc-mt-trays').hidden = !S.jarDone;
      tpred.innerHTML = opts(T.predict, 'trayPred', 'nc-mt-p2');
      $$('.nc-mt-p2 .nc-opt', tpred).forEach(function (b) { b.addEventListener('click', function () { if (S.trayPred != null) return; S.trayPred = +b.dataset.i; save(); ping(); drawAll(); }); });
      openB.disabled = S.trayPred == null || !!S.trayOpen;
      openB.textContent = S.trayOpen ? '📦 The box is open' : (S.trayPred == null ? '📦 Open the dark box (predict first)' : '📦 Open the dark box');
      var tr = g.querySelector('.nc-mt-treveal'); tr.hidden = !S.trayOpen;
      if (S.trayOpen) g.querySelector('.nc-mt-tres').innerHTML = (S.trayPred === T.predict.ans ? '✅ ' : '') + esc(T.result);
      var cmp = g.querySelector('.nc-mt-cmp'), wow = g.querySelector('.nc-mt-wow');
      var done = S.jarDone && S.trayOpen;
      cmp.hidden = !done; wow.hidden = !done;
      g.classList.toggle('nc-done', !!done);
      if (done) {
        var rows = [
          [M.rows[0], store.cups == null ? '(not saved)' : store.cups + (store.cups === 1 ? ' cup' : ' cups'), M.rows[0 + 3]],
          [M.rows[1], S.jarPred == null ? '—' : J.predict.opts[S.jarPred], M.rows[1 + 3]],
          [M.rows[2], S.trayPred == null ? '—' : T.predict.opts[S.trayPred], M.rows[2 + 3]]
        ];
        g.querySelector('.nc-mt-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>You predicted</span><span>The evidence</span></div>' + rows.map(function (r) { return '<div class="nc-mt-r"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span><span class="nc-mt-ev">' + esc(r[2]) + '</span></div>'; }).join('');
        if (!wow.querySelector('.nc-k')) putKeeper('k-wow', wow, 'prepend');
        if (!S.bound) { S.bound = 1; save(); bind({ jar: S.jarPred, trays: S.trayPred, revealed: 1 }); note('🔬 All the witnesses are in. Read the twist below.'); }
      }
      drawGraph();
    }
    drawAll();
  }

  /* ───────────── Assignment: Part B trim, Part C notebook page, CER planner, checklist ───────────── */
  function buildAssignment() {
    var A = D.assignment || {}, tab = $('#tab-assignment'); if (!tab) return;
    putKeeper('k-assign', tab, 'prepend');
    if (A.hidePartA) {
      var pa = textEl(tab, 'Part A'), pa1 = $('#parta-1');
      if (pa && pa.tagName === 'P') { hide(pa); hide(pa.nextElementSibling); }
      if (pa1) { var q = pa1.closest('.response-q'); hide(q && q.previousElementSibling); hide(q); }
    }
    (A.hideQ || []).forEach(function (id) { var t = document.getElementById(id); if (!t) return; var q = t.closest('.response-q'); hide(q && q.previousElementSibling); hide(q); });
    Object.keys(A.renumber || {}).forEach(function (id) { var t = document.getElementById(id); if (!t) return; var q = t.closest('.response-q'); var num = q && q.previousElementSibling && q.previousElementSibling.querySelector('.pq-num'); if (num) num.textContent = A.renumber[id]; });
    (A.hide || []).forEach(function (s) { $$(s, tab).forEach(hide); });
    // Part C label becomes the CER label; the notebook page becomes Part C
    var pc = textEl(tab, 'Part C'); if (pc && pc.tagName === 'P') pc.innerHTML = '✍️ Claim · Evidence · Reasoning';
    var cer = $('.cer-block', tab);
    var N = D.nextPage;
    if (N && cer) {
      var card = mk('div', 'nc-np');
      card.innerHTML = '<div class="nc-np-head"><div class="nc-np-k">📓 The Notebook Chain · Page ' + esc(D.page) + '</div><h3 class="nc-np-t">' + esc(N.title) + '</h3><p>' + esc(N.intro) + '</p></div>' +
        '<div class="nc-np-paper">' + N.boxes.map(function (b) {
          return '<label class="nc-np-q" for="' + b.id + '"><span class="nc-np-l">' + esc(b.label) + '</span><span class="nc-np-p">' + esc(b.prompt) + '</span></label>' +
            '<textarea class="nc-np-a" id="' + b.id + '" data-label="Part C — ' + esc(b.label) + '" data-min="' + (b.min || 0) + '" rows="3" placeholder="Write here…"></textarea>' +
            '<div class="nc-np-c" id="' + b.id + '-c">0 of ' + (b.min || 0) + ' words</div>';
        }).join('') + '</div>' +
        '<div class="nc-chain">' + (D.chain || []).map(function (c) {
          return '<div class="nc-link' + (c.you ? ' nc-link-you' : '') + '"><div class="nc-link-p">Page ' + c.page + '</div><div class="nc-link-w">' + esc(c.who) + '</div><div class="nc-link-q">' + esc(c.what) + '</div>' + (c.you ? '<div class="nc-link-me">your page</div>' : '') + '</div>';
        }).join('<div class="nc-link-ring" aria-hidden="true"></div>') + '</div>';
      var pcHead = pc && pc.tagName === 'P' ? pc : cer;
      before(pcHead, card);
      buildRibbon(card);
      store.np = store.np || {};
      $$('.nc-np-a', card).forEach(function (ta) {
        var min = +ta.dataset.min, c = document.getElementById(ta.id + '-c');
        function upd() { var n = words(ta.value); c.textContent = n + ' of ' + min + ' words' + (n >= min ? ' ✓' : ''); c.classList.toggle('nc-ok', n >= min); }
        ta.value = store.np[ta.id] || ''; upd();
        ta.addEventListener('input', function () { store.np[ta.id] = ta.value; save(); upd(); refresh(); bind({ np: store.np }); });
      });
    }
    // the planner: tap evidence to add it to the Evidence box
    var PL = D.planner, ev = $('#cer-evidence');
    if (PL && ev && cer) {
      var pl = mk('div', 'nc-plan');
      pl.innerHTML = '<div class="nc-plan-k">Plan before you write</div><p class="nc-p">' + esc(PL.intro) + '</p><div class="nc-plan-cards">' + PL.cards.map(function (c, i) { return '<button type="button" class="nc-plan-c" data-i="' + i + '">＋ ' + esc(c) + '</button>'; }).join('') + '</div><p class="nc-plan-tip">Remember C-E-R? Claim = what you think is true. Evidence = facts that prove it. Reasoning = how the facts prove your claim.</p>';
      var head = $('.cer-header', cer); after(head || cer.firstChild, pl);
      $$('.nc-plan-c', pl).forEach(function (b) {
        b.addEventListener('click', function () {
          var t = PL.cards[+b.dataset.i];
          if (ev.value.indexOf(t) > -1) return;
          ev.value = (ev.value.trim() ? ev.value.trim() + ' ' : '') + t; b.classList.add('used');
          ev.dispatchEvent(new Event('input', { bubbles: true })); refresh();
        });
        if (ev.value.indexOf(PL.cards[+b.dataset.i]) > -1) b.classList.add('used');
      });
    }
    // checklist matches the parts that are left
    var CL = D.checklist, list = $('.turn-in-checklist', tab);
    if (CL && list) {
      var first = list.querySelector('.turn-in-item'); var tmpl = first ? first.cloneNode(true) : null;
      if (tmpl) {
        list.innerHTML = '';
        CL.forEach(function (t) {
          var it = tmpl.cloneNode(true); it.classList.remove('checked');
          var spans = it.querySelectorAll('span'); var txt = spans[spans.length - 1];
          if (txt && txt !== it.querySelector('.check-icon')) txt.innerHTML = esc(t); else it.appendChild(mk('span', null, esc(t)));
          var ic = it.querySelector('.check-icon'); if (ic) ic.textContent = '';
          list.appendChild(it);
        });
      }
      var intro = textEl(tab, 'When you\'ve finished all three parts'); if (intro) intro.textContent = 'When you\'ve finished, copy your Gathered Answers into Canvas. Use this checklist to make sure everything is ready.';
    }
    var opts = textEl(tab, 'Photo It'); if (opts) { var grid = opts.closest('[style*="grid"]') || opts.parentNode.parentNode; if (grid && grid.parentNode !== tab) hide(grid); }
    // the journal download sits with Gathered Answers
    var acts = $('.gathered-actions', tab);
    if (acts) { var jb = mk('button', 'gathered-btn nc-journal-btn', '📓 Download my notebook page'); jb.type = 'button'; jb.addEventListener('click', journal); acts.insertBefore(jb, acts.firstChild); }
    // Gathered Answers: what this lean lesson really asks for
    window.refreshGathered = function () {
      var out = document.getElementById('gatheredOutput'); if (!out) return;
      var nm = (document.getElementById('student-name') || {}).value || '';
      var L = ['═══════════════════════════════════════════════', '  OPTIMA ACADEMY ONLINE — 5TH GRADE SCIENCE', '  Lesson ' + D.lesson + ' · ' + D.title, '  The Notebook Chain · Page ' + D.page, '  Student: ' + (nm.trim() || '(add your name above)'), '═══════════════════════════════════════════════', ''];
      function v(id) { var e = document.getElementById(id); return e && e.value.trim() ? e.value.trim() : '(not yet answered)'; }
      // the warm-up module that is on says how to write its prediction (PRED_LINE); 17.01's tree is the default
      var b = store.bets || {};
      var pl = PRED_LINE ? PRED_LINE() : ['--- WARM-UP: MY PREDICTION (10 PIECES OF THE TREE) ---', 'Soil ' + (b.soil || 0) + ' · Water ' + (b.water || 0) + ' · Air ' + (b.air || 0) + ' · Sunlight ' + (b.sun || 0)];
      L.push(pl[0], pl[1], 'My reason: ' + v('pred-1'), '');
      EXTRA_LINES.forEach(function (f) { var x = f(); L.push(x[0], x[1], ''); });
      (A.keep || ['partb-2', 'partb-3']).forEach(function (id, k) { L.push('--- PART B — QUESTION ' + (k + 1) + ' ---', v(id), ''); });
      (D.nextPage ? D.nextPage.boxes : []).forEach(function (bx) { L.push('--- PART C — ' + bx.label.toUpperCase() + ' ---', v(bx.id), ''); });
      L.push('--- CLAIM ---', v('cer-claim'), '', '--- EVIDENCE ---', v('cer-evidence'), '', '--- REASONING ---', v('cer-reasoning'), '');
      out.value = L.join('\n');
    };
    refresh();
  }

  /* ───────────── Floating tools: Highlight, Sketch, Snap ───────────── */
  function buildTools() {
    var dock = mk('div', 'nc-dock');
    dock.innerHTML = '<button type="button" class="nc-tool nc-t-hl" aria-pressed="false"><span>🖍</span><b>Highlight</b></button><button type="button" class="nc-tool nc-t-sk"><span>✏️</span><b>Sketch</b></button><button type="button" class="nc-tool nc-t-sn"><span>📷</span><b>Snap</b></button>';
    document.body.appendChild(dock);
    // Highlight: select words, they turn yellow; tap a highlight to remove it
    var hlOn = false, hlNote = null, hlB = dock.querySelector('.nc-t-hl');
    hlB.addEventListener('click', function () {
      hlOn = !hlOn; hlB.setAttribute('aria-pressed', String(hlOn)); document.documentElement.classList.toggle('nc-hl-on', hlOn);
      if (hlNote) { hlNote.remove(); hlNote = null; }
      if (hlOn) {
        hlNote = note(store.hlTip ? '🖍 <b>Highlighter on.</b> Tap 🖍 again to turn it off.' : '🖍 <b>Highlighter on.</b> Drag across words to highlight them. Tap a highlight to remove it. Tap 🖍 again to turn it off.');
        if (!store.hlTip) { store.hlTip = 1; save(); }
      }
    });
    document.addEventListener('mouseup', function () { if (hlOn) setTimeout(markSel, 10); });
    document.addEventListener('touchend', function () { if (hlOn) setTimeout(markSel, 300); });
    function markSel() {
      var sel = window.getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      var r = sel.getRangeAt(0), anc = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentNode;
      if (!anc.closest || !anc.closest('.tab-panel') || anc.closest('textarea, input, button, .nc-op')) return;
      try { var m = document.createElement('mark'); m.className = 'nc-hl'; r.surroundContents(m); } catch (e) { note('🖍 Highlight a little less at a time (one sentence or part of one).'); }
      sel.removeAllRanges();
    }
    document.addEventListener('click', function (e) { var m = e.target.closest && e.target.closest('mark.nc-hl'); if (m && hlOn) { var p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); m.remove(); } });
    // Sketch: a drawing pad that saves into the notebook page
    dock.querySelector('.nc-t-sk').addEventListener('click', function () {
      var ov = mk('div', 'nc-modal');
      ov.innerHTML = '<div class="nc-modal-box" role="dialog" aria-label="Sketch pad"><div class="nc-modal-h"><b>✏️ Sketch pad</b><button type="button" class="nc-x" aria-label="Close">✕</button></div>' +
        '<div class="nc-sk-tools"><button type="button" data-c="#0E1C42" class="on">Pen</button><button type="button" data-c="#2e7d32">Green</button><button type="button" data-c="#2e86c1">Blue</button><button type="button" data-c="#fffef9">Eraser</button><button type="button" class="nc-sk-clear">Clear</button></div>' +
        '<canvas class="nc-sk-c" width="800" height="500"></canvas><div class="nc-modal-f"><span>Ideas: draw your willow with arrows for what goes in.</span><button type="button" class="nc-btn nc-sk-save">Save to my notebook page</button></div></div>';
      document.body.appendChild(ov);
      var cv = ov.querySelector('canvas'), cx = cv.getContext('2d'), col = '#0E1C42', down = false;
      cx.fillStyle = '#fffef9'; cx.fillRect(0, 0, 800, 500); cx.lineCap = 'round'; cx.lineJoin = 'round';
      if (store.sketch) { var im = new Image(); im.onload = function () { cx.drawImage(im, 0, 0); }; im.src = store.sketch; }
      function pt(e) { var r = cv.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return [(t.clientX - r.left) * 800 / r.width, (t.clientY - r.top) * 500 / r.height]; }
      function st(e) { e.preventDefault(); down = true; var p = pt(e); cx.beginPath(); cx.moveTo(p[0], p[1]); }
      function mv(e) { if (!down) return; e.preventDefault(); var p = pt(e); cx.strokeStyle = col; cx.lineWidth = col === '#fffef9' ? 22 : 4; cx.lineTo(p[0], p[1]); cx.stroke(); }
      function en() { down = false; }
      cv.addEventListener('mousedown', st); cv.addEventListener('mousemove', mv); window.addEventListener('mouseup', en);
      cv.addEventListener('touchstart', st, { passive: false }); cv.addEventListener('touchmove', mv, { passive: false }); cv.addEventListener('touchend', en);
      $$('.nc-sk-tools [data-c]', ov).forEach(function (b) { b.addEventListener('click', function () { col = b.dataset.c; $$('.nc-sk-tools [data-c]', ov).forEach(function (x) { x.classList.toggle('on', x === b); }); }); });
      ov.querySelector('.nc-sk-clear').addEventListener('click', function () { cx.fillStyle = '#fffef9'; cx.fillRect(0, 0, 800, 500); });
      function close() { ov.remove(); }
      ov.querySelector('.nc-x').addEventListener('click', close);
      ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      ov.querySelector('.nc-sk-save').addEventListener('click', function () { try { store.sketch = cv.toDataURL('image/jpeg', 0.7); save(); note('✏️ Sketch saved. It prints on your notebook page.'); } catch (e) {} close(); });
      ov.querySelector('.nc-x').focus();
    });
    // Snap: drag a box around anything on the page; the snip prints on the notebook page
    var snapB = dock.querySelector('.nc-t-sn');
    snapB.addEventListener('click', function () {
      var hunt = (D.camera && D.camera.missions) || [];
      var ov = mk('div', 'nc-snap');
      ov.innerHTML = '<div class="nc-snap-bar">● CAMERA ON <span>Press, hold and drag a box around what you want.</span><button type="button" class="nc-x">Cancel</button></div>' +
        (hunt.length ? '<div class="nc-snap-hunt"><b>Photo hunt</b>' + hunt.map(function (h, i) { return '<div class="' + ((store.snaps || [])[i] ? 'on' : '') + '">' + ((store.snaps || [])[i] ? '✅ ' : '◻︎ ') + esc(h) + '</div>'; }).join('') + '</div>' : '') +
        '<div class="nc-snap-box" hidden></div>';
      document.body.appendChild(ov);
      var bx = ov.querySelector('.nc-snap-box'), s0 = null;
      ov.querySelector('.nc-x').addEventListener('click', function () { ov.remove(); });
      function xy(e) { var t = e.touches ? e.touches[0] : e; return [t.clientX, t.clientY]; }
      function st(e) { if (e.target.closest('.nc-snap-bar, .nc-snap-hunt')) return; e.preventDefault(); s0 = xy(e); bx.hidden = false; mv(e); }
      function mv(e) { if (!s0) return; e.preventDefault(); var p = xy(e); var l = Math.min(p[0], s0[0]), t = Math.min(p[1], s0[1]); bx.style.cssText = 'left:' + l + 'px;top:' + t + 'px;width:' + Math.abs(p[0] - s0[0]) + 'px;height:' + Math.abs(p[1] - s0[1]) + 'px'; }
      function en(e) {
        if (!s0) return; var r = bx.getBoundingClientRect(); s0 = null;
        if (r.width < 20 || r.height < 20) { bx.hidden = true; return; }
        ov.innerHTML = '<div class="nc-snap-bar">Developing your photo…</div>';
        loadH2C(function (ok) {
          if (!ok) { ov.remove(); note('📷 The camera could not start here.'); return; }
          window.html2canvas(document.body, { x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height, scale: 1, useCORS: true, logging: false,
            ignoreElements: function (el) { return el === ov || el.classList && el.classList.contains('nc-dock'); } })
            .then(function (c) {
              store.snaps = store.snaps || []; var url = c.toDataURL('image/jpeg', 0.7);
              var slot = store.snaps.length < 4 ? store.snaps.length : 3; store.snaps[slot] = url; save();
              ov.remove(); ping(); note('📷 Photo saved (' + Math.min(store.snaps.length, 4) + ' of 4). It prints on your notebook page.');
            }).catch(function () { ov.remove(); note('📷 That photo did not develop. Try a smaller box.'); });
        });
      }
      ov.addEventListener('mousedown', st); ov.addEventListener('mousemove', mv); ov.addEventListener('mouseup', en);
      ov.addEventListener('touchstart', st, { passive: false }); ov.addEventListener('touchmove', mv, { passive: false }); ov.addEventListener('touchend', en);
    });
  }
  function loadH2C(cb) {
    if (window.html2canvas) return cb(true);
    var s = document.createElement('script'); s.src = D.h2c; s.onload = function () { cb(!!window.html2canvas); }; s.onerror = function () { cb(false); }; document.head.appendChild(s);
  }

  /* ───────────── The notebook page download (journal) ───────────── */
  function journal() {
    refresh();
    var nm = ((document.getElementById('student-name') || {}).value || '').trim();
    var b = book(); bind(store.bets ? { np: store.np, prediction: store.bets } : { np: store.np });  // only 17.01's tree saves bets: other lessons keep their own prediction
    var txt = (document.getElementById('gatheredOutput') || {}).value || '';
    var pics = (store.snaps || []).concat(store.sketch ? [store.sketch] : []);
    var pages = Object.keys(book()).sort(function (a, c) { return a - c; });
    var html = '<!doctype html><html><head><meta charset="utf-8"><title>Notebook Chain · Page ' + D.page + '</title><style>' +
      'body{font-family:Georgia,serif;background:#efe7d6;margin:0;padding:24px;color:#2B1D12}.pg{max-width:760px;margin:0 auto;background:#fffef9;padding:36px 40px 40px 70px;box-shadow:0 6px 24px rgba(0,0,0,.15);position:relative;background-image:repeating-linear-gradient(transparent 0,transparent 27px,#dfe9f3 27px,#dfe9f3 28px)}' +
      '.pg:before{content:"";position:absolute;top:0;bottom:0;left:52px;width:2px;background:#f2a7a7}h1{font-size:28px;margin:0 0 4px}h2{font:900 12px Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#7a5a2c;margin:0}pre{white-space:pre-wrap;font:15px/28px Georgia,serif}img{max-width:46%;margin:6px;border:1px solid #ccc}.c{font:12px Arial,sans-serif;color:#7a6a58}.btn{font:800 14px Arial;padding:8px 14px;margin-bottom:14px}@media print{.btn{display:none}body{background:#fff;padding:0}}</style></head><body>' +
      '<button class="btn" onclick="print()">🖨 Print or save as PDF</button><div class="pg"><h2>The Notebook Chain · Page ' + D.page + ' of ' + (D.pages || 30) + '</h2><h1>' + esc(D.title) + '</h1>' +
      '<p class="c">' + esc(nm || 'Name: __________') + ' · Lesson ' + esc(D.lesson) + ' · Pages in my chain so far: ' + pages.join(', ') + '</p><pre>' + esc(txt) + '</pre>' +
      (pics.length ? '<h2>My photos and sketch</h2>' + pics.map(function (p) { return '<img src="' + p + '">'; }).join('') : '') + '</div></body></html>';
    var w = window.open('', '_blank');
    if (w) { w.document.open(); w.document.write(html); w.document.close(); }
    else { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'notebook-chain-page-' + D.page + '.html'; a.click(); }
  }


  /* ───────────── Wonder extras: optional, folded away so the lesson stays lean ───────────── */
  function wonderBox(icon, kicker, title, mins) {
    var d = mk('details', 'nc-wx');
    d.innerHTML = '<summary><span class="nc-wx-ic">' + icon + '</span><span class="nc-wx-tx"><span class="nc-wx-k">' + esc(kicker) + ' · optional' + (mins ? ' · about ' + mins + ' min' : '') + '</span><b>' + esc(title) + '</b></span><span class="nc-wx-arrow">▾</span></summary><div class="nc-wx-body"></div>';
    return d;
  }
  function buildWonder() {
    var Wd = D.wonder; if (!Wd) return;
    // 1. Real footage (Part 2: air is real stuff that moves around the planet)
    if (Wd.footage) {
      var F2 = Wd.footage, host = $(F2.after || '.nc-air');
      if (host) {
        var b1 = wonderBox('🎬', 'Real footage', F2.title, 1);
        b1.querySelector('.nc-wx-body').innerHTML = '<p class="nc-p">' + esc(F2.intro) + '</p>' +
          '<video class="nc-wx-video" controls playsinline muted preload="none" poster="' + esc(F2.poster) + '"><source src="' + esc(F2.src) + '" type="video/mp4"></video>' +
          '<ul class="nc-wx-look">' + F2.look.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p class="nc-credit">' + esc(F2.credit) + '</p>';
        after(host, b1);
      }
    }
    // 2. Real data (Part 4, after the twist)
    if (Wd.data) {
      var R = Wd.data, h4 = $(R.host || '.nc-tl');
      if (h4 && R.groups) {
        // grouped bars: one group per category (R.cats), one bar per series (R.groups: [{name, values, color}]); tap or drag to read
        var gb = wonderBox('📈', 'Real data', R.title, 3), GW = 600, GH = 250, GL = 50, GB = 34, GT = 16, gmx = 0;
        R.groups.forEach(function (q) { q.values.forEach(function (v) { gmx = Math.max(gmx, v); }); });
        var gst = R.step || 10, gtop = Math.ceil(gmx / gst) * gst, gslot = (GW - GL - 10) / R.cats.length, gbw = gslot * 0.34, gticks = '', gbars = '';
        for (var gv2 = 0; gv2 <= gtop; gv2 += gst) { var gy = GH - GB - gv2 / gtop * (GH - GB - GT); gticks += '<line x1="' + GL + '" y1="' + gy.toFixed(1) + '" x2="' + (GW - 10) + '" y2="' + gy.toFixed(1) + '" stroke="#f0e8dc"/><text x="' + (GL - 6) + '" y="' + (gy + 3).toFixed(1) + '" font-size="10" fill="#7a6a58" text-anchor="end">' + gv2 + '</text>'; }
        R.cats.forEach(function (c, i) {
          R.groups.forEach(function (q, k) { var x = GL + i * gslot + gslot * 0.14 + k * (gbw + 4), h = Math.max(1.5, q.values[i] / gtop * (GH - GB - GT)); gbars += '<rect class="nc-bar" data-i="' + i + '" x="' + x.toFixed(1) + '" y="' + (GH - GB - h).toFixed(1) + '" width="' + gbw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="' + q.color + '"/>'; });
          gbars += '<text x="' + (GL + i * gslot + gslot / 2).toFixed(1) + '" y="' + (GH - GB + 16) + '" font-size="11" font-weight="700" fill="#2B1D12" text-anchor="middle">' + esc(c) + '</text>';
        });
        gb.querySelector('.nc-wx-body').innerHTML = '<p class="nc-p">' + esc(R.intro) + '</p>' + job(R.job) +
          '<div class="nc-dt-key">' + R.groups.map(function (q) { return '<span><i style="background:' + q.color + '"></i>' + esc(q.name) + '</span>'; }).join('') + '</div>' +
          '<div class="nc-dt-read" aria-live="polite">Drag across the bars, or tap one.</div>' +
          '<svg class="nc-dt nc-bars" viewBox="0 0 ' + GW + ' ' + GH + '" role="img" aria-label="' + esc(R.alt) + '">' + gticks + gbars +
            '<text x="' + GL + '" y="10" font-size="9.5" fill="#7a6a58">' + esc(R.ylabel) + '</text>' +
            '<rect class="nc-dt-hit" x="' + GL + '" y="0" width="' + (GW - GL - 10) + '" height="' + GH + '" fill="transparent"/></svg>' +
          '<div class="nc-q">' + esc(R.ask) + '</div><div class="nc-opts">' + R.opts.map(function (o, i) { return '<button type="button" class="nc-opt" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb" aria-live="polite"></div>' +
          '<p class="nc-credit">' + esc(R.credit) + '</p>';
        var gwow = $(R.after || '.nc-wow'); after(gwow || h4, gb);
        var gsvg = gb.querySelector('.nc-bars'), grd = gb.querySelector('.nc-dt-read');
        function grpAt(e) {
          var r = gsvg.getBoundingClientRect(), t = e.touches ? e.touches[0] : e, x = (t.clientX - r.left) * GW / r.width;
          var i = Math.max(0, Math.min(R.cats.length - 1, Math.floor((x - GL) / gslot)));
          $$('.nc-bar', gb).forEach(function (el) { el.classList.toggle('on', +el.dataset.i === i); });
          grd.innerHTML = '<b>' + esc(R.catLabel ? R.catLabel.replace('{c}', R.cats[i]) : R.cats[i]) + ':</b> ' + R.groups.map(function (q) { return esc(q.name) + ' ' + q.values[i] + ' ' + esc(R.unit); }).join(' · ');
        }
        var ghit = gb.querySelector('.nc-dt-hit');
        ['mousemove', 'touchmove', 'touchstart', 'click'].forEach(function (ev) { ghit.addEventListener(ev, function (e) { if (ev.indexOf('touch') === 0) e.preventDefault(); grpAt(e); }, { passive: false }); });
        var gfb = gb.querySelector('.nc-fb');
        $$('.nc-opt', gb).forEach(function (bt) {
          bt.addEventListener('click', function () {
            var o = R.opts[+bt.dataset.i];
            if (o.ok) { bt.classList.add('ok'); gfb.innerHTML = '✅ ' + esc(R.win); store.dataDone = 1; save(); ping(); }
            else { bt.classList.add('no'); setTimeout(function () { bt.classList.remove('no'); }, 700); gfb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; ping(true); }
          });
        });
      } else if (h4 && R.bars) {
        // a bar graph: one bar per group (R.bars: [{name, v, color}]); drag or tap a bar to read it
        var bb = wonderBox('📈', 'Real data', R.title, 3), BW = 600, BH = 240, BL = 56, BB = 46, BT = 16, mx = Math.max.apply(null, R.bars.map(function (q) { return q.v; }));
        var slotW = (BW - BL - 10) / R.bars.length, bw = slotW * 0.62, stp = R.step || 5000, top = Math.ceil(mx / stp) * stp, ticks = '';
        for (var tv = 0; tv <= top; tv += stp) { var ty = BH - BB - tv / top * (BH - BB - BT); ticks += '<line x1="' + BL + '" y1="' + ty.toFixed(1) + '" x2="' + (BW - 10) + '" y2="' + ty.toFixed(1) + '" stroke="#f0e8dc"/><text x="' + (BL - 6) + '" y="' + (ty + 3).toFixed(1) + '" font-size="10" fill="#7a6a58" text-anchor="end">' + tv.toLocaleString('en-US') + '</text>'; }
        var bars = R.bars.map(function (q, i) { var x = BL + i * slotW + (slotW - bw) / 2, h = Math.max(1.5, q.v / top * (BH - BB - BT)); return '<rect class="nc-bar" data-i="' + i + '" x="' + x.toFixed(1) + '" y="' + (BH - BB - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + q.color + '" rx="3"/>' +
          '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (BH - BB + 15) + '" font-size="10.5" font-weight="700" fill="#2B1D12" text-anchor="middle">' + esc(q.name) + '</text>' + (q.name2 ? '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (BH - BB + 28) + '" font-size="10.5" font-weight="700" fill="#2B1D12" text-anchor="middle">' + esc(q.name2) + '</text>' : ''); }).join('');
        bb.querySelector('.nc-wx-body').innerHTML = '<p class="nc-p">' + esc(R.intro) + '</p>' + job(R.job) +
          '<div class="nc-dt-read" aria-live="polite">Drag across the bars, or tap one.</div>' +
          '<svg class="nc-dt nc-bars" viewBox="0 0 ' + BW + ' ' + BH + '" role="img" aria-label="' + esc(R.alt) + '">' + ticks + bars +
            '<text x="' + BL + '" y="10" font-size="9.5" fill="#7a6a58">' + esc(R.ylabel) + '</text>' +
            '<rect class="nc-dt-hit" x="' + BL + '" y="0" width="' + (BW - BL - 10) + '" height="' + BH + '" fill="transparent"/></svg>' +
          '<div class="nc-q">' + esc(R.ask) + '</div><div class="nc-opts">' + R.opts.map(function (o, i) { return '<button type="button" class="nc-opt" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb" aria-live="polite"></div>' +
          '<p class="nc-credit">' + esc(R.credit) + '</p>';
        var wowB = $(R.after || '.nc-wow'); after(wowB || h4, bb);
        var bsvg = bb.querySelector('.nc-bars'), brd = bb.querySelector('.nc-dt-read');
        function barAt(e) {
          var r = bsvg.getBoundingClientRect(), t = e.touches ? e.touches[0] : e, x = (t.clientX - r.left) * BW / r.width;
          var i = Math.max(0, Math.min(R.bars.length - 1, Math.floor((x - BL) / slotW))), q = R.bars[i];
          $$('.nc-bar', bb).forEach(function (el) { el.classList.toggle('on', +el.dataset.i === i); });
          brd.innerHTML = '<b>' + esc(q.full || (q.name + (q.name2 ? ' ' + q.name2 : ''))) + ':</b> ' + q.v.toLocaleString('en-US') + ' ' + esc(R.unit);
        }
        var bhit = bb.querySelector('.nc-dt-hit');
        ['mousemove', 'touchmove', 'touchstart', 'click'].forEach(function (ev) { bhit.addEventListener(ev, function (e) { if (ev.indexOf('touch') === 0) e.preventDefault(); barAt(e); }, { passive: false }); });
        var bfb = bb.querySelector('.nc-fb');
        $$('.nc-opt', bb).forEach(function (bt) {
          bt.addEventListener('click', function () {
            var o = R.opts[+bt.dataset.i];
            if (o.ok) { bt.classList.add('ok'); bfb.innerHTML = '✅ ' + esc(R.win); store.dataDone = 1; save(); ping(); }
            else { bt.classList.add('no'); setTimeout(function () { bt.classList.remove('no'); }, 700); bfb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; ping(true); }
          });
        });
      } else if (h4) {
        var b2 = wonderBox('📈', 'Real data', R.title, 3);
        // one line (R.values) or several (R.series: [{name, values, color, axis}]) on the same axes.
        // R.yearly: one point per year (otherwise one per month). A series with axis: 2 uses its own scale on the right.
        var SER = R.series || [{ name: '', values: R.values, color: '#2e86c1' }], V = SER[0].values, n = V.length, YR = !!R.yearly;
        function span(list) { var all = [].concat.apply([], list.map(function (q) { return q.values; })); var mn = Math.min.apply(null, all), mx = Math.max.apply(null, all); var pad = YR ? (mx - mn) * 0.06 : 1; return [Math.floor(mn - pad), Math.ceil(mx + pad)]; }
        var S1 = SER.filter(function (q) { return q.axis !== 2; }), S2 = SER.filter(function (q) { return q.axis === 2; });
        var AX = { 1: span(S1), 2: S2.length ? span(S2) : null };
        if (YR) { AX[1][0] = 0; if (AX[2]) AX[2][0] = 0; } // counts of animals start at zero
        var W = 600, H = 220, L = YR ? 50 : 44, Rr = S2.length ? 46 : 10, T = YR ? 14 : 12, B = 30;
        function X(i) { return L + i * (W - L - Rr) / (n - 1); }
        function Yof(v, ax) { var r = AX[ax || 1]; return T + (r[1] - v) * (H - T - B) / (r[1] - r[0]); }
        function pathOf(q) { return q.values.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Yof(v, q.axis).toFixed(1); }).join(' '); }
        function nice(r) { var d = r[1] - r[0], st = Math.pow(10, Math.floor(Math.log10(d / 4))); [1, 2, 2.5, 5, 10].some(function (m) { if (d / (st * m) <= 6) { st *= m; return true; } return false; }); return st; }
        var yrs = '', grid = '';
        if (YR) { var every = R.labelEvery || 10; for (var ii = 0; ii < n; ii++) { var yv = R.start[0] + ii; if (yv % every) continue; var xi = X(ii); yrs += '<text x="' + xi.toFixed(1) + '" y="' + (H - 10) + '" font-size="10" fill="#7a6a58" text-anchor="middle">' + yv + '</text>'; grid += '<line x1="' + xi.toFixed(1) + '" y1="' + T + '" x2="' + xi.toFixed(1) + '" y2="' + (H - B) + '" stroke="#efe6d8"/>'; } }
        else { for (var yy = 0; yy * 12 < n; yy++) { var xm = X(yy * 12); yrs += '<text x="' + xm.toFixed(1) + '" y="' + (H - 10) + '" font-size="10" fill="#7a6a58" text-anchor="middle">' + (R.start[0] + yy) + '</text>'; grid += '<line x1="' + xm.toFixed(1) + '" y1="' + T + '" x2="' + xm.toFixed(1) + '" y2="' + (H - B) + '" stroke="#efe6d8"/>'; } }
        var st1 = YR ? nice(AX[1]) : 5;
        for (var gv = Math.ceil(AX[1][0] / st1) * st1; gv <= AX[1][1]; gv += st1) grid += '<line x1="' + L + '" y1="' + Yof(gv).toFixed(1) + '" x2="' + (W - Rr) + '" y2="' + Yof(gv).toFixed(1) + '" stroke="#f3ece0"/><text x="' + (L - 6) + '" y="' + (Yof(gv) + 3).toFixed(1) + '" font-size="10" fill="' + (S2.length ? S1[0].color : '#7a6a58') + '" text-anchor="end">' + gv.toLocaleString('en-US') + '</text>';
        if (AX[2]) { var st2 = nice(AX[2]); for (var gw = Math.ceil(AX[2][0] / st2) * st2; gw <= AX[2][1]; gw += st2) grid += '<text x="' + (W - Rr + 6) + '" y="' + (Yof(gw, 2) + 3).toFixed(1) + '" font-size="10" fill="' + S2[0].color + '" text-anchor="start">' + gw.toLocaleString('en-US') + '</text>'; }
        var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        var yl = R.ylabel || ('CO₂, ' + R.unit);
        b2.querySelector('.nc-wx-body').innerHTML = '<p class="nc-p">' + esc(R.intro) + '</p>' + job(R.job) +
          (SER.length > 1 ? '<div class="nc-dt-key">' + SER.map(function (q) { return '<span><i style="background:' + q.color + '"></i>' + esc(q.name) + (q.axis === 2 && R.ylabel2 ? ' (right scale)' : (S2.length ? ' (left scale)' : '')) + '</span>'; }).join('') + '</div>' : '') +
          '<div class="nc-dt-read" aria-live="polite">Drag across the graph.</div>' +
          '<svg class="nc-dt" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(R.alt || 'A line graph of carbon dioxide in the air at Mauna Loa from 2016 to 2026. It zigzags every year and climbs over time.') + '">' + grid +
            SER.map(function (q) { return '<path d="' + pathOf(q) + '" fill="none" stroke="' + q.color + '" stroke-width="2.4" stroke-linejoin="round" class="nc-dt-line"/>'; }).join('') + yrs +
            '<text x="' + L + '" y="' + (YR ? 10 : 9) + '" font-size="9.5" fill="' + (S2.length ? S1[0].color : '#7a6a58') + '">' + esc(yl) + '</text>' +
            (AX[2] && R.ylabel2 ? '<text x="' + (W - 4) + '" y="10" font-size="9.5" fill="' + S2[0].color + '" text-anchor="end">' + esc(R.ylabel2) + '</text>' : '') +
            '<line class="nc-dt-cur" x1="0" y1="' + T + '" x2="0" y2="' + (H - B) + '" stroke="#0E1C42" stroke-dasharray="3 3" opacity="0"/>' + SER.map(function (q) { return '<circle class="nc-dt-dot" r="5" fill="' + (SER.length > 1 ? q.color : '#c0392b') + '" stroke="#fff" stroke-width="1.5" opacity="0"/>'; }).join('') +
            '<rect class="nc-dt-hit" x="' + L + '" y="0" width="' + (W - L - Rr) + '" height="' + H + '" fill="transparent"/></svg>' +
          '<div class="nc-q">' + esc(R.ask) + '</div><div class="nc-opts">' + R.opts.map(function (o, i) { return '<button type="button" class="nc-opt" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb" aria-live="polite"></div>' +
          '<p class="nc-credit">' + esc(R.credit) + '</p>';
        var wow = $(R.after || '.nc-wow'); after(wow || h4, b2);
        var svg = b2.querySelector('.nc-dt'), cur = b2.querySelector('.nc-dt-cur'), dots = b2.querySelectorAll('.nc-dt-dot'), rd = b2.querySelector('.nc-dt-read');
        function at(e) {
          var r = svg.getBoundingClientRect(), t = e.touches ? e.touches[0] : e, x = (t.clientX - r.left) * W / r.width;
          var i = Math.max(0, Math.min(n - 1, Math.round((x - L) / ((W - L - Rr) / (n - 1)))));
          cur.setAttribute('x1', X(i)); cur.setAttribute('x2', X(i)); cur.setAttribute('opacity', '1');
          SER.forEach(function (q, k) { dots[k].setAttribute('cx', X(i)); dots[k].setAttribute('cy', Yof(q.values[i], q.axis)); dots[k].setAttribute('opacity', '1'); });
          var when = YR ? (R.season ? 'Winter ' + (R.start[0] + i) + '–' + String((R.start[0] + i + 1) % 100).padStart(2, '0') : String(R.start[0] + i)) : MON[(R.start[1] - 1 + i) % 12] + ' ' + (R.start[0] + Math.floor((R.start[1] - 1 + i) / 12));
          rd.innerHTML = '<b>' + when + ':</b> ' + SER.map(function (q) { return (q.name ? esc(q.name) + ' ' : '') + (YR ? (q.values[i] % 1 ? q.values[i].toFixed(2) : Math.round(q.values[i]).toLocaleString('en-US')) + (R.unitShort ? ' ' + esc(R.unitShort) : '') : q.values[i].toFixed(1) + ' ppm'); }).join(' · ');
        }
        var hit = b2.querySelector('.nc-dt-hit');
        ['mousemove', 'touchmove', 'touchstart', 'click'].forEach(function (ev) { hit.addEventListener(ev, function (e) { if (ev.indexOf('touch') === 0) e.preventDefault(); at(e); }, { passive: false }); });
        var fb = b2.querySelector('.nc-fb');
        $$('.nc-opt', b2).forEach(function (bt) {
          bt.addEventListener('click', function () {
            var o = R.opts[+bt.dataset.i];
            if (o.ok) { bt.classList.add('ok'); fb.innerHTML = '✅ ' + esc(R.win); store.dataDone = 1; save(); ping(); }
            else { bt.classList.add('no'); setTimeout(function () { bt.classList.remove('no'); }, 700); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; ping(true); }
          });
        });
        if (!RM) b2.addEventListener('toggle', function () { if (b2.open && !b2._drawn) { b2._drawn = 1; $$('.nc-dt-line', b2).forEach(function (ln) { var len = ln.getTotalLength(); ln.style.strokeDasharray = len; ln.style.strokeDashoffset = len; ln.getBoundingClientRect(); ln.style.transition = 'stroke-dashoffset 2.4s ease'; ln.style.strokeDashoffset = '0'; }); } });
      }
    }
    // 3. Wonder Cabinet (end of The Lesson): a real museum object in 3D
    if (Wd.cabinet) {
      var C = Wd.cabinet, endL = $('#tab-lesson .tab-next-wrap');
      if (endL) {
        var b3 = wonderBox('🗄️', 'Wonder Cabinet', C.title, 2);
        b3.querySelector('.nc-wx-body').innerHTML = '<div class="nc-cab"><div class="nc-cab-stage"><div class="nc-cab-load">Loading the 3D model…</div></div><div class="nc-cab-side"><p class="nc-p">' + esc(C.text) + '</p><p class="nc-cab-tip">Drag to spin it. Pinch or scroll to zoom.</p><button type="button" class="nc-btn nc-cab-add">＋ Put it in my cabinet</button><div class="nc-cab-n"></div></div></div><p class="nc-credit">' + esc(C.credit) + '</p>';
        before(endL, b3);
        var stage = b3.querySelector('.nc-cab-stage'), addB = b3.querySelector('.nc-cab-add'), cn = b3.querySelector('.nc-cab-n');
        function drawN() { var bk = book(), k = cabinetCount(bk); cn.textContent = k + (k === 1 ? ' object' : ' objects') + ' in your cabinet'; if (slot(bk).cabinet) { addB.textContent = '✓ In your cabinet'; addB.disabled = true; } }
        addB.addEventListener('click', function () { bind({ cabinet: C.title }); ping(); drawN(); note('🗄️ Added to your Wonder Cabinet.'); });
        drawN();
        var loaded = false;
        b3.addEventListener('toggle', function () {
          if (!b3.open || loaded) return; loaded = true;
          function show() {
            stage.innerHTML = '<model-viewer src="' + esc(C.model) + '" alt="' + esc(C.alt) + '" camera-controls touch-action="pan-y" auto-rotate auto-rotate-delay="0" rotation-per-second="18deg" shadow-intensity="1" exposure="1.05" style="width:100%;height:100%;background:radial-gradient(circle at 50% 40%, #fffaf0, #e9dcc6)"></model-viewer>';
          }
          if (window.customElements && customElements.get('model-viewer')) return show();
          var sc = document.createElement('script'); sc.src = C.viewer; sc.onload = show; sc.onerror = function () { stage.innerHTML = '<div class="nc-cab-load">The 3D viewer could not load here.</div>'; }; document.head.appendChild(sc);
        });
      }
    }
  }

  // number the tabs (Step 1, Step 2…) so students always know the order
  function buildTabs() {
    var n = 0;
    $$('.tab-btn').forEach(function (b) {
      if (b.hidden || b.querySelector('.nc-tab-n')) return;
      n++; b.insertBefore(mk('span', 'nc-tab-n', 'Step ' + n), b.firstChild);
    });
  }


  /* ───────────── Start here: one how-to video for every lesson, in a drawer at the top of the first tab ───────────── */
  function buildStartHere() {
    var first = document.getElementById('tab-vocab') || document.querySelector('.tab-panel'); if (!first || document.querySelector('.nc-start')) return;
    var base = (D.paths && D.paths.start) || 'assets/video/start-here/g5sci-start-here';
    var d = document.createElement('details'); d.className = 'nc-start';
    d.innerHTML = '<summary><span class="nc-start-k">▶ Start here</span><span class="nc-start-t">How your science lessons work</span><span class="nc-start-m">1-minute video</span><span class="nc-start-o">Open ▾</span></summary><div class="nc-start-b"></div>';
    first.insertBefore(d, first.firstChild);
    d.addEventListener('toggle', function () {
      var v = d.querySelector('video'); if (!d.open) { if (v) v.pause(); return; }
      if (v) return;
      d.querySelector('.nc-start-b').innerHTML = '<video controls playsinline preload="metadata" poster="' + base + '.jpg"><source src="' + base + '.mp4" type="video/mp4"><track kind="captions" srclang="en" label="English" src="' + base + '.vtt" default></video>' +
        '<p class="nc-start-n">Captions are on. To turn them off, press CC on the video.</p>';
    });
  }
  /* one step at a time (the ELA step walker, for science): assets/sparkle/onestep.js. On when the lesson data says  "onestep": true
     (or ?steps=1 in the address, to preview any lesson); ?steps=0 turns it off. */
  function loadOneStep() {
    var q = location.search; if (/[?&]steps=0\b/.test(q) || !(D.onestep || /[?&]steps=1\b/.test(q))) return;
    var me = document.querySelector('script[src*="nc-sparkle.js"]'), base = me ? me.getAttribute('src').replace(/nc-sparkle\.js.*$/, '') : 'assets/sparkle/', v = '?v=20261111a';
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'onestep.css' + v; document.head.appendChild(l);
    var s = document.createElement('script'); s.src = base + 'onestep.js' + v; document.body.appendChild(s);
  }
  /* ═════════════ 18.01 modules (Nov 2026): rewind a meal, the sun dial, sweep the sunbeam, pour the energy, the backyard ═════════════ */

  // a small shared helper: a photo chip (real photo + label)
  function chip(x, cls) {
    return '<span class="' + (cls || 'nc-pchip') + '"><img src="' + esc(x.img) + '" alt="' + esc(x.alt || x.name) + '" loading="lazy" draggable="false"><b>' + esc(x.name) + '</b>' + (x.role ? '<small>' + esc(x.role) + '</small>' : '') + '</span>';
  }

  /* ───────────── Warm-Up: Rewind my lunch (a prediction) ───────────── */
  function buildRewind() {
    var W = D.rewind; if (!W) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var host = pred.closest('.response-q') || pred.parentNode;
    var card = host.closest('.activity-card') || host.parentNode;
    $$('.callout, .socratic-q', card).forEach(hide);
    store.rw = store.rw || {}; var S = store.rw; if (S.steps == null) S.steps = 2;
    var g = mk('div', 'nc-g nc-rw');
    g.innerHTML = '<div class="nc-g-k">Warm-Up game</div><h4 class="nc-g-t nc-rw-title">' + esc(W.title) + '</h4><p class="nc-p">' + esc(W.intro) + '</p>' + job(W.job) +
      '<div class="nc-rw-meals" role="group" aria-label="Pick a meal">' + W.meals.map(function (m, i) {
        return '<button type="button" class="nc-rw-meal" data-i="' + i + '" aria-pressed="false"><img src="' + esc(m.img) + '" alt="' + esc(m.alt) + '"><b>' + esc(m.label) + '</b></button>';
      }).join('') + '</div>' +
      '<div class="nc-rw-ask" hidden>' +
        '<div class="nc-q">' + esc(W.reach.q) + '</div><div class="nc-opts nc-rw-reach">' + W.reach.opts.map(function (o, i) { return '<button type="button" class="nc-opt" data-i="' + i + '">' + esc(o) + '</button>'; }).join('') + '</div>' +
        '<div class="nc-rw-stepsq" hidden><div class="nc-q">' + esc(W.steps.q) + '</div>' +
          '<div class="nc-rw-steps"><button type="button" class="nc-cup-b nc-rw-minus" aria-label="One step fewer">−</button><span class="nc-rw-read" aria-live="polite"><b class="nc-rw-n">2</b> <span class="nc-rw-u">steps back</span></span><button type="button" class="nc-cup-b nc-rw-plus" aria-label="One step more">+</button></div>' +
          '<p class="nc-rw-hint">' + esc(W.steps.hint) + '</p></div>' +
        '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-rw-save" disabled>🔒 Save my prediction</button><button type="button" class="nc-cup-edit nc-rw-edit" hidden>✎ Change my prediction</button></div>' +
      '</div>' +
      '<div class="nc-bet-seal nc-rw-seal" hidden></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(W.reasonPrompt) + '</label>';
    before(host, g);
    pred.placeholder = W.placeholder || 'I predict my meal rewinds to the sun because…';
    var ask = g.querySelector('.nc-rw-ask'), stepsQ = g.querySelector('.nc-rw-stepsq'), saveB = g.querySelector('.nc-rw-save'), editB = g.querySelector('.nc-rw-edit'), seal = g.querySelector('.nc-rw-seal');
    function summary() {
      if (S.meal == null) return '(not saved yet)';
      var m = W.meals[S.meal].label;
      return m + ' · ' + (S.reach === 0 ? 'rewinds all the way to the sun, in ' + S.steps + ' steps' : 'stops before the sun');
    }
    PRED_LINE = function () { return ['--- WARM-UP: MY PREDICTION ---', 'My meal: ' + (S.saved ? summary() : '(not saved yet)')]; };
    function draw() {
      var saved = !!S.saved, locked = !!S.revealed;
      $$('.nc-rw-meal', g).forEach(function (b) { var on = +b.dataset.i === S.meal; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.disabled = saved; });
      ask.hidden = S.meal == null;
      $$('.nc-rw-reach .nc-opt', g).forEach(function (b) { b.classList.toggle('sel', +b.dataset.i === S.reach); b.disabled = saved; });
      stepsQ.hidden = S.reach !== 0;
      g.querySelector('.nc-rw-n').textContent = S.steps;
      g.querySelector('.nc-rw-u').textContent = S.steps === 1 ? 'step back' : 'steps back';
      g.querySelector('.nc-rw-minus').disabled = saved || S.steps <= 1;
      g.querySelector('.nc-rw-plus').disabled = saved || S.steps >= 6;
      saveB.disabled = S.meal == null || S.reach == null; saveB.hidden = saved;
      editB.hidden = !saved || locked;
      seal.hidden = !saved;
      seal.textContent = !saved ? '' : (locked ? W.lockedNote : W.saved).replace('{p}', summary());
      g.classList.toggle('nc-done', saved);
      refresh();
    }
    $$('.nc-rw-meal', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; S.meal = +b.dataset.i; save(); draw(); }); });
    $$('.nc-rw-reach .nc-opt', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; S.reach = +b.dataset.i; save(); draw(); }); });
    g.querySelector('.nc-rw-minus').addEventListener('click', function () { if (S.saved) return; S.steps = Math.max(1, S.steps - 1); save(); draw(); });
    g.querySelector('.nc-rw-plus').addEventListener('click', function () { if (S.saved) return; S.steps = Math.min(6, S.steps + 1); save(); draw(); });
    saveB.addEventListener('click', function () { S.saved = 1; save(); ping(); bind({ prediction: { meal: W.meals[S.meal].k, reach: S.reach === 0, steps: S.steps } }); draw(); });
    editB.addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:rw', draw);
    draw();
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
  }

  /* ───────────── Part 1 game: the sun dial (light, shade, night) over a real photo of a plant in water ───────────── */
  function buildLamp() {
    var L = D.lamp; if (!L) return;
    var src = $('.nc-src'); if (!src) throw new Error('lamp needs the source page');
    store.lp = store.lp || {}; var S = store.lp; S.rec = S.rec || {}; if (S.v == null) S.v = 90;
    var Z = L.zones; // [{k, label, min, rate}], brightest first
    var g = mk('div', 'nc-g nc-lp');
    g.innerHTML = gameHead(L.kicker, L.title) + '<p class="nc-p">' + esc(L.intro) + '</p>' + job(L.job) +
      '<div class="nc-lp-stage">' +
        '<figure class="nc-lp-fig"><img src="' + esc(L.img) + '" alt="' + esc(L.alt) + '"><div class="nc-lp-shade"></div><canvas class="nc-lp-bub" aria-hidden="true"></canvas>' +
          '<span class="nc-lp-model">Moving bubbles: a model</span><span class="nc-lp-cnt" aria-live="polite"></span></figure>' +
        '<div class="nc-lp-side">' +
          '<label class="nc-lp-lb" for="nc-lp-sl">Drag the sun</label>' +
          '<div class="nc-lp-sky"><input id="nc-lp-sl" class="nc-lp-sl" type="range" min="0" max="100" step="1" aria-valuetext="">' +
            '<div class="nc-lp-marks">' + Z.slice().reverse().map(function (z) { return '<span>' + esc(z.label) + '</span>'; }).join('') + '</div></div>' +
          '<div class="nc-lp-now" aria-live="polite"></div>' +
          '<button type="button" class="nc-btn nc-lp-go">⏱ Count the bubbles</button>' +
          '<div class="nc-lp-table"></div>' +
          '<button type="button" class="nc-cup-edit nc-lp-clear">↺ Clear my counts</button>' +
        '</div>' +
      '</div>' +
      '<p class="nc-credit">' + esc(L.credit) + '</p>' +
      '<div class="nc-lp-q" hidden><div class="nc-q">' + esc(L.q) + '</div><div class="nc-opts">' + L.opts.map(function (o, i) { return '<button type="button" class="nc-opt" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-lp-fb" aria-live="polite"></div></div>';
    after(src, g);
    var sl = g.querySelector('.nc-lp-sl'), shade = g.querySelector('.nc-lp-shade'), cv = g.querySelector('.nc-lp-bub'), fig = g.querySelector('.nc-lp-fig');
    var now = g.querySelector('.nc-lp-now'), goB = g.querySelector('.nc-lp-go'), tbl = g.querySelector('.nc-lp-table'), cnt = g.querySelector('.nc-lp-cnt'), qBox = g.querySelector('.nc-lp-q'), fb = g.querySelector('.nc-lp-fb');
    function zone(v) { for (var i = 0; i < Z.length; i++) if (v >= Z[i].min) return Z[i]; return Z[Z.length - 1]; }
    var counting = false, bubbles = [], acc = 0, ctx = null, last = 0, live = 0;
    function size() { var r = fig.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); ctx = cv.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0); }
    function frame(t) {
      requestAnimationFrame(frame);
      var dt = last ? Math.min((t - last) / 1000, 0.1) : 0; last = t;
      if (!ctx || RM) return;
      var r = fig.getBoundingClientRect(); if (r.bottom < 0 || r.top > window.innerHeight) return;
      var z = zone(S.v), rate = z.rate * (0.6 + 0.4 * (S.v - z.min) / Math.max(1, 100 - z.min));
      if (z.rate === 0) rate = 0;
      acc += rate * dt;
      while (acc >= 1) { acc -= 1; var a = L.from; bubbles.push({ x: a[0] + Math.random() * (a[2] - a[0]), y: a[1] + Math.random() * (a[3] - a[1]), r: 1.6 + Math.random() * 2.6, vy: 0.05 + Math.random() * 0.05, w: Math.random() * 6.28 }); if (counting) { live++; cnt.textContent = live + (live === 1 ? ' bubble' : ' bubbles'); } }
      ctx.clearRect(0, 0, r.width, r.height);
      bubbles = bubbles.filter(function (b) { return b.y > L.top; });
      bubbles.forEach(function (b) {
        b.y -= b.vy * dt * 2.2; b.w += dt * 3; var x = (b.x + Math.sin(b.w) * 0.004) * r.width, y = b.y * r.height;
        var gr = ctx.createRadialGradient(x - b.r * 0.35, y - b.r * 0.35, 0.3, x, y, b.r);
        gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.6, 'rgba(220,240,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0.15)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, b.r, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.7; ctx.stroke();
      });
    }
    function draw() {
      sl.value = S.v;
      var z = zone(S.v);
      shade.style.opacity = String((1 - S.v / 100) * 0.82);
      sl.setAttribute('aria-valuetext', z.label);
      now.innerHTML = '<span class="nc-lp-ic">' + z.icon + '</span> ' + esc(z.label) + (S.rec[z.k] != null ? ' <small>(counted: ' + S.rec[z.k] + ')</small>' : '');
      tbl.innerHTML = '<div class="nc-lp-r nc-lp-rh"><span>Light</span><span>Bubbles counted</span></div>' + Z.map(function (q) { var n = S.rec[q.k]; return '<div class="nc-lp-r' + (n != null ? ' on' : '') + '"><span>' + q.icon + ' ' + esc(q.label) + '</span><b>' + (n != null ? n : '—') + '</b></div>'; }).join('');
      var all = Z.every(function (q) { return S.rec[q.k] != null; });
      qBox.hidden = !all;
      goB.disabled = counting; sl.disabled = counting;
      goB.textContent = counting ? '⏱ Counting…' : '⏱ Count the bubbles (' + esc(z.label.toLowerCase()) + ')';
      g.classList.toggle('nc-done', !!S.done);
      if (S.done) { var ok = $$('.nc-lp-q .nc-opt', g).filter(function (b) { return L.opts[+b.dataset.i].ok; })[0]; if (ok) ok.classList.add('ok'); fb.innerHTML = '✅ ' + esc(L.win); }
    }
    sl.addEventListener('input', function () { S.v = +sl.value; save(); draw(); });
    goB.addEventListener('click', function () {
      var z = zone(S.v); counting = true; live = 0; cnt.textContent = '0 bubbles'; cnt.classList.add('on'); draw();
      var secs = L.seconds || 6;
      function finish() {
        // the count is the model's: its rate times the seconds, give or take one
        var n = z.rate === 0 ? 0 : Math.max(1, Math.round(z.rate * secs * (0.6 + 0.4 * (S.v - z.min) / Math.max(1, 100 - z.min)) + (Math.random() < 0.5 ? -1 : 1)));
        if (!RM && live > 0) n = live;
        S.rec[z.k] = n; counting = false; save(); ping(); cnt.textContent = n + (n === 1 ? ' bubble' : ' bubbles') + ' in ' + secs + ' seconds'; draw();
      }
      if (RM) finish(); else setTimeout(finish, secs * 1000);
    });
    g.querySelector('.nc-lp-clear').addEventListener('click', function () { if (counting) return; S.rec = {}; S.done = 0; save(); cnt.textContent = ''; cnt.classList.remove('on'); $$('.nc-lp-q .nc-opt', g).forEach(function (b) { b.classList.remove('ok'); }); fb.innerHTML = ''; draw(); });
    $$('.nc-lp-q .nc-opt', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = L.opts[+b.dataset.i];
        if (o.ok) { b.classList.add('ok'); if (!S.done) { S.done = 1; save(); ping(); } draw(); }
        else { b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; ping(true); }
      });
    });
    window.addEventListener('resize', size);
    var im = fig.querySelector('img'); if (im.complete) size(); else im.addEventListener('load', size);
    requestAnimationFrame(frame);
    draw();
  }

  /* ───────────── Part 2 game: sweep the sunbeam (who can make food from sunlight?) ───────────── */
  function buildBeam() {
    var B = D.beam; if (!B) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.bm = store.bm || {}; var S = store.bm; S.g = S.g || {}; S.lit = S.lit || {};
    var g = mk('div', 'nc-g nc-bm');
    g.innerHTML = gameHead(B.kicker, B.title) + '<p class="nc-p">' + esc(B.intro) + '</p>' + job(B.job) +
      '<div class="nc-bm-sky"><button type="button" class="nc-bm-sun" aria-label="The sunbeam. Drag it onto a photo, or use the Shine button on a photo.">☀️<span>Drag me</span></button><span class="nc-bm-skyt">' + esc(B.skyText) + '</span></div>' +
      '<div class="nc-bm-grid">' + B.cards.map(function (c, i) {
        return '<div class="nc-bm-c" data-i="' + i + '"><div class="nc-bm-ph"><img src="' + esc(c.img) + '" alt="' + esc(c.alt) + '" loading="lazy"><span class="nc-bm-glow" aria-hidden="true"></span></div>' +
          '<div class="nc-bm-nm">' + esc(c.name) + '</div>' +
          '<div class="nc-bm-guess"><button type="button" class="nc-bm-gb" data-k="p">🌱 Producer</button><button type="button" class="nc-bm-gb" data-k="c">🍽️ Consumer</button></div>' +
          '<button type="button" class="nc-bm-shine" hidden>☀️ Shine on it</button>' +
          '<div class="nc-bm-res" aria-live="polite"></div></div>';
      }).join('') + '</div>' +
      '<div class="nc-bm-score" aria-live="polite"></div>' +
      '<div class="nc-bm-ctl"><button type="button" class="nc-cup-edit nc-bm-reset">↺ Start over</button></div>' +
      '<p class="nc-credit">' + esc(B.credit) + '</p>';
    var socr = body.querySelector('.socratic-q'); if (socr) before(socr, g); else body.appendChild(g);
    putKeeper('k-lesson2', g.querySelector('.nc-job'), 'after');
    var sun = g.querySelector('.nc-bm-sun'), score = g.querySelector('.nc-bm-score');
    function shine(i) {
      if (S.g[i] == null || S.lit[i]) return;
      S.lit[i] = 1; save(); ping(B.cards[i].prod !== (S.g[i] === 'p'));
      var c = $('.nc-bm-c[data-i="' + i + '"]', g); if (c && !RM) { c.classList.remove('nc-bm-flash'); void c.offsetWidth; c.classList.add('nc-bm-flash'); }
      draw();
    }
    function draw() {
      var n = 0, right = 0;
      $$('.nc-bm-c', g).forEach(function (c) {
        var i = +c.dataset.i, C = B.cards[i], gs = S.g[i], lit = !!S.lit[i];
        $$('.nc-bm-gb', c).forEach(function (b) { b.classList.toggle('sel', b.dataset.k === gs); b.disabled = lit; });
        c.querySelector('.nc-bm-shine').hidden = gs == null || lit;
        c.classList.toggle('ready', gs != null && !lit);
        c.classList.toggle('lit', lit); c.classList.toggle('prod', lit && C.prod); c.classList.toggle('cons', lit && !C.prod);
        var ok = lit && (C.prod === (gs === 'p'));
        c.querySelector('.nc-bm-res').innerHTML = lit ? '<b>' + (C.prod ? '🍬 Makes its own food' : '🚫 Can\'t make food') + '</b> ' + (ok ? '✓ ' : '') + esc(C.why) : '';
        if (lit) { n++; if (ok) right++; }
      });
      score.innerHTML = n < B.cards.length ? n + ' of ' + B.cards.length + ' lit by the sunbeam' : '✅ All six are lit. You sorted ' + right + ' of 6 before the sun showed you. ' + esc(B.win);
      var done = n >= B.cards.length; g.classList.toggle('nc-done', done);
      if (done && !S.done) { S.done = 1; save(); }
    }
    $$('.nc-bm-gb', g).forEach(function (b) { b.addEventListener('click', function () { var i = +b.closest('.nc-bm-c').dataset.i; if (S.lit[i]) return; S.g[i] = b.dataset.k; save(); draw(); }); });
    $$('.nc-bm-shine', g).forEach(function (b) { b.addEventListener('click', function () { shine(+b.closest('.nc-bm-c').dataset.i); }); });
    g.querySelector('.nc-bm-reset').addEventListener('click', function () { S.g = {}; S.lit = {}; S.done = 0; save(); draw(); });
    // drag the sunbeam: any photo it passes over that has a guess lights up
    var drag = null;
    sun.addEventListener('pointerdown', function (e) { e.preventDefault(); drag = { x: e.clientX, y: e.clientY }; sun.setPointerCapture(e.pointerId); sun.classList.add('drag'); });
    sun.addEventListener('pointermove', function (e) {
      if (!drag) return;
      sun.style.transform = 'translate(' + (e.clientX - drag.x) + 'px,' + (e.clientY - drag.y) + 'px)';
      sun.style.visibility = 'hidden'; var el = document.elementFromPoint(e.clientX, e.clientY); sun.style.visibility = '';
      var c = el && el.closest && el.closest('.nc-bm-c');
      $$('.nc-bm-c', g).forEach(function (x) { x.classList.toggle('over', x === c); });
      if (c && g.contains(c)) shine(+c.dataset.i);
    });
    function end() { if (!drag) return; drag = null; sun.classList.remove('drag'); sun.style.transform = ''; $$('.nc-bm-c', g).forEach(function (x) { x.classList.remove('over'); }); }
    sun.addEventListener('pointerup', end); sun.addEventListener('pointercancel', end);
    sun.addEventListener('click', function () { if (!$$('.nc-bm-c.ready', g).length) note('☀️ First pick Producer or Consumer on a photo. Then drag the sun onto it.'); });
    draw();
  }

  /* ───────────── Part 3 game: pour the energy down the chain (where does it go?) ───────────── */
  function buildPour() {
    var P = D.pour; if (!P) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.po = store.po || {}; var S = store.po; S.tags = S.tags || {};
    var N = P.links.length;
    var g = mk('div', 'nc-g nc-po');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-po-pred"></div>' +
      '<div class="nc-po-lab" hidden>' +
        '<div class="nc-po-chain">' + P.links.map(function (l, i) {
          return (i ? '<div class="nc-po-arrow" aria-hidden="true"><i></i><span class="nc-po-heat" data-i="' + i + '"></span></div>' : '') +
            '<div class="nc-po-link" data-i="' + i + '"><div class="nc-po-ph"><img src="' + esc(l.img) + '" alt="' + esc(l.alt || l.name) + '"><span class="nc-po-fill"></span></div><b>' + esc(l.name) + '</b><span class="nc-po-n">' + (i === 0 ? '☀️' : '0') + '</span></div>';
        }).join('') + '</div>' +
        '<div class="nc-po-ctl"><button type="button" class="nc-btn nc-po-go">☀️ Hold to pour sunlight</button><button type="button" class="nc-cup-edit nc-po-again" hidden>↺ Pour again</button></div>' +
        '<p class="nc-po-note">' + esc(P.note) + '</p>' +
        '<div class="nc-po-after" hidden><p class="nc-po-res"></p>' +
          '<div class="nc-q">' + esc(P.tagsQ) + '</div><div class="nc-po-tags">' + P.tags.map(function (t, i) {
            return '<div class="nc-po-row" data-i="' + i + '"><span class="nc-po-s">' + esc(t.before) + ' <span class="nc-po-blank">____</span> ' + esc(t.after) + '</span><span class="nc-po-ch">' + P.forms.map(function (f) { return '<button type="button" class="nc-po-f" data-f="' + esc(f.k) + '">' + f.icon + ' ' + esc(f.k) + '</button>'; }).join('') + '</span><span class="nc-po-tfb"></span></div>';
          }).join('') + '</div>' +
          '<div class="nc-po-q" hidden><div class="nc-q">' + esc(P.q) + '</div><div class="nc-opts">' + P.opts.map(function (o, i) { return '<button type="button" class="nc-opt" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-po-fb" aria-live="polite"></div></div>' +
        '</div>' +
      '</div>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>';
    body.appendChild(g);
    putKeeper('k-lesson3', g.querySelector('.nc-job'), 'after');
    var predBox = g.querySelector('.nc-po-pred'), lab = g.querySelector('.nc-po-lab'), goB = g.querySelector('.nc-po-go'), againB = g.querySelector('.nc-po-again'), aft = g.querySelector('.nc-po-after');
    var filling = 0, held = null, raf = 0;
    function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
    function setLevels(lv) { // lv[i] = energy at link i (link 0 = sun)
      $$('.nc-po-link', g).forEach(function (el) { var i = +el.dataset.i; if (!i) return; var v = lv[i] || 0; el.querySelector('.nc-po-n').textContent = fmt(v); el.querySelector('.nc-po-fill').style.height = (v > 0 ? Math.max(6, Math.log10(v + 1) / 3 * 100) : 0) + '%'; el.classList.toggle('on', v > 0); });
    }
    function cascade() {
      var lv = [0, P.start]; for (var i = 2; i < N; i++) lv[i] = lv[i - 1] * P.pass;
      if (RM) { setLevels(lv); $$('.nc-po-heat', g).forEach(function (h) { h.classList.add('on'); }); return finishPour(); }
      var k = 2;
      (function next() {
        if (k >= N) return finishPour();
        var h = $('.nc-po-heat[data-i="' + (k - 1) + '"]', g); if (h) { h.textContent = '🔥 ' + fmt(lv[k - 1] - lv[k]) + ' lost as heat'; h.classList.add('on'); }
        var show = lv.slice(0, k + 1); setLevels(show); k++; setTimeout(next, 900);
      })();
    }
    function finishPour() {
      var lv = [0, P.start]; for (var i = 2; i < N; i++) lv[i] = lv[i - 1] * P.pass;
      $$('.nc-po-heat', g).forEach(function (h) { var i = +h.dataset.i; if (i >= 1 && i < N - 1) { h.textContent = '🔥 ' + fmt(lv[i] - lv[i + 1]) + ' lost as heat'; h.classList.add('on'); } });
      setLevels(lv);
      if (!S.poured) { S.poured = 1; save(); ping(); }
      drawAll();
    }
    function startHold(e) {
      if (S.poured || filling >= P.start) return;
      if (e) e.preventDefault();
      goB.classList.add('on');
      var t0 = performance.now(), f0 = filling;
      cancelAnimationFrame(raf);
      (function step(t) {
        filling = Math.min(P.start, f0 + (t - t0) / 1000 * P.start / 1.6);
        setLevels([0, filling]);
        if (filling >= P.start) { goB.classList.remove('on'); return cascade(); }
        raf = requestAnimationFrame(step);
      })(t0);
      held = true;
    }
    function stopHold() { if (!held) return; held = null; cancelAnimationFrame(raf); goB.classList.remove('on'); if (filling > 0 && filling < P.start) goB.textContent = '☀️ Keep pouring (' + fmt(filling) + ' of ' + fmt(P.start) + ')'; }
    goB.addEventListener('pointerdown', startHold);
    goB.addEventListener('pointerup', stopHold); goB.addEventListener('pointerleave', stopHold); goB.addEventListener('pointercancel', stopHold);
    goB.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !held) { e.preventDefault(); filling = P.start; setLevels([0, filling]); cascade(); } });
    goB.addEventListener('click', function (e) { if (e.detail === 0) return; if (!S.poured && filling < P.start && !held) { filling = Math.min(P.start, filling + P.start / 4); setLevels([0, filling]); if (filling >= P.start) cascade(); else goB.textContent = '☀️ Keep pouring (' + fmt(filling) + ' of ' + fmt(P.start) + ')'; } });
    againB.addEventListener('click', function () { S.poured = 0; filling = 0; save(); $$('.nc-po-heat', g).forEach(function (h) { h.classList.remove('on'); h.textContent = ''; }); setLevels([0, 0]); drawAll(); });
    function drawAll() {
      var picked = S.pred;
      predBox.innerHTML = '<div class="nc-q">' + esc(P.predict.q) + '</div><div class="nc-opts nc-po-p">' + P.predict.opts.map(function (o, i) { return '<button type="button" class="nc-opt' + (picked === i ? ' sel' : '') + '" data-i="' + i + '"' + (picked != null ? ' disabled' : '') + '>' + esc(o) + '</button>'; }).join('') + '</div>' +
        (picked != null ? '<p class="nc-jar-you">Your prediction is saved: <b>' + esc(P.predict.opts[picked]) + '</b></p>' : '');
      $$('.nc-po-p .nc-opt', predBox).forEach(function (b) { b.addEventListener('click', function () { if (S.pred != null) return; S.pred = +b.dataset.i; save(); ping(); drawAll(); }); });
      lab.hidden = S.pred == null;
      goB.disabled = !!S.poured; goB.textContent = S.poured ? '☀️ Poured (the chain is full)' : (filling > 0 ? '☀️ Keep pouring (' + fmt(filling) + ' of ' + fmt(P.start) + ')' : '☀️ Hold to pour sunlight');
      againB.hidden = !S.poured;
      aft.hidden = !S.poured;
      if (S.poured) {
        g.querySelector('.nc-po-res').innerHTML = (S.pred === P.predict.ans ? '✅ ' : '') + esc(P.result);
        var lv = [0, P.start]; for (var i = 2; i < N; i++) lv[i] = lv[i - 1] * P.pass; setLevels(lv);
        $$('.nc-po-heat', g).forEach(function (h) { var i = +h.dataset.i; if (i >= 1 && i < N - 1) { h.textContent = '🔥 ' + fmt(lv[i] - lv[i + 1]) + ' lost as heat'; h.classList.add('on'); } });
      }
      var allTags = true;
      $$('.nc-po-row', g).forEach(function (r) {
        var i = +r.dataset.i, T = P.tags[i], v = S.tags[i], ok = v === T.ans;
        if (!ok) allTags = false;
        r.classList.toggle('ok', ok);
        r.querySelector('.nc-po-blank').textContent = ok ? T.ans : '____';
        $$('.nc-po-f', r).forEach(function (b) { b.classList.toggle('ok', ok && b.dataset.f === T.ans); b.disabled = ok; });
        r.querySelector('.nc-po-tfb').innerHTML = ok ? '✓ ' + esc(T.yes) : '';
      });
      g.querySelector('.nc-po-q').hidden = !allTags;
      if (S.done) { var okb = $$('.nc-po-q .nc-opt', g).filter(function (b) { return P.opts[+b.dataset.i].ok; })[0]; if (okb) okb.classList.add('ok'); g.querySelector('.nc-po-fb').innerHTML = '✅ ' + esc(P.win); }
      g.classList.toggle('nc-done', !!S.done);
      refresh();
    }
    $$('.nc-po-f', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var r = b.closest('.nc-po-row'), i = +r.dataset.i, T = P.tags[i];
        if (b.dataset.f === T.ans) { S.tags[i] = T.ans; save(); ping(); drawAll(); }
        else { b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 600); r.querySelector('.nc-po-tfb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(T.hint) + '</span>'; ping(true); }
      });
    });
    $$('.nc-po-q .nc-opt', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = P.opts[+b.dataset.i];
        if (o.ok) { b.classList.add('ok'); if (!S.done) { S.done = 1; save(); ping(); } drawAll(); }
        else { b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-po-fb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; ping(true); }
      });
    });
    drawAll();
  }

  /* ───────────── Part 4: rewind the meals, build the backyard chain, turn the sun off ───────────── */
  function buildYard() {
    var Y = D.yard; if (!Y) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    var sec = mk('div', 'nc-part4');
    sec.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">🔬</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(Y.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(Y.intro) + '</p><div class="nc-g nc-yd"></div></div></div>';
    act.appendChild(sec);
    var g = sec.querySelector('.nc-yd'), RW = D.rewind;
    store.yd = store.yd || {}; var S = store.yd; S.rw = S.rw || {}; S.built = S.built || [];
    var order = Y.chain.map(function (c) { return c.k; });
    if (!S.deck) { S.deck = order.slice(); for (var i = S.deck.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = S.deck[i]; S.deck[i] = S.deck[j]; S.deck[j] = t; } if (S.deck.join() === order.join()) S.deck.reverse(); save(); }
    function C(k) { return Y.chain.filter(function (c) { return c.k === k; })[0]; }
    g.innerHTML = gameHead(Y.kicker, Y.rewTitle) + job(Y.rewJob) +
      '<div class="nc-yd-meals">' + RW.meals.map(function (m, i) {
        return '<div class="nc-yd-meal" data-i="' + i + '"><div class="nc-yd-path"></div><button type="button" class="nc-btn nc-yd-rw">◀◀ Rewind</button></div>';
      }).join('') + '</div>' +
      '<div class="nc-yd-b" hidden><h4 class="nc-g-t">' + esc(Y.buildTitle) + '</h4><p class="nc-p">' + esc(Y.clues) + '</p>' + job(Y.buildJob) +
        '<figure class="nc-yd-fig"><img src="' + esc(Y.photo.img) + '" alt="' + esc(Y.photo.alt) + '"><figcaption>' + esc(Y.photo.caption) + ' <span class="nc-credit">' + esc(Y.photo.credit) + '</span></figcaption></figure>' +
        '<div class="nc-yd-slots" aria-label="Your food chain, in energy order"></div>' +
        '<div class="nc-yd-deck"></div><div class="nc-fb nc-yd-bfb" aria-live="polite"></div>' +
        '<button type="button" class="nc-cup-edit nc-yd-unbuild">↺ Take the chain apart</button>' +
      '</div>' +
      '<div class="nc-yd-s" hidden><h4 class="nc-g-t">' + esc(Y.sunTitle) + '</h4><div class="nc-yd-spred"></div>' +
        '<div class="nc-yd-sw"><button type="button" class="nc-yd-switch" aria-pressed="true">☀️ The sun is ON</button></div>' +
        '<ol class="nc-yd-story"></ol><p class="nc-yd-note">' + esc(Y.sunNote) + '</p>' +
      '</div>' +
      '<div class="nc-reveal nc-yd-cmp" hidden><h5>' + esc(Y.compareTitle) + '</h5><div class="nc-mt-rows nc-yd-rows"></div></div>' +
      '<div class="nc-wow nc-yd-wow" hidden><div class="nc-wow-k">The twist</div><blockquote class="nc-wow-q">“' + esc(Y.twist.quote) + '”</blockquote><p class="nc-wow-nums">' + esc(Y.twist.line) + '</p><p class="nc-wow-chain">' + esc(Y.twist.chain) + '</p></div>';
    putKeeper('k-part4', g.querySelector('.nc-job'), 'after');
    // A. rewind the three meals
    function drawRewind() {
      var all = true;
      $$('.nc-yd-meal', g).forEach(function (el) {
        var i = +el.dataset.i, m = RW.meals[i], n = S.rw[i] || 0, path = [{ name: m.label, img: m.img, alt: m.alt }].concat(m.chain.slice(0, n));
        el.querySelector('.nc-yd-path').innerHTML = path.map(function (x, k) { return (k ? '<span class="nc-yd-back" aria-hidden="true">◀</span>' : '') + chip(x, 'nc-pchip' + (k === path.length - 1 && n ? ' new' : '')); }).join('');
        var end = n >= m.chain.length, b = el.querySelector('.nc-yd-rw');
        b.disabled = end; b.textContent = end ? '☀️ Back to the sun in ' + m.chain.length + ' steps' : (n ? '◀◀ Rewind one more step' : '◀◀ Rewind one step');
        el.classList.toggle('done', end);
        if (!end) all = false;
      });
      return all;
    }
    $$('.nc-yd-rw', g).forEach(function (b) { b.addEventListener('click', function () { var i = +b.closest('.nc-yd-meal').dataset.i; S.rw[i] = (S.rw[i] || 0) + 1; save(); ping(); drawAll(); }); });
    // B. build the backyard chain (tap a card or drag it to the chain)
    var slots = g.querySelector('.nc-yd-slots'), deck = g.querySelector('.nc-yd-deck'), bfb = g.querySelector('.nc-yd-bfb');
    function place(k) {
      var want = order[S.built.length];
      if (k === want) { S.built.push(k); save(); ping(); bfb.innerHTML = '✓ ' + esc(C(k).yes); drawAll(); }
      else { ping(true); bfb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(C(want).hint) + '</span>'; var el = $('.nc-yd-card[data-k="' + k + '"]', g); if (el) { el.classList.add('no'); setTimeout(function () { el.classList.remove('no'); }, 600); } }
    }
    function drawBuild() {
      slots.innerHTML = order.map(function (k, i) { var on = i < S.built.length; return (i ? '<span class="nc-yd-ar' + (i < S.built.length ? ' on' : '') + '" aria-hidden="true">→</span>' : '') + '<span class="nc-yd-slot' + (on ? ' on' : '') + '">' + (on ? chip(C(S.built[i])) : '<i>' + (i + 1) + '</i>') + '</span>'; }).join('');
      deck.innerHTML = S.deck.filter(function (k) { return S.built.indexOf(k) < 0; }).map(function (k) { return '<button type="button" class="nc-yd-card" data-k="' + k + '">' + chip(C(k)) + '</button>'; }).join('');
      $$('.nc-yd-card', deck).forEach(function (b) {
        b.addEventListener('click', function (e) { if (b._dragged) { b._dragged = 0; return; } place(b.dataset.k); });
        var d0 = null;
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); d0 = { x: e.clientX, y: e.clientY, moved: false }; b.setPointerCapture(e.pointerId); });
        b.addEventListener('pointermove', function (e) { if (!d0) return; var dx = e.clientX - d0.x, dy = e.clientY - d0.y; if (Math.abs(dx) + Math.abs(dy) > 8) { d0.moved = true; b.classList.add('drag'); b.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; } });
        b.addEventListener('pointerup', function (e) {
          if (!d0) return; var moved = d0.moved; d0 = null; b.classList.remove('drag'); b.style.transform = '';
          if (!moved) return; b._dragged = 1;
          var r = slots.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 20 && e.clientY <= r.bottom + 20) place(b.dataset.k);
        });
        b.addEventListener('pointercancel', function () { d0 = null; b.classList.remove('drag'); b.style.transform = ''; });
      });
      var done = S.built.length >= order.length;
      if (done) bfb.innerHTML = '✅ ' + esc(Y.buildWin);
      g.querySelector('.nc-yd-unbuild').hidden = !S.built.length || !!S.sunDone;
      return done;
    }
    g.querySelector('.nc-yd-unbuild').addEventListener('click', function () { S.built = []; save(); bfb.innerHTML = ''; drawAll(); });
    // C. turn the sun off
    var sw = g.querySelector('.nc-yd-switch'), story = g.querySelector('.nc-yd-story'), sunOn = true, timer = null;
    function drawSun() {
      var picked = S.spred, P = Y.sunPredict;
      g.querySelector('.nc-yd-spred').innerHTML = '<div class="nc-q">' + esc(P.q) + '</div><div class="nc-opts nc-yd-sp">' + P.opts.map(function (o, i) { return '<button type="button" class="nc-opt' + (picked === i ? ' sel' : '') + '" data-i="' + i + '"' + (picked != null ? ' disabled' : '') + '>' + esc(o) + '</button>'; }).join('') + '</div>' +
        (picked != null ? '<p class="nc-jar-you">Your prediction is saved: <b>' + esc(P.opts[picked]) + '</b></p>' : '');
      $$('.nc-yd-sp .nc-opt', g).forEach(function (b) { b.addEventListener('click', function () { if (S.spred != null) return; S.spred = +b.dataset.i; save(); ping(); drawAll(); }); });
      sw.disabled = picked == null;
      sw.textContent = picked == null ? '☀️ The sun is ON (predict first)' : (sunOn ? '☀️ The sun is ON · tap to turn it off' : '🌑 The sun is OFF · tap to turn it back on');
      sw.setAttribute('aria-pressed', String(sunOn));
      slots.classList.toggle('nc-yd-dark', !sunOn);
    }
    function fadeTo(k) { $$('.nc-yd-slot', slots).forEach(function (s, i) { s.classList.toggle('gone', !sunOn && i <= k); }); }
    sw.addEventListener('click', function () {
      if (S.spred == null) return;
      clearTimeout(timer); sunOn = !sunOn; drawSun();
      if (!sunOn) {
        story.innerHTML = ''; var k = 0;
        (function next() {
          if (k >= Y.story.length) { if (!S.sunDone) { S.sunDone = 1; save(); ping(); } drawAll(); return; }
          fadeTo(k); story.insertAdjacentHTML('beforeend', '<li>' + esc(Y.story[k]) + '</li>'); k++;
          timer = setTimeout(next, RM ? 0 : 1100);
        })();
      } else { fadeTo(-1); story.innerHTML = '<li class="back">' + esc(Y.sunBack) + '</li>'; }
    });
    function drawAll() {
      var rwDone = drawRewind();
      g.querySelector('.nc-yd-b').hidden = !rwDone;
      if (rwDone && RW && store.rw && !store.rw.revealed && store.rw.saved) { store.rw.revealed = 1; save(); document.dispatchEvent(new Event('nc:rw')); }
      var built = drawBuild();
      g.querySelector('.nc-yd-s').hidden = !built;
      drawSun();
      if (!sunOn) fadeTo(Y.story.length - 1);
      if (S.sunDone && sunOn && !story.children.length) story.innerHTML = '<li class="back">' + esc(Y.sunBack) + '</li>';
      var done = rwDone && built && S.sunDone;
      g.querySelector('.nc-yd-cmp').hidden = !done; g.querySelector('.nc-yd-wow').hidden = !done;
      g.classList.toggle('nc-done', !!done);
      if (done) {
        var R = store.rw || {}, mi = R.meal, m = mi != null ? RW.meals[mi] : null;
        var rows = [
          [Y.rows[0], m && R.saved ? m.label + ': ' + (R.reach === 0 ? 'yes' : 'no') : '(not saved)', m ? m.label + ': yes' : 'Yes, every meal'],
          [Y.rows[1], m && R.saved && R.reach === 0 ? R.steps + (R.steps === 1 ? ' step' : ' steps') : '—', m ? m.chain.length + ' steps' : '2 or 3 steps'],
          [Y.rows[2], S.spred == null ? '—' : Y.sunPredict.opts[S.spred], Y.sunPredict.opts[Y.sunPredict.ans]]
        ];
        g.querySelector('.nc-yd-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>You predicted</span><span>The evidence</span></div>' + rows.map(function (r) { return '<div class="nc-mt-r"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span><span class="nc-mt-ev">' + esc(r[2]) + '</span></div>'; }).join('');
        if (!S.bound) { S.bound = 1; save(); bind({ rewound: 1, sun: S.spred, revealed: 1 }); note('🔬 Part 4 done. Read the twist below.'); }
      }
    }
    drawAll();
  }

  /* ═════════════ 18.02 modules: turn the arrow, trace Elton's page, flip and run, chain meets the pond, draw the arrows ═════════════ */
  var EXTRA_LINES = []; // modules add lines to Gathered Answers here (each returns [heading, text])

  /* ───────────── Warm-Up: Turn the arrow (a prediction on a real photo) ───────────── */
  function buildTurn() {
    var T = D.turn; if (!T) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var host = pred.closest('.response-q') || pred.parentNode;
    var card = host.closest('.activity-card') || host.parentNode;
    $$('.callout, .socratic-q', card).forEach(hide);
    store.tn = store.tn || {}; var S = store.tn;
    var A = T.a, B = T.b; // A = the eater on the left of the photo, B = the food on the right
    var g = mk('div', 'nc-g nc-tn');
    g.innerHTML = '<div class="nc-g-k">Warm-Up game</div><h4 class="nc-g-t nc-tn-title">' + esc(T.title) + '</h4><p class="nc-p">' + esc(T.intro) + '</p>' + job(T.job) +
      '<figure class="nc-tn-fig"><img src="' + esc(T.img) + '" alt="' + esc(T.alt) + '">' +
        '<span class="nc-tn-tag" style="left:' + A.x + '%;top:' + A.y + '%">' + esc(A.label) + '</span>' +
        '<span class="nc-tn-tag" style="left:' + B.x + '%;top:' + B.y + '%">' + esc(B.label) + '</span>' +
        '<button type="button" class="nc-tn-arrow" style="left:' + T.ax + '%;top:' + T.ay + '%" aria-label="The arrow. Drag it around, or tap it to turn it."><svg viewBox="0 0 120 40" aria-hidden="true"><path d="M6 20 H92" stroke="#fff" stroke-width="13" stroke-linecap="round"/><path d="M6 20 H92" stroke="#e8590c" stroke-width="7" stroke-linecap="round"/><path d="M84 4 L116 20 L84 36 Z" fill="#e8590c" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg></button>' +
      '</figure>' +
      '<div class="nc-tn-row"><button type="button" class="nc-btn nc-tn-turn">↻ Turn the arrow</button><span class="nc-tn-now" aria-live="polite"></span></div>' +
      '<p class="nc-credit">' + esc(T.credit) + '</p>' +
      '<div class="nc-tn-ask" hidden><div class="nc-q">' + esc(T.q) + '</div><div class="nc-opts nc-tn-opts">' + T.opts.map(function (o, i) { return '<button type="button" class="nc-opt" data-i="' + i + '">' + esc(o) + '</button>'; }).join('') + '</div>' +
        '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-tn-save" disabled>🔒 Save my prediction</button><button type="button" class="nc-cup-edit nc-tn-edit" hidden>✎ Change my prediction</button></div></div>' +
      '<div class="nc-bet-seal nc-tn-seal" hidden></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(T.reasonPrompt) + '</label>';
    before(host, g);
    pred.placeholder = T.placeholder;
    var arrow = g.querySelector('.nc-tn-arrow'), now = g.querySelector('.nc-tn-now'), ask = g.querySelector('.nc-tn-ask'), saveB = g.querySelector('.nc-tn-save'), editB = g.querySelector('.nc-tn-edit'), seal = g.querySelector('.nc-tn-seal'), turnB = g.querySelector('.nc-tn-turn');
    var ang = S.dir === 'a' ? 180 : S.dir === 'b' ? 0 : 90; // 0 points right (to B), 180 points left (to A), 90 = not chosen yet
    function dirText(d) { return d === 'a' ? T.toA : d === 'b' ? T.toB : ''; }
    function summary() { return dirText(S.dir) + (S.mean != null ? ' · ' + T.opts[S.mean] : ''); }
    PRED_LINE = function () { return ['--- WARM-UP: MY PREDICTION ---', 'My arrow: ' + (S.saved ? summary() : '(not saved yet)')]; };
    function setAng(a, anim) { ang = a; arrow.style.transition = anim && !RM ? 'transform .35s ease' : 'none'; arrow.style.transform = 'translate(-50%,-50%) rotate(' + a + 'deg)'; }
    function draw() {
      var saved = !!S.saved, locked = !!S.revealed;
      setAng(S.dir === 'a' ? 180 : S.dir === 'b' ? 0 : ang, true);
      now.innerHTML = S.dir ? '➜ ' + esc(dirText(S.dir)) : esc(T.notYet);
      arrow.disabled = saved; turnB.disabled = saved;
      turnB.textContent = saved ? '🔒 Arrow saved' : '↻ Turn the arrow';
      ask.hidden = !S.dir;
      $$('.nc-tn-opts .nc-opt', g).forEach(function (b) { b.classList.toggle('sel', +b.dataset.i === S.mean); b.disabled = saved; });
      saveB.disabled = !S.dir || S.mean == null; saveB.hidden = saved;
      editB.hidden = !saved || locked;
      seal.hidden = !saved;
      seal.textContent = !saved ? '' : (locked ? T.lockedNote : T.saved).replace('{p}', summary());
      g.classList.toggle('nc-done', saved);
      refresh();
    }
    function choose(d) { if (S.saved) return; S.dir = d; save(); ping(); draw(); }
    turnB.addEventListener('click', function () { choose(S.dir === 'b' ? 'a' : 'b'); });
    // drag the arrow around its middle; it settles on the nearer side when you let go
    var drag = null;
    arrow.addEventListener('pointerdown', function (e) { if (S.saved) return; e.preventDefault(); drag = { moved: false }; arrow.setPointerCapture(e.pointerId); arrow.classList.add('drag'); });
    arrow.addEventListener('pointermove', function (e) {
      if (!drag) return; var r = arrow.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var a = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI; if (Math.hypot(e.clientX - cx, e.clientY - cy) > 12) { drag.moved = true; setAng(a, false); }
    });
    function end() {
      if (!drag) return; var moved = drag.moved; drag = null; arrow.classList.remove('drag');
      if (!moved) { choose(S.dir === 'b' ? 'a' : 'b'); return; }
      var a = ((ang % 360) + 360) % 360; choose(a > 90 && a < 270 ? 'a' : 'b');
    }
    arrow.addEventListener('pointerup', end); arrow.addEventListener('pointercancel', end);
    arrow.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { e.preventDefault(); choose('a'); } if (e.key === 'ArrowRight') { e.preventDefault(); choose('b'); } });
    $$('.nc-tn-opts .nc-opt', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; S.mean = +b.dataset.i; save(); draw(); }); });
    saveB.addEventListener('click', function () { S.saved = 1; save(); ping(); bind({ prediction: { arrow: S.dir, meaning: S.mean } }); draw(); });
    editB.addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:tn', draw);
    draw();
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
  }

  /* ───────────── Part 1 game: trace a path on the real 1927 diagram ───────────── */
  function buildTrace() {
    var R = D.trace; if (!R) return;
    var src = $('.nc-src'); if (!src) throw new Error('trace needs the source page');
    store.tc = store.tc || {}; var S = store.tc; S.paths = S.paths || []; S.found = S.found || [];
    var g = mk('div', 'nc-g nc-tc');
    g.innerHTML = gameHead(R.kicker, R.title) + '<p class="nc-p">' + esc(R.intro) + '</p>' +
      '<div class="nc-tc-task" aria-live="polite"></div>' +
      '<div class="nc-tc-fig"><img src="' + esc(R.img) + '" alt="' + esc(R.alt) + '" width="' + R.w + '" height="' + R.h + '">' +
        '<svg class="nc-tc-svg" viewBox="0 0 ' + R.w + ' ' + R.h + '" aria-hidden="true"></svg>' +
        Object.keys(R.boxes).map(function (k) { var b = R.boxes[k]; return '<button type="button" class="nc-tc-box" data-k="' + k + '" style="left:' + (b[0] / R.w * 100).toFixed(2) + '%;top:' + (b[1] / R.h * 100).toFixed(2) + '%;width:' + (b[2] / R.w * 100).toFixed(2) + '%;height:' + (b[3] / R.h * 100).toFixed(2) + '%" aria-label="' + esc(R.names[k] || k) + '"></button>'; }).join('') +
      '</div>' +
      '<div class="nc-fb nc-tc-fb" aria-live="polite"></div>' +
      '<button type="button" class="nc-cup-edit nc-tc-reset">↺ Clear my paths and start again</button>' +
      '<div class="nc-wow nc-tc-wow" hidden><div class="nc-wow-k">Look closer</div><p class="nc-wow-nums">' + esc(R.wow) + '</p></div>' +
      '<p class="nc-credit">' + esc(R.credit) + '</p>';
    after(src, g);
    var svg = g.querySelector('.nc-tc-svg'), task = g.querySelector('.nc-tc-task'), fb = g.querySelector('.nc-tc-fb');
    var cur = S.cur || [];
    function ctr(k) { var b = R.boxes[k]; return [b[0] + b[2] / 2, b[1] + b[3] / 2]; }
    function step() { return S.paths.length < R.paths.length ? R.paths[S.paths.length] : null; }
    function line(ks, cls) { if (ks.length < 2) return ''; return '<polyline class="' + cls + '" points="' + ks.map(function (k) { return ctr(k).join(','); }).join(' ') + '"/>'; }
    function draw() {
      var P = step(), all = S.found.length >= R.find.need;
      svg.innerHTML = S.paths.map(function (p) { return line(p, 'nc-tc-done'); }).join('') + line(cur, 'nc-tc-now') +
        (P ? '' : S.found.map(function (k) { var a = ctr(k), b = ctr(R.find.to); return '<line class="nc-tc-in" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>'; }).join(''));
      var on = {}; S.paths.forEach(function (p) { p.forEach(function (k) { on[k] = 1; }); }); cur.forEach(function (k) { on[k] = 1; });
      $$('.nc-tc-box', g).forEach(function (b) { b.classList.toggle('on', !!on[b.dataset.k]); b.classList.toggle('got', S.found.indexOf(b.dataset.k) > -1 || (!P && b.dataset.k === R.find.to)); });
      if (P) task.innerHTML = '<b>Path ' + (S.paths.length + 1) + ' of ' + R.paths.length + ':</b> ' + esc(P.q) + (cur.length ? ' <span class="nc-tc-so">So far: ' + cur.map(function (k) { return esc(R.names[k]); }).join(' → ') + '</span>' : '');
      else if (!all) task.innerHTML = '<b>Last step:</b> ' + esc(R.find.q) + ' <span class="nc-tc-so">Found ' + S.found.length + ' of ' + R.find.need + '</span>';
      else task.innerHTML = '✅ ' + esc(R.find.win);
      g.querySelector('.nc-tc-wow').hidden = !all;
      g.classList.toggle('nc-done', all);
      if (all && !S.done) { S.done = 1; save(); ping(); }
    }
    $$('.nc-tc-box', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.k, P = step();
        if (P) {
          var want = P.path[cur.length];
          if (k === want) {
            cur.push(k); S.cur = cur; fb.innerHTML = '';
            if (cur.length === P.path.length) { S.paths.push(cur.slice()); cur = []; S.cur = []; ping(); fb.innerHTML = '✓ ' + esc(P.win); }
            save(); draw();
          } else if (cur.indexOf(k) < 0) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(cur.length ? P.hint : P.start) + '</span>'; b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 600); }
          return;
        }
        if (S.found.length >= R.find.need) return;
        if (R.find.ok.indexOf(k) > -1) { if (S.found.indexOf(k) < 0) { S.found.push(k); save(); ping(); fb.innerHTML = '✓ ' + esc(R.names[k]) + '. ' + esc(R.find.says[k] || ''); } }
        else { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(R.find.hint) + '</span>'; b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 600); }
        draw();
      });
    });
    g.querySelector('.nc-tc-reset').addEventListener('click', function () { S.paths = []; S.found = []; S.cur = []; cur = []; S.done = 0; save(); fb.innerHTML = ''; draw(); });
    draw();
  }

  /* ───────────── Part 2 game: flip the arrows, then run the energy ───────────── */
  function buildFlip() {
    var F = D.flip; if (!F) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.fl = store.fl || {}; var S = store.fl; if (!S.back) S.back = F.start.slice();
    var n = F.chain.length;
    var g = mk('div', 'nc-g nc-fl');
    g.innerHTML = gameHead(F.kicker, F.title) + '<p class="nc-p">' + esc(F.intro) + '</p>' + job(F.job) +
      '<div class="nc-fl-chain">' + F.chain.map(function (c, i) {
        return (i ? '<button type="button" class="nc-fl-ar" data-i="' + (i - 1) + '" aria-label="Arrow between ' + esc(F.chain[i - 1].name) + ' and ' + esc(c.name) + '. Tap to flip it."><span class="nc-fl-line"><i></i><i></i><i></i></span><span class="nc-fl-heat" aria-hidden="true">heat</span></button>' : '') +
          '<span class="nc-fl-c">' + chip(c) + '</span>';
      }).join('') + '</div>' +
      '<div class="nc-fl-ctl"><button type="button" class="nc-btn nc-fl-run">▶ Run the energy</button><button type="button" class="nc-cup-edit nc-fl-mix">↺ Mix up the arrows</button></div>' +
      '<ol class="nc-fl-says" aria-live="polite"></ol>' +
      '<div class="nc-fl-win" hidden></div>' +
      '<p class="nc-credit">' + esc(F.credit) + '</p>';
    var socr = body.querySelector('.socratic-q'); if (socr) before(socr, g); else body.appendChild(g);
    var says = g.querySelector('.nc-fl-says'), runB = g.querySelector('.nc-fl-run'), win = g.querySelector('.nc-fl-win'), timer = null, running = false;
    function drawArrows() {
      $$('.nc-fl-ar', g).forEach(function (b) { var i = +b.dataset.i; b.classList.toggle('back', !!S.back[i]); b.classList.remove('run', 'ok', 'bad'); b.disabled = running; });
      runB.disabled = running; runB.textContent = running ? '⚡ Running…' : '▶ Run the energy';
    }
    function drawWin() {
      var ok = S.won && S.back.every(function (x) { return !x; });
      win.hidden = !ok; win.innerHTML = ok ? '✅ ' + esc(F.win) : '';
      g.classList.toggle('nc-done', !!ok);
      $$('.nc-fl-ar', g).forEach(function (b) { b.classList.toggle('ok', !!ok); });
    }
    function sentence(i) { var a = F.chain[i].the, b = F.chain[i + 1].the; return S.back[i] ? F.no[i].replace('{a}', b).replace('{b}', a) : F.yes[i]; }
    function run() {
      if (running) return; running = true; clearTimeout(timer); says.innerHTML = ''; win.hidden = true; drawArrows();
      var i = 0, bad = 0;
      (function next() {
        if (i >= n - 1) {
          running = false; drawArrows();
          if (!bad) { if (!S.won) { S.won = 1; save(); } ping(); }
          else { ping(true); says.insertAdjacentHTML('beforeend', '<li class="nc-fl-tip">🤔 ' + esc(F.tryAgain.replace('{n}', bad)) + '</li>'); }
          drawWin(); return;
        }
        var b = $('.nc-fl-ar[data-i="' + i + '"]', g), back = !!S.back[i]; if (back) bad++;
        b.classList.add('run', back ? 'bad' : 'ok');
        says.insertAdjacentHTML('beforeend', '<li class="' + (back ? 'nc-fl-no' : 'nc-fl-yes') + '">' + (back ? '✗ ' : '✓ ') + esc(sentence(i)) + '</li>');
        i++; timer = setTimeout(next, RM ? 0 : 1100);
      })();
    }
    $$('.nc-fl-ar', g).forEach(function (b) { b.addEventListener('click', function () { if (running) return; var i = +b.dataset.i; S.back[i] = S.back[i] ? 0 : 1; S.won = S.won && S.back.every(function (x) { return !x; }) ? 1 : 0; save(); says.innerHTML = ''; drawArrows(); drawWin(); }); });
    runB.addEventListener('click', run);
    g.querySelector('.nc-fl-mix').addEventListener('click', function () { if (running) return; S.back = F.start.slice(); S.won = 0; save(); says.innerHTML = ''; drawArrows(); drawWin(); });
    drawArrows(); drawWin();
  }

  /* ───────────── Part 3 game: the chain meets the pond (it has to become a web) ───────────── */
  function buildPond() {
    var P = D.pond; if (!P) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.pd = store.pd || {}; var S = store.pd; S.found = S.found || [];
    var N = P.nodes;
    var g = mk('div', 'nc-g nc-pd');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' +
      '<div class="nc-pd-start"><span class="nc-pd-sl">' + esc(P.startLabel) + '</span>' + P.chain.map(function (k, i) { return (i ? '<span class="nc-yd-ar on" aria-hidden="true">→</span>' : '') + chip(N[k]); }).join('') + '</div>' +
      job(P.job) +
      '<div class="nc-pd-grid"><figure class="nc-pd-fig"><img src="' + esc(P.img) + '" alt="' + esc(P.alt) + '">' +
        P.spots.map(function (s, i) { return '<button type="button" class="nc-pd-spot" data-i="' + i + '" style="left:' + s.x + '%;top:' + s.y + '%" aria-label="Look closer: ' + esc(s.where) + '">🔎</button>'; }).join('') +
        '</figure>' +
        '<div class="nc-pd-lens" aria-live="polite"><div class="nc-pd-lens-k">Look closer</div><p class="nc-p">' + esc(P.lensHint) + '</p></div></div>' +
      '<div class="nc-pd-count"></div>' +
      '<div class="nc-pd-web"><svg class="nc-pd-svg" aria-hidden="true"></svg>' +
        Object.keys(N).map(function (k) { var o = N[k]; return '<span class="nc-pd-node" data-k="' + k + '" style="left:' + o.pos[0] + '%;top:' + o.pos[1] + '%">' + chip(o) + '</span>'; }).join('') + '</div>' +
      '<div class="nc-pd-key">' + esc(P.key) + '</div>' +
      '<div class="nc-fb nc-pd-fb" aria-live="polite"></div>' +
      '<button type="button" class="nc-cup-edit nc-pd-reset">↺ Hide them all and look again</button>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>';
    var kc = body.querySelector('.key-concept'); if (kc) after(kc, g); else body.appendChild(g);
    var web = g.querySelector('.nc-pd-web'), svg = g.querySelector('.nc-pd-svg'), lens = g.querySelector('.nc-pd-lens'), fb = g.querySelector('.nc-pd-fb');
    function shown(k) { return P.chain.indexOf(k) > -1 || P.spots.some(function (s, i) { return s.node === k && S.found.indexOf(i) > -1; }); }
    function place() { var narrow = web.clientWidth && web.clientWidth < 440; web.classList.toggle('nc-pd-tall', !!narrow); $$('.nc-pd-node', web).forEach(function (el) { var q = N[el.dataset.k].pos; el.style.left = (narrow ? q[1] : q[0]) + '%'; el.style.top = (narrow ? q[0] : q[1]) + '%'; }); }
    function lines() {
      place();
      var r = web.getBoundingClientRect(); if (!r.width) return;
      svg.setAttribute('viewBox', '0 0 ' + r.width + ' ' + r.height); svg.setAttribute('width', r.width); svg.setAttribute('height', r.height);
      var out = '<defs><marker id="nc-pd-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#e8590c"/></marker><marker id="nc-pd-head2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#8d6e63"/></marker></defs>';
      P.edges.forEach(function (e) {
        if (!shown(e[0]) || !shown(e[1])) return;
        var a = $('.nc-pd-node[data-k="' + e[0] + '"] img', web), b = $('.nc-pd-node[data-k="' + e[1] + '"] img', web); if (!a || !b) return;
        var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        var x1 = ra.left + ra.width / 2 - r.left, y1 = ra.top + ra.height / 2 - r.top, x2 = rb.left + rb.width / 2 - r.left, y2 = rb.top + rb.height / 2 - r.top;
        var d = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / d, uy = (y2 - y1) / d, rr = ra.width / 2 + 3, rr2 = rb.width / 2 + 5;
        var dead = e[2] === 'dead';
        out += '<line x1="' + (x1 + ux * rr).toFixed(1) + '" y1="' + (y1 + uy * rr).toFixed(1) + '" x2="' + (x2 - ux * rr2).toFixed(1) + '" y2="' + (y2 - uy * rr2).toFixed(1) + '" class="' + (dead ? 'nc-pd-dead' : 'nc-pd-e') + '" marker-end="url(#' + (dead ? 'nc-pd-head2' : 'nc-pd-head') + ')"/>';
      });
      svg.innerHTML = out;
    }
    function show(i) {
      var s = P.spots[i], o = N[s.node];
      lens.innerHTML = '<div class="nc-pd-lens-k">Look closer · ' + esc(s.where) + '</div><div class="nc-pd-lens-b"><img src="' + esc(o.img) + '" alt="' + esc(o.alt) + '"><div><b>' + esc(o.name) + '</b><p>' + esc(s.text) + '</p></div></div>';
    }
    function draw() {
      $$('.nc-pd-node', web).forEach(function (el) { var k = el.dataset.k, on = shown(k); el.classList.toggle('on', on); el.classList.toggle('chain', P.chain.indexOf(k) > -1); });
      $$('.nc-pd-spot', g).forEach(function (b) { b.classList.toggle('got', S.found.indexOf(+b.dataset.i) > -1); });
      var n = S.found.length, all = n >= P.spots.length;
      g.querySelector('.nc-pd-count').innerHTML = '<b>' + n + ' of ' + P.spots.length + '</b> hidden living things found';
      if (all) fb.innerHTML = '✅ ' + esc(P.win);
      else if (n >= P.webAt) fb.innerHTML = '🕸️ ' + esc(P.webNote);
      g.classList.toggle('nc-done', all);
      if (all && !S.done) { S.done = 1; save(); ping(); }
      lines();
    }
    $$('.nc-pd-spot', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.dataset.i; show(i);
        if (S.found.indexOf(i) < 0) { S.found.push(i); save(); ping(); var el = $('.nc-pd-node[data-k="' + P.spots[i].node + '"]', web); if (el && !RM) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } }
        draw();
      });
    });
    g.querySelector('.nc-pd-reset').addEventListener('click', function () { S.found = []; S.done = 0; save(); fb.innerHTML = ''; lens.innerHTML = '<div class="nc-pd-lens-k">Look closer</div><p class="nc-p">' + esc(P.lensHint) + '</p>'; draw(); });
    window.addEventListener('resize', lines);
    $$('img', web).forEach(function (im) { if (!im.complete) im.addEventListener('load', lines); });
    document.addEventListener('nc:tab', function () { setTimeout(lines, 50); });
    var mo = window.ResizeObserver ? new ResizeObserver(lines) : null; if (mo) mo.observe(web);
    draw();
  }

  /* ───────────── Part 4: draw the arrows (build your own model), then compare and the twist ───────────── */
  function buildDraw() {
    var W = D.draw; if (!W) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    var sec = mk('div', 'nc-part4');
    sec.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">✏️</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(W.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(W.intro) + '</p><div class="nc-g nc-dw"></div></div></div>';
    act.appendChild(sec);
    var g = sec.querySelector('.nc-dw');
    store.dw = store.dw || {}; var S = store.dw; S.edges = S.edges || [];
    g.innerHTML = gameHead(W.kicker, W.title) +
      '<div class="nc-q">' + esc(W.pickQ) + '</div><div class="nc-dw-places">' + W.places.map(function (p, i) { return '<button type="button" class="nc-opt nc-dw-pl" data-i="' + i + '">' + p.icon + ' ' + esc(p.label) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-dw-work" hidden>' + job(W.job) +
        '<p class="nc-dw-clue"></p>' +
        '<div class="nc-dw-board"><svg class="nc-dw-svg" aria-hidden="true"></svg></div>' +
        '<div class="nc-fb nc-dw-fb" aria-live="polite"></div>' +
        '<div class="nc-dw-ctl"><button type="button" class="nc-cup-edit nc-dw-undo">↶ Erase my last arrow</button><button type="button" class="nc-cup-edit nc-dw-clear">↺ Erase all my arrows</button><button type="button" class="nc-cup-edit nc-dw-other">🗺️ Pick a different place</button></div>' +
        '<h5 class="nc-dw-th">' + esc(W.tableTitle) + '</h5><div class="nc-dw-table"></div>' +
      '</div>' +
      '<div class="nc-reveal nc-dw-cmp" hidden><h5>' + esc(W.compareTitle) + '</h5><div class="nc-mt-rows nc-dw-rows"></div></div>' +
      '<div class="nc-wow nc-dw-wow" hidden><div class="nc-wow-k">The twist</div><blockquote class="nc-wow-q">“' + esc(W.twist.quote) + '”</blockquote>' +
        '<figure class="nc-dw-cyc"><img src="' + esc(W.twist.img) + '" alt="' + esc(W.twist.alt) + '"><figcaption>' + esc(W.twist.cap) + '</figcaption></figure>' +
        '<p class="nc-wow-nums">' + esc(W.twist.line) + '</p><p class="nc-wow-chain">' + esc(W.twist.chain) + '</p></div>';
    putKeeper('k-part4', g.querySelector('.nc-g-t'), 'after');
    var board = g.querySelector('.nc-dw-board'), svg = g.querySelector('.nc-dw-svg'), fb = g.querySelector('.nc-dw-fb'), work = g.querySelector('.nc-dw-work');
    function PL() { return S.place != null ? W.places[S.place] : null; }
    function has(a, b) { return S.edges.some(function (e) { return e[0] === a && e[1] === b; }); }
    function eats(p, a, b) { return p.eats.some(function (e) { return e[0] === a && e[1] === b; }); }
    function coreDone(p) { for (var i = 0; i < p.core.length - 1; i++) if (!has(p.core[i], p.core[i + 1])) return false; return true; }
    function into(k) { return S.edges.some(function (e) { return e[1] === k; }); }
    function allDone(p) { return coreDone(p) && into(p.extra) && into(p.decomposer); }
    function visible(p) { return coreDone(p) ? p.core.concat([p.extra, p.decomposer]) : p.core; }
    var pick = null;
    function center(k) { var el = $('.nc-dw-card[data-k="' + k + '"] img', board), r = board.getBoundingClientRect(); if (!el) return null; var q = el.getBoundingClientRect(); return [q.left + q.width / 2 - r.left, q.top + q.height / 2 - r.top, q.width / 2]; }
    function lines(temp) {
      var r = board.getBoundingClientRect(); if (!r.width) return;
      svg.setAttribute('viewBox', '0 0 ' + r.width + ' ' + r.height); svg.setAttribute('width', r.width); svg.setAttribute('height', r.height);
      var out = '<defs><marker id="nc-dw-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#1a6b35"/></marker><marker id="nc-dw-head3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#8d6e63"/></marker><marker id="nc-dw-head2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#e8590c"/></marker></defs>';
      S.edges.forEach(function (e) {
        var a = center(e[0]), b = center(e[1]); if (!a || !b) return;
        var d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d;
        var x1 = a[0] + ux * (a[2] + 3), y1 = a[1] + uy * (a[2] + 3), x2 = b[0] - ux * (b[2] + 6), y2 = b[1] - uy * (b[2] + 6);
        var dead = e[1] === PL().decomposer;
        out += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" class="' + (dead ? 'nc-dw-dead' : 'nc-dw-e') + '" marker-end="url(#' + (dead ? 'nc-dw-head3' : 'nc-dw-head') + ')"/>' +
          '<text x="' + ((x1 + x2) / 2).toFixed(1) + '" y="' + ((y1 + y2) / 2 - 5).toFixed(1) + '" class="nc-dw-lab" text-anchor="middle">' + (dead ? 'when it dies' : 'energy') + '</text>';
      });
      if (temp) out += '<line x1="' + temp[0] + '" y1="' + temp[1] + '" x2="' + temp[2] + '" y2="' + temp[3] + '" class="nc-dw-temp" marker-end="url(#nc-dw-head2)"/>';
      svg.innerHTML = out;
    }
    function attempt(a, b) {
      var p = PL(); if (!p || a === b) return;
      var A = p.cards[a], B = p.cards[b];
      if (has(a, b)) { fb.innerHTML = 'That arrow is already there.'; return; }
      if (eats(p, a, b)) {
        S.edges.push([a, b]); save(); ping();
        fb.innerHTML = '✓ ' + esc((b === p.decomposer ? W.okDead : W.ok).replace('{a}', A.the).replace('{b}', B.the));
        if (coreDone(p) && !S.extraShown) { S.extraShown = 1; save(); fb.innerHTML += ' ' + esc(W.addMore); }
      } else if (eats(p, b, a)) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(W.backward.split('{a}').join(A.the).split('{b}').join(B.the)) + '</span>'; }
      else { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(W.noLink.replace('{a}', A.the).replace('{b}', B.the)) + '</span>'; }
      drawAll();
    }
    function posOf(p) { return p.pos2 && board.clientWidth && board.clientWidth < 440 ? p.pos2 : p.pos; }
    function layout() { var p = PL(); if (!p) return; var P = posOf(p); $$('.nc-dw-card', board).forEach(function (e) { var q = P[e.dataset.k]; if (q) { e.style.left = q[0] + '%'; e.style.top = q[1] + '%'; } }); }
    function cardEl(k, p) {
      var c = p.cards[k], pos = posOf(p)[k];
      var el = mk('button', 'nc-dw-card' + (k === p.extra || k === p.decomposer ? ' extra' : ''), chip(c));
      el.type = 'button'; el.dataset.k = k; el.style.left = pos[0] + '%'; el.style.top = pos[1] + '%';
      el.setAttribute('aria-label', c.name + '. Tap it, then tap the living thing its energy goes to. Or draw an arrow from it.');
      var d0 = null;
      el.addEventListener('pointerdown', function (e) { e.preventDefault(); var r = board.getBoundingClientRect(), c0 = center(k); d0 = { moved: false, x: e.clientX, y: e.clientY, c: c0, r: r }; el.setPointerCapture(e.pointerId); });
      el.addEventListener('pointermove', function (e) { if (!d0) return; if (Math.abs(e.clientX - d0.x) + Math.abs(e.clientY - d0.y) > 10) { d0.moved = true; board.classList.add('drawing'); lines([d0.c[0], d0.c[1], e.clientX - d0.r.left, e.clientY - d0.r.top]); } });
      el.addEventListener('pointerup', function (e) {
        if (!d0) return; var moved = d0.moved; d0 = null; board.classList.remove('drawing');
        if (!moved) { // tap mode: first tap picks the food, second tap picks the eater
          if (pick === null) { pick = k; fb.innerHTML = esc(W.tapNext.replace('{a}', p.cards[k].the)); }
          else if (pick === k) { pick = null; fb.innerHTML = ''; }
          else { var a = pick; pick = null; attempt(a, k); }
          drawAll(); return;
        }
        var hit = null; $$('.nc-dw-card', board).forEach(function (o) { var q = o.getBoundingClientRect(); if (e.clientX >= q.left - 6 && e.clientX <= q.right + 6 && e.clientY >= q.top - 6 && e.clientY <= q.bottom + 6) hit = o.dataset.k; });
        lines(); if (hit && hit !== k) attempt(k, hit); else fb.innerHTML = esc(W.dropHint);
      });
      el.addEventListener('pointercancel', function () { d0 = null; board.classList.remove('drawing'); lines(); });
      return el;
    }
    function table(p) {
      var ks = visible(p);
      return '<div class="nc-dw-tr nc-dw-trh"><span>Box</span><span>Producer or consumer?</span><span>Gets its energy from</span><span>Arrow points to</span></div>' + ks.map(function (k) {
        var c = p.cards[k], from = S.edges.filter(function (e) { return e[1] === k; }).map(function (e) { return p.cards[e[0]].name; }), to = S.edges.filter(function (e) { return e[0] === k; }).map(function (e) { return p.cards[e[1]].name; });
        return '<div class="nc-dw-tr"><b>' + esc(c.name) + '</b><span>' + esc(c.role) + '</span><span>' + (from.length ? esc(from.join(', ')) : (k === p.core[0] ? '—' : '…')) + '</span><span>' + (to.length ? esc(to.join(', ')) : '…') + '</span></div>';
      }).join('');
    }
    function chainText(p) { var s = p.core.map(function (k) { return p.cards[k].name; }).join(' → '); var ex = S.edges.filter(function (e) { return e[1] === p.extra; })[0]; if (ex) s += '; also ' + p.cards[ex[0]].name + ' → ' + p.cards[p.extra].name; var dc = S.edges.filter(function (e) { return e[1] === p.decomposer; })[0]; if (dc) s += '; when it dies, ' + p.cards[dc[0]].name + ' → ' + p.cards[p.decomposer].name; return s; }
    EXTRA_LINES.push(function () { var p = PL(); return ['--- PART 4: MY FOOD CHAIN MODEL ---', p && S.edges.length ? p.label + ': ' + chainText(p) : '(not drawn yet)']; });
    function savedChip() {
      var np = $('.nc-np-head'); if (!np) return; var p = PL(), el = $('.nc-dw-saved', np);
      if (!S.bound || !p) { if (el) el.remove(); return; }
      if (!el) { el = mk('div', 'nc-dw-saved'); np.appendChild(el); }
      el.innerHTML = '<span>📓 ' + esc(W.savedLabel) + '</span> ' + p.core.map(function (k) { return chip(p.cards[k]); }).join('<span class="nc-yd-ar on" aria-hidden="true">→</span>');
    }
    function drawAll() {
      var p = PL();
      $$('.nc-dw-pl', g).forEach(function (b) { b.classList.toggle('sel', +b.dataset.i === S.place); });
      work.hidden = !p; if (!p) return;
      g.querySelector('.nc-dw-clue').textContent = p.clue;
      var vis = visible(p);
      if (board.dataset.place !== String(S.place) || board.querySelectorAll('.nc-dw-card').length !== vis.length) {
        $$('.nc-dw-card', board).forEach(function (e) { e.remove(); });
        vis.forEach(function (k) { board.appendChild(cardEl(k, p)); });
        board.dataset.place = String(S.place);
      }
      $$('.nc-dw-card', board).forEach(function (e) { e.classList.toggle('pick', e.dataset.k === pick); e.classList.toggle('linked', S.edges.some(function (x) { return x[0] === e.dataset.k || x[1] === e.dataset.k; })); });
      g.querySelector('.nc-dw-undo').hidden = !S.edges.length || !!S.bound;
      g.querySelector('.nc-dw-clear').hidden = !S.edges.length || !!S.bound;
      g.querySelector('.nc-dw-other').hidden = !!S.bound;
      g.querySelector('.nc-dw-table').innerHTML = table(p);
      layout(); lines();
      var done = allDone(p);
      g.querySelector('.nc-dw-cmp').hidden = !done; g.querySelector('.nc-dw-wow').hidden = !done;
      g.classList.toggle('nc-done', done);
      if (done) {
        fb.innerHTML = '✅ ' + esc(W.win);
        var T = D.turn, tn = store.tn || {};
        var rows = [
          [W.rows[0], tn.saved ? (tn.dir === 'a' ? T.toA : T.toB) : '(not saved)', T.toA + ' (' + W.evArrow + ')'],
          [W.rows[1], tn.saved && tn.mean != null ? T.opts[tn.mean] : '(not saved)', W.evMean]
        ];
        g.querySelector('.nc-dw-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>You predicted</span><span>The evidence</span></div>' + rows.map(function (r) { return '<div class="nc-mt-r"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span><span class="nc-mt-ev">' + esc(r[2]) + '</span></div>'; }).join('');
        if (!S.bound) { S.bound = 1; save(); bind({ model: { place: p.k, chain: chainText(p) } }); if (tn.saved && !tn.revealed) { tn.revealed = 1; store.tn = tn; save(); document.dispatchEvent(new Event('nc:tn')); } note('✏️ Part 4 done. Your model is saved on page ' + D.page + '. Read the twist below.'); }
      }
      savedChip(); refresh();
    }
    $$('.nc-dw-pl', g).forEach(function (b) { b.addEventListener('click', function () { if (S.bound) return; var i = +b.dataset.i; if (i !== S.place) { S.place = i; S.edges = []; S.extraShown = 0; pick = null; fb.innerHTML = ''; save(); } drawAll(); }); });
    g.querySelector('.nc-dw-undo').addEventListener('click', function () { S.edges.pop(); if (!coreDone(PL())) S.extraShown = 0; save(); fb.innerHTML = ''; drawAll(); });
    g.querySelector('.nc-dw-clear').addEventListener('click', function () { S.edges = []; S.extraShown = 0; pick = null; save(); fb.innerHTML = ''; drawAll(); });
    g.querySelector('.nc-dw-other').addEventListener('click', function () { S.place = null; S.edges = []; S.extraShown = 0; pick = null; save(); fb.innerHTML = ''; drawAll(); try { g.scrollIntoView({ block: 'start', behavior: RM ? 'auto' : 'smooth' }); } catch (e) {} });
    window.addEventListener('resize', function () { layout(); lines(); });
    var mo = window.ResizeObserver ? new ResizeObserver(function () { layout(); lines(); }) : null; if (mo) mo.observe(board);
    setTimeout(savedChip, 0);
    drawAll();
  }

  /* ───────────── 19.01 Warm-Up: Pin the heart on a real chest X-ray (a prediction) ───────────── */
  function inHeart(H, x, y) { var dx = (x - H.cx) / H.rx, dy = (y - H.cy) / H.ry; return dx * dx + dy * dy <= 1; }
  function pinZone(P, x, y) {
    var H = P.heart;
    if (inHeart(H, x, y)) return 'on';
    if (x < P.mid) return 'right';
    if (y < H.cy - H.ry) return 'high';
    if (y > H.cy + H.ry) return 'low';
    return 'left';
  }
  function buildPin() {
    var P = D.pin; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var host = pred.closest('.response-q') || pred.parentNode;
    var card = host.closest('.activity-card') || host.parentNode;
    $$('.callout, .socratic-q', card).forEach(hide);
    store.pn = store.pn || {}; var S = store.pn;
    var g = mk('div', 'nc-g nc-pn');
    g.innerHTML = '<div class="nc-g-k">Warm-Up game</div><h4 class="nc-g-t">' + esc(P.title) + '</h4><p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-pn-fig" role="group" aria-label="' + esc(P.alt) + '"><img src="' + esc(P.img) + '" alt="' + esc(P.alt) + '" draggable="false">' +
        '<span class="nc-pn-side nc-pn-r">' + esc(P.rightLabel) + '</span><span class="nc-pn-side nc-pn-l">' + esc(P.leftLabel) + '</span>' +
        '<span class="nc-pn-real" hidden></span>' +
        '<span class="nc-pn-pin" hidden aria-hidden="true">📍</span>' +
      '</div>' +
      '<div class="nc-pn-row"><span class="nc-pn-now" aria-live="polite"></span></div>' +
      '<div class="nc-pn-keys" hidden><span>Nudge your pin:</span><button type="button" class="nc-cup-edit" data-d="-1,0" aria-label="Move the pin left">◀</button><button type="button" class="nc-cup-edit" data-d="1,0" aria-label="Move the pin right">▶</button><button type="button" class="nc-cup-edit" data-d="0,-1" aria-label="Move the pin up">▲</button><button type="button" class="nc-cup-edit" data-d="0,1" aria-label="Move the pin down">▼</button></div>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-pn-save" disabled>🔒 Save my pin</button><button type="button" class="nc-cup-edit nc-pn-edit" hidden>✎ Move my pin</button></div>' +
      '<div class="nc-bet-seal nc-pn-seal" hidden></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    before(host, g);
    pred.placeholder = P.placeholder;
    var fig = g.querySelector('.nc-pn-fig'), pin = g.querySelector('.nc-pn-pin'), now = g.querySelector('.nc-pn-now'), saveB = g.querySelector('.nc-pn-save'), editB = g.querySelector('.nc-pn-edit'), seal = g.querySelector('.nc-pn-seal'), real = g.querySelector('.nc-pn-real'), keys = g.querySelector('.nc-pn-keys');
    var H = P.heart;
    real.style.left = ((H.cx - H.rx) * 100) + '%'; real.style.top = ((H.cy - H.ry) * 100) + '%'; real.style.width = (H.rx * 200) + '%'; real.style.height = (H.ry * 200) + '%';
    function where() { return S.x == null ? '' : P.zones[pinZone(P, S.x, S.y)]; }
    PRED_LINE = function () { return ['--- WARM-UP: MY PREDICTION ---', 'My heart pin: ' + (S.saved ? P.zones[pinZone(P, S.x, S.y)] : '(not saved yet)')]; };
    function draw() {
      var saved = !!S.saved, locked = !!S.revealed;
      pin.hidden = S.x == null;
      if (S.x != null) { pin.style.left = (S.x * 100) + '%'; pin.style.top = (S.y * 100) + '%'; }
      now.textContent = S.x == null ? P.notYet : (saved ? '' : P.placed);
      keys.hidden = S.x == null || saved;
      fig.classList.toggle('locked', saved);
      saveB.disabled = S.x == null; saveB.hidden = saved;
      editB.hidden = !saved || locked;
      real.hidden = !locked;
      seal.hidden = !saved;
      seal.textContent = !saved ? '' : (locked ? P.lockedNote.replace('{w}', where()) : P.saved);
      g.classList.toggle('nc-done', saved);
      refresh();
    }
    function place(x, y) { if (S.saved) return; S.x = clamp(x, 0.02, 0.98); S.y = clamp(y, 0.04, 0.96); save(); draw(); }
    var dragging = false;
    function fromEvent(e) { var r = fig.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
    fig.addEventListener('pointerdown', function (e) { if (S.saved) return; e.preventDefault(); dragging = true; try { fig.setPointerCapture(e.pointerId); } catch (x) {} var p = fromEvent(e); place(p[0], p[1]); });
    fig.addEventListener('pointermove', function (e) { if (!dragging) return; var p = fromEvent(e); place(p[0], p[1]); });
    function up() { if (dragging) { dragging = false; ping(); } }
    fig.addEventListener('pointerup', up); fig.addEventListener('pointercancel', up);
    $$('.nc-pn-keys button', g).forEach(function (b) { b.addEventListener('click', function () { var d = b.dataset.d.split(','); place(S.x + 0.03 * d[0], S.y + 0.03 * d[1]); }); });
    saveB.addEventListener('click', function () { if (S.x == null) return; S.saved = 1; save(); ping(); bind({ prediction: { pin: [Math.round(S.x * 100), Math.round(S.y * 100)] } }); draw(); });
    editB.addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:pn', draw);
    draw();
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
  }

  /* ───────────── 19.01 Part 1 game: slide the vein on Harvey's 1628 Figure 2 ───────────── */
  function buildVein() {
    var V = D.vein; if (!V) return;
    var src = $('.nc-src'); if (!src) throw new Error('vein needs the source page');
    store.vn = store.vn || {}; var S = store.vn;
    var pts = V.path, n = pts.length, W = V.w, Hh = V.h;
    // cumulative length along the vein (image units), and where the valve and thumb sit on it
    var cum = [0]; for (var i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var L = cum[n - 1];
    function at(s) { s = clamp(s, 0, L); for (var i = 1; i < n; i++) if (cum[i] >= s) { var t = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)]; } return pts[n - 1]; }
    function proj(x, y) { var best = 1e9, bs = 0; for (var i = 1; i < n; i++) { var ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0], by = pts[i][1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, t = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1), px = ax + t * dx, py = ay + t * dy, d = Math.hypot(x - px, y - py); if (d < best) { best = d; bs = cum[i - 1] + t * (cum[i] - cum[i - 1]); } } return [bs, best]; }
    var sValve = proj(V.valve[0], V.valve[1])[0], sThumb = proj(V.thumb[0], V.thumb[1])[0];
    function sub(a, b) { var out = [at(a)]; for (var i = 0; i < n; i++) if (cum[i] > a && cum[i] < b) out.push(pts[i]); out.push(at(b)); return out.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
    var g = mk('div', 'nc-g nc-vn');
    g.innerHTML = gameHead(V.kicker, V.title) + '<p class="nc-p">' + esc(V.intro) + '</p>' +
      '<div class="nc-vn-task" aria-live="polite"></div>' +
      '<div class="nc-vn-stage"><div class="nc-vn-fig"><img src="' + esc(V.img) + '" alt="' + esc(V.alt) + '" width="' + W + '" height="' + Hh + '" draggable="false">' +
        '<svg class="nc-vn-svg" viewBox="0 0 ' + W + ' ' + Hh + '" aria-hidden="true"></svg>' +
        '<span class="nc-vn-lab nc-vn-hand" style="top:3%">' + esc(V.handLabel) + '</span><span class="nc-vn-lab nc-vn-heart" style="bottom:3%">' + esc(V.heartLabel) + '</span>' +
      '</div>' +
      '<div class="nc-vn-side"><div class="nc-vn-btns">' +
        '<button type="button" class="nc-btn nc-vn-down">' + esc(V.btnDown) + '</button>' +
        '<button type="button" class="nc-btn nc-vn-lift" hidden>' + esc(V.btnLift) + '</button>' +
        '<button type="button" class="nc-btn nc-vn-up">' + esc(V.btnUp) + '</button>' +
      '</div><div class="nc-fb nc-vn-fb" aria-live="polite"></div></div></div>' +
      '<div class="nc-vn-ask" hidden><div class="nc-q">' + esc(V.ask) + '</div><div class="nc-opts">' + V.opts.map(function (o, i) { return '<button type="button" class="nc-opt" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-vn-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-vn-reset">↺ Let the blood back in and start again</button>' +
      '<details class="nc-why"><summary>' + esc(V.tryTitle) + '</summary><p class="nc-p">' + esc(V.tryText) + '</p></details>' +
      '<p class="nc-credit">' + esc(V.credit) + '</p>';
    after(src, g);
    var svg = g.querySelector('.nc-vn-svg'), task = g.querySelector('.nc-vn-task'), fb = g.querySelector('.nc-vn-fb'), afb = g.querySelector('.nc-vn-afb');
    var bDown = g.querySelector('.nc-vn-down'), bLift = g.querySelector('.nc-vn-lift'), bUp = g.querySelector('.nc-vn-up');
    // live state: e0..e1 = the empty stretch of vein; bulge = how swollen the knot is (0..1); finger = where the sliding finger is
    var live = { e0: 0, e1: 0, bulge: 0, finger: null };
    function steps() { return (S.down ? 1 : 0) + (S.lift ? 1 : 0) + (S.up ? 1 : 0); }
    function render() {
      var out = '<polyline class="nc-vn-blood" points="' + sub(0, L) + '"/>';
      if (live.e1 > live.e0 + 1) out += '<polyline class="nc-vn-empty" points="' + sub(live.e0, live.e1) + '"/>';
      var vp = at(sValve), r = 9 + live.bulge * 9;
      out += '<circle class="nc-vn-valve' + (live.bulge > 0.05 ? ' swell' : '') + '" cx="' + vp[0] + '" cy="' + vp[1] + '" r="' + r.toFixed(1) + '"/>';
      out += '<text class="nc-vn-vt" x="' + (vp[0] + 22) + '" y="' + (vp[1] + 5) + '">valve</text>';
      var tp = at(sThumb); out += '<g class="nc-vn-thumb' + (S.thumbOn ? ' on' : '') + '"><circle cx="' + tp[0] + '" cy="' + tp[1] + '" r="15"/><text x="' + (tp[0] - 24) + '" y="' + (tp[1] + 5) + '" text-anchor="end">' + (S.thumbOn ? 'thumb pressing' : 'thumb spot') + '</text></g>';
      if (live.finger != null) { var fp = at(live.finger); out += '<circle class="nc-vn-finger" cx="' + fp[0] + '" cy="' + fp[1] + '" r="17"/>'; }
      svg.innerHTML = out;
    }
    function settle() {
      live.finger = null; live.bulge = 0;
      if (S.thumbOn) { live.e0 = sThumb; live.e1 = sValve - 4; } else { live.e0 = live.e1 = 0; }
      render();
    }
    function draw(msg) {
      var k = steps();
      task.innerHTML = '<b>' + (k < 3 ? 'Test ' + (k + 1) + ' of 3:' : '✓ All three tests done.') + '</b> ' + esc(k < 3 ? V.steps[!S.down ? 0 : !S.lift ? 1 : 2] : V.done);
      bLift.hidden = !S.thumbOn;
      bDown.disabled = false; bUp.disabled = false;
      bDown.textContent = S.down ? V.btnDownAgain : V.btnDown;
      bUp.textContent = S.up ? V.btnUpAgain : V.btnUp;
      g.querySelector('.nc-vn-ask').hidden = k < 3;
      if (msg != null) fb.innerHTML = msg;
      g.classList.toggle('nc-done', !!S.answered);
      if (S.answered) { var o = V.opts.filter(function (x) { return x.ok; })[0]; $$('.nc-vn-ask .nc-opt', g).forEach(function (b) { b.classList.toggle('ok', V.opts[+b.dataset.i].ok); }); afb.innerHTML = '✅ ' + esc(V.win); }
      settle();
    }
    // the two slides (also used by the buttons)
    var anim = null;
    function slide(dir) {
      if (anim) return;
      var from = dir > 0 ? sThumb : Math.min(L, sValve + 120), to = dir > 0 ? Math.min(L, sValve + 70) : sValve;
      var t0 = null, dur = RM ? 1 : 1100;
      if (dir > 0) S.thumbOn = 1;
      function frame(ts) {
        if (t0 == null) t0 = ts; var p = clamp((ts - t0) / dur, 0, 1), s = lerp(from, to, smooth(0, 1, p));
        live.finger = s;
        if (dir > 0) { live.e0 = sThumb; live.e1 = Math.min(s, sValve - 4); live.bulge = 0; }
        else { live.e0 = live.e1 = 0; live.bulge = p; }
        render();
        if (p < 1) anim = requestAnimationFrame(frame); else { anim = null; finish(dir); }
      }
      anim = requestAnimationFrame(frame);
    }
    function finish(dir) {
      if (dir > 0) { S.down = 1; S.thumbOn = 1; save(); ping(); draw('✓ ' + esc(V.okDown)); }
      else {
        S.up = 1; save(); ping(); live.finger = null; draw('✓ ' + esc(V.okUp)); live.bulge = 1; render();
        setTimeout(function () { live.bulge = 0; render(); }, 1600);
      }
    }
    function lift() {
      if (!S.thumbOn || anim) return;
      S.thumbOn = 0; S.lift = 1; save();
      var t0 = null, dur = RM ? 1 : 900, a = sThumb, b = sValve - 4;
      function frame(ts) { if (t0 == null) t0 = ts; var p = clamp((ts - t0) / dur, 0, 1); live.e0 = lerp(a, b, p); live.e1 = b; live.finger = null; render(); if (p < 1) anim = requestAnimationFrame(frame); else { anim = null; ping(); draw('✓ ' + esc(V.okLift)); } }
      anim = requestAnimationFrame(frame);
    }
    bDown.addEventListener('click', function () { slide(1); });
    bUp.addEventListener('click', function () { slide(-1); });
    bLift.addEventListener('click', lift);
    // finger drag along the vein: down (toward the heart) or up (toward the hand)
    var fig = g.querySelector('.nc-vn-fig'), dr = null;
    function img(e) { var r = fig.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * Hh / r.height]; }
    fig.addEventListener('pointerdown', function (e) {
      if (anim) return; var p = img(e), q = proj(p[0], p[1]);
      if (q[1] > V.grab) { fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(V.missVein) + '</span>'; return; }
      e.preventDefault(); try { fig.setPointerCapture(e.pointerId); } catch (x) {} dr = { s0: q[0], s: q[0] }; live.finger = q[0]; render();
    });
    fig.addEventListener('pointermove', function (e) {
      if (!dr) return; var p = img(e), q = proj(p[0], p[1]); dr.s = q[0]; live.finger = q[0];
      if (dr.s > dr.s0 && dr.s0 <= sValve) { if (dr.s0 <= sThumb + 30) { S.thumbOn = 1; live.e0 = sThumb; live.e1 = Math.min(dr.s, sValve - 4); } }
      else if (dr.s < dr.s0 && dr.s0 > sValve) { live.bulge = clamp((dr.s0 - Math.max(dr.s, sValve)) / Math.max(30, dr.s0 - sValve), 0, 1); if (dr.s < sValve) { dr.s = sValve; live.finger = sValve; } }
      render();
    });
    function end() {
      if (!dr) return; var d = dr; dr = null;
      if (d.s - d.s0 > 50 && d.s0 <= sThumb + 30 && d.s >= sValve) { finish(1); return; }
      if (d.s0 - d.s > 40 && d.s0 > sValve + 20 && d.s <= sValve + 12) { finish(-1); return; }
      if (d.s - d.s0 > 30) fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(V.hintDown) + '</span>';
      else if (d.s0 - d.s > 30) fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(V.hintUp) + '</span>';
      settle();
    }
    fig.addEventListener('pointerup', end); fig.addEventListener('pointercancel', end);
    $$('.nc-vn-ask .nc-opt', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = V.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); draw(); bind({ vein: 1 }); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); afb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    g.querySelector('.nc-vn-reset').addEventListener('click', function () { if (anim) { cancelAnimationFrame(anim); anim = null; } store.vn = S = {}; save(); afb.innerHTML = ''; $$('.nc-vn-ask .nc-opt', g).forEach(function (b) { b.classList.remove('ok'); }); draw(''); });
    draw();
  }

  /* ───────────── 19.01 Part 2 game: knock one organ out and watch who fails next ───────────── */
  function organChip(O, k, cls) { var o = O[k]; return '<span class="' + (cls || 'nc-ko-chip') + '" data-k="' + k + '"><img src="' + esc(o.img) + '" alt="' + esc(o.name) + ' (model)" draggable="false"><b>' + esc(o.name) + '</b></span>'; }
  function buildKnock() {
    var K = D.knock; if (!K) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.ko = store.ko || {}; var S = store.ko; S.done = S.done || {};
    var O = D.organs;
    var g = mk('div', 'nc-g nc-ko');
    g.innerHTML = gameHead(K.kicker, K.title) + '<p class="nc-p">' + esc(K.intro) + '</p>' + job(K.job) +
      '<div class="nc-ko-board">' + K.board.map(function (k) { return '<button type="button" class="nc-ko-org" data-k="' + k + '" aria-pressed="false">' + organChip(O, k) + '<span class="nc-ko-sw" aria-hidden="true"><i></i></span><span class="nc-ko-st">on</span></button>'; }).join('') + '</div>' +
      '<div class="nc-ko-panel" aria-live="polite"></div>' +
      '<div class="nc-ko-score"></div>' +
      '<div class="nc-wow nc-ko-wow" hidden><div class="nc-wow-k">What you found</div><p class="nc-wow-nums">' + esc(K.win) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-ko-reset">↺ Switch every organ back on and start again</button>' +
      '<details class="nc-why"><summary>' + esc(K.whyTitle) + '</summary><p class="nc-p">' + esc(K.why) + '</p></details>' +
      '<p class="nc-credit">' + esc(K.credit) + '</p>';
    body.appendChild(g);
    var panel = g.querySelector('.nc-ko-panel'), score = g.querySelector('.nc-ko-score');
    var cur = null, timers = [];
    function clearT() { timers.forEach(clearTimeout); timers = []; }
    function need() { return K.cases.filter(function (c) { return c.need; }).map(function (c) { return c.k; }); }
    function doneN() { return need().filter(function (k) { return S.done[k]; }).length; }
    function caseOf(k) { return K.cases.filter(function (c) { return c.k === k; })[0]; }
    function drawBoard() {
      $$('.nc-ko-org', g).forEach(function (b) {
        var k = b.dataset.k, off = cur === k, c = caseOf(k);
        b.classList.toggle('off', off); b.classList.toggle('seen', !!S.done[k]); b.classList.toggle('hit', false);
        b.setAttribute('aria-pressed', String(off)); b.querySelector('.nc-ko-st').textContent = off ? 'OFF' : (S.done[k] ? '✓ tested' : (c ? 'on' : 'on'));
      });
      var n = doneN(), all = n >= need().length;
      score.textContent = n + ' of ' + need().length + ' organs tested' + (all ? ' ✓' : '');
      g.querySelector('.nc-ko-wow').hidden = !all;
      g.classList.toggle('nc-done', all);
    }
    function showCase(k) {
      clearT(); var c = caseOf(k); cur = k; drawBoard();
      if (!c) { panel.innerHTML = '<p class="nc-p">' + esc(K.notTested.split('{o}').join(O[k].name.toLowerCase())) + '</p>'; return; }
      panel.innerHTML = '<div class="nc-ko-off">' + organChip(O, k, 'nc-ko-chip big') + '<div><div class="nc-q">' + esc(K.predictQ.replace('{o}', O[k].name.toLowerCase())) + '</div><div class="nc-opts nc-ko-opts">' + K.speeds.map(function (s, i) { return '<button type="button" class="nc-opt" data-i="' + i + '">' + esc(s) + '</button>'; }).join('') + '</div></div></div><div class="nc-fb nc-ko-fb"></div><ol class="nc-ko-chain"></ol>';
      $$('.nc-ko-opts .nc-opt', panel).forEach(function (b) {
        b.addEventListener('click', function () {
          if (panel.dataset.ran === k) return;
          var i = +b.dataset.i, right = i === c.speed;
          b.classList.add(right ? 'ok' : 'sel');
          $$('.nc-ko-opts .nc-opt', panel).forEach(function (x) { x.disabled = true; });
          panel.querySelector('.nc-ko-fb').innerHTML = right ? '✓ ' + esc(K.gotIt) : '<span class="nc-ask-no">' + esc(K.notQuite.replace('{s}', K.speeds[c.speed].toLowerCase())) + '</span>';
          run(c);
        });
      });
      panel.dataset.ran = '';
      if (S.done[k]) { // already tested: show the chain right away, no new prediction needed
        $$('.nc-ko-opts .nc-opt', panel).forEach(function (x, i) { x.disabled = true; if (i === c.speed) x.classList.add('ok'); });
        run(c, true);
      }
    }
    function run(c, instant) {
      panel.dataset.ran = c.k;
      var ol = panel.querySelector('.nc-ko-chain');
      c.chain.forEach(function (step, i) {
        timers.push(setTimeout(function () {
          var li = mk('li', 'nc-ko-li', (step.o ? organChip(O, step.o, 'nc-ko-chip sm') : '') + '<span>' + esc(step.t) + '</span>');
          ol.appendChild(li);
          if (step.o) { var b = $('.nc-ko-org[data-k="' + step.o + '"]', g); if (b) { b.classList.add('hit'); } }
          if (i === c.chain.length - 1) {
            ol.appendChild(mk('li', 'nc-ko-end', '⏱ ' + esc(c.end)));
            if (!S.done[c.k]) { S.done[c.k] = 1; save(); ping(); }
            drawBoard(); $$('.nc-ko-org', g).forEach(function (b) { if (c.chain.some(function (s) { return s.o === b.dataset.k; })) b.classList.add('hit'); });
            if (doneN() >= need().length && !S.noted) { S.noted = 1; save(); note('🫀 Part 2 done. Every organ needs the others, but not all at the same speed.'); }
          }
        }, instant || RM ? 0 : 650 * (i + 1)));
      });
    }
    $$('.nc-ko-org', g).forEach(function (b) {
      b.addEventListener('click', function () { var k = b.dataset.k; if (cur === k) { cur = null; clearT(); panel.innerHTML = '<p class="nc-p">' + esc(K.backOn.replace('{o}', O[k].name.toLowerCase())) + '</p>'; drawBoard(); return; } showCase(k); });
    });
    g.querySelector('.nc-ko-reset').addEventListener('click', function () { clearT(); cur = null; store.ko = S = { done: {} }; save(); panel.innerHTML = '<p class="nc-p">' + esc(K.start) + '</p>'; drawBoard(); });
    panel.innerHTML = '<p class="nc-p">' + esc(K.start) + '</p>';
    drawBoard();
  }

  /* ───────────── 19.01 Part 3 game: race the reflex (a real reaction-time test) ───────────── */
  function buildReflex() {
    var R = D.reflex; if (!R) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.rx = store.rx || {}; var S = store.rx; S.tries = S.tries || [];
    var TRIES = R.tries || 3;
    var g = mk('div', 'nc-g nc-rx');
    g.innerHTML = gameHead(R.kicker, R.title) + '<p class="nc-p">' + esc(R.intro) + '</p>' + job(R.job) +
      '<button type="button" class="nc-rx-pad" aria-label="The test pad. Tap Start, then tap here the moment the pan glows red."><img src="' + esc(R.img) + '" alt="' + esc(R.alt) + '" draggable="false"><span class="nc-rx-glow"></span><span class="nc-rx-msg"></span></button>' +
      '<div class="nc-rx-row"><button type="button" class="nc-btn nc-rx-go"></button><span class="nc-rx-times" aria-live="polite"></span></div>' +
      '<div class="nc-reveal nc-rx-cmp" hidden><h5>' + esc(R.compareTitle) + '</h5><div class="nc-rx-bars"></div><p class="nc-p nc-rx-note"></p></div>' +
      '<div class="nc-wow nc-rx-wow" hidden><div class="nc-wow-k">Wait, really?</div><p class="nc-wow-nums">' + esc(R.wow) + '</p><ol class="nc-rx-steps">' + R.path.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>' +
      '<button type="button" class="nc-cup-edit nc-rx-reset">↺ Clear my times and test again</button>' +
      '<p class="nc-credit">' + esc(R.credit) + '</p>';
    body.appendChild(g);
    var pad = g.querySelector('.nc-rx-pad'), msg = g.querySelector('.nc-rx-msg'), go = g.querySelector('.nc-rx-go'), times = g.querySelector('.nc-rx-times');
    var state = 'idle', t0 = 0, timer = null;
    function avg() { if (!S.tries.length) return null; var s = 0; S.tries.forEach(function (t) { s += t; }); return Math.round(s / S.tries.length); }
    function sec(ms) { return (ms / 1000).toFixed(2) + ' s'; }
    EXTRA_LINES.push(function () { return ['--- PART 3: MY REACTION TIME ---', S.tries.length ? 'My tries: ' + S.tries.map(sec).join(', ') + ' · Average: ' + sec(avg()) : '(not tested yet)']; });
    function draw() {
      var n = S.tries.length, done = n >= TRIES;
      pad.className = 'nc-rx-pad ' + state;
      go.hidden = state === 'wait' || state === 'red';
      go.textContent = done ? R.btnAgain : (n ? R.btnNext.replace('{n}', n + 1).replace('{t}', TRIES) : R.btnStart);
      if (state === 'idle') msg.textContent = done ? R.msgDone : R.msgIdle;
      times.innerHTML = n ? 'Your times: ' + S.tries.map(function (t) { return '<b>' + sec(t) + '</b>'; }).join(' · ') + (done ? ' · Average <b>' + sec(avg()) + '</b>' : '') : '';
      var cmp = g.querySelector('.nc-rx-cmp'); cmp.hidden = !done; g.querySelector('.nc-rx-wow').hidden = !done;
      if (done) {
        var a = avg(), mx = Math.max(a, R.reflexMs, R.typicalMs) * 1.1;
        g.querySelector('.nc-rx-bars').innerHTML = [[R.youLabel, a, 'you'], [R.typicalLabel, R.typicalMs, 'typ'], [R.reflexLabel, R.reflexMs, 'rfx']].map(function (r) { return '<div class="nc-rx-bar ' + r[2] + '"><span>' + esc(r[0]) + '</span><i style="width:' + (r[1] / mx * 100).toFixed(1) + '%"></i><b>' + (r[2] === 'you' ? sec(r[1]) : esc(r[2] === 'rfx' ? R.reflexText : R.typicalText)) + '</b></div>'; }).join('');
        g.querySelector('.nc-rx-note').textContent = R.note;
      }
      g.classList.toggle('nc-done', done);
      refresh();
    }
    function start() {
      if (S.tries.length >= TRIES) { S.tries = []; save(); }
      state = 'wait'; msg.textContent = R.msgWait; draw();
      clearTimeout(timer);
      timer = setTimeout(function () { state = 'red'; t0 = performance.now(); msg.textContent = R.msgRed; draw(); }, 1400 + Math.random() * 2200);
    }
    function hit(e) {
      if (e) e.preventDefault();
      if (state === 'wait') { clearTimeout(timer); state = 'idle'; ping(true); msg.textContent = R.msgEarly; draw(); msg.textContent = R.msgEarly; return; }
      if (state !== 'red') return;
      var ms = Math.round(performance.now() - t0); state = 'idle';
      if (ms < 80) { msg.textContent = R.msgEarly; draw(); msg.textContent = R.msgEarly; return; }
      S.tries.push(Math.min(ms, 2000)); save(); ping();
      draw(); msg.textContent = (S.tries.length >= TRIES ? R.msgDone : R.msgGot).replace('{t}', sec(ms));
      if (S.tries.length >= TRIES) bind({ reaction: { avg: avg(), tries: S.tries.slice() } });
      savedChip();
    }
    go.addEventListener('click', start);
    pad.addEventListener('pointerdown', hit);
    pad.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') hit(e); });
    g.querySelector('.nc-rx-reset').addEventListener('click', function () { clearTimeout(timer); state = 'idle'; S.tries = []; save(); draw(); savedChip(); });
    function savedChip() {
      var np = $('.nc-np-head'); if (!np) return; var el = $('.nc-rx-saved', np);
      if (S.tries.length < TRIES) { if (el) el.remove(); return; }
      if (!el) { el = mk('div', 'nc-dw-saved nc-rx-saved'); np.appendChild(el); }
      el.innerHTML = '<span>📓 ' + esc(R.savedLabel) + '</span> <b>' + sec(avg()) + '</b> · ' + esc(R.reflexLabel) + ': ' + esc(R.reflexText);
    }
    setTimeout(savedChip, 0);
    draw();
  }

  /* ───────────── 19.01 Part 4 game: light the team for each scenario, then check the heart pin ───────────── */
  function buildTeam() {
    var T = D.team; if (!T) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    var O = D.organs;
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">🧩</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(T.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(T.intro) + '</p><p class="nc-tm-more">' + esc(T.more) + '</p><div class="nc-g nc-tm"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-tm');
    store.tm = store.tm || {}; var S = store.tm; S.lit = S.lit || {}; S.ok = S.ok || {};
    g.innerHTML = gameHead(T.kicker, T.title) + job(T.job) +
      '<div class="nc-tm-tabs" role="tablist">' + T.cases.map(function (c, i) { return '<button type="button" class="nc-opt nc-tm-tab" data-i="' + i + '" role="tab">' + c.icon + ' ' + esc(c.short) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-tm-case" aria-live="polite"></div>' +
      '<div class="nc-tm-grid">' + T.board.map(function (k) { return '<button type="button" class="nc-tm-org" data-k="' + k + '" aria-pressed="false">' + organChip(O, k, 'nc-ko-chip') + '<small>' + esc(O[k].job) + '</small></button>'; }).join('') + '</div>' +
      '<div class="nc-tm-ctl"><button type="button" class="nc-btn nc-tm-check">✓ Check my team</button><button type="button" class="nc-cup-edit nc-tm-clear">↺ Turn off all the lights</button></div>' +
      '<div class="nc-fb nc-tm-fb" aria-live="polite"></div>' +
      '<div class="nc-reveal nc-tm-cmp" hidden><h5>' + esc(T.compareTitle) + '</h5><div class="nc-tm-cmpgrid"><div class="nc-pn-fig nc-tm-xr"><img src="' + esc(D.pin.img) + '" alt="' + esc(D.pin.alt) + '"><span class="nc-pn-real"></span><span class="nc-pn-pin" aria-hidden="true">📍</span></div><div class="nc-mt-rows nc-tm-rows"></div></div></div>' +
      '<div class="nc-wow nc-tm-wow" hidden><div class="nc-wow-k">The twist</div><blockquote class="nc-wow-q">' + esc(T.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(T.twist.line) + '</p><p class="nc-wow-chain">' + esc(T.twist.chain) + '</p></div>';
    putKeeper('k-part4', g.querySelector('.nc-g-t'), 'after');
    var caseBox = g.querySelector('.nc-tm-case'), fb = g.querySelector('.nc-tm-fb');
    var ci = S.cur || 0;
    function C() { return T.cases[ci]; }
    function lit() { return S.lit[ci] = S.lit[ci] || []; }
    function allOk() { return T.cases.every(function (c, i) { return S.ok[i]; }); }
    function drawCase() {
      var c = C();
      $$('.nc-tm-tab', g).forEach(function (b) { var i = +b.dataset.i; b.classList.toggle('sel', i === ci); b.classList.toggle('ok', !!S.ok[i]); b.setAttribute('aria-selected', String(i === ci)); });
      caseBox.innerHTML = '<div class="nc-tm-sc"><span class="nc-tm-ic">' + c.icon + '</span><div><b>' + esc(c.title) + '</b><p class="nc-p">' + esc(c.text) + '</p></div></div>';
      var L = lit();
      $$('.nc-tm-org', g).forEach(function (b) { var on = L.indexOf(b.dataset.k) > -1; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.disabled = !!S.ok[ci]; });
      g.querySelector('.nc-tm-check').hidden = !!S.ok[ci];
      g.querySelector('.nc-tm-clear').hidden = !!S.ok[ci] || !L.length;
      if (S.ok[ci]) fb.innerHTML = '✅ ' + esc(c.win);
      var done = allOk();
      g.classList.toggle('nc-done', done);
      g.querySelector('.nc-tm-cmp').hidden = !done; g.querySelector('.nc-tm-wow').hidden = !done;
      if (done) reveal();
    }
    function reveal() {
      var P = D.pin, pn = store.pn || {}, H = P.heart, fig = g.querySelector('.nc-tm-xr'), real = $('.nc-pn-real', fig), pin = $('.nc-pn-pin', fig);
      real.style.left = ((H.cx - H.rx) * 100) + '%'; real.style.top = ((H.cy - H.ry) * 100) + '%'; real.style.width = (H.rx * 200) + '%'; real.style.height = (H.ry * 200) + '%';
      if (pn.saved) { pin.hidden = false; pin.style.left = (pn.x * 100) + '%'; pin.style.top = (pn.y * 100) + '%'; } else pin.hidden = true;
      var zone = pn.saved ? pinZone(P, pn.x, pn.y) : null;
      var rows = [[T.rows[0], pn.saved ? P.zones[zone] : '(not saved)', T.evWhere], [T.rows[1], pn.saved ? (zone === 'on' ? T.yesOn : T.notOn) : '(not saved)', T.evShape]];
      g.querySelector('.nc-tm-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>You predicted</span><span>The evidence</span></div>' + rows.map(function (r) { return '<div class="nc-mt-r"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span><span class="nc-mt-ev">' + esc(r[2]) + '</span></div>'; }).join('');
      if (!S.bound) { S.bound = 1; save(); bind({ team: 1 }); if (pn.saved && !pn.revealed) { pn.revealed = 1; store.pn = pn; save(); document.dispatchEvent(new Event('nc:pn')); } note('🧩 Part 4 done. Look at the X-ray: is your pin on the heart?'); }
    }
    $$('.nc-tm-tab', g).forEach(function (b) { b.addEventListener('click', function () { ci = +b.dataset.i; S.cur = ci; save(); fb.innerHTML = ''; drawCase(); }); });
    $$('.nc-tm-org', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.ok[ci]) return; var L = lit(), k = b.dataset.k, i = L.indexOf(k);
        if (i > -1) L.splice(i, 1); else L.push(k);
        save(); fb.innerHTML = ''; drawCase();
      });
    });
    g.querySelector('.nc-tm-clear').addEventListener('click', function () { S.lit[ci] = []; save(); fb.innerHTML = ''; drawCase(); });
    g.querySelector('.nc-tm-check').addEventListener('click', function () {
      var c = C(), L = lit();
      var wrong = L.filter(function (k) { return c.wrong && c.wrong[k]; });
      var miss = c.need.filter(function (k) { return L.indexOf(k) < 0; });
      if (wrong.length) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(c.wrong[wrong[0]]) + '</span>'; return; }
      if (miss.length) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(c.hint[miss[0]] || T.missHint) + ' ' + esc(T.missCount.replace('{n}', miss.length)) + '</span>'; return; }
      S.ok[ci] = 1; save(); ping();
      var next = -1; for (var j = 1; j <= T.cases.length; j++) { var q = (ci + j) % T.cases.length; if (!S.ok[q]) { next = q; break; } }
      drawCase();
      fb.innerHTML = '✅ ' + esc(c.win) + (next > -1 ? ' <button type="button" class="nc-cup-edit nc-tm-next">Next: ' + T.cases[next].icon + ' ' + esc(T.cases[next].short) + ' →</button>' : '');
      var nb = $('.nc-tm-next', fb); if (nb) nb.addEventListener('click', function () { ci = next; S.cur = ci; save(); fb.innerHTML = ''; drawCase(); });
    });
    EXTRA_LINES.push(function () { var n = T.cases.filter(function (c, i) { return S.ok[i]; }).length; return ['--- PART 4: ORGAN TEAMS ---', n ? T.cases.map(function (c, i) { return S.ok[i] ? c.short + ': ' + (S.lit[i] || []).map(function (k) { return O[k].name; }).join(', ') : null; }).filter(Boolean).join(' | ') : '(not done yet)']; });
    drawCase();
  }


  /* ───────────── 19.02 Warm-Up: tap the beat (predict your pulse after exercise by tapping its rhythm) ───────────── */
  function bpmOf(taps) {
    // beats per minute from the last taps (needs 4 taps = 3 gaps); gaps over 2 s start a new try
    var t = taps.slice(-8), gaps = [];
    for (var i = 1; i < t.length; i++) { var d = t[i] - t[i - 1]; if (d > 2000) gaps = []; else gaps.push(d); }
    if (gaps.length < 3) return null;
    var s = 0; gaps.forEach(function (g) { s += g; });
    return Math.round(60000 / (s / gaps.length));
  }
  function buildBeat() {
    var B = D.beat; if (!B) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var host = pred.closest('.response-q') || pred.parentNode;
    var card = host.closest('.activity-card') || host.parentNode;
    $$('.callout, .socratic-q', card).forEach(hide);
    store.bt = store.bt || {}; var S = store.bt;
    var g = mk('div', 'nc-g nc-bt');
    g.innerHTML = '<div class="nc-g-k">Warm-Up game</div><h4 class="nc-g-t">' + esc(B.title) + '</h4><p class="nc-p">' + esc(B.intro) + '</p>' + job(B.job) +
      '<div class="nc-bt-stage">' +
        '<button type="button" class="nc-bt-heart" aria-label="' + esc(B.tapLabel) + '"><img src="' + esc(B.img) + '" alt="" draggable="false"><span class="nc-bt-ring" aria-hidden="true"></span></button>' +
        '<div class="nc-bt-read"><div class="nc-bt-k">' + esc(B.readLabel) + '</div><div class="nc-bt-n" aria-live="polite">–</div><div class="nc-bt-u">beats per minute</div>' +
          '<div class="nc-bt-nudge"><button type="button" class="nc-cup-edit" data-d="-5" aria-label="5 fewer beats per minute">−5</button><button type="button" class="nc-cup-edit" data-d="5" aria-label="5 more beats per minute">+5</button></div>' +
          '<div class="nc-bt-hint"></div></div>' +
      '</div>' +
      '<p class="nc-credit">' + esc(B.credit) + '</p>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-bt-save" disabled>🔒 Save my beat</button><button type="button" class="nc-cup-edit nc-bt-play">▶ Show my beat</button><button type="button" class="nc-cup-edit nc-bt-edit" hidden>✎ Change my beat</button></div>' +
      '<div class="nc-bet-seal nc-bt-seal" hidden></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(B.reasonPrompt) + '</label>';
    before(host, g);
    pred.placeholder = B.placeholder;
    var heart = g.querySelector('.nc-bt-heart'), num = g.querySelector('.nc-bt-n'), hint = g.querySelector('.nc-bt-hint');
    var saveB = g.querySelector('.nc-bt-save'), editB = g.querySelector('.nc-bt-edit'), playB = g.querySelector('.nc-bt-play'), seal = g.querySelector('.nc-bt-seal');
    var taps = [], show = null;
    PRED_LINE = function () { return ['--- WARM-UP: MY PREDICTION ---', 'My guess for my heartbeats per minute after 1 minute of exercise: ' + (S.saved ? S.bpm : '(not saved yet)')]; };
    function beatOnce() { if (RM) return; heart.classList.remove('go'); void heart.offsetWidth; heart.classList.add('go'); }
    function draw() {
      var saved = !!S.saved, locked = !!S.revealed;
      num.textContent = S.bpm ? S.bpm : '–';
      saveB.disabled = !S.bpm; saveB.hidden = saved;
      editB.hidden = !saved || locked;
      playB.hidden = !S.bpm;
      heart.disabled = saved;
      $$('.nc-bt-nudge button', g).forEach(function (b) { b.disabled = saved || !S.bpm; });
      seal.hidden = !saved;
      seal.textContent = !saved ? '' : (locked ? B.lockedNote.replace('{n}', S.bpm) : B.saved.replace('{n}', S.bpm));
      g.classList.toggle('nc-done', saved);
      refresh();
    }
    function setHint() {
      if (!S.bpm) { hint.textContent = taps.length ? B.keepTapping : B.notYet; return; }
      hint.textContent = S.bpm < B.low ? B.tooLow : (S.bpm > B.high ? B.tooHigh : B.got);
    }
    heart.addEventListener('pointerdown', function (e) {
      if (S.saved) return; e.preventDefault();
      taps.push(performance.now()); beatOnce();
      var v = bpmOf(taps); if (v) { S.bpm = clamp(v, 30, 240); save(); }
      setHint(); draw();
    });
    heart.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); heart.dispatchEvent(new PointerEvent('pointerdown')); } });
    $$('.nc-bt-nudge button', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved || !S.bpm) return; S.bpm = clamp(S.bpm + (+b.dataset.d), 30, 240); save(); setHint(); draw(); }); });
    playB.addEventListener('click', function () {
      if (!S.bpm) return; clearInterval(show); var k = 0; beatOnce();
      show = setInterval(function () { if (++k >= 6) { clearInterval(show); return; } beatOnce(); }, 60000 / S.bpm);
    });
    saveB.addEventListener('click', function () { if (!S.bpm) return; S.saved = 1; save(); ping(); bind({ prediction: { bpm: S.bpm } }); draw(); });
    editB.addEventListener('click', function () { if (S.revealed) return; S.saved = 0; taps = []; save(); setHint(); draw(); });
    document.addEventListener('nc:bt', draw);
    setHint(); draw();
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
  }

  /* ───────────── 19.02 Part 1 game: run Harvey's clock (half an hour of heartbeats, poured into liter jugs) ───────────── */
  function jugSVG(fill, i) {
    var f = clamp(fill, 0, 1), y = 58 - 46 * f;
    return '<svg viewBox="0 0 48 64" aria-hidden="true"><defs><linearGradient id="nc-ck-g' + i + '" x1="0" x2="1"><stop offset="0" stop-color="#7a1010"/><stop offset=".45" stop-color="#c0392b"/><stop offset="1" stop-color="#6e0f0f"/></linearGradient>' +
      '<clipPath id="nc-ck-c' + i + '"><path d="M8 10h30v44a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z"/></clipPath></defs>' +
      '<rect x="8" y="' + y.toFixed(1) + '" width="30" height="60" fill="url(#nc-ck-g' + i + ')" clip-path="url(#nc-ck-c' + i + ')"/>' +
      '<path d="M8 10h30v44a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" fill="rgba(230,240,248,.25)" stroke="#8aa3b8" stroke-width="2"/>' +
      '<path d="M38 18h4a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-4" fill="none" stroke="#8aa3b8" stroke-width="2.4"/>' +
      '<path d="M11 14v38" stroke="rgba(255,255,255,.7)" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M30 22h6M30 34h6M30 46h6" stroke="#c0392b" stroke-width="1.4" opacity=".7"/></svg>';
  }
  function buildClock() {
    var K = D.clock; if (!K) return;
    var src = $('.nc-src'); if (!src) throw new Error('clock needs the source page');
    store.ck = store.ck || {}; var S = store.ck;
    if (S.amt == null) S.amt = null; if (!S.beats) S.beats = 'harvey'; if (S.t == null) S.t = 0;
    var g = mk('div', 'nc-g nc-ck');
    g.innerHTML = gameHead(K.kicker, K.title) + '<p class="nc-p">' + esc(K.intro) + '</p>' + job(K.job) +
      '<div class="nc-q">' + esc(K.amtQ) + '</div><div class="nc-opts nc-ck-amts">' + K.amounts.map(function (a, i) { return '<button type="button" class="nc-opt" data-i="' + i + '"><b>' + esc(a.t) + '</b> <span class="nc-ck-sub">' + esc(a.sub) + '</span></button>'; }).join('') + '</div>' +
      '<div class="nc-q">' + esc(K.beatsQ) + '</div><div class="nc-opts nc-ck-beats">' + K.beatsOpts.map(function (b) { return '<button type="button" class="nc-opt" data-k="' + b.k + '"><b>' + esc(b.t) + '</b> <span class="nc-ck-sub">' + esc(b.sub) + '</span></button>'; }).join('') + '</div>' +
      '<div class="nc-ck-stage">' +
        '<div class="nc-ck-clock"><div class="nc-ck-dial"><img src="' + esc(K.clockImg) + '" alt="' + esc(K.clockAlt) + '" draggable="false"><div class="nc-ck-face" role="slider" tabindex="0" aria-label="' + esc(K.faceLabel) + '" aria-valuemin="0" aria-valuemax="30"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" fill="rgba(255,255,255,.12)"/>' +
          '<path class="nc-ck-sweep" fill="rgba(192,57,43,.22)"/><line class="nc-ck-hand" x1="50" y1="50" x2="50" y2="10" stroke="#0E1C42" stroke-width="3.4" stroke-linecap="round"/><circle cx="50" cy="50" r="4" fill="#0E1C42"/></svg></div></div>' +
          '<div class="nc-ck-time" aria-live="polite"></div></div>' +
        '<div class="nc-ck-right"><div class="nc-ck-count"></div><div class="nc-ck-jugs"></div><div class="nc-ck-line"></div>' +
          '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-ck-run">▶ Run the clock</button><button type="button" class="nc-cup-edit nc-ck-reset">↺ Back to zero</button></div>' +
          '<div class="nc-fb nc-ck-fb" aria-live="polite"></div></div>' +
      '</div>' +
      '<div class="nc-reveal nc-ck-now" hidden><h5>' + esc(K.todayTitle) + '</h5><p class="nc-p">' + esc(K.today) + '</p><div class="nc-ck-cups"><img src="' + esc(K.cupsImg) + '" alt="' + esc(K.cupsAlt) + '"><span>' + esc(K.cupsCap) + '</span></div></div>' +
      '<div class="nc-ck-ask" hidden><div class="nc-q">' + esc(K.ask) + '</div><div class="nc-opts">' + K.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-ck-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-ck-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-ck-wow" hidden><div class="nc-wow-k">Wait, really?</div><p class="nc-wow-nums">' + esc(K.wow) + '</p></div>' +
      '<details class="nc-why"><summary>' + esc(K.whyTitle) + '</summary><p class="nc-p">' + esc(K.why) + '</p></details>' +
      '<p class="nc-credit">' + esc(K.credit) + '</p>';
    after(src, g);
    var face = g.querySelector('.nc-ck-face'), hand = g.querySelector('.nc-ck-hand'), sweep = g.querySelector('.nc-ck-sweep'), time = g.querySelector('.nc-ck-time');
    var jugs = g.querySelector('.nc-ck-jugs'), count = g.querySelector('.nc-ck-count'), line = g.querySelector('.nc-ck-line'), fb = g.querySelector('.nc-ck-fb'), runB = g.querySelector('.nc-ck-run');
    var BODY = K.bodyLiters, anim = null;
    function beatsTotal() { var b = K.beatsOpts.filter(function (x) { return x.k === S.beats; })[0]; return b ? b.n : 1000; }
    function liters(t) { if (S.amt == null) return 0; return K.amounts[S.amt].ml * beatsTotal() * (t / 30) / 1000; }
    function hasRun(k) { return S.ran && S.ran[k]; }
    function key() { return S.amt + ':' + S.beats; }
    function drawClock() {
      var a = S.t / 60 * 2 * Math.PI, x = 50 + 40 * Math.sin(a), y = 50 - 40 * Math.cos(a);
      hand.setAttribute('x2', x.toFixed(2)); hand.setAttribute('y2', y.toFixed(2));
      sweep.setAttribute('d', S.t <= 0 ? '' : 'M50 50 L50 10 A40 40 0 ' + (S.t > 30 ? 1 : 0) + ' 1 ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' Z');
      face.setAttribute('aria-valuenow', String(Math.round(S.t)));
      time.textContent = Math.round(S.t) + ' of 30 minutes';
      var L = liters(S.t), n = Math.max(BODY, Math.ceil(L) || 1), shown = Math.min(n, K.maxJugs), html = '';
      for (var i = 0; i < shown; i++) html += '<span class="nc-ck-jug' + (i < BODY ? ' body' : ' over') + '">' + jugSVG(L - i, i) + '</span>';
      if (n > K.maxJugs) html += '<span class="nc-ck-more">+ ' + (n - K.maxJugs) + ' more</span>';
      jugs.innerHTML = html;
      var beats = Math.round(beatsTotal() * S.t / 30);
      count.innerHTML = S.amt == null ? esc(K.pickFirst) : '<b>' + beats.toLocaleString('en-US') + '</b> beats × ' + esc(K.amounts[S.amt].short) + ' = <b>' + (L < 10 ? L.toFixed(1) : Math.round(L)) + ' liters</b> of blood';
      line.innerHTML = '<span class="nc-ck-bodyk"></span> ' + esc(K.bodyLabel.replace('{n}', BODY)) + (L > BODY ? ' · <b class="nc-ck-past">' + esc(K.pastLabel) + '</b>' : '');
    }
    function drawOpts() {
      $$('.nc-ck-amts .nc-opt', g).forEach(function (b) { b.classList.toggle('sel', +b.dataset.i === S.amt); });
      $$('.nc-ck-beats .nc-opt', g).forEach(function (b) { b.classList.toggle('sel', b.dataset.k === S.beats); });
      runB.disabled = S.amt == null; runB.textContent = S.amt == null ? K.btnPick : (S.t >= 30 ? K.btnAgain : K.btnRun);
      var passed = S.ran && Object.keys(S.ran).some(function (k) { return S.ran[k] > BODY; });
      g.querySelector('.nc-ck-now').hidden = !passed;
      g.querySelector('.nc-ck-ask').hidden = !passed;
      g.querySelector('.nc-ck-wow').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      if (S.answered) { $$('.nc-ck-o', g).forEach(function (b) { b.classList.toggle('ok', !!K.opts[+b.dataset.i].ok); }); g.querySelector('.nc-ck-afb').innerHTML = '✅ ' + esc(K.win); }
    }
    function landed() {
      var L = liters(30); S.ran = S.ran || {}; S.ran[key()] = L; save();
      if (L > BODY) { ping(); fb.innerHTML = '✓ ' + esc(K.okPast.replace('{l}', L < 10 ? L.toFixed(1) : Math.round(L))); if (!S.noted) { S.noted = 1; save(); bind({ clock: { liters: Math.round(L) } }); } }
      else fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(K.notPast.replace('{l}', L.toFixed(1))) + '</span>';
      drawOpts();
    }
    function run() {
      if (S.amt == null || anim) return;
      if (S.t >= 30) S.t = 0;
      var from = S.t, t0 = null, dur = RM ? 1 : 3600 * (30 - from) / 30;
      fb.innerHTML = '';
      function frame(ts) { if (t0 == null) t0 = ts; var p = clamp((ts - t0) / dur, 0, 1); S.t = lerp(from, 30, p); drawClock(); if (p < 1) anim = requestAnimationFrame(frame); else { anim = null; S.t = 30; save(); drawClock(); landed(); } }
      anim = requestAnimationFrame(frame);
    }
    runB.addEventListener('click', run);
    g.querySelector('.nc-ck-reset').addEventListener('click', function () { if (anim) { cancelAnimationFrame(anim); anim = null; } S.t = 0; save(); fb.innerHTML = ''; drawClock(); drawOpts(); });
    $$('.nc-ck-amts .nc-opt', g).forEach(function (b) { b.addEventListener('click', function () { if (anim) return; S.amt = +b.dataset.i; S.t = 0; save(); fb.innerHTML = ''; drawClock(); drawOpts(); }); });
    $$('.nc-ck-beats .nc-opt', g).forEach(function (b) { b.addEventListener('click', function () { if (anim) return; S.beats = b.dataset.k; S.t = 0; save(); fb.innerHTML = ''; drawClock(); drawOpts(); }); });
    // drag the hand around the clock face (0 to 30 minutes)
    var dr = false;
    function fromE(e) { var r = face.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; var a = Math.atan2(x, -y); if (a < 0) a += 2 * Math.PI; return a / (2 * Math.PI) * 60; }
    face.addEventListener('pointerdown', function (e) { if (S.amt == null) { fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(K.pickFirst) + '</span>'; return; } if (anim) return; e.preventDefault(); dr = true; try { face.setPointerCapture(e.pointerId); } catch (x) {} var m = fromE(e); if (m <= 32) { S.t = clamp(m, 0, 30); drawClock(); } });
    face.addEventListener('pointermove', function (e) { if (!dr) return; var m = fromE(e); if (m > 45) m = 0; if (m > 30) m = 30; if (m >= S.t - 8) S.t = clamp(m, 0, 30); drawClock(); });
    function up() { if (!dr) return; dr = false; save(); if (S.t >= 29.5) { S.t = 30; drawClock(); landed(); } }
    face.addEventListener('pointerup', up); face.addEventListener('pointercancel', up);
    face.addEventListener('keydown', function (e) { if (S.amt == null) return; var d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 5 : (e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -5 : 0); if (!d) return; e.preventDefault(); S.t = clamp(S.t + d, 0, 30); save(); drawClock(); if (S.t >= 30) landed(); });
    $$('.nc-ck-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = K.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); drawOpts(); note('⏱ Part 1 done. Harvey\'s math says the blood goes around and around.'); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-ck-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    EXTRA_LINES.push(function () { var best = 0; Object.keys(S.ran || {}).forEach(function (k) { best = Math.max(best, S.ran[k]); }); return ['--- PART 1: HARVEY\'S HALF HOUR ---', best ? 'Most blood in half an hour in my runs: ' + (best < 10 ? best.toFixed(1) : Math.round(best)) + ' liters (an adult body holds about ' + BODY + ' liters)' : '(not run yet)']; });
    drawClock(); drawOpts();
  }

  /* ───────────── 19.02 Part 2 game: keep the gauges up (heart AND lungs must speed up together), plus the breath-out jar ───────────── */
  function buildGauge() {
    var G = D.gauge; if (!G) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.gg = store.gg || {}; var S = store.gg; S.ok = S.ok || {}; S.jar = S.jar || {};
    if (!S.act) S.act = G.acts[0].k; if (S.hr == null) S.hr = G.start.hr; if (S.br == null) S.br = G.start.br;
    var O = D.organs;
    var g = mk('div', 'nc-g nc-gg');
    g.innerHTML = gameHead(G.kicker, G.title) + '<p class="nc-p">' + esc(G.intro) + '</p>' + job(G.job) +
      '<div class="nc-gg-acts" role="tablist">' + G.acts.map(function (a) { return '<button type="button" class="nc-opt nc-gg-act" data-k="' + a.k + '" role="tab">' + a.icon + ' ' + esc(a.t) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-gg-stage">' +
        '<div class="nc-gg-photo"><img src="' + esc(G.img) + '" alt="' + esc(G.alt) + '" draggable="false"><span class="nc-gg-tag"></span></div>' +
        '<div class="nc-gg-ctl">' +
          '<label class="nc-gg-row">' + organChip(O, 'heart', 'nc-ko-chip sm') + '<span class="nc-gg-l">' + esc(G.hrLabel) + ' <b class="nc-gg-hr"></b></span><input type="range" class="nc-gg-hrs" min="' + G.hrRange[0] + '" max="' + G.hrRange[1] + '" step="5" aria-label="' + esc(G.hrLabel) + '"></label>' +
          '<label class="nc-gg-row">' + organChip(O, 'lungs', 'nc-ko-chip sm') + '<span class="nc-gg-l">' + esc(G.brLabel) + ' <b class="nc-gg-br"></b></span><input type="range" class="nc-gg-brs" min="' + G.brRange[0] + '" max="' + G.brRange[1] + '" step="2" aria-label="' + esc(G.brLabel) + '"></label>' +
          '<div class="nc-gg-meter">' + organChip(O, 'muscles', 'nc-ko-chip sm') + '<div class="nc-gg-mbox"><div class="nc-gg-ml">' + esc(G.meterLabel) + '</div><div class="nc-gg-bar"><i></i><span class="nc-gg-goal"></span></div><div class="nc-gg-state" aria-live="polite"></div></div></div>' +
        '</div>' +
      '</div>' +
      '<div class="nc-ko-score nc-gg-score"></div>' +
      '<div class="nc-reveal nc-gg-jar"><h5>' + esc(G.jar.title) + '</h5><p class="nc-p">' + esc(G.jar.intro) + '</p>' +
        '<div class="nc-gg-jars"><figure><div class="nc-gg-dots in"></div><figcaption>' + esc(G.jar.inLabel) + '</figcaption></figure><figure><div class="nc-gg-dots out"></div><figcaption>' + esc(G.jar.outLabel) + '</figcaption></figure></div>' +
        '<div class="nc-gg-key"><span><i class="o2"></i>' + esc(G.jar.keyO2) + '</span><span><i class="co2"></i>' + esc(G.jar.keyCO2) + '</span><span><i class="n2"></i>' + esc(G.jar.keyOther) + '</span></div>' +
        '<label class="nc-gg-row nc-gg-guess"><span class="nc-gg-l">' + esc(G.jar.guessLabel) + ' <b class="nc-gg-gv"></b></span><input type="range" class="nc-gg-gs" min="0" max="21" step="1" aria-label="' + esc(G.jar.guessLabel) + '"></label>' +
        '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-gg-blow">' + esc(G.jar.btn) + '</button><button type="button" class="nc-cup-edit nc-gg-jreset" hidden>↺ Breathe in again and guess again</button></div>' +
        '<div class="nc-fb nc-gg-jfb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-gg-reset">↺ Start the runner over</button>' +
      '<details class="nc-why"><summary>' + esc(G.whyTitle) + '</summary><p class="nc-p">' + esc(G.why) + '</p></details>' +
      '<p class="nc-credit">' + esc(G.credit) + '</p>';
    body.appendChild(g);
    var hrS = g.querySelector('.nc-gg-hrs'), brS = g.querySelector('.nc-gg-brs'), bar = g.querySelector('.nc-gg-bar i'), goal = g.querySelector('.nc-gg-goal'), state = g.querySelector('.nc-gg-state'), score = g.querySelector('.nc-gg-score'), tag = g.querySelector('.nc-gg-tag');
    var level = 0.6, green = 0, timer = null;
    function A() { return G.acts.filter(function (a) { return a.k === S.act; })[0]; }
    function supply() { var a = A(); return Math.min(S.hr / a.hr, S.br / a.br); }
    function verdict() {
      var a = A(), h = S.hr / a.hr, b = S.br / a.br;
      if (a.maxHr && (S.hr > a.maxHr || S.br > a.maxBr)) return ['waste', G.msgWaste];
      if (h >= 1 && b >= 1) return ['ok', G.msgOk];
      if (h >= 1 && b < 1) return ['lowbr', G.msgLowBr];
      if (b >= 1 && h < 1) return ['lowhr', G.msgLowHr];
      return ['low', G.msgLow];
    }
    function doneN() { return G.acts.filter(function (a) { return S.ok[a.k]; }).length; }
    function drawAll() {
      $$('.nc-gg-act', g).forEach(function (b) { var k = b.dataset.k; b.classList.toggle('sel', k === S.act); b.classList.toggle('ok', !!S.ok[k]); b.setAttribute('aria-selected', String(k === S.act)); });
      hrS.value = S.hr; brS.value = S.br;
      g.querySelector('.nc-gg-hr').textContent = S.hr; g.querySelector('.nc-gg-br').textContent = S.br;
      tag.textContent = A().icon + ' ' + A().t;
      var n = doneN(), all = n >= G.acts.length;
      score.textContent = n + ' of ' + G.acts.length + ' kept in the green' + (all ? ' ✓' : '');
      var J = S.jar;
      g.querySelector('.nc-gg-gs').value = J.guess == null ? 0 : J.guess;
      g.querySelector('.nc-gg-gv').textContent = J.guess == null ? '?' : J.guess;
      g.querySelector('.nc-gg-blow').hidden = !!J.shown; g.querySelector('.nc-gg-jreset').hidden = !J.shown;
      dots(g.querySelector('.nc-gg-dots.in'), G.jar.inAir);
      dots(g.querySelector('.nc-gg-dots.out'), J.shown ? G.jar.outAir : null);
      if (J.shown) g.querySelector('.nc-gg-jfb').innerHTML = '✅ ' + esc((J.guess <= G.jar.lowGuess ? G.jar.winLow : G.jar.win).replace('{g}', J.guess));
      g.classList.toggle('nc-done', all && !!J.shown);
      refresh();
    }
    function dots(el, mix) {
      if (!mix) { el.innerHTML = '<span class="nc-gg-q">?</span>'; el.classList.add('empty'); return; }
      el.classList.remove('empty');
      var h = ''; for (var i = 0; i < 100; i++) h += '<i class="' + (i < mix.o2 ? 'o2' : (i < mix.o2 + mix.co2 ? 'co2' : 'n2')) + '"></i>';
      el.innerHTML = h;
    }
    function tick() {
      if (!g.offsetParent || document.hidden) return;
      var s = supply(), v = verdict(), a = A();
      var target = v[0] === 'ok' ? 0.9 : clamp(0.9 * s - (v[0] === 'waste' ? 0 : 0.15), 0.05, 0.9);
      if (v[0] === 'waste') target = 0.95;
      level += (target - level) * 0.18;
      bar.style.width = (level * 100).toFixed(1) + '%';
      bar.className = level >= 0.75 ? 'green' : (level >= 0.5 ? 'yellow' : 'red');
      goal.style.left = '75%';
      state.innerHTML = (v[0] === 'ok' ? '✓ ' : '🤔 ') + esc(v[1]);
      state.className = 'nc-gg-state ' + (v[0] === 'ok' ? 'ok' : 'no');
      if (v[0] === 'ok' && level >= 0.75) {
        green += 0.15;
        if (green >= G.holdSec && !S.ok[a.k]) {
          S.ok[a.k] = 1; save(); ping(); drawAll();
          var next = G.acts.filter(function (x) { return !S.ok[x.k]; })[0];
          state.innerHTML = '✅ ' + esc(a.win) + (next ? ' ' + esc(G.nextHint.replace('{a}', next.t.toLowerCase())) : '');
          if (!next && !S.noted) { S.noted = 1; save(); bind({ gauge: 1 }); }
        }
      } else green = 0;
    }
    timer = setInterval(tick, 150);
    hrS.addEventListener('input', function () { S.hr = +hrS.value; save(); green = 0; drawAll(); });
    brS.addEventListener('input', function () { S.br = +brS.value; save(); green = 0; drawAll(); });
    $$('.nc-gg-act', g).forEach(function (b) { b.addEventListener('click', function () { S.act = b.dataset.k; save(); green = 0; drawAll(); }); });
    var gs = g.querySelector('.nc-gg-gs');
    gs.addEventListener('input', function () { if (S.jar.shown) return; S.jar.guess = +gs.value; save(); drawAll(); });
    g.querySelector('.nc-gg-blow').addEventListener('click', function () {
      var J = S.jar; if (J.guess == null) { g.querySelector('.nc-gg-jfb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(G.jar.guessFirst) + '</span>'; return; }
      J.shown = 1; save(); ping(); drawAll();
    });
    g.querySelector('.nc-gg-jreset').addEventListener('click', function () { S.jar = {}; save(); g.querySelector('.nc-gg-jfb').innerHTML = ''; drawAll(); });
    g.querySelector('.nc-gg-reset').addEventListener('click', function () { S.ok = {}; S.act = G.acts[0].k; S.hr = G.start.hr; S.br = G.start.br; S.noted = 0; save(); green = 0; level = 0.6; drawAll(); });
    EXTRA_LINES.push(function () { return ['--- PART 2: KEEP THE GAUGES UP ---', doneN() + ' of ' + G.acts.length + ' activities kept in the green' + (S.jar.shown ? ' · My guess for oxygen left in a breath out: ' + S.jar.guess + ' of 21 (real: about ' + G.jar.outAir.o2 + ')' : '')]; });
    drawAll();
  }

  /* ───────────── 19.02 Part 3 game: peek under the box (a lens over the model shows what it leaves out) ───────────── */
  function buildPeek() {
    var P = D.peek; if (!P) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.pk = store.pk || {}; var S = store.pk; S.seen = S.seen || {};
    var O = D.organs;
    var g = mk('div', 'nc-g nc-pk');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-pk-board">' + P.boxes.map(function (b, i) {
        return '<button type="button" class="nc-pk-box" data-i="' + i + '" aria-label="' + esc(P.peekLabel.replace('{b}', b.name)) + '"><span class="nc-pk-imgs">' + b.organs.map(function (k) { return '<img src="' + esc(O[k].img) + '" alt="" draggable="false">'; }).join('') + '</span><b>' + esc(b.name) + '</b><small>' + esc(b.sys) + '</small><span class="nc-pk-tick" aria-hidden="true">🔍</span></button>' +
          (i < P.boxes.length - 1 ? '<span class="nc-pk-arrow" aria-hidden="true">' + esc(P.arrows[i]) + '</span>' : '');
      }).join('') +
      '<div class="nc-pk-lens" aria-hidden="true"><span></span></div></div>' +
      '<div class="nc-pk-found" aria-live="polite"></div>' +
      '<div class="nc-ko-score nc-pk-score"></div>' +
      '<div class="nc-pk-ask" hidden><div class="nc-q">' + esc(P.ask) + '</div><div class="nc-opts">' + P.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-pk-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-pk-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-pk-reset">↺ Put the lens away and start again</button>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>';
    body.appendChild(g);
    var board = g.querySelector('.nc-pk-board'), lens = g.querySelector('.nc-pk-lens'), lensIn = lens.querySelector('span'), found = g.querySelector('.nc-pk-found'), score = g.querySelector('.nc-pk-score');
    var cur = -1, dwell = null;
    function drawAll() {
      var n = Object.keys(S.seen).length, all = n >= P.boxes.length;
      $$('.nc-pk-box', g).forEach(function (b) { b.classList.toggle('seen', !!S.seen[b.dataset.i]); b.classList.toggle('now', +b.dataset.i === cur); });
      score.textContent = n + ' of ' + P.boxes.length + ' boxes peeked under' + (all ? ' ✓' : '');
      g.querySelector('.nc-pk-ask').hidden = !all;
      g.classList.toggle('nc-done', !!S.answered);
      if (S.answered) { $$('.nc-pk-o', g).forEach(function (b) { b.classList.toggle('ok', !!P.opts[+b.dataset.i].ok); }); g.querySelector('.nc-pk-afb').innerHTML = '✅ ' + esc(P.win); }
    }
    function showFound(i) {
      var b = P.boxes[i];
      found.innerHTML = '<div class="nc-pk-card"><img src="' + esc(b.img) + '" alt="' + esc(b.alt) + '"><div><div class="nc-pk-k">' + esc(P.underLabel.replace('{b}', b.name)) + '</div><p class="nc-p">' + esc(b.text) + '</p><p class="nc-credit">' + esc(b.credit) + '</p></div></div>';
    }
    function peek(i) {
      if (i === cur) return; cur = i; clearTimeout(dwell);
      if (i < 0) { lens.classList.remove('on'); drawAll(); return; }
      lens.classList.add('on'); lensIn.style.backgroundImage = 'url("' + P.boxes[i].img + '")';
      dwell = setTimeout(function () { if (!S.seen[i]) { S.seen[i] = 1; save(); ping(); if (Object.keys(S.seen).length === P.boxes.length) bind({ peek: 1 }); } showFound(i); drawAll(); }, RM ? 0 : 450);
      drawAll();
    }
    function moveLens(x, y) { lens.style.left = x + 'px'; lens.style.top = y + 'px'; }
    function boxAt(cx, cy) {
      var hit = -1;
      $$('.nc-pk-box', g).forEach(function (b) { var r = b.getBoundingClientRect(); if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) hit = +b.dataset.i; });
      return hit;
    }
    var dr = false;
    board.addEventListener('pointerdown', function (e) {
      e.preventDefault(); dr = true; try { board.setPointerCapture(e.pointerId); } catch (x) {}
      var r = board.getBoundingClientRect(); moveLens(e.clientX - r.left, e.clientY - r.top); peek(boxAt(e.clientX, e.clientY));
    });
    board.addEventListener('pointermove', function (e) {
      if (!dr && e.pointerType !== 'mouse') return;
      var r = board.getBoundingClientRect(); moveLens(e.clientX - r.left, e.clientY - r.top); peek(boxAt(e.clientX, e.clientY));
    });
    function up() { dr = false; }
    board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);
    board.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !dr) { clearTimeout(dwell); cur = -1; lens.classList.remove('on'); drawAll(); } });
    $$('.nc-pk-box', g).forEach(function (b) { b.addEventListener('keydown', function (e) { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); var i = +b.dataset.i, r = b.getBoundingClientRect(), br = board.getBoundingClientRect(); moveLens(r.left - br.left + r.width / 2, r.top - br.top + r.height / 2); cur = -2; peek(i); }); });
    $$('.nc-pk-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = P.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); drawAll(); note('🔍 Part 3 done. A good model leaves things out on purpose.'); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-pk-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    g.querySelector('.nc-pk-reset').addEventListener('click', function () { store.pk = S = { seen: {} }; save(); cur = -1; lens.classList.remove('on'); found.innerHTML = ''; g.querySelector('.nc-pk-afb').innerHTML = ''; $$('.nc-pk-o', g).forEach(function (b) { b.classList.remove('ok'); }); drawAll(); });
    var last = Object.keys(S.seen).map(Number).sort().pop(); if (last != null) showFound(last);
    drawAll();
  }

  /* ───────────── 19.02 Part 4: the pulse lab (timers + tap counters fill the data table) ───────────── */
  function buildLab() {
    var L = D.lab; if (!L) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">⏱️</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(L.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(L.intro) + '</p><div class="nc-g nc-lb"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-lb');
    store.lb = store.lb || {}; var S = store.lb;
    g.innerHTML = gameHead(L.kicker, L.title) +
      '<div class="nc-lb-how"><img src="' + esc(L.img) + '" alt="' + esc(L.alt) + '"><div><p class="nc-p">' + esc(L.how) + '</p><p class="nc-p nc-lb-safe">🌱 ' + esc(L.safe) + '</p><p class="nc-credit">' + esc(L.credit) + '</p></div></div>' +
      '<ol class="nc-lb-steps">' + L.steps.map(function (s, i) {
        if (s.move) return '<li class="nc-lb-step" data-s="' + i + '"><b>' + esc(s.t) + '</b><p class="nc-p">' + esc(s.text) + '</p><div class="nc-lb-timer"><button type="button" class="nc-btn nc-lb-mv">▶ Start the 1-minute timer</button><span class="nc-lb-left" aria-live="polite"></span><span class="nc-lb-bar"><i></i></span></div></li>';
        return '<li class="nc-lb-step" data-s="' + i + '"><b>' + esc(s.t) + '</b><p class="nc-p">' + esc(s.text) + '</p>' + s.counts.map(function (c) {
          return '<div class="nc-lb-ct" data-k="' + c.k + '" data-sec="' + c.sec + '"><div class="nc-lb-ctl"><span class="nc-lb-cl">' + esc(c.label) + '</span><button type="button" class="nc-cup-edit nc-lb-go">▶ Start ' + c.sec + ' seconds</button><span class="nc-lb-left" aria-live="polite"></span></div>' +
            '<div class="nc-lb-tapr"><button type="button" class="nc-lb-tap" disabled>' + esc(c.tap) + '</button><label class="nc-lb-num">' + esc(L.countLabel) + ' <input type="number" inputmode="numeric" min="0" max="' + c.max + '" class="nc-lb-in"></label></div></div>';
        }).join('') + '</li>';
      }).join('') + '</ol>' +
      '<div class="nc-lb-table"></div>' +
      '<div class="nc-fb nc-lb-fb" aria-live="polite"></div>' +
      '<button type="button" class="nc-cup-edit nc-lb-reset">↺ Clear my data and measure again</button>';
    var running = null;
    function val(k) { return S[k] == null || S[k] === '' ? null : +S[k]; }
    function per(k, m) { var v = val(k); return v == null ? null : v * m; }
    function done() { return ['hr0', 'br0', 'hr1', 'br1'].every(function (k) { return val(k) != null; }); }
    function drawTable() {
      var rows = [[L.rows[0], val('hr0'), val('hr1')], [L.rows[1], per('hr0', 4), per('hr1', 4)], [L.rows[2], val('br0'), val('br1')]];
      function c(v) { return v == null ? '–' : v; }
      function d(a, b) { return a == null || b == null ? '–' : (b - a > 0 ? '+' : '') + (b - a); }
      g.querySelector('.nc-lb-table').innerHTML = '<div class="nc-lb-tk">📋 ' + esc(L.tableTitle) + '</div><table><thead><tr><th></th><th>' + esc(L.cols[0]) + '</th><th>' + esc(L.cols[1]) + '</th><th>' + esc(L.cols[2]) + '</th></tr></thead><tbody>' +
        rows.map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + c(r[1]) + '</td><td>' + c(r[2]) + '</td><td>' + d(r[1], r[2]) + '</td></tr>'; }).join('') + '</tbody></table>';
      $$('.nc-lb-ct', g).forEach(function (ct) { var k = ct.dataset.k, inp = $('.nc-lb-in', ct); if (document.activeElement !== inp) inp.value = val(k) == null ? '' : val(k); ct.classList.toggle('ok', val(k) != null); });
      var mv = $('.nc-lb-step [class*="nc-lb-mv"]', g); if (mv) { mv.textContent = S.moved ? '↺ Start the 1-minute timer again' : '▶ Start the 1-minute timer'; mv.closest('.nc-lb-step').classList.toggle('ok', !!S.moved); }
      var fb = g.querySelector('.nc-lb-fb'), hr0 = per('hr0', 4), hr1 = per('hr1', 4);
      if (done()) {
        if (hr0 < L.sane[0] || hr0 > L.sane[1] || hr1 < L.sane[0] || hr1 > L.sane[1]) fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(L.odd) + '</span>';
        else if (hr1 <= hr0) fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(L.noRise) + '</span>';
        else fb.innerHTML = '✅ ' + esc(L.win.replace('{a}', hr0).replace('{b}', hr1).replace('{d}', hr1 - hr0));
      } else fb.innerHTML = '';
      g.classList.toggle('nc-done', done());
      if (done() && !S.bound) { S.bound = 1; save(); bind({ pulse: { rest: hr0, after: hr1, brRest: val('br0'), brAfter: val('br1') } }); var bt = store.bt || {}; if (bt.saved && !bt.revealed) { bt.revealed = 1; store.bt = bt; save(); document.dispatchEvent(new Event('nc:bt')); } note('⏱ Your pulse data is saved. Now load the arrows in your model.'); }
      document.dispatchEvent(new Event('nc:lab'));
      savedChip(); refresh();
    }
    function stopRun() { if (!running) return; clearInterval(running.iv); running.ct.classList.remove('run'); $('.nc-lb-tap', running.ct) && ($('.nc-lb-tap', running.ct).disabled = true); running = null; }
    $$('.nc-lb-ct', g).forEach(function (ct) {
      var k = ct.dataset.k, sec = +ct.dataset.sec, go = $('.nc-lb-go', ct), tap = $('.nc-lb-tap', ct), left = $('.nc-lb-left', ct), inp = $('.nc-lb-in', ct), n = 0;
      go.addEventListener('click', function () {
        stopRun(); n = 0; S[k] = 0; save(); var end = Date.now() + sec * 1000;
        ct.classList.add('run'); tap.disabled = false; tap.focus(); left.textContent = sec + ' s'; go.textContent = '↺ Start over';
        running = { ct: ct, iv: setInterval(function () {
          var s = Math.ceil((end - Date.now()) / 1000);
          if (s <= 0) { stopRun(); left.textContent = '⏱ Time! You counted ' + n + '.'; ping(); drawTable(); return; }
          left.textContent = s + ' s';
        }, 200) };
        drawTable();
      });
      tap.addEventListener('pointerdown', function (e) { e.preventDefault(); if (!running || running.ct !== ct) return; n++; S[k] = n; save(); tap.classList.remove('hit'); void tap.offsetWidth; tap.classList.add('hit'); inp.value = n; });
      tap.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tap.dispatchEvent(new PointerEvent('pointerdown')); } });
      inp.addEventListener('input', function () { var v = inp.value === '' ? null : clamp(Math.round(+inp.value), 0, +inp.max); S[k] = v; save(); drawTable(); });
    });
    var mv = $('.nc-lb-mv', g);
    if (mv) mv.addEventListener('click', function () {
      var step = mv.closest('.nc-lb-step'), left = $('.nc-lb-left', step), barI = $('.nc-lb-bar i', step), end = Date.now() + 60000;
      mv.disabled = true;
      var iv = setInterval(function () {
        var s = Math.ceil((end - Date.now()) / 1000); barI.style.width = ((60 - s) / 60 * 100) + '%';
        if (s <= 0) { clearInterval(iv); mv.disabled = false; left.textContent = L.moveDone; S.moved = 1; save(); ping(); drawTable(); return; }
        left.textContent = s + ' s · ' + L.keepMoving;
      }, 250);
    });
    g.querySelector('.nc-lb-reset').addEventListener('click', function () { stopRun(); ['hr0', 'br0', 'hr1', 'br1', 'moved', 'bound'].forEach(function (k) { delete S[k]; }); save(); $$('.nc-lb-left', g).forEach(function (e) { e.textContent = ''; }); $$('.nc-lb-go', g).forEach(function (b) { b.textContent = b.textContent.replace('↺ Start over', '▶ Start ' + b.closest('.nc-lb-ct').dataset.sec + ' seconds'); }); drawTable(); });
    function savedChip() {
      var np = $('.nc-np-head'); if (!np) return; var el = $('.nc-lb-saved', np);
      if (!done()) { if (el) el.remove(); return; }
      if (!el) { el = mk('div', 'nc-dw-saved nc-lb-saved'); np.appendChild(el); }
      el.innerHTML = '<span>📓 ' + esc(L.savedLabel) + '</span> <b>' + per('hr0', 4) + ' → ' + per('hr1', 4) + '</b> ' + esc(L.savedUnit) + ' · ' + esc(L.savedBreaths) + ' <b>' + val('br0') + ' → ' + val('br1') + '</b>';
    }
    setTimeout(savedChip, 0);
    EXTRA_LINES.push(function () { return ['--- PART 4: MY PULSE DATA ---', done() ? 'Heartbeats per minute: at rest ' + per('hr0', 4) + ', after 1 minute of exercise ' + per('hr1', 4) + ' (change ' + (per('hr1', 4) - per('hr0', 4)) + ') · Breaths in 30 seconds: at rest ' + val('br0') + ', after ' + val('br1') : '(not measured yet)']; });
    drawTable();
  }

  /* ───────────── 19.02 Part 4 game: load the arrows (put the right cargo on each arrow of a body-systems model) ───────────── */
  function buildCargo() {
    var C = D.cargo; if (!C) return;
    var lab = $('.nc-lb'); if (!lab) throw new Error('cargo needs the lab');
    var O = D.organs;
    store.cg = store.cg || {}; var S = store.cg; S.load = S.load || {};
    var g = mk('div', 'nc-g nc-cg');
    function boxH(b) { var x = C.boxes[b]; return '<span class="nc-cg-box"><span class="nc-pk-imgs">' + x.organs.map(function (k) { return '<img src="' + esc(O[k].img) + '" alt="" draggable="false">'; }).join('') + '</span><b>' + esc(x.name) + '</b><small>' + esc(x.sys) + '</small></span>'; }
    g.innerHTML = gameHead(C.kicker, C.title) + '<p class="nc-p">' + esc(C.intro) + '</p>' + job(C.job) +
      '<div class="nc-cg-tray" role="group" aria-label="Cargo tags">' + C.tags.map(function (t) { return '<button type="button" class="nc-cg-tag" data-t="' + t.k + '" draggable="false">' + t.icon + ' ' + esc(t.t) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-cg-model">' + C.arrows.map(function (a, i) {
        return '<div class="nc-cg-row" data-i="' + i + '">' + boxH(a.from) + '<button type="button" class="nc-cg-slot" data-i="' + i + '" aria-label="' + esc(C.slotLabel.replace('{a}', C.boxes[a.from].name).replace('{b}', C.boxes[a.to].name)) + '"><span class="nc-cg-load"></span><span class="nc-cg-head" aria-hidden="true">➜</span></button>' + boxH(a.to) + '</div>';
      }).join('') + '</div>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-cg-check">✓ Check my model</button><button type="button" class="nc-cup-edit nc-cg-clear">↺ Unload every arrow</button></div>' +
      '<div class="nc-fb nc-cg-fb" aria-live="polite"></div>' +
      '<div class="nc-reveal nc-cg-cmp" hidden><h5>' + esc(C.compareTitle) + '</h5><div class="nc-mt-rows nc-cg-rows"></div></div>' +
      '<div class="nc-wow nc-cg-wow" hidden><div class="nc-wow-k">The twist</div><blockquote class="nc-wow-q">' + esc(C.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(C.twist.line) + '</p><p class="nc-wow-chain">' + esc(C.twist.chain) + '</p></div>';
    after(lab, g);
    putKeeper('k-part4', lab.querySelector('.nc-g-t'), 'after');
    var held = null, fb = g.querySelector('.nc-cg-fb');
    function tagOf(k) { return C.tags.filter(function (t) { return t.k === k; })[0]; }
    function drawAll() {
      $$('.nc-cg-tag', g).forEach(function (b) { b.classList.toggle('held', b.dataset.t === held); b.setAttribute('aria-pressed', String(b.dataset.t === held)); });
      $$('.nc-cg-slot', g).forEach(function (s) {
        var i = +s.dataset.i, L = S.load[i] || [];
        s.querySelector('.nc-cg-load').innerHTML = L.length ? L.map(function (k) { var t = tagOf(k); return '<span class="nc-cg-chip" data-t="' + k + '">' + t.icon + ' ' + esc(t.t) + ' <i aria-hidden="true">✕</i></span>'; }).join('') : '<span class="nc-cg-empty">' + esc(held ? C.dropHere : C.empty) + '</span>';
        s.classList.toggle('full', !!L.length); s.classList.toggle('ready', !!held && !S.ok);
        s.disabled = !!S.ok;
      });
      g.querySelector('.nc-cg-check').hidden = !!S.ok; g.querySelector('.nc-cg-clear').hidden = !!S.ok;
      g.classList.toggle('nc-done', !!S.ok);
      g.querySelector('.nc-cg-cmp').hidden = !S.ok; g.querySelector('.nc-cg-wow').hidden = !S.ok;
      if (S.ok) { fb.innerHTML = '✅ ' + esc(C.win); compare(); }
      refresh();
    }
    function compare() {
      var bt = store.bt || {}, lb = store.lb || {}, real = lb.hr1 != null ? lb.hr1 * 4 : null, rest = lb.hr0 != null ? lb.hr0 * 4 : null;
      var rows = [[C.rows[0], bt.saved ? bt.bpm + ' ' + C.unit : '(not saved)', real != null ? real + ' ' + C.unit : C.noData],
        [C.rows[1], bt.saved && rest != null ? (bt.bpm > rest ? C.upYes : C.upNo) : '(not saved)', rest != null && real != null ? (real > rest ? C.evUp.replace('{d}', real - rest) : C.evFlat) : C.noData]];
      g.querySelector('.nc-cg-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>You predicted</span><span>The evidence</span></div>' + rows.map(function (r) { return '<div class="nc-mt-r"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span><span class="nc-mt-ev">' + esc(r[2]) + '</span></div>'; }).join('');
    }
    function put(i, k) {
      if (S.ok) return; var L = S.load[i] = S.load[i] || [], j = L.indexOf(k);
      if (j > -1) L.splice(j, 1); else { if (L.length >= 2) L.shift(); L.push(k); }
      save(); fb.innerHTML = ''; drawAll();
    }
    $$('.nc-cg-tag', g).forEach(function (b) {
      b.addEventListener('click', function () { if (S.ok || b._dragged) return; held = b.dataset.t; drawAll(); });
      // drag a tag onto an arrow
      b.addEventListener('pointerdown', function (e) {
        if (S.ok || e.pointerType === 'mouse' && e.button) return;
        var sx = e.clientX, sy = e.clientY, ghost = null, k = b.dataset.t;
        function mv(ev) {
          if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return;
          if (!ghost) { ghost = mk('span', 'nc-cg-ghost', b.innerHTML); document.body.appendChild(ghost); held = k; drawAll(); }
          ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
        }
        function upE(ev) {
          document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', upE);
          if (!ghost) return; ghost.remove();
          var el = document.elementFromPoint(ev.clientX, ev.clientY), s = el && el.closest && el.closest('.nc-cg-slot');
          if (s && g.contains(s)) { put(+s.dataset.i, k); held = null; drawAll(); }
          b._dragged = true; setTimeout(function () { b._dragged = false; }, 0);
        }
        document.addEventListener('pointermove', mv); document.addEventListener('pointerup', upE);
      });
    });
    $$('.nc-cg-slot', g).forEach(function (s) {
      s.addEventListener('click', function (e) {
        var i = +s.dataset.i, chip = e.target.closest && e.target.closest('.nc-cg-chip');
        if (chip && !held) { put(i, chip.dataset.t); return; }
        if (!held) { fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(C.pickTag) + '</span>'; return; }
        put(i, held);
      });
    });
    g.querySelector('.nc-cg-clear').addEventListener('click', function () { S.load = {}; held = null; save(); fb.innerHTML = ''; drawAll(); });
    g.querySelector('.nc-cg-check').addEventListener('click', function () {
      for (var i = 0; i < C.arrows.length; i++) {
        var a = C.arrows[i], L = S.load[i] || [];
        var wrong = L.filter(function (k) { return a.need.indexOf(k) < 0; })[0];
        if (wrong) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc((a.wrong && a.wrong[wrong]) || C.wrongHint) + '</span>'; flash(i); return; }
        if (L.length < a.need.length) { ping(true); var miss = C.arrows.filter(function (x, j) { return (S.load[j] || []).length < x.need.length; }).length; fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc((L.length ? a.more : a.hint) || C.wrongHint) + ' ' + esc(C.missCount.replace('{n}', miss)) + '</span>'; flash(i); return; }
      }
      S.ok = 1; held = null; save(); ping(); bind({ model: S.load }); drawAll();
      note('🧩 Part 4 done. Your model shows the whole team.');
    });
    function flash(i) { var r = $('.nc-cg-row[data-i="' + i + '"]', g); if (!r) return; r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); }
    document.addEventListener('nc:lab', function () { if (S.ok) compare(); });
    EXTRA_LINES.push(function () { return ['--- PART 4: MY BOX-AND-ARROW MODEL ---', S.ok ? C.arrows.map(function (a, i) { return C.boxes[a.from].name + ' → ' + C.boxes[a.to].name + ': ' + (S.load[i] || []).map(function (k) { return tagOf(k).t; }).join(' + '); }).join(' | ') : '(not checked yet)']; });
    drawAll();
  }

  /* ───────────── 20.01 Warm-Up: Stack the weights (a solid rod and a hollow tube, same material: guess what each holds) ───────────── */
  var beamN = 0;
  function beamSVG(kind, w, load, bent, cls, thick) {
    // a shaded rod or tube resting on two blocks, with a stack of weights in the middle (a model)
    var tube = kind !== 'solid', th = thick || (tube ? 26 : 14), u = 'nc-bm' + (++beamN), y = 128, sag = bent ? 16 : 0, n = Math.min(load || 0, 20), stack = '';
    for (var i = 0; i < n; i++) stack += '<rect x="' + (w / 2 - 14) + '" y="' + (y - th / 2 - 9 - i * 7 + sag) + '" width="28" height="6.4" rx="1.6" fill="url(#' + u + 'w)" stroke="#2c3440" stroke-width=".6"/>';
    var mid = w / 2, L = 26, R = w - 26;
    var path = 'M' + L + ' ' + y + ' Q' + mid + ' ' + (y + sag * 2) + ' ' + R + ' ' + y;
    return '<svg class="' + (cls || '') + '" viewBox="0 0 ' + w + ' 186" aria-hidden="true"><defs>' +
      '<linearGradient id="' + u + 'g" gradientUnits="userSpaceOnUse" x1="0" y1="' + (y - th / 2) + '" x2="0" y2="' + (y + th / 2 + sag) + '"><stop offset="0" stop-color="#f3eee6"/><stop offset=".35" stop-color="#cfc6b8"/><stop offset=".7" stop-color="#9c9182"/><stop offset="1" stop-color="#6f665a"/></linearGradient>' +
      '<linearGradient id="' + u + 'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a96a8"/><stop offset=".5" stop-color="#4a5566"/><stop offset="1" stop-color="#2c3440"/></linearGradient>' +
      '<linearGradient id="' + u + 'b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a5a3a"/><stop offset="1" stop-color="#a8825a"/></linearGradient></defs>' +
      '<rect x="6" y="' + (y + th / 2) + '" width="34" height="44" rx="3" fill="url(#' + u + 'b)"/><rect x="' + (w - 40) + '" y="' + (y + th / 2) + '" width="34" height="44" rx="3" fill="url(#' + u + 'b)"/>' +
      '<path d="' + path + '" stroke="url(#' + u + 'g)" stroke-width="' + th + '" fill="none" stroke-linecap="butt"/>' +
      '<path d="' + path + '" stroke="rgba(255,255,255,.55)" stroke-width="2" fill="none" transform="translate(0,' + (-th / 2 + 3) + ')"/>' +
      (tube ? '<ellipse cx="' + L + '" cy="' + y + '" rx="5" ry="' + (th / 2) + '" fill="#b8ad9e" stroke="#6f665a"/><ellipse cx="' + L + '" cy="' + y + '" rx="3.2" ry="' + (th / 2 - 4) + '" fill="#3a332b"/>' :
        '<ellipse cx="' + L + '" cy="' + y + '" rx="3" ry="' + (th / 2) + '" fill="#b8ad9e" stroke="#6f665a"/>') +
      (bent ? '<path d="M' + (mid - 6) + ' ' + (y + sag * 2 - 4) + ' l5 8 l-3 4 l6 7" stroke="#c0392b" stroke-width="2.2" fill="none"/>' : '') +
      stack + '</svg>';
  }
  function buildStack() {
    var B = D.stack; if (!B) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var host = pred.closest('.response-q') || pred.parentNode;
    var card = host.closest('.activity-card') || host.parentNode;
    $$('.callout, .socratic-q', card).forEach(hide);
    store.sw = store.sw || {}; var S = store.sw;
    var g = mk('div', 'nc-g nc-sw');
    g.innerHTML = '<div class="nc-g-k">Warm-Up game</div><h4 class="nc-g-t">' + esc(B.title) + '</h4><p class="nc-p">' + esc(B.intro) + '</p>' + job(B.job) +
      '<div class="nc-sw-row">' + B.items.map(function (it, i) {
        return '<div class="nc-sw-item" data-k="' + it.k + '"><div class="nc-sw-name">' + esc(it.name) + '</div><div class="nc-sw-note">' + esc(it.note) + '</div>' +
          '<div class="nc-sw-pic"></div>' +
          '<div class="nc-sw-step"><button type="button" class="nc-cup-edit nc-sw-m" data-k="' + it.k + '" aria-label="One fewer weight for the ' + esc(it.name) + '">−</button>' +
          '<span class="nc-sw-n" aria-live="polite">–</span><button type="button" class="nc-cup-edit nc-sw-p" data-k="' + it.k + '" aria-label="One more weight for the ' + esc(it.name) + '">+</button></div>' +
          '<div class="nc-sw-u">' + esc(B.unit) + '</div></div>';
      }).join('') + '</div>' +
      '<p class="nc-credit">' + esc(B.model) + '</p>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-sw-save" disabled>🔒 Save my guess</button><button type="button" class="nc-cup-edit nc-sw-edit" hidden>✎ Change my guess</button></div>' +
      '<div class="nc-fb nc-sw-hint" aria-live="polite"></div>' +
      '<div class="nc-bet-seal nc-sw-seal" hidden></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(B.reasonPrompt) + '</label>';
    before(host, g);
    pred.placeholder = B.placeholder;
    var saveB = g.querySelector('.nc-sw-save'), editB = g.querySelector('.nc-sw-edit'), seal = g.querySelector('.nc-sw-seal'), hint = g.querySelector('.nc-sw-hint');
    function has() { return S.solid != null && S.tube != null; }
    PRED_LINE = function () { return ['--- WARM-UP: MY PREDICTION ---', S.saved ? 'Weights I guessed each one holds: solid rod ' + S.solid + ', hollow tube ' + S.tube : '(not saved yet)']; };
    function draw() {
      var saved = !!S.saved, locked = !!S.revealed;
      $$('.nc-sw-item', g).forEach(function (el) {
        var k = el.dataset.k, v = S[k];
        el.querySelector('.nc-sw-n').textContent = v == null ? '–' : v;
        el.querySelector('.nc-sw-pic').innerHTML = beamSVG(k, 300, v || 0, false, 'nc-sw-svg');
        $$('button', el).forEach(function (b) { b.disabled = saved; });
      });
      saveB.disabled = !has(); saveB.hidden = saved; editB.hidden = !saved || locked;
      hint.textContent = saved || has() ? '' : B.notYet;
      seal.hidden = !saved;
      seal.textContent = !saved ? '' : (locked ? B.lockedNote : B.saved).replace('{a}', S.solid).replace('{b}', S.tube);
      g.classList.toggle('nc-done', saved);
      refresh();
    }
    $$('.nc-sw-m, .nc-sw-p', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.saved) return; var k = b.dataset.k, v = S[k] == null ? 0 : S[k];
        S[k] = clamp(v + (b.classList.contains('nc-sw-p') ? 1 : -1), 0, B.max); save(); draw();
      });
    });
    saveB.addEventListener('click', function () { if (!has()) return; S.saved = 1; save(); ping(); bind({ prediction: { solid: S.solid, tube: S.tube } }); draw(); });
    editB.addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:sw', draw);
    draw();
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
  }

  /* ───────────── 20.01 Part 1 game: Grow the giant (make the animal bigger, thicken the bone until it holds) ───────────── */
  function buildGiant() {
    var G = D.giant; if (!G) return;
    var src = $('.nc-src'); var body = src ? src.parentNode : null; if (!body) throw new Error('giant needs the source');
    store.gt = store.gt || {}; var S = store.gt; S.fixed = S.fixed || {};
    if (!S.size) S.size = 1; if (!S.th) S.th = 1;
    var g = mk('div', 'nc-g nc-gt');
    g.innerHTML = gameHead(G.kicker, G.title) + '<p class="nc-p">' + esc(G.intro) + '</p>' + job(G.job) +
      '<div class="nc-gt-sizes" role="group" aria-label="Animal size">' + G.sizes.map(function (s) { return '<button type="button" class="nc-opt nc-gt-sz" data-s="' + s + '">' + (s === 1 ? 'Normal size' : s + ' times as tall') + '</button>'; }).join('') + '</div>' +
      '<div class="nc-gt-stage"><div class="nc-gt-animal"><img src="' + esc(G.img) + '" alt="' + esc(G.imgAlt) + '" draggable="false"><div class="nc-gt-lab"></div></div>' +
        '<div class="nc-gt-bonebox"><svg class="nc-gt-bone" viewBox="0 0 360 200" role="img" aria-label="A model of a leg bone"></svg><div class="nc-gt-state" aria-live="polite"></div></div></div>' +
      '<label class="nc-gt-sl">Bone thickness: <b class="nc-gt-tv"></b> times as thick<input type="range" class="nc-gt-th" min="1" max="' + G.maxThick + '" step="0.1"></label>' +
      '<div class="nc-gt-meter"><i></i><span class="nc-gt-mark" title="enough"></span></div>' +
      '<details class="nc-why"><summary>Why does a bigger animal need a thicker bone?</summary><p class="nc-p">' + esc(G.explain) + '</p></details>' +
      '<div class="nc-fb nc-gt-need"></div>' +
      '<div class="nc-gt-ask" hidden><div class="nc-q">' + esc(G.ask) + '</div><div class="nc-opts">' + G.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-gt-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-gt-afb" aria-live="polite"></div></div>' +
      '<div class="nc-reveal nc-gt-gal" hidden><img src="' + esc(G.galileo) + '" alt="' + esc(G.galileoAlt) + '"><p class="nc-p">' + esc(G.galileoCap) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-gt-reset">↺ Shrink the animal and start again</button>' +
      '<p class="nc-credit">' + esc(G.model) + '</p>';
    after(src, g);
    var sl = g.querySelector('.nc-gt-th'), svg = g.querySelector('.nc-gt-bone'), st = g.querySelector('.nc-gt-state'), img = g.querySelector('.nc-gt-animal img'), lab = g.querySelector('.nc-gt-lab');
    function ratio() { return (S.th * S.th) / Math.pow(S.size, 3); } // strength (thickness squared) vs weight (size cubed)
    function need(s) { return Math.pow(s, 1.5); }
    function stateOf() { var r = ratio(); return r >= 0.97 ? 'ok' : (r >= 0.6 ? 'bend' : 'snap'); }
    function boneSVG(len, th, state) {
      var L = 60 + len * 90, cx = 180, w = Math.min(14 * th, 92), x0 = cx - L / 2, x1 = cx + L / 2, k = Math.max(w * 0.9, 22), sag = state === 'bend' ? 10 : 0;
      var shaft = 'M' + (x0 + k * 0.8) + ' ' + (100 - w / 2) + ' Q' + cx + ' ' + (100 - w / 2 + sag) + ' ' + (x1 - k * 0.8) + ' ' + (100 - w / 2) + ' L' + (x1 - k * 0.8) + ' ' + (100 + w / 2) + ' Q' + cx + ' ' + (100 + w / 2 + sag) + ' ' + (x0 + k * 0.8) + ' ' + (100 + w / 2) + 'Z';
      var ends = [x0 + k * 0.55, x1 - k * 0.55].map(function (x) { return '<circle cx="' + x + '" cy="' + (100 - k * 0.42) + '" r="' + (k * 0.55) + '" fill="url(#nc-gt-bn)"/><circle cx="' + x + '" cy="' + (100 + k * 0.42) + '" r="' + (k * 0.55) + '" fill="url(#nc-gt-bn)"/>'; }).join('');
      var crack = state === 'snap' ? '<path d="M' + (cx - 4) + ' ' + (100 - w / 2 - 6) + ' l8 ' + (w * 0.35) + ' l-7 ' + (w * 0.3) + ' l9 ' + (w * 0.45 + 8) + '" stroke="#c0392b" stroke-width="3" fill="none" stroke-linejoin="round"/>' : '';
      return '<defs><linearGradient id="nc-gt-bn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf4e4"/><stop offset=".45" stop-color="#e6d6b8"/><stop offset="1" stop-color="#b59d78"/></linearGradient></defs>' +
        ends + '<path d="' + shaft + '" fill="url(#nc-gt-bn)" stroke="#9c8462" stroke-width="1.2"/>' +
        '<path d="M' + (x0 + k) + ' ' + (100 - w / 2 + 3) + ' L' + (x1 - k) + ' ' + (100 - w / 2 + 3) + '" stroke="rgba(255,255,255,.7)" stroke-width="2"/>' + crack;
    }
    function draw() {
      var s = S.size, state = stateOf();
      $$('.nc-gt-sz', g).forEach(function (b) { b.classList.toggle('sel', +b.dataset.s === s); b.classList.toggle('ok', !!S.fixed[b.dataset.s]); });
      sl.value = S.th; g.querySelector('.nc-gt-tv').textContent = (+S.th).toFixed(1);
      svg.innerHTML = boneSVG(s, S.th, state);
      img.style.width = (34 + s * 22) + '%';
      lab.textContent = s === 1 ? G.normalLabel : G.sizeLabel.replace('{s}', s) + ' · ' + G.weightLabel.replace('{w}', Math.pow(s, 3));
      st.textContent = G.states[state]; st.className = 'nc-gt-state nc-gt-' + state;
      var m = g.querySelector('.nc-gt-meter i'); m.style.width = Math.min(100, ratio() * 100 / 1.6) + '%'; m.className = 'nc-gt-' + state;
      g.querySelector('.nc-gt-mark').style.left = (100 / 1.6) + '%';
      var all = S.fixed[2] && S.fixed[3];
      g.querySelector('.nc-gt-need').innerHTML = all ? '' : '<span class="nc-ask-no">' + esc(G.need) + '</span>';
      g.querySelector('.nc-gt-ask').hidden = !all;
      g.querySelector('.nc-gt-gal').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      if (S.answered) { $$('.nc-gt-o', g).forEach(function (b) { b.classList.toggle('ok', !!G.opts[+b.dataset.i].ok); }); g.querySelector('.nc-gt-afb').innerHTML = '✅ ' + esc(G.win); }
      refresh();
    }
    function check() {
      if (S.size > 1 && stateOf() === 'ok' && !S.fixed[S.size]) { S.fixed[S.size] = +(+S.th).toFixed(1); save(); ping(); if (S.fixed[2] && S.fixed[3]) bind({ giant: S.fixed }); }
    }
    $$('.nc-gt-sz', g).forEach(function (b) { b.addEventListener('click', function () { S.size = +b.dataset.s; save(); if (stateOf() === 'snap') ping(true); draw(); }); });
    sl.addEventListener('input', function () { S.th = +sl.value; save(); check(); draw(); });
    $$('.nc-gt-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = G.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); draw(); note('🦴 Part 1 done. A giant needs much thicker bones.'); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-gt-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    g.querySelector('.nc-gt-reset').addEventListener('click', function () { store.gt = S = { size: 1, th: 1, fixed: {} }; save(); g.querySelector('.nc-gt-afb').innerHTML = ''; $$('.nc-gt-o', g).forEach(function (b) { b.classList.remove('ok'); }); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 1: GROW THE GIANT ---', S.fixed[2] && S.fixed[3] ? 'Bone thickness that held: ' + S.fixed[2] + ' times as thick at 2 times as tall, ' + S.fixed[3] + ' times as thick at 3 times as tall' : '(not finished yet)']; });
    draw();
  }

  /* ───────────── 20.01 Part 2 game: Memory pairs (a plant part and an animal part that do the same job) ───────────── */
  function buildPairs() {
    var P = D.pairs; if (!P) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.mp = store.mp || {}; var S = store.mp; S.got = S.got || {}; S.tries = S.tries || 0;
    function shuffle() { var a = P.cards.map(function (c, i) { return i; }); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    if (!S.order || S.order.length !== P.cards.length) { S.order = shuffle(); save(); }
    var g = mk('div', 'nc-g nc-mp');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-mp-score"><span class="nc-mp-found"></span><span class="nc-mp-tries"></span></div>' +
      '<div class="nc-mp-grid"></div>' +
      '<div class="nc-fb nc-mp-fb" aria-live="polite"></div>' +
      '<div class="nc-mp-jobs"></div>' +
      '<button type="button" class="nc-cup-edit nc-mp-reset">↺ Shuffle and play again</button>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>';
    body.appendChild(g);
    var grid = g.querySelector('.nc-mp-grid'), fb = g.querySelector('.nc-mp-fb'), up = [], busy = false;
    function layout() {
      grid.innerHTML = S.order.map(function (ci) {
        var c = P.cards[ci];
        return '<button type="button" class="nc-mp-card" data-c="' + ci + '" aria-label="A face-down card"><span class="nc-mp-in"><span class="nc-mp-back" aria-hidden="true">?</span>' +
          '<span class="nc-mp-face"><img src="' + esc(c.img) + '" alt="' + esc(c.alt) + '" loading="lazy" draggable="false"><b>' + esc(c.name) + '</b><small>' + (c.kind === 'plant' ? '🌿 plant' : '🐾 animal') + '</small></span></span></button>';
      }).join('');
      $$('.nc-mp-card', g).forEach(function (b) { b.addEventListener('click', function () { flip(b); }); });
    }
    function cardOf(ci) { return $('.nc-mp-card[data-c="' + ci + '"]', g); }
    function draw() {
      var n = Object.keys(S.got).length;
      $$('.nc-mp-card', g).forEach(function (b) {
        var ci = +b.dataset.c, c = P.cards[ci], open = !!S.got[c.p] || up.indexOf(ci) > -1;
        b.classList.toggle('open', open); b.classList.toggle('got', !!S.got[c.p]);
        b.setAttribute('aria-label', open ? c.name + ' (' + c.kind + ')' : 'A face-down card');
        b.disabled = !!S.got[c.p];
      });
      g.querySelector('.nc-mp-found').textContent = P.foundLabel.replace('{n}', n);
      g.querySelector('.nc-mp-tries').textContent = P.triesLabel.replace('{n}', S.tries);
      g.querySelector('.nc-mp-jobs').innerHTML = Object.keys(S.got).map(function (k) { return '<div class="nc-mp-job"><b>' + esc(P.jobs[k]) + '</b> ' + esc(P.jobLines[k]) + '</div>'; }).join('');
      g.classList.toggle('nc-done', n >= 6);
      if (n >= 6) fb.innerHTML = '✅ ' + esc(P.win);
      refresh();
    }
    function flip(b) {
      var ci = +b.dataset.c, c = P.cards[ci];
      if (busy || S.got[c.p] || up.indexOf(ci) > -1) return;
      up.push(ci); fb.innerHTML = ''; draw();
      if (up.length < 2) return;
      S.tries++; save();
      var a = P.cards[up[0]], z = P.cards[up[1]];
      if (a.p === z.p && a.kind !== z.kind) {
        S.got[a.p] = 1; save(); ping(); up = []; fb.innerHTML = '✅ ' + esc(P.jobs[a.p]) + '!';
        if (Object.keys(S.got).length >= 6) { bind({ pairs: S.tries }); note('🧩 Part 2 done: all 6 pairs.'); }
        draw(); return;
      }
      busy = true; ping(true);
      fb.innerHTML = '<span class="nc-ask-no">🤔 ' + (a.kind === z.kind ? 'Those are both ' + (a.kind === 'plant' ? 'plant parts' : 'animal parts') + '. A pair is one plant and one animal.' : 'Those two do different jobs. Remember where they are and try again.') + '</span>';
      setTimeout(function () { up = []; busy = false; draw(); }, RM ? 700 : 1300);
    }
    g.querySelector('.nc-mp-reset').addEventListener('click', function () { store.mp = S = { got: {}, tries: 0, order: shuffle() }; save(); up = []; busy = false; fb.innerHTML = ''; layout(); draw(); });
    EXTRA_LINES.push(function () { var n = Object.keys(S.got).length; return ['--- PART 2: MEMORY PAIRS ---', n >= 6 ? 'All 6 pairs found in ' + S.tries + ' turns' : n + ' of 6 pairs found']; });
    layout(); draw();
  }

  /* ───────────── 20.01 Part 3 game: Clue by clue (read a real skull one clue at a time) ───────────── */
  function buildClue() {
    var C = D.clue; if (!C) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.cl = store.cl || {}; var S = store.cl; S.s = S.s || [];
    var g = mk('div', 'nc-g nc-cl');
    g.innerHTML = gameHead(C.kicker, C.title) + '<p class="nc-p">' + esc(C.intro) + '</p>' + job(C.job) +
      '<div class="nc-cl-tabs" role="group" aria-label="Skulls">' + C.skulls.map(function (k, i) { return '<button type="button" class="nc-opt nc-cl-tab" data-i="' + i + '">Skull ' + (i + 1) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-cl-box"></div>' +
      '<div class="nc-fb nc-cl-win" aria-live="polite"></div>' +
      '<button type="button" class="nc-cup-edit nc-cl-reset">' + esc(C.againLabel) + '</button>';
    body.appendChild(g);
    var box = g.querySelector('.nc-cl-box'), cur = 0;
    function st(i) { return S.s[i] = S.s[i] || { n: 1 }; }
    function stars(n) { return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n); }
    function drawBox(msg) {
      var K = C.skulls[cur], s = st(cur), solved = !!s.ok, n = solved ? 3 : s.n, w = solved || n >= 3 ? null : K.wins[n - 1];
      var clip = w ? 'circle(' + (w[2] * 100) + '% at ' + (w[0] * 100) + '% ' + (w[1] * 100) + '%)' : 'none';
      box.innerHTML = '<div class="nc-cl-pic"><img class="nc-cl-blur" src="' + esc(K.img) + '" alt="" aria-hidden="true" draggable="false"><img class="nc-cl-sharp" src="' + esc(K.img) + '" alt="' + esc(solved || n >= 3 ? K.alt : 'Part of a skull, the rest is blurred.') + '" style="clip-path:' + clip + ';-webkit-clip-path:' + clip + '" draggable="false"></div>' +
        '<ol class="nc-cl-clues">' + K.clues.slice(0, n).map(function (t, i) { return '<li><span class="nc-cl-k">' + esc(C.clueLabel.replace('{n}', i + 1)) + '</span> ' + esc(t) + '</li>'; }).join('') + '</ol>' +
        (solved ? '<div class="nc-cl-stars">' + stars(s.stars) + ' <span>' + esc(C.starsLabel.replace('{n}', s.stars)) + '</span></div><p class="nc-p nc-cl-rev">✅ ' + esc(K.reveal) + '</p>' + (cur < C.skulls.length - 1 ? '<button type="button" class="nc-btn nc-cl-next-skull">' + esc(C.nextSkull) + '</button>' : '') :
          '<div class="nc-q">How did this animal live?</div><div class="nc-opts">' + K.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-cl-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div>' +
          '<div class="nc-fb" aria-live="polite">' + (msg ? '<span class="nc-ask-no">🤔 ' + esc(msg) + '</span>' : '') + '</div>' +
          (n < 3 ? '<button type="button" class="nc-cup-edit nc-cl-more">' + esc(C.nextLabel) + '</button>' : '')) +
        '<p class="nc-credit">' + esc(K.credit) + '</p>';
      $$('.nc-cl-tab', g).forEach(function (b) { var i = +b.dataset.i; b.classList.toggle('sel', i === cur); b.classList.toggle('ok', !!(S.s[i] && S.s[i].ok)); });
      var more = box.querySelector('.nc-cl-more'); if (more) more.addEventListener('click', function () { s.n = Math.min(3, s.n + 1); save(); drawBox(); });
      var nx = box.querySelector('.nc-cl-next-skull'); if (nx) nx.addEventListener('click', function () { cur++; drawBox(); });
      $$('.nc-cl-o', box).forEach(function (b) {
        b.addEventListener('click', function () {
          var o = K.opts[+b.dataset.i];
          if (o.ok) { s.ok = 1; s.stars = 4 - s.n; save(); ping(); drawAll(); }
          else { ping(true); if (s.n < 3) { s.n++; save(); } drawBox(o.hint); }
        });
      });
    }
    function drawAll() {
      var done = C.skulls.every(function (k, i) { return S.s[i] && S.s[i].ok; });
      g.querySelector('.nc-cl-win').innerHTML = done ? '✅ ' + esc(C.win) : '';
      if (done && !S.bound) { S.bound = 1; save(); bind({ skulls: S.s.map(function (x) { return x.stars; }) }); note('🦴 Part 3 done: both skulls solved.'); }
      g.classList.toggle('nc-done', done);
      drawBox(); refresh();
    }
    $$('.nc-cl-tab', g).forEach(function (b) { b.addEventListener('click', function () { cur = +b.dataset.i; drawBox(); }); });
    g.querySelector('.nc-cl-reset').addEventListener('click', function () { store.cl = S = { s: [] }; save(); cur = 0; drawAll(); });
    EXTRA_LINES.push(function () { return ['--- PART 3: CLUE BY CLUE ---', C.skulls.map(function (k, i) { var x = S.s[i]; return 'Skull ' + (i + 1) + ': ' + (x && x.ok ? x.stars + ' stars' : 'not solved'); }).join(' · ')]; });
    drawAll();
  }

  /* ───────────── 20.01 Part 4: Roll the tube (test the Warm-Up guess) + case files ───────────── */
  function tubeCap(R) { return Math.round(4 * (Math.pow(R, 4) - Math.pow(R * R - 1, 2)) / R); } // same area as a solid rod of radius 1; strength in bending
  function buildBench() {
    var B = D.bench; if (!B) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">🔩</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(B.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(B.intro) + '</p><div class="nc-g nc-tb"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-tb');
    store.tb = store.tb || {}; var S = store.tb; S.res = S.res || {}; if (!S.r) S.r = 1;
    g.innerHTML = gameHead(B.kicker, B.title) + job(B.job) +
      '<div class="nc-tb-stage"><div class="nc-tb-x"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="none" stroke="#e4dccf" stroke-dasharray="3 4"/><circle class="nc-tb-out" cx="60" cy="60" fill="#7d4fa8"/><circle class="nc-tb-in" cx="60" cy="60" fill="#fffdf7"/></svg><div class="nc-tb-xl"></div></div>' +
        '<div class="nc-tb-beam"></div></div>' +
      '<label class="nc-gt-sl">' + esc(B.rLabel) + ': <b class="nc-tb-rv"></b><input type="range" class="nc-tb-r" min="1" max="2.2" step="0.1"></label>' +
      '<p class="nc-p nc-tb-same">' + esc(B.same) + '</p>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-tb-load">' + esc(B.loadLabel) + '</button><button type="button" class="nc-cup-edit nc-tb-off" hidden>' + esc(B.againLabel) + '</button></div>' +
      '<div class="nc-fb nc-tb-fb" aria-live="polite"></div>' +
      '<div class="nc-tb-log"></div>' +
      '<div class="nc-tb-photos">' + B.photos.map(function (p) { return '<figure><img src="' + esc(p.img) + '" alt="' + esc(p.cap) + '"><figcaption>' + esc(p.cap) + '</figcaption></figure>'; }).join('') + '</div>' +
      '<p class="nc-credit">' + esc(B.photoCredit) + ' ' + esc(B.model) + '</p>' +
      '<div class="nc-reveal nc-tb-cmp" hidden><h5>' + esc(B.compareTitle) + '</h5><div class="nc-mt-rows nc-tb-rows"></div></div>';
    var sl = g.querySelector('.nc-tb-r'), beam = g.querySelector('.nc-tb-beam'), loadB = g.querySelector('.nc-tb-load'), offB = g.querySelector('.nc-tb-off'), fb = g.querySelector('.nc-tb-fb');
    var anim = null, shown = 0, bent = false;
    function key(r) { return (+r).toFixed(1); }
    function tested(r) { return S.res[key(r)] != null; }
    function done() { return S.res['1.0'] != null && Object.keys(S.res).some(function (k) { return +k >= 2; }); }
    function widest() { var ks = Object.keys(S.res).filter(function (k) { return +k > 1; }).sort(function (a, b) { return b - a; }); return ks.length ? ks[0] : null; }
    function drawX() {
      var R = +S.r, ro = 22 * R, ri = 22 * Math.sqrt(Math.max(0, R * R - 1));
      g.querySelector('.nc-tb-out').setAttribute('r', ro.toFixed(1)); g.querySelector('.nc-tb-in').setAttribute('r', ri.toFixed(1));
      g.querySelector('.nc-tb-xl').textContent = R <= 1 ? B.solidLabel : B.tubeLabel.replace('{x}', R.toFixed(1));
      g.querySelector('.nc-tb-rv').textContent = R <= 1 ? B.solidLabel : B.tubeLabel.replace('{x}', R.toFixed(1));
    }
    function drawBeam() { beam.innerHTML = beamSVG(S.r <= 1 ? 'solid' : 'tube', 420, shown, bent, 'nc-tb-svg', 14 * S.r); }
    function drawLog() {
      var ks = Object.keys(S.res).sort(function (a, b) { return a - b; });
      g.querySelector('.nc-tb-log').innerHTML = ks.length ? '<table><thead><tr><th>Test</th><th>Weights it held</th></tr></thead><tbody>' + ks.map(function (k) { return '<tr><th>' + esc(+k <= 1 ? B.solidLabel : B.tubeLabel.replace('{x}', k)) + '</th><td>' + S.res[k] + '</td></tr>'; }).join('') + '</tbody></table>' : '';
      var d = done();
      g.querySelector('.nc-tb-cmp').hidden = !d;
      if (d) {
        var sw = store.sw || {}, w = widest();
        var rows = [[B.rows[0], sw.saved ? sw.solid : B.notSaved, S.res['1.0']], [B.rows[1], sw.saved ? sw.tube : B.notSaved, S.res[w] + ' (' + B.tubeLabel.replace('{x}', w) + ')']];
        g.querySelector('.nc-tb-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>You predicted</span><span>The test</span></div>' + rows.map(function (r) { return '<div class="nc-mt-r"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span><span class="nc-mt-ev">' + esc(r[2]) + '</span></div>'; }).join('');
        fb.innerHTML = '✅ ' + esc(B.win);
      } else if (!anim) fb.innerHTML = Object.keys(S.res).length ? '<span class="nc-ask-no">' + esc(B.need) + '</span>' : '';
      g.classList.toggle('nc-done', d);
    }
    function stop() { if (anim) { clearInterval(anim); anim = null; } loadB.disabled = false; sl.disabled = false; }
    sl.addEventListener('input', function () { stop(); S.r = +sl.value; save(); shown = 0; bent = false; offB.hidden = true; loadB.hidden = false; drawX(); drawBeam(); drawLog(); });
    loadB.addEventListener('click', function () {
      if (anim) return; var cap = tubeCap(+S.r); shown = 0; bent = false; loadB.disabled = true; sl.disabled = true; fb.innerHTML = '';
      function step() {
        shown++; if (shown > cap) { bent = true; drawBeam(); stop(); S.res[key(S.r)] = cap; save(); ping(); loadB.hidden = true; offB.hidden = false; finish(); if (!done()) fb.innerHTML = esc(B.heldLabel.replace('{n}', cap)) + ' <span class="nc-ask-no">' + esc(B.need) + '</span>'; return; }
        drawBeam();
      }
      if (RM) { shown = cap; step(); return; }
      anim = setInterval(step, 140);
    });
    offB.addEventListener('click', function () { stop(); shown = 0; bent = false; offB.hidden = true; loadB.hidden = false; drawBeam(); drawLog(); });
    function finish() {
      drawLog();
      if (done() && !S.bound) {
        S.bound = 1; save(); bind({ tube: { solid: S.res['1.0'], tube: S.res[widest()] } });
        var sw = store.sw || {}; if (sw.saved && !sw.revealed) { sw.revealed = 1; store.sw = sw; save(); document.dispatchEvent(new Event('nc:sw')); }
        note('🔩 Your test is saved. Now solve the case files.');
      }
      document.dispatchEvent(new Event('nc:tb')); refresh();
    }
    EXTRA_LINES.push(function () { return ['--- PART 4: ROLL THE TUBE ---', done() ? 'Solid rod held ' + S.res['1.0'] + ' weights; hollow tube (' + widest() + ' times as wide) held ' + S.res[widest()] + ' weights' : '(not tested yet)']; });
    sl.value = S.r; drawX(); drawBeam(); drawLog();
  }
  function buildCases() {
    var C = D.cases; if (!C) return;
    var tb = $('.nc-tb'); if (!tb) throw new Error('cases need the bench');
    store.cf = store.cf || {}; var S = store.cf; S.ok = S.ok || {};
    var g = mk('div', 'nc-g nc-cf');
    g.innerHTML = gameHead(C.kicker, C.title) + '<p class="nc-p">' + esc(C.intro) + '</p>' +
      '<div class="nc-cf-score"></div><div class="nc-cf-grid">' + C.files.map(function (f, i) {
        return '<div class="nc-cf-file" data-i="' + i + '"><img src="' + esc(f.img) + '" alt="' + esc(f.alt) + '"><div class="nc-cf-body"><b>' + esc(f.name) + '</b><div class="nc-cf-clue">🔎 ' + esc(f.clue) + '</div>' +
          '<div class="nc-cf-opts">' + f.opts.map(function (o, j) { return '<button type="button" class="nc-opt nc-cf-o" data-j="' + j + '">' + esc(o) + '</button>'; }).join('') + '</div><div class="nc-fb nc-cf-fb" aria-live="polite"></div></div></div>';
      }).join('') + '</div>' +
      '<p class="nc-credit">' + esc(C.credit) + '</p>' +
      '<button type="button" class="nc-cup-edit nc-cf-reset">↺ Close the case files and start again</button>' +
      '<div class="nc-wow nc-cf-wow" hidden><div class="nc-wow-k">The twist</div><blockquote class="nc-wow-q">' + esc(C.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(C.twist.line) + '</p><p class="nc-wow-chain">' + esc(C.twist.chain) + '</p></div>';
    after(tb, g);
    putKeeper('k-part4', tb.querySelector('.nc-g-t'), 'after');
    function draw() {
      var n = Object.keys(S.ok).length;
      $$('.nc-cf-file', g).forEach(function (el) {
        var i = +el.dataset.i, f = C.files[i], ok = !!S.ok[i];
        el.classList.toggle('ok', ok);
        $$('.nc-cf-o', el).forEach(function (b) { var j = +b.dataset.j; b.classList.toggle('ok', ok && j === f.ok); b.disabled = ok; });
        if (ok) el.querySelector('.nc-cf-fb').innerHTML = '✅ ' + esc(f.why);
      });
      g.querySelector('.nc-cf-score').textContent = C.doneLabel.replace('{n}', n);
      var all = n >= C.files.length;
      g.querySelector('.nc-cf-wow').hidden = !all; g.classList.toggle('nc-done', all);
      refresh();
    }
    $$('.nc-cf-file', g).forEach(function (el) {
      var i = +el.dataset.i, f = C.files[i];
      $$('.nc-cf-o', el).forEach(function (b) {
        b.addEventListener('click', function () {
          if (+b.dataset.j === f.ok) { S.ok[i] = 1; save(); ping(); if (Object.keys(S.ok).length === C.files.length) { bind({ cases: 1 }); note('🗂️ Part 4 done: all five case files.'); } draw(); }
          else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); el.querySelector('.nc-cf-fb').innerHTML = '<span class="nc-ask-no">🤔 Look at the shape again. ' + esc(f.clue) + ' What would that shape be good at?</span>'; }
        });
      });
    });
    g.querySelector('.nc-cf-reset').addEventListener('click', function () { store.cf = S = { ok: {} }; save(); $$('.nc-cf-fb', g).forEach(function (e) { e.innerHTML = ''; }); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 4: CASE FILES ---', Object.keys(S.ok).length + ' of ' + C.files.length + ' solved']; });
    draw();
  }

  /* ───────────── 20.02 shared: shaded model drawings of the three beak tools ───────────── */
  function toolSVG(k, cls) {
    var u = 'nc-tl' + (++beamN), s = '<svg class="' + (cls || 'nc-tool-svg') + '" viewBox="0 0 120 60" aria-hidden="true"><defs>' +
      '<linearGradient id="' + u + 'm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".45" stop-color="#b9c0c8"/><stop offset="1" stop-color="#6d7680"/></linearGradient>' +
      '<linearGradient id="' + u + 'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6c08a"/><stop offset=".5" stop-color="#c08a4c"/><stop offset="1" stop-color="#8a5a2a"/></linearGradient></defs>';
    if (k === 'spoon') s += '<rect x="6" y="27" width="64" height="7" rx="3.5" fill="url(#' + u + 'm)" stroke="#5c646d" stroke-width=".8"/><ellipse cx="92" cy="30.5" rx="23" ry="15" fill="url(#' + u + 'm)" stroke="#5c646d" stroke-width=".9"/><ellipse cx="94" cy="29" rx="15" ry="9" fill="#8d959e" opacity=".55"/><path d="M78 24 q10 -6 24 -2" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>';
    else if (k === 'tweezers') s += '<path d="M8 28 L112 22 L112 25 L10 31 Z" fill="url(#' + u + 'm)" stroke="#5c646d" stroke-width=".8"/><path d="M8 32 L112 37 L112 40 L10 35 Z" fill="url(#' + u + 'm)" stroke="#5c646d" stroke-width=".8"/><rect x="2" y="27" width="10" height="9" rx="2" fill="#7d858e"/><path d="M40 26.5 L60 25.5" stroke="#fff" stroke-width="1" opacity=".8"/>';
    else s += '<rect x="6" y="18" width="78" height="11" rx="3" fill="url(#' + u + 'w)" stroke="#7a4f22" stroke-width=".8"/><rect x="6" y="32" width="78" height="11" rx="3" fill="url(#' + u + 'w)" stroke="#7a4f22" stroke-width=".8"/><path d="M84 20 L114 26 L114 28 L84 28 Z M84 41 L114 34 L114 32 L84 32 Z" fill="url(#' + u + 'w)" stroke="#7a4f22" stroke-width=".8"/><circle cx="46" cy="30.5" r="7" fill="none" stroke="url(#' + u + 'm)" stroke-width="3.2"/><path d="M14 22 H70 M14 36 H70" stroke="#f3d9ad" stroke-width="1.2" opacity=".8"/>';
    return s + '</svg>';
  }

  /* ───────────── 20.02 Warm-Up: Swap the menu (put each food under its beak), then predict the tool winners ───────────── */
  function buildMenu() {
    var M = D.menu; if (!M) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var host = pred.closest('.response-q') || pred.parentNode;
    var card = host.closest('.activity-card') || host.parentNode;
    $$('.callout, .socratic-q', card).forEach(hide);
    store.mn = store.mn || {}; var S = store.mn; S.guess = S.guess || {};
    var n = M.beaks.length;
    function derange() { var a; do { a = M.beaks.map(function (b, i) { return i; }); for (var i = n - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } } while (a.some(function (v, i) { return v === i; })); return a; }
    if (!S.order || S.order.length !== n) { S.order = derange(); save(); }
    var g = mk('div', 'nc-g nc-mn');
    g.innerHTML = '<div class="nc-g-k">Warm-Up game</div><h4 class="nc-g-t">' + esc(M.title) + '</h4><p class="nc-p">' + esc(M.intro) + '</p>' + job(M.job) +
      '<div class="nc-mn-grid">' + M.beaks.map(function (b, i) {
        return '<div class="nc-mn-col" data-i="' + i + '"><figure class="nc-mn-beak"><img src="' + esc(b.img) + '" alt="' + esc(b.alt) + '" draggable="false"><figcaption>' + esc(b.name) + '</figcaption></figure>' +
          '<button type="button" class="nc-mn-food" data-slot="' + i + '"></button><div class="nc-mn-tick" aria-live="polite"></div></div>';
      }).join('') + '</div>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-mn-check">' + esc(M.checkLabel) + '</button><button type="button" class="nc-cup-edit nc-mn-reset">' + esc(M.resetLabel) + '</button></div>' +
      '<div class="nc-fb nc-mn-fb" aria-live="polite"></div>' +
      '<p class="nc-credit">' + esc(M.credit) + '</p>' +
      '<div class="nc-mn-pick"><h5>' + esc(M.pickTitle) + '</h5><p class="nc-p">' + esc(M.pickIntro) + '</p>' +
        M.foods.map(function (f) {
          return '<div class="nc-mn-row" data-f="' + f.k + '"><b>' + esc(f.name) + '</b><div class="nc-mn-tools" role="group" aria-label="' + esc(f.name) + '">' + M.tools.map(function (t) {
            return '<button type="button" class="nc-opt nc-mn-t" data-f="' + f.k + '" data-t="' + t.k + '">' + toolSVG(t.k, 'nc-mn-tsvg') + '<span>' + esc(t.name) + '</span></button>';
          }).join('') + '</div></div>';
        }).join('') +
        '<p class="nc-credit">' + esc(M.model) + '</p>' +
        '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-mn-save" disabled>🔒 Save my guess</button><button type="button" class="nc-cup-edit nc-mn-edit" hidden>✎ Change my guess</button></div>' +
        '<div class="nc-fb nc-mn-hint" aria-live="polite"></div><div class="nc-bet-seal nc-mn-seal" hidden></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(M.reasonPrompt) + '</label>';
    before(host, g);
    pred.placeholder = M.placeholder;
    var sel = null, fb = g.querySelector('.nc-mn-fb');
    function toolName(k) { var t = M.tools.filter(function (x) { return x.k === k; })[0]; return t ? t.name : k; }
    PRED_LINE = function () { return ['--- WARM-UP: MY PREDICTION ---', S.saved ? M.foods.map(function (f) { return 'Best tool for ' + f.name.toLowerCase() + ': ' + toolName(S.guess[f.k]); }).join(' · ') : '(not saved yet)']; };
    function food(i) { return M.beaks[S.order[i]].food; }
    function drawMenu() {
      $$('.nc-mn-food', g).forEach(function (b) {
        var i = +b.dataset.slot, f = food(i), ok = !!S.matched;
        b.innerHTML = '<img src="' + esc(f.img) + '" alt="" draggable="false"><span>' + esc(f.name) + '</span>';
        b.setAttribute('aria-label', 'Food under the ' + M.beaks[i].name + ': ' + f.name + (ok ? '' : '. Tap to pick it, then tap another food to swap.'));
        b.classList.toggle('sel', sel === i); b.disabled = ok;
        b.closest('.nc-mn-col').classList.toggle('ok', ok);
        b.closest('.nc-mn-col').querySelector('.nc-mn-tick').innerHTML = ok ? '✅ ' + esc(M.beaks[i].why) : '';
      });
      g.querySelector('.nc-mn-check').hidden = !!S.matched;
      if (S.matched) fb.innerHTML = '✅ ' + esc(M.win);
    }
    function swap(a, b) { if (a === b) return; var t = S.order[a]; S.order[a] = S.order[b]; S.order[b] = t; save(); fb.innerHTML = ''; ping(); }
    $$('.nc-mn-food', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.matched || b._dragged) { b._dragged = 0; return; }
        var i = +b.dataset.slot;
        if (sel === null) sel = i; else { swap(sel, i); sel = null; }
        drawMenu();
      });
      // drag one food onto another to swap them
      b.addEventListener('pointerdown', function (e) {
        if (S.matched) return; var from = +b.dataset.slot, ghost = null, sx = e.clientX, sy = e.clientY, moved = false;
        function mv(ev) {
          if (!moved && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 8) return;
          if (!moved) { moved = true; ghost = b.cloneNode(true); ghost.className = 'nc-mn-food nc-mn-ghost'; document.body.appendChild(ghost); }
          ghost.style.left = (ev.clientX - 45) + 'px'; ghost.style.top = (ev.clientY - 40) + 'px';
        }
        function up(ev) {
          window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
          if (!moved) return; ghost.remove(); b._dragged = 1;
          var over = document.elementFromPoint(ev.clientX, ev.clientY), t = over && over.closest('.nc-mn-food');
          if (t && g.contains(t)) { swap(from, +t.dataset.slot); sel = null; drawMenu(); }
        }
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      });
    });
    g.querySelector('.nc-mn-check').addEventListener('click', function () {
      var wrong = []; for (var i = 0; i < n; i++) if (S.order[i] !== i) wrong.push(i);
      if (!wrong.length) { S.matched = 1; save(); ping(); bind({ menu: 1 }); note('🍽️ Every beak has its food.'); drawMenu(); drawPick(); return; }
      ping(true);
      var right = n - wrong.length;
      fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(M.someRight.replace('{n}', right)) + ' ' + esc(M.beaks[wrong[0]].hint) + '</span>';
      $$('.nc-mn-col', g).forEach(function (c) { var i = +c.dataset.i; c.classList.toggle('nc-mn-off', wrong.indexOf(i) > -1); setTimeout(function () { c.classList.remove('nc-mn-off'); }, 1400); });
    });
    g.querySelector('.nc-mn-reset').addEventListener('click', function () { S.order = derange(); S.matched = 0; save(); sel = null; fb.innerHTML = ''; drawMenu(); });
    var saveB = g.querySelector('.nc-mn-save'), editB = g.querySelector('.nc-mn-edit'), seal = g.querySelector('.nc-mn-seal'), hint = g.querySelector('.nc-mn-hint');
    function has() { return M.foods.every(function (f) { return !!S.guess[f.k]; }); }
    function drawPick() {
      var saved = !!S.saved, locked = !!S.revealed;
      $$('.nc-mn-t', g).forEach(function (b) { b.classList.toggle('sel', S.guess[b.dataset.f] === b.dataset.t); b.disabled = saved; });
      saveB.disabled = !has(); saveB.hidden = saved; editB.hidden = !saved || locked;
      hint.textContent = saved || has() ? '' : M.notYet;
      seal.hidden = !saved;
      var line = M.foods.map(function (f) { return f.name + ': ' + toolName(S.guess[f.k]); }).join(' · ');
      seal.textContent = !saved ? '' : (locked ? M.lockedNote : M.saved).replace('{g}', line);
      g.classList.toggle('nc-done', saved && !!S.matched);
      refresh();
    }
    $$('.nc-mn-t', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; S.guess[b.dataset.f] = b.dataset.t; save(); drawPick(); }); });
    saveB.addEventListener('click', function () { if (!has()) return; S.saved = 1; save(); ping(); bind({ prediction: S.guess }); drawPick(); });
    editB.addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); drawPick(); });
    document.addEventListener('nc:mn', drawPick);
    drawMenu(); drawPick();
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
  }

  /* ───────────── 20.02 Part 1 game: Caliper (measure Darwin's four beaks on his real 1845 drawing) ───────────── */
  function buildCaliper() {
    var C = D.caliper; if (!C) return;
    var src = $('.nc-src'); if (!src) throw new Error('caliper needs the source');
    store.cp = store.cp || {}; var S = store.cp; S.r = S.r || {}; S.j = S.j || {};
    var g = mk('div', 'nc-g nc-cp'), cur = 0;
    g.innerHTML = gameHead(C.kicker, C.title) + '<p class="nc-p">' + esc(C.intro) + '</p>' + job(C.job) +
      '<div class="nc-cp-tabs" role="group" aria-label="Finches">' + C.heads.map(function (h, i) { return '<button type="button" class="nc-opt nc-cp-tab" data-i="' + i + '">' + esc(h.label) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-cp-stage"><svg class="nc-cp-svg" role="img" aria-label="' + esc(C.alt) + '"></svg></div>' +
      '<div class="nc-cp-ctl"><span>' + esc(C.topLabel) + '</span><button type="button" class="nc-cup-edit nc-cp-b" data-w="t" data-d="-1" aria-label="Move the top jaw up">▲</button><button type="button" class="nc-cup-edit nc-cp-b" data-w="t" data-d="1" aria-label="Move the top jaw down">▼</button>' +
        '<span>' + esc(C.botLabel) + '</span><button type="button" class="nc-cup-edit nc-cp-b" data-w="b" data-d="-1" aria-label="Move the bottom jaw up">▲</button><button type="button" class="nc-cup-edit nc-cp-b" data-w="b" data-d="1" aria-label="Move the bottom jaw down">▼</button></div>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-cp-read">' + esc(C.readLabel) + '</button></div>' +
      '<div class="nc-fb nc-cp-fb" aria-live="polite"></div>' +
      '<div class="nc-cp-table"></div>' +
      '<div class="nc-cp-ask" hidden><div class="nc-q">' + esc(C.ask) + '</div><div class="nc-opts">' + C.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-cp-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-cp-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-cp-reset">' + esc(C.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(C.credit) + '</p>';
    after(src, g);
    var svg = g.querySelector('.nc-cp-svg'), fb = g.querySelector('.nc-cp-fb');
    function H() { return C.heads[cur]; }
    function jaws() { var h = H(), j = S.j[cur]; if (!j) { j = S.j[cur] = { t: h.top - h.start, b: h.bot + h.start }; } return j; }
    function units(h) { return Math.round((h.bot - h.top) / C.pxPerUnit); }
    function draw() {
      var h = H(), j = jaws(), vb = h.view, done = S.r[cur] != null;
      svg.setAttribute('viewBox', vb.join(' '));
      var x = h.x, armL = x - h.arm, beamX = x + 26, w = vb[2];
      var jaw = function (y, top) {
        return '<g class="nc-cp-jaw" data-w="' + (top ? 't' : 'b') + '"><rect x="' + armL + '" y="' + (y - (top ? 10 : 0)) + '" width="' + (beamX - armL) + '" height="10" rx="2" fill="url(#nc-cp-st)" stroke="#4f5862" stroke-width="1.2"/>' +
          '<rect x="' + (armL - 4) + '" y="' + (y - 18) + '" width="' + (beamX - armL + 60) + '" height="36" fill="transparent" class="nc-cp-hit" style="cursor:ns-resize"/></g>';
      };
      var ticks = ''; for (var t = 0; t <= 26; t++) { var ty = j.t + t * C.pxPerUnit; if (ty > j.b + 1) break; ticks += '<line x1="' + beamX + '" y1="' + ty + '" x2="' + (beamX + (t % 5 ? 8 : 16)) + '" y2="' + ty + '" stroke="#2c3440" stroke-width="1.4"/>'; }
      svg.innerHTML = '<defs><linearGradient id="nc-cp-st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".5" stop-color="#aeb6bf"/><stop offset="1" stop-color="#6d7680"/></linearGradient>' +
        '<linearGradient id="nc-cp-bm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dfe3e8"/><stop offset="1" stop-color="#8f98a2"/></linearGradient></defs>' +
        '<image href="' + esc(C.img) + '" x="0" y="0" width="' + C.w + '" height="' + C.h + '"/>' +
        '<rect x="' + beamX + '" y="' + (j.t - 40) + '" width="22" height="' + (j.b - j.t + 80) + '" rx="3" fill="url(#nc-cp-bm)" stroke="#4f5862" stroke-width="1.2"/>' + ticks +
        jaw(j.t, true) + jaw(j.b, false) +
        (done ? '<rect x="' + (beamX + 30) + '" y="' + ((j.t + j.b) / 2 - 22) + '" width="128" height="44" rx="8" fill="#0E1C42"/><text x="' + (beamX + 94) + '" y="' + ((j.t + j.b) / 2 + 8) + '" fill="#fff" font-size="26" font-weight="900" text-anchor="middle" font-family="Nunito,sans-serif">' + S.r[cur] + ' units</text>' : '');
      $$('.nc-cp-tab', g).forEach(function (b) { var i = +b.dataset.i; b.classList.toggle('sel', i === cur); b.classList.toggle('ok', S.r[i] != null); });
      g.querySelector('.nc-cp-read').disabled = done; g.querySelector('.nc-cp-read').textContent = done ? '✓ Measured' : C.readLabel;
      var all = C.heads.every(function (hh, i) { return S.r[i] != null; });
      var rows = C.heads.map(function (hh, i) { return { i: i, v: S.r[i] }; }).filter(function (r) { return r.v != null; }).sort(function (a, b) { return b.v - a.v; });
      g.querySelector('.nc-cp-table').innerHTML = rows.length ? '<table><thead><tr><th>' + esc(C.colFinch) + '</th><th>' + esc(C.colDepth) + '</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><th>' + esc(C.heads[r.i].label) + ' · ' + esc(C.heads[r.i].name) + '</th><td><span class="nc-cp-bar" style="width:' + (r.v * 5) + 'px"></span> ' + r.v + '</td></tr>'; }).join('') + '</tbody></table>' : '';
      g.querySelector('.nc-cp-ask').hidden = !all;
      if (S.answered) { $$('.nc-cp-o', g).forEach(function (b) { b.classList.toggle('ok', !!C.opts[+b.dataset.i].ok); }); g.querySelector('.nc-cp-afb').innerHTML = '✅ ' + esc(C.win); }
      g.classList.toggle('nc-done', !!S.answered);
      bindDrag(); refresh();
    }
    function setJaw(w, y) {
      if (S.r[cur] != null) return; var h = H(), j = jaws(), lo = h.view[1] + 10, hi = h.view[1] + h.view[3] - 10;
      if (w === 't') j.t = clamp(y, lo, j.b - 8); else j.b = clamp(y, j.t + 8, hi);
      save(); draw();
    }
    function bindDrag() {
      $$('.nc-cp-hit', svg).forEach(function (hit) {
        var w = hit.parentNode.dataset.w;
        hit.addEventListener('pointerdown', function (e) {
          e.preventDefault(); fb.innerHTML = '';
          function y(ev) { var p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()).y; }
          function mv(ev) { ev.preventDefault(); setJaw(w, y(ev)); }
          function up() { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }
          window.addEventListener('pointermove', mv, { passive: false }); window.addEventListener('pointerup', up);
        });
      });
    }
    $$('.nc-cp-b', g).forEach(function (b) { b.addEventListener('click', function () { var j = jaws(); setJaw(b.dataset.w, j[b.dataset.w] + (+b.dataset.d) * C.step); }); });
    $$('.nc-cp-tab', g).forEach(function (b) { b.addEventListener('click', function () { cur = +b.dataset.i; fb.innerHTML = ''; draw(); }); });
    g.querySelector('.nc-cp-read').addEventListener('click', function () {
      var h = H(), j = jaws(), tol = Math.max(C.minTol, (h.bot - h.top) * C.tol);
      var dt = j.t - h.top, db = j.b - h.bot;
      if (Math.abs(dt) <= tol && Math.abs(db) <= tol) {
        j.t = h.top; j.b = h.bot; S.r[cur] = units(h); save(); ping();
        fb.innerHTML = '✅ ' + esc(C.okLine.replace('{n}', S.r[cur]).replace('{f}', h.label));
        var next = C.heads.map(function (x, i) { return i; }).filter(function (i) { return S.r[i] == null; })[0];
        if (next != null) setTimeout(function () { cur = next; draw(); }, RM ? 0 : 900);
        else bind({ caliper: S.r });
      } else {
        ping(true);
        var msg = Math.abs(dt) > tol ? (dt < 0 ? C.hints.topHigh : C.hints.topLow) : (db > 0 ? C.hints.botLow : C.hints.botHigh);
        fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(msg) + '</span>';
      }
      draw();
    });
    $$('.nc-cp-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = C.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); draw(); note('📏 Part 1 done: you measured Darwin\'s four beaks.'); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-cp-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    g.querySelector('.nc-cp-reset').addEventListener('click', function () { store.cp = S = { r: {}, j: {} }; save(); cur = 0; fb.innerHTML = ''; g.querySelector('.nc-cp-afb').innerHTML = ''; $$('.nc-cp-o', g).forEach(function (b) { b.classList.remove('ok'); }); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 1: MY CALIPER READINGS ---', C.heads.map(function (h, i) { return h.label + ' (' + h.name + '): ' + (S.r[i] != null ? S.r[i] + ' units' : 'not measured'); }).join(' · ')]; });
    draw();
  }

  /* ───────────── 20.02 Part 2 game: Shadow match (drag a kitchen tool onto the beak it matches) + a plant that fits a beak ───────────── */
  function shTool(k) {
    var u = 'nc-sh' + (++beamN), d = '<defs><linearGradient id="' + u + 'm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".5" stop-color="#aab2bb"/><stop offset="1" stop-color="#626b75"/></linearGradient>' +
      '<linearGradient id="' + u + 'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3b97f"/><stop offset=".55" stop-color="#b98146"/><stop offset="1" stop-color="#7f5227"/></linearGradient>' +
      '<linearGradient id="' + u + 'r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a80"/><stop offset="1" stop-color="#c62828"/></linearGradient></defs>', m = 'url(#' + u + 'm)', w = 'url(#' + u + 'w)', s = '';
    if (k === 'nutcracker') s = '<path d="M14 20 L96 12 L98 18 L18 26 Z" fill="' + m + '" stroke="#4f5862"/><path d="M14 40 L96 48 L98 42 L18 34 Z" fill="' + m + '" stroke="#4f5862"/><circle cx="16" cy="30" r="9" fill="' + m + '" stroke="#4f5862"/><circle cx="16" cy="30" r="3" fill="#4f5862"/><ellipse cx="40" cy="30" rx="9" ry="7" fill="' + w + '" stroke="#6b4420"/>';
    else if (k === 'straw') s = '<rect x="6" y="26" width="104" height="9" rx="4.5" fill="#f7f7f7" stroke="#9aa3ad"/><path d="M14 26 l6 9 M28 26 l6 9 M42 26 l6 9 M56 26 l6 9 M70 26 l6 9 M84 26 l6 9 M98 26 l6 9" stroke="url(#' + u + 'r)" stroke-width="4"/>';
    else if (k === 'spear') s = '<rect x="6" y="28" width="80" height="5" rx="2.5" fill="' + w + '" stroke="#6b4420" stroke-width=".7"/><path d="M84 23 L116 30.5 L84 38 L90 30.5 Z" fill="' + m + '" stroke="#4f5862"/>';
    else if (k === 'hook') s = '<rect x="8" y="10" width="50" height="7" rx="3.5" fill="' + w + '" stroke="#6b4420" stroke-width=".7"/><path d="M58 13.5 H86 Q108 14 106 34 Q104 50 88 48 Q80 46 82 38" fill="none" stroke="' + m + '" stroke-width="6" stroke-linecap="round"/><path d="M82 38 l-4 -6 l8 1 Z" fill="#626b75"/>';
    else if (k === 'strainer') s = '<rect x="4" y="27" width="48" height="6" rx="3" fill="' + m + '" stroke="#4f5862"/><circle cx="82" cy="30" r="24" fill="#dfe4ea" stroke="#4f5862" stroke-width="2"/><path d="M64 22 H100 M60 30 H104 M64 38 H100 M74 10 V50 M82 7 V53 M90 10 V50" stroke="#8a939d" stroke-width="1.3"/>';
    else s = '<rect x="6" y="22" width="44" height="16" rx="5" fill="' + w + '" stroke="#6b4420"/><rect x="50" y="25" width="10" height="10" fill="#8a939d"/><path d="M60 24 L108 26 L114 30 L108 34 L60 36 Z" fill="' + m + '" stroke="#4f5862"/>';
    return '<svg class="nc-sh-svg" viewBox="0 0 120 60" aria-hidden="true">' + d + s + '</svg>';
  }
  function buildShadow() {
    var H = D.shadow; if (!H) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.sh = store.sh || {}; var S = store.sh; S.ok = S.ok || {};
    var g = mk('div', 'nc-g nc-sh'), pick = null;
    g.innerHTML = gameHead(H.kicker, H.title) + '<p class="nc-p">' + esc(H.intro) + '</p>' + job(H.job) +
      '<div class="nc-sh-tray" role="group" aria-label="Tools"></div>' +
      '<div class="nc-sh-grid">' + H.birds.map(function (b, i) {
        return '<button type="button" class="nc-sh-bird" data-i="' + i + '"><img src="' + esc(b.img) + '" alt="' + esc(b.alt) + '" draggable="false" loading="lazy"><span class="nc-sh-drop"></span><b>' + esc(b.name) + '</b><span class="nc-sh-meal"></span></button>';
      }).join('') + '</div>' +
      '<div class="nc-fb nc-sh-fb" aria-live="polite"></div>' +
      '<button type="button" class="nc-cup-edit nc-sh-reset">' + esc(H.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(H.model) + ' ' + esc(H.credit) + '</p>';
    body.appendChild(g);
    var P = H.plant, pl = null;
    if (P) {
      pl = mk('div', 'nc-g nc-pl');
      pl.innerHTML = gameHead(P.kicker, P.title) + '<div class="nc-pl-pics">' + P.photos.map(function (p) { return '<figure><img src="' + esc(p.img) + '" alt="' + esc(p.alt) + '" loading="lazy"><figcaption>' + esc(p.cap) + '</figcaption></figure>'; }).join('') + '</div>' +
        '<p class="nc-p">' + esc(P.text) + '</p><div class="nc-q">' + esc(P.ask) + '</div><div class="nc-opts">' + P.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-pl-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-pl-fb" aria-live="polite"></div><p class="nc-credit">' + esc(P.credit) + '</p>';
      after(g, pl);
      $$('.nc-pl-o', pl).forEach(function (b) {
        b.addEventListener('click', function () {
          var o = P.opts[+b.dataset.i];
          if (o.ok) { S.plant = 1; save(); ping(); drawPlant(); }
          else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); pl.querySelector('.nc-pl-fb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        });
      });
    }
    function drawPlant() { if (!pl) return; if (S.plant) { $$('.nc-pl-o', pl).forEach(function (b) { b.classList.toggle('ok', !!P.opts[+b.dataset.i].ok); }); pl.querySelector('.nc-pl-fb').innerHTML = '✅ ' + esc(P.win); } pl.classList.toggle('nc-done', !!S.plant); }
    var tray = g.querySelector('.nc-sh-tray'), fb = g.querySelector('.nc-sh-fb');
    function toolOf(k) { return H.tools.filter(function (t) { return t.k === k; })[0]; }
    function draw() {
      tray.innerHTML = H.tools.map(function (t) {
        var used = Object.keys(S.ok).some(function (i) { return H.birds[i].tool === t.k; });
        return '<button type="button" class="nc-sh-tool' + (pick === t.k ? ' sel' : '') + (used ? ' used' : '') + '" data-k="' + t.k + '"' + (used ? ' disabled' : '') + '>' + shTool(t.k) + '<span>' + esc(t.name) + (used ? ' ✓' : '') + '</span></button>';
      }).join('');
      $$('.nc-sh-bird', g).forEach(function (b) {
        var i = +b.dataset.i, B = H.birds[i], ok = !!S.ok[i];
        b.classList.toggle('ok', ok); b.disabled = ok;
        b.querySelector('.nc-sh-drop').innerHTML = ok ? shTool(B.tool) : '?';
        b.querySelector('.nc-sh-meal').textContent = ok ? B.meal : '';
        b.setAttribute('aria-label', B.name + (ok ? ': ' + toolOf(B.tool).name + '. ' + B.meal : ': tap here after you pick a tool'));
      });
      var n = Object.keys(S.ok).length, all = n >= H.birds.length;
      if (all) fb.innerHTML = '✅ ' + esc(H.win);
      g.classList.toggle('nc-done', all);
      bindTools(); drawPlant(); refresh();
    }
    function tryMatch(k, i) {
      var B = H.birds[i]; if (S.ok[i]) return;
      if (B.tool === k) { S.ok[i] = 1; save(); ping(); pick = null; fb.innerHTML = '✅ ' + esc(B.why); if (Object.keys(S.ok).length === H.birds.length) { bind({ shadow: 1 }); note('🔧 Part 2 done: six beaks, six tools.'); } }
      else { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(H.miss.replace('{t}', toolOf(k).name.toLowerCase())) + ' ' + esc(B.hint) + '</span>'; var el = $('.nc-sh-bird[data-i="' + i + '"]', g); el.classList.add('no'); setTimeout(function () { el.classList.remove('no'); }, 700); }
      draw();
    }
    function bindTools() {
      $$('.nc-sh-tool', g).forEach(function (t) {
        t.addEventListener('click', function () { if (t._dragged) { t._dragged = 0; return; } pick = pick === t.dataset.k ? null : t.dataset.k; fb.innerHTML = pick ? esc(H.picked.replace('{t}', toolOf(pick).name)) : ''; draw(); });
        t.addEventListener('pointerdown', function (e) {
          var k = t.dataset.k, ghost = null, sx = e.clientX, sy = e.clientY, moved = false;
          function mv(ev) {
            if (!moved && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 8) return;
            if (!moved) { moved = true; ghost = mk('div', 'nc-sh-ghost', shTool(k)); document.body.appendChild(ghost); }
            ghost.style.left = (ev.clientX - 50) + 'px'; ghost.style.top = (ev.clientY - 25) + 'px';
            $$('.nc-sh-bird', g).forEach(function (b) { b.classList.remove('hover'); }); var o = document.elementFromPoint(ev.clientX, ev.clientY), hb = o && o.closest('.nc-sh-bird'); if (hb) hb.classList.add('hover');
          }
          function up(ev) {
            window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
            if (!moved) return; ghost.remove(); t._dragged = 1; $$('.nc-sh-bird', g).forEach(function (b) { b.classList.remove('hover'); });
            var o = document.elementFromPoint(ev.clientX, ev.clientY), b = o && o.closest('.nc-sh-bird');
            if (b && g.contains(b)) tryMatch(k, +b.dataset.i);
          }
          window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
        });
      });
    }
    $$('.nc-sh-bird', g).forEach(function (b) { b.addEventListener('click', function () { if (!pick) { fb.innerHTML = '<span class="nc-ask-no">' + esc(H.pickFirst) + '</span>'; return; } tryMatch(pick, +b.dataset.i); }); });
    g.querySelector('.nc-sh-reset').addEventListener('click', function () { S.ok = {}; save(); pick = null; fb.innerHTML = ''; draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 2: SHADOW MATCH ---', Object.keys(S.ok).length + ' of ' + H.birds.length + ' beaks matched to a tool']; });
    draw();
  }

  /* ───────────── 20.02 Part 3 game: Spot the flaw (tap the part of each test plan that breaks the fair test) ───────────── */
  function buildFlaw() {
    var F = D.flaw; if (!F) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.fw = store.fw || {}; var S = store.fw; S.ok = S.ok || {};
    var g = mk('div', 'nc-g nc-fw');
    g.innerHTML = gameHead(F.kicker, F.title) + '<p class="nc-p">' + esc(F.intro) + '</p>' + job(F.job) +
      '<div class="nc-fw-grid">' + F.plans.map(function (p, i) {
        return '<div class="nc-fw-plan" data-i="' + i + '"><div class="nc-fw-who">📓 ' + esc(p.who) + '</div><p class="nc-fw-text">' + p.parts.map(function (t, j) { return '<button type="button" class="nc-fw-part" data-j="' + j + '">' + esc(t) + '</button>'; }).join(' ') + '</p>' +
          '<button type="button" class="nc-cup-edit nc-fw-fair">' + esc(F.fairLabel) + '</button><div class="nc-fb nc-fw-fb" aria-live="polite"></div></div>';
      }).join('') + '</div>' +
      '<div class="nc-fw-score"></div>' +
      '<button type="button" class="nc-cup-edit nc-fw-reset">' + esc(F.againLabel) + '</button>';
    body.appendChild(g);
    function draw() {
      $$('.nc-fw-plan', g).forEach(function (el) {
        var i = +el.dataset.i, p = F.plans[i], ok = !!S.ok[i];
        el.classList.toggle('ok', ok);
        $$('.nc-fw-part', el).forEach(function (b) { b.disabled = ok; b.classList.toggle('flaw', ok && +b.dataset.j === p.flaw); });
        el.querySelector('.nc-fw-fair').disabled = ok;
        if (ok) el.querySelector('.nc-fw-fb').innerHTML = '✅ ' + esc(p.why);
      });
      var n = Object.keys(S.ok).length, all = n >= F.plans.length;
      g.querySelector('.nc-fw-score').innerHTML = all ? '✅ ' + esc(F.win) : esc(F.scoreLabel.replace('{n}', n));
      g.classList.toggle('nc-done', all);
      refresh();
    }
    function judge(el, j) {
      var i = +el.dataset.i, p = F.plans[i], fbx = el.querySelector('.nc-fw-fb');
      if (j === p.flaw) { S.ok[i] = 1; save(); ping(); if (Object.keys(S.ok).length === F.plans.length) { bind({ flaw: 1 }); note('⚖️ Part 3 done: you can spot an unfair test.'); } draw(); return; }
      ping(true);
      fbx.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(j === -1 ? F.notFair : (p.fine && p.fine[j] ? p.fine[j] : F.fineDefault)) + '</span>';
    }
    $$('.nc-fw-plan', g).forEach(function (el) {
      $$('.nc-fw-part', el).forEach(function (b) { b.addEventListener('click', function () { judge(el, +b.dataset.j); }); });
      el.querySelector('.nc-fw-fair').addEventListener('click', function () { judge(el, -1); });
    });
    g.querySelector('.nc-fw-reset').addEventListener('click', function () { S.ok = {}; save(); $$('.nc-fw-fb', g).forEach(function (e) { e.innerHTML = ''; }); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 3: SPOT THE FLAW ---', Object.keys(S.ok).length + ' of ' + F.plans.length + ' test plans judged']; });
    draw();
  }

  /* ───────────── 20.02 Part 4: the beak-tools test (real tools with a timer, or an on-screen plate), a self-drawing graph, prediction vs data, the twist ───────────── */
  function buildBeakLab() {
    var L = D.beaklab; if (!L) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(L.icon || '🔬') + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(L.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(L.cardIntro) + '</p><div class="nc-g nc-bl"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-bl');
    store.bl = store.bl || {}; var S = store.bl; S.d = S.d || {}; if (!S.mode) S.mode = 'real';
    var T = L.tools, F = L.foods;
    g.innerHTML = gameHead(L.kicker, L.title) + '<p class="nc-p">' + esc(L.intro) + '</p>' + job(L.job) +
      '<div class="nc-bl-safe">🌱 ' + esc(L.safety) + '</div>' +
      '<div class="nc-bl-modes" role="group" aria-label="How will you test?"><button type="button" class="nc-opt nc-bl-mode" data-m="real">' + esc(L.realLabel) + '</button><button type="button" class="nc-opt nc-bl-mode" data-m="screen">' + esc(L.screenLabel) + '</button></div>' +
      '<div class="nc-bl-real"><p class="nc-p">' + esc(L.realSteps) + '</p><div class="nc-bl-timer"><div class="nc-bl-clock" aria-live="polite">0:30</div><button type="button" class="nc-btn nc-bl-start">' + esc(L.timerLabel) + '</button><button type="button" class="nc-cup-edit nc-bl-stop" hidden>' + esc(L.timerStop) + '</button></div></div>' +
      '<div class="nc-bl-screen" hidden><p class="nc-p">' + esc(L.screenSteps) + '</p>' +
        '<div class="nc-bl-pick"><span>' + esc(L.pickTool) + '</span>' + T.map(function (t) { return '<button type="button" class="nc-opt nc-bl-pt" data-t="' + t.k + '">' + toolSVG(t.k, 'nc-mn-tsvg') + '<span>' + esc(t.name) + '</span></button>'; }).join('') + '</div>' +
        '<div class="nc-bl-pick"><span>' + esc(L.pickFood) + '</span>' + F.map(function (f) { return '<button type="button" class="nc-opt nc-bl-pf" data-f="' + f.k + '">' + esc(f.name) + '</button>'; }).join('') + '</div>' +
        '<div class="nc-bl-table-top"><svg class="nc-bl-plate" viewBox="0 0 600 300" role="img" aria-label="' + esc(L.plateAlt) + '"></svg><div class="nc-bl-hud"><div class="nc-bl-sclock">0:30</div><button type="button" class="nc-btn nc-bl-go">' + esc(L.goLabel) + '</button><div class="nc-fb nc-bl-sfb" aria-live="polite"></div></div></div>' +
        '<p class="nc-credit">' + esc(L.screenModel) + '</p></div>' +
      '<h5 class="nc-bl-h">' + esc(L.tableTitle) + '</h5>' +
      '<table class="nc-bl-tab"><thead><tr><th>' + esc(L.colTool) + '</th>' + F.map(function (f) { return '<th>' + esc(f.col) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        T.map(function (t) { return '<tr><th>' + toolSVG(t.k, 'nc-bl-tsvg') + ' ' + esc(t.name) + '</th>' + F.map(function (f) { return '<td><input type="text" inputmode="numeric" autocomplete="off" class="nc-bl-in" data-t="' + t.k + '" data-f="' + f.k + '" aria-label="' + esc(t.name + ', ' + f.name) + '"></td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table>' +
      '<div class="nc-fb nc-bl-fb" aria-live="polite"></div>' +
      '<div class="nc-bl-graph" hidden><h5 class="nc-bl-h">' + esc(L.graphTitle) + '</h5><div class="nc-bl-key">' + F.map(function (f) { return '<span><i style="background:' + f.color + '"></i>' + esc(f.name) + '</span>'; }).join('') + '</div><svg class="nc-bl-svg" viewBox="0 0 600 260" role="img" aria-label="' + esc(L.graphAlt) + '"></svg></div>' +
      '<div class="nc-reveal nc-bl-cmp" hidden><h5>' + esc(L.compareTitle) + '</h5><div class="nc-mt-rows nc-bl-rows"></div></div>' +
      '<div class="nc-bl-ask" hidden><div class="nc-q">' + esc(L.ask) + '</div><div class="nc-opts">' + L.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-bl-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-bl-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-bl-wow" hidden><div class="nc-wow-k">The twist</div><blockquote class="nc-wow-q">' + esc(L.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(L.twist.line) + '</p><p class="nc-wow-chain">' + esc(L.twist.chain) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-bl-reset">' + esc(L.againLabel) + '</button>';
    var fb = g.querySelector('.nc-bl-fb');
    function tName(k) { return T.filter(function (t) { return t.k === k; })[0].name; }
    function val(t, f) { var r = S.d[t] && S.d[t][f]; return r == null || r === '' ? null : +r; }
    function full() { return T.every(function (t) { return F.every(function (f) { return val(t.k, f.k) != null; }); }); }
    function winner(f) { var best = null, bv = -1, tie = false; T.forEach(function (t) { var v = val(t.k, f); if (v > bv) { bv = v; best = t.k; tie = false; } else if (v === bv) tie = true; }); return tie ? null : best; }
    function drawGraph() {
      var mx = 1; T.forEach(function (t) { F.forEach(function (f) { mx = Math.max(mx, val(t.k, f.k) || 0); }); });
      var top = Math.ceil(mx / 10) * 10 || 10, W = 600, Hh = 260, Lm = 44, B = 40, Tp = 14, slot = (W - Lm - 10) / T.length, bw = slot * 0.3, s = '';
      for (var v = 0; v <= top; v += top / 5) { var y = Hh - B - v / top * (Hh - B - Tp); s += '<line x1="' + Lm + '" y1="' + y.toFixed(1) + '" x2="' + (W - 10) + '" y2="' + y.toFixed(1) + '" stroke="#f0e8dc"/><text x="' + (Lm - 6) + '" y="' + (y + 3).toFixed(1) + '" font-size="11" fill="#7a6a58" text-anchor="end">' + Math.round(v) + '</text>'; }
      T.forEach(function (t, i) {
        F.forEach(function (f, k) {
          var x = Lm + i * slot + slot * 0.18 + k * (bw + 4), v = val(t.k, f.k) || 0, h = Math.max(1.5, v / top * (Hh - B - Tp));
          s += '<rect x="' + x.toFixed(1) + '" y="' + (Hh - B - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="' + f.color + '"/><text x="' + (x + bw / 2).toFixed(1) + '" y="' + (Hh - B - h - 4).toFixed(1) + '" font-size="11" font-weight="800" fill="#2B1D12" text-anchor="middle">' + v + '</text>';
        });
        s += '<text x="' + (Lm + i * slot + slot / 2).toFixed(1) + '" y="' + (Hh - B + 18) + '" font-size="12.5" font-weight="800" fill="#2B1D12" text-anchor="middle">' + esc(t.name) + '</text>';
      });
      s += '<text x="' + Lm + '" y="10" font-size="10" fill="#7a6a58">' + esc(L.yLabel) + '</text>';
      g.querySelector('.nc-bl-svg').innerHTML = s;
    }
    function drawAll() {
      $$('.nc-bl-mode', g).forEach(function (b) { b.classList.toggle('sel', b.dataset.m === S.mode); });
      g.querySelector('.nc-bl-real').hidden = S.mode !== 'real'; g.querySelector('.nc-bl-screen').hidden = S.mode !== 'screen';
      $$('.nc-bl-in', g).forEach(function (inp) { var v = val(inp.dataset.t, inp.dataset.f); if (document.activeElement !== inp) inp.value = v == null ? '' : v; inp.readOnly = S.mode === 'screen'; inp.closest('td').classList.toggle('nc-bl-done', v != null); });
      var ok = full();
      g.querySelector('.nc-bl-graph').hidden = !ok;
      if (ok) drawGraph();
      g.querySelector('.nc-bl-cmp').hidden = !ok;
      if (ok) {
        var mn = store.mn || {}, guess = mn.guess || {};
        g.querySelector('.nc-bl-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>' + esc(L.colPred) + '</span><span>' + esc(L.colData) + '</span></div>' + F.map(function (f) {
          var w = winner(f.k); return '<div class="nc-mt-r"><b>' + esc(f.name) + '</b><span>' + esc(mn.saved && guess[f.k] ? tName(guess[f.k]) : L.notSaved) + '</span><span class="nc-mt-ev">' + esc(w ? tName(w) : L.tieLabel) + '</span></div>';
        }).join('');
        if (!S.bound) {
          S.bound = 1; save(); bind({ beakData: S.d });
          if (mn.saved && !mn.revealed) { mn.revealed = 1; store.mn = mn; save(); document.dispatchEvent(new Event('nc:mn')); }
          note('📊 Your data table is full. Your graph drew itself.');
        }
      }
      g.querySelector('.nc-bl-ask').hidden = !ok;
      g.querySelector('.nc-bl-wow').hidden = !S.answered;
      if (S.answered) { $$('.nc-bl-o', g).forEach(function (b) { b.classList.toggle('ok', !!L.opts[+b.dataset.i].ok); }); g.querySelector('.nc-bl-afb').innerHTML = '✅ ' + esc(L.win); }
      g.classList.toggle('nc-done', !!S.answered);
      drawPickSel(); refresh();
    }
    $$('.nc-bl-mode', g).forEach(function (b) { b.addEventListener('click', function () { stopAll(); S.mode = b.dataset.m; save(); drawAll(); }); });
    $$('.nc-bl-in', g).forEach(function (inp) {
      inp.addEventListener('input', function () {
        var t = inp.dataset.t, f = inp.dataset.f, fd = F.filter(function (x) { return x.k === f; })[0], raw = inp.value.trim();
        S.d[t] = S.d[t] || {};
        if (raw === '') { delete S.d[t][f]; fb.innerHTML = ''; }
        else if (!/^\d+$/.test(raw) || +raw > fd.max) { fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(L.badNum.replace('{max}', fd.max)) + '</span>'; return; }
        else { S.d[t][f] = +raw; fb.innerHTML = ''; }
        save(); drawAll();
      });
    });
    // real test: a 30-second timer (the end makes one short sound)
    var timer = null, left = 0, clock = g.querySelector('.nc-bl-clock'), startB = g.querySelector('.nc-bl-start'), stopB = g.querySelector('.nc-bl-stop');
    function fmt(s) { return '0:' + (s < 10 ? '0' : '') + s; }
    function stopTimer() { if (timer) { clearInterval(timer); timer = null; } startB.hidden = false; stopB.hidden = true; }
    startB.addEventListener('click', function () {
      left = L.seconds; clock.textContent = fmt(left); startB.hidden = true; stopB.hidden = false; clock.classList.remove('nc-bl-end');
      timer = setInterval(function () { left--; clock.textContent = fmt(Math.max(0, left)); if (left <= 0) { stopTimer(); clock.textContent = L.timeUp; clock.classList.add('nc-bl-end'); ping(); } }, 1000);
    });
    stopB.addEventListener('click', function () { stopTimer(); clock.textContent = fmt(L.seconds); });
    // on-screen test: tap the plate to grab with the tool, tap the bowl to drop. Each tool grabs differently (a model)
    var plate = g.querySelector('.nc-bl-plate'), sclock = g.querySelector('.nc-bl-sclock'), goB = g.querySelector('.nc-bl-go'), sfb = g.querySelector('.nc-bl-sfb');
    var run = null, held = 0, moved = 0, pieces = [], sel = { t: null, f: null }, lastGrab = 0;
    function drawPickSel() {
      $$('.nc-bl-pt', g).forEach(function (b) { b.classList.toggle('sel', sel.t === b.dataset.t); b.disabled = !!run; });
      $$('.nc-bl-pf', g).forEach(function (b) { b.classList.toggle('sel', sel.f === b.dataset.f); b.disabled = !!run; });
      goB.disabled = !!run || !sel.t || !sel.f;
      goB.textContent = run ? L.goingLabel : (sel.t && sel.f && val(sel.t, sel.f) != null ? L.againTrial : L.goLabel);
    }
    function seed(f) {
      var n = f === 'beans' ? L.screen.beans.n : L.screen.rice.n; pieces = [];
      for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 105; pieces.push({ x: 175 + Math.cos(a) * r * 1.25, y: 150 + Math.sin(a) * r * 0.85, a: Math.random() * 180, on: 1 }); }
    }
    function drawPlate() {
      var f = sel.f || 'beans', s = '<defs><radialGradient id="nc-bl-pg" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".8" stop-color="#ece6dc"/><stop offset="1" stop-color="#cfc6b8"/></radialGradient>' +
        '<radialGradient id="nc-bl-bn" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#b9614a"/><stop offset=".6" stop-color="#7a2e22"/><stop offset="1" stop-color="#4a1a14"/></radialGradient>' +
        '<linearGradient id="nc-bl-rc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9d3c4"/></linearGradient>' +
        '<radialGradient id="nc-bl-bw" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#5d8fc6"/><stop offset="1" stop-color="#244c7a"/></radialGradient></defs>' +
        '<rect width="600" height="300" fill="#e9dcc6"/><ellipse cx="178" cy="156" rx="160" ry="118" fill="#bfb4a4"/><ellipse cx="175" cy="150" rx="158" ry="115" fill="url(#nc-bl-pg)" stroke="#b8ad9e"/><ellipse cx="175" cy="150" rx="118" ry="84" fill="none" stroke="#e0d8ca" stroke-width="2"/>' +
        '<g class="nc-bl-bowl" style="cursor:pointer"><ellipse cx="482" cy="168" rx="92" ry="60" fill="url(#nc-bl-bw)" stroke="#1b3a5f" stroke-width="2"/><ellipse cx="482" cy="156" rx="76" ry="40" fill="#1f416a"/><text x="482" y="245" text-anchor="middle" font-size="15" font-weight="800" fill="#2B1D12">' + esc(L.bowlLabel) + ' · ' + moved + '</text></g>';
      pieces.forEach(function (p) { if (!p.on) return; s += f === 'beans' ? '<ellipse cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" rx="9" ry="6" transform="rotate(' + p.a.toFixed(0) + ' ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')" fill="url(#nc-bl-bn)"/>' : '<ellipse cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" rx="4" ry="1.6" transform="rotate(' + p.a.toFixed(0) + ' ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')" fill="url(#nc-bl-rc)" stroke="#bdb3a0" stroke-width=".4"/>'; });
      if (held) s += '<text x="300" y="30" text-anchor="middle" font-size="16" font-weight="900" fill="#0E1C42">' + esc(L.holding.replace('{n}', held)) + '</text>';
      plate.innerHTML = s + '<text x="175" y="292" text-anchor="middle" font-size="12" fill="#7a6a58">' + esc(L.plateLabel) + '</text>';
    }
    function grab() {
      if (!run || held) { if (run && held) sfb.innerHTML = '<span class="nc-ask-no">' + esc(L.dropFirst) + '</span>'; return; }
      var now = Date.now(); if (now - lastGrab < (L.screen.gap || 0)) return; lastGrab = now; // a beak takes time to move: no superhuman tapping
      var M = L.screen[sel.f][sel.t], left2 = pieces.filter(function (p) { return p.on; });
      if (!left2.length) return;
      if (Math.random() < M.slip) { sfb.innerHTML = '<span class="nc-ask-no">' + esc(L.slipLine) + '</span>'; return; }
      var n = Math.min(left2.length, M.min + Math.floor(Math.random() * (M.max - M.min + 1)));
      for (var i = 0; i < n; i++) left2[i].on = 0;
      held = n; sfb.textContent = ''; drawPlate();
    }
    function drop() { if (!run || !held) return; moved += held; held = 0; drawPlate(); }
    plate.addEventListener('click', function (e) {
      var o = e.target; if (o.closest && o.closest('.nc-bl-bowl')) drop(); else grab();
    });
    function stopAll() { stopTimer(); if (run) { clearInterval(run); run = null; } }
    goB.addEventListener('click', function () {
      if (!sel.t || !sel.f || run) return;
      seed(sel.f); held = 0; moved = 0; var t0 = L.seconds; sclock.textContent = fmt(t0); sfb.textContent = '';
      run = setInterval(function () {
        t0--; sclock.textContent = fmt(Math.max(0, t0));
        if (t0 <= 0) {
          clearInterval(run); run = null; held = 0;
          S.d[sel.t] = S.d[sel.t] || {}; S.d[sel.t][sel.f] = moved; save(); ping();
          sfb.innerHTML = '✅ ' + esc(L.trialDone.replace('{n}', moved).replace('{t}', tName(sel.t)));
          drawPlate(); drawAll();
        }
      }, 1000);
      drawPlate(); drawPickSel();
    });
    $$('.nc-bl-pt', g).forEach(function (b) { b.addEventListener('click', function () { sel.t = b.dataset.t; drawPickSel(); }); });
    $$('.nc-bl-pf', g).forEach(function (b) { b.addEventListener('click', function () { sel.f = b.dataset.f; seed(sel.f); held = 0; moved = 0; drawPlate(); drawPickSel(); }); });
    $$('.nc-bl-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = L.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); drawAll(); note('🐦 Part 4 done: the best beak depends on the food.'); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-bl-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    g.querySelector('.nc-bl-reset').addEventListener('click', function () { stopAll(); store.bl = S = { d: {}, mode: S.mode }; save(); fb.innerHTML = ''; sfb.textContent = ''; g.querySelector('.nc-bl-afb').innerHTML = ''; $$('.nc-bl-o', g).forEach(function (b) { b.classList.remove('ok'); }); moved = 0; held = 0; seed(sel.f || 'beans'); drawPlate(); drawAll(); });
    EXTRA_LINES.push(function () {
      if (!full()) return ['--- PART 4: MY BEAK TEST DATA ---', '(table not finished yet)'];
      return ['--- PART 4: MY BEAK TEST DATA (' + (S.mode === 'real' ? 'real tools' : 'on-screen test') + ', ' + L.seconds + ' seconds each) ---', T.map(function (t) { return t.name + ': ' + F.map(function (f) { return val(t.k, f.k) + ' ' + f.unit; }).join(', '); }).join(' · ') + ' · Best for ' + F.map(function (f) { var w = winner(f.k); return f.name.toLowerCase() + ': ' + (w ? tName(w) : L.tieLabel); }).join('; best for ')];
    });
    seed('beans'); drawPlate(); drawAll();
  }

  /* ═════════════ 21.01 modules (Nov 2026): the survivor tray, run the winter, three winters, drain the pond ═════════════ */

  /* ───────────── Warm-Up: the survivor tray (a prediction) ───────────── */
  function buildTray() {
    var W = D.tray; if (!W) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var host = pred.closest('.response-q') || pred.parentNode;
    var card = host.closest('.activity-card') || host.parentNode;
    $$('.callout, .socratic-q', card).forEach(hide);
    store.tr = store.tr || {}; var S = store.tr;
    var TOT = W.total || 136, COLS = 17, ROWS = Math.ceil(TOT / COLS), CW = 26, CH = 30;
    var dots = '';
    for (var i = 0; i < TOT; i++) {
      var cx = 16 + (i % COLS) * CW, cy = 18 + Math.floor(i / COLS) * CH;
      dots += '<g class="nc-tr-bird" data-i="' + i + '" transform="translate(' + cx + ' ' + cy + ')"><ellipse cx="0" cy="3" rx="7.5" ry="5.6"/><circle cx="5.4" cy="-3.4" r="3.4"/><path d="M-7 3 L-12 0 L-7 6 Z"/></g>';
    }
    var g = mk('div', 'nc-g nc-tr');
    g.innerHTML = '<div class="nc-g-k">Warm-Up game</div><h4 class="nc-g-t">' + esc(W.title) + '</h4><p class="nc-p">' + esc(W.intro) + '</p>' + job(W.job) +
      '<figure class="nc-tr-fig"><img src="' + esc(W.photo) + '" alt="' + esc(W.photoAlt) + '" loading="lazy"><figcaption class="nc-credit">' + esc(W.photoCap) + '</figcaption></figure>' +
      '<div class="nc-tr-stage">' +
        '<label class="nc-tr-ll" for="nc-tr-range">' + esc(W.sliderLabel) + '</label>' +
        '<input type="range" id="nc-tr-range" class="nc-tr-slider" min="0" max="' + TOT + '" step="1" value="' + (S.n != null ? S.n : Math.round(TOT / 2)) + '">' +
        '<div class="nc-tr-read" aria-live="polite"></div>' +
        '<svg class="nc-tr-tray" viewBox="0 0 ' + (COLS * CW + 16) + ' ' + (ROWS * CH + 16) + '" role="img" aria-label="' + esc(W.trayAlt) + '">' + dots + '</svg>' +
      '</div>' +
      '<div class="nc-q">' + esc(W.factQ) + '</div>' +
      '<div class="nc-opts nc-tr-facts">' + W.facts.map(function (f) { return '<button type="button" class="nc-opt nc-tr-f" data-k="' + f.k + '">' + f.icon + ' ' + esc(f.label) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-tr-save" disabled>' + esc(W.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-tr-edit" hidden>' + esc(W.editLabel) + '</button></div>' +
      '<div class="nc-bet-seal nc-tr-seal" hidden></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(W.reasonPrompt) + '</label>';
    before(host, g);
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    pred.placeholder = W.placeholder || '';
    var range = g.querySelector('.nc-tr-slider'), read = g.querySelector('.nc-tr-read'), saveB = g.querySelector('.nc-tr-save'), editB = g.querySelector('.nc-tr-edit'), seal = g.querySelector('.nc-tr-seal');
    function fName(k) { var f = W.facts.filter(function (x) { return x.k === k; })[0]; return f ? f.label : '(not picked)'; }
    PRED_LINE = function () {
      if (!S.saved) return ['--- WARM-UP: MY PREDICTION ---', 'My guess: (not saved yet)'];
      return ['--- WARM-UP: MY PREDICTION ---', 'My guess: ' + S.n + ' of ' + TOT + ' sparrows wake up · what decided it: ' + fName(S.f)];
    };
    function draw() {
      var n = S.n != null ? S.n : +range.value, saved = !!S.saved, locked = !!S.revealed;
      read.textContent = W.wake.replace('{n}', n) + ' · ' + W.lost.replace('{m}', TOT - n);
      $$('.nc-tr-bird', g).forEach(function (b) { b.classList.toggle('on', +b.dataset.i < n); });
      $$('.nc-tr-f', g).forEach(function (b) { b.classList.toggle('sel', b.dataset.k === S.f); b.disabled = saved; });
      range.disabled = saved;
      saveB.hidden = saved; saveB.disabled = !(S.touched && S.f);
      editB.hidden = !saved || locked;
      seal.hidden = !saved;
      if (saved) seal.textContent = W.saved.replace('{n}', S.n).replace('{f}', fName(S.f));
      if (!saved && !S.f) saveB.title = W.notYet;
      g.classList.toggle('nc-done', saved);
      refresh();
    }
    range.addEventListener('input', function () { S.n = +range.value; S.touched = 1; save(); draw(); });
    $$('.nc-tr-f', g).forEach(function (b) { b.addEventListener('click', function () { S.f = b.dataset.k; S.touched = 1; if (S.n == null) S.n = +range.value; save(); draw(); }); });
    saveB.addEventListener('click', function () { if (S.n == null) S.n = +range.value; S.saved = 1; save(); ping(); bind({ stormGuess: { birds: S.n, factor: S.f } }); draw(); });
    editB.addEventListener('click', function () { S.saved = 0; save(); draw(); });
    document.addEventListener('nc:tr', draw);
    draw();
  }

  /* ───────────── Part 2: run the winter (a response switchboard) ───────────── */
  function buildWinter() {
    var W = D.winter; if (!W) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.wn = store.wn || {}; var S = store.wn; S.pick = S.pick || {}; S.okd = S.okd || {};
    var g = mk('div', 'nc-g nc-wn');
    g.innerHTML = gameHead(W.kicker, W.title) + '<p class="nc-p">' + esc(W.intro) + '</p>' + job(W.job) +
      '<div class="nc-wn-grid">' + W.cards.map(function (c, i) {
        return '<div class="nc-wn-card" data-i="' + i + '">' +
          '<img class="nc-wn-img" src="' + esc(c.img) + '" alt="' + esc(c.alt) + '" loading="lazy">' +
          '<div class="nc-wn-name">' + esc(c.name) + '</div>' +
          '<p class="nc-wn-clue">' + esc(c.clue) + '</p>' +
          '<div class="nc-wn-ch" role="group" aria-label="' + esc(c.name) + ': pick a response">' + W.choices.map(function (ch) {
            return '<button type="button" class="nc-opt nc-wn-c" data-k="' + ch.k + '">' + ch.icon + ' ' + esc(ch.label) + '</button>';
          }).join('') + '</div>' +
          '<div class="nc-fb nc-wn-fb" aria-live="polite"></div></div>';
      }).join('') + '</div>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-wn-run" disabled>' + esc(W.runLabel) + '</button><button type="button" class="nc-cup-edit nc-wn-reset">' + esc(W.againLabel) + '</button></div>' +
      '<div class="nc-fb nc-wn-score" aria-live="polite"></div>' +
      '<p class="nc-credit">' + esc(W.credit) + '</p>';
    body.appendChild(g);
    var runB = g.querySelector('.nc-wn-run'), scoreEl = g.querySelector('.nc-wn-score');
    function allPicked() { return W.cards.every(function (c, i) { return S.pick[i]; }); }
    function allRight() { return W.cards.every(function (c, i) { return S.okd[i]; }); }
    function chName(k) { var c = W.choices.filter(function (x) { return x.k === k; })[0]; return c ? c.label : k; }
    function draw() {
      $$('.nc-wn-card', g).forEach(function (el) {
        var i = +el.dataset.i, c = W.cards[i], ok = !!S.okd[i];
        el.classList.toggle('ok', ok);
        $$('.nc-wn-c', el).forEach(function (b) {
          b.classList.toggle('sel', S.pick[i] === b.dataset.k);
          b.classList.toggle('ok', ok && b.dataset.k === c.ans);
          b.disabled = ok;
        });
        var fb = el.querySelector('.nc-wn-fb');
        if (ok) fb.innerHTML = '✅ ' + esc(c.why);
        else if (S.ran && S.pick[i]) fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(c.hint) + '</span>';
      });
      runB.disabled = !allPicked() || allRight();
      runB.textContent = S.ran ? '❄️ ' + esc0(W.runLabel).replace('Run the winter', 'Run the winter again') : W.runLabel;
      if (!allPicked() && !S.ran) scoreEl.textContent = W.pickAll;
      else if (allRight()) { scoreEl.innerHTML = '✅ ' + esc(W.win) + (S.first != null ? ' <b>(' + W.score.replace('{n}', S.first) + ')</b>' : ''); }
      else if (S.ran) scoreEl.textContent = W.score.replace('{n}', Object.keys(S.okd).length);
      g.classList.toggle('nc-done', allRight());
      refresh();
    }
    function esc0(s) { return String(s); }
    function run() {
      var right = 0;
      W.cards.forEach(function (c, i) { if (S.pick[i] === c.ans) { S.okd[i] = 1; right++; } });
      if (S.first == null) S.first = right;
      S.ran = 1; save();
      if (allRight()) { ping(); bind({ winter: { firstRun: S.first } }); note('❄️ Part 2 done: six organisms, three responses.'); }
      else ping(true);
      var cardsEls = $$('.nc-wn-card', g), k = 0;
      (RM ? cardsEls : cardsEls).forEach(function (el, i) {
        if (RM) return;
        el.classList.remove('nc-wn-pop'); void el.offsetWidth;
        setTimeout(function () { el.classList.add('nc-wn-pop'); }, i * 160);
      });
      draw();
    }
    $$('.nc-wn-card', g).forEach(function (el) {
      $$('.nc-wn-c', el).forEach(function (b) {
        b.addEventListener('click', function () { var i = +el.dataset.i; S.pick[i] = b.dataset.k; save(); draw(); });
      });
    });
    runB.addEventListener('click', run);
    g.querySelector('.nc-wn-reset').addEventListener('click', function () { S.pick = {}; S.okd = {}; S.ran = 0; S.first = null; save(); $$('.nc-wn-fb', g).forEach(function (e) { e.innerHTML = ''; }); draw(); });
    EXTRA_LINES.push(function () {
      var done = allRight();
      return ['--- PART 2: RUN THE WINTER ---', done ? W.cards.map(function (c) { return c.name + ': ' + chName(c.ans); }).join(' · ') + (S.first != null ? ' (first run: ' + S.first + ' of ' + W.cards.length + ' right)' : '') : '(not finished yet)'];
    });
    draw();
  }

  /* ───────────── Part 3: three winters (range handles + generations) ───────────── */
  function birdSVG(gr, lo, hi, sel) {
    var t = (gr - lo) / (hi - lo), s = 0.62 + t * 0.58;
    return '<svg class="nc-bd-bird' + (sel ? ' on' : '') + '" viewBox="0 0 64 56" aria-hidden="true"><g transform="translate(32 ' + (50 - 20 * s) + ') scale(' + s.toFixed(3) + ')">' +
      '<path d="M-22 2 Q-20 -14 -2 -15 Q16 -16 20 -4 Q28 -6 30 -12 Q31 -4 25 0 Q22 12 4 14 L6 20 M-2 14 L-2 20 M-22 2 Q-30 6 -34 2 Q-28 0 -22 2" fill="none"/>' +
      '<path class="nc-bd-body" d="M-22 2 Q-20 -14 -2 -15 Q14 -15.5 19 -5 Q23 4 12 11 Q0 16 -12 11 Q-21 8 -22 2 Z"/>' +
      '<circle class="nc-bd-head" cx="14" cy="-10" r="8"/><circle cx="16.5" cy="-11.5" r="1.4" fill="#2B1D12"/>' +
      '<path class="nc-bd-beak" d="M21.5 -10.5 L28 -9 L21.5 -7.5 Z"/>' +
      '<path class="nc-bd-wing" d="M-14 -4 Q-2 -10 8 -3 Q-2 4 -14 -4 Z"/>' +
      '<path class="nc-bd-tail" d="M-21 1 L-33 -4 L-30 4 Z"/></g></svg>';
  }
  function buildBand() {
    var W = D.band; if (!W) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.bd = store.bd || {}; var S = store.bd;
    var LO = W.gramsMin, HI = W.gramsMax;
    if (!S.gens) { S.gens = [[23, 24, 25, 25.5, 26, 26.5, 27, 28, 29.5, 31]]; S.lo = 24; S.hi = 27; }
    var g = mk('div', 'nc-g nc-bd');
    g.innerHTML = gameHead(W.kicker, W.title) + '<p class="nc-p">' + esc(W.intro) + '</p>' + job(W.job) +
      '<div class="nc-bd-hist"></div>' +
      '<div class="nc-bd-row" aria-hidden="true"></div>' +
      '<div class="nc-bd-track">' +
        '<label class="nc-bd-l">' + esc(W.handleLo) + '<input type="range" class="nc-bd-lo" min="' + LO + '" max="' + HI + '" step="0.5"></label>' +
        '<label class="nc-bd-l">' + esc(W.handleHi) + '<input type="range" class="nc-bd-hi" min="' + LO + '" max="' + HI + '" step="0.5"></label>' +
      '</div>' +
      '<div class="nc-bd-read" aria-live="polite"></div>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-bd-next">' + esc(W.nextLabel) + '</button><button type="button" class="nc-cup-edit nc-bd-reset">' + esc(W.resetLabel) + '</button></div>' +
      '<div class="nc-bd-ask" hidden><div class="nc-q">' + esc(W.ask) + '</div><div class="nc-opts">' + W.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-bd-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-bd-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-bd-wow" hidden><div class="nc-wow-k">Remember this</div><p class="nc-wow-nums">' + esc(W.mis) + '</p></div>' +
      '<p class="nc-credit">' + esc(W.model) + '</p>';
    body.appendChild(g);
    var loR = g.querySelector('.nc-bd-lo'), hiR = g.querySelector('.nc-bd-hi'), read = g.querySelector('.nc-bd-read'), nextB = g.querySelector('.nc-bd-next'), hist = g.querySelector('.nc-bd-hist'), row = g.querySelector('.nc-bd-row'), askEl = g.querySelector('.nc-bd-ask');
    loR.value = S.lo; hiR.value = S.hi;
    function cur() { return S.gens[S.gens.length - 1]; }
    function inBand(v) { return v >= S.lo && v <= S.hi; }
    function survivors() { return cur().filter(inBand); }
    function rowHTML(gen, small, band) {
      return gen.map(function (v) { return '<span class="nc-bd-slot' + (small ? ' sm' : '') + (band && inBand(v) ? ' in' : '') + '">' + birdSVG(v, LO, HI, band && inBand(v)) + '<i>' + v.toFixed(1).replace(/\.0$/, '') + ' g</i></span>'; }).join('');
    }
    function draw() {
      var done3 = S.gens.length >= 4;
      hist.innerHTML = S.gens.slice(0, -1).map(function (gen, gi) {
        return '<div class="nc-bd-gen"><b>' + esc(W.genLabel.replace('{g}', gi + 1)) + '</b><div class="nc-bd-genrow">' + gen.map(function (v) { return '<span class="nc-bd-slot sm">' + birdSVG(v, LO, HI, false) + '</span>'; }).join('') + '</div></div>';
      }).join('');
      row.innerHTML = rowHTML(cur(), false, !done3);
      var n = survivors().length;
      read.textContent = done3 ? W.endLine : W.bandLine.replace('{a}', S.lo).replace('{b}', S.hi).replace('{n}', n);
      loR.disabled = hiR.disabled = done3;
      nextB.hidden = done3;
      nextB.disabled = n < 2;
      nextB.title = n < 2 ? W.needSome : '';
      askEl.hidden = !done3;
      if (S.answered) {
        $$('.nc-bd-o', g).forEach(function (b) { b.classList.toggle('ok', !!W.opts[+b.dataset.i].ok); b.disabled = true; });
        g.querySelector('.nc-bd-afb').innerHTML = '✅ ' + esc(W.win);
      }
      g.querySelector('.nc-bd-wow').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    function slide() {
      S.lo = Math.min(+loR.value, +hiR.value); S.hi = Math.max(+loR.value, +hiR.value); save(); draw();
    }
    loR.addEventListener('input', slide); hiR.addEventListener('input', slide);
    nextB.addEventListener('click', function () {
      var sv = survivors(); if (sv.length < 2) { ping(true); return; }
      var kids = [];
      for (var i = 0; i < 10; i++) {
        var p = sv[Math.floor(Math.random() * sv.length)];
        var v = Math.round((p + (Math.random() * 1.4 - 0.7)) * 2) / 2;
        kids.push(Math.max(22, Math.min(32, v)));
      }
      kids.sort(function (a, b) { return a - b; });
      S.gens.push(kids); save(); ping();
      if (S.gens.length >= 4) note('🪶 ' + W.chicksLine.replace('{n}', sv.length) + ' Three winters are done.');
      draw();
    });
    g.querySelector('.nc-bd-reset').addEventListener('click', function () { delete S.gens; S.answered = 0; store.bd = { lo: 24, hi: 27, gens: [[23, 24, 25, 25.5, 26, 26.5, 27, 28, 29.5, 31]] }; S = store.bd; loR.value = S.lo; hiR.value = S.hi; save(); g.querySelector('.nc-bd-afb').innerHTML = ''; $$('.nc-bd-o', g).forEach(function (b) { b.disabled = false; b.classList.remove('ok'); }); draw(); });
    $$('.nc-bd-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = W.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ winters: { survivors: S.lo + '-' + S.hi + ' g' } }); draw(); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-bd-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    EXTRA_LINES.push(function () {
      return ['--- PART 3: THREE WINTERS ---', S.gens.length >= 4 ? 'My storm spared ' + S.lo + ' to ' + S.hi + ' grams. After three winters the flock ran ' + cur()[0].toFixed(1) + ' to ' + cur()[9].toFixed(1) + ' grams.' + (S.answered ? ' No single bird changed; the mix changed.' : '') : '(not finished yet)'];
    });
    draw();
  }

  /* ───────────── Part 4: drain the pond ───────────── */
  function buildDrain() {
    var L = D.drain; if (!L) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    store.dn = store.dn || {}; var S = store.dn; S.tags = S.tags || {}; S.acted = S.acted || {}; if (S.lvl == null) S.lvl = 100;
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(L.icon) + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(L.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(L.cardIntro) + '</p><div class="nc-g nc-dn"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-dn');
    g.innerHTML = gameHead(L.kicker, L.title) + '<p class="nc-p">' + esc(L.intro) + '</p>' + job(L.job) +
      '<div class="nc-dn-stage"><img class="nc-dn-pond" src="' + esc(L.pond) + '" alt="' + esc(L.pondAlt) + '"><img class="nc-dn-mud" src="' + esc(L.mud) + '" alt="' + esc(L.mudAlt) + '">' +
        '<div class="nc-dn-water" aria-hidden="true"></div>' +
        '<div class="nc-dn-chips">' + L.orgs.map(function (o, i) { return '<button type="button" class="nc-dn-chip" data-i="' + i + '" aria-label="' + esc(o.name) + '"><img src="' + esc(o.img) + '" alt="' + esc(o.alt) + '" loading="lazy"><b>' + esc(o.name) + '</b></button>'; }).join('') + '</div>' +
      '</div>' +
      '<label class="nc-dn-ll" for="nc-dn-range">' + esc(L.levelLabel) + ': <b class="nc-dn-pc"></b></label>' +
      '<input type="range" id="nc-dn-range" class="nc-dn-slider" min="0" max="100" step="1" value="' + S.lvl + '">' +
      '<p class="nc-credit">' + esc(L.stageModel) + '</p>' +
      '<div class="nc-dn-log"></div>' +
      '<h5 class="nc-dn-h">📋 The drying pond</h5>' +
      '<table class="nc-dn-tab"><thead><tr><th>' + esc(L.colOrg) + '</th><th>' + esc(L.colDid) + '</th><th>' + esc(L.colTag) + '</th></tr></thead><tbody>' +
        L.orgs.map(function (o, i) { return '<tr data-i="' + i + '"><th>' + esc(o.name) + '</th><td class="nc-dn-did"></td><td class="nc-dn-tg"></td></tr>'; }).join('') +
      '</tbody></table>' +
      '<div class="nc-fb nc-dn-fb" aria-live="polite">' + esc(L.tagFirst) + '</div>' +
      '<div class="nc-dn-rain" hidden><button type="button" class="nc-btn nc-dn-rainb">' + esc(L.rainLabel) + '</button>' +
        '<div class="nc-dn-rq" hidden><div class="nc-q">' + esc(L.rainQ) + '</div><div class="nc-opts">' + L.rainOpts.map(function (o, i) { return '<button type="button" class="nc-opt nc-dn-ro" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-dn-rfb" aria-live="polite"></div></div>' +
      '</div>' +
      '<div class="nc-dn-var" hidden><div class="nc-q">' + esc(L.varQ) + '</div><div class="nc-opts">' + L.varOpts.map(function (o, i) { return '<button type="button" class="nc-opt nc-dn-vo" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-dn-vfb" aria-live="polite"></div></div>' +
      '<div class="nc-dn-claim" hidden>' + esc(L.claimLine) + '</div>' +
      '<div class="nc-reveal nc-dn-cmp" hidden><h5>' + esc(L.reveal.title) + '</h5><div class="nc-mt-rows nc-dn-rows"></div></div>' +
      '<div class="nc-wow nc-dn-wow" hidden><div class="nc-wow-k">The twist</div><blockquote class="nc-wow-q">' + esc(L.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(L.twist.line) + '</p><p class="nc-wow-chain">' + esc(L.twist.chain) + '</p></div>' +
      '<p class="nc-credit">' + esc(L.credit) + '</p>';
    var range = g.querySelector('.nc-dn-slider'), pc = g.querySelector('.nc-dn-pc'), water = g.querySelector('.nc-dn-water'), mudImg = g.querySelector('.nc-dn-mud'), logEl = g.querySelector('.nc-dn-log'), fb = g.querySelector('.nc-dn-fb');
    function tName(k) { var t = L.tags.filter(function (x) { return x.k === k; })[0]; return t ? t.label : k; }
    function allTagged() { return L.orgs.every(function (o, i) { return S.tags[i] === o.ans; }); }
    function logRow(i) {
      var o = L.orgs[i], done = S.tags[i] === o.ans;
      return '<div class="nc-dn-ev' + (done ? ' ok' : '') + '" data-i="' + i + '"><img src="' + esc(o.img) + '" alt="" loading="lazy"><div><p class="nc-dn-act">' + esc(o.act) + '</p>' +
        '<div class="nc-dn-tags" role="group" aria-label="Tag the ' + esc(o.name) + '">' + L.tags.map(function (t) { return '<button type="button" class="nc-opt nc-dn-t" data-k="' + t.k + '"' + (done ? ' disabled' : '') + (done && t.k === o.ans ? ' class="nc-opt nc-dn-t ok"' : '') + '>' + t.icon + ' ' + esc(t.label) + '</button>'; }).join('') + '</div>' +
        '<div class="nc-fb nc-dn-efb">' + (done ? '✅ ' + esc(o.why) : '') + '</div></div></div>';
    }
    function draw() {
      pc.textContent = S.lvl + '%';
      water.style.height = (S.lvl * 0.5) + '%';
      water.style.opacity = S.lvl > 2 ? 0.55 : 0;
      mudImg.style.opacity = Math.pow(1 - S.lvl / 100, 1.6);
      $$('.nc-dn-chip', g).forEach(function (b) { var i = +b.dataset.i; b.classList.toggle('acted', !!S.acted[i]); });
      var open = Object.keys(S.acted).map(Number).sort(function (a, b) { return a - b; });
      logEl.innerHTML = open.map(logRow).join('');
      $$('.nc-dn-ev', logEl).forEach(function (ev) {
        var i = +ev.dataset.i, o = L.orgs[i];
        $$('.nc-dn-t', ev).forEach(function (b) {
          if (S.tags[i] === o.ans) { b.disabled = true; b.classList.toggle('ok', b.dataset.k === o.ans); return; }
          b.addEventListener('click', function () {
            if (b.dataset.k === o.ans) { S.tags[i] = o.ans; save(); ping(); if (allTagged()) { bind({ pond: 1 }); note('📋 Your pond table is full.'); } draw(); }
            else { ping(true); ev.querySelector('.nc-dn-efb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
          });
        });
      });
      L.orgs.forEach(function (o, i) {
        var tr = g.querySelector('.nc-dn-tab tr[data-i="' + i + '"]');
        tr.querySelector('.nc-dn-did').textContent = S.acted[i] ? (o.did || o.act) : '…';
        tr.querySelector('.nc-dn-tg').textContent = S.tags[i] === o.ans ? '✅ ' + tName(o.ans) : '';
      });
      var full = allTagged();
      if (full) fb.textContent = '';
      g.querySelector('.nc-dn-rain').hidden = !full;
      g.querySelector('.nc-dn-rq').hidden = !S.rain;
      if (S.rainA != null) { $$('.nc-dn-ro', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!L.rainOpts[+b.dataset.i].ok); }); g.querySelector('.nc-dn-rfb').innerHTML = '✅ ' + esc(L.rainOpts.filter(function (o) { return o.ok; })[0].t); }
      g.querySelector('.nc-dn-var').hidden = !(S.rainA != null);
      if (S.varA) { $$('.nc-dn-vo', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!L.varOpts[+b.dataset.i].ok); }); g.querySelector('.nc-dn-vfb').innerHTML = '✅ ' + esc(L.varWin); }
      g.querySelector('.nc-dn-claim').hidden = !S.varA;
      var cmp = g.querySelector('.nc-dn-cmp'); cmp.hidden = !S.varA;
      if (S.varA) {
        var tr2 = store.tr || {}, R = L.reveal;
        g.querySelector('.nc-dn-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>' + esc(R.colPred) + '</span><span>' + esc(R.colData) + '</span></div>' +
          '<div class="nc-mt-r"><b>Survivors</b><span>' + esc(tr2.saved ? R.birdsLine.replace('{n}', tr2.n) : R.notSaved) + '</span><span class="nc-mt-ev">' + esc(R.realBirds) + '</span></div>' +
          '<div class="nc-mt-r"><b>What decided it</b><span>' + esc(tr2.saved && tr2.f ? (R.factNames[tr2.f] || tr2.f) : R.notSaved) + '</span><span class="nc-mt-ev">' + esc(R.realFact) + '</span></div>';
        if (!tr2.revealed) { tr2.revealed = 1; store.tr = tr2; save(); document.dispatchEvent(new Event('nc:tr')); }
      }
      g.querySelector('.nc-dn-wow').hidden = !S.varA;
      g.classList.toggle('nc-done', !!S.varA);
      refresh();
    }
    range.addEventListener('input', function () {
      S.lvl = +range.value;
      L.orgs.forEach(function (o, i) { if (S.lvl <= o.at && !S.acted[i]) { S.acted[i] = 1; if (!RM) { var ch = g.querySelector('.nc-dn-chip[data-i="' + i + '"]'); if (ch) { ch.classList.remove('pop'); void ch.offsetWidth; ch.classList.add('pop'); } } } });
      save(); draw();
    });
    g.querySelector('.nc-dn-rainb').addEventListener('click', function () { S.rain = 1; save(); ping(); draw(); });
    $$('.nc-dn-ro', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = L.rainOpts[+b.dataset.i];
        if (o.ok) { S.rainA = +b.dataset.i; save(); ping(); draw(); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-dn-rfb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    $$('.nc-dn-vo', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = L.varOpts[+b.dataset.i];
        if (o.ok) { S.varA = 1; save(); ping(); bind({ pondDone: 1 }); note('🌧️ Part 4 done: your table, the rain, and the twist.'); draw(); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-dn-vfb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    EXTRA_LINES.push(function () {
      if (!allTagged()) return ['--- PART 4: THE DRYING POND ---', '(table not finished yet)'];
      return ['--- PART 4: THE DRYING POND ---', L.orgs.map(function (o) { return o.name + ': ' + tName(o.ans); }).join(' · ') + (S.varA ? ' · Deeper-digging frogs last longer: variation.' : '')];
    });
    draw();
  }


  /* ───────────── 21.02 Warm-Up: slice the pie (drag two handles on a pie to predict a mix) ───────────── */
  function beakSVG(k, cls) {
    // shaded model of a finch head with a small, medium or large seed-cracking beak (labeled as a model on the page)
    var sc = k === 's' ? 0.72 : k === 'm' ? 1 : 1.3;
    return '<svg class="' + (cls || 'nc-pi-beak') + '" viewBox="0 0 60 44" aria-hidden="true"><defs><radialGradient id="nc-bk-h' + k + '" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#7a6248"/><stop offset="1" stop-color="#3b2c1e"/></radialGradient><linearGradient id="nc-bk-b' + k + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4c27a"/><stop offset="1" stop-color="#c9853a"/></linearGradient></defs>' +
      '<circle cx="20" cy="22" r="15" fill="url(#nc-bk-h' + k + ')"/><circle cx="24" cy="18" r="2.4" fill="#111"/><circle cx="24.7" cy="17.3" r="0.8" fill="#fff"/>' +
      '<g transform="translate(32 22) scale(' + sc + ')"><path d="M0 -7 Q9 -7 16 0 Q9 7 0 7 Z" fill="url(#nc-bk-b' + k + ')" stroke="#8a5a24" stroke-width="0.8"/><path d="M0 0 L15 0" stroke="#8a5a24" stroke-width="0.8"/></g></svg>';
  }
  function pieArc(cx, cy, r, a0, a1) { // percents 0..100, clockwise from the top
    if (a1 - a0 <= 0) return '';
    if (a1 - a0 >= 100) return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
    var t0 = (a0 * 3.6 - 90) * Math.PI / 180, t1 = (a1 * 3.6 - 90) * Math.PI / 180;
    var x0 = cx + r * Math.cos(t0), y0 = cy + r * Math.sin(t0), x1 = cx + r * Math.cos(t1), y1 = cy + r * Math.sin(t1);
    return '<path d="M' + cx + ' ' + cy + ' L' + x0.toFixed(2) + ' ' + y0.toFixed(2) + ' A' + r + ' ' + r + ' 0 ' + (a1 - a0 > 50 ? 1 : 0) + ' 1 ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' Z"/>';
  }
  function pieSVG(vals, G, cls, r, handles) {
    var c = r + 14, s = '', acc = 0;
    vals.forEach(function (v, i) { var p = pieArc(c, c, r, acc, acc + v); if (p) s += p.replace(/^<(path|circle)/, '<$1 fill="' + G[i].color + '" stroke="#fff" stroke-width="2"'); acc += v; });
    acc = 0;
    vals.forEach(function (v, i) { if (v >= 7) { var m = ((acc + v / 2) * 3.6 - 90) * Math.PI / 180; s += '<text x="' + (c + r * 0.62 * Math.cos(m)).toFixed(1) + '" y="' + (c + r * 0.62 * Math.sin(m) + 5).toFixed(1) + '" text-anchor="middle" font-size="' + (r > 80 ? 16 : 12) + '" font-weight="900" fill="' + (i === 0 ? '#2B1D12' : '#fff') + '">' + v + '%</text>'; } acc += v; });
    if (handles) handles.forEach(function (p, i) { var t = (p * 3.6 - 90) * Math.PI / 180; s += '<line x1="' + c + '" y1="' + c + '" x2="' + (c + r * Math.cos(t)).toFixed(1) + '" y2="' + (c + r * Math.sin(t)).toFixed(1) + '" stroke="#fff" stroke-width="3"/><circle class="nc-pi-h" data-h="' + i + '" cx="' + (c + r * Math.cos(t)).toFixed(1) + '" cy="' + (c + r * Math.sin(t)).toFixed(1) + '" r="13"/>'; });
    return '<svg class="' + cls + '" viewBox="0 0 ' + (2 * c) + ' ' + (2 * c) + '">' + s + '</svg>';
  }
  function buildPie() {
    var P = D.pie; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var host = pred.closest('.response-q') || pred.parentNode;
    var card = host.closest('.activity-card') || host.parentNode;
    $$('.callout, .socratic-q', card).forEach(hide);
    store.pi = store.pi || {}; var S = store.pi;
    if (S.s == null) { S.s = 60; S.m = 30; }
    var G = P.groups;
    var g = mk('div', 'nc-g nc-pi');
    g.innerHTML = '<div class="nc-g-k">Warm-Up game</div><h4 class="nc-g-t">' + esc(P.title) + '</h4><p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<figure class="nc-tr-fig"><img src="' + esc(P.photo) + '" alt="' + esc(P.photoAlt) + '" loading="lazy"><figcaption class="nc-credit">' + esc(P.photoCap) + '</figcaption></figure>' +
      '<div class="nc-pi-key">' + G.map(function (q) { return '<span><i style="background:' + q.color + '"></i>' + beakSVG(q.k) + esc(q.name) + '</span>'; }).join('') + '</div>' +
      '<div class="nc-pi-stage"><div class="nc-pi-before"><b>' + esc(P.beforeLabel) + '</b><div class="nc-pi-bsvg"></div></div>' +
        '<div class="nc-pi-guess"><b>' + esc(P.guessLabel) + '</b><div class="nc-pi-gsvg"></div></div></div>' +
      '<div class="nc-pi-sl"><label>' + esc(G[0].name) + ': <b class="nc-pi-vs"></b><input type="range" class="nc-pi-rs" min="0" max="100" step="5"></label>' +
        '<label>' + esc(G[1].name) + ': <b class="nc-pi-vm"></b><input type="range" class="nc-pi-rm" min="0" max="100" step="5"></label>' +
        '<div class="nc-pi-vl">' + esc(G[2].name) + ': <b class="nc-pi-l"></b> (the rest)</div></div>' +
      '<p class="nc-credit">' + esc(P.model) + '</p>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-pi-save">' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-pi-edit" hidden>' + esc(P.editLabel) + '</button></div>' +
      '<div class="nc-fb nc-pi-fb" aria-live="polite"></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    before(host, g);
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    pred.placeholder = P.placeholder || '';
    g.querySelector('.nc-pi-bsvg').innerHTML = pieSVG(P.before, G, 'nc-pi-small', 60);
    var gs = g.querySelector('.nc-pi-gsvg'), rs = g.querySelector('.nc-pi-rs'), rm = g.querySelector('.nc-pi-rm'), fb = g.querySelector('.nc-pi-fb');
    var saveB = g.querySelector('.nc-pi-save'), editB = g.querySelector('.nc-pi-edit');
    function L() { return 100 - S.s - S.m; }
    PRED_LINE = function () {
      if (!S.saved) return ['--- WARM-UP: MY PREDICTION ---', 'My guess: (not saved yet)'];
      return ['--- WARM-UP: MY PREDICTION ---', 'My guess for after the drought: small beaks ' + S.s + '%, medium ' + S.m + '%, large ' + L() + '%'];
    };
    var drag = -1;
    function draw() {
      var saved = !!S.saved, locked = !!S.revealed;
      gs.innerHTML = pieSVG([S.s, S.m, L()], G, 'nc-pi-big' + (saved ? ' saved' : ''), 120, saved ? null : [S.s, S.s + S.m]);
      rs.value = S.s; rm.max = 100 - S.s; rm.value = S.m;
      g.querySelector('.nc-pi-vs').textContent = S.s + '%'; g.querySelector('.nc-pi-vm').textContent = S.m + '%'; g.querySelector('.nc-pi-l').textContent = L() + '%';
      rs.disabled = rm.disabled = saved;
      saveB.hidden = saved; saveB.disabled = !S.touched; saveB.title = S.touched ? '' : P.notYet;
      editB.hidden = !saved || locked;
      fb.innerHTML = saved ? '✅ ' + esc(P.saved.replace('{s}', S.s).replace('{m}', S.m).replace('{l}', L())) + (locked ? '<br>🔒 ' + esc(P.locked) : '') : '';
      g.classList.toggle('nc-done', saved);
      bindHandles(); refresh();
    }
    function pctAt(e) {
      var svg = gs.querySelector('svg'), r = svg.getBoundingClientRect(), t = e.touches ? e.touches[0] : e;
      var x = t.clientX - (r.left + r.width / 2), y = t.clientY - (r.top + r.height / 2);
      var a = Math.atan2(y, x) * 180 / Math.PI + 90; if (a < 0) a += 360;
      return Math.round(a / 3.6 / 5) * 5;
    }
    function move(e) {
      if (drag < 0 || S.saved) return; e.preventDefault();
      var p = pctAt(e);
      if (drag === 0) { var b = S.s + S.m; p = clamp(p === 100 && S.s < 50 ? 0 : p, 0, b); S.m = b - p; S.s = p; }
      else { if (p === 0 && S.s + S.m > 50) p = 100; p = clamp(p, S.s, 100); S.m = p - S.s; }
      S.touched = 1; save(); draw();
    }
    function bindHandles() {
      $$('.nc-pi-h', gs).forEach(function (h) {
        h.addEventListener('pointerdown', function (e) { drag = +h.dataset.h; try { gs.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
      });
    }
    gs.addEventListener('pointermove', move);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { gs.addEventListener(ev, function () { drag = -1; }); });
    rs.addEventListener('input', function () { S.s = +rs.value; if (S.s + S.m > 100) S.m = 100 - S.s; S.touched = 1; save(); draw(); });
    rm.addEventListener('input', function () { S.m = Math.min(+rm.value, 100 - S.s); S.touched = 1; save(); draw(); });
    saveB.addEventListener('click', function () { S.saved = 1; save(); ping(); bind({ pieGuess: { small: S.s, medium: S.m, large: L() } }); draw(); });
    editB.addEventListener('click', function () { S.saved = 0; save(); draw(); });
    document.addEventListener('nc:pi', draw);
    draw();
  }

  /* ───────────── 21.02 Part 2: turn the year (a month dial with gated stops) ───────────── */
  function buildDial() {
    var Y = D.dial; if (!Y) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.dl = store.dl || {}; var S = store.dl; S.ok = S.ok || {}; if (S.i == null) S.i = 0;
    var R = 104, C = 130, ticks = '';
    Y.short.forEach(function (m, i) {
      var t = (i * 30 - 90) * Math.PI / 180;
      ticks += '<line x1="' + (C + (R - 8) * Math.cos(t)).toFixed(1) + '" y1="' + (C + (R - 8) * Math.sin(t)).toFixed(1) + '" x2="' + (C + (R + 6) * Math.cos(t)).toFixed(1) + '" y2="' + (C + (R + 6) * Math.sin(t)).toFixed(1) + '" stroke="#b8a68f" stroke-width="2"/>' +
        '<text class="nc-dl-m" data-i="' + i + '" x="' + (C + (R - 34) * Math.cos(t)).toFixed(1) + '" y="' + (C + (R - 34) * Math.sin(t) + 4).toFixed(1) + '" text-anchor="middle">' + m + '</text>';
    });
    Y.stops.forEach(function (s) { var t = (s.at * 30 - 90) * Math.PI / 180; ticks += '<circle class="nc-dl-stop" data-at="' + s.at + '" cx="' + (C + (R + 14) * Math.cos(t)).toFixed(1) + '" cy="' + (C + (R + 14) * Math.sin(t)).toFixed(1) + '" r="5"/>'; });
    var g = mk('div', 'nc-g nc-dl');
    g.innerHTML = gameHead(Y.kicker, Y.title) + '<p class="nc-p">' + esc(Y.intro) + '</p>' + job(Y.job) +
      '<div class="nc-dl-wrap"><div class="nc-dl-dialbox"><svg class="nc-dl-dial" viewBox="0 0 260 260" role="img" aria-label="A dial with the twelve months of 1977"><circle cx="' + C + '" cy="' + C + '" r="' + (R + 14) + '" fill="#f6f1e8" stroke="#E8DDD2" stroke-width="2"/><path class="nc-dl-arc" fill="none" stroke="#e8b04a" stroke-width="10" stroke-linecap="round"/>' + ticks +
        '<line class="nc-dl-hand" x1="' + C + '" y1="' + C + '" stroke="#0E1C42" stroke-width="4" stroke-linecap="round"/><circle cx="' + C + '" cy="' + C + '" r="7" fill="#0E1C42"/><circle class="nc-dl-knob" r="15"/>' +
        '<text class="nc-dl-yr" x="' + C + '" y="' + (C + 34) + '" text-anchor="middle">' + Y.year + '</text></svg>' +
        '<div class="nc-dl-steps"><button type="button" class="nc-cup-edit nc-dl-prev" aria-label="Back one month">◀</button><input type="range" class="nc-dl-range" min="0" max="11" step="1" aria-label="Month of 1977"><button type="button" class="nc-cup-edit nc-dl-next" aria-label="Forward one month">▶</button></div></div>' +
        '<div class="nc-dl-panel"><div class="nc-dl-mon" aria-live="polite"></div>' +
          '<div class="nc-dl-row"><span>🌧️ ' + esc(Y.rainLabel) + ': <b class="nc-dl-rain"></b></span><div class="nc-dl-bar nc-dl-rbar"><i></i><em title="' + esc(Y.needLabel) + '"></em></div><small>│ = ' + esc(Y.needLabel) + '</small></div>' +
          '<div class="nc-dl-seeds">' +
            '<div class="nc-dl-seed"><img src="' + esc(Y.softImg) + '" alt="' + esc(Y.softAlt) + '" loading="lazy"><span>' + esc(Y.softName) + '</span><div class="nc-dl-bar nc-dl-sbar"><i></i></div><b class="nc-dl-sv"></b></div>' +
            '<div class="nc-dl-seed"><img src="' + esc(Y.hardImg) + '" alt="' + esc(Y.hardAlt) + '" loading="lazy"><span>' + esc(Y.hardName) + '</span><div class="nc-dl-bar nc-dl-hbar"><i></i></div><b class="nc-dl-hv"></b></div>' +
          '</div>' +
          '<div class="nc-dl-row"><span>🐦 ' + esc(Y.birdsLabel) + ': <b class="nc-dl-birds"></b></span><div class="nc-dl-bar nc-dl-bbar"><i></i></div></div>' +
        '</div></div>' +
      '<div class="nc-dl-q" hidden><div class="nc-q"></div><div class="nc-opts"></div><div class="nc-fb" aria-live="polite"></div></div>' +
      '<div class="nc-fb nc-dl-done" hidden>✅ ' + esc(Y.done) + '</div>' +
      '<p class="nc-credit">' + esc(Y.model) + '</p>' +
      '<button type="button" class="nc-cup-edit nc-dl-reset">' + esc(Y.resetLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Y.credit) + '</p>';
    body.appendChild(g);
    var svg = g.querySelector('.nc-dl-dial'), range = g.querySelector('.nc-dl-range'), qBox = g.querySelector('.nc-dl-q');
    function gate() { for (var k = 0; k < Y.stops.length; k++) if (!S.ok[k]) return Y.stops[k].at; return 11; }
    function stopAt(i) { for (var k = 0; k < Y.stops.length; k++) if (Y.stops[k].at === i) return k; return -1; }
    function allOk() { return Y.stops.every(function (s, k) { return S.ok[k]; }); }
    function go(i) { i = clamp(i, 0, 11); if (i > gate()) { i = gate(); ping(true); } if (i !== S.i) { S.i = i; save(); } draw(); }
    function draw() {
      var i = S.i, t = (i * 30 - 90) * Math.PI / 180, kx = C + R * Math.cos(t), ky = C + R * Math.sin(t);
      var hand = svg.querySelector('.nc-dl-hand'); hand.setAttribute('x2', (C + (R - 50) * Math.cos(t)).toFixed(1)); hand.setAttribute('y2', (C + (R - 50) * Math.sin(t)).toFixed(1));
      var kn = svg.querySelector('.nc-dl-knob'); kn.setAttribute('cx', kx.toFixed(1)); kn.setAttribute('cy', ky.toFixed(1));
      var a1 = (i * 30 - 90) * Math.PI / 180, top = -Math.PI / 2;
      svg.querySelector('.nc-dl-arc').setAttribute('d', i ? 'M' + C + ' ' + (C - R) + ' A' + R + ' ' + R + ' 0 ' + (i * 30 > 180 ? 1 : 0) + ' 1 ' + (C + R * Math.cos(a1)).toFixed(1) + ' ' + (C + R * Math.sin(a1)).toFixed(1) : '');
      $$('.nc-dl-m', svg).forEach(function (m) { m.classList.toggle('on', +m.dataset.i === i); m.classList.toggle('past', +m.dataset.i < i); });
      $$('.nc-dl-stop', svg).forEach(function (s, k) { s.classList.toggle('ok', !!S.ok[k]); });
      range.value = i;
      g.querySelector('.nc-dl-mon').textContent = Y.months[i] + ' ' + Y.year;
      g.querySelector('.nc-dl-rain').textContent = Y.rain[i] + ' mm';
      g.querySelector('.nc-dl-rbar i').style.width = (Y.rain[i] / 40 * 100) + '%'; g.querySelector('.nc-dl-rbar em').style.left = (Y.need / 40 * 100) + '%';
      g.querySelector('.nc-dl-sbar i').style.width = Y.soft[i] + '%'; g.querySelector('.nc-dl-sv').textContent = Y.soft[i] + '% left';
      g.querySelector('.nc-dl-hbar i').style.width = Y.hard[i] + '%'; g.querySelector('.nc-dl-hv').textContent = Y.hard[i] + '% left';
      g.querySelector('.nc-dl-birds').textContent = Y.birds[i].toLocaleString('en-US');
      g.querySelector('.nc-dl-bbar i').style.width = (Y.birds[i] / Y.birds[0] * 100) + '%';
      g.querySelector('.nc-dl-prev').disabled = i === 0;
      var nx = g.querySelector('.nc-dl-next'); nx.disabled = i === 11; nx.title = i >= gate() && i < 11 ? 'Answer the question first' : '';
      var k = stopAt(i);
      if (k > -1) {
        var st = Y.stops[k]; qBox.hidden = false;
        qBox.querySelector('.nc-q').textContent = st.q;
        var oBox = qBox.querySelector('.nc-opts');
        if (oBox.dataset.k !== String(k)) {
          oBox.dataset.k = k; qBox.querySelector('.nc-fb').innerHTML = '';
          oBox.innerHTML = st.opts.map(function (o, j) { return '<button type="button" class="nc-opt nc-dl-o" data-j="' + j + '">' + esc(o.t) + '</button>'; }).join('');
          $$('.nc-dl-o', oBox).forEach(function (b) {
            b.addEventListener('click', function () {
              var o = st.opts[+b.dataset.j];
              if (o.ok) { S.ok[k] = 1; save(); ping(); if (allOk()) { bind({ drought: 1 }); note('🗓️ Part 2 done: you lived through 1977.'); } draw(); }
              else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); qBox.querySelector('.nc-fb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
            });
          });
        }
        if (S.ok[k]) { $$('.nc-dl-o', qBox).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!st.opts[+b.dataset.j].ok); }); qBox.querySelector('.nc-fb').innerHTML = '✅ ' + esc(st.win) + (k < Y.stops.length - 1 ? ' Turn the dial on.' : ''); }
      } else qBox.hidden = true;
      g.querySelector('.nc-dl-done').hidden = !allOk();
      g.classList.toggle('nc-done', allOk());
      refresh();
    }
    var dragging = false;
    function monthAt(e) {
      var r = svg.getBoundingClientRect(), t = e.touches ? e.touches[0] : e;
      var x = (t.clientX - r.left) * 260 / r.width - C, y = (t.clientY - r.top) * 260 / r.height - C;
      var a = Math.atan2(y, x) * 180 / Math.PI + 90; if (a < 0) a += 360;
      var m = Math.round(a / 30) % 12;
      if (S.i >= 9 && m <= 2) m = 11; // don't wrap from December back to January by accident
      return m;
    }
    svg.addEventListener('pointerdown', function (e) { dragging = true; try { svg.setPointerCapture(e.pointerId); } catch (x) {} go(monthAt(e)); e.preventDefault(); });
    svg.addEventListener('pointermove', function (e) { if (dragging) { e.preventDefault(); go(monthAt(e)); } });
    ['pointerup', 'pointercancel'].forEach(function (ev) { svg.addEventListener(ev, function () { dragging = false; }); });
    range.addEventListener('input', function () { go(+range.value); });
    g.querySelector('.nc-dl-prev').addEventListener('click', function () { go(S.i - 1); });
    g.querySelector('.nc-dl-next').addEventListener('click', function () { go(S.i + 1); });
    g.querySelector('.nc-dl-reset').addEventListener('click', function () { S.i = 0; save(); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 2: TURN THE YEAR ---', allOk() ? 'I turned the dial through 1977: about 24 mm of rain, no nesting, the soft seeds gone first, and about 1,200 finches down to about 180.' : '(not finished yet)']; });
    draw();
  }

  /* ───────────── 21.02 Part 3: follow one banded bird (measure the same individual over time) ───────────── */
  function buildOneBird() {
    var O = D.onebird; if (!O) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.ob = store.ob || {}; var S = store.ob; if (S.n == null) S.n = 0;
    var LO = 8, HI = 11.5;
    function band(b) { return '<svg class="nc-ob-band" viewBox="0 0 40 24" aria-hidden="true"><rect x="16" y="0" width="8" height="24" fill="#c9853a"/><rect x="12" y="4" width="16" height="7" rx="2" fill="' + b.c1 + '" stroke="#333" stroke-width="0.7"/><rect x="12" y="13" width="16" height="7" rx="2" fill="' + b.c2 + '" stroke="#333" stroke-width="0.7"/></svg>'; }
    var g = mk('div', 'nc-g nc-ob');
    g.innerHTML = gameHead(O.kicker, O.title) + '<p class="nc-p">' + esc(O.intro) + '</p>' + job(O.job) +
      '<figure class="nc-tr-fig"><img src="' + esc(O.photo) + '" alt="' + esc(O.photoAlt) + '" loading="lazy"' + (O.photoPos ? ' style="object-position:' + esc(O.photoPos) + '"' : '') + '><figcaption class="nc-credit">' + esc(O.photoCap) + '</figcaption></figure>' +
      '<div class="nc-q">' + esc(O.pickLabel) + '</div><div class="nc-ob-picks">' + O.birds.map(function (b, i) { return '<button type="button" class="nc-opt nc-ob-p" data-i="' + i + '">' + band(b) + '<span>' + esc(b.band) + ' band</span></button>'; }).join('') + '</div>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-ob-meas"></button></div>' +
      '<table class="nc-dn-tab nc-ob-tab"><thead><tr><th>' + esc(O.colDate) + '</th><th>' + esc(O.colBird) + '</th><th>' + esc(O.colAvg) + '</th></tr></thead><tbody></tbody></table>' +
      '<svg class="nc-ob-line" viewBox="0 0 600 92" role="img" aria-label="' + esc(O.lineLabel) + '"></svg>' +
      '<div class="nc-ob-ask" hidden><div class="nc-q">' + esc(O.ask) + '</div><div class="nc-opts">' + O.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-ob-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-ob-afb" aria-live="polite"></div>' +
        '<button type="button" class="nc-cup-edit nc-ob-again">' + esc(O.againLabel) + '</button></div>' +
      '<div class="nc-ob-mis" hidden><h5 class="nc-dn-h">' + esc(O.misT) + '</h5><button type="button" class="nc-btn nc-ob-rain">' + esc(O.rainLabel) + '</button>' +
        '<div class="nc-ob-rt" hidden><p class="nc-p">' + esc(O.rainText) + '</p><div class="nc-q">' + esc(O.ask2) + '</div><div class="nc-opts">' + O.opts2.map(function (o, i) { return '<button type="button" class="nc-opt nc-ob-o2" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-ob-afb2" aria-live="polite"></div></div></div>' +
      '<p class="nc-credit">' + esc(O.model) + '</p>';
    body.appendChild(g);
    var measB = g.querySelector('.nc-ob-meas'), tb = g.querySelector('.nc-ob-tab tbody'), line = g.querySelector('.nc-ob-line');
    function X(v) { return 30 + (v - LO) / (HI - LO) * 540; }
    function alive(k) { var b = O.birds[S.b]; return k <= b.last; }
    function draw() {
      var has = S.b != null;
      $$('.nc-ob-p', g).forEach(function (b) { b.classList.toggle('sel', +b.dataset.i === S.b); b.disabled = has && S.n > 0 && S.n < 4; });
      measB.disabled = !has || S.n >= 4;
      measB.textContent = !has ? O.pickFirst : S.n >= 4 ? '📏 All four measured' : O.measureLabel.replace('{d}', O.dates[S.n]);
      var rows = '';
      for (var k = 0; k < S.n; k++) rows += '<tr><th>' + esc(O.dates[k]) + '</th><td>' + (alive(k) ? O.birds[S.b].mm.toFixed(1) + ' mm' : '<i>' + esc(O.gone) + '</i>') + '</td><td>' + O.avg[k].toFixed(1) + ' mm</td></tr>';
      tb.innerHTML = rows || '<tr><td colspan="3">…</td></tr>';
      var s = '<line x1="30" y1="52" x2="570" y2="52" stroke="#b8a68f" stroke-width="2"/>';
      for (var v = 8; v <= 11.5; v += 0.5) s += '<line x1="' + X(v) + '" y1="47" x2="' + X(v) + '" y2="57" stroke="#b8a68f"/>' + (v % 1 === 0 ? '<text x="' + X(v) + '" y="74" text-anchor="middle" font-size="12" fill="#7a6a58">' + v + ' mm</text>' : '');
      for (var j = 0; j < S.n; j++) s += '<circle cx="' + X(O.avg[j]).toFixed(1) + '" cy="52" r="' + (j === S.n - 1 ? 8 : 4) + '" fill="#e8b04a" opacity="' + (j === S.n - 1 ? 1 : 0.45) + '"/>';
      if (S.n) s += '<text x="' + X(O.avg[S.n - 1]).toFixed(1) + '" y="88" text-anchor="middle" font-size="11" font-weight="800" fill="#9c6a1a">' + esc(O.avgDot) + '</text>';
      if (has && (S.n === 0 || alive(S.n - 1))) s += '<circle cx="' + X(O.birds[S.b].mm).toFixed(1) + '" cy="52" r="9" fill="' + O.birds[S.b].c1 + '" stroke="#0E1C42" stroke-width="2"/><text x="' + X(O.birds[S.b].mm).toFixed(1) + '" y="30" text-anchor="middle" font-size="11" font-weight="800" fill="#0E1C42">' + esc(O.meDot) + '</text>';
      s += '<text x="30" y="14" font-size="11" fill="#7a6a58">' + esc(O.lineLabel) + '</text>';
      line.innerHTML = s;
      g.querySelector('.nc-ob-ask').hidden = S.n < 4 && !S.answered;
      if (S.answered) { $$('.nc-ob-o', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!O.opts[+b.dataset.i].ok); }); g.querySelector('.nc-ob-afb').innerHTML = '✅ ' + esc(O.win); }
      g.querySelector('.nc-ob-again').hidden = !S.answered;
      g.querySelector('.nc-ob-mis').hidden = !S.answered;
      var rb = g.querySelector('.nc-ob-rain'); rb.disabled = !!S.rain; rb.textContent = S.rain ? '🌧️ 1983: the rains came back' : O.rainLabel;
      g.querySelector('.nc-ob-rt').hidden = !S.rain;
      if (S.answered2) { $$('.nc-ob-o2', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!O.opts2[+b.dataset.i].ok); }); g.querySelector('.nc-ob-afb2').innerHTML = '✅ ' + esc(O.win2); }
      g.classList.toggle('nc-done', !!S.answered2);
      refresh();
    }
    $$('.nc-ob-p', g).forEach(function (b) { b.addEventListener('click', function () { S.b = +b.dataset.i; S.n = 0; save(); draw(); }); });
    measB.addEventListener('click', function () { if (S.b == null || S.n >= 4) return; S.n++; S.seen = S.seen || {}; S.seen[S.b] = 1; save(); ping(); draw(); });
    g.querySelector('.nc-ob-again').addEventListener('click', function () { S.b = null; S.n = 0; save(); draw(); });
    function ans(cls, opts, key, fbSel, after) {
      $$(cls, g).forEach(function (b) {
        b.addEventListener('click', function () {
          var o = opts[+b.dataset.i];
          if (o.ok) { S[key] = 1; save(); ping(); if (after) after(); draw(); }
          else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector(fbSel).innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        });
      });
    }
    ans('.nc-ob-o', O.opts, 'answered', '.nc-ob-afb');
    ans('.nc-ob-o2', O.opts2, 'answered2', '.nc-ob-afb2', function () { bind({ oneBird: 1 }); note('🐦 Part 3 done: no single bird changed.'); });
    g.querySelector('.nc-ob-rain').addEventListener('click', function () { S.rain = 1; save(); ping(); draw(); });
    EXTRA_LINES.push(function () {
      if (!S.answered) return ['--- PART 3: ONE BIRD, ALL YEAR ---', '(not finished yet)'];
      var b = S.b != null ? O.birds[S.b] : null;
      return ['--- PART 3: ONE BIRD, ALL YEAR ---', (b ? 'I followed the ' + b.band.toLowerCase() + ' banded finch: beak ' + b.mm.toFixed(1) + ' mm every time' + (b.last < 3 ? ', until it was not found (it did not survive).' : ', and it survived.') + ' ' : '') + 'No single bird\'s beak changed; the flock\'s average moved.'];
    });
    draw();
  }

  /* ───────────── 21.02 Part 4: paint a 100-square grid, then counts vs. percents ───────────── */
  function buildGrid() {
    var Q = D.grid; if (!Q) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    store.gd = store.gd || {}; var S = store.gd; if (!S.c || S.c.length !== 100) S.c = new Array(101).join('.').split(''); if (!S.brush) S.brush = 's'; if (!S.mode) S.mode = 'n';
    var G = (D.pie && D.pie.groups) || [{ k: 's', name: 'Small beaks', color: '#E8B04A' }, { k: 'm', name: 'Medium beaks', color: '#9C7650' }, { k: 'l', name: 'Large beaks', color: '#0E1C42' }];
    var COL = {}; G.forEach(function (q) { COL[q.k] = q.color; });
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(Q.icon) + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(Q.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(Q.cardIntro) + '</p><div class="nc-g nc-gd"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-gd'), R = Q.rows, cells = '';
    for (var i = 0; i < 100; i++) cells += '<button type="button" class="nc-gd-c" data-i="' + i + '" aria-label="Square ' + (i + 1) + '"></button>';
    g.innerHTML = gameHead(Q.kicker, Q.title) +
      '<figure class="nc-tr-fig"><img src="' + esc(Q.figure) + '" alt="' + esc(Q.figAlt) + '" loading="lazy"><figcaption class="nc-credit">' + esc(Q.figCap) + '</figcaption></figure>' +
      '<p class="nc-p">' + esc(Q.intro) + '</p>' +
      '<table class="nc-dn-tab nc-gd-tab"><thead><tr>' + Q.cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        R.map(function (r) { return '<tr data-k="' + r.k + '"><th><i class="nc-gd-sw" style="background:' + COL[r.k] + '"></i>' + esc(r.name) + '</th><td>' + r.before.toLocaleString('en-US') + '</td><td>' + r.bp + '%</td><td>' + r.after + '</td><td class="nc-gd-ap">?</td></tr>'; }).join('') +
        '<tr class="nc-gd-tot"><th>Total</th><td>' + R.reduce(function (a, r) { return a + r.before; }, 0).toLocaleString('en-US') + '</td><td>100%</td><td>' + R.reduce(function (a, r) { return a + r.after; }, 0) + '</td><td class="nc-gd-apt">?</td></tr></tbody></table>' +
      '<p class="nc-credit nc-gd-note">⚠️ ' + esc(Q.note) + '</p>' + job(Q.job) +
      '<div class="nc-gd-brush" role="group" aria-label="Paint with">' + G.map(function (q) { return '<button type="button" class="nc-opt nc-gd-b" data-k="' + q.k + '"><i style="background:' + q.color + '"></i>' + esc(q.name) + '</button>'; }).join('') + '<button type="button" class="nc-opt nc-gd-b" data-k=".">🧽 ' + esc(Q.eraser) + '</button></div>' +
      '<div class="nc-gd-wrap"><div class="nc-gd-grid" role="group" aria-label="100 squares, one for every 1 out of 100 birds">' + cells + '</div>' +
        '<div class="nc-gd-side"><div class="nc-gd-cnt" aria-live="polite"></div><p class="nc-p nc-gd-hint">💡 ' + esc(Q.hint) + '</p><details class="nc-gd-how"><summary>🧮 Show me how</summary><p class="nc-p">' + esc(Q.how) + '</p></details></div></div>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-gd-check">' + esc(Q.checkLabel) + '</button><button type="button" class="nc-cup-edit nc-gd-clear">' + esc(Q.clearLabel) + '</button></div>' +
      '<div class="nc-fb nc-gd-fb" aria-live="polite"></div>' +
      '<div class="nc-gd-after" hidden><h5 class="nc-dn-h">📊 ' + esc(Q.graphTitle) + '</h5>' +
        '<div class="nc-gd-mode" role="group" aria-label="Show"><button type="button" class="nc-opt nc-gd-md" data-m="n">' + esc(Q.countsLabel) + '</button><button type="button" class="nc-opt nc-gd-md" data-m="p">' + esc(Q.pctLabel) + '</button></div>' +
        '<div class="nc-dt-key"><span><i style="background:#b9ad9e"></i>' + esc(Q.before) + '</span><span><i style="background:#d4772c"></i>' + esc(Q.after) + '</span></div>' +
        '<svg class="nc-gd-svg" viewBox="0 0 600 250" role="img" aria-label="Double bar graph of finches by beak size, before and after the drought"></svg>' +
        '<div class="nc-q">' + esc(Q.ask) + '</div><div class="nc-opts">' + Q.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-gd-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-gd-afb" aria-live="polite"></div>' +
        '<div class="nc-wow nc-gd-wow" hidden><div class="nc-wow-k">' + esc(Q.wow.head) + '</div><p class="nc-wow-nums">' + esc(Q.wow.line) + '</p><p class="nc-wow-chain">' + esc(Q.wow.chain) + '</p></div>' +
        '<div class="nc-reveal nc-gd-cmp" hidden><h5>' + esc(Q.reveal.title) + '</h5><div class="nc-mt-rows nc-gd-rows"></div></div>' +
        '<div class="nc-wow nc-gd-twist" hidden><div class="nc-wow-k">The twist</div><blockquote class="nc-wow-q">' + esc(Q.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(Q.twist.line) + '</p><p class="nc-wow-chain">' + esc(Q.twist.chain) + '</p></div>' +
      '</div>' +
      '<p class="nc-credit">' + esc(Q.credit) + '</p>';
    var grid = g.querySelector('.nc-gd-grid'), fb = g.querySelector('.nc-gd-fb');
    function count() { var n = { s: 0, m: 0, l: 0, '.': 0 }; S.c.forEach(function (c) { n[c]++; }); return n; }
    function rowName(k) { return R.filter(function (r) { return r.k === k; })[0].name; }
    function paintCell(el) {
      if (!el || !el.classList || !el.classList.contains('nc-gd-c') || S.done) return;
      var i = +el.dataset.i; if (S.c[i] === S.brush) return;
      S.c[i] = S.brush; el.style.background = S.brush === '.' ? '' : COL[S.brush]; el.classList.toggle('on', S.brush !== '.');
      S.tries = S.tries || 0; save(); drawCount();
    }
    function drawCount() { var n = count(); g.querySelector('.nc-gd-cnt').textContent = Q.painted.replace('{s}', n.s).replace('{m}', n.m).replace('{l}', n.l).replace('{e}', n['.']); }
    function graph() {
      var W = 600, H = 250, Lm = 50, B = 34, T = 16, pct = S.mode === 'p', top = pct ? 100 : 800, st = pct ? 20 : 200, slot = (W - Lm - 10) / R.length, bw = slot * 0.3, s = '';
      for (var v = 0; v <= top; v += st) { var y = H - B - v / top * (H - B - T); s += '<line x1="' + Lm + '" y1="' + y.toFixed(1) + '" x2="' + (W - 10) + '" y2="' + y.toFixed(1) + '" stroke="#f0e8dc"/><text x="' + (Lm - 6) + '" y="' + (y + 3).toFixed(1) + '" font-size="10" fill="#7a6a58" text-anchor="end">' + v + (pct ? '%' : '') + '</text>'; }
      R.forEach(function (r, i) {
        [[pct ? r.bp : r.before, '#b9ad9e'], [pct ? r.ap : r.after, '#d4772c']].forEach(function (p, k) {
          var x = Lm + i * slot + slot * 0.18 + k * (bw + 4), h = Math.max(1.5, p[0] / top * (H - B - T));
          s += '<rect x="' + x.toFixed(1) + '" y="' + (H - B - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="' + p[1] + '"/><text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - B - h - 4).toFixed(1) + '" font-size="11" font-weight="800" fill="#2B1D12" text-anchor="middle">' + p[0] + (pct ? '%' : '') + '</text>';
        });
        s += '<text x="' + (Lm + i * slot + slot / 2).toFixed(1) + '" y="' + (H - B + 18) + '" font-size="12" font-weight="800" fill="#2B1D12" text-anchor="middle">' + esc(r.name) + ' beaks</text>';
      });
      s += '<text x="' + Lm + '" y="10" font-size="10" fill="#7a6a58">' + (pct ? 'Percent of the flock' : 'Number of finches') + '</text>';
      g.querySelector('.nc-gd-svg').innerHTML = s;
    }
    function draw() {
      $$('.nc-gd-c', grid).forEach(function (el, i) { var c = S.c[i]; el.style.background = c === '.' ? '' : COL[c]; el.classList.toggle('on', c !== '.'); el.disabled = !!S.done; });
      $$('.nc-gd-b', g).forEach(function (b) { b.classList.toggle('sel', b.dataset.k === S.brush); b.disabled = !!S.done; });
      g.querySelector('.nc-gd-check').disabled = !!S.done; g.querySelector('.nc-gd-check').textContent = S.done ? '✅ Grid checked' : Q.checkLabel;
      g.querySelector('.nc-gd-clear').hidden = !!S.done;
      drawCount();
      R.forEach(function (r) { g.querySelector('tr[data-k="' + r.k + '"] .nc-gd-ap').textContent = S.done ? r.ap + '%' : '?'; });
      g.querySelector('.nc-gd-apt').textContent = S.done ? '100%' : '?';
      if (S.done) fb.innerHTML = '✅ ' + esc(Q.win);
      g.querySelector('.nc-gd-after').hidden = !S.done;
      $$('.nc-gd-md', g).forEach(function (b) { b.classList.toggle('sel', b.dataset.m === S.mode); });
      if (S.done) graph();
      if (S.answered) { $$('.nc-gd-o', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!Q.opts[+b.dataset.i].ok); }); g.querySelector('.nc-gd-afb').innerHTML = '✅ ' + esc(Q.opts.filter(function (o) { return o.ok; })[0].t); }
      g.querySelector('.nc-gd-wow').hidden = !S.answered;
      var cmp = g.querySelector('.nc-gd-cmp'); cmp.hidden = !S.answered;
      if (S.answered) {
        var pi = store.pi || {}, RV = Q.reveal, gl = [pi.s, pi.m, pi.s != null ? 100 - pi.s - pi.m : null];
        g.querySelector('.nc-gd-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>' + esc(RV.colPred) + '</span><span>' + esc(RV.colData) + '</span></div>' +
          R.map(function (r, i) { return '<div class="nc-mt-r"><b>' + esc(r.name) + ' beaks</b><span>' + (pi.saved ? gl[i] + '%' : esc(RV.notSaved)) + '</span><span class="nc-mt-ev">' + r.ap + '%</span></div>'; }).join('');
        if (!pi.revealed) { pi.revealed = 1; store.pi = pi; save(); document.dispatchEvent(new Event('nc:pi')); }
      }
      g.querySelector('.nc-gd-twist').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    var painting = false;
    grid.addEventListener('pointerdown', function (e) { if (S.done) return; painting = true; try { grid.releasePointerCapture(e.pointerId); } catch (x) {} paintCell(e.target); e.preventDefault(); });
    grid.addEventListener('pointermove', function (e) { if (!painting) return; e.preventDefault(); paintCell(document.elementFromPoint(e.clientX, e.clientY)); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { grid.addEventListener(ev, function () { painting = false; }); });
    document.addEventListener('pointerup', function () { painting = false; });
    grid.addEventListener('click', function (e) { if (e.detail === 0) paintCell(e.target); }); // keyboard Enter/Space
    $$('.nc-gd-b', g).forEach(function (b) { b.addEventListener('click', function () { S.brush = b.dataset.k; save(); draw(); }); });
    g.querySelector('.nc-gd-clear').addEventListener('click', function () { S.c = new Array(101).join('.').split(''); save(); fb.innerHTML = ''; draw(); });
    g.querySelector('.nc-gd-check').addEventListener('click', function () {
      var n = count();
      if (n['.'] > 0) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(Q.fill) + '</span>'; return; }
      var bad = R.filter(function (r) { return n[r.k] !== r.ap; })[0];
      if (bad) { ping(true); S.tries = (S.tries || 0) + 1; save(); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc((n[bad.k] > bad.ap ? Q.tooMany : Q.tooFew).replace('{name}', bad.name + ' beaks').replace('{n}', n[bad.k]).replace('{c}', bad.after)) + '</span>'; return; }
      S.done = 1; save(); ping(); bind({ percentCard: R.map(function (r) { return r.ap; }) }); draw();
    });
    $$('.nc-gd-md', g).forEach(function (b) { b.addEventListener('click', function () { S.mode = b.dataset.m; save(); draw(); }); });
    $$('.nc-gd-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = Q.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); note('📊 Part 4 done: 50% of the flock, but 30 fewer birds.'); draw(); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-gd-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    EXTRA_LINES.push(function () {
      if (!S.done) return ['--- PART 4: MY PERCENT GRID ---', '(grid not checked yet)'];
      return ['--- PART 4: MY PERCENT GRID ---', 'After the drought: small beaks 15%, medium 35%, large 50%.' + (S.answered ? ' Large-beaked finches went from 120 to 90 birds, but from 10% to 50% of the flock.' : '')];
    });
    draw();
  }


  /* ───────────── 22.01 Warm-Up: find the hidden animal, then guess how it got its look ───────────── */
  function buildFind() {
    var F = D.find; if (!F) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var host = pred.closest('.response-q') || pred.parentNode;
    var card = host.closest('.activity-card') || host.parentNode;
    $$('.callout, .socratic-q', card).forEach(hide);
    store.fi = store.fi || {}; var S = store.fi;
    var g = mk('div', 'nc-g nc-fi');
    g.innerHTML = '<div class="nc-g-k">Warm-Up game</div><h4 class="nc-g-t">' + esc(F.title) + '</h4><p class="nc-p">' + esc(F.intro) + '</p>' + job(F.job) +
      '<div class="nc-fi-bar"><button type="button" class="nc-btn nc-fi-go">' + esc(F.startLabel) + '</button><span class="nc-fi-clock" aria-live="polite">0.0 s</span><button type="button" class="nc-cup-edit nc-fi-hint" hidden>' + esc(F.hintLabel) + '</button><button type="button" class="nc-cup-edit nc-fi-give" hidden>' + esc(F.giveLabel) + '</button></div>' +
      '<div class="nc-fi-stage"><img class="nc-fi-img" src="' + esc(F.photo) + '" alt="' + esc(F.photoAlt) + '" draggable="false"><div class="nc-fi-cover">' + esc(F.coverLabel) + '</div><div class="nc-fi-ring" hidden></div><div class="nc-fi-marks"></div></div>' +
      '<p class="nc-credit">' + esc(F.photoCap) + '</p>' +
      '<div class="nc-fb nc-fi-fb" aria-live="polite"></div>' +
      (F.open ? '<figure class="nc-fi-open" hidden><img src="' + esc(F.open.img) + '" alt="' + esc(F.open.alt) + '" loading="lazy"><figcaption>' + esc(F.open.cap) + '</figcaption></figure>' : '') +
      '<div class="nc-fi-q" hidden><div class="nc-q">' + esc(F.q) + '</div><div class="nc-opts">' + F.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-fi-o" data-i="' + i + '">' + esc(o) + '</button>'; }).join('') + '</div>' +
        '<div class="nc-rw-ctl"><button type="button" class="nc-btn nc-fi-save" disabled>' + esc(F.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-fi-edit" hidden>' + esc(F.editLabel) + '</button></div>' +
        '<div class="nc-fb nc-fi-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(F.reasonPrompt) + '</label>';
    before(host, g);
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    pred.placeholder = F.placeholder || '';
    var stage = g.querySelector('.nc-fi-stage'), img = g.querySelector('.nc-fi-img'), clock = g.querySelector('.nc-fi-clock'), fb = g.querySelector('.nc-fi-fb'), ring = g.querySelector('.nc-fi-ring'), marks = g.querySelector('.nc-fi-marks');
    var T = F.target, t0 = 0, timer = null;
    ring.style.left = T.x + '%'; ring.style.top = T.y + '%'; ring.style.width = T.w + '%'; ring.style.height = T.h + '%';
    PRED_LINE = function () {
      var found = S.found ? (S.gave ? 'I needed to be shown where it was.' : 'I found it in ' + S.secs.toFixed(1) + ' seconds.') : '(not found yet)';
      return ['--- WARM-UP: MY PREDICTION ---', found + ' How it got its leaf look: ' + (S.saved ? F.opts[S.pick] : '(not saved yet)')];
    };
    function stopT() { if (timer) { clearInterval(timer); timer = null; } }
    function draw() {
      var hunting = !!S.hunting && !S.found;
      g.querySelector('.nc-fi-cover').hidden = hunting || !!S.found;
      g.querySelector('.nc-fi-go').hidden = hunting || !!S.found;
      g.querySelector('.nc-fi-hint').hidden = !hunting || (S.miss || 0) < 2;
      g.querySelector('.nc-fi-give').hidden = !hunting || (S.miss || 0) < 4;
      ring.hidden = !S.found && !S.hinted;
      ring.classList.toggle('nc-fi-ok', !!S.found);
      if (S.found) { clock.textContent = S.gave ? F.shownLabel : S.secs.toFixed(1) + ' s'; fb.innerHTML = '✅ ' + esc(S.gave ? F.shown : F.found.replace('{s}', S.secs.toFixed(1))); }
      g.querySelector('.nc-fi-q').hidden = !S.found;
      if (F.open) g.querySelector('.nc-fi-open').hidden = !S.found;
      var saved = !!S.saved, locked = !!S.revealed;
      $$('.nc-fi-o', g).forEach(function (b) { b.classList.toggle('sel', +b.dataset.i === S.pick); b.disabled = saved; });
      var sv = g.querySelector('.nc-fi-save'); sv.hidden = saved; sv.disabled = S.pick == null;
      g.querySelector('.nc-fi-edit').hidden = !saved || locked;
      g.querySelector('.nc-fi-sfb').innerHTML = saved ? '✅ ' + esc(F.saved) + (locked ? '<br>🔒 ' + esc(F.locked) : '') : '';
      g.classList.toggle('nc-done', saved);
      refresh();
    }
    g.querySelector('.nc-fi-go').addEventListener('click', function () {
      S.hunting = 1; S.miss = 0; save(); t0 = Date.now(); marks.innerHTML = '';
      stopT(); timer = setInterval(function () { clock.textContent = ((Date.now() - t0) / 1000).toFixed(1) + ' s'; }, 100);
      draw();
    });
    stage.addEventListener('click', function (e) {
      if (!S.hunting || S.found) return;
      var r = img.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100;
      var pad = 3, hit = x >= T.x - pad && x <= T.x + T.w + pad && y >= T.y - pad && y <= T.y + T.h + pad;
      if (hit) { stopT(); S.found = 1; S.secs = t0 ? (Date.now() - t0) / 1000 : 0; save(); ping(); draw(); return; }
      S.miss = (S.miss || 0) + 1; save(); ping(true);
      var m = mk('span', 'nc-fi-x', '✕'); m.style.left = x + '%'; m.style.top = y + '%'; marks.appendChild(m);
      fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(S.miss >= 2 ? F.missHint : F.miss) + '</span>';
      draw();
    });
    g.querySelector('.nc-fi-hint').addEventListener('click', function () { S.hinted = 1; save(); ring.hidden = false; ring.classList.add('nc-fi-pulse'); setTimeout(function () { ring.classList.remove('nc-fi-pulse'); if (!S.found) ring.hidden = true; }, 1600); });
    g.querySelector('.nc-fi-give').addEventListener('click', function () { stopT(); S.found = 1; S.gave = 1; S.secs = t0 ? (Date.now() - t0) / 1000 : 0; save(); draw(); });
    $$('.nc-fi-o', g).forEach(function (b) { b.addEventListener('click', function () { S.pick = +b.dataset.i; save(); draw(); }); });
    g.querySelector('.nc-fi-save').addEventListener('click', function () { S.saved = 1; save(); ping(); bind({ hiddenAnimal: { secs: S.gave ? null : +S.secs.toFixed(1), pick: S.pick } }); draw(); });
    g.querySelector('.nc-fi-edit').addEventListener('click', function () { S.saved = 0; save(); draw(); });
    document.addEventListener('nc:fi', draw);
    if (S.hunting && !S.found) { S.hunting = 0; save(); }  // a reload restarts the search with a fresh timer
    draw();
  }

  /* ───────────── 22.01 Part 2: change the season behind a real hare, with an early-melt switch ───────────── */
  function buildSeason() {
    var Z = D.season; if (!Z) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.se = store.se || {}; var S = store.se; if (S.m == null) S.m = 0; S.seen = S.seen || {};
    var g = mk('div', 'nc-g nc-se');
    g.innerHTML = gameHead(Z.kicker, Z.title) + '<p class="nc-p">' + esc(Z.intro) + '</p>' + job(Z.job) +
      '<div class="nc-se-stage">' + Z.photos.map(function (p, i) { return '<img class="nc-se-ph" data-i="' + i + '" src="' + esc(p.img) + '" alt="' + esc(p.alt) + '" loading="lazy">'; }).join('') +
        '<div class="nc-se-tag"></div></div>' +
      '<label class="nc-se-l">' + esc(Z.monthLabel) + ': <b class="nc-se-mon"></b><input type="range" class="nc-se-range" min="0" max="11" step="1"></label>' +
      '<div class="nc-se-meter"><span>🦅 ' + esc(Z.meterLabel) + '</span><div class="nc-dl-bar"><i></i></div><b class="nc-se-mv"></b></div>' +
      '<div class="nc-se-melt" hidden><button type="button" class="nc-btn nc-se-mb">' + esc(Z.meltLabel) + '</button><p class="nc-p nc-se-mt" hidden>' + esc(Z.meltText) + '</p></div>' +
      '<div class="nc-se-ask" hidden><div class="nc-q">' + esc(Z.ask) + '</div><div class="nc-opts">' + Z.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-se-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-se-afb" aria-live="polite"></div></div>' +
      '<p class="nc-credit">' + esc(Z.model) + '</p><p class="nc-credit">' + esc(Z.credit) + '</p>';
    body.appendChild(g);
    var range = g.querySelector('.nc-se-range');
    function state() { // which photo and how easy to spot, for this month (with or without the early melt)
      var M = Z.months[S.m], ph = M.p, spot = M.spot, tag = M.tag;
      if (S.melt && M.melt) { ph = M.melt.p; spot = M.melt.spot; tag = M.melt.tag; }
      return { ph: ph, spot: spot, tag: tag };
    }
    function draw() {
      var st = state();
      $$('.nc-se-ph', g).forEach(function (im) { im.classList.toggle('on', +im.dataset.i === st.ph); });
      g.querySelector('.nc-se-tag').textContent = st.tag;
      g.querySelector('.nc-se-mon').textContent = Z.monthNames[S.m];
      range.value = S.m;
      g.querySelector('.nc-se-meter i').style.width = st.spot + '%';
      g.querySelector('.nc-se-meter i').style.background = st.spot > 60 ? '#d33c3c' : st.spot > 35 ? '#e2a23a' : '#34B76F';
      g.querySelector('.nc-se-mv').textContent = st.spot > 60 ? Z.easy : st.spot > 35 ? Z.medium : Z.hard;
      var seenAll = Z.need.every(function (k) { return S.seen[k]; });
      g.querySelector('.nc-se-melt').hidden = !seenAll;
      var mb = g.querySelector('.nc-se-mb'); mb.textContent = S.melt ? Z.meltOff : Z.meltLabel;
      g.querySelector('.nc-se-mt').hidden = !S.melt;
      g.querySelector('.nc-se-ask').hidden = !S.meltSeen;
      if (S.answered) { $$('.nc-se-o', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!Z.opts[+b.dataset.i].ok); }); g.querySelector('.nc-se-afb').innerHTML = '✅ ' + esc(Z.win); }
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    function mark() { var M = Z.months[S.m]; if (M.key) S.seen[M.key] = 1; if (S.melt && M.melt) S.meltSeen = 1; save(); }
    range.addEventListener('input', function () { S.m = +range.value; mark(); draw(); });
    g.querySelector('.nc-se-mb').addEventListener('click', function () { S.melt = S.melt ? 0 : 1; if (S.melt && !Z.months[S.m].melt) S.m = Z.meltMonth; mark(); ping(); draw(); });
    $$('.nc-se-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = Z.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ hare: 1 }); note('🐇 Part 2 done: the hare can’t change its coat on purpose.'); draw(); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-se-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    EXTRA_LINES.push(function () { return ['--- PART 2: CHANGE THE SEASON ---', S.answered ? 'The hare\'s coat changes with day length, not because it wants to. When the snow melted early, the white hare was easy for a hawk to spot.' : '(not finished yet)']; });
    mark(); draw();
  }

  /* ───────────── 22.01 Part 3: hatchling night run (beach lights off/on, release, count) ───────────── */
  function buildHatch() {
    var H = D.hatch; if (!H) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.ht = store.ht || {}; var S = store.ht; S.runs = S.runs || {};
    var N = H.count || 20, W = 600, Hh = 300, NEST = { x: 300, y: 205 };
    var g = mk('div', 'nc-g nc-ht');
    g.innerHTML = gameHead(H.kicker, H.title) + '<p class="nc-p">' + esc(H.intro) + '</p>' + job(H.job) +
      '<div class="nc-ht-stage"><img class="nc-ht-bg" src="' + esc(H.photo) + '" alt="' + esc(H.photoAlt) + '"><div class="nc-ht-glow"></div>' +
        '<svg class="nc-ht-svg" viewBox="0 0 ' + W + ' ' + Hh + '" aria-hidden="true"><g class="nc-ht-lamps"></g><g class="nc-ht-turtles"></g></svg>' +
        '<div class="nc-ht-lbl nc-ht-sea">' + esc(H.seaLabel) + '</div><div class="nc-ht-lbl nc-ht-land">' + esc(H.landLabel) + '</div></div>' +
      '<p class="nc-credit">' + esc(H.photoCap) + '</p>' +
      '<div class="nc-rw-ctl"><button type="button" class="nc-opt nc-ht-light" aria-pressed="false"></button><button type="button" class="nc-btn nc-ht-go">' + esc(H.goLabel) + '</button></div>' +
      '<table class="nc-dn-tab nc-ht-tab"><thead><tr><th>' + esc(H.colLights) + '</th><th>' + esc(H.colSea) + '</th><th>' + esc(H.colLost) + '</th></tr></thead><tbody></tbody></table>' +
      '<div class="nc-fb nc-ht-fb" aria-live="polite"></div>' +
      '<div class="nc-ht-ask" hidden><div class="nc-q">' + esc(H.ask) + '</div><div class="nc-opts">' + H.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-ht-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-ht-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-ht-wow" hidden><div class="nc-wow-k">' + esc(H.law.head) + '</div><p class="nc-wow-nums">' + esc(H.law.line) + '</p></div>' +
      '<p class="nc-credit">' + esc(H.model) + '</p>';
    body.appendChild(g);
    var svg = g.querySelector('.nc-ht-svg'), tg = svg.querySelector('.nc-ht-turtles'), lamps = svg.querySelector('.nc-ht-lamps'), goB = g.querySelector('.nc-ht-go'), lightB = g.querySelector('.nc-ht-light');
    var running = false;
    function turtle(x, y, a) { return '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + a.toFixed(0) + ')"><ellipse rx="5.5" ry="4.2" fill="#3b2f22" stroke="#d8c9a8" stroke-width="0.8"/><circle cx="6" cy="0" r="2" fill="#3b2f22"/><path d="M-1 -4 l-3 -3 M-1 4 l-3 3 M3 -3.5 l3 -3 M3 3.5 l3 3" stroke="#3b2f22" stroke-width="1.6"/></g>'; }
    function draw() {
      lightB.textContent = S.lights ? H.lightsOn : H.lightsOff; lightB.setAttribute('aria-pressed', String(!!S.lights)); lightB.classList.toggle('sel', !!S.lights);
      g.querySelector('.nc-ht-stage').classList.toggle('lit', !!S.lights);
      lamps.innerHTML = S.lights ? [120, 260, 400, 520].map(function (x) { return '<circle cx="' + x + '" cy="288" r="7" fill="#ffe39a"/><circle cx="' + x + '" cy="288" r="22" fill="#ffd36a" opacity=".35"/>'; }).join('') : '';
      lightB.disabled = goB.disabled = running;
      var rows = ['off', 'on'].filter(function (k) { return S.runs[k]; }).map(function (k) { var r = S.runs[k]; return '<tr><th>' + esc(k === 'on' ? H.rowOn : H.rowOff) + '</th><td>' + r.sea + ' of ' + N + '</td><td>' + r.lost + '</td></tr>'; });
      g.querySelector('.nc-ht-tab tbody').innerHTML = rows.join('') || '<tr><td colspan="3">…</td></tr>';
      var both = S.runs.off && S.runs.on;
      g.querySelector('.nc-ht-fb').textContent = both ? '' : (S.runs.off || S.runs.on ? H.tryOther : H.first);
      g.querySelector('.nc-ht-ask').hidden = !both;
      if (S.answered) { $$('.nc-ht-o', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!H.opts[+b.dataset.i].ok); }); g.querySelector('.nc-ht-afb').innerHTML = '✅ ' + esc(H.win); }
      g.querySelector('.nc-ht-wow').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    function run() {
      if (running) return; running = true; draw();
      var lit = !!S.lights, T = [], i;
      for (i = 0; i < N; i++) {
        // each hatchling crawls toward the brightest horizon: the sea glow when it's dark; most head to the lamps when they're on
        var toLand = lit && (i % 20) < (H.lostWhenLit || 15);
        var tx = toLand ? 100 + (i * 53) % 420 : 60 + (i * 97) % 480, ty = toLand ? 292 : 20;
        T.push({ x: NEST.x + ((i * 37) % 30 - 15), y: NEST.y + ((i * 17) % 16 - 8), tx: tx, ty: ty, land: toLand, sp: 0.8 + ((i * 29) % 10) / 20, wob: (i * 13) % 7 });
      }
      var steps = 0, max = RM ? 1 : 160;
      function frame() {
        steps++;
        tg.innerHTML = T.map(function (t) {
          var k = RM ? 1 : Math.min(1, steps * t.sp / max);
          var x = t.x + (t.tx - t.x) * k + Math.sin(steps / 6 + t.wob) * 3 * (1 - k), y = t.y + (t.ty - t.y) * k;
          var a = Math.atan2(t.ty - t.y, t.tx - t.x) * 180 / Math.PI;
          return turtle(x, y, a);
        }).join('');
        if (steps < max && !T.every(function (t) { return steps * t.sp >= max; })) requestAnimationFrame(frame);
        else {
          var lost = T.filter(function (t) { return t.land; }).length;
          S.runs[lit ? 'on' : 'off'] = { sea: N - lost, lost: lost }; save(); running = false; ping(lost > N / 2);
          draw();
        }
      }
      if (RM) frame(); else requestAnimationFrame(frame);
    }
    lightB.addEventListener('click', function () { if (running) return; S.lights = S.lights ? 0 : 1; save(); tg.innerHTML = ''; draw(); });
    goB.addEventListener('click', run);
    $$('.nc-ht-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = H.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ hatchlings: S.runs }); note('🐢 Part 3 done: born knowing the way.'); draw(); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-ht-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    EXTRA_LINES.push(function () {
      var o = S.runs.off, n = S.runs.on;
      return ['--- PART 3: HATCHLING NIGHT RUN ---', (o ? 'Lights off: ' + o.sea + ' of ' + N + ' reached the sea. ' : '') + (n ? 'Lights on: ' + n.sea + ' of ' + N + ' reached the sea.' : '') + (S.answered ? ' Nobody taught them the way: it is a behavior they are born with.' : '') || '(not finished yet)'];
    });
    draw();
  }

  /* ───────────── 22.01 Part 4: three lenses on one animal, then sort with the lenses ───────────── */
  function buildLens() {
    var L = D.lens; if (!L) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    store.ln = store.ln || {}; var S = store.ln; S.found = S.found || {}; S.sorted = S.sorted || {}; if (!S.lens) S.lens = L.lenses[0].k;
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(L.icon) + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(L.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(L.cardIntro) + '</p><div class="nc-g nc-ln"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-ln');
    function lensName(k) { return L.lenses.filter(function (x) { return x.k === k; })[0].name; }
    g.innerHTML = gameHead(L.kicker, L.title) + '<p class="nc-p">' + esc(L.intro) + '</p>' + job(L.job) +
      '<div class="nc-ln-lenses" role="group" aria-label="Pick a lens">' + L.lenses.map(function (x) { return '<button type="button" class="nc-opt nc-ln-l" data-k="' + x.k + '">' + x.icon + ' ' + esc(x.name) + '</button>'; }).join('') + '</div>' +
      '<p class="nc-p nc-ln-ask" aria-live="polite"></p>' +
      '<div class="nc-ln-panels">' + L.panels.map(function (p, i) {
        return '<figure class="nc-ln-panel" data-i="' + i + '"><div class="nc-ln-ph"><img src="' + esc(p.img) + '" alt="' + esc(p.alt) + '" loading="lazy">' +
          p.spots.map(function (s, j) { return '<button type="button" class="nc-ln-s" data-i="' + i + '" data-j="' + j + '" style="left:' + s.x + '%;top:' + s.y + '%" aria-label="' + esc(s.name) + '">' + (j + 1) + '</button>'; }).join('') +
          '</div><figcaption>' + esc(p.cap) + '</figcaption></figure>';
      }).join('') + '</div>' +
      '<div class="nc-fb nc-ln-fb" aria-live="polite"></div>' +
      '<div class="nc-ln-three" hidden><h5 class="nc-dn-h">' + esc(L.threeTitle) + '</h5><div class="nc-mt-rows nc-ln-rows"></div></div>' +
      '<div class="nc-ln-sort" hidden><h5 class="nc-dn-h">' + esc(L.sortTitle) + '</h5><p class="nc-p">' + esc(L.sortIntro) + '</p><div class="nc-ln-orgs">' + L.orgs.map(function (o, i) { return '<button type="button" class="nc-opt nc-ln-o" data-i="' + i + '"><b>' + esc(o.name) + '</b><span>' + esc(o.clue) + '</span><em class="nc-ln-tag"></em></button>'; }).join('') + '</div><div class="nc-fb nc-ln-sfb" aria-live="polite"></div></div>' +
      '<div class="nc-reveal nc-ln-cmp" hidden><h5>' + esc(L.reveal.title) + '</h5><div class="nc-mt-rows nc-ln-crows"></div></div>' +
      '<div class="nc-wow nc-ln-twist" hidden><div class="nc-wow-k">The twist</div><blockquote class="nc-wow-q">' + esc(L.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(L.twist.line) + '</p><p class="nc-wow-chain">' + esc(L.twist.chain) + '</p></div>' +
      '<p class="nc-credit">' + esc(L.credit) + '</p>';
    var fb = g.querySelector('.nc-ln-fb');
    function allFound() { return L.lenses.every(function (x) { return S.found[x.k]; }); }
    function allSorted() { return L.orgs.every(function (o, i) { return S.sorted[i]; }); }
    function draw() {
      var lz = L.lenses.filter(function (x) { return x.k === S.lens; })[0];
      $$('.nc-ln-l', g).forEach(function (b) { b.classList.toggle('sel', b.dataset.k === S.lens); b.classList.toggle('ok', !!S.found[b.dataset.k]); });
      g.querySelector('.nc-ln-ask').innerHTML = '<b>' + lz.icon + ' ' + esc(lz.name) + ':</b> ' + esc(allFound() && !allSorted() ? lz.sortAsk : lz.ask);
      g.classList.remove('lens-body', 'lens-action', 'lens-timing'); g.classList.add('lens-' + S.lens);
      $$('.nc-ln-s', g).forEach(function (b) { var s = L.panels[+b.dataset.i].spots[+b.dataset.j]; b.classList.toggle('ok', S.found[s.k] === b.dataset.i + '-' + b.dataset.j); });
      var three = g.querySelector('.nc-ln-three'); three.hidden = !allFound();
      if (allFound()) g.querySelector('.nc-ln-rows').innerHTML = L.lenses.map(function (x) { var ij = S.found[x.k].split('-'), s = L.panels[+ij[0]].spots[+ij[1]]; return '<div class="nc-mt-r"><b>' + x.icon + ' ' + esc(x.name) + '</b><span>' + esc(s.name) + '</span><span class="nc-mt-ev">' + esc(s.why) + '</span></div>'; }).join('');
      g.querySelector('.nc-ln-sort').hidden = !allFound();
      $$('.nc-ln-o', g).forEach(function (b) { var i = +b.dataset.i, k = S.sorted[i]; b.classList.toggle('ok', !!k); b.disabled = !!k; b.querySelector('.nc-ln-tag').textContent = k ? lensName(k) : ''; });
      var done = allFound() && allSorted();
      if (done) g.querySelector('.nc-ln-sfb').innerHTML = '✅ ' + esc(L.sortWin);
      var cmp = g.querySelector('.nc-ln-cmp'); cmp.hidden = !done;
      if (done) {
        var fi = store.fi || {}, R = L.reveal, F = D.find || { opts: [] };
        g.querySelector('.nc-ln-crows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>' + esc(R.colPred) + '</span><span>' + esc(R.colData) + '</span></div>' +
          '<div class="nc-mt-r"><b>' + esc(R.rowQ) + '</b><span>' + esc(fi.saved ? F.opts[fi.pick] : R.notSaved) + '</span><span class="nc-mt-ev">' + esc(R.real) + '</span></div>';
        if (!fi.revealed) { fi.revealed = 1; store.fi = fi; save(); document.dispatchEvent(new Event('nc:fi')); }
      }
      g.querySelector('.nc-ln-twist').hidden = !done;
      g.classList.toggle('nc-done', done);
      refresh();
    }
    $$('.nc-ln-l', g).forEach(function (b) { b.addEventListener('click', function () { S.lens = b.dataset.k; save(); fb.innerHTML = ''; draw(); }); });
    $$('.nc-ln-s', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var s = L.panels[+b.dataset.i].spots[+b.dataset.j];
        if (s.k === S.lens) { S.found[s.k] = b.dataset.i + '-' + b.dataset.j; save(); ping(); fb.innerHTML = '✅ ' + esc(s.name) + ': ' + esc(s.why); if (allFound()) note('🔍 One monarch, three kinds of adaptation.'); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(s.name) + ' ' + esc(L.wrongLens.replace('{lens}', lensName(s.k))) + '</span>'; }
        draw();
      });
    });
    $$('.nc-ln-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.dataset.i, o = L.orgs[i], sfb = g.querySelector('.nc-ln-sfb');
        if (o.k === S.lens) { S.sorted[i] = o.k; save(); ping(); sfb.innerHTML = '✅ ' + esc(o.why); if (allSorted()) { bind({ threeLens: S.found }); note('📋 Part 4 done: all six sorted.'); } }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); sfb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    EXTRA_LINES.push(function () {
      if (!allFound()) return ['--- PART 4: THREE LENSES ---', '(not finished yet)'];
      return ['--- PART 4: THREE LENSES ---', 'One monarch: ' + L.lenses.map(function (x) { var ij = S.found[x.k].split('-'); return x.name + ' = ' + L.panels[+ij[0]].spots[+ij[1]].name; }).join(' · ') + (allSorted() ? '. Sorted: ' + L.orgs.map(function (o) { return o.name + ' (' + lensName(o.k) + ')'; }).join(', ') + '.' : '')];
    });
    draw();
  }



  /* ───────────── 22.02 Warm-Up: swap two foxes between two homes, then predict ───────────── */
  function buildSwap() {
    var W = D.swap; if (!W) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var host = pred.closest('.response-q') || pred.parentNode;
    var card = host.closest('.activity-card') || host.parentNode;
    $$('.callout, .socratic-q', card).forEach(hide);
    store.sp = store.sp || {}; var S = store.sp; S.pick = S.pick || {};
    var g = mk('div', 'nc-g nc-sp');
    g.innerHTML = '<div class="nc-g-k">Warm-Up game</div><h4 class="nc-g-t">' + esc(W.title) + '</h4><p class="nc-p">' + esc(W.intro) + '</p>' + job(W.job) +
      '<div class="nc-sp-stage">' +
        '<div class="nc-sp-home nc-sp-desert"><div class="nc-sp-tag">' + esc(W.homes[0].label) + '</div><div class="nc-sp-slot" data-home="0"></div></div>' +
        '<div class="nc-sp-home nc-sp-arctic"><div class="nc-sp-tag">' + esc(W.homes[1].label) + '</div><div class="nc-sp-slot" data-home="1"></div></div>' +
      '</div>' +
      '<div class="nc-sp-ctl"><button type="button" class="nc-btn nc-sp-swap">' + esc(W.swapLabel) + '</button><button type="button" class="nc-cup-edit nc-sp-reset" hidden>' + esc(W.resetLabel) + '</button></div>' +
      '<p class="nc-credit">' + esc(W.credit) + '</p>' +
      '<div class="nc-sp-preds" hidden>' + W.foxes.map(function (f, i) {
        return '<div class="nc-sp-pred" data-k="' + f.k + '"><div class="nc-q">' + esc(f.q) + '</div><div class="nc-opts">' +
          f.opts.map(function (o, j) { return '<button type="button" class="nc-opt nc-sp-o" data-k="' + f.k + '" data-i="' + j + '">' + esc(o) + '</button>'; }).join('') + '</div></div>';
      }).join('') + '</div>' +
      '<div class="nc-sp-save" hidden><button type="button" class="nc-btn nc-sp-savebtn" disabled>' + esc(W.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-sp-edit" hidden>' + esc(W.editLabel) + '</button><div class="nc-fb nc-sp-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(W.reasonPrompt) + '</label>';
    before(host, g);
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    pred.placeholder = W.placeholder || '';
    var slot0 = g.querySelector('.nc-sp-slot[data-home="0"]'), slot1 = g.querySelector('.nc-sp-slot[data-home="1"]');
    function foxCard(f, swapped) {
      return '<figure class="nc-sp-fox' + (swapped ? ' nc-sp-wrong' : '') + '"><img src="' + esc(f.img) + '" alt="' + esc(f.alt) + '" loading="lazy"><figcaption>' + esc(f.name) + (swapped ? ' <span class="nc-sp-flag">' + esc(W.wrongFlag) + '</span>' : '') + '</figcaption></figure>';
    }
    PRED_LINE = function () {
      function nm(k) { var f = W.foxes.filter(function (x) { return x.k === k; })[0]; return f.name; }
      function ch(k) { var f = W.foxes.filter(function (x) { return x.k === k; })[0]; return S.pick[k] != null ? f.opts[S.pick[k]] : '(no pick)'; }
      return ['--- WARM-UP: SWAP THE FOXES ---', (S.saved ? 'I swapped the foxes. ' + nm(W.foxes[0].k) + ' in the Arctic: ' + ch(W.foxes[0].k) + '. ' + nm(W.foxes[1].k) + ' in the desert: ' + ch(W.foxes[1].k) + '.' : '(not saved yet)')];
    };
    function bothPicked() { return W.foxes.every(function (f) { return S.pick[f.k] != null; }); }
    function draw() {
      var sw = !!S.swapped;
      // fox 0 (desert fox) lives in home 0 normally; swapped → home 1
      slot0.innerHTML = foxCard(sw ? W.foxes[1] : W.foxes[0], sw);
      slot1.innerHTML = foxCard(sw ? W.foxes[0] : W.foxes[1], sw);
      g.querySelector('.nc-sp-swap').textContent = sw ? W.unswapLabel : W.swapLabel;
      g.querySelector('.nc-sp-reset').hidden = !sw;
      g.querySelector('.nc-sp-preds').hidden = !sw;
      g.querySelector('.nc-sp-save').hidden = !sw;
      var locked = !!S.revealed;
      $$('.nc-sp-o', g).forEach(function (b) { b.classList.toggle('sel', S.pick[b.dataset.k] === +b.dataset.i); b.disabled = !!S.saved; });
      var sv = g.querySelector('.nc-sp-savebtn'); sv.hidden = !!S.saved; sv.disabled = !bothPicked();
      g.querySelector('.nc-sp-edit').hidden = !S.saved || locked;
      g.querySelector('.nc-sp-sfb').innerHTML = S.saved ? '✅ ' + esc(W.saved) + (locked ? '<br>🔒 ' + esc(W.locked) : '') : '';
      g.classList.toggle('nc-done', !!S.saved);
      refresh();
    }
    g.querySelector('.nc-sp-swap').addEventListener('click', function () { S.swapped = S.swapped ? 0 : 1; if (!S.swapped) { S.saved = 0; } save(); ping(); draw(); });
    g.querySelector('.nc-sp-reset').addEventListener('click', function () { S.swapped = 0; S.saved = 0; save(); draw(); });
    $$('.nc-sp-o', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; S.pick[b.dataset.k] = +b.dataset.i; save(); draw(); }); });
    g.querySelector('.nc-sp-savebtn').addEventListener('click', function () { S.saved = 1; save(); ping(); bind({ swap: { pick: S.pick } }); note('🦊 Saved. Part 4 checks your prediction against the evidence.'); draw(); });
    g.querySelector('.nc-sp-edit').addEventListener('click', function () { S.saved = 0; save(); draw(); });
    document.addEventListener('nc:sp', draw);
    draw();
  }

  /* ───────────── 22.02 Part 2: build a fox from parts, run it in two homes, read the body-temperature trace ───────────── */
  function buildKit() {
    var K = D.kit; if (!K) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.kt = store.kt || {}; var S = store.kt;
    if (!S.build) S.build = { ears: 'big', coat: 'thin', feet: 'wide', color: 'sandy' };
    if (!S.env) S.env = 'desert'; S.ran = S.ran || {};
    var g = mk('div', 'nc-g nc-kit');
    g.innerHTML = gameHead(K.kicker, K.title) + '<p class="nc-p">' + esc(K.intro) + '</p>' + job(K.job) +
      '<div class="nc-kit-wrap">' +
        '<div class="nc-kit-build"><div class="nc-kit-foxbox"><svg class="nc-kit-fox" viewBox="0 0 220 200" role="img" aria-label="A simple drawing of a fox, built from the parts you pick. It is a model, not a photo."></svg><div class="nc-kit-model">model</div></div>' +
          '<div class="nc-kit-traits">' + K.traits.map(function (tr) {
            return '<div class="nc-kit-trait"><span class="nc-kit-tl">' + esc(tr.label) + '</span><div class="nc-kit-opts">' +
              tr.opts.map(function (o) { return '<button type="button" class="nc-opt nc-kit-o" data-t="' + tr.k + '" data-v="' + o.v + '">' + esc(o.t) + '</button>'; }).join('') + '</div></div>';
          }).join('') + '</div></div>' +
        '<div class="nc-kit-run">' +
          '<div class="nc-kit-envrow"><span class="nc-kit-envk">' + esc(K.envLabel) + '</span><b class="nc-kit-env"></b></div>' +
          '<svg class="nc-kit-chart" viewBox="0 0 320 180" role="img" aria-label="' + esc(K.chartAlt) + '"></svg>' +
          '<div class="nc-kit-ctl"><button type="button" class="nc-btn nc-kit-go"></button><button type="button" class="nc-opt nc-kit-move" hidden>' + esc(K.moveLabel) + '</button></div>' +
          '<div class="nc-fb nc-kit-fb" aria-live="polite"></div>' +
        '</div>' +
      '</div>' +
      '<div class="nc-kit-ask" hidden><div class="nc-q">' + esc(K.ask) + '</div><div class="nc-opts">' + K.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-kit-anso" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-kit-afb" aria-live="polite"></div></div>' +
      '<p class="nc-credit">' + esc(K.model) + '</p>';
    body.appendChild(g);
    var chart = g.querySelector('.nc-kit-chart'), fb = g.querySelector('.nc-kit-fb');
    var LO = K.band[0], HI = K.band[1], AX0 = K.axis[0], AX1 = K.axis[1];
    function num(v, a, b) { return v === a ? 1 : 0; }
    // body-temperature trace across one day and night; big ears shed heat, a thick coat holds it in
    function trace(env, b) {
      var earShed = b.ears === 'big' ? 1 : 0, insul = b.coat === 'thick' ? 1 : 0;
      var shed = earShed * 0.55 + (1 - insul) * 0.25;      // how fast this fox dumps heat
      var hold = insul * 0.55 + (1 - earShed) * 0.25;      // how well it keeps heat in
      var pts = [];
      for (var h = 0; h <= 24; h++) {
        var day = Math.sin((h - 6) / 24 * 2 * Math.PI);    // warmest near noon
        var O = env === 'desert' ? (3.2 * day + 1.8) : (1.5 * day - 6.0);
        var dev = O > 0 ? O * (1 - shed) : O * (1 - hold);
        pts.push(37 + dev);
      }
      return pts;
    }
    function ok(pts) { return pts.every(function (v) { return v >= LO && v <= HI; }); }
    function fox(b) {
      var ear = b.ears === 'big', thick = b.coat === 'thick', wide = b.feet === 'wide', white = b.color === 'white';
      var body = white ? '#eef2f6' : '#e3b57a', bodyD = white ? '#cdd6de' : '#c9924f', fur = thick ? 14 : 5;
      var ears = ear
        ? '<path d="M70 70 L52 8 Q78 24 92 66 Z" fill="' + body + '" stroke="' + bodyD + '" stroke-width="3"/><path d="M150 70 L168 8 Q142 24 128 66 Z" fill="' + body + '" stroke="' + bodyD + '" stroke-width="3"/><path d="M70 66 L60 24 Q76 38 86 64 Z" fill="#b98a6a" opacity=".6"/><path d="M150 66 L160 24 Q144 38 134 64 Z" fill="#b98a6a" opacity=".6"/>'
        : '<path d="M78 70 Q74 40 96 56 Z" fill="' + body + '" stroke="' + bodyD + '" stroke-width="3"/><path d="M142 70 Q146 40 124 56 Z" fill="' + body + '" stroke="' + bodyD + '" stroke-width="3"/>';
      var coat = thick ? '<ellipse cx="110" cy="128" rx="62" ry="50" fill="' + (white ? '#f6f9fb' : '#efd2a6') + '" opacity=".7"/>' : '';
      var feet = wide
        ? '<ellipse cx="86" cy="186" rx="15" ry="8" fill="' + bodyD + '"/><ellipse cx="134" cy="186" rx="15" ry="8" fill="' + bodyD + '"/>'
        : '<ellipse cx="90" cy="186" rx="7" ry="7" fill="' + bodyD + '"/><ellipse cx="130" cy="186" rx="7" ry="7" fill="' + bodyD + '"/>';
      return '<ellipse cx="110" cy="128" rx="' + (54 + fur) + '" ry="' + (44 + fur) + '" fill="' + body + '" stroke="' + bodyD + '" stroke-width="3"/>' + coat + ears + feet +
        '<circle cx="110" cy="120" r="40" fill="' + body + '" stroke="' + bodyD + '" stroke-width="3"/>' +
        '<circle cx="96" cy="114" r="5" fill="#2b2b2b"/><circle cx="124" cy="114" r="5" fill="#2b2b2b"/>' +
        '<path d="M103 132 h14 l-7 8 Z" fill="#2b2b2b"/><path d="M110 140 v8" stroke="#2b2b2b" stroke-width="2"/>';
    }
    function drawChart(pts, passed) {
      var W = 320, H = 180, L = 30, R = 8, T = 12, B = 24, n = pts.length;
      function X(i) { return L + i * (W - L - R) / (n - 1); }
      function Y(v) { return T + (AX1 - v) / (AX1 - AX0) * (H - T - B); }
      var band = '<rect x="' + L + '" y="' + Y(HI).toFixed(1) + '" width="' + (W - L - R) + '" height="' + (Y(LO) - Y(HI)).toFixed(1) + '" fill="#34B76F" opacity="0.16"/>' +
        '<line x1="' + L + '" y1="' + Y(HI).toFixed(1) + '" x2="' + (W - R) + '" y2="' + Y(HI).toFixed(1) + '" stroke="#34B76F" stroke-dasharray="4 3"/>' +
        '<line x1="' + L + '" y1="' + Y(LO).toFixed(1) + '" x2="' + (W - R) + '" y2="' + Y(LO).toFixed(1) + '" stroke="#34B76F" stroke-dasharray="4 3"/>' +
        '<text x="' + (L - 4) + '" y="' + (Y(HI) + 3).toFixed(1) + '" font-size="9" fill="#2f8f5b" text-anchor="end">' + HI + '°</text>' +
        '<text x="' + (L - 4) + '" y="' + (Y(LO) + 3).toFixed(1) + '" font-size="9" fill="#2f8f5b" text-anchor="end">' + LO + '°</text>';
      var path = pts.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(clamp(v, AX0, AX1)).toFixed(1); }).join(' ');
      var bad = pts.map(function (v, i) { return (v < LO || v > HI) ? '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(clamp(v, AX0, AX1)).toFixed(1) + '" r="3.3" fill="#d33c3c"/>' : ''; }).join('');
      var col = passed ? '#2f8f5b' : '#d33c3c';
      chart.innerHTML = band +
        '<text x="' + L + '" y="' + (H - 8) + '" font-size="9" fill="#7a6a58">' + esc(K.dawn) + '</text>' +
        '<text x="' + (W / 2) + '" y="' + (H - 8) + '" font-size="9" fill="#7a6a58" text-anchor="middle">' + esc(K.noon) + '</text>' +
        '<text x="' + (W - R) + '" y="' + (H - 8) + '" font-size="9" fill="#7a6a58" text-anchor="end">' + esc(K.night) + '</text>' +
        '<path d="' + path + '" fill="none" stroke="' + col + '" stroke-width="2.6" stroke-linejoin="round"/>' + bad;
    }
    function draw() {
      g.querySelector('.nc-kit-fox').innerHTML = fox(S.build);
      $$('.nc-kit-o', g).forEach(function (b) { b.classList.toggle('sel', S.build[b.dataset.t] === b.dataset.v); });
      g.querySelector('.nc-kit-env').textContent = S.env === 'desert' ? K.desert : K.arctic;
      g.querySelector('.nc-kit-env').className = 'nc-kit-env nc-kit-env-' + S.env;
      var goB = g.querySelector('.nc-kit-go');
      goB.textContent = K.runLabel.replace('{env}', S.env === 'desert' ? K.desert : K.arctic);
      var r = S.ran[S.env];
      if (r) { drawChart(r.pts, r.ok); fb.innerHTML = r.ok ? '✅ ' + esc(S.env === 'desert' ? K.passDesert : K.passArctic) : '<span class="nc-ask-no">🤔 ' + esc(r.pts[12] > HI ? K.overheat : K.freeze) + '</span>'; }
      else { drawChart(trace(S.env, S.build).map(function () { return 37; }), true); chart.querySelectorAll('path')[chart.querySelectorAll('path').length - 1]; fb.innerHTML = ''; }
      // once the desert fox survives, offer to move the SAME fox to the Arctic
      var wonDesert = S.ran.desert && S.ran.desert.ok;
      var mv = g.querySelector('.nc-kit-move');
      mv.hidden = !(wonDesert && S.env === 'desert');
      g.querySelector('.nc-kit-ask').hidden = !(S.ran.arctic && !S.ran.arctic.ok && S.deserBuild);
      if (S.answered) { $$('.nc-kit-anso', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!K.opts[+b.dataset.i].ok); }); g.querySelector('.nc-kit-afb').innerHTML = '✅ ' + esc(K.win); }
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    $$('.nc-kit-o', g).forEach(function (b) {
      b.addEventListener('click', function () { S.build[b.dataset.t] = b.dataset.v; S.ran = {}; S.env = 'desert'; S.deserBuild = null; S.answered = 0; save(); draw(); });
    });
    g.querySelector('.nc-kit-go').addEventListener('click', function () {
      var pts = trace(S.env, S.build), passed = ok(pts);
      S.ran[S.env] = { pts: pts, ok: passed }; save(); ping(!passed); draw();
    });
    g.querySelector('.nc-kit-move').addEventListener('click', function () {
      S.deserBuild = JSON.stringify(S.build); S.env = 'arctic';
      var pts = trace('arctic', S.build); S.ran.arctic = { pts: pts, ok: ok(pts) }; save(); ping(!S.ran.arctic.ok); draw();
    });
    $$('.nc-kit-anso', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = K.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ kit: 1 }); note('🦊 Part 2 done: one fox can’t win both homes.'); draw(); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-kit-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    EXTRA_LINES.push(function () {
      return ['--- PART 2: BUILD A FOX ---', S.answered ? 'A fox with big ears and a thin coat survived the desert but not the Arctic. The same trait that dumps heat in the desert loses too much heat in the cold.' : '(not finished yet)'];
    });
    draw();
  }

  /* ───────────── 22.02 Part 3: the blubber glove lab (real hands-on; type your seconds, or run a model) ───────────── */
  function buildGlove() {
    var G = D.glove; if (!G) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.gl = store.gl || {}; var S = store.gl;
    var g = mk('div', 'nc-g nc-glove');
    g.innerHTML = gameHead(G.kicker, G.title) +
      '<div class="nc-glove-how"><img src="' + esc(G.img) + '" alt="' + esc(G.alt) + '" loading="lazy"><div><p class="nc-p">' + esc(G.how) + '</p><p class="nc-p nc-glove-safe">🌱 ' + esc(G.safe) + '</p><p class="nc-credit">' + esc(G.credit) + '</p></div></div>' +
      '<ol class="nc-glove-steps">' + G.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<div class="nc-glove-grid">' + [['plain', G.plainLabel], ['blub', G.blubLabel]].map(function (row) {
        return '<div class="nc-glove-row"><span class="nc-glove-rl">' + esc(row[1]) + '</span>' +
          ['0', '1'].map(function (t) { return '<label class="nc-glove-cell">' + esc(G.trialLabel) + ' ' + (+t + 1) + '<input type="number" inputmode="numeric" min="0" max="60" class="nc-glove-in" data-k="' + row[0] + t + '"></label>'; }).join('') +
          '<span class="nc-glove-avg" data-k="' + row[0] + '">avg –</span></div>';
      }).join('') + '</div>' +
      '<div class="nc-glove-ctl"><button type="button" class="nc-opt nc-glove-model">' + esc(G.modelLabel) + '</button><button type="button" class="nc-cup-edit nc-glove-reset">' + esc(G.resetLabel) + '</button></div>' +
      '<svg class="nc-glove-bar" viewBox="0 0 320 150" role="img" aria-label="' + esc(G.barAlt) + '"></svg>' +
      '<div class="nc-fb nc-glove-fb" aria-live="polite"></div>';
    body.appendChild(g);
    var barEl = g.querySelector('.nc-glove-bar'), fb = g.querySelector('.nc-glove-fb');
    function val(k) { return S[k] == null || S[k] === '' ? null : +S[k]; }
    function avg(r) { var a = val(r + '0'), b = val(r + '1'); if (a == null && b == null) return null; if (a == null) return b; if (b == null) return a; return Math.round((a + b) / 2 * 10) / 10; }
    function done() { return avg('plain') != null && avg('blub') != null; }
    function drawBar() {
      var pa = avg('plain'), ba = avg('blub'), mx = Math.max(10, pa || 0, ba || 0), top = Math.ceil(mx / 10) * 10;
      var W = 320, H = 150, L = 34, B = 26, T = 10;
      function Y(v) { return T + (1 - v / top) * (H - T - B); }
      var ticks = '';
      for (var tv = 0; tv <= top; tv += (top > 40 ? 20 : 10)) ticks += '<line x1="' + L + '" y1="' + Y(tv).toFixed(1) + '" x2="' + (W - 8) + '" y2="' + Y(tv).toFixed(1) + '" stroke="#f0e8dc"/><text x="' + (L - 5) + '" y="' + (Y(tv) + 3).toFixed(1) + '" font-size="9" fill="#7a6a58" text-anchor="end">' + tv + '</text>';
      function bar(v, x, col, lab) {
        if (v == null) return '<text x="' + (x + 40) + '" y="' + (H - B + 16) + '" font-size="10" font-weight="700" fill="#2B1D12" text-anchor="middle">' + lab + '</text>';
        var h = Math.max(1.5, (1 - Y(v) / (H - B) ) * 0 + (H - B - Y(v)));
        return '<rect x="' + x + '" y="' + Y(v).toFixed(1) + '" width="80" height="' + (H - B - Y(v)).toFixed(1) + '" rx="4" fill="' + col + '"/>' +
          '<text x="' + (x + 40) + '" y="' + (Y(v) - 4).toFixed(1) + '" font-size="11" font-weight="700" fill="' + col + '" text-anchor="middle">' + v + ' s</text>' +
          '<text x="' + (x + 40) + '" y="' + (H - B + 16) + '" font-size="10" font-weight="700" fill="#2B1D12" text-anchor="middle">' + lab + '</text>';
      }
      barEl.innerHTML = ticks + bar(pa, 70, '#9aa7b2', G.plainShort) + bar(ba, 180, '#C8612C', G.blubShort);
    }
    function draw() {
      $$('.nc-glove-in', g).forEach(function (inp) { var k = inp.dataset.k; if (document.activeElement !== inp) inp.value = val(k) == null ? '' : val(k); });
      $$('.nc-glove-avg', g).forEach(function (a) { var v = avg(a.dataset.k); a.textContent = v == null ? 'avg –' : 'avg ' + v + ' s'; a.classList.toggle('ok', v != null); });
      drawBar();
      if (done()) {
        var pa = avg('plain'), ba = avg('blub'), d = Math.round((ba - pa) * 10) / 10;
        if (ba > pa) fb.innerHTML = '✅ ' + esc(G.win.replace('{d}', d));
        else fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(G.noRise) + '</span>';
        if (!S.bound) { S.bound = 1; save(); bind({ glove: { plain: pa, blub: ba } }); note('🧊 Your blubber data is saved.'); }
      } else fb.innerHTML = '';
      g.classList.toggle('nc-done', done());
      refresh();
    }
    $$('.nc-glove-in', g).forEach(function (inp) {
      inp.addEventListener('input', function () { var v = inp.value === '' ? null : clamp(Math.round(+inp.value), 0, 60); S[inp.dataset.k] = v; S.bound = 0; save(); draw(); });
    });
    g.querySelector('.nc-glove-model').addEventListener('click', function () {
      var m = G.modelData; S.plain0 = m[0]; S.plain1 = m[1]; S.blub0 = m[2]; S.blub1 = m[3]; S.bound = 0; save(); ping(); draw();
    });
    g.querySelector('.nc-glove-reset').addEventListener('click', function () { ['plain0', 'plain1', 'blub0', 'blub1', 'bound'].forEach(function (k) { delete S[k]; }); save(); draw(); });
    EXTRA_LINES.push(function () {
      return ['--- PART 3: BLUBBER GLOVE ---', done() ? 'Plain glove average: ' + avg('plain') + ' s. Blubber glove average: ' + avg('blub') + ' s. The blubber glove held longer, because the layer of fat is insulation.' : '(not measured yet)'];
    });
    draw();
  }

  /* ───────────── 22.02 Part 4: fill the desert vs Arctic grid, then prediction vs evidence and the twist ───────────── */
  function buildMatrix() {
    var M = D.matrix; if (!M) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    store.mx = store.mx || {}; var S = store.mx; S.placed = S.placed || {};
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(M.icon) + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(M.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(M.cardIntro) + '</p><div class="nc-g nc-mx"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-mx');
    var P = M.problems, E = M.envs;
    var head = '<div class="nc-mx-cell nc-mx-corner"></div>' + E.map(function (e) { return '<div class="nc-mx-cell nc-mx-eh">' + esc(e.label) + '</div>'; }).join('');
    var rows = P.map(function (p, pi) {
      return '<div class="nc-mx-cell nc-mx-ph"><span class="nc-mx-pi">' + esc(p.icon) + '</span>' + esc(p.label) + '</div>' +
        E.map(function (e, ei) { return '<div class="nc-mx-slot" data-p="' + pi + '" data-e="' + ei + '" role="button" tabindex="0" aria-label="' + esc(p.label + ', ' + e.label) + '"></div>'; }).join('');
    }).join('');
    g.innerHTML = gameHead(M.kicker, M.title) + '<p class="nc-p">' + esc(M.intro) + '</p>' + job(M.job) +
      '<div class="nc-mx-grid" style="grid-template-columns:1.3fr 1fr 1fr">' + head + rows + '</div>' +
      '<div class="nc-mx-pile" aria-label="Animal cards to place"></div>' +
      '<div class="nc-fb nc-mx-fb" aria-live="polite"></div>' +
      '<div class="nc-mx-reveal" hidden><h5 class="nc-dn-h">' + esc(M.reveal.title) + '</h5><div class="nc-mt-rows nc-mx-rows"></div></div>' +
      '<div class="nc-wow nc-mx-twist" hidden><div class="nc-wow-k">The twist</div><blockquote class="nc-wow-q">' + esc(M.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(M.twist.line) + '</p><p class="nc-wow-chain">' + esc(M.twist.chain) + '</p></div>' +
      '<p class="nc-credit">' + esc(M.credit) + '</p>';
    var pile = g.querySelector('.nc-mx-pile'), fb = g.querySelector('.nc-mx-fb');
    var sel = null;
    function cardEl(i) {
      var c = M.cards[i];
      var e = mk('button', 'nc-mx-c', '<img src="' + esc(c.img) + '" alt="' + esc(c.alt) + '"><span>' + esc(c.name) + '</span>');
      e.type = 'button'; e.dataset.i = i; return e;
    }
    function allPlaced() { return M.cards.every(function (c, i) { return S.placed[i]; }); }
    function draw() {
      pile.innerHTML = ''; $$('.nc-mx-slot', g).forEach(function (s) { s.innerHTML = ''; s.classList.remove('filled'); });
      M.cards.forEach(function (c, i) {
        var e = cardEl(i);
        if (S.placed[i]) { e.classList.add('nc-mx-placed'); e.disabled = true; var sl = g.querySelector('.nc-mx-slot[data-p="' + c.p + '"][data-e="' + c.e + '"]'); sl.appendChild(e); sl.classList.add('filled'); }
        else { if (sel === i) e.classList.add('sel'); pile.appendChild(e); wire(e); }
      });
      if (allPlaced()) { pile.innerHTML = '<div class="nc-mx-empty">' + esc(M.filledNote) + '</div>'; }
      var done = allPlaced();
      g.querySelector('.nc-mx-reveal').hidden = !done;
      g.querySelector('.nc-mx-twist').hidden = !done;
      if (done) {
        var sp = store.sp || {}, R = M.reveal, SW = D.swap || { foxes: [] };
        function pick(k) { var f = SW.foxes.filter(function (x) { return x.k === k; })[0]; return (sp.saved && sp.pick && sp.pick[k] != null) ? f.opts[sp.pick[k]] : R.notSaved; }
        g.querySelector('.nc-mx-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>' + esc(R.colPred) + '</span><span>' + esc(R.colData) + '</span></div>' +
          R.rows.map(function (rw) { return '<div class="nc-mt-r"><b>' + esc(rw.q) + '</b><span>' + esc(pick(rw.k)) + '</span><span class="nc-mt-ev">' + esc(rw.real) + '</span></div>'; }).join('');
        if (!sp.revealed && sp.saved) { sp.revealed = 1; store.sp = sp; save(); document.dispatchEvent(new Event('nc:sp')); }
        if (!S.doneNote) { S.doneNote = 1; save(); bind({ matrix: 1 }); note('📋 Part 4 done: the grid is full, and every adaptation matches its home.'); }
      }
      g.classList.toggle('nc-done', done);
      refresh();
    }
    function drop(i, pi, ei) {
      var c = M.cards[i];
      if (c.p === pi && c.e === ei) { S.placed[i] = 1; save(); ping(); fb.innerHTML = '✅ ' + esc(c.yes); sel = null; draw(); }
      else {
        ping(true); var wrongP = c.p !== pi, msg = wrongP ? M.wrongProblem : M.wrongEnv;
        fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(msg.replace('{name}', c.name)) + '</span>';
        var e = $('.nc-mx-c[data-i="' + i + '"]', pile); if (e && !RM) { e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }
      }
    }
    function wire(e) {
      var i = +e.dataset.i, sx = 0, sy = 0, ghost = null, moved = false;
      e.addEventListener('click', function () { if (moved) { moved = false; return; } sel = sel === i ? null : i; draw(); if (sel != null) fb.textContent = M.tapHint; });
      e.addEventListener('pointerdown', function (ev) { if (ev.button) return; sx = ev.clientX; sy = ev.clientY; moved = false; e.setPointerCapture(ev.pointerId); });
      e.addEventListener('pointermove', function (ev) {
        if (!e.hasPointerCapture(ev.pointerId)) return;
        if (!ghost && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 8) { ghost = e.cloneNode(true); ghost.className = 'nc-mx-c nc-mx-ghost'; ghost.style.width = e.offsetWidth + 'px'; document.body.appendChild(ghost); moved = true; }
        if (ghost) { ghost.style.left = (ev.clientX - 30) + 'px'; ghost.style.top = (ev.clientY - 24) + 'px'; $$('.nc-mx-slot', g).forEach(function (b) { var r = b.getBoundingClientRect(); b.classList.toggle('over', ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom); }); }
      });
      e.addEventListener('pointerup', function (ev) {
        if (!ghost) return; ghost.remove(); ghost = null;
        var over = $$('.nc-mx-slot', g).filter(function (b) { return b.classList.contains('over'); })[0];
        $$('.nc-mx-slot', g).forEach(function (b) { b.classList.remove('over'); });
        if (over) drop(i, +over.dataset.p, +over.dataset.e);
      });
    }
    $$('.nc-mx-slot', g).forEach(function (sl) {
      function go() { if (sel == null) { fb.textContent = M.pickFirst; return; } drop(sel, +sl.dataset.p, +sl.dataset.e); }
      sl.addEventListener('click', go); sl.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') go(); });
    });
    EXTRA_LINES.push(function () {
      return ['--- PART 4: DESERT VS ARCTIC GRID ---', allPlaced() ? 'The grid is full: every survival problem has a desert answer and an Arctic answer, and they are different. An adaptation is a match between a trait and a place.' : '(not finished yet)'];
    });
    draw();
  }

  /* ═══════════════ 23.01 Notebook Chain modules (matter cycle) ═══════════════ */

  /* Warm-Up: weigh the log (a prediction on a balance) — compared in Part 4 */
  function buildBalance() {
    var B = D.balance; if (!B) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.bal = store.bal || {}; var S = store.bal;
    var g = mk('div', 'nc-g nc-weigh');
    g.innerHTML = '<div class="nc-g-k">Warm-Up game</div><h4 class="nc-g-t">' + esc(B.title) + '</h4><p class="nc-p">' + esc(B.intro) + '</p>' + job(B.job) +
      '<div class="nc-weigh-stage">' +
        '<svg class="nc-weigh-svg" viewBox="0 0 440 250" role="img" aria-label="A balance scale. The left pan holds the whole log as it is today. The right pan stands for everything the log turns into after ten years.">' +
          '<line x1="214" y1="40" x2="214" y2="214" stroke="#6d5740" stroke-width="9"/>' +
          '<polygon points="190,214 238,214 214,176" fill="#6d5740"/>' +
          '<rect x="150" y="214" width="138" height="12" rx="4" fill="#6d5740"/>' +
          '<g class="nc-weigh-beam">' +
            '<line x1="64" y1="40" x2="364" y2="40" stroke="#7d6646" stroke-width="8" stroke-linecap="round"/>' +
            '<circle cx="214" cy="40" r="7" fill="#7d6646"/>' +
            '<line x1="84" y1="40" x2="84" y2="92" stroke="#9c8666" stroke-width="2.5"/>' +
            '<line x1="344" y1="40" x2="344" y2="92" stroke="#9c8666" stroke-width="2.5"/>' +
            '<g class="nc-weigh-lp"><rect x="40" y="92" width="88" height="62" rx="8" fill="#efe6d5" stroke="#b8a886" stroke-width="2"/>' +
              '<clipPath id="ncBalClip"><rect x="42" y="94" width="84" height="58" rx="7"/></clipPath>' +
              '<image href="' + esc(B.logImg) + '" x="36" y="86" width="96" height="74" clip-path="url(#ncBalClip)" preserveAspectRatio="xMidYMid slice"/>' +
              '<text x="84" y="170" font-size="10" fill="#6a5a44" text-anchor="middle">' + esc(B.leftLabel) + '</text></g>' +
            '<g class="nc-weigh-rp"><rect x="300" y="92" width="88" height="62" rx="8" fill="#f3efe6" stroke="#b8a886" stroke-width="2" stroke-dasharray="5 4"/>' +
              '<text class="nc-weigh-rq" x="344" y="130" font-size="34" fill="#c0a97e" text-anchor="middle">?</text>' +
              '<text x="344" y="170" font-size="10" fill="#6a5a44" text-anchor="middle">' + esc(B.rightLabel) + '</text></g>' +
          '</g>' +
        '</svg>' +
        '<div class="nc-weigh-side">' +
          '<div class="nc-q" style="margin-top:0">' + esc(B.q) + '</div>' +
          '<div class="nc-opts nc-weigh-opts">' + B.options.map(function (o, i) { return '<button type="button" class="nc-opt nc-weigh-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div>' +
        '</div>' +
      '</div>' +
      '<p class="nc-credit">' + esc(B.credit) + '</p>' +
      '<div class="nc-weigh-save"><button type="button" class="nc-btn nc-weigh-savebtn" disabled>' + esc(B.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-weigh-edit" hidden>' + esc(B.editLabel) + '</button><div class="nc-fb nc-weigh-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(B.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = B.placeholder || '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    var beam = g.querySelector('.nc-weigh-beam');
    function optLabel(i) { return i == null ? '(no pick)' : B.options[i].t; }
    PRED_LINE = function () { return ['--- WARM-UP: WEIGH THE LOG ---', (S.saved ? 'My prediction for the log’s matter after 10 years: ' + optLabel(S.pick) + '.' : '(not saved yet)')]; };
    function draw() {
      var tilt = S.pick == null ? 0 : (S.pick === 0 ? 11 : (S.pick === 1 ? 0 : -11)); // gone: after-pan up; same: level; more: after-pan down
      beam.setAttribute('transform', 'rotate(' + tilt + ' 214 40)'); beam.style.transition = 'transform .4s ease';
      $$('.nc-weigh-o', g).forEach(function (b) { b.classList.toggle('sel', S.pick === +b.dataset.i); b.disabled = !!S.saved; });
      var sv = g.querySelector('.nc-weigh-savebtn'); sv.hidden = !!S.saved; sv.disabled = S.pick == null;
      g.querySelector('.nc-weigh-edit').hidden = !S.saved || !!S.revealed;
      g.querySelector('.nc-weigh-sfb').innerHTML = S.saved ? '✅ ' + esc(B.saved) + (S.revealed ? '<br>🔒 ' + esc(B.locked) : '') : '';
      g.classList.toggle('nc-done', !!S.saved);
      refresh();
    }
    $$('.nc-weigh-o', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; S.pick = +b.dataset.i; save(); draw(); }); });
    g.querySelector('.nc-weigh-savebtn').addEventListener('click', function () { if (S.pick == null) return; S.saved = 1; save(); ping(); bind({ balance: { pick: S.pick } }); note('⚖️ Saved. In Part 4 you’ll weigh your prediction against the evidence.'); draw(); });
    g.querySelector('.nc-weigh-edit').addEventListener('click', function () { S.saved = 0; save(); draw(); });
    document.addEventListener('nc:bal', draw);
    draw();
  }

  /* Part 2: two tracks — matter loops back, energy flows through and escapes as heat */
  function buildTracks() {
    var T = D.tracks; if (!T) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.trk = store.trk || {}; var S = store.trk;
    var NODES = T.nodes; // [{k,label,icon}] producer, consumer, decomposer, soil (clockwise from top)
    var cx = 150, cy = 150, r = 96;
    function pos(i) { var a = -Math.PI / 2 + i * 2 * Math.PI / NODES.length; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    var ringNodes = NODES.map(function (n, i) { var p = pos(i); return '<g transform="translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')"><circle r="26" fill="#fbf7ef" stroke="#8a7a5c" stroke-width="2"/><text y="-2" font-size="18" text-anchor="middle">' + n.icon + '</text><text y="14" font-size="8.5" text-anchor="middle" fill="#5a4a34">' + esc(n.label) + '</text></g>'; }).join('');
    var arcs = NODES.map(function (n, i) { var a0 = -Math.PI / 2 + i * 2 * Math.PI / NODES.length, a1 = -Math.PI / 2 + (i + 1) * 2 * Math.PI / NODES.length; var m0 = a0 + 0.34, m1 = a1 - 0.34; var x0 = cx + r * Math.cos(m0), y0 = cy + r * Math.sin(m0), x1 = cx + r * Math.cos(m1), y1 = cy + r * Math.sin(m1); return '<path d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '" fill="none" stroke="#2f8f5b" stroke-width="2.4" marker-end="url(#ncTrkArrow)"/>'; }).join('');
    var g = mk('div', 'nc-g nc-trk');
    g.innerHTML = gameHead(T.kicker, T.title) + '<p class="nc-p">' + esc(T.intro) + '</p>' + job(T.job) +
      '<div class="nc-trk-stage">' +
        '<div class="nc-trk-panel"><div class="nc-trk-h nc-trk-h-m">' + esc(T.matterHead) + '</div>' +
          '<svg class="nc-trk-ring" viewBox="0 0 300 300" role="img" aria-label="' + esc(T.ringAlt) + '">' +
            '<defs><marker id="ncTrkArrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="#2f8f5b"/></marker></defs>' +
            arcs + ringNodes +
            '<circle class="nc-trk-matter" cx="' + cx + '" cy="' + (cy - r) + '" r="8" fill="#e0b341" stroke="#7a5a10" stroke-width="1.5" opacity="0"/>' +
          '</svg>' +
          '<div class="nc-trk-read nc-trk-mread">' + esc(T.matterRest) + '</div></div>' +
        '<div class="nc-trk-panel"><div class="nc-trk-h nc-trk-h-e">' + esc(T.energyHead) + '</div>' +
          '<svg class="nc-trk-col" viewBox="0 0 160 300" role="img" aria-label="' + esc(T.colAlt) + '">' +
            '<text x="26" y="24" font-size="20" text-anchor="middle">☀️</text><text x="26" y="40" font-size="8" text-anchor="middle" fill="#8a6a1a">' + esc(T.sunLabel) + '</text>' +
            T.chain.map(function (c, i) { var y = 70 + i * 64; return '<rect x="42" y="' + y + '" width="76" height="40" rx="7" fill="#fbf7ef" stroke="#8a7a5c" stroke-width="1.6"/><text x="80" y="' + (y + 18) + '" font-size="15" text-anchor="middle">' + c.icon + '</text><text x="80" y="' + (y + 33) + '" font-size="8" text-anchor="middle" fill="#5a4a34">' + esc(c.label) + '</text>' + '<path class="nc-trk-heat" data-i="' + i + '" d="M122 ' + (y + 14) + ' q22 -4 22 -22" fill="none" stroke="#d33c3c" stroke-width="2" marker-end="url(#ncHeatArrow)" opacity="0"/><text class="nc-trk-heatt" data-i="' + i + '" x="150" y="' + (y - 12) + '" font-size="8" fill="#d33c3c" text-anchor="end" opacity="0">' + esc(T.heatLabel) + '</text>'; }).join('') +
            '<defs><marker id="ncHeatArrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="#d33c3c"/></marker></defs>' +
            '<path class="nc-trk-epath" d="M26 44 L80 70" fill="none" stroke="#e0b341" stroke-width="2.4" marker-end="url(#ncTrkArrow)"/>' +
            '<circle class="nc-trk-energy" cx="26" cy="44" r="7" fill="#f2d35a" stroke="#8a6a1a" stroke-width="1.5" opacity="0"/>' +
          '</svg>' +
          '<div class="nc-trk-meter"><span class="nc-trk-ml">' + esc(T.energyLabel) + '</span><span class="nc-trk-mbar"><i></i></span></div>' +
          '<div class="nc-trk-read nc-trk-eread">' + esc(T.energyRest) + '</div></div>' +
      '</div>' +
      '<div class="nc-trk-ctl"><button type="button" class="nc-btn nc-trk-run">' + esc(T.runLabel) + '</button></div>' +
      '<div class="nc-trk-ask" hidden><div class="nc-q">' + esc(T.ask) + '</div><div class="nc-opts">' + T.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-trk-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-trk-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-trk-wow" hidden><div class="nc-wow-k">' + esc(T.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(T.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(T.wow.line) + '</p></div>';
    body.appendChild(g);
    var mdot = g.querySelector('.nc-trk-matter'), edot = g.querySelector('.nc-trk-energy'), bar = g.querySelector('.nc-trk-mbar i');
    var mread = g.querySelector('.nc-trk-mread'), eread = g.querySelector('.nc-trk-eread'), runB = g.querySelector('.nc-trk-run');
    var heats = $$('.nc-trk-heat', g), heatts = $$('.nc-trk-heatt', g);
    var raf = null;
    function setMatter(frac) { var a = -Math.PI / 2 + frac * 2 * Math.PI; mdot.setAttribute('cx', (cx + r * Math.cos(a)).toFixed(1)); mdot.setAttribute('cy', (cy + r * Math.sin(a)).toFixed(1)); }
    function showResult() {
      mdot.setAttribute('opacity', '1'); setMatter(0); mread.innerHTML = '✅ ' + esc(T.matterDone);
      bar.style.width = '0%'; eread.innerHTML = '✅ ' + esc(T.energyDone);
      heats.forEach(function (h) { h.setAttribute('opacity', '1'); }); heatts.forEach(function (h) { h.setAttribute('opacity', '1'); });
      g.querySelector('.nc-trk-ask').hidden = false;
    }
    function run() {
      if (raf) return;
      if (RM) { showResult(); return; }
      runB.disabled = true; mdot.setAttribute('opacity', '1'); edot.setAttribute('opacity', '1');
      heats.forEach(function (h) { h.setAttribute('opacity', '0'); }); heatts.forEach(function (h) { h.setAttribute('opacity', '0'); });
      var t0 = performance.now(), DUR = 3600;
      function frame(now) {
        var t = clamp((now - t0) / DUR, 0, 1);
        setMatter(t); // one full loop, returns to start
        bar.style.width = (100 * (1 - t)).toFixed(0) + '%';
        // energy dot slides down into the chain then fades; heat arrows light in turn
        edot.setAttribute('opacity', t < 0.85 ? '1' : String(Math.max(0, (1 - t) / 0.15)));
        var seg = clamp(t * 1.3, 0, 1); var ey = 44 + seg * (70 + (T.chain.length - 1) * 64 - 44);
        edot.setAttribute('cy', ey.toFixed(1)); edot.setAttribute('cx', (26 + seg * 54).toFixed(1));
        heats.forEach(function (h, i) { var on = t > 0.25 + i * 0.18; h.setAttribute('opacity', on ? '1' : '0'); heatts[i].setAttribute('opacity', on ? '1' : '0'); });
        if (t < 1) { raf = requestAnimationFrame(frame); }
        else { raf = null; edot.setAttribute('opacity', '0'); showResult(); if (Snd.isOn && Snd.isOn()) Snd.chime(); S.ran = 1; save(); }
      }
      raf = requestAnimationFrame(frame);
    }
    runB.addEventListener('click', run);
    $$('.nc-trk-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = T.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); $$('.nc-trk-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!T.opts[+x.dataset.i].ok); }); g.querySelector('.nc-trk-afb').innerHTML = '✅ ' + esc(T.win); g.querySelector('.nc-trk-wow').hidden = false; bind({ tracks: 1 }); note('♻️ Part 2 done: matter loops, energy escapes.'); g.classList.add('nc-done'); refresh(); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-trk-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    EXTRA_LINES.push(function () { return ['--- PART 2: MATTER VS ENERGY ---', S.answered ? 'Matter loops around the ecosystem and comes back, so no new matter is needed. Energy flows through once and leaves as heat, so new sunlight is needed every day.' : '(not finished yet)']; });
    if (S.answered) { showResult(); $$('.nc-trk-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!T.opts[+x.dataset.i].ok); }); g.querySelector('.nc-trk-afb').innerHTML = '✅ ' + esc(T.win); g.querySelector('.nc-trk-wow').hidden = false; g.classList.add('nc-done'); }
    else if (S.ran) { showResult(); }
  }

  /* Part 3: close the loop — drop each role into the ring; the cycle only runs when it is complete */
  function buildLoop() {
    var Lp = D.loop; if (!Lp) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.lp = store.lp || {}; var S = store.lp; S.placed = S.placed || {};
    var SLOTS = Lp.slots; // [{k, correct, label}] at ring positions, clockwise from top
    var cx = 160, cy = 160, r = 104;
    function pos(i) { var a = -Math.PI / 2 + i * 2 * Math.PI / SLOTS.length; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    var arcs = SLOTS.map(function (n, i) { var a0 = -Math.PI / 2 + i * 2 * Math.PI / SLOTS.length, a1 = -Math.PI / 2 + (i + 1) * 2 * Math.PI / SLOTS.length; var m0 = a0 + 0.38, m1 = a1 - 0.38; var x0 = cx + r * Math.cos(m0), y0 = cy + r * Math.sin(m0), x1 = cx + r * Math.cos(m1), y1 = cy + r * Math.sin(m1); return '<path class="nc-lp-arc" data-i="' + i + '" d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '" fill="none" stroke="#c9bda4" stroke-width="3" marker-end="url(#ncLpArrow)"/>'; }).join('');
    var slotG = SLOTS.map(function (n, i) { var p = pos(i); return '<g class="nc-lp-slot" data-i="' + i + '" transform="translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')" tabindex="0" role="button" aria-label="' + esc(n.label) + '"><circle r="30" fill="#f6efe1" stroke="#b8a886" stroke-width="2" stroke-dasharray="5 4"/><text class="nc-lp-slot-t" y="4" font-size="10" text-anchor="middle" fill="#9a8a6a">' + esc(n.hint) + '</text></g>'; }).join('');
    var g = mk('div', 'nc-g nc-lp');
    g.innerHTML = gameHead(Lp.kicker, Lp.title) + '<p class="nc-p">' + esc(Lp.intro) + '</p>' + job(Lp.job) +
      '<div class="nc-lp-stage">' +
        '<svg class="nc-lp-ring" viewBox="0 0 320 320" role="img" aria-label="' + esc(Lp.alt) + '">' +
          '<defs><marker id="ncLpArrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="#b89a5a"/></marker></defs>' +
          arcs + slotG +
          '<circle class="nc-lp-dot" r="7" fill="#2f8f5b" opacity="0"/>' +
        '</svg>' +
      '</div>' +
      '<div class="nc-lp-chips" role="group" aria-label="Role cards">' + Lp.chips.map(function (c, i) { return '<button type="button" class="nc-opt nc-lp-chip" data-k="' + c.k + '"><span class="nc-lp-ic">' + c.icon + '</span>' + esc(c.label) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-fb nc-lp-fb" aria-live="polite"></div>' +
      '<div class="nc-lp-ctl"><button type="button" class="nc-btn nc-lp-run" disabled>' + esc(Lp.runLabel) + '</button><button type="button" class="nc-cup-edit nc-lp-reset" hidden>' + esc(Lp.resetLabel) + '</button></div>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-lp-fb'), dot = g.querySelector('.nc-lp-dot'), runB = g.querySelector('.nc-lp-run');
    var sel = null, raf = null;
    function chipByK(k) { return Lp.chips.filter(function (c) { return c.k === k; })[0]; }
    function allPlaced() { return SLOTS.every(function (sl, i) { return S.placed[i]; }); }
    function draw() {
      $$('.nc-lp-chip', g).forEach(function (b) { var used = SLOTS.some(function (sl, i) { return S.placed[i] === b.dataset.k; }); b.classList.toggle('used', used); b.classList.toggle('sel', sel === b.dataset.k && !used); b.disabled = used && !S.ran ? false : false; });
      $$('.nc-lp-slot', g).forEach(function (sg) {
        var i = +sg.dataset.i, k = S.placed[i];
        var t = sg.querySelector('.nc-lp-slot-t'); var c = sg.querySelector('circle');
        if (k) { var ch = chipByK(k); t.textContent = ''; sg.querySelectorAll('.nc-lp-fill').forEach(function (e) { e.remove(); }); var ic = document.createElementNS('http://www.w3.org/2000/svg', 'text'); ic.setAttribute('class', 'nc-lp-fill'); ic.setAttribute('y', '-2'); ic.setAttribute('font-size', '19'); ic.setAttribute('text-anchor', 'middle'); ic.textContent = ch.icon; var lb = document.createElementNS('http://www.w3.org/2000/svg', 'text'); lb.setAttribute('class', 'nc-lp-fill'); lb.setAttribute('y', '15'); lb.setAttribute('font-size', '8.5'); lb.setAttribute('text-anchor', 'middle'); lb.setAttribute('fill', '#3a5a3a'); lb.textContent = ch.label; sg.appendChild(ic); sg.appendChild(lb); c.setAttribute('fill', '#e5f3e9'); c.setAttribute('stroke', '#2f8f5b'); c.setAttribute('stroke-dasharray', ''); }
        else { sg.querySelectorAll('.nc-lp-fill').forEach(function (e) { e.remove(); }); t.textContent = SLOTS[i].hint; c.setAttribute('fill', '#f6efe1'); c.setAttribute('stroke', sel ? '#d4772c' : '#b8a886'); c.setAttribute('stroke-dasharray', '5 4'); }
      });
      runB.disabled = !allPlaced() || !!S.ran;
      g.querySelector('.nc-lp-reset').hidden = !(allPlaced() || S.ran);
      if (S.ran) { runB.textContent = Lp.ranLabel; fb.innerHTML = '✅ ' + esc(Lp.win); }
      g.classList.toggle('nc-done', !!S.ran);
      refresh();
    }
    function place(i) {
      if (sel == null || S.ran) { fb.textContent = Lp.pickFirst; return; }
      if (SLOTS[i].correct === sel) { S.placed[i] = sel; sel = null; save(); ping(); fb.innerHTML = '✅ ' + esc(SLOTS[i].yes); draw(); if (allPlaced()) fb.innerHTML = '✔️ ' + esc(Lp.ready); }
      else { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(SLOTS[i].no) + '</span>'; var el = $('.nc-lp-slot[data-i="' + i + '"] circle', g); if (el && !RM) { el.classList.remove('no'); void el.getBBox(); el.classList.add('no'); } }
    }
    $$('.nc-lp-chip', g).forEach(function (b) { b.addEventListener('click', function () { if (S.ran) return; var used = SLOTS.some(function (sl, i) { return S.placed[i] === b.dataset.k; }); if (used) return; sel = sel === b.dataset.k ? null : b.dataset.k; draw(); if (sel) fb.textContent = Lp.tapSlot; }); });
    $$('.nc-lp-slot', g).forEach(function (sg) { function go() { place(+sg.dataset.i); } sg.addEventListener('click', go); sg.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') go(); }); });
    function runCycle() {
      if (raf || !allPlaced()) return;
      if (RM) { S.ran = 1; save(); bind({ loop: 1 }); note('♻️ Part 3 done: the loop is complete.'); draw(); return; }
      runB.disabled = true; dot.setAttribute('opacity', '1');
      var t0 = performance.now(), DUR = 2600;
      function frame(now) {
        var t = clamp((now - t0) / DUR, 0, 1), a = -Math.PI / 2 + t * 2 * Math.PI;
        dot.setAttribute('cx', (cx + r * Math.cos(a)).toFixed(1)); dot.setAttribute('cy', (cy + r * Math.sin(a)).toFixed(1));
        if (t < 1) raf = requestAnimationFrame(frame);
        else { raf = null; dot.setAttribute('opacity', '0'); S.ran = 1; save(); ping(); if (Snd.isOn && Snd.isOn()) Snd.chime(); bind({ loop: 1 }); note('♻️ Part 3 done: the loop is complete, and the decomposer closes it.'); draw(); }
      }
      raf = requestAnimationFrame(frame);
    }
    runB.addEventListener('click', runCycle);
    g.querySelector('.nc-lp-reset').addEventListener('click', function () { S.placed = {}; S.ran = 0; sel = null; save(); fb.innerHTML = ''; draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 3: CLOSE THE LOOP ---', S.ran ? 'I built the matter cycle: producer, consumer, decomposer, soil, and back to the producer. Without the decomposer the loop cannot close and the nutrients never return to the soil.' : '(not finished yet)']; });
    draw();
  }

  /* Part 4: trace one carbon atom around the cycle, then prediction vs evidence and the twist */
  function buildAtom() {
    var A = D.atom; if (!A) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    store.atom = store.atom || {}; var S = store.atom; if (S.step == null) S.step = 0;
    var ST = A.steps; var cx = 170, cy = 170, r = 120;
    function pos(i) { var a = -Math.PI / 2 + i * 2 * Math.PI / ST.length; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    var nodeG = ST.map(function (s, i) { var p = pos(i); return '<g class="nc-at-node" data-i="' + i + '" transform="translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')" tabindex="0" role="button" aria-label="' + esc((i + 1) + '. ' + s.label) + '"><circle r="30" fill="#fbf7ef" stroke="#8a7a5c" stroke-width="2"/><text y="-4" font-size="17" text-anchor="middle">' + s.icon + '</text><text y="12" font-size="8" text-anchor="middle" fill="#5a4a34">' + esc(s.short) + '</text><text class="nc-at-num" y="-20" font-size="9" font-weight="700" text-anchor="middle" fill="#b89a5a">' + (i + 1) + '</text></g>'; }).join('');
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(A.icon) + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(A.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(A.cardIntro) + '</p><div class="nc-g nc-at"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-at');
    g.innerHTML = gameHead(A.kicker, A.title) + '<p class="nc-p">' + esc(A.intro) + '</p>' + job(A.job) +
      '<div class="nc-at-stage">' +
        '<svg class="nc-at-ring" viewBox="0 0 340 340" role="img" aria-label="' + esc(A.alt) + '">' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#efe6d5" stroke-width="2"/>' +
          '<path class="nc-at-trail" fill="none" stroke="#2f8f5b" stroke-width="3" stroke-linecap="round" d=""/>' +
          nodeG +
          '<circle class="nc-at-atom" r="11" fill="#e0b341" stroke="#6a4a08" stroke-width="2"/><text class="nc-at-atomt" font-size="11" font-weight="700" fill="#4a3404" text-anchor="middle">C</text>' +
        '</svg>' +
        '<div class="nc-at-side"><div class="nc-at-badge"><span class="nc-at-badge-k">' + esc(A.badgeLabel) + '</span><b class="nc-at-count">0</b></div><div class="nc-at-same">' + esc(A.sameLabel) + '</div><div class="nc-at-now" aria-live="polite"></div></div>' +
      '</div>' +
      '<div class="nc-fb nc-at-fb" aria-live="polite"></div>' +
      '<div class="nc-at-reveal" hidden><h5 class="nc-dn-h">' + esc(A.reveal.title) + '</h5><div class="nc-mt-rows nc-at-rows"></div></div>' +
      '<div class="nc-wow nc-at-twist" hidden><div class="nc-wow-k">' + esc(A.twist.k) + '</div><blockquote class="nc-wow-q">' + esc(A.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(A.twist.line) + '</p></div>';
    var atom = g.querySelector('.nc-at-atom'), atomt = g.querySelector('.nc-at-atomt'), trail = g.querySelector('.nc-at-trail');
    var countEl = g.querySelector('.nc-at-count'), nowEl = g.querySelector('.nc-at-now'), fb = g.querySelector('.nc-at-fb');
    function placeAtom(i) { var p = pos(i % ST.length); atom.setAttribute('cx', p[0].toFixed(1)); atom.setAttribute('cy', p[1].toFixed(1)); atomt.setAttribute('x', p[0].toFixed(1)); atomt.setAttribute('y', (p[1] + 4).toFixed(1)); }
    function trailPath(upTo) { var d = ''; for (var i = 0; i <= upTo; i++) { var p = pos(i % ST.length); d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); } return d; }
    function draw() {
      $$('.nc-at-node', g).forEach(function (n) { var i = +n.dataset.i; n.classList.toggle('done', i < S.step || S.done); n.classList.toggle('next', !S.done && i === S.step % ST.length && S.step > 0); });
      placeAtom(S.step); trail.setAttribute('d', trailPath(Math.min(S.step, ST.length)));
      countEl.textContent = S.step;
      nowEl.innerHTML = S.step > 0 ? '<b>' + esc((((S.step - 1) % ST.length) + 1) + '. ' + ST[(S.step - 1) % ST.length].label) + '</b> ' + esc(ST[(S.step - 1) % ST.length].note) : esc(A.startNote);
      var firstTarget = S.step === 0 ? 0 : (S.step % ST.length);
      $$('.nc-at-node', g).forEach(function (n) { n.classList.toggle('next', !S.done && +n.dataset.i === firstTarget); });
      if (S.done) { g.querySelector('.nc-at-reveal').hidden = false; g.querySelector('.nc-at-twist').hidden = false; buildReveal(); }
      g.classList.toggle('nc-done', !!S.done);
      refresh();
    }
    function buildReveal() {
      var bal = store.bal || {}, R = A.reveal, pick = (bal.saved && bal.pick != null) ? (D.balance.options[bal.pick].t) : R.notSaved;
      g.querySelector('.nc-at-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>' + esc(R.colPred) + '</span><span>' + esc(R.colData) + '</span></div>' +
        '<div class="nc-mt-r"><b>' + esc(R.rowLabel) + '</b><span>' + esc(pick) + '</span><span class="nc-mt-ev">' + esc(R.real) + '</span></div>';
    }
    function advance(i) {
      if (S.done) return;
      var target = S.step % ST.length;
      if (i !== target) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(A.wrong.replace('{n}', target + 1)) + '</span>'; var el = $('.nc-at-node[data-i="' + i + '"] circle', g); if (el && !RM) { el.classList.remove('no'); void el.getBBox(); el.classList.add('no'); } return; }
      S.step++; save(); ping(); fb.innerHTML = '';
      if (S.step >= ST.length) { // the ring closes: the atom is back at the start
        S.done = 1; save(); bind({ atom: 1 }); if (Snd.isOn && Snd.isOn()) Snd.chime(); note('⚛️ Part 4 done: you followed one atom all the way around.');
      }
      draw();
    }
    $$('.nc-at-node', g).forEach(function (n) { function go() { advance(+n.dataset.i); } n.addEventListener('click', go); n.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') go(); }); });
    document.addEventListener('nc:bal', function () { if (S.done) buildReveal(); });
    EXTRA_LINES.push(function () { return ['--- PART 4: TRACE ONE ATOM ---', S.done ? 'I followed one carbon atom through the whole cycle: ' + ST.map(function (s) { return s.short; }).join(' → ') + ', and back to the start. The same atom was never destroyed.' : '(not finished yet)']; });
    draw();
  }


  /* ═════════ 23.02 · Model the matter cycle: seal a jar, Darwin's arrows, split a leaf, grow a tree, build-run-break a model ═════════ */
  // drag with a ghost; taps are handled by each module's own click listeners
  function ncDrag(src, targetSel, onDrop) {
    src.addEventListener('dragstart', function (e) { e.preventDefault(); });   // stop the browser's own image drag (it cancels the pointer)
    src.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      var sx = e.clientX, sy = e.clientY, ghost = null, over = null;
      function mv(ev) {
        if (!ghost && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 8) {
          ghost = src.cloneNode(true); ghost.classList.add('nc-dg-ghost'); ghost.removeAttribute('id');
          ghost.style.width = src.offsetWidth + 'px'; document.body.appendChild(ghost); src.classList.add('nc-dg-from');
        }
        if (!ghost) return;
        ev.preventDefault();
        ghost.style.left = (ev.clientX - src.offsetWidth / 2) + 'px'; ghost.style.top = (ev.clientY - 18) + 'px';
        ghost.style.visibility = 'hidden'; var el = document.elementFromPoint(ev.clientX, ev.clientY); ghost.style.visibility = '';
        var t = el && el.closest ? el.closest(targetSel) : null;
        if (over && over !== t) over.classList.remove('nc-dg-over');
        over = t; if (t) t.classList.add('nc-dg-over');
      }
      function up() {
        document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
        if (over) over.classList.remove('nc-dg-over');
        src.classList.remove('nc-dg-from');
        if (ghost) { ghost.remove(); src.dataset.dragged = '1'; setTimeout(function () { delete src.dataset.dragged; }, 80); if (over) onDrop(over); }
      }
      document.addEventListener('pointermove', mv, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
  }
  function ncPic(it, cls) { return it.img ? '<img class="' + cls + '" src="' + esc(it.img) + '" alt="" loading="lazy" draggable="false">' : '<span class="' + cls + ' nc-ic-big" aria-hidden="true">' + it.icon + '</span>'; }

  /* Warm-Up: pack a sealed jar, then predict how long it stays alive */
  function buildPack() {
    var P = D.pack; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.pack = store.pack || {}; var S = store.pack; S.items = S.items || {};
    var g = mk('div', 'nc-g nc-jp');
    g.innerHTML = '<div class="nc-g-k">' + esc(P.kicker) + '</div><h4 class="nc-g-t">' + esc(P.title) + '</h4><p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-jp-stage">' +
        '<div class="nc-jp-jarwrap"><figure class="nc-jp-jar" aria-label="' + esc(P.dropLabel) + '"><img src="' + esc(P.img) + '" alt="' + esc(P.alt) + '"><figcaption class="nc-jp-in" aria-live="polite"></figcaption></figure><p class="nc-credit">' + esc(P.credit) + '</p></div>' +
        '<div class="nc-jp-side">' +
          '<div class="nc-jp-items" role="group" aria-label="Things you could seal in the jar">' + P.items.map(function (it) {
            return '<button type="button" class="nc-jp-it" data-k="' + it.k + '">' + ncPic(it, 'nc-jp-pic') + '<span class="nc-jp-l">' + esc(it.label) + '</span></button>';
          }).join('') + '</div>' +
          '<div class="nc-fb nc-jp-fb" aria-live="polite"></div>' +
          '<div class="nc-q">' + esc(P.q) + '</div>' +
          '<div class="nc-opts nc-jp-opts">' + P.options.map(function (o, i) { return '<button type="button" class="nc-opt nc-jp-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-jp-savebtn" disabled>' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-jp-edit" hidden>' + esc(P.editLabel) + '</button><div class="nc-fb nc-jp-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = P.placeholder || '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    var fb = g.querySelector('.nc-jp-fb'), inEl = g.querySelector('.nc-jp-in');
    function item(k) { return P.items.filter(function (x) { return x.k === k; })[0]; }
    function packed() { return P.items.filter(function (x) { return S.items[x.k]; }); }
    PRED_LINE = function () {
      var ls = packed().map(function (x) { return x.label; }).join(', ') || 'nothing yet';
      return ['--- WARM-UP: SEAL THE JAR ---', S.saved ? 'I sealed in: ' + ls + '. My prediction: ' + P.options[S.pick].t + '.' : '(not saved yet)'];
    };
    function draw() {
      $$('.nc-jp-it', g).forEach(function (b) { var on = !!S.items[b.dataset.k]; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', String(on)); b.disabled = !!S.saved; });
      var ps = packed();
      inEl.innerHTML = ps.length ? '<b>' + esc(P.inLabel) + '</b> ' + ps.map(function (x) { return (x.icon || '') + ' ' + esc(x.label); }).join(' · ') : esc(P.emptyLabel);
      $$('.nc-jp-o', g).forEach(function (b) { b.classList.toggle('sel', S.pick === +b.dataset.i); b.disabled = !!S.saved; });
      var sv = g.querySelector('.nc-jp-savebtn'); sv.hidden = !!S.saved; sv.disabled = S.pick == null || !ps.length;
      g.querySelector('.nc-jp-edit').hidden = !S.saved || !!S.revealed;
      g.querySelector('.nc-jp-sfb').innerHTML = S.saved ? '✅ ' + esc(P.saved) + (S.revealed ? '<br>🔒 ' + esc(P.locked) : '') : (S.pick != null && !ps.length ? esc(P.needItem) : '');
      g.classList.toggle('nc-done', !!S.saved);
      refresh();
    }
    function toggle(k) {
      if (S.saved) return;
      var it = item(k); if (!it) return;
      if (it.no) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🔒 ' + esc(it.note) + '</span>'; return; }
      if (S.items[k]) { delete S.items[k]; fb.textContent = ''; }
      else { S.items[k] = 1; fb.innerHTML = esc(it.note || ''); }
      save(); draw();
    }
    $$('.nc-jp-it', g).forEach(function (b) {
      b.addEventListener('click', function () { if (b.dataset.dragged) return; toggle(b.dataset.k); });
      ncDrag(b, '.nc-jp-jar', function () { if (!S.items[b.dataset.k]) toggle(b.dataset.k); });
    });
    $$('.nc-jp-o', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; S.pick = +b.dataset.i; save(); draw(); }); });
    g.querySelector('.nc-jp-savebtn').addEventListener('click', function () {
      if (S.pick == null || !packed().length) return;
      S.saved = 1; save(); ping(); bind({ pack: { items: Object.keys(S.items), pick: S.pick } });
      note('🫙 Saved. In Part 4 you’ll check your jar against a real one.'); draw();
      try { document.dispatchEvent(new Event('nc:pack')); } catch (e) {}
    });
    g.querySelector('.nc-jp-edit').addEventListener('click', function () { S.saved = 0; save(); draw(); });
    document.addEventListener('nc:reveal', draw);
    draw();
  }

  /* Part 1: read Darwin's lines; each line that proves a step places its arrow on a small model */
  function buildArrows() {
    var A = D.srcArrows, Src = D.source; if (!A || !Src) return;
    var card = $('.nc-src'); if (!card) throw new Error('source card missing');
    store.arr = store.arr || {}; var S = store.arr; S.placed = S.placed || {};
    var NODES = A.nodes, nodeAt = {};
    NODES.forEach(function (n) { nodeAt[n.k] = n; });
    var need = []; Src.lines.forEach(function (l, i) { if (l.arrow && need.indexOf(l.arrow) < 0) need.push(l.arrow); });
    var pending = null;
    var box = mk('div', 'nc-ar');
    function arrowPath(k) {
      var p = k.split('>'), a = nodeAt[p[0]], b = nodeAt[p[1]];
      var dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy), ux = dx / L, uy = dy / L, r = 34;
      var x0 = a.x + ux * r, y0 = a.y + uy * r, x1 = b.x - ux * (r + 6), y1 = b.y - uy * (r + 6);
      var off = 9, nx = -uy * off, ny = ux * off; // keep two-way arrows apart
      return 'M' + (x0 + nx).toFixed(1) + ' ' + (y0 + ny).toFixed(1) + ' L' + (x1 + nx).toFixed(1) + ' ' + (y1 + ny).toFixed(1);
    }
    box.innerHTML = '<div class="nc-ar-head"><div class="nc-g-k">' + esc(A.kicker) + '</div><h5 class="nc-ar-t">' + esc(A.title) + '</h5><p class="nc-p">' + esc(A.intro) + '</p></div>' +
      '<div class="nc-ar-stage">' +
        '<svg class="nc-ar-svg" viewBox="0 0 300 230" role="img" aria-label="' + esc(A.alt) + '"><defs><marker id="ncArHead" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="#2f8f5b"/></marker></defs>' +
          '<g class="nc-ar-lines"></g>' +
          NODES.map(function (n) { return '<g transform="translate(' + n.x + ' ' + n.y + ')"><circle r="32" fill="#fbf7ef" stroke="#8a7a5c" stroke-width="2"/><text y="2" font-size="22" text-anchor="middle">' + n.icon + '</text><text y="20" font-size="9" text-anchor="middle" fill="#5a4a34">' + esc(n.label) + '</text></g>'; }).join('') +
        '</svg>' +
        '<div class="nc-ar-side"><div class="nc-ar-now" aria-live="polite">' + esc(A.start) + '</div>' +
          '<div class="nc-ar-btns" role="group" aria-label="Arrow choices">' + A.choices.map(function (k) { var p = k.split('>'); return '<button type="button" class="nc-opt nc-ar-b" data-k="' + k + '" disabled>' + nodeAt[p[0]].icon + ' ' + esc(nodeAt[p[0]].label) + ' → ' + nodeAt[p[1]].icon + ' ' + esc(nodeAt[p[1]].label) + '</button>'; }).join('') + '</div>' +
          '<div class="nc-ar-count"><b class="nc-ar-n">0</b> of ' + need.length + ' arrows placed</div>' +
          '<button type="button" class="nc-cup-edit nc-ar-reset" hidden>' + esc(A.resetLabel) + '</button>' +
        '</div>' +
      '</div>';
    var grid = card.querySelector('.nc-src-grid'); after(grid, box);
    // mark the lines that prove an arrow
    $$('.nc-src-hl', card).forEach(function (b) { var L = Src.lines[+b.dataset.i]; if (L && L.arrow) { b.classList.add('nc-ar-hl'); var m = mk('i', 'nc-ar-mark', '➜'); m.setAttribute('aria-hidden', 'true'); b.appendChild(m); b.setAttribute('aria-label', b.getAttribute('aria-label') + ' This line proves an arrow.'); } });
    var now = box.querySelector('.nc-ar-now');
    function draw() {
      box.querySelector('.nc-ar-lines').innerHTML = need.filter(function (k) { return S.placed[k]; }).map(function (k) { return '<path d="' + arrowPath(k) + '" stroke="#2f8f5b" stroke-width="3.5" fill="none" marker-end="url(#ncArHead)"/>'; }).join('');
      var n = need.filter(function (k) { return S.placed[k]; }).length;
      box.querySelector('.nc-ar-n').textContent = n;
      $$('.nc-ar-b', box).forEach(function (b) { b.disabled = pending == null || !!S.done; b.classList.toggle('ok', !!S.placed[b.dataset.k]); });
      box.querySelector('.nc-ar-reset').hidden = !n;
      box.classList.toggle('nc-done', !!S.done);
      if (S.done) now.innerHTML = '✅ ' + esc(A.win);
      refresh();
    }
    $$('.nc-src-hl', card).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.done) return;
        var L = Src.lines[+b.dataset.i];
        if (L.arrow && !S.placed[L.arrow]) { pending = +b.dataset.i; now.innerHTML = '➜ ' + esc(A.ask.replace('{n}', pending + 1)); }
        else if (L.arrow) { pending = null; now.innerHTML = '✔️ ' + esc(A.already); }
        else { pending = null; now.innerHTML = esc(A.notArrow); }
        draw();
      });
    });
    $$('.nc-ar-b', box).forEach(function (b) {
      b.addEventListener('click', function () {
        if (pending == null || S.done) return;
        var L = Src.lines[pending];
        if (b.dataset.k === L.arrow) {
          S.placed[L.arrow] = 1; pending = null; ping(); now.innerHTML = '✅ ' + esc(L.arrowYes);
          if (need.every(function (k) { return S.placed[k]; })) { S.done = 1; bind({ arrows: 1 }); note('📜 Part 1 done: Darwin’s own words proved three arrows.'); if (Snd.isOn && Snd.isOn()) Snd.chime(); }
          save(); draw();
        } else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); now.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(L.arrowHint) + '</span>'; }
      });
    });
    box.querySelector('.nc-ar-reset').addEventListener('click', function () { S.placed = {}; S.done = 0; pending = null; save(); now.innerHTML = esc(A.start); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 1: DARWIN’S ARROWS ---', S.done ? 'From Darwin’s 1881 pages I placed three arrows: ' + need.map(function (k) { var p = k.split('>'); return nodeAt[p[0]].label + ' → ' + nodeAt[p[1]].label; }).join('; ') + '.' : '(not finished yet)']; });
    draw();
  }

  /* Part 2: split a fallen leaf into 10 blocks and send each one where it really goes; none can vanish */
  function buildSplit() {
    var T = D.split; if (!T) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.split = store.split || {}; var S = store.split; S.where = S.where || {};
    var g = mk('div', 'nc-g nc-lf'), sel = null;
    g.innerHTML = gameHead(T.kicker, T.title) + '<p class="nc-p">' + esc(T.intro) + '</p>' + job(T.job) +
      '<div class="nc-lf-stage">' +
        '<div class="nc-lf-leaf"><img src="' + esc(T.img) + '" alt="' + esc(T.alt) + '"><div class="nc-lf-grid">' + T.blocks.map(function (b, i) { return '<button type="button" class="nc-lf-blk" data-i="' + i + '" aria-label="Block ' + (i + 1) + '"><span>' + (i + 1) + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="nc-lf-side">' +
          '<div class="nc-lf-count" aria-live="polite"></div>' +
          '<div class="nc-lf-clue" aria-live="polite">' + esc(T.startClue) + '</div>' +
          '<div class="nc-lf-bins" role="group" aria-label="Where the matter goes">' + T.bins.map(function (b) { return '<button type="button" class="nc-lf-bin' + (b.vanish ? ' nc-lf-vanish' : '') + '" data-k="' + b.k + '"><span class="nc-lf-bi">' + b.icon + '</span><span class="nc-lf-bl">' + esc(b.label) + '</span><b class="nc-lf-bn"></b></button>'; }).join('') + '</div>' +
        '</div>' +
      '</div>' +
      '<p class="nc-credit">' + esc(T.credit) + '</p>' +
      '<div class="nc-fb nc-lf-fb" aria-live="polite"></div>' +
      '<div class="nc-lf-ctl"><button type="button" class="nc-cup-edit nc-lf-reset" hidden>' + esc(T.resetLabel) + '</button></div>';
    body.appendChild(g);
    var clue = g.querySelector('.nc-lf-clue'), fb = g.querySelector('.nc-lf-fb');
    function binOf(k) { return T.bins.filter(function (b) { return b.k === k; })[0]; }
    function draw() {
      var moved = 0;
      $$('.nc-lf-blk', g).forEach(function (b) {
        var i = +b.dataset.i, w = S.where[i];
        b.classList.toggle('sel', sel === i); b.classList.toggle('moved', !!w);
        b.querySelector('span').textContent = w ? binOf(w).icon : (i + 1);
        b.disabled = !!w; if (w) moved++;
      });
      T.bins.forEach(function (bn) { var c = Object.keys(S.where).filter(function (i) { return S.where[i] === bn.k; }).length; var el = $('.nc-lf-bin[data-k="' + bn.k + '"] .nc-lf-bn', g); if (el) el.textContent = bn.vanish ? '0' : c; });
      g.querySelector('.nc-lf-count').innerHTML = '<b>' + esc(T.countLabel.replace('{n}', T.blocks.length).replace('{t}', T.blocks.length)) + '</b> <span>' + esc(T.leftLabel.replace('{n}', T.blocks.length - moved)) + '</span>';
      g.querySelector('.nc-lf-reset').hidden = !moved;
      if (moved === T.blocks.length && !S.done) { S.done = 1; save(); ping(); if (Snd.isOn && Snd.isOn()) Snd.chime(); bind({ split: 1 }); note('🍂 Part 2 done: all 10 blocks went somewhere real.'); }
      if (S.done) fb.innerHTML = '✅ ' + esc(T.win);
      g.classList.toggle('nc-done', !!S.done);
      refresh();
    }
    function pick(i) { if (S.where[i]) return; sel = i; clue.innerHTML = '<b>' + esc('Block ' + (i + 1)) + ':</b> ' + esc(T.blocks[i].clue); fb.textContent = ''; draw(); }
    function send(i, k) {
      if (i == null) { fb.textContent = T.pickFirst; return; }
      var bn = binOf(k), b = T.blocks[i];
      if (bn.vanish) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(bn.hint) + '</span>'; return; }
      if (b.bin !== k) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(b.hint) + '</span>'; var el = $('.nc-lf-bin[data-k="' + k + '"]', g); if (el && !RM) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } return; }
      S.where[i] = k; sel = null; save(); ping(); fb.innerHTML = '✅ ' + esc(b.yes); clue.innerHTML = esc(T.nextClue); draw();
    }
    $$('.nc-lf-blk', g).forEach(function (b) {
      b.addEventListener('click', function () { if (b.dataset.dragged) return; pick(+b.dataset.i); });
      ncDrag(b, '.nc-lf-bin', function (t) { pick(+b.dataset.i); send(+b.dataset.i, t.dataset.k); });
    });
    $$('.nc-lf-bin', g).forEach(function (b) { b.addEventListener('click', function () { send(sel, b.dataset.k); }); });
    g.querySelector('.nc-lf-reset').addEventListener('click', function () { S.where = {}; S.done = 0; sel = null; save(); fb.innerHTML = ''; clue.innerHTML = esc(T.startClue); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 2: SPLIT THE LEAF ---', S.done ? 'All 10 blocks of the leaf went somewhere real: ' + T.bins.filter(function (bn) { return !bn.vanish; }).map(function (bn) { return bn.label + ' ' + Object.keys(S.where).filter(function (i) { return S.where[i] === bn.k; }).length; }).join(', ') + '. None vanished.' : '(not finished yet)']; });
    draw();
  }

  /* Part 3: grow a tree year by year from its real inputs, then find where its matter came from */
  function buildGrow() {
    var T = D.grow; if (!T) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.grow = store.grow || {}; var S = store.grow; if (S.year == null) S.year = 0; S.fed = S.fed || {};
    var Y = T.years, chips = T.inputs.concat(T.decoys);
    var g = mk('div', 'nc-g nc-gw');
    g.innerHTML = gameHead(T.kicker, T.title) + '<p class="nc-p">' + esc(T.intro) + '</p>' + job(T.job) +
      '<div class="nc-gw-stage">' +
        '<div class="nc-gw-frame"><div class="nc-gw-tree"><img src="' + esc(T.img) + '" alt="' + esc(T.alt) + '"></div><div class="nc-gw-yr" aria-live="polite"></div></div>' +
        '<div class="nc-gw-side">' +
          '<div class="nc-gw-need" aria-live="polite"></div>' +
          '<div class="nc-gw-chips" role="group" aria-label="Things you could give the tree">' + chips.map(function (c) { return '<button type="button" class="nc-opt nc-gw-c" data-k="' + c.k + '"><span class="nc-gw-ic">' + c.icon + '</span>' + esc(c.label) + '</button>'; }).join('') + '</div>' +
          '<div class="nc-fb nc-gw-fb" aria-live="polite"></div>' +
          '<button type="button" class="nc-btn nc-gw-grow" disabled>' + esc(T.growLabel) + '</button>' +
        '</div>' +
      '</div>' +
      '<p class="nc-credit">' + esc(T.credit) + '</p>' +
      '<div class="nc-gw-gauge" hidden><h5 class="nc-dn-h">' + esc(T.gauge.title) + '</h5><div class="nc-gw-bar">' + T.gauge.parts.map(function (p) { return '<i style="flex:' + p.flex + ';background:' + p.color + '" title="' + esc(p.label) + '"></i>'; }).join('') + '</div>' +
        '<ul class="nc-gw-key">' + T.gauge.parts.map(function (p) { return '<li><i style="background:' + p.color + '"></i>' + esc(p.label) + '</li>'; }).join('') + '</ul><p class="nc-credit">' + esc(T.gauge.credit) + '</p></div>' +
      '<div class="nc-gw-ask" hidden><div class="nc-q">' + esc(T.ask) + '</div><div class="nc-opts">' + T.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-gw-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-gw-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-gw-wow" hidden><div class="nc-wow-k">' + esc(T.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(T.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(T.wow.line) + '</p></div>' +
      '<div class="nc-lf-ctl"><button type="button" class="nc-cup-edit nc-gw-reset" hidden>' + esc(T.resetLabel) + '</button></div>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-gw-fb'), tree = g.querySelector('.nc-gw-tree'), growB = g.querySelector('.nc-gw-grow');
    function chip(k) { return chips.filter(function (c) { return c.k === k; })[0]; }
    function allFed() { return T.inputs.every(function (c) { return S.fed[c.k]; }); }
    function draw() {
      var s = 0.45 + 0.55 * Math.min(S.year, Y) / Y;
      tree.style.transform = 'scale(' + s.toFixed(3) + ')';
      g.querySelector('.nc-gw-yr').textContent = S.year >= Y ? T.doneYear : T.yearLabel.replace('{n}', S.year + 1).replace('{t}', Y);
      g.querySelector('.nc-gw-need').innerHTML = S.year >= Y ? esc(T.grownNote) : T.inputs.map(function (c) { return '<span class="' + (S.fed[c.k] ? 'on' : '') + '">' + (S.fed[c.k] ? '✅ ' : '⬜ ') + c.icon + ' ' + esc(c.short) + '</span>'; }).join('');
      $$('.nc-gw-c', g).forEach(function (b) { b.disabled = S.year >= Y; b.classList.toggle('ok', !!S.fed[b.dataset.k]); });
      growB.disabled = !allFed() || S.year >= Y; growB.hidden = S.year >= Y;
      g.querySelector('.nc-gw-gauge').hidden = S.year < Y;
      g.querySelector('.nc-gw-ask').hidden = S.year < Y;
      g.querySelector('.nc-gw-wow').hidden = !S.answered;
      g.querySelector('.nc-gw-reset').hidden = !S.year;
      if (S.answered) { $$('.nc-gw-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!T.opts[+x.dataset.i].ok); }); g.querySelector('.nc-gw-afb').innerHTML = '✅ ' + esc(T.win); }
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    function feed(k) {
      if (S.year >= Y) return;
      var c = chip(k);
      if (!c.need) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(c.hint) + '</span>'; return; }
      if (S.fed[k]) { fb.textContent = T.alreadyFed; return; }
      S.fed[k] = 1; save(); ping(); fb.innerHTML = esc(c.note); draw();
    }
    $$('.nc-gw-c', g).forEach(function (b) {
      b.addEventListener('click', function () { if (b.dataset.dragged) return; feed(b.dataset.k); });
      ncDrag(b, '.nc-gw-frame', function () { feed(b.dataset.k); });
    });
    growB.addEventListener('click', function () {
      if (!allFed() || S.year >= Y) return;
      S.year++; S.fed = {}; save(); ping(); fb.textContent = S.year >= Y ? '' : T.grewNote;
      if (S.year >= Y && Snd.isOn && Snd.isOn()) Snd.chime();
      draw();
    });
    $$('.nc-gw-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = T.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ grow: 1 }); note('🌳 Part 3 done: most of a tree is built from air and water.'); draw(); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-gw-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    g.querySelector('.nc-gw-reset').addEventListener('click', function () { S.year = 0; S.fed = {}; S.answered = 0; save(); fb.textContent = ''; g.querySelector('.nc-gw-afb').innerHTML = ''; $$('.nc-gw-o', g).forEach(function (x) { x.disabled = false; x.classList.remove('ok'); }); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 3: GROW A TREE FROM THIN AIR ---', S.answered ? 'I grew the tree for ' + Y + ' years by giving it carbon dioxide from the air, water, and a few minerals from the soil. Most of its matter came from the air and water, not the soil.' : '(not finished yet)']; });
    draw();
  }

  /* Part 4: build a matter-cycle model, run it, switch one part off and watch it break; then the real jar */
  function buildBoard() {
    var B = D.board; if (!B) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    store.board = store.board || {}; var S = store.board; S.arrows = S.arrows || []; S.tried = S.tried || {};
    var N = B.nodes, byK = {}; N.forEach(function (n) { byK[n.k] = n; });
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(B.icon) + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(B.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(B.cardIntro) + '</p><div class="nc-g nc-mb"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-mb'), sel = null, raf = null;
    g.innerHTML = gameHead(B.kicker, B.title) + '<p class="nc-p">' + esc(B.intro) + '</p>' + job(B.job) +
      '<div class="nc-mb-board">' +
        '<svg class="nc-mb-svg" viewBox="0 0 100 70" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="ncMbHead" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L6 3 L0 6 Z" fill="#2f8f5b"/></marker></defs><g class="nc-mb-lines"></g><g class="nc-mb-dots"></g></svg>' +
        N.map(function (n) { return '<button type="button" class="nc-mb-node" data-k="' + n.k + '" style="left:' + n.x + '%;top:' + (n.y / 70 * 100).toFixed(2) + '%">' + ncPic(n, 'nc-mb-pic') + '<span class="nc-mb-l">' + esc(n.label) + '</span><span class="nc-mb-off" aria-hidden="true">OFF</span></button>'; }).join('') +
      '</div>' +
      '<div class="nc-mb-now" aria-live="polite">' + esc(B.start) + '</div>' +
      '<div class="nc-mb-list" aria-live="polite"></div>' +
      '<div class="nc-mb-meter"><span class="nc-mb-ml">' + esc(B.meterLabel) + '</span><span class="nc-mb-mbar"><i></i></span><span class="nc-mb-myr"></span></div>' +
      '<div class="nc-fb nc-mb-fb" aria-live="polite"></div>' +
      '<div class="nc-mb-ctl"><button type="button" class="nc-btn nc-mb-run" disabled>' + esc(B.runLabel) + '</button><button type="button" class="nc-cup-edit nc-mb-clear" hidden>' + esc(B.clearLabel) + '</button></div>' +
      '<div class="nc-mb-break" hidden><h5 class="nc-dn-h">' + esc(B.breakTitle) + '</h5><p class="nc-p">' + esc(B.breakIntro) + '</p><div class="nc-mb-offs" role="group" aria-label="Switch one part off">' + N.map(function (n) { return '<button type="button" class="nc-opt nc-mb-ob" data-k="' + n.k + '">' + (n.icon || '') + ' ' + esc(B.offWord) + ' ' + esc(n.label) + '</button>'; }).join('') + '</div><div class="nc-mb-res" aria-live="polite"></div></div>' +
      '<div class="nc-mb-ask" hidden><div class="nc-q">' + esc(B.ask) + '</div><div class="nc-opts">' + B.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-mb-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-mb-afb" aria-live="polite"></div></div>' +
      '<div class="nc-mb-reveal" hidden><h5 class="nc-dn-h">' + esc(B.reveal.title) + '</h5><figure class="nc-mb-real"><img src="' + esc(B.reveal.img) + '" alt="' + esc(B.reveal.imgAlt) + '" loading="lazy"><figcaption>' + esc(B.reveal.story) + ' <span class="nc-credit">' + esc(B.reveal.imgCredit) + '</span></figcaption></figure><div class="nc-mt-rows nc-mb-rows"></div></div>' +
      '<div class="nc-wow nc-mb-twist" hidden><div class="nc-wow-k">' + esc(B.twist.k) + '</div><blockquote class="nc-wow-q">' + esc(B.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(B.twist.line) + '</p></div>';
    var now = g.querySelector('.nc-mb-now'), fb = g.querySelector('.nc-mb-fb'), runB = g.querySelector('.nc-mb-run'), bar = g.querySelector('.nc-mb-mbar i'), yr = g.querySelector('.nc-mb-myr');
    function has(a, b) { return S.arrows.some(function (x) { return x[0] === a && x[1] === b; }); }
    function missing(off) {
      // the matter loop the model must close (B.need, in order); a part that is OFF breaks every arrow that touches it
      for (var i = 0; i < B.need.length; i++) {
        var r = B.need[i], ok = r.any.some(function (alt) { return alt.every(function (p) { return has(p[0], p[1]) && p[0] !== off && p[1] !== off; }); });
        if (!ok) return r;
      }
      return null;
    }
    function lineFor(a, b, i) {
      var A = byK[a], Bn = byK[b];
      var ax = A.x, ay = A.y, bx = Bn.x, by = Bn.y, dx = bx - ax, dy = by - ay, L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
      var r = 8, off = 1.6, nx = -uy * off, ny = ux * off;
      return '<path class="nc-mb-a" data-i="' + i + '" d="M' + (ax + ux * r + nx).toFixed(2) + ' ' + (ay + uy * r + ny).toFixed(2) + ' L' + (bx - ux * (r + 1.5) + nx).toFixed(2) + ' ' + (by - uy * (r + 1.5) + ny).toFixed(2) + '" stroke="#2f8f5b" stroke-width="0.9" fill="none" marker-end="url(#ncMbHead)" vector-effect="non-scaling-stroke"/>';
    }
    function draw() {
      g.querySelector('.nc-mb-lines').innerHTML = S.arrows.map(function (x, i) { return lineFor(x[0], x[1], i); }).join('');
      $$('.nc-mb-node', g).forEach(function (b) { b.classList.toggle('sel', sel === b.dataset.k); b.classList.toggle('off', S.off === b.dataset.k); });
      g.querySelector('.nc-mb-list').innerHTML = S.arrows.length ? S.arrows.map(function (x, i) { return '<span class="nc-mb-chip">' + byK[x[0]].icon + ' ' + esc(byK[x[0]].label) + ' → ' + byK[x[1]].icon + ' ' + esc(byK[x[1]].label) + ' <button type="button" class="nc-mb-x" data-i="' + i + '" aria-label="Remove this arrow">✕</button></span>'; }).join('') : '';
      runB.disabled = !S.arrows.length || !!raf;
      runB.textContent = S.ran ? B.rerunLabel : B.runLabel;
      g.querySelector('.nc-mb-clear').hidden = !S.arrows.length || !!S.ran;
      g.querySelector('.nc-mb-break').hidden = !S.ran;
      $$('.nc-mb-ob', g).forEach(function (b) { b.classList.toggle('sel', S.off === b.dataset.k); b.classList.toggle('tried', !!S.tried[b.dataset.k]); });
      g.querySelector('.nc-mb-ask').hidden = !(S.ran && Object.keys(S.tried).length >= 2);
      if (S.answered) { $$('.nc-mb-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!B.opts[+x.dataset.i].ok); }); g.querySelector('.nc-mb-afb').innerHTML = '✅ ' + esc(B.win); }
      g.querySelector('.nc-mb-reveal').hidden = !S.answered; g.querySelector('.nc-mb-twist').hidden = !S.answered;
      if (S.answered) buildReveal();
      $$('.nc-mb-x', g).forEach(function (x) { x.disabled = !!S.ran; });
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    function addArrow(a, b) {
      if (a === b) return;
      if (has(a, b)) { now.textContent = B.dupNote; return; }
      var bad = (B.wrong || []).filter(function (w) { return w.a === a && w.b === b; })[0];
      if (bad) { ping(true); now.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(bad.hint) + '</span>'; return; }
      S.arrows.push([a, b]); save(); ping();
      now.innerHTML = '➜ ' + esc(byK[a].label + ' → ' + byK[b].label) + '. ' + esc(S.ran ? B.lockedNote : B.addedNote);
      draw();
    }
    $$('.nc-mb-node', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.dragged) return;
        var k = b.dataset.k;
        if (sel == null) { sel = k; now.textContent = B.pickTo.replace('{a}', byK[k].label); draw(); return; }
        if (sel === k) { sel = null; now.textContent = B.start; draw(); return; }
        var a = sel; sel = null; addArrow(a, k);
        if (!raf) draw();
      });
      ncDrag(b, '.nc-mb-node', function (t) { sel = null; addArrow(b.dataset.k, t.dataset.k); });
    });
    g.querySelector('.nc-mb-list').addEventListener('click', function (e) { var x = e.target.closest('.nc-mb-x'); if (!x || S.ran) return; S.arrows.splice(+x.dataset.i, 1); save(); draw(); });
    g.querySelector('.nc-mb-clear').addEventListener('click', function () { S.arrows = []; sel = null; save(); now.textContent = B.start; fb.textContent = ''; draw(); });
    function animate(ok, done) {
      var dots = g.querySelector('.nc-mb-dots');
      if (RM) { bar.style.width = ok ? '100%' : '8%'; yr.textContent = ok ? B.yearsOk : B.yearsBad; done(); return; }
      runB.disabled = true;
      var paths = $$('.nc-mb-a', g), t0 = performance.now(), DUR = 3200;
      dots.innerHTML = paths.map(function () { return '<circle r="1.3" fill="#e0b341" stroke="#7a5a10" stroke-width="0.3"/>'; }).join('');
      var cs = $$('circle', dots);
      function frame(t) {
        var u = clamp((t - t0) / DUR, 0, 1);
        paths.forEach(function (p, i) { var L = p.getTotalLength(), q = p.getPointAtLength(((u * 2 + i * 0.17) % 1) * L); cs[i].setAttribute('cx', q.x.toFixed(2)); cs[i].setAttribute('cy', q.y.toFixed(2)); });
        var life = ok ? 1 : Math.max(0.08, 1 - u * 1.1);
        bar.style.width = (life * 100).toFixed(0) + '%'; bar.parentNode.classList.toggle('bad', !ok && u > 0.3);
        yr.textContent = B.yearWord + ' ' + Math.round(u * 50);
        if (u < 1) raf = requestAnimationFrame(frame);
        else { raf = null; dots.innerHTML = ''; yr.textContent = ok ? B.yearsOk : B.yearsBad; done(); }
      }
      raf = requestAnimationFrame(frame);
    }
    runB.addEventListener('click', function () {
      if (raf || !S.arrows.length) return;
      S.off = null; var m = missing(null);
      fb.textContent = '';
      animate(!m, function () {
        if (m) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🥀 ' + esc(m.fail) + '</span>'; now.textContent = B.fixNote; }
        else { S.ran = 1; save(); ping(); if (Snd.isOn && Snd.isOn()) Snd.chime(); fb.innerHTML = '✅ ' + esc(B.runWin); bind({ board: { arrows: S.arrows } }); }
        draw();
      });
    });
    $$('.nc-mb-ob', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (raf || !S.ran) return;
        var k = b.dataset.k; S.off = S.off === k ? null : k;
        var res = g.querySelector('.nc-mb-res');
        if (!S.off) { res.textContent = ''; draw(); return; }
        S.tried[k] = 1; save(); draw();
        var m = missing(k), O = B.offs[k];
        res.textContent = '';
        animate(!m, function () { res.innerHTML = m ? '🥀 ' + esc(O.bad) : '🌱 ' + esc(O.ok); bind({ board: { arrows: S.arrows, tried: Object.keys(S.tried) } }); draw(); });
      });
    });
    $$('.nc-mb-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = B.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); if (Snd.isOn && Snd.isOn()) Snd.chime(); bind({ board: { arrows: S.arrows, tried: Object.keys(S.tried), done: 1 } }); note('🫙 Part 4 done: your model ran, and you found the part a sealed world can’t live without.'); try { store.pack = store.pack || {}; store.pack.revealed = 1; save(); document.dispatchEvent(new Event('nc:reveal')); } catch (e) {} draw(); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-mb-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
      });
    });
    function buildReveal() {
      var P = store.pack || {}, R = B.reveal, Pk = D.pack;
      var life = (P.saved && P.pick != null) ? Pk.options[P.pick].t : R.notSaved;
      var items = (P.saved && P.items) ? Pk.items.filter(function (x) { return P.items[x.k]; }).map(function (x) { return x.label; }).join(', ') : R.notSaved;
      g.querySelector('.nc-mb-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>' + esc(R.colPred) + '</span><span>' + esc(R.colData) + '</span></div>' +
        '<div class="nc-mt-r"><b>' + esc(R.rowLife) + '</b><span>' + esc(life) + '</span><span class="nc-mt-ev">' + esc(R.realLife) + '</span></div>' +
        '<div class="nc-mt-r"><b>' + esc(R.rowPack) + '</b><span>' + esc(items) + '</span><span class="nc-mt-ev">' + esc(R.realPack) + '</span></div>';
    }
    EXTRA_LINES.push(function () { return ['--- PART 4: BUILD, RUN, AND BREAK THE MODEL ---', S.answered ? 'My model’s arrows: ' + S.arrows.map(function (x) { return byK[x[0]].label + ' → ' + byK[x[1]].label; }).join('; ') + '. I switched off: ' + Object.keys(S.tried).map(function (k) { return byK[k].label; }).join(', ') + '. The jar can live without the pill bugs, but not without the decomposers.' : '(not finished yet)']; });
    draw();
  }

  /* ═════════ 24.01 · What is a galaxy: dim the city lights, Galileo's lens, tap the sky, tilt the galaxy, nest the boxes ═════════ */
  /* Warm-Up: slide city light over a real dark sky (the glow is a labeled model), then predict what the pale band is */
  function buildDim() {
    var P = D.dim; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.dim = store.dim || {}; var S = store.dim; if (S.lv == null) S.lv = 0; S.seen = S.seen || {};
    var g = mk('div', 'nc-g nc-dm');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<figure class="nc-dm-sky"><img src="' + esc(P.img) + '" alt="' + esc(P.alt) + '" draggable="false"><div class="nc-dm-glow" aria-hidden="true"></div><span class="nc-dm-tag">' + esc(P.modelTag) + '</span><span class="nc-dm-say" aria-live="polite"></span></figure>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>' +
      '<div class="nc-dm-ctl"><span class="nc-dm-end">🌑 ' + esc(P.darkLabel) + '</span><input type="range" class="nc-dm-r" min="0" max="100" step="1" aria-label="' + esc(P.sliderLabel) + '"><span class="nc-dm-end">🏙️ ' + esc(P.cityLabel) + '</span></div>' +
      '<div class="nc-fb nc-dm-fb" aria-live="polite"></div>' +
      '<div class="nc-dm-ask" hidden><div class="nc-q">' + esc(P.q) + '</div>' +
        '<div class="nc-opts nc-dm-opts">' + P.options.map(function (o, i) { return '<button type="button" class="nc-opt nc-dm-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div>' +
        '<div class="nc-jp-save"><button type="button" class="nc-btn nc-dm-savebtn" disabled>' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-dm-edit" hidden>' + esc(P.editLabel) + '</button><div class="nc-fb nc-dm-sfb" aria-live="polite"></div></div>' +
        '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label></div>';
    actBody.insertBefore(g, actBody.firstChild);
    g.querySelector('.nc-dm-ask').appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = P.placeholder || '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    var r = g.querySelector('.nc-dm-r'), glow = g.querySelector('.nc-dm-glow'), say = g.querySelector('.nc-dm-say'), fb = g.querySelector('.nc-dm-fb');
    PRED_LINE = function () { return ['--- WARM-UP: DIM THE CITY LIGHTS ---', S.saved ? 'My prediction: the pale band is ' + P.options[S.pick].short + '.' : '(not saved yet)']; };
    function stage(v) { return v < 25 ? 0 : v < 65 ? 1 : 2; }
    function paint() {
      var v = S.lv, t = v / 100;
      glow.style.opacity = (t * 0.92).toFixed(3);
      g.querySelector('.nc-dm-sky img').style.filter = 'brightness(' + (1 + t * 0.35).toFixed(3) + ') contrast(' + (1 - t * 0.45).toFixed(3) + ')';
      say.textContent = P.says[stage(v)];
      r.value = v; r.setAttribute('aria-valuetext', P.says[stage(v)]);
    }
    function draw() {
      paint();
      var ready = !!(S.seen.city && S.seen.dark);
      g.querySelector('.nc-dm-ask').hidden = !ready;
      fb.innerHTML = ready ? '✅ ' + esc(P.both) : (S.seen.city ? '🌙 ' + esc(P.backDark) : '');
      $$('.nc-dm-o', g).forEach(function (b) { b.classList.toggle('sel', S.pick === +b.dataset.i); b.disabled = !!S.saved; });
      var sv = g.querySelector('.nc-dm-savebtn'); sv.hidden = !!S.saved; sv.disabled = S.pick == null;
      g.querySelector('.nc-dm-edit').hidden = !S.saved || !!S.revealed;
      g.querySelector('.nc-dm-sfb').innerHTML = S.saved ? '✅ ' + esc(P.saved) + (S.revealed ? '<br>🔒 ' + esc(P.locked) : '') : '';
      g.classList.toggle('nc-done', !!S.saved);
      refresh();
    }
    r.addEventListener('input', function () {
      S.lv = +r.value;
      if (S.lv >= 85 && !S.seen.city) { S.seen.city = 1; ping(); }
      if (S.lv <= 10 && S.seen.city && !S.seen.dark) { S.seen.dark = 1; ping(); }
      save(); draw();
    });
    $$('.nc-dm-o', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; S.pick = +b.dataset.i; save(); draw(); }); });
    g.querySelector('.nc-dm-savebtn').addEventListener('click', function () {
      if (S.pick == null) return;
      S.saved = 1; save(); ping(); bind({ dim: { pick: S.pick } }); note('🌌 Saved. In Part 4 you’ll check your prediction against the evidence.'); draw();
    });
    g.querySelector('.nc-dm-edit').addEventListener('click', function () { S.saved = 0; save(); draw(); });
    document.addEventListener('nc:reveal', draw);
    draw();
  }

  /* Part 1: after Galileo's page, drag a telescope lens over a real photo of the band (the lens enlarges the same photo) */
  function buildScope() {
    var L = D.scope; if (!L) return;
    var host = $('.nc-src');
    if (!host) { var p1 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 1|Section 1/.test(e.textContent); })[0]; host = p1 && p1.closest('.card').querySelector('.card-body'); if (!host) throw new Error('Part 1 card missing'); host = host.lastElementChild; }
    store.scope = store.scope || {}; var S = store.scope; S.found = S.found || {}; if (S.x == null) { S.x = L.start[0]; S.y = L.start[1]; }
    var g = mk('div', 'nc-g nc-sc');
    g.innerHTML = gameHead(L.kicker, L.title) + '<p class="nc-p">' + esc(L.intro) + '</p>' + job(L.job) +
      '<div class="nc-sc-stage" style="aspect-ratio:' + L.w + '/' + L.h + '"><img class="nc-sc-img" src="' + esc(L.img) + '" alt="' + esc(L.alt) + '" draggable="false">' +
        L.spots.map(function (s, i) { return '<span class="nc-sc-spot" data-i="' + i + '" style="left:' + (s.x * 100) + '%;top:' + (s.y * 100) + '%" aria-hidden="true">' + (i + 1) + '</span>'; }).join('') +
        '<div class="nc-sc-lens" tabindex="0" role="button" aria-label="' + esc(L.lensLabel) + '"><div class="nc-sc-in"></div><span class="nc-sc-x">' + esc(L.zoomTag) + '</span></div>' +
      '</div>' +
      '<p class="nc-sc-tag">' + esc(L.modelTag) + '</p>' +
      '<div class="nc-sc-count"><b>0</b> of ' + L.spots.length + ' ' + esc(L.countLabel) + '</div>' +
      '<div class="nc-fb nc-sc-fb" aria-live="polite"></div>' +
      '<div class="nc-wow nc-sc-wow" hidden><div class="nc-wow-k">' + esc(L.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(L.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(L.wow.line) + '</p></div>' +
      '<p class="nc-credit">' + esc(L.credit) + '</p>';
    after(host, g);
    var st = g.querySelector('.nc-sc-stage'), lens = g.querySelector('.nc-sc-lens'), inn = g.querySelector('.nc-sc-in'), fb = g.querySelector('.nc-sc-fb');
    inn.style.backgroundImage = 'url("' + L.img + '")';
    function place() {
      var W = st.clientWidth, H = st.clientHeight; if (!W) return;
      var d = Math.max(96, Math.min(220, W * 0.26)), rr = d / 2, Z = L.zoom;
      lens.style.width = lens.style.height = d + 'px';
      lens.style.left = (S.x * W - rr) + 'px'; lens.style.top = (S.y * H - rr) + 'px';
      inn.style.backgroundSize = (W * Z) + 'px ' + (H * Z) + 'px';
      inn.style.backgroundPosition = (-(S.x * W * Z - rr)) + 'px ' + (-(S.y * H * Z - rr)) + 'px';
    }
    function check() {
      var W = st.clientWidth, H = st.clientHeight, hit = -1;
      var best = 1e9; L.spots.forEach(function (s, i) { var dx = (s.x - S.x) * W, dy = (s.y - S.y) * H, dd = Math.sqrt(dx * dx + dy * dy); if (dd < Math.max(18, W * s.r) && dd < best) { best = dd; hit = i; } }); // nearest spot wins (they sit close together on a phone)
      if (hit < 0) return;
      var s = L.spots[hit];
      if (!S.found[hit]) { S.found[hit] = 1; save(); ping(); if (L.spots.every(function (x, i) { return S.found[i]; })) { bind({ scope: 1 }); note('🔭 Part 1 done: up close, the milky glow is stars.'); } }
      fb.innerHTML = '🔭 <b>' + esc(s.name) + ':</b> ' + esc(s.say);
      draw();
    }
    function draw() {
      var n = 0;
      $$('.nc-sc-spot', g).forEach(function (el) { var f = !!S.found[+el.dataset.i]; el.classList.toggle('ok', f); el.textContent = f ? '✓' : (+el.dataset.i + 1); if (f) n++; });
      g.querySelector('.nc-sc-count b').textContent = n;
      var done = n >= L.spots.length;
      g.querySelector('.nc-sc-wow').hidden = !done;
      g.classList.toggle('nc-done', done);
      refresh();
    }
    function moveTo(e) { var b = st.getBoundingClientRect(); S.x = clamp((e.clientX - b.left) / b.width, 0, 1); S.y = clamp((e.clientY - b.top) / b.height, 0, 1); place(); }
    lens.addEventListener('dragstart', function (e) { e.preventDefault(); });
    st.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      e.preventDefault(); moveTo(e);
      try { st.setPointerCapture(e.pointerId); } catch (x) {}
      function mv(ev) { moveTo(ev); }
      function up() { st.removeEventListener('pointermove', mv); st.removeEventListener('pointerup', up); st.removeEventListener('pointercancel', up); save(); check(); }
      st.addEventListener('pointermove', mv); st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    });
    lens.addEventListener('keydown', function (e) {
      var k = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.03], ArrowDown: [0, 0.03] }[e.key]; if (!k) return;
      e.preventDefault(); S.x = clamp(S.x + k[0], 0, 1); S.y = clamp(S.y + k[1], 0, 1); place(); save(); check();
    });
    window.addEventListener('resize', place);
    var im = g.querySelector('.nc-sc-img'); if (im.complete) place(); else im.addEventListener('load', place);
    document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('.tab-btn'); if (t) setTimeout(place, 60); });
    EXTRA_LINES.push(function () { var n = L.spots.filter(function (s, i) { return S.found[i]; }).length; return ['--- PART 1: GALILEO’S LENS ---', n >= L.spots.length ? 'Through the lens, the milky band broke up into stars: ' + L.spots.map(function (s) { return s.name; }).join(', ') + '.' : '(not finished yet)']; });
    place(); setTimeout(place, 300); draw();
  }

  /* Part 2: tap the dots in a real night sky; star or planet? Then the Sun, then Andromeda */
  function buildSkyTap() {
    var T = D.skytap; if (!T) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.st = store.st || {}; var S = store.st; S.ans = S.ans || {};
    var sel = null;
    var g = mk('div', 'nc-g nc-st');
    g.innerHTML = gameHead(T.kicker, T.title) + '<p class="nc-p">' + esc(T.intro) + '</p>' + job(T.job) +
      '<div class="nc-st-grid"><figure class="nc-st-ph"><img src="' + esc(T.img) + '" alt="' + esc(T.alt) + '" draggable="false">' +
        T.dots.map(function (d, i) { return '<button type="button" class="nc-st-dot" data-i="' + i + '" style="left:' + (d.x * 100) + '%;top:' + (d.y * 100) + '%" aria-label="Dot ' + (i + 1) + '"><span>' + (i + 1) + '</span></button>'; }).join('') +
        '</figure>' +
        '<div class="nc-st-side"><div class="nc-st-now" aria-live="polite">' + esc(T.start) + '</div>' +
          '<div class="nc-opts nc-st-kinds">' + T.kinds.map(function (k) { return '<button type="button" class="nc-opt nc-st-k" data-k="' + k.k + '" disabled>' + k.icon + ' ' + esc(k.label) + '</button>'; }).join('') + '</div>' +
          '<div class="nc-fb nc-st-fb" aria-live="polite"></div><div class="nc-st-cards"></div></div></div>' +
      '<p class="nc-credit">' + esc(T.credit) + '</p>' +
      '<div class="nc-st-sun" hidden><h5 class="nc-dn-h">' + esc(T.sun.title) + '</h5><div class="nc-st-sunrow"><img src="' + esc(T.sun.img) + '" alt="' + esc(T.sun.alt) + '" loading="lazy"><div><p class="nc-p">' + esc(T.sun.intro) + '</p><div class="nc-q">' + esc(T.sun.q) + '</div><div class="nc-opts">' + T.sun.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-st-so" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-st-sfb" aria-live="polite"></div></div></div><p class="nc-credit">' + esc(T.sun.credit) + '</p></div>' +
      '<div class="nc-wow nc-st-wow" hidden><div class="nc-wow-k">' + esc(T.wow.k) + '</div><img class="nc-st-m31" src="' + esc(T.wow.img) + '" alt="' + esc(T.wow.alt) + '" loading="lazy"><blockquote class="nc-wow-q">' + esc(T.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(T.wow.line) + '</p><p class="nc-credit nc-st-wc">' + esc(T.wow.credit) + '</p></div>';
    body.appendChild(g);
    var now = g.querySelector('.nc-st-now'), fb = g.querySelector('.nc-st-fb');
    function allDots() { return T.dots.every(function (d, i) { return S.ans[i]; }); }
    function kindOf(k) { return T.kinds.filter(function (x) { return x.k === k; })[0]; }
    function draw() {
      $$('.nc-st-dot', g).forEach(function (b) { var i = +b.dataset.i; b.classList.toggle('ok', !!S.ans[i]); b.classList.toggle('sel', sel === i); });
      $$('.nc-st-k', g).forEach(function (b) { b.disabled = sel == null || !!S.ans[sel]; });
      g.querySelector('.nc-st-cards').innerHTML = T.dots.map(function (d, i) {
        if (!S.ans[i]) return '';
        var k = kindOf(d.k);
        return '<div class="nc-st-card"><b>' + (i + 1) + '. ' + esc(d.name) + '</b><span>' + k.icon + ' ' + esc(k.label) + ' · ' + esc(d.dist) + '</span><span class="nc-st-home">' + esc(d.home) + '</span></div>';
      }).join('');
      var sun = g.querySelector('.nc-st-sun'); sun.hidden = !allDots();
      if (S.sun) { $$('.nc-st-so', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!T.sun.opts[+b.dataset.i].ok); }); g.querySelector('.nc-st-sfb').innerHTML = '✅ ' + esc(T.sun.win); }
      g.querySelector('.nc-st-wow').hidden = !S.sun;
      g.classList.toggle('nc-done', !!S.sun);
      refresh();
    }
    $$('.nc-st-dot', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.dataset.i, d = T.dots[i]; sel = i; fb.innerHTML = '';
        now.innerHTML = S.ans[i] ? '✔️ ' + esc(d.name) + ': ' + esc(d.yes) : '🔎 ' + esc(T.ask.replace('{n}', i + 1));
        draw();
      });
    });
    $$('.nc-st-k', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (sel == null || S.ans[sel]) return;
        var d = T.dots[sel];
        if (b.dataset.k === d.k) { S.ans[sel] = 1; save(); ping(); now.innerHTML = '✅ ' + esc(d.name) + ': ' + esc(d.yes); fb.innerHTML = ''; if (allDots()) note('✨ Every dot sorted. One more star to go.'); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(d.hint) + '</span>'; }
        draw();
      });
    });
    $$('.nc-st-so', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.sun) return;
        var o = T.sun.opts[+b.dataset.i];
        if (o.ok) { S.sun = 1; save(); ping(); bind({ skytap: 1 }); note('☀️ Part 2 done: the Sun is a star, and so is every star dot you can see.'); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-st-sfb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    EXTRA_LINES.push(function () { return ['--- PART 2: TAP THE NIGHT SKY ---', S.sun ? T.dots.map(function (d) { return d.name + ' is a ' + kindOf(d.k).label.toLowerCase(); }).join('. ') + '. The Sun is a star too, just much closer.' : '(not finished yet)']; });
    draw();
  }

  /* Part 3: tilt a model galaxy from top view to side view, match two real galaxies, then the inside view */
  function buildTilt() {
    var T = D.tilt; if (!T) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.tilt = store.tilt || {}; var S = store.tilt; S.m = S.m || {}; if (S.a == null) S.a = 0;
    var g = mk('div', 'nc-g nc-tt');
    g.innerHTML = gameHead(T.kicker, T.title) + '<p class="nc-p">' + esc(T.intro) + '</p>' + job(T.job) +
      '<div class="nc-tt-stage"><div class="nc-tt-scene"><div class="nc-tt-disk"><img src="' + esc(T.img) + '" alt="' + esc(T.alt) + '" draggable="false"><span class="nc-tt-you" style="left:' + (T.you[0] * 100) + '%;top:' + (T.you[1] * 100) + '%">' + esc(T.youLabel) + '</span></div><div class="nc-tt-bulge" aria-hidden="true"></div></div><span class="nc-tt-tag">' + esc(T.modelTag) + '</span></div>' +
      '<div class="nc-tt-ctl"><span>' + esc(T.topLabel) + '</span><input type="range" class="nc-tt-r" min="0" max="' + T.max + '" step="1" aria-label="' + esc(T.sliderLabel) + '"><span>' + esc(T.sideLabel) + '</span></div>' +
      '<div class="nc-tt-real">' + T.real.map(function (x) { return '<figure class="nc-tt-fig" data-k="' + x.k + '"><img src="' + esc(x.img) + '" alt="' + esc(x.alt) + '" loading="lazy"><figcaption><b>' + esc(x.name) + '</b> ' + esc(x.cap) + '</figcaption><button type="button" class="nc-opt nc-tt-m" data-k="' + x.k + '">' + esc(T.matchLabel) + '</button></figure>'; }).join('') + '</div>' +
      '<div class="nc-fb nc-tt-fb" aria-live="polite"></div>' +
      '<div class="nc-tt-ask" hidden><div class="nc-q">' + esc(T.q) + '</div><div class="nc-opts">' + T.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-tt-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-tt-afb" aria-live="polite"></div></div>' +
      '<figure class="nc-tt-inside" hidden><img src="' + esc(T.inside.img) + '" alt="' + esc(T.inside.alt) + '" loading="lazy"><figcaption>' + esc(T.inside.cap) + ' <span class="nc-credit">' + esc(T.inside.credit) + '</span></figcaption></figure>' +
      '<p class="nc-credit">' + esc(T.credit) + '</p>';
    body.appendChild(g);
    var r = g.querySelector('.nc-tt-r'), disk = g.querySelector('.nc-tt-disk'), bulge = g.querySelector('.nc-tt-bulge'), fb = g.querySelector('.nc-tt-fb');
    function paint() {
      r.value = S.a; r.setAttribute('aria-valuetext', S.a + ' degrees');
      disk.style.transform = 'rotateX(' + S.a + 'deg)';
      bulge.style.opacity = smooth(0.45, 1, S.a / T.max).toFixed(3);
    }
    function draw() {
      paint();
      var both = T.real.every(function (x) { return S.m[x.k]; });
      $$('.nc-tt-m', g).forEach(function (b) { var ok = !!S.m[b.dataset.k]; b.classList.toggle('ok', ok); b.disabled = ok; b.textContent = ok ? '✓ ' + T.matchedLabel : T.matchLabel; });
      g.querySelector('.nc-tt-ask').hidden = !both;
      if (S.answered) { $$('.nc-tt-o', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!T.opts[+b.dataset.i].ok); }); g.querySelector('.nc-tt-afb').innerHTML = '✅ ' + esc(T.win); }
      g.querySelector('.nc-tt-inside').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    r.addEventListener('input', function () { S.a = +r.value; save(); paint(); });
    $$('.nc-tt-m', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var x = T.real.filter(function (q) { return q.k === b.dataset.k; })[0];
        var ok = x.k === 'face' ? S.a <= x.tol : S.a >= T.max - x.tol;
        if (ok) { S.m[x.k] = 1; save(); ping(); fb.innerHTML = '✅ ' + esc(x.yes); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(x.hint) + '</span>'; }
        draw();
      });
    });
    $$('.nc-tt-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.answered) return;
        var o = T.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ tilt: 1 }); note('🌌 Part 3 done: from inside the disk, the galaxy looks like a band.'); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-tt-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    EXTRA_LINES.push(function () { return ['--- PART 3: TILT THE GALAXY ---', S.answered ? 'Seen from the top, a spiral galaxy looks like a pinwheel. Seen from the side, it looks like a thin line. We live inside the disk, so we see it as a band of stars across the sky.' : '(not finished yet)']; });
    draw();
  }

  /* Part 4: nest Earth, Sun, solar system, Milky Way and universe like boxes; the basketball Sun; prediction vs evidence; the twist */
  function buildNest() {
    var N = D.nest; if (!N) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    store.nest = store.nest || {}; var S = store.nest; if (S.n == null) S.n = 0;
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(N.icon) + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(N.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(N.cardIntro) + '</p><div class="nc-g nc-ns"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-ns'), It = N.items;
    g.innerHTML = gameHead(N.kicker, N.title) + '<p class="nc-p">' + esc(N.intro) + '</p>' + job(N.job) +
      '<div class="nc-ns-grid"><div class="nc-ns-box" aria-live="polite"></div>' +
        '<div class="nc-ns-side"><div class="nc-ns-chips" role="group" aria-label="Things to nest">' + N.order.map(function (i) { return '<button type="button" class="nc-opt nc-ns-c" data-i="' + i + '">' + It[i].icon + ' ' + esc(It[i].name) + '</button>'; }).join('') + '</div>' +
        '<div class="nc-fb nc-ns-fb" aria-live="polite"></div></div></div>' +
      '<div class="nc-ns-ball" hidden><h5 class="nc-dn-h">' + esc(N.ball.title) + '</h5><p class="nc-p">' + esc(N.ball.intro) + '</p><div class="nc-q">' + esc(N.ball.q) + '</div><div class="nc-opts">' + N.ball.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-ns-bo" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-ns-bfb" aria-live="polite"></div><p class="nc-credit">' + esc(N.ball.credit) + '</p></div>' +
      '<div class="nc-reveal nc-ns-reveal" hidden><h5>' + esc(N.reveal.title) + '</h5><div class="nc-mt-rows nc-ns-rows"></div></div>' +
      '<div class="nc-wow nc-ns-twist" hidden><div class="nc-wow-k">' + esc(N.twist.k) + '</div><blockquote class="nc-wow-q">' + esc(N.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(N.twist.line) + '</p></div>' +
      '<p class="nc-credit">' + esc(N.credit) + '</p>';
    var box = g.querySelector('.nc-ns-box'), fb = g.querySelector('.nc-ns-fb');
    function rings() {
      var h = '';
      for (var k = S.n - 1; k >= 0; k--) {
        var it = It[k], d = 26 + 74 * k / (It.length - 1);
        h += '<div class="nc-ns-ring nc-ns-r' + k + '" style="width:' + d + '%;height:' + d + '%"><span class="nc-ns-lab">' + it.icon + ' ' + esc(it.name) + '<small>' + esc(it.size) + '</small></span></div>';
      }
      box.innerHTML = h || '<p class="nc-ns-empty">' + esc(N.empty) + '</p>';
    }
    function buildReveal() {
      var P = store.dim || {}, R = N.reveal, pick = (P.saved && P.pick != null) ? D.dim.options[P.pick].t : R.notSaved;
      g.querySelector('.nc-ns-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>' + esc(R.colPred) + '</span><span>' + esc(R.colData) + '</span></div>' +
        '<div class="nc-mt-r"><b>' + esc(R.rowLabel) + '</b><span>' + esc(pick) + '</span><span class="nc-mt-ev">' + esc(R.real) + '</span></div>';
    }
    function draw() {
      rings();
      $$('.nc-ns-c', g).forEach(function (b) { var i = +b.dataset.i; b.disabled = i < S.n; b.classList.toggle('ok', i < S.n); });
      var nested = S.n >= It.length;
      g.querySelector('.nc-ns-ball').hidden = !nested;
      if (S.ball) { $$('.nc-ns-bo', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!N.ball.opts[+b.dataset.i].ok); }); g.querySelector('.nc-ns-bfb').innerHTML = '✅ ' + esc(N.ball.win); }
      g.querySelector('.nc-ns-reveal').hidden = !S.ball; g.querySelector('.nc-ns-twist').hidden = !S.ball;
      if (S.ball) buildReveal();
      g.classList.toggle('nc-done', !!S.ball);
      refresh();
    }
    $$('.nc-ns-c', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.dataset.i; if (i < S.n) return;
        if (i === S.n) { S.n++; save(); ping(); fb.innerHTML = '✅ ' + esc(It[i].yes); if (S.n >= It.length) note('📦 All five nested, from Earth to the universe.'); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(S.n === 0 ? N.firstHint : N.tooBig.replace('{x}', It[S.n - 1].name)) + '</span>'; }
        draw();
      });
    });
    $$('.nc-ns-bo', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.ball) return;
        var o = N.ball.opts[+b.dataset.i];
        if (o.ok) {
          S.ball = 1; save(); ping(); if (Snd.isOn && Snd.isOn()) Snd.chime(); bind({ nest: 1 }); note('📦 Part 4 done: you built your cosmic address, one box inside the next.');
          try { store.dim = store.dim || {}; store.dim.revealed = 1; save(); document.dispatchEvent(new Event('nc:reveal')); } catch (e) {}
        } else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-ns-bfb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    document.addEventListener('nc:reveal', function () { if (S.ball) buildReveal(); });
    EXTRA_LINES.push(function () { return ['--- PART 4: NEST THEM LIKE BOXES ---', S.ball ? 'From smallest to biggest: ' + It.map(function (x) { return x.name; }).join(' → ') + '. ' + N.ball.line : '(not finished yet)']; });
    draw();
  }


  /* ═════════ 24.02 · Our place in the Milky Way: pin yourself, side view to top view, crowded or spread out, photo or model, build then overlay ═════════ */
  /* Warm-Up: drop a YOU ARE HERE pin on a top-down model map; a readout turns the spot into light-years from the center */
  function buildHere() {
    var P = D.here; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.here = store.here || {}; var S = store.here;
    var g = mk('div', 'nc-g nc-yh');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-yh-map" role="group" aria-label="' + esc(P.alt) + '"><img src="' + esc(P.img) + '" alt="' + esc(P.alt) + '" draggable="false"><span class="nc-yh-tag">' + esc(P.modelTag) + '</span><span class="nc-yh-real" hidden><b>☀️ ' + esc(P.realLabel) + '</b></span><span class="nc-yh-pin" hidden aria-hidden="true"><i>📍</i><b>' + esc(P.pinLabel) + '</b></span></div>' +
      '<div class="nc-yh-read" aria-live="polite"></div>' +
      '<div class="nc-yh-keys" hidden><span>' + esc(P.nudge) + '</span><button type="button" class="nc-cup-edit" data-d="-1,0" aria-label="Move the pin left">◀</button><button type="button" class="nc-cup-edit" data-d="1,0" aria-label="Move the pin right">▶</button><button type="button" class="nc-cup-edit" data-d="0,-1" aria-label="Move the pin up">▲</button><button type="button" class="nc-cup-edit" data-d="0,1" aria-label="Move the pin down">▼</button></div>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>' +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-yh-save" disabled>' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-yh-edit" hidden>' + esc(P.editLabel) + '</button><div class="nc-fb nc-yh-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = P.placeholder || '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    var map = g.querySelector('.nc-yh-map'), pin = g.querySelector('.nc-yh-pin'), rd = g.querySelector('.nc-yh-read'), real = g.querySelector('.nc-yh-real');
    real.style.left = (P.sun[0] * 100) + '%'; real.style.top = (P.sun[1] * 100) + '%';
    function ly(x, y) { var d = Math.hypot(x - P.center[0], y - P.center[1]); return Math.round(d * P.lyPerUnit / 1000) * 1000; }
    function zone(v) { for (var i = 0; i < P.zones.length; i++) if (v <= P.zones[i].max) return P.zones[i].t; return P.zones[P.zones.length - 1].t; }
    function say(x, y) { var v = ly(x, y); return P.readout.replace('{ly}', v.toLocaleString('en-US')).replace('{zone}', zone(v)); }
    window.NC_HERE = function () { return S.saved && S.x != null ? { ly: ly(S.x, S.y), zone: zone(ly(S.x, S.y)), text: say(S.x, S.y) } : null; };
    PRED_LINE = function () { return ['--- WARM-UP: PIN YOURSELF ---', S.saved ? 'My pin: ' + say(S.x, S.y) + '.' : '(not saved yet)']; };
    function draw() {
      var saved = !!S.saved;
      pin.hidden = S.x == null;
      if (S.x != null) { pin.style.left = (S.x * 100) + '%'; pin.style.top = (S.y * 100) + '%'; }
      rd.innerHTML = S.x == null ? esc(P.notYet) : '📍 ' + esc(say(S.x, S.y));
      g.querySelector('.nc-yh-keys').hidden = S.x == null || saved;
      map.classList.toggle('locked', saved);
      var sv = g.querySelector('.nc-yh-save'); sv.hidden = saved; sv.disabled = S.x == null;
      g.querySelector('.nc-yh-edit').hidden = !saved || !!S.revealed;
      real.hidden = !S.revealed;
      g.querySelector('.nc-yh-sfb').innerHTML = saved ? '✅ ' + esc(P.saved) + (S.revealed ? '<br>🔒 ' + esc(P.locked) : '') : '';
      g.classList.toggle('nc-done', saved);
      refresh();
    }
    function place(x, y) { if (S.saved) return; S.x = clamp(x, 0.02, 0.98); S.y = clamp(y, 0.02, 0.98); save(); draw(); }
    var dragging = false;
    function from(e) { var r = map.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
    map.addEventListener('pointerdown', function (e) { if (S.saved || e.button > 0) return; e.preventDefault(); dragging = true; try { map.setPointerCapture(e.pointerId); } catch (x) {} var p = from(e); place(p[0], p[1]); });
    map.addEventListener('pointermove', function (e) { if (!dragging) return; var p = from(e); place(p[0], p[1]); });
    function up() { if (dragging) { dragging = false; ping(); } }
    map.addEventListener('pointerup', up); map.addEventListener('pointercancel', up);
    $$('.nc-yh-keys button', g).forEach(function (b) { b.addEventListener('click', function () { var d = b.dataset.d.split(','); place(S.x + 0.02 * d[0], S.y + 0.02 * d[1]); }); });
    g.querySelector('.nc-yh-save').addEventListener('click', function () { if (S.x == null) return; S.saved = 1; save(); ping(); bind({ here: { ly: ly(S.x, S.y) } }); note('📍 Saved. In Part 4 you will check your pin against the evidence.'); draw(); });
    g.querySelector('.nc-yh-edit').addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:reveal', function () { S.revealed = store.here.revealed; draw(); });
    draw();
  }

  /* Part 1: Galileo's Jupiter nights. Turn four moons around a top-view model until its side view matches his real sketch */
  function buildMoons() {
    var M = D.moons; if (!M) return;
    var host = $('.nc-src');
    if (!host) { var p1 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 1|Section 1/.test(e.textContent); })[0]; host = p1 && p1.closest('.card').querySelector('.card-body'); if (!host) throw new Error('Part 1 card missing'); host = host.lastElementChild; }
    store.moons = store.moons || {}; var S = store.moons; if (S.n == null) S.n = 0; if (!S.a) S.a = M.moons.map(function () { return 90; });
    var sel = 0, N = M.nights;
    var g = mk('div', 'nc-g nc-jv');
    g.innerHTML = gameHead(M.kicker, M.title) + '<p class="nc-p">' + esc(M.intro) + '</p>' + job(M.job) +
      '<div class="nc-jv-night"><div class="nc-jv-nk"></div><figure class="nc-jv-sk"><img alt="" draggable="false"><figcaption>' + esc(M.sketchCap) + '</figcaption></figure></div>' +
      '<div class="nc-jv-grid"><div class="nc-jv-top"><svg viewBox="-1.08 -1.08 2.16 2.16" class="nc-jv-svg" role="img" aria-label="' + esc(M.topAlt) + '"></svg><span class="nc-jv-tag">' + esc(M.modelTag) + '</span></div>' +
        '<div class="nc-jv-side"><div class="nc-jv-pick" role="group" aria-label="Pick a moon">' + M.moons.map(function (m, i) { return '<button type="button" class="nc-opt nc-jv-m" data-i="' + i + '"><i style="background:' + m.color + '"></i>' + esc(m.name) + '</button>'; }).join('') + '</div>' +
          '<div class="nc-jv-turn"><button type="button" class="nc-cup-edit nc-jv-l" aria-label="Turn the moon one way">↺ Turn</button><button type="button" class="nc-cup-edit nc-jv-r" aria-label="Turn the moon the other way">Turn ↻</button></div>' +
          '<button type="button" class="nc-btn nc-jv-check">' + esc(M.checkLabel) + '</button><div class="nc-fb nc-jv-fb" aria-live="polite"></div></div></div>' +
      '<div class="nc-jv-view"><span class="nc-jv-e">' + esc(M.eastLabel) + '</span><svg viewBox="-1.08 -0.16 2.16 0.32" class="nc-jv-line" role="img" aria-label="' + esc(M.lineAlt) + '"></svg><span class="nc-jv-w">' + esc(M.westLabel) + '</span></div>' +
      '<p class="nc-jv-vcap">' + esc(M.lineCap) + '</p>' +
      '<div class="nc-jv-ask" hidden><div class="nc-q">' + esc(M.q) + '</div><div class="nc-opts">' + M.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-jv-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-jv-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-jv-wow" hidden><div class="nc-wow-k">' + esc(M.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(M.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(M.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-jv-again" hidden>' + esc(M.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(M.credit) + '</p>';
    after(host, g);
    var svg = g.querySelector('.nc-jv-svg'), line = g.querySelector('.nc-jv-line'), fb = g.querySelector('.nc-jv-fb');
    function pos(i) { var t = S.a[i] * Math.PI / 180, r = M.moons[i].r; return [r * Math.cos(t), r * Math.sin(t)]; }
    function dots() { // side view: what an observer far below the picture sees (x only); moons close to Jupiter are lost in its glare; moons very close together look like one dot
      var xs = M.moons.map(function (m, i) { return { x: pos(i)[0], i: i }; }).filter(function (d) { return Math.abs(d.x) > M.hideR; }).sort(function (a, b) { return a.x - b.x; });
      var out = []; xs.forEach(function (d) { var last = out[out.length - 1]; if (last && d.x - last.x < M.mergeGap) { last.n++; } else out.push({ x: d.x, n: 1, i: d.i }); });
      return out;
    }
    function draw() {
      var done = S.n >= N.length, k = Math.min(S.n, N.length - 1), nt = N[k];
      g.querySelector('.nc-jv-nk').innerHTML = done ? '✅ ' + esc(M.allNights) : '🌙 <b>' + esc(M.nightWord) + ' ' + (S.n + 1) + ' of ' + N.length + ':</b> ' + esc(nt.label) + '. ' + esc(nt.say);
      var im = g.querySelector('.nc-jv-sk img'); if (im.getAttribute('src') !== nt.img) im.src = nt.img; im.alt = nt.alt;
      var h = '<defs><radialGradient id="ncjvj"><stop offset="0" stop-color="#f4dcb0"/><stop offset="1" stop-color="#b98a55"/></radialGradient></defs>';
      M.moons.forEach(function (m) { h += '<circle r="' + m.r + '" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="0.008" stroke-dasharray="0.03 0.025"/>'; });
      h += '<circle r="' + M.jupR + '" fill="url(#ncjvj)"/>';
      h += '<text x="1.04" y="1.05" font-size="0.065" fill="#ffd36b" text-anchor="end">▼ ' + esc(M.earthLabel) + '</text>';
      M.moons.forEach(function (m, i) { var p = pos(i); h += '<g class="nc-jv-mo' + (i === sel ? ' sel' : '') + '" data-i="' + i + '"><circle cx="' + p[0].toFixed(3) + '" cy="' + p[1].toFixed(3) + '" r="0.13" fill="transparent"/><circle cx="' + p[0].toFixed(3) + '" cy="' + p[1].toFixed(3) + '" r="' + (i === sel ? 0.06 : 0.047) + '" fill="' + m.color + '" stroke="#fff" stroke-width="' + (i === sel ? 0.02 : 0.008) + '"/></g>'; });
      svg.innerHTML = h;
      var l = '<line x1="-1.05" y1="0" x2="1.05" y2="0" stroke="rgba(14,28,66,.18)" stroke-width="0.006"/><circle r="' + M.jupR + '" fill="#fff" stroke="#2B1D12" stroke-width="0.018"/>';
      dots().forEach(function (d) { l += '<text x="' + d.x.toFixed(3) + '" y="0.05" font-size="0.15" text-anchor="middle" fill="#2B1D12">*</text>'; });
      line.innerHTML = l;
      $$('.nc-jv-m', g).forEach(function (b) { b.classList.toggle('sel', +b.dataset.i === sel); });
      g.querySelector('.nc-jv-check').hidden = done; g.querySelector('.nc-jv-turn').hidden = done;
      g.querySelector('.nc-jv-ask').hidden = !done;
      if (S.answered) { $$('.nc-jv-o', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!M.opts[+b.dataset.i].ok); }); g.querySelector('.nc-jv-afb').innerHTML = '✅ ' + esc(M.win); }
      g.querySelector('.nc-jv-wow').hidden = !S.answered;
      g.querySelector('.nc-jv-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    function turn(i, deg) { S.a[i] = ((S.a[i] + deg) % 360 + 360) % 360; save(); fb.innerHTML = ''; draw(); }
    var dragI = -1;
    function angleAt(e) { var r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 2.16 - 1.08, y = ((e.clientY - r.top) / r.height) * 2.16 - 1.08; return Math.atan2(y, x) * 180 / Math.PI; }
    svg.addEventListener('pointerdown', function (e) {
      if (S.n >= N.length) return;
      var t = e.target.closest && e.target.closest('.nc-jv-mo'); if (!t) return;
      e.preventDefault(); dragI = +t.dataset.i; sel = dragI; try { svg.setPointerCapture(e.pointerId); } catch (x) {} draw();
    });
    svg.addEventListener('pointermove', function (e) { if (dragI < 0) return; S.a[dragI] = (angleAt(e) + 360) % 360; draw(); });
    function up() { if (dragI >= 0) { dragI = -1; save(); fb.innerHTML = ''; } }
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    $$('.nc-jv-m', g).forEach(function (b) { b.addEventListener('click', function () { sel = +b.dataset.i; draw(); }); });
    g.querySelector('.nc-jv-l').addEventListener('click', function () { turn(sel, -15); });
    g.querySelector('.nc-jv-r').addEventListener('click', function () { turn(sel, 15); });
    g.querySelector('.nc-jv-check').addEventListener('click', function () {
      if (S.n >= N.length) return;
      var nt = N[S.n], ds = dots(), east = ds.filter(function (d) { return d.x < 0; }).length, west = ds.length - east;
      if (east === nt.east && west === nt.west) {
        S.n++; save(); ping(); fb.innerHTML = '✅ ' + esc(nt.yes);
      } else {
        ping(true);
        var tip = east + west === 0 ? M.noneHint : (east !== nt.east ? M.eastHint.replace('{n}', nt.east).replace('{have}', east) : M.westHint.replace('{n}', nt.west).replace('{have}', west));
        fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(tip) + '</span>';
      }
      draw();
    });
    $$('.nc-jv-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.answered) return;
        var o = M.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ moons: 1 }); note('🪐 Part 1 done: a line of dots can hide circles you only see from above.'); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-jv-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-jv-again').addEventListener('click', function () { S.n = 0; S.answered = 0; S.a = M.moons.map(function () { return 90; }); save(); fb.innerHTML = ''; g.querySelector('.nc-jv-afb').innerHTML = ''; $$('.nc-jv-o', g).forEach(function (b) { b.disabled = false; b.classList.remove('ok'); }); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 1: GALILEO’S MOONS ---', S.answered ? M.line : '(not finished yet)']; });
    draw();
  }

  /* Part 2: count stars in a square on two real Hubble photos; which way is the crowded center? */
  function buildCrowd() {
    var C = D.crowd; if (!C) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.crowd = store.crowd || {}; var S = store.crowd; S.f = S.f || {};
    var g = mk('div', 'nc-g nc-cw');
    g.innerHTML = gameHead(C.kicker, C.title) + '<p class="nc-p">' + esc(C.intro) + '</p>' + job(C.job) +
      '<div class="nc-cw-grid">' + C.photos.map(function (p, k) { return '<figure class="nc-cw-ph" data-k="' + k + '"><div class="nc-cw-lab">' + esc(p.label) + '</div><div class="nc-cw-sq"><img src="' + esc(p.img) + '" alt="' + esc(p.alt) + '" draggable="false"><div class="nc-cw-marks"></div></div><figcaption><b class="nc-cw-n">0</b> ' + esc(C.countWord) + ' <span class="nc-cw-st"></span></figcaption><div class="nc-fb nc-cw-fb" aria-live="polite"></div></figure>'; }).join('') + '</div>' +
      '<div class="nc-cw-ask" hidden><div class="nc-q">' + esc(C.q) + '</div><div class="nc-opts">' + C.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-cw-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-cw-afb" aria-live="polite"></div></div>' +
      '<div class="nc-reveal nc-cw-rev" hidden><h5>' + esc(C.reveal.title) + '</h5>' + C.reveal.lines.map(function (x) { return '<p class="nc-p">' + esc(x) + '</p>'; }).join('') + '</div>' +
      '<p class="nc-credit">' + esc(C.credit) + '</p>';
    body.appendChild(g);
    function found(k) { return (S.f[k] = S.f[k] || []); }
    function full(k) { return found(k).length >= C.photos[k].need; }
    function draw() {
      C.photos.forEach(function (p, k) {
        var fig = g.querySelector('.nc-cw-ph[data-k="' + k + '"]'), f = found(k);
        fig.querySelector('.nc-cw-marks').innerHTML = f.map(function (j) { var s = p.stars[j]; return '<i style="left:' + (s[0] * 100) + '%;top:' + (s[1] * 100) + '%"></i>'; }).join('');
        fig.querySelector('.nc-cw-n').textContent = f.length;
        fig.querySelector('.nc-cw-st').textContent = full(k) ? '✓' : '';
        fig.classList.toggle('done', full(k));
        if (full(k)) fig.querySelector('.nc-cw-fb').innerHTML = '✅ ' + esc(p.done);
      });
      var both = C.photos.every(function (p, k) { return full(k); });
      g.querySelector('.nc-cw-ask').hidden = !both;
      if (S.answered) { $$('.nc-cw-o', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!C.opts[+b.dataset.i].ok); }); g.querySelector('.nc-cw-afb').innerHTML = '✅ ' + esc(C.win); }
      g.querySelector('.nc-cw-rev').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    $$('.nc-cw-sq', g).forEach(function (sq) {
      sq.addEventListener('click', function (e) {
        var k = +sq.closest('.nc-cw-ph').dataset.k, p = C.photos[k], fb = sq.closest('.nc-cw-ph').querySelector('.nc-cw-fb');
        if (full(k)) return;
        var r = sq.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, best = -1, bd = 1e9, rad = Math.max(C.hitR, 14 / r.width);
        p.stars.forEach(function (s, j) { var d = Math.hypot(s[0] - x, s[1] - y); if (d < bd) { bd = d; best = j; } });
        if (best > -1 && bd < rad && found(k).indexOf(best) < 0) { found(k).push(best); save(); ping(); fb.innerHTML = full(k) ? '' : esc(p.more.replace('{n}', found(k).length)); }
        else if (best > -1 && bd < rad) { fb.innerHTML = esc(C.already); }
        else { var sm = (p.smudges || []).some(function (s) { return Math.hypot(s[0] - x, s[1] - y) < rad * 1.6; }); ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(sm ? C.smudgeHint : C.missHint) + '</span>'; }
        draw();
      });
    });
    $$('.nc-cw-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.answered) return;
        var o = C.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ crowd: 1 }); note('🔭 Part 2 done: the center is crowded; our part of the galaxy is spread out.'); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-cw-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    EXTRA_LINES.push(function () { return ['--- PART 2: CROWDED OR SPREAD OUT ---', S.answered ? C.line : '(not finished yet)']; });
    draw();
  }

  /* Part 3: sort cards into Real photo or Model (the top-down Milky Way is the trap), then switch on what the model leaves out */
  function buildRealModel() {
    var R = D.realmodel; if (!R) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.rm = store.rm || {}; var S = store.rm; S.c = S.c || {}; S.l = S.l || {};
    var L = R.layers;
    var g = mk('div', 'nc-g nc-pm');
    g.innerHTML = gameHead(R.kicker, R.title) + '<p class="nc-p">' + esc(R.intro) + '</p>' + job(R.job) +
      '<div class="nc-pm-cards">' + R.cards.map(function (c, i) { return '<figure class="nc-pm-c" data-i="' + i + '"><img src="' + esc(c.img) + '" alt="' + esc(c.alt) + '" loading="lazy"><figcaption><b>' + esc(c.name) + '</b><span class="nc-pm-say"></span></figcaption><div class="nc-pm-bt"><button type="button" class="nc-opt nc-pm-b" data-k="photo">📷 ' + esc(R.photoWord) + '</button><button type="button" class="nc-opt nc-pm-b" data-k="model">🎨 ' + esc(R.modelWord) + '</button></div></figure>'; }).join('') + '</div>' +
      '<div class="nc-fb nc-pm-fb" aria-live="polite"></div>' +
      '<div class="nc-pm-lay" hidden><h5 class="nc-dn-h">' + esc(L.title) + '</h5><p class="nc-p">' + esc(L.intro) + '</p>' +
        '<div class="nc-pm-stage"><div class="nc-pm-spin"><img class="nc-pm-map" src="' + esc(L.img) + '" alt="' + esc(L.alt) + '" draggable="false"></div><div class="nc-pm-ov nc-pm-ov-stars"></div><div class="nc-pm-ov nc-pm-ov-dust"></div><span class="nc-pm-sun" style="left:' + (L.sun[0] * 100) + '%;top:' + (L.sun[1] * 100) + '%"></span><span class="nc-pm-tag">' + esc(L.modelTag) + '</span></div>' +
        '<div class="nc-pm-tog" role="group" aria-label="What the model leaves out">' + L.items.map(function (x) { return '<button type="button" class="nc-opt nc-pm-t" data-k="' + x.k + '" aria-pressed="false">' + x.icon + ' ' + esc(x.label) + '</button>'; }).join('') + '</div>' +
        '<div class="nc-pm-now" aria-live="polite"></div><div class="nc-pm-seen"></div>' +
        '<p class="nc-credit">' + esc(L.credit) + '</p></div>' +
      '<div class="nc-wow nc-pm-wow" hidden><div class="nc-wow-k">' + esc(R.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(R.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(R.wow.line) + '</p></div>' +
      '<p class="nc-credit">' + esc(R.credit) + '</p>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-pm-fb'), stage = g.querySelector('.nc-pm-stage'), now = g.querySelector('.nc-pm-now'), on = null;
    function sorted() { return R.cards.every(function (c, i) { return S.c[i]; }); }
    function allSeen() { return L.items.every(function (x) { return S.l[x.k]; }); }
    function draw() {
      $$('.nc-pm-c', g).forEach(function (f) { var i = +f.dataset.i, c = R.cards[i]; f.classList.toggle('ok', !!S.c[i]); f.querySelector('.nc-pm-say').textContent = S.c[i] ? (c.kind === 'photo' ? R.photoWord : R.modelWord) + '. ' + c.yes : ''; $$('.nc-pm-b', f).forEach(function (b) { b.disabled = !!S.c[i]; b.classList.toggle('ok', !!S.c[i] && b.dataset.k === c.kind); }); });
      g.querySelector('.nc-pm-lay').hidden = !sorted();
      $$('.nc-pm-t', g).forEach(function (b) { b.classList.toggle('sel', on === b.dataset.k); b.setAttribute('aria-pressed', String(on === b.dataset.k)); b.classList.toggle('seen', !!S.l[b.dataset.k]); });
      L.items.forEach(function (x) { stage.classList.toggle('nc-pm-' + x.k, on === x.k); });
      var n = L.items.filter(function (x) { return S.l[x.k]; }).length;
      g.querySelector('.nc-pm-seen').textContent = n + ' of ' + L.items.length + ' ' + L.seenWord;
      g.querySelector('.nc-pm-wow').hidden = !allSeen();
      g.classList.toggle('nc-done', allSeen());
      refresh();
    }
    $$('.nc-pm-b', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.closest('.nc-pm-c').dataset.i, c = R.cards[i]; if (S.c[i]) return;
        if (b.dataset.k === c.kind) { S.c[i] = 1; save(); ping(); fb.innerHTML = '✅ ' + esc(c.name) + ': ' + esc(c.yes); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(c.name) + ': ' + esc(c.hint) + '</span>'; }
        draw();
      });
    });
    $$('.nc-pm-t', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.k, x = L.items.filter(function (q) { return q.k === k; })[0];
        on = on === k ? null : k;
        if (on) { var first = !S.l[k]; S.l[k] = 1; save(); if (first) ping(); now.innerHTML = x.icon + ' <b>' + esc(x.label) + ':</b> ' + esc(x.say); if (allSeen() && first) { bind({ realmodel: 1 }); note('🎨 Part 3 done: every map of our galaxy is a model, and every model leaves things out.'); } }
        else now.innerHTML = '';
        draw();
      });
    });
    EXTRA_LINES.push(function () { return ['--- PART 3: PHOTO OR MODEL? ---', allSeen() ? R.line : '(not finished yet)']; });
    draw();
  }

  /* Part 4: build your own top-down model (center, curved arms, YOU ARE HERE), then fade the real map over it and check each part; prediction vs evidence; the twist */
  function buildMyMap() {
    var B = D.mymap; if (!B) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    store.mm = store.mm || {}; var S = store.mm; S.arms = S.arms || []; if (S.op == null) S.op = 0;
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(B.icon) + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(B.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(B.cardIntro) + '</p><div class="nc-g nc-mm"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-mm');
    g.innerHTML = gameHead(B.kicker, B.title) + '<p class="nc-p">' + esc(B.intro) + '</p>' + job(B.job) +
      '<div class="nc-mm-tools" role="group" aria-label="Build tools">' + B.tools.map(function (t) { return '<button type="button" class="nc-opt nc-mm-tool" data-k="' + t.k + '">' + t.icon + ' ' + esc(t.label) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-mm-now" aria-live="polite"></div>' +
      '<div class="nc-mm-stage"><img class="nc-mm-real" src="' + esc(B.img) + '" alt="' + esc(B.alt) + '" draggable="false"><svg class="nc-mm-svg" viewBox="0 0 1 1" preserveAspectRatio="none" role="img" aria-label="' + esc(B.myAlt) + '"></svg><span class="nc-mm-tag">' + esc(B.modelTag) + '</span></div>' +
      '<div class="nc-mm-ctl"><button type="button" class="nc-cup-edit nc-mm-undo">' + esc(B.undoLabel) + '</button><button type="button" class="nc-cup-edit nc-mm-clear">' + esc(B.clearLabel) + '</button></div>' +
      '<div class="nc-mm-over" hidden><div class="nc-dm-ctl"><span class="nc-dm-end">✏️ ' + esc(B.mineLabel) + '</span><input type="range" class="nc-mm-r" min="0" max="100" step="1" aria-label="' + esc(B.sliderLabel) + '"><span class="nc-dm-end">🛰️ ' + esc(B.realLabel) + '</span></div><ul class="nc-mm-checks"></ul><div class="nc-fb nc-mm-fb" aria-live="polite"></div></div>' +
      '<div class="nc-reveal nc-mm-reveal" hidden><h5>' + esc(B.reveal.title) + '</h5><div class="nc-mt-rows nc-mm-rows"></div></div>' +
      '<div class="nc-wow nc-mm-twist" hidden><div class="nc-wow-k">' + esc(B.twist.k) + '</div><blockquote class="nc-wow-q">' + esc(B.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(B.twist.line) + '</p></div>' +
      '<p class="nc-credit">' + esc(B.credit) + '</p>';
    var svg = g.querySelector('.nc-mm-svg'), stage = g.querySelector('.nc-mm-stage'), now = g.querySelector('.nc-mm-now'), fb = g.querySelector('.nc-mm-fb'), r = g.querySelector('.nc-mm-r'), real = g.querySelector('.nc-mm-real');
    var tool = !S.center ? 'center' : (S.arms.length < B.minArms ? 'arms' : (!S.you ? 'you' : null)), live = null;
    function ready() { return !!S.center && S.arms.length >= B.minArms && !!S.you; }
    function turnOf(p) { // total change of direction along a drawn arm, in degrees
      var tot = 0; for (var i = 2; i < p.length; i++) { var a1 = Math.atan2(p[i - 1][1] - p[i - 2][1], p[i - 1][0] - p[i - 2][0]), a2 = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]), d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; tot += d; } return Math.abs(tot) * 180 / Math.PI;
    }
    function result() {
      var c = S.center, dc = c ? Math.hypot(c[0] - B.center[0], c[1] - B.center[1]) : 9;
      var curved = S.arms.filter(function (p) { return turnOf(p) >= B.minTurn; }).length;
      var dy = S.you ? Math.hypot(S.you[0] - B.center[0], S.you[1] - B.center[1]) : 0;
      return { center: dc <= B.centerTol, arms: curved >= B.minArms, you: dy >= B.youMin && dy <= B.youMax };
    }
    function pts(p) { return p.map(function (q) { return q[0].toFixed(4) + ',' + q[1].toFixed(4); }).join(' '); }
    function drawSvg() {
      var h = '<defs><radialGradient id="ncmmb"><stop offset="0" stop-color="#fff6d8"/><stop offset="0.6" stop-color="#f0c57a"/><stop offset="1" stop-color="#f0c57a" stop-opacity="0"/></radialGradient></defs>';
      S.arms.concat(live ? [live] : []).forEach(function (p) { h += '<polyline points="' + pts(p) + '" fill="none" stroke="#9fc4ff" stroke-width="0.022" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>'; });
      if (S.center) h += '<circle cx="' + S.center[0] + '" cy="' + S.center[1] + '" r="0.075" fill="url(#ncmmb)"/>';
      if (S.you) h += '<circle cx="' + S.you[0] + '" cy="' + S.you[1] + '" r="0.018" fill="#ffd36b" stroke="#0E1C42" stroke-width="0.006"/>';
      if (S.op >= 50) h += '<circle cx="' + B.sun[0] + '" cy="' + B.sun[1] + '" r="0.026" fill="none" stroke="#6fdc9a" stroke-width="0.009"/>';
      svg.innerHTML = h;
      $$('.nc-mm-lab', stage).forEach(function (e) { e.remove(); });
      function lab(p, t, cls) { var e = mk('span', 'nc-mm-lab ' + (cls || ''), esc(t)); e.style.left = (clamp(p[0], 0.1, 0.9) * 100) + '%'; e.style.top = (clamp(p[1], 0.04, 0.96) * 100) + '%'; stage.appendChild(e); }
      if (S.center) lab([S.center[0], S.center[1] - 0.1], B.labels.center);
      if (S.arms[0]) { var a = S.arms[0], m = a[Math.floor(a.length * 0.75)]; lab([m[0], m[1] - 0.045], B.labels.arm); }
      if (S.you) lab([S.you[0], S.you[1] - 0.05], B.labels.you, 'you');
      if (S.op >= 50) lab([B.sun[0], B.sun[1] + 0.055], B.labels.real, 'real');
    }
    function draw() {
      drawSvg();
      $$('.nc-mm-tool', g).forEach(function (b) { var k = b.dataset.k; b.classList.toggle('sel', tool === k); b.classList.toggle('ok', k === 'center' ? !!S.center : k === 'arms' ? S.arms.length >= B.minArms : !!S.you); b.disabled = !!S.ok; });
      var t = B.tools.filter(function (x) { return x.k === tool; })[0];
      now.innerHTML = S.ok ? '✅ ' + esc(B.allGood) : (t ? '👉 ' + esc((t.k === 'arms' && S.arms.length >= B.minArms && B.moreArmsSay) ? B.moreArmsSay : t.say) : (ready() ? '🛰️ ' + esc(B.readySay) : ''));
      stage.classList.toggle('nc-mm-locked', !!S.ok);
      g.querySelector('.nc-mm-over').hidden = !ready();
      real.style.opacity = (S.op / 100).toFixed(2); r.value = S.op; r.setAttribute('aria-valuetext', S.op + ' percent real map');
      var ul = g.querySelector('.nc-mm-checks');
      if (ready() && S.op >= 80) {
        var res = result();
        ul.innerHTML = ['center', 'arms', 'you'].map(function (k) { return '<li class="' + (res[k] ? 'ok' : 'no') + '">' + (res[k] ? '✅ ' : '🔧 ') + esc(res[k] ? B.checks[k].yes : B.checks[k].no) + '</li>'; }).join('');
        if (res.center && res.arms && res.you && !S.ok) {
          S.ok = 1; save(); ping(); if (Snd.isOn && Snd.isOn()) Snd.chime(); bind({ mymap: { center: S.center, you: S.you, arms: S.arms } }); note('🗺️ Part 4 done: your model matches the real map where it counts.');
          try { store.here = store.here || {}; store.here.revealed = 1; save(); document.dispatchEvent(new Event('nc:reveal')); } catch (e) {}
          return draw();
        }
        fb.innerHTML = S.ok ? '' : esc(B.fixSay);
      } else { ul.innerHTML = ready() ? '<li>' + esc(B.slideSay) + '</li>' : ''; fb.innerHTML = ''; }
      g.querySelector('.nc-mm-reveal').hidden = !S.ok; g.querySelector('.nc-mm-twist').hidden = !S.ok;
      g.querySelector('.nc-mm-undo').hidden = !!S.ok; g.querySelector('.nc-mm-clear').textContent = S.ok ? B.againLabel : B.clearLabel;
      if (S.ok) buildReveal();
      g.classList.toggle('nc-done', !!S.ok);
      refresh();
    }
    function buildReveal() {
      var h = window.NC_HERE && window.NC_HERE(), R = B.reveal;
      g.querySelector('.nc-mm-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>' + esc(R.colPred) + '</span><span>' + esc(R.colData) + '</span></div>' +
        '<div class="nc-mt-r"><b>' + esc(R.rowLabel) + '</b><span>' + esc(h ? h.text : R.notSaved) + '</span><span class="nc-mt-ev">' + esc(R.real) + '</span></div>' +
        (h ? '<p class="nc-p" style="margin-top:8px">' + esc(Math.abs(h.ly - R.realLy) <= R.closeLy ? R.close : (h.ly < R.realLy ? R.tooIn : R.tooOut)) + '</p>' : '');
    }
    function at(e) { var b = stage.getBoundingClientRect(); return [clamp((e.clientX - b.left) / b.width, 0, 1), clamp((e.clientY - b.top) / b.height, 0, 1)]; }
    stage.addEventListener('pointerdown', function (e) {
      if (S.ok || e.button > 0 || !tool) return; e.preventDefault();
      var p = at(e);
      if (tool === 'center') { S.center = p; save(); ping(); tool = S.arms.length < B.minArms ? 'arms' : (!S.you ? 'you' : null); fb.innerHTML = ''; return draw(); }
      if (tool === 'you') { S.you = p; save(); ping(); tool = null; return draw(); }
      if (tool === 'arms') { live = [p]; try { stage.setPointerCapture(e.pointerId); } catch (x) {} drawSvg(); }
    });
    stage.addEventListener('pointermove', function (e) { if (!live) return; var p = at(e), q = live[live.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.012) { live.push(p); drawSvg(); } });
    function end() {
      if (!live) return; var p = live; live = null;
      var len = 0; for (var i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      if (len < B.minLen) { now.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(B.shortHint) + '</span>'; drawSvg(); return; }
      if (p.length > 40) { var k = p.length / 40, q = []; for (var j = 0; j < 40; j++) q.push(p[Math.floor(j * k)]); q.push(p[p.length - 1]); p = q; }
      S.arms.push(p.map(function (q2) { return [Math.round(q2[0] * 1e4) / 1e4, Math.round(q2[1] * 1e4) / 1e4]; })); save(); ping();
      draw();
    }
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    $$('.nc-mm-tool', g).forEach(function (b) { b.addEventListener('click', function () { if (S.ok) return; tool = b.dataset.k; draw(); }); });
    g.querySelector('.nc-mm-undo').addEventListener('click', function () {
      if (S.ok) return;
      if (tool === 'arms' && S.arms.length) S.arms.pop(); else if (tool === 'you' && S.you) S.you = null; else if (tool === 'center' && S.center) S.center = null; else if (S.you) S.you = null; else if (S.arms.length) S.arms.pop(); else S.center = null;
      save(); tool = !S.center ? 'center' : (S.arms.length < B.minArms ? 'arms' : (!S.you ? 'you' : tool)); draw();
    });
    g.querySelector('.nc-mm-clear').addEventListener('click', function () { S.center = null; S.arms = []; S.you = null; S.op = 0; S.ok = 0; save(); tool = 'center'; fb.innerHTML = ''; draw(); });
    r.addEventListener('input', function () { S.op = +r.value; save(); draw(); });
    document.addEventListener('nc:reveal', function () { if (S.ok) buildReveal(); });
    EXTRA_LINES.push(function () { return ['--- PART 4: MY MILKY WAY MAP ---', S.ok ? B.line : '(not finished yet)']; });
    draw();
  }


  /* ───────────── 25.01 (Huygens, 1698: the Sun is a star, just closer) ───────────── */

  /* Warm-Up: size the star. Resize a circle over a real photo of the Sun to predict how wide Sirius really is */
  function buildSize() {
    var P = D.size; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.size = store.size || {}; var S = store.size; if (S.x == null) S.x = P.start;
    var SR = P.sunR;
    var g = mk('div', 'nc-g nc-sz');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-sz-row"><div class="nc-sz-stage" role="group" aria-label="' + esc(P.alt) + '"><img class="nc-sz-sun" src="' + esc(P.sunImg) + '" alt="' + esc(P.sunAlt) + '" draggable="false" style="width:' + (SR * 100) + '%"><svg class="nc-sz-svg" viewBox="-1 -1 2 2" aria-hidden="true"></svg><span class="nc-sz-tag">' + esc(P.modelTag) + '</span></div>' +
      '<figure class="nc-sz-dot"><img src="' + esc(P.dotImg) + '" alt="' + esc(P.dotAlt) + '" draggable="false"><figcaption>' + esc(P.dotCap) + '</figcaption></figure></div>' +
      '<div class="nc-dm-ctl"><span class="nc-dm-end">' + esc(P.smallLabel) + '</span><input type="range" class="nc-sz-r" min="' + P.min + '" max="' + P.max + '" step="' + P.step + '" aria-label="' + esc(P.sliderLabel) + '"><span class="nc-dm-end">' + esc(P.bigLabel) + '</span></div>' +
      '<div class="nc-yh-read nc-sz-read" aria-live="polite"></div>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>' +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-sz-save">' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-sz-edit" hidden>' + esc(P.editLabel) + '</button><div class="nc-fb nc-sz-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = P.placeholder || '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    var stage = g.querySelector('.nc-sz-stage'), svg = g.querySelector('.nc-sz-svg'), r = g.querySelector('.nc-sz-r'), rd = g.querySelector('.nc-sz-read');
    function fmt(x) { return String(Math.round(x * 10) / 10); }
    window.NC_SIZE = function () { return S.saved ? { x: S.x, text: fmt(S.x) } : null; };
    PRED_LINE = function () { return ['--- WARM-UP: SIZE THE STAR ---', S.saved ? P.lineSaved.replace('{x}', fmt(S.x)) : '(not saved yet)']; };
    function draw() {
      var saved = !!S.saved, rr = SR * S.x;
      var h = '<circle r="' + rr.toFixed(4) + '" fill="rgba(160,200,255,0.12)" stroke="#9fd0ff" stroke-width="0.02" stroke-dasharray="0.05 0.035"/>';
      if (!saved) h += '<circle cx="' + rr.toFixed(4) + '" cy="0" r="0.06" fill="#ffd36b" stroke="#0E1C42" stroke-width="0.016"/>';
      if (S.revealed) h += '<circle r="' + (SR * P.truth).toFixed(4) + '" fill="none" stroke="#6fdc9a" stroke-width="0.024"/>';
      svg.innerHTML = h;
      r.value = S.x; r.disabled = saved; r.setAttribute('aria-valuetext', fmt(S.x) + ' times as wide as the Sun');
      rd.innerHTML = '⭕ ' + esc(S.x === 1 ? P.readoutSame : P.readout.replace('{x}', fmt(S.x))) + (S.revealed ? '<br><span class="nc-sz-true">🟢 ' + esc(P.trueLine) + '</span>' : '');
      stage.classList.toggle('locked', saved);
      g.querySelector('.nc-sz-save').hidden = saved;
      g.querySelector('.nc-sz-edit').hidden = !saved || !!S.revealed;
      g.querySelector('.nc-sz-sfb').innerHTML = saved ? '✅ ' + esc(S.revealed ? P.lockedNote : P.saved) : '';
      g.classList.toggle('nc-done', saved);
      refresh();
    }
    function set(x) { if (S.saved) return; S.x = clamp(Math.round(x / P.step) * P.step, P.min, P.max); S.x = Math.round(S.x * 10) / 10; save(); draw(); }
    var dragging = false;
    function from(e) { var b = stage.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 2 - 1, y = (e.clientY - b.top) / b.height * 2 - 1; return Math.hypot(x, y) / SR; }
    stage.addEventListener('pointerdown', function (e) { if (S.saved || e.button > 0) return; e.preventDefault(); dragging = true; try { stage.setPointerCapture(e.pointerId); } catch (x) {} set(from(e)); });
    stage.addEventListener('pointermove', function (e) { if (dragging) set(from(e)); });
    function up() { if (dragging) { dragging = false; ping(); } }
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    r.addEventListener('input', function () { set(+r.value); });
    g.querySelector('.nc-sz-save').addEventListener('click', function () { S.saved = 1; save(); ping(); bind({ size: S.x }); note('⭕ ' + esc(P.savedNote)); draw(); });
    g.querySelector('.nc-sz-edit').addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:size', function () { S.revealed = 1; save(); draw(); });
    draw();
  }

  /* Part 1: Huygens's tiny hole. Shrink the hole over the Sun until its light matches Sirius (the dots are a model of brightness) */
  function buildHole() {
    var H = D.hole; if (!H) return;
    var host = $('.nc-src'); if (!host) throw new Error('source missing');
    store.hole = store.hole || {}; var S = store.hole; if (S.i == null) S.i = 0;
    var ST = H.steps, M = ST.length - 1;
    var g = mk('div', 'nc-g nc-ph');
    g.innerHTML = gameHead(H.kicker, H.title) + '<p class="nc-p">' + esc(H.intro) + '</p>' + job(H.job) +
      '<div class="nc-ph-grid"><figure class="nc-ph-box nc-ph-sun"><div class="nc-ph-sky"><img class="nc-ph-img" src="' + esc(H.sunImg) + '" alt="' + esc(H.sunAlt) + '" draggable="false"><span class="nc-ph-glow nc-ph-mine"></span></div><figcaption>' + esc(H.sunCap) + '</figcaption></figure>' +
        '<figure class="nc-ph-box nc-ph-sir"><div class="nc-ph-sky"><span class="nc-ph-glow nc-ph-target"></span></div><figcaption>' + esc(H.sirCap) + '</figcaption></figure></div>' +
      '<p class="nc-ph-tag">' + esc(H.modelTag) + '</p>' +
      '<div class="nc-dm-ctl nc-ph-dial"><button type="button" class="nc-cup-edit nc-ph-big" aria-label="' + esc(H.biggerLabel) + '">◀ ' + esc(H.biggerWord) + '</button><input type="range" class="nc-ph-r" min="0" max="' + M + '" step="1" aria-label="' + esc(H.sliderLabel) + '"><button type="button" class="nc-cup-edit nc-ph-small" aria-label="' + esc(H.smallerLabel) + '">' + esc(H.smallerWord) + ' ▶</button></div>' +
      '<div class="nc-yh-read nc-ph-read" aria-live="polite"></div>' +
      '<button type="button" class="nc-btn nc-ph-check">' + esc(H.checkLabel) + '</button><div class="nc-fb nc-ph-fb" aria-live="polite"></div>' +
      '<div class="nc-reveal nc-ph-math" hidden><h5>' + esc(H.math.title) + '</h5>' + H.math.lines.map(function (x) { return '<p class="nc-p">' + esc(x) + '</p>'; }).join('') + '</div>' +
      '<div class="nc-ph-ask" hidden><div class="nc-q">' + esc(H.q) + '</div><div class="nc-opts">' + H.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-ph-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-ph-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-ph-again" hidden>' + esc(H.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(H.credit) + '</p>';
    after(host, g);
    var tgt = g.querySelector('.nc-ph-target'), mine = g.querySelector('.nc-ph-mine'), img = g.querySelector('.nc-ph-img'), r = g.querySelector('.nc-ph-r'), fb = g.querySelector('.nc-ph-fb');
    function look(el, frac) { // light through the hole goes as (hole width)²: b runs from 0 (whole Sun) to -10
      var b = 2 * Math.log(frac) / Math.LN10, d = clamp(3 + 2.6 * (b + 10), 3, 40), o = clamp(0.25 + 0.08 * (b + 10), 0.25, 1);
      el.style.width = el.style.height = d.toFixed(1) + 'px'; el.style.opacity = o.toFixed(2);
      el.style.boxShadow = '0 0 ' + (d * 1.4).toFixed(1) + 'px ' + (d * 0.5).toFixed(1) + 'px rgba(255,255,240,' + (o * 0.8).toFixed(2) + ')';
    }
    look(tgt, H.siriusFrac);
    function draw() {
      var st = ST[S.i];
      img.hidden = S.i !== 0; mine.hidden = S.i === 0; if (S.i) look(mine, st.frac);
      r.value = S.i; r.disabled = !!S.ok; r.setAttribute('aria-valuetext', st.label);
      g.querySelector('.nc-ph-big').disabled = !!S.ok || S.i === 0; g.querySelector('.nc-ph-small').disabled = !!S.ok || S.i === M;
      g.querySelector('.nc-ph-read').innerHTML = '🕳️ <b>' + esc(st.label) + '</b>' + (st.say ? '<br><span class="nc-ph-say">' + esc(st.say) + '</span>' : '');
      g.querySelector('.nc-ph-check').hidden = !!S.ok;
      if (S.ok) fb.innerHTML = '✅ ' + esc(H.matchYes);
      g.querySelector('.nc-ph-math').hidden = !S.ok;
      g.querySelector('.nc-ph-ask').hidden = !S.ok;
      if (S.answered) { $$('.nc-ph-o', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!H.opts[+b.dataset.i].ok); }); g.querySelector('.nc-ph-afb').innerHTML = '✅ ' + esc(H.win); }
      g.querySelector('.nc-ph-again').hidden = !S.ok;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    function go(i) { if (S.ok) return; S.i = clamp(i, 0, M); save(); fb.innerHTML = ''; draw(); }
    r.addEventListener('input', function () { go(+r.value); });
    g.querySelector('.nc-ph-big').addEventListener('click', function () { go(S.i - 1); });
    g.querySelector('.nc-ph-small').addEventListener('click', function () { go(S.i + 1); });
    g.querySelector('.nc-ph-check').addEventListener('click', function () {
      if (S.ok) return;
      if (S.i === H.matchIndex) { S.ok = 1; save(); ping(); }
      else { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(S.i < H.matchIndex ? H.tooBright : H.tooDim) + '</span>'; }
      draw();
    });
    $$('.nc-ph-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.answered) return;
        var o = H.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ hole: 1 }); note('🕳️ ' + esc(H.doneNote)); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-ph-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-ph-again').addEventListener('click', function () { S.i = 0; S.ok = 0; S.answered = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-ph-afb').innerHTML = ''; $$('.nc-ph-o', g).forEach(function (b) { b.disabled = false; b.classList.remove('ok'); }); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 1: HUYGENS’S TINY HOLE ---', S.answered ? H.line : '(not finished yet)']; });
    draw();
  }

  /* Part 2: stand on another planet. The Sun drawn to scale in "your sky", with a light meter from NASA's fact sheets */
  function buildPlanets() {
    var V = D.planets; if (!V) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.vp = store.vp || {}; var S = store.vp; S.seen = S.seen || {}; if (!S.k) S.k = V.start;
    var L = V.list, byK = {}; L.forEach(function (p) { byK[p.k] = p; });
    var g = mk('div', 'nc-g nc-vp');
    g.innerHTML = gameHead(V.kicker, V.title) + '<p class="nc-p">' + esc(V.intro) + '</p>' + job(V.job) +
      '<div class="nc-vp-pick" role="group" aria-label="' + esc(V.pickLabel) + '">' + L.map(function (p) { return '<button type="button" class="nc-vp-p" data-k="' + p.k + '" aria-label="' + esc(V.standOn + ' ' + p.name) + '"><img src="' + esc(p.img) + '" alt="" loading="lazy" draggable="false"><b>' + esc(p.name) + '</b></button>'; }).join('') + '</div>' +
      '<div class="nc-vp-view"><div class="nc-vp-sky" role="img"><img class="nc-vp-sun" src="' + esc(V.sunImg) + '" alt="" draggable="false"><span class="nc-vp-where"></span><span class="nc-vp-tag">' + esc(V.modelTag) + '</span></div>' +
        '<div class="nc-vp-side"><div class="nc-vp-k">' + esc(V.sizeLabel) + '</div><div class="nc-vp-size"></div><div class="nc-vp-k">' + esc(V.meterLabel) + '</div><div class="nc-vp-meter" aria-hidden="true"><i></i></div><div class="nc-vp-mt"></div></div></div>' +
      '<div class="nc-vp-count" aria-live="polite"></div>' +
      '<div class="nc-vp-ask" hidden><div class="nc-q">' + esc(V.q) + '</div><div class="nc-opts">' + V.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-vp-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-vp-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-vp-wow" hidden><div class="nc-wow-k">' + esc(V.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(V.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(V.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-vp-again" hidden>' + esc(V.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(V.credit) + '</p>';
    body.appendChild(g);
    var sky = g.querySelector('.nc-vp-sky'), sun = g.querySelector('.nc-vp-sun');
    function ready() { var n = Object.keys(S.seen).length; return n >= V.need && !!S.seen[V.mustSee]; }
    function draw() {
      var p = byK[S.k], w = V.base * p.size;
      sun.style.width = sun.style.height = 'max(4px, ' + (w * 100).toFixed(2) + '%)';
      sun.classList.toggle('dot', w < 0.04);
      sky.setAttribute('aria-label', V.skyAlt.replace('{name}', p.name));
      g.querySelector('.nc-vp-where').textContent = V.whereWord.replace('{name}', p.name);
      g.querySelector('.nc-vp-size').innerHTML = '<b>' + esc(p.sizeText) + '</b><br><span>' + esc(p.distText) + '</span>';
      var pos = clamp((Math.log(p.light) / Math.LN10 + 3.2) / 4.1, 0.03, 1);
      g.querySelector('.nc-vp-meter i').style.width = (pos * 100).toFixed(1) + '%';
      g.querySelector('.nc-vp-mt').innerHTML = '<b>' + esc(p.lightText) + '</b>';
      $$('.nc-vp-p', g).forEach(function (b) { b.classList.toggle('sel', b.dataset.k === S.k); b.classList.toggle('seen', !!S.seen[b.dataset.k]); b.setAttribute('aria-pressed', String(b.dataset.k === S.k)); });
      var n = Object.keys(S.seen).length;
      g.querySelector('.nc-vp-count').innerHTML = ready() ? '✅ ' + esc(V.readySay) : '🪐 ' + esc(V.countSay.replace('{n}', n).replace('{t}', L.length));
      g.querySelector('.nc-vp-ask').hidden = !ready();
      if (S.answered) { $$('.nc-vp-o', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!V.opts[+b.dataset.i].ok); }); g.querySelector('.nc-vp-afb').innerHTML = '✅ ' + esc(V.win); }
      g.querySelector('.nc-vp-wow').hidden = !S.answered;
      g.querySelector('.nc-vp-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    S.seen[S.k] = 1;
    $$('.nc-vp-p', g).forEach(function (b) { b.addEventListener('click', function () { S.k = b.dataset.k; S.seen[S.k] = 1; save(); ping(); draw(); }); });
    $$('.nc-vp-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.answered) return;
        var o = V.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ planets: 1 }); note('🪐 ' + esc(V.doneNote)); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-vp-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-vp-again').addEventListener('click', function () { S.seen = {}; S.k = V.start; S.seen[S.k] = 1; S.answered = 0; save(); g.querySelector('.nc-vp-afb').innerHTML = ''; $$('.nc-vp-o', g).forEach(function (b) { b.disabled = false; b.classList.remove('ok'); }); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 2: THE SUN FROM OTHER PLANETS ---', S.answered ? V.line : '(not finished yet)']; });
    draw();
  }

  /* Part 3: move the Sun away. Slide our Sun out to Sirius's distance over a real night sky; then reveal Sirius's real size and bring it in close */
  function buildMove() {
    var Mv = D.move; if (!Mv) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.mv = store.mv || {}; var S = store.mv; if (S.i == null) S.i = 0; S.seen = S.seen || {};
    var ST = Mv.stops, L = ST.length - 1, C = Mv.cmp;
    var g = mk('div', 'nc-g nc-mv');
    g.innerHTML = gameHead(Mv.kicker, Mv.title) + '<p class="nc-p">' + esc(Mv.intro) + '</p>' + job(Mv.job) +
      '<div class="nc-mv-stage" role="img" aria-label="' + esc(Mv.alt) + '"><img class="nc-mv-sky" src="' + esc(Mv.img) + '" alt="" draggable="false"><div class="nc-mv-glare"></div>' +
        '<img class="nc-mv-sun" src="' + esc(Mv.sunImg) + '" alt="" draggable="false" style="left:' + (Mv.sunAt[0] * 100) + '%;top:' + (Mv.sunAt[1] * 100) + '%"><span class="nc-mv-dot" style="left:' + (Mv.sunAt[0] * 100) + '%;top:' + (Mv.sunAt[1] * 100) + '%"></span>' +
        '<span class="nc-mv-lab nc-mv-sl" style="left:' + (Mv.sunAt[0] * 100) + '%;top:' + (Mv.sunAt[1] * 100) + '%">' + esc(Mv.sunLabel) + '</span><span class="nc-mv-lab nc-mv-sirl" style="left:' + (Mv.siriusAt[0] * 100) + '%;top:' + (Mv.siriusAt[1] * 100) + '%">' + esc(Mv.siriusLabel) + '</span>' +
        '<div class="nc-mv-white" hidden><b>' + esc(Mv.whiteSay) + '</b></div><span class="nc-mv-tag">' + esc(Mv.modelTag) + '</span></div>' +
      '<div class="nc-dm-ctl"><span class="nc-dm-end">☀️ ' + esc(Mv.nearLabel) + '</span><input type="range" class="nc-mv-r" min="0" max="' + L + '" step="1" aria-label="' + esc(Mv.sliderLabel) + '"><span class="nc-dm-end">✨ ' + esc(Mv.farLabel) + '</span></div>' +
      '<div class="nc-yh-read nc-mv-read" aria-live="polite"></div>' +
      '<div class="nc-mv-ask" hidden><div class="nc-q">' + esc(Mv.q) + '</div><div class="nc-opts">' + Mv.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-mv-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-mv-afb" aria-live="polite"></div></div>' +
      '<div class="nc-reveal nc-mv-size" hidden><h5>' + esc(C.title) + '</h5><svg class="nc-mv-cmp" viewBox="0 0 10 5.6" role="img" aria-label="' + esc(C.alt) + '"></svg>' +
        C.lines.map(function (x) { return '<p class="nc-p">' + esc(x) + '</p>'; }).join('') +
        '<button type="button" class="nc-btn nc-mv-bring">' + esc(Mv.bringLabel) + '</button></div>' +
      '<div class="nc-wow nc-mv-wow" hidden><div class="nc-wow-k">' + esc(Mv.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(Mv.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(Mv.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-mv-again" hidden>' + esc(Mv.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Mv.credit) + '</p>';
    body.appendChild(g);
    var stage = g.querySelector('.nc-mv-stage'), sun = g.querySelector('.nc-mv-sun'), dot = g.querySelector('.nc-mv-dot'), r = g.querySelector('.nc-mv-r');
    function cmp() {
      var me = window.NC_SIZE && window.NC_SIZE(), h = '<defs><radialGradient id="ncmvs"><stop offset="0" stop-color="#ffffff"/><stop offset="0.75" stop-color="#e3efff"/><stop offset="1" stop-color="#a9c8ff"/></radialGradient></defs>';
      h += '<image href="' + esc(Mv.sunImg) + '" x="1.4" y="1.95" width="1.2" height="1.2"/>';
      h += '<circle cx="6.6" cy="2.55" r="' + (0.6 * C.sirius).toFixed(3) + '" fill="url(#ncmvs)"/>';
      if (me) h += '<circle cx="6.6" cy="2.55" r="' + Math.min(2.45, 0.6 * me.x).toFixed(3) + '" fill="none" stroke="#e2a23a" stroke-width="0.05" stroke-dasharray="0.16 0.1"/>';
      h += '<text x="2" y="4.75" font-size="0.36" font-weight="800" fill="#0E1C42" text-anchor="middle">' + esc(C.sunWord) + '</text>';
      h += '<text x="6.6" y="4.75" font-size="0.36" font-weight="800" fill="#0E1C42" text-anchor="middle">' + esc(C.sirWord) + '</text>';
      h += '<text x="6.6" y="5.25" font-size="0.28" fill="#5A4D3E" text-anchor="middle">' + esc(me ? C.mineWord.replace('{x}', me.text) : C.noMine) + '</text>';
      g.querySelector('.nc-mv-cmp').innerHTML = h;
    }
    function draw() {
      var st = ST[S.i];
      g.querySelector('.nc-mv-glare').style.opacity = String(S.brought ? 0 : st.glare);
      sun.hidden = !st.w || S.brought; dot.hidden = !!st.w || S.brought;
      if (st.w) sun.style.width = (st.w * 100) + '%';
      else { dot.style.width = dot.style.height = st.dot + 'px'; dot.style.opacity = String(st.o); dot.style.boxShadow = '0 0 ' + (st.dot * 1.6).toFixed(1) + 'px ' + (st.dot * 0.6).toFixed(1) + 'px rgba(255,250,225,' + (st.o * 0.85).toFixed(2) + ')'; }
      stage.classList.toggle('night', st.glare < 0.5);
      g.querySelector('.nc-mv-white').hidden = !S.brought;
      r.value = S.i; r.disabled = !!S.brought; r.setAttribute('aria-valuetext', st.label);
      g.querySelector('.nc-mv-read').innerHTML = '📏 <b>' + esc(st.label) + '</b><br><span class="nc-ph-say">' + esc(st.say) + '</span>';
      var all = Object.keys(S.seen).length > L;
      g.querySelector('.nc-mv-ask').hidden = !all;
      if (S.answered) { $$('.nc-mv-o', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!Mv.opts[+b.dataset.i].ok); }); g.querySelector('.nc-mv-afb').innerHTML = '✅ ' + esc(Mv.win); cmp(); }
      g.querySelector('.nc-mv-size').hidden = !S.answered;
      var bb = g.querySelector('.nc-mv-bring'); bb.textContent = S.brought ? Mv.sendBackLabel : Mv.bringLabel;
      g.querySelector('.nc-mv-wow').hidden = !S.brought;
      g.querySelector('.nc-mv-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.brought);
      refresh();
    }
    function go(i) { if (S.brought) return; S.i = clamp(i, 0, L); S.seen[S.i] = 1; save(); draw(); }
    S.seen[S.i] = 1;
    r.addEventListener('input', function () { go(+r.value); });
    r.addEventListener('change', function () { ping(); });
    $$('.nc-mv-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.answered) return;
        var o = Mv.opts[+b.dataset.i];
        if (o.ok) {
          S.answered = 1; save(); ping();
          try { store.size = store.size || {}; store.size.revealed = 1; save(); document.dispatchEvent(new Event('nc:size')); } catch (e) {}
        } else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-mv-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-mv-bring').addEventListener('click', function () {
      S.brought = S.brought ? 0 : 1; save();
      if (S.brought) { ping(); if (Snd.isOn && Snd.isOn()) Snd.chime(); bind({ move: 1 }); note('✨ ' + esc(Mv.doneNote)); }
      draw();
    });
    g.querySelector('.nc-mv-again').addEventListener('click', function () { S.i = 0; S.seen = { 0: 1 }; S.answered = 0; S.brought = 0; save(); g.querySelector('.nc-mv-afb').innerHTML = ''; $$('.nc-mv-o', g).forEach(function (b) { b.disabled = false; b.classList.remove('ok'); }); draw(); });
    document.addEventListener('nc:size', function () { if (S.answered) cmp(); });
    EXTRA_LINES.push(function () { return ['--- PART 3: OUR SUN, MOVED AWAY ---', S.brought ? Mv.line : '(not finished yet)']; });
    draw();
  }

  /* Part 4: count the squares. The same light spreads over 1, 4, then 9 squares (a model); then prediction vs evidence and Huygens's twist */
  function buildSquares() {
    var Q = D.squares; if (!Q) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    store.sq = store.sq || {}; var S = store.sq; S.n = S.n || {}; if (!S.d) S.d = 1;
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(Q.icon) + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(Q.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(Q.cardIntro) + '</p><div class="nc-g nc-sq"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-sq');
    g.innerHTML = gameHead(Q.kicker, Q.title) + '<p class="nc-p">' + esc(Q.intro) + '</p>' + job(Q.job) +
      '<div class="nc-sq-rig"><svg class="nc-sq-side" viewBox="0 0 600 230" role="img" aria-label="' + esc(Q.sideAlt) + '"></svg><span class="nc-sq-tag">' + esc(Q.modelTag) + '</span></div>' +
      '<div class="nc-sq-steps" role="group" aria-label="' + esc(Q.moveLabel) + '">' + [1, 2, 3].map(function (d) { return '<button type="button" class="nc-opt nc-sq-d" data-d="' + d + '">' + esc(Q.stepWords[d - 1]) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-sq-face"><div class="nc-vp-k">' + esc(Q.faceLabel) + '</div><svg class="nc-sq-card" viewBox="0 0 3 3" role="img"></svg></div>' +
      '<div class="nc-sq-count"><div class="nc-q nc-sq-cq"></div><div class="nc-sq-nums">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (n) { return '<button type="button" class="nc-opt nc-sq-n" data-n="' + n + '">' + n + '</button>'; }).join('') + '</div><div class="nc-fb nc-sq-fb" aria-live="polite"></div></div>' +
      '<div class="nc-sq-table"></div>' +
      '<div class="nc-sq-ask" hidden><div class="nc-q">' + esc(Q.q) + '</div><div class="nc-opts">' + Q.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-sq-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-sq-afb" aria-live="polite"></div></div>' +
      '<div class="nc-reveal nc-sq-reveal" hidden><h5>' + esc(Q.reveal.title) + '</h5><div class="nc-mt-rows nc-sq-rows"></div></div>' +
      '<div class="nc-wow nc-sq-twist" hidden><div class="nc-wow-k">' + esc(Q.twist.k) + '</div><blockquote class="nc-wow-q">' + esc(Q.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(Q.twist.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-sq-again" hidden>' + esc(Q.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Q.credit) + '</p>';
    var side = g.querySelector('.nc-sq-side'), face = g.querySelector('.nc-sq-card'), fb = g.querySelector('.nc-sq-fb');
    var SRC = 66, LENS = 104, STEP = 150, U = 22, CY = 118, LH = U * (LENS - SRC) / STEP;
    function counted() { return S.n[2] === 4 && S.n[3] === 9; }
    function drawSide() {
      var d = S.d, cx = SRC + STEP * d, h = '<defs><linearGradient id="ncsqb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d6b84"/><stop offset="0.45" stop-color="#2c3648"/><stop offset="1" stop-color="#151b26"/></linearGradient><linearGradient id="ncsql" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff6c8" stop-opacity="0.85"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0.25"/></linearGradient></defs>';
      h += '<rect x="0" y="0" width="600" height="230" rx="12" fill="#1b2230"/>';
      h += '<polygon points="' + LENS + ',' + (CY - LH / 2) + ' ' + cx + ',' + (CY - U * d / 2) + ' ' + cx + ',' + (CY + U * d / 2) + ' ' + LENS + ',' + (CY + LH / 2) + '" fill="url(#ncsql)"/>';
      for (var k = 1; k <= 3; k++) { var x = SRC + STEP * k; h += '<line x1="' + x + '" y1="198" x2="' + x + '" y2="210" stroke="#8b98b0" stroke-width="2"/><text x="' + x + '" y="224" font-size="12" font-weight="800" fill="#c9d3ea" text-anchor="middle">' + esc(Q.stepWords[k - 1]) + '</text>'; }
      h += '<line x1="' + SRC + '" y1="204" x2="' + (SRC + STEP * 3) + '" y2="204" stroke="#8b98b0" stroke-width="2"/>';
      h += '<rect x="18" y="' + (CY - 15) + '" width="70" height="30" rx="7" fill="url(#ncsqb)" stroke="#0b0f16" stroke-width="1.5"/><rect x="84" y="' + (CY - 20) + '" width="22" height="40" rx="5" fill="url(#ncsqb)" stroke="#0b0f16" stroke-width="1.5"/><rect x="100" y="' + (CY - 14) + '" width="6" height="28" rx="2" fill="#fff6c8"/><rect x="40" y="' + (CY - 19) + '" width="14" height="5" rx="2" fill="#7fe0a8"/>';
      h += '<g class="nc-sq-cardg" style="cursor:grab"><rect x="' + (cx - 6) + '" y="' + (CY - U * 1.5 - 8) + '" width="12" height="' + (U * 3 + 16) + '" rx="3" fill="#f4efe6" stroke="#b9ab97" stroke-width="1.5"/><rect x="' + (cx - 6) + '" y="' + (CY - U * d / 2) + '" width="12" height="' + (U * d) + '" fill="#fff6c8"/></g>';
      h += '<text x="' + cx + '" y="' + (CY - U * 1.5 - 16) + '" font-size="12" font-weight="800" fill="#ffd36b" text-anchor="middle">' + esc(Q.cardWord) + '</text>';
      side.innerHTML = h;
    }
    function drawFace() {
      var d = S.d, off = (1.5 - d / 2) % 1, h = '<rect x="0" y="0" width="3" height="3" fill="#f4efe6"/>';
      var s = 1.5 - d / 2;
      h += '<rect x="' + s + '" y="' + s + '" width="' + d + '" height="' + d + '" fill="#ffe98a"/>';
      for (var k = 0; k <= 4; k++) { var v = off + k - 1; if (v >= 0 && v <= 3) h += '<line x1="' + v + '" y1="0" x2="' + v + '" y2="3" stroke="#b9ab97" stroke-width="0.025"/><line x1="0" y1="' + v + '" x2="3" y2="' + v + '" stroke="#b9ab97" stroke-width="0.025"/>'; }
      h += '<rect x="' + s + '" y="' + s + '" width="' + d + '" height="' + d + '" fill="none" stroke="#e2a23a" stroke-width="0.04"/>';
      face.innerHTML = h;
      face.setAttribute('aria-label', Q.faceAlt.replace('{d}', d));
    }
    function draw() {
      drawSide(); drawFace();
      $$('.nc-sq-d', g).forEach(function (b) { b.classList.toggle('sel', +b.dataset.d === S.d); });
      var need = S.d > 1 && S.n[S.d] == null;
      g.querySelector('.nc-sq-cq').textContent = S.d === 1 ? Q.oneSay : (S.n[S.d] != null ? Q.gotSay.replace('{d}', S.d).replace('{n}', S.n[S.d]) : Q.countQ.replace('{d}', S.d));
      g.querySelector('.nc-sq-nums').hidden = !need;
      g.querySelector('.nc-sq-table').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span>' + esc(Q.colDist) + '</span><span>' + esc(Q.colSq) + '</span><span>' + esc(Q.colEach) + '</span></div>' +
        [1, 2, 3].map(function (d) { var n = d === 1 ? 1 : S.n[d]; return '<div class="nc-mt-r"><b>' + esc(Q.stepWords[d - 1]) + '</b><span>' + (n != null ? n : '?') + '</span><span>' + esc(n != null ? Q.each[d - 1] : '?') + '</span></div>'; }).join('');
      g.querySelector('.nc-sq-ask').hidden = !counted();
      if (S.answered) { $$('.nc-sq-o', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!Q.opts[+b.dataset.i].ok); }); g.querySelector('.nc-sq-afb').innerHTML = '✅ ' + esc(Q.win); buildReveal(); }
      g.querySelector('.nc-sq-reveal').hidden = !S.answered; g.querySelector('.nc-sq-twist').hidden = !S.answered;
      g.querySelector('.nc-sq-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    function buildReveal() {
      var me = window.NC_SIZE && window.NC_SIZE(), R = Q.reveal, v = '';
      if (me) v = Math.abs(me.x - R.truth) <= R.close ? R.closeSay : (me.x < R.truth ? R.smallSay : R.bigSay);
      g.querySelector('.nc-sq-rows').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span></span><span>' + esc(R.colPred) + '</span><span>' + esc(R.colData) + '</span></div>' +
        R.rows.map(function (row, i) { return '<div class="nc-mt-r"><b>' + esc(row.label) + '</b><span>' + esc(i === 0 ? (me ? R.mine.replace('{x}', me.text) : R.notSaved) : row.pred) + '</span><span class="nc-mt-ev">' + esc(row.data) + '</span></div>'; }).join('') +
        (v ? '<p class="nc-p" style="margin-top:8px">' + esc(v) + '</p>' : '');
    }
    function setD(d) { S.d = clamp(d, 1, 3); save(); fb.innerHTML = ''; draw(); }
    $$('.nc-sq-d', g).forEach(function (b) { b.addEventListener('click', function () { setD(+b.dataset.d); ping(); }); });
    var dragging = false;
    side.addEventListener('pointerdown', function (e) { if (!e.target.closest || !e.target.closest('.nc-sq-cardg')) return; e.preventDefault(); dragging = true; try { side.setPointerCapture(e.pointerId); } catch (x) {} });
    side.addEventListener('pointermove', function (e) { if (!dragging) return; var b = side.getBoundingClientRect(), x = (e.clientX - b.left) * 600 / b.width; var d = clamp(Math.round((x - SRC) / STEP), 1, 3); if (d !== S.d) setD(d); });
    function up() { if (dragging) { dragging = false; ping(); } }
    side.addEventListener('pointerup', up); side.addEventListener('pointercancel', up);
    $$('.nc-sq-n', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var n = +b.dataset.n, want = S.d * S.d;
        if (n === want) { S.n[S.d] = n; save(); ping(); fb.innerHTML = '✅ ' + esc(Q.countYes.replace('{n}', n).replace('{d}', S.d)); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(Q.countHint) + '</span>'; }
        draw();
      });
    });
    $$('.nc-sq-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.answered) return;
        var o = Q.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); if (Snd.isOn && Snd.isOn()) Snd.chime(); bind({ squares: 1 }); note('🔦 ' + esc(Q.doneNote)); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-sq-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-sq-again').addEventListener('click', function () { S.n = {}; S.d = 1; S.answered = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-sq-afb').innerHTML = ''; $$('.nc-sq-o', g).forEach(function (b) { b.disabled = false; b.classList.remove('ok'); }); draw(); });
    document.addEventListener('nc:size', function () { if (S.answered) buildReveal(); });
    EXTRA_LINES.push(function () { return ['--- PART 4: COUNT THE SQUARES ---', S.answered ? Q.line : '(not finished yet)']; });
    draw();
  }

  /* ───────────── 25.02 (Huygens, 1698: the street lamps; brightness depends on distance AND light given off) ───────────── */

  // the close/bright chart shared by the Warm-Up and Part 4: 6 columns (farthest → closest) × 6 rows (dimmest → brightest)
  function pgRender(box, P, pos, showReal, opts) {
    opts = opts || {};
    var byK = {}; P.stars.forEach(function (s) { byK[s.k] = s; });
    var h = '<div class="nc-pg-axis-y"><span>' + esc(P.yBright) + '</span><b>' + esc(P.yLabel) + '</b><span>' + esc(P.yDim) + '</span></div><div class="nc-pg-plot"><div class="nc-pg-gw"><div class="nc-pg-grid">';
    for (var r = 5; r >= 0; r--) for (var c = 0; c < 6; c++) {
      var here = Object.keys(pos || {}).filter(function (k) { return pos[k] && pos[k][0] === c && pos[k][1] === r; });
      var real = showReal ? Object.keys(P.real).filter(function (k) { return P.real[k][0] === c && P.real[k][1] === r; }) : [];
      h += '<' + (opts.buttons ? 'button type="button"' : 'div') + ' class="nc-pg-cell' + (c === r ? ' diag' : '') + (opts.sel ? ' live' : '') + '" data-c="' + c + '" data-r="' + r + '"' + (opts.buttons ? ' aria-label="' + esc(P.cellLabel.replace('{c}', 6 - c).replace('{r}', 6 - r)) + '"' : '') + '>' +
        here.map(function (k) { return '<span class="nc-pg-chip nc-pg-in' + (opts.sel === k ? ' sel' : '') + '" data-k="' + k + '"><img src="' + esc(byK[k].img) + '" alt="" draggable="false"><i>' + esc(byK[k].short) + '</i></span>'; }).join('') +
        real.map(function (k) { return '<span class="nc-pg-real" title="' + esc(byK[k].name) + '">' + esc(byK[k].short) + '</span>'; }).join('') +
        '</' + (opts.buttons ? 'button' : 'div') + '>';
    }
    h += '</div>' + (showReal ? '<svg class="nc-pg-line" viewBox="0 0 6 6" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="6" x2="6" y2="0" stroke="#2f7d4a" stroke-width="0.05" stroke-dasharray="0.16 0.12"/></svg>' : '') + '</div>' +
      '<div class="nc-pg-axis-x"><span>' + esc(P.xFar) + '</span><b>' + esc(P.xLabel) + '</b><span>' + esc(P.xNear) + '</span></div></div>';
    box.innerHTML = h;
  }

  /* Warm-Up: plot your guess. Place six real star chips on a close/bright chart */
  function buildPlot() {
    var P = D.plot; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.plot = store.plot || {}; var S = store.plot; S.pos = S.pos || {};
    var sel = null;
    var g = mk('div', 'nc-g nc-pg');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-pg-tray" role="group" aria-label="' + esc(P.trayLabel) + '"></div>' +
      '<div class="nc-pg-now" aria-live="polite"></div>' +
      '<div class="nc-pg-box"></div>' +
      '<div class="nc-pg-key" hidden>' + esc(P.keyLine) + '</div>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>' +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-pg-save">' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-pg-edit" hidden>' + esc(P.editLabel) + '</button><div class="nc-fb nc-pg-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = P.placeholder || '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    var tray = g.querySelector('.nc-pg-tray'), box = g.querySelector('.nc-pg-box'), now = g.querySelector('.nc-pg-now');
    function placed() { return P.stars.filter(function (s) { return S.pos[s.k]; }).length; }
    function line() { return P.stars.map(function (s) { var p = S.pos[s.k]; return p ? s.name + ': closeness ' + (6 - p[0]) + ', brightness ' + (6 - p[1]) : s.name + ': not placed'; }).join('; '); }
    window.NC_PLOT = function () { return S.saved ? S.pos : null; };
    PRED_LINE = function () { return ['--- WARM-UP: PLOT YOUR GUESS (1 = closest / brightest) ---', S.saved ? line() + '.' : '(not saved yet)']; };
    function draw() {
      var saved = !!S.saved;
      tray.innerHTML = P.stars.filter(function (s) { return !S.pos[s.k]; }).map(function (s) { return '<button type="button" class="nc-pg-chip' + (sel === s.k ? ' sel' : '') + '" data-k="' + s.k + '"><img src="' + esc(s.img) + '" alt="" draggable="false"><i>' + esc(s.name) + '</i></button>'; }).join('') || '<span class="nc-pg-done">' + esc(P.trayDone) + '</span>';
      pgRender(box, P, S.pos, !!S.revealed, { buttons: !saved, sel: saved ? null : (sel || '') });
      now.innerHTML = saved ? '' : (sel ? '👉 ' + esc(P.placeSay.replace('{name}', P.stars.filter(function (s) { return s.k === sel; })[0].name)) : '👆 ' + esc(P.pickSay));
      g.querySelector('.nc-pg-key').hidden = !S.revealed;
      var sv = g.querySelector('.nc-pg-save'); sv.hidden = saved; sv.disabled = placed() < P.stars.length;
      g.querySelector('.nc-pg-edit').hidden = !saved || !!S.revealed;
      g.querySelector('.nc-pg-sfb').innerHTML = saved ? '✅ ' + esc(S.revealed ? P.lockedNote : P.saved) : (placed() < P.stars.length ? esc(P.needAll.replace('{n}', placed())) : '');
      g.classList.toggle('nc-done', saved);
      if (!saved) {
        $$('.nc-pg-chip', g).forEach(function (ch) {
          ncDrag(ch, '.nc-pg-cell', function (cell) { place(ch.dataset.k, +cell.dataset.c, +cell.dataset.r); });
          ch.addEventListener('click', function (e) { if (ch.dataset.dragged) return; e.stopPropagation(); sel = sel === ch.dataset.k ? null : ch.dataset.k; draw(); });
        });
        $$('.nc-pg-cell', g).forEach(function (cell) { cell.addEventListener('click', function () { if (sel) place(sel, +cell.dataset.c, +cell.dataset.r); }); });
      }
      refresh();
    }
    function place(k, c, r) {
      if (S.saved) return;
      Object.keys(S.pos).forEach(function (o) { if (o !== k && S.pos[o] && S.pos[o][0] === c && S.pos[o][1] === r) delete S.pos[o]; });
      S.pos[k] = [c, r]; sel = null; save(); ping(); draw();
    }
    g.querySelector('.nc-pg-save').addEventListener('click', function () { if (placed() < P.stars.length) return; S.saved = 1; save(); ping(); bind({ plot: S.pos }); note('📍 ' + esc(P.savedNote)); draw(); });
    g.querySelector('.nc-pg-edit').addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:plot', function () { S.revealed = 1; save(); draw(); });
    draw();
  }

  /* Part 1: walk down the lamps. Tap the real lamps on a street photo; a model light meter fills a table; then predict lamp 20 */
  function buildLamps() {
    var Lm = D.lamps; if (!Lm) return;
    var host = $('.nc-src'); if (!host) throw new Error('source missing');
    store.lamps = store.lamps || {}; var S = store.lamps; S.read = S.read || {};
    var g = mk('div', 'nc-g nc-lw');
    g.innerHTML = gameHead(Lm.kicker, Lm.title) + '<p class="nc-p">' + esc(Lm.intro) + '</p>' + job(Lm.job) +
      '<div class="nc-lw-grid"><div class="nc-lw-photo"><img src="' + esc(Lm.img) + '" alt="' + esc(Lm.alt) + '" draggable="false">' +
        '<svg class="nc-lw-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + Lm.lamps.map(function (l) { var lx = l.lx == null ? l.x : l.lx, ly = l.ly == null ? l.y : l.ly; return '<line x1="' + l.x * 100 + '" y1="' + l.y * 100 + '" x2="' + lx * 100 + '" y2="' + ly * 100 + '"/>'; }).join('') + '</svg>' +
        Lm.lamps.map(function (l) { return '<span class="nc-lw-dot" style="left:' + (l.x * 100) + '%;top:' + (l.y * 100) + '%"></span>'; }).join('') +
        Lm.lamps.map(function (l, i) { var lx = l.lx == null ? l.x : l.lx, ly = l.ly == null ? l.y : l.ly; return '<button type="button" class="nc-lw-l" data-i="' + i + '" style="left:' + (lx * 100) + '%;top:' + (ly * 100) + '%" aria-label="' + esc(Lm.lampWord + ' ' + l.n) + '"><b>' + l.n + '</b></button>'; }).join('') +
        '<span class="nc-lw-tag">' + esc(Lm.modelTag) + '</span></div>' +
        '<div class="nc-lw-side"><div class="nc-vp-k">' + esc(Lm.meterLabel) + '</div><div class="nc-lw-meter"><div class="nc-lw-num">–</div><div class="nc-vp-meter" aria-hidden="true"><i></i></div><div class="nc-lw-which"></div></div><div class="nc-lw-table"></div></div></div>' +
      '<div class="nc-lw-ask" hidden><div class="nc-q">' + esc(Lm.q) + '</div><div class="nc-opts">' + Lm.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-lw-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-lw-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-lw-again" hidden>' + esc(Lm.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Lm.credit) + '</p>';
    after(host, g);
    function val(l) { return Lm.full / (l.d * l.d); }
    function fmt(v) { return v >= 10 ? String(Math.round(v)) : String(Math.round(v * 100) / 100); }
    function draw() {
      var all = Lm.lamps.every(function (l, i) { return S.read[i]; });
      $$('.nc-lw-l', g).forEach(function (b) { var i = +b.dataset.i; b.classList.toggle('read', !!S.read[i]); b.classList.toggle('now', S.now === i); });
      if (S.now != null) { var l = Lm.lamps[S.now], v = val(l); g.querySelector('.nc-lw-num').textContent = fmt(v); g.querySelector('.nc-lw-which').textContent = Lm.readSay.replace('{n}', l.n).replace('{d}', l.d); g.querySelector('.nc-lw-side .nc-vp-meter i').style.width = clamp((Math.log(v) / Math.LN10 + 1) / 3, 0.03, 1) * 100 + '%'; }
      g.querySelector('.nc-lw-table').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span>' + esc(Lm.colLamp) + '</span><span>' + esc(Lm.colDist) + '</span><span>' + esc(Lm.colRead) + '</span></div>' +
        Lm.lamps.map(function (l, i) { return '<div class="nc-mt-r"><b>' + esc(Lm.lampWord + ' ' + l.n) + '</b><span>' + l.d + '</span><span>' + (S.read[i] ? fmt(val(l)) : '?') + '</span></div>'; }).join('') +
        '<div class="nc-mt-r"><b>' + esc(Lm.lampWord + ' ' + Lm.far.n) + '</b><span>' + Lm.far.d + '</span><span>' + (S.answered ? esc(Lm.far.read) : '?') + '</span></div>';
      g.querySelector('.nc-lw-ask').hidden = !all;
      if (S.answered) { $$('.nc-lw-o', g).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', !!Lm.opts[+b.dataset.i].ok); }); g.querySelector('.nc-lw-afb').innerHTML = '✅ ' + esc(Lm.win); }
      g.querySelector('.nc-lw-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    $$('.nc-lw-l', g).forEach(function (b) { b.addEventListener('click', function () { var i = +b.dataset.i; S.read[i] = 1; S.now = i; save(); ping(); draw(); }); });
    $$('.nc-lw-o', g).forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.answered) return;
        var o = Lm.opts[+b.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ lamps: 1 }); note('💡 ' + esc(Lm.doneNote)); }
        else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); g.querySelector('.nc-lw-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-lw-again').addEventListener('click', function () { S.read = {}; S.now = null; S.answered = 0; save(); g.querySelector('.nc-lw-afb').innerHTML = ''; g.querySelector('.nc-lw-num').textContent = '–'; g.querySelector('.nc-lw-which').textContent = ''; $$('.nc-lw-o', g).forEach(function (b) { b.disabled = false; b.classList.remove('ok'); }); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 1: WALK DOWN THE LAMPS ---', S.answered ? Lm.line : '(not finished yet)']; });
    draw();
  }

  /* Part 2: copy a star with two dials. Light given off × distance; find two different stars that look the same */
  function buildDials() {
    var T = D.dials; if (!T) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.dials = store.dials || {}; var S = store.dials; if (!S.p) S.p = T.startP; if (!S.d) S.d = T.startD; S.found = S.found || [];
    var g = mk('div', 'nc-g nc-td');
    g.innerHTML = gameHead(T.kicker, T.title) + '<p class="nc-p">' + esc(T.intro) + '</p>' + job(T.job) +
      '<div class="nc-ph-grid"><figure class="nc-ph-box"><div class="nc-ph-sky"><span class="nc-ph-glow nc-td-mine"></span></div><figcaption>' + esc(T.mineCap) + '</figcaption></figure>' +
        '<figure class="nc-ph-box"><div class="nc-ph-sky"><span class="nc-ph-glow nc-td-target"></span></div><figcaption>' + esc(T.targetCap) + '</figcaption></figure></div>' +
      '<p class="nc-ph-tag">' + esc(T.modelTag) + '</p>' +
      '<div class="nc-dm-ctl"><span class="nc-dm-end">💡 ' + esc(T.pLabel) + '</span><input type="range" class="nc-td-p" min="1" max="' + T.maxP + '" step="1" aria-label="' + esc(T.pLabel) + '"><span class="nc-dm-end nc-td-pv"></span></div>' +
      '<div class="nc-dm-ctl"><span class="nc-dm-end">📏 ' + esc(T.dLabel) + '</span><input type="range" class="nc-td-d" min="1" max="' + T.maxD + '" step="1" aria-label="' + esc(T.dLabel) + '"><span class="nc-dm-end nc-td-dv"></span></div>' +
      '<div class="nc-yh-read nc-td-read" aria-live="polite"></div>' +
      '<button type="button" class="nc-btn nc-td-check">' + esc(T.checkLabel) + '</button><div class="nc-fb nc-td-fb" aria-live="polite"></div>' +
      '<ul class="nc-td-found"></ul>' +
      '<div class="nc-td-ask" hidden><div class="nc-q">' + esc(T.q) + '</div><div class="nc-opts">' + T.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-td-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-td-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-td-again" hidden>' + esc(T.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(T.credit) + '</p>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-td-fb');
    function look(el, b) { // b = brightness as the meter shows it; drawn on a log scale (a model)
      var x = Math.log(b) / Math.LN10, d = clamp(10 + 7 * x, 3, 40), o = clamp(0.55 + 0.18 * x, 0.2, 1);
      el.style.width = el.style.height = d.toFixed(1) + 'px'; el.style.opacity = o.toFixed(2);
      el.style.boxShadow = '0 0 ' + (d * 1.4).toFixed(1) + 'px ' + (d * 0.5).toFixed(1) + 'px rgba(255,255,240,' + (o * 0.8).toFixed(2) + ')';
    }
    look(g.querySelector('.nc-td-target'), T.target);
    function b() { return S.p / (S.d * S.d); }
    function fmt(v) { return v >= 10 ? String(Math.round(v * 10) / 10) : String(Math.round(v * 100) / 100); }
    function draw() {
      g.querySelector('.nc-td-p').value = S.p; g.querySelector('.nc-td-d').value = S.d;
      g.querySelector('.nc-td-pv').textContent = T.pUnit.replace('{v}', S.p); g.querySelector('.nc-td-dv').textContent = S.d === 1 && T.dUnitOne ? T.dUnitOne : T.dUnit.replace('{v}', S.d);
      look(g.querySelector('.nc-td-mine'), b());
      g.querySelector('.nc-td-read').innerHTML = '✨ ' + esc(T.readSay.replace('{b}', fmt(b())).replace('{t}', fmt(T.target)));
      g.querySelector('.nc-td-found').innerHTML = S.found.map(function (f, i) { return '<li>✅ ' + esc(T.foundLine.replace('{i}', i + 1).replace('{p}', f[0]).replace('{d}', f[1])) + '</li>'; }).join('');
      var done = S.found.length >= T.need;
      g.querySelector('.nc-td-check').hidden = done;
      g.querySelector('.nc-td-ask').hidden = !done;
      if (S.answered) { $$('.nc-td-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!T.opts[+x.dataset.i].ok); }); g.querySelector('.nc-td-afb').innerHTML = '✅ ' + esc(T.win); }
      g.querySelector('.nc-td-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    g.querySelector('.nc-td-p').addEventListener('input', function (e) { S.p = +e.target.value; save(); fb.innerHTML = ''; draw(); });
    g.querySelector('.nc-td-d').addEventListener('input', function (e) { S.d = +e.target.value; save(); fb.innerHTML = ''; draw(); });
    g.querySelector('.nc-td-check').addEventListener('click', function () {
      var v = b();
      if (Math.abs(v - T.target) > 1e-9) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(v > T.target ? T.tooBright : T.tooDim) + '</span>'; return; }
      if (S.found.some(function (f) { return f[1] === S.d; })) { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(T.sameAgain) + '</span>'; return; }
      S.found.push([S.p, S.d]); save(); ping(); fb.innerHTML = '✅ ' + esc(S.found.length >= T.need ? T.bothYes : T.oneYes); draw();
    });
    $$('.nc-td-o', g).forEach(function (x) {
      x.addEventListener('click', function () {
        if (S.answered) return;
        var o = T.opts[+x.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ dials: S.found }); note('🎛️ ' + esc(T.doneNote)); }
        else { ping(true); x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); g.querySelector('.nc-td-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-td-again').addEventListener('click', function () { S.found = []; S.answered = 0; S.p = T.startP; S.d = T.startD; save(); fb.innerHTML = ''; g.querySelector('.nc-td-afb').innerHTML = ''; $$('.nc-td-o', g).forEach(function (x) { x.disabled = false; x.classList.remove('ok'); }); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 2: COPY A STAR WITH TWO DIALS ---', S.answered ? T.line.replace('{list}', S.found.map(function (f) { return f[0] + ' Suns at ' + f[1] + ' steps'; }).join(' and ')) : '(not finished yet)']; });
    draw();
  }

  /* Part 3: power cards. Flip six real star cards to see the light each gives off, then sort them into a 2×2 grid */
  function buildPower() {
    var W = D.power; if (!W) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.power = store.power || {}; var S = store.power; S.flip = S.flip || {}; S.box = S.box || {};
    var sel = null, byK = {}; W.cards.forEach(function (c) { byK[c.k] = c; });
    var g = mk('div', 'nc-g nc-pw');
    g.innerHTML = gameHead(W.kicker, W.title) + '<p class="nc-p">' + esc(W.intro) + '</p>' + job(W.job) +
      '<div class="nc-pw-cards"></div>' +
      '<div class="nc-pw-now" aria-live="polite"></div>' +
      '<div class="nc-pw-board"><div class="nc-pw-corner"></div><div class="nc-pw-h">' + esc(W.weakLabel) + '</div><div class="nc-pw-h">' + esc(W.powLabel) + '</div>' +
        '<div class="nc-pw-h side">' + esc(W.closeLabel) + '</div><div class="nc-pw-box" data-b="cw"></div><div class="nc-pw-box" data-b="cp"></div>' +
        '<div class="nc-pw-h side">' + esc(W.farLabel) + '</div><div class="nc-pw-box" data-b="fw"></div><div class="nc-pw-box" data-b="fp"></div></div>' +
      '<div class="nc-fb nc-pw-fb" aria-live="polite"></div>' +
      '<div class="nc-pw-ask" hidden><div class="nc-q">' + esc(W.q) + '</div><div class="nc-opts">' + W.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-pw-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-pw-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-pw-wow" hidden><div class="nc-wow-k">' + esc(W.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(W.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(W.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-pw-again" hidden>' + esc(W.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(W.credit) + '</p>';
    body.appendChild(g);
    var fb = g.querySelector('.nc-pw-fb');
    function allFlipped() { return W.cards.every(function (c) { return S.flip[c.k]; }); }
    function allBoxed() { return W.cards.every(function (c) { return S.box[c.k]; }); }
    function cardHTML(c, inBox) {
      var f = !!S.flip[c.k];
      return '<button type="button" class="nc-pw-card' + (f ? ' flipped' : '') + (sel === c.k ? ' sel' : '') + (inBox ? ' small' : '') + '" data-k="' + c.k + '" aria-label="' + esc(c.name) + '"><img src="' + esc(c.img) + '" alt="" draggable="false"><b>' + esc(c.name) + '</b>' +
        (inBox ? '' : (f ? '<span class="nc-pw-back">💡 ' + esc(c.light) + '<br>📏 ' + esc(c.dist) + '</span>' : '<span class="nc-pw-front">' + esc(W.tapFlip) + '</span>')) + '</button>';
    }
    function draw() {
      g.querySelector('.nc-pw-cards').innerHTML = W.cards.filter(function (c) { return !S.box[c.k]; }).map(function (c) { return cardHTML(c, false); }).join('') || '<span class="nc-pg-done">' + esc(W.allSorted) + '</span>';
      $$('.nc-pw-box', g).forEach(function (bx) { bx.innerHTML = W.cards.filter(function (c) { return S.box[c.k] === bx.dataset.b; }).map(function (c) { return cardHTML(c, true); }).join(''); bx.classList.toggle('live', !!sel); });
      g.querySelector('.nc-pw-now').innerHTML = allBoxed() ? '' : (!allFlipped() ? '👆 ' + esc(W.flipSay) : (sel ? '👉 ' + esc(W.placeSay.replace('{name}', byK[sel].name)) : '👆 ' + esc(W.pickSay)));
      g.querySelector('.nc-pw-ask').hidden = !allBoxed();
      if (S.answered) { $$('.nc-pw-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!W.opts[+x.dataset.i].ok); }); g.querySelector('.nc-pw-afb').innerHTML = '✅ ' + esc(W.win); }
      g.querySelector('.nc-pw-wow').hidden = !S.answered;
      g.querySelector('.nc-pw-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      $$('.nc-pw-cards .nc-pw-card', g).forEach(function (cd) {
        if (allFlipped()) ncDrag(cd, '.nc-pw-box', function (bx) { drop(cd.dataset.k, bx.dataset.b); });
        cd.addEventListener('click', function () {
          if (cd.dataset.dragged) return;
          var k = cd.dataset.k;
          if (!S.flip[k]) { S.flip[k] = 1; save(); ping(); sel = null; return draw(); }
          if (!allFlipped()) return;
          sel = sel === k ? null : k; draw();
        });
      });
      $$('.nc-pw-box', g).forEach(function (bx) { bx.addEventListener('click', function () { if (sel) drop(sel, bx.dataset.b); }); });
      refresh();
    }
    function drop(k, b) {
      if (!allFlipped() || S.box[k]) return;
      var c = byK[k];
      if (c.box === b) { S.box[k] = b; save(); ping(); fb.innerHTML = '✅ ' + esc(c.yes); }
      else { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc((c.box[0] !== b[0] ? W.hints.dist : W.hints.light).replace('{name}', c.name)) + '</span>'; }
      sel = null; draw();
    }
    $$('.nc-pw-o', g).forEach(function (x) {
      x.addEventListener('click', function () {
        if (S.answered) return;
        var o = W.opts[+x.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ power: 1 }); note('🃏 ' + esc(W.doneNote)); }
        else { ping(true); x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); g.querySelector('.nc-pw-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-pw-again').addEventListener('click', function () { S.flip = {}; S.box = {}; S.answered = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-pw-afb').innerHTML = ''; $$('.nc-pw-o', g).forEach(function (x) { x.disabled = false; x.classList.remove('ok'); }); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 3: POWER CARDS ---', S.answered ? W.line : '(not finished yet)']; });
    draw();
  }

  /* Part 4: the star data table. Sort the columns, find the two rule-breakers, then prediction vs evidence on the chart */
  function buildStarTable() {
    var Q = D.startable; if (!Q) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    store.sd = store.sd || {}; var S = store.sd; S.sorted = S.sorted || {}; S.found = S.found || {};
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(Q.icon) + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(Q.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(Q.cardIntro) + '</p><div class="nc-g nc-sd"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-sd'), C = Q.cols;
    g.innerHTML = gameHead(Q.kicker, Q.title) + '<p class="nc-p">' + esc(Q.intro) + '</p>' + job(Q.job) +
      '<div class="nc-sd-wrap"><table class="nc-sd-t"><caption>' + esc(Q.caption) + '</caption><thead><tr>' + C.map(function (c) { return '<th scope="col">' + (c.sort ? '<button type="button" class="nc-sd-h" data-k="' + c.k + '">' + esc(c.label) + ' <i>⇅</i></button>' : esc(c.label)) + '</th>'; }).join('') + '</tr></thead><tbody></tbody></table></div>' +
      '<div class="nc-sd-orders"></div>' +
      '<div class="nc-sd-finds" hidden>' + Q.finds.map(function (f, i) { return '<div class="nc-sd-f" data-i="' + i + '"><div class="nc-q">' + esc(f.q) + '</div><div class="nc-sd-pick">' + Q.rows.map(function (r) { return '<button type="button" class="nc-opt nc-sd-s" data-k="' + r.k + '">' + esc(r.name) + '</button>'; }).join('') + '</div><div class="nc-fb nc-sd-ffb" aria-live="polite"></div></div>'; }).join('') + '</div>' +
      '<div class="nc-sd-ask" hidden><div class="nc-q">' + esc(Q.q) + '</div><div class="nc-opts">' + Q.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-sd-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-sd-afb" aria-live="polite"></div></div>' +
      '<div class="nc-reveal nc-sd-reveal" hidden><h5>' + esc(Q.reveal.title) + '</h5><p class="nc-p">' + esc(Q.reveal.intro) + '</p><div class="nc-pg-box nc-sd-chart"></div><p class="nc-pg-key">' + esc(D.plot ? D.plot.keyLine : '') + '</p><p class="nc-p nc-sd-verdict"></p></div>' +
      '<div class="nc-wow nc-sd-twist" hidden><div class="nc-wow-k">' + esc(Q.twist.k) + '</div><blockquote class="nc-wow-q">' + esc(Q.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(Q.twist.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-sd-again" hidden>' + esc(Q.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Q.credit) + '</p>';
    function rows() {
      var r = Q.rows.slice();
      if (S.by) r.sort(function (a, b) { return S.by === 'dist' ? a.ly - b.ly : a.rank - b.rank; });
      return r;
    }
    function bothSorted() { return !!(S.sorted.dist && S.sorted.bright); }
    function foundAll() { return Q.finds.every(function (f, i) { return S.found[i]; }); }
    function verdict() {
      var mine = window.NC_PLOT && window.NC_PLOT(); if (!mine || !D.plot) return Q.reveal.notSaved;
      var hits = Object.keys(D.plot.real).filter(function (k) { var a = mine[k], b = D.plot.real[k]; return a && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) <= 1; }).length;
      var px = mine.proxima, diagProx = px && px[0] === px[1];
      return Q.reveal.score.replace('{n}', hits) + ' ' + (diagProx ? Q.reveal.proxDiag : Q.reveal.proxOff);
    }
    function draw() {
      g.querySelector('tbody').innerHTML = rows().map(function (r) { return '<tr class="' + (S.found[0] && r.k === Q.finds[0].k || S.found[1] && r.k === Q.finds[1].k ? 'flag' : '') + '">' + C.map(function (c) { return c.k === 'name' ? '<th scope="row">' + esc(r.name) + '</th>' : '<td>' + esc(r[c.k + 'Text'] || r[c.k]) + '</td>'; }).join('') + '</tr>'; }).join('');
      $$('.nc-sd-h', g).forEach(function (b) { b.classList.toggle('on', S.by === b.dataset.k); b.setAttribute('aria-pressed', String(S.by === b.dataset.k)); });
      var o = '';
      if (S.sorted.dist) o += '<div class="nc-sd-o1">📏 <b>' + esc(Q.distOrder) + '</b> ' + esc(Q.rows.slice().sort(function (a, b) { return a.ly - b.ly; }).map(function (r) { return r.name; }).join(' → ')) + '</div>';
      if (S.sorted.bright) o += '<div class="nc-sd-o1">✨ <b>' + esc(Q.brightOrder) + '</b> ' + esc(Q.rows.slice().sort(function (a, b) { return a.rank - b.rank; }).map(function (r) { return r.name; }).join(' → ')) + '</div>';
      if (!bothSorted()) o += '<div class="nc-sd-o1 nc-sd-todo">👆 ' + esc(Q.sortSay) + '</div>';
      g.querySelector('.nc-sd-orders').innerHTML = o;
      g.querySelector('.nc-sd-finds').hidden = !bothSorted();
      $$('.nc-sd-f', g).forEach(function (fd) {
        var i = +fd.dataset.i, f = Q.finds[i], open = i === 0 || S.found[i - 1];
        fd.hidden = !open;
        if (S.found[i]) { $$('.nc-sd-s', fd).forEach(function (b) { b.disabled = true; b.classList.toggle('ok', b.dataset.k === f.k); }); fd.querySelector('.nc-sd-ffb').innerHTML = '✅ ' + esc(f.yes); }
      });
      g.querySelector('.nc-sd-ask').hidden = !foundAll();
      if (S.answered) { $$('.nc-sd-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!Q.opts[+x.dataset.i].ok); }); g.querySelector('.nc-sd-afb').innerHTML = '✅ ' + esc(Q.win); }
      var rv = g.querySelector('.nc-sd-reveal'); rv.hidden = !S.answered;
      if (S.answered && D.plot) { pgRender(g.querySelector('.nc-sd-chart'), D.plot, (window.NC_PLOT && window.NC_PLOT()) || {}, true, {}); g.querySelector('.nc-sd-verdict').textContent = verdict(); }
      g.querySelector('.nc-sd-twist').hidden = !S.answered;
      g.querySelector('.nc-sd-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    $$('.nc-sd-h', g).forEach(function (b) { b.addEventListener('click', function () { S.by = b.dataset.k; S.sorted[b.dataset.k] = 1; save(); ping(); draw(); }); });
    $$('.nc-sd-f', g).forEach(function (fd) {
      var i = +fd.dataset.i, f = Q.finds[i];
      $$('.nc-sd-s', fd).forEach(function (b) {
        b.addEventListener('click', function () {
          if (S.found[i]) return;
          if (b.dataset.k === f.k) { S.found[i] = 1; save(); ping(); }
          else { ping(true); b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 700); fd.querySelector('.nc-sd-ffb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(f.hint) + '</span>'; }
          draw();
        });
      });
    });
    $$('.nc-sd-o', g).forEach(function (x) {
      x.addEventListener('click', function () {
        if (S.answered) return;
        var o = Q.opts[+x.dataset.i];
        if (o.ok) {
          S.answered = 1; save(); ping(); if (Snd.isOn && Snd.isOn()) Snd.chime(); bind({ startable: 1 }); note('📊 ' + esc(Q.doneNote));
          try { store.plot = store.plot || {}; store.plot.revealed = 1; save(); document.dispatchEvent(new Event('nc:plot')); } catch (e) {}
        } else { ping(true); x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); g.querySelector('.nc-sd-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-sd-again').addEventListener('click', function () { S.sorted = {}; S.found = {}; S.by = null; S.answered = 0; save(); g.querySelector('.nc-sd-afb').innerHTML = ''; $$('.nc-sd-ffb', g).forEach(function (e) { e.innerHTML = ''; }); $$('.nc-sd-s, .nc-sd-o', g).forEach(function (x) { x.disabled = false; x.classList.remove('ok'); }); draw(); });
    document.addEventListener('nc:plot', function () { if (S.answered) draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 4: THE STAR DATA TABLE ---', S.answered ? Q.line : '(not finished yet)']; });
    draw();
  }

  /* ───────────── 26.01 (Copernicus, 1543: the ship leaves the harbor; who is really moving?) ───────────── */

  // a polar (above the North Pole) globe built from NASA's day map and night-lights map; the Sun shines from the right
  var GL_TEX = null, GL_WAIT = [];
  function glTextures(T, cb) {
    if (GL_TEX) return cb(GL_TEX);
    GL_WAIT.push(cb); if (GL_WAIT.length > 1) return;
    var out = {}, left = 2;
    ['day', 'night'].forEach(function (k) {
      var im = new Image();
      im.onload = function () {
        var c = document.createElement('canvas'); c.width = 1024; c.height = 512;
        var x = c.getContext('2d'); x.drawImage(im, 0, 0, 1024, 512);
        out[k] = x.getImageData(0, 0, 1024, 512).data;
        if (--left === 0) { GL_TEX = out; GL_WAIT.forEach(function (f) { f(out); }); GL_WAIT = []; }
      };
      im.onerror = function () { if (--left === 0) { GL_TEX = null; } };
      im.src = T[k];
    });
  }
  function glDraw(cv, tex, rot) {
    var S = cv.width, ctx = cv.getContext('2d'), img = ctx.createImageData(S, S), d = img.data, c = S / 2, R = S / 2 - 2;
    var day = tex.day, nt = tex.night, PI = Math.PI;
    for (var py = 0; py < S; py++) for (var px = 0; px < S; px++) {
      var u = (px - c) / R, v = (c - py) / R, r2 = u * u + v * v, o = (py * S + px) * 4;
      if (r2 > 1) { d[o + 3] = 0; continue; }
      var r = Math.sqrt(r2), lat = Math.acos(Math.min(1, r)), lon = Math.atan2(v, u) - rot;
      lon = lon - 2 * PI * Math.floor((lon + PI) / (2 * PI));
      var tx = Math.min(1023, Math.floor((lon + PI) / (2 * PI) * 1024)), ty = Math.min(511, Math.floor((PI / 2 - lat) / PI * 512)), t4 = (ty * 1024 + tx) * 4;
      var k = Math.max(0, Math.min(1, (u + 0.05) / 0.1));
      d[o] = day[t4] * k + Math.min(255, nt[t4] * 1.7) * (1 - k);
      d[o + 1] = day[t4 + 1] * k + Math.min(255, nt[t4 + 1] * 1.7) * (1 - k);
      d[o + 2] = day[t4 + 2] * k + Math.min(255, nt[t4 + 2] * 1.7 + 10) * (1 - k);
      d[o + 3] = r > 0.985 ? Math.round(255 * (1 - r) / 0.015) : 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  function glPos(lat, lon, rot) { var a = lon * Math.PI / 180 + rot, r = Math.cos(lat * Math.PI / 180); return { x: 50 + 49 * r * Math.cos(a), y: 50 - 49 * r * Math.sin(a), a: a }; }
  function glHour(a) { a = a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI)); return 12 + a * 12 / Math.PI; }
  function clockText(h) { h = ((Math.round(h) % 24) + 24) % 24; var ap = h < 12 ? 'a.m.' : 'p.m.', hh = h % 12 === 0 ? 12 : h % 12; return h === 12 ? '12 noon' : h === 0 ? '12 midnight' : hh + ' ' + ap; }

  /* Warm-Up: shade the night. Paint the night half on a real photo of Earth with the Sun off to one side */
  function buildShade() {
    var P = D.shade; if (!P) return;
    var pred = $('#pred-1'); if (!pred) throw new Error('pred-1 missing');
    var rq = pred.closest('.response-q') || pred.parentNode;
    var card = pred.closest('.activity-card') || rq.parentNode;
    var actBody = pred.closest('.act-body') || card;
    store.shade = store.shade || {}; var S = store.shade; S.cells = S.cells || {};
    var N = P.grid, cells = [];
    for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) { var cx = (i + 0.5) / N - 0.5, cy = (j + 0.5) / N - 0.5; if (cx * cx + cy * cy <= 0.25 * 0.96) cells.push({ i: i, j: j, k: i + '-' + j, night: (i + 0.5) / N < 0.5 }); }
    var g = mk('div', 'nc-g nc-nt');
    g.innerHTML = gameHead(P.kicker, P.title) + '<p class="nc-p">' + esc(P.intro) + '</p>' + job(P.job) +
      '<div class="nc-nt-row"><div class="nc-nt-stage"><img class="nc-nt-earth" src="' + esc(P.img) + '" alt="' + esc(P.alt) + '" draggable="false"><div class="nc-nt-grid" style="grid-template-columns:repeat(' + N + ',1fr)"></div><div class="nc-nt-truth" hidden></div></div>' +
        '<div class="nc-nt-sun"><img src="' + esc(P.sunImg) + '" alt="" draggable="false"><span>' + esc(P.sunLabel) + '</span><i aria-hidden="true">⟵ ⟵</i></div></div>' +
      '<p class="nc-ph-tag">' + esc(P.modelTag) + '</p>' +
      '<div class="nc-nt-tools"><span class="nc-nt-count" aria-live="polite"></span><button type="button" class="nc-cup-edit nc-nt-clear">' + esc(P.clearLabel) + '</button></div>' +
      '<div class="nc-q">' + esc(P.causeQ) + '</div><div class="nc-opts nc-nt-opts">' + P.causes.map(function (o, i) { return '<button type="button" class="nc-opt nc-nt-o" data-i="' + i + '">' + esc(o) + '</button>'; }).join('') + '</div>' +
      '<div class="nc-nt-real" hidden><figure><img src="' + esc(P.realImg) + '" alt="' + esc(P.realAlt) + '"><figcaption>' + esc(P.realCap) + '</figcaption></figure><p class="nc-p nc-nt-score"></p></div>' +
      '<p class="nc-credit">' + esc(P.credit) + '</p>' +
      '<div class="nc-jp-save"><button type="button" class="nc-btn nc-nt-save">' + esc(P.saveLabel) + '</button><button type="button" class="nc-cup-edit nc-nt-edit" hidden>' + esc(P.editLabel) + '</button><div class="nc-fb nc-nt-sfb" aria-live="polite"></div></div>' +
      '<label class="nc-np-l" for="pred-1" style="margin-top:12px">' + esc(P.reasonPrompt) + '</label>';
    actBody.insertBefore(g, actBody.firstChild);
    g.appendChild(rq);
    $$('.socratic-q, .callout', card).forEach(hide);
    pred.placeholder = P.placeholder || '';
    putKeeper('k-warmup', g.querySelector('.nc-job'), 'after');
    var grid = g.querySelector('.nc-nt-grid');
    grid.innerHTML = Array.apply(null, Array(N * N)).map(function (_, n) { var i = n % N, j = Math.floor(n / N), c = cells.filter(function (x) { return x.i === i && x.j === j; })[0]; return c ? '<span class="nc-nt-c" data-k="' + c.k + '"></span>' : '<span class="nc-nt-x"></span>'; }).join('');
    function painted() { return cells.filter(function (c) { return S.cells[c.k]; }).length; }
    function score() { var m = cells.filter(function (c) { return !!S.cells[c.k] === c.night; }).length; return Math.round(m / cells.length * 100); }
    function sideWord() { var l = 0, r = 0; cells.forEach(function (c) { if (S.cells[c.k]) { if (c.night) l++; else r++; } }); return l >= r ? P.sideAway : P.sideToward; }
    window.NC_SHADE = function () { return S.saved ? { pct: score(), side: sideWord(), cause: S.cause, painted: painted() } : null; };
    PRED_LINE = function () { return ['--- WARM-UP: SHADE THE NIGHT ---', S.saved ? P.lineSaved.replace('{side}', sideWord()).replace('{cause}', P.causes[S.cause]) : '(not saved yet)']; };
    var painting = null;
    function setCell(el, on) { if (S.saved) return; var k = el.dataset.k; if (on) S.cells[k] = 1; else delete S.cells[k]; el.classList.toggle('on', on); }
    grid.addEventListener('pointerdown', function (e) {
      var el = e.target.closest('.nc-nt-c'); if (!el || S.saved) return;
      e.preventDefault(); painting = !S.cells[el.dataset.k]; setCell(el, painting);
      function mv(ev) { var t = document.elementFromPoint(ev.clientX, ev.clientY); t = t && t.closest ? t.closest('.nc-nt-c') : null; if (t) setCell(t, painting); }
      function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); painting = null; save(); draw(); }
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    grid.addEventListener('keydown', function (e) { var el = e.target.closest('.nc-nt-c'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setCell(el, !S.cells[el.dataset.k]); save(); draw(); } });
    function draw() {
      var saved = !!S.saved;
      $$('.nc-nt-c', g).forEach(function (el) { el.classList.toggle('on', !!S.cells[el.dataset.k]); el.tabIndex = saved ? -1 : 0; });
      g.querySelector('.nc-nt-count').textContent = P.countSay.replace('{n}', painted());
      $$('.nc-nt-o', g).forEach(function (b) { b.classList.toggle('sel', S.cause === +b.dataset.i); b.disabled = saved; });
      g.querySelector('.nc-nt-clear').hidden = saved;
      var ok = painted() >= P.minCells && S.cause != null;
      var sv = g.querySelector('.nc-nt-save'); sv.hidden = saved; sv.disabled = !ok;
      g.querySelector('.nc-nt-edit').hidden = !saved || !!S.revealed;
      g.querySelector('.nc-nt-sfb').innerHTML = saved ? '✅ ' + esc(S.revealed ? P.lockedNote : P.saved) : (ok ? '' : esc(P.needSay));
      g.querySelector('.nc-nt-truth').hidden = !S.revealed;
      g.querySelector('.nc-nt-real').hidden = !S.revealed;
      if (S.revealed) g.querySelector('.nc-nt-score').textContent = P.scoreSay.replace('{pct}', score());
      g.classList.toggle('nc-done', saved);
      g.classList.toggle('nc-nt-locked', saved);
      refresh();
    }
    $$('.nc-nt-o', g).forEach(function (b) { b.addEventListener('click', function () { if (S.saved) return; S.cause = +b.dataset.i; save(); draw(); }); });
    g.querySelector('.nc-nt-clear').addEventListener('click', function () { if (S.saved) return; S.cells = {}; save(); draw(); });
    g.querySelector('.nc-nt-save').addEventListener('click', function () { if (painted() < P.minCells || S.cause == null) return; S.saved = 1; save(); ping(); bind({ shade: painted() }); note('🌗 ' + esc(P.savedNote)); draw(); });
    g.querySelector('.nc-nt-edit').addEventListener('click', function () { if (S.revealed) return; S.saved = 0; save(); draw(); });
    document.addEventListener('nc:shade', function () { S.revealed = 1; save(); draw(); });
    draw();
  }

  /* Part 1: really moving, or only seems to? Sort six real scenes into two bins */
  function buildSeems() {
    var M = D.seems; if (!M) return;
    var host = $('.nc-src'); if (!host) throw new Error('source missing');
    store.seems = store.seems || {}; var S = store.seems; S.bin = S.bin || {};
    var sel = null, byK = {}; M.cards.forEach(function (c) { byK[c.k] = c; });
    var g = mk('div', 'nc-g nc-sm');
    g.innerHTML = gameHead(M.kicker, M.title) + '<p class="nc-p">' + esc(M.intro) + '</p>' + job(M.job) +
      '<div class="nc-sm-cards"></div>' +
      '<div class="nc-sm-now" aria-live="polite"></div>' +
      '<div class="nc-sm-bins"><div class="nc-sm-bin" data-b="really"><div class="nc-sm-bh">' + esc(M.reallyLabel) + '</div><div class="nc-sm-in"></div></div><div class="nc-sm-bin" data-b="seems"><div class="nc-sm-bh">' + esc(M.seemsLabel) + '</div><div class="nc-sm-in"></div></div></div>' +
      '<div class="nc-fb nc-sm-fb" aria-live="polite"></div>' +
      '<div class="nc-sm-ask" hidden><div class="nc-q">' + esc(M.q) + '</div><div class="nc-opts">' + M.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-sm-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-sm-afb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-sm-again" hidden>' + esc(M.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(M.credit) + '</p>';
    after(host, g);
    var fb = g.querySelector('.nc-sm-fb');
    function allIn() { return M.cards.every(function (c) { return S.bin[c.k]; }); }
    function cardHTML(c, small) { return '<button type="button" class="nc-sm-card' + (small ? ' small' : '') + (sel === c.k ? ' sel' : '') + '" data-k="' + c.k + '"><img src="' + esc(c.img) + '" alt="' + esc(c.alt) + '" draggable="false"><b>' + esc(c.label) + '</b></button>'; }
    function draw() {
      g.querySelector('.nc-sm-cards').innerHTML = M.cards.filter(function (c) { return !S.bin[c.k]; }).map(function (c) { return cardHTML(c, false); }).join('') || '<span class="nc-pg-done">' + esc(M.allSorted) + '</span>';
      $$('.nc-sm-bin', g).forEach(function (bx) { bx.querySelector('.nc-sm-in').innerHTML = M.cards.filter(function (c) { return S.bin[c.k] === bx.dataset.b; }).map(function (c) { return cardHTML(c, true); }).join(''); bx.classList.toggle('live', !!sel); });
      g.querySelector('.nc-sm-now').innerHTML = allIn() ? '' : (sel ? '👉 ' + esc(M.placeSay.replace('{name}', byK[sel].label)) : '👆 ' + esc(M.pickSay));
      g.querySelector('.nc-sm-ask').hidden = !allIn();
      if (S.answered) { $$('.nc-sm-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!M.opts[+x.dataset.i].ok); }); g.querySelector('.nc-sm-afb').innerHTML = '✅ ' + esc(M.win); }
      g.querySelector('.nc-sm-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      $$('.nc-sm-cards .nc-sm-card', g).forEach(function (cd) {
        ncDrag(cd, '.nc-sm-bin', function (bx) { drop(cd.dataset.k, bx.dataset.b); });
        cd.addEventListener('click', function () { if (cd.dataset.dragged) return; sel = sel === cd.dataset.k ? null : cd.dataset.k; draw(); });
      });
      $$('.nc-sm-bin', g).forEach(function (bx) { bx.addEventListener('click', function () { if (sel) drop(sel, bx.dataset.b); }); });
      refresh();
    }
    function drop(k, b) {
      var c = byK[k]; if (S.bin[k]) return;
      if ((c.really ? 'really' : 'seems') === b) { S.bin[k] = b; save(); ping(); fb.innerHTML = '✅ ' + esc(c.yes); }
      else { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(c.hint) + '</span>'; }
      sel = null; draw();
    }
    $$('.nc-sm-o', g).forEach(function (x) {
      x.addEventListener('click', function () {
        if (S.answered) return;
        var o = M.opts[+x.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ seems: 1 }); note('⛵ ' + esc(M.doneNote)); }
        else { ping(true); x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); g.querySelector('.nc-sm-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-sm-again').addEventListener('click', function () { S.bin = {}; S.answered = 0; save(); fb.innerHTML = ''; g.querySelector('.nc-sm-afb').innerHTML = ''; $$('.nc-sm-o', g).forEach(function (x) { x.disabled = false; x.classList.remove('ok'); }); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 1: REALLY MOVING, OR ONLY SEEMS? ---', S.answered ? M.line : '(not finished yet)']; });
    draw();
  }

  /* Part 2: turn the globe to the time. A real-map globe seen from above the North Pole; reach noon, sunrise and midnight in Florida */
  function buildGlobe() {
    var G = D.globe; if (!G) return;
    var p2 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 2|Section 2/.test(e.textContent); })[0];
    var body = p2 && p2.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 2 card missing');
    store.globe = store.globe || {}; var S = store.globe; if (S.rot == null) S.rot = G.startRot * Math.PI / 180; S.step = S.step || 0; S.got = S.got || {};
    var g = mk('div', 'nc-g nc-gl');
    g.innerHTML = gameHead(G.kicker, G.title) + '<p class="nc-p">' + esc(G.intro) + '</p>' + job(G.job) +
      '<div class="nc-gl-row"><div class="nc-gl-wrap"><canvas class="nc-gl-cv" width="560" height="560" role="img" aria-label="' + esc(G.alt) + '"></canvas>' +
        G.cities.map(function (c) { return '<span class="nc-gl-city' + (c.home ? ' home' : '') + '" data-k="' + c.k + '"><i></i><b>' + esc(c.name) + '</b></span>'; }).join('') +
        '<span class="nc-gl-day">' + esc(G.dayLabel) + '</span><span class="nc-gl-night">' + esc(G.nightLabel) + '</span><span class="nc-gl-load">' + esc(G.loading) + '</span></div>' +
        '<div class="nc-gl-side"><div class="nc-gl-sunbar"><img src="' + esc(G.sunImg) + '" alt=""><span>' + esc(G.sunLabel) + '</span></div>' +
          '<div class="nc-vp-k">' + esc(G.clockLabel) + '</div><div class="nc-gl-time" aria-live="polite"></div>' +
          '<div class="nc-gl-btns"><button type="button" class="nc-cup-edit nc-gl-back">' + esc(G.backLabel) + '</button><button type="button" class="nc-cup-edit nc-gl-fwd">' + esc(G.fwdLabel) + '</button></div>' +
          '<div class="nc-gl-goal"></div><button type="button" class="nc-btn nc-gl-check">' + esc(G.checkLabel) + '</button><div class="nc-fb nc-gl-fb" aria-live="polite"></div></div></div>' +
      '<p class="nc-ph-tag">' + esc(G.modelTag) + '</p>' +
      '<div class="nc-gl-ask" hidden><div class="nc-q nc-gl-q"></div><div class="nc-opts nc-gl-opts"></div><div class="nc-fb nc-gl-afb" aria-live="polite"></div></div>' +
      '<ul class="nc-td-found nc-gl-done"></ul>' +
      '<div class="nc-gl-final" hidden><div class="nc-q">' + esc(G.q) + '</div><div class="nc-opts">' + G.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-gl-fo" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-gl-ffb" aria-live="polite"></div></div>' +
      '<button type="button" class="nc-cup-edit nc-gl-again" hidden>' + esc(G.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(G.credit) + '</p>';
    body.appendChild(g);
    var cv = g.querySelector('.nc-gl-cv'), fb = g.querySelector('.nc-gl-fb'), tex = null, home = G.cities.filter(function (c) { return c.home; })[0];
    function homeHour() { return glHour(home.lon * Math.PI / 180 + S.rot); }
    function render() {
      if (tex) glDraw(cv, tex, S.rot);
      G.cities.forEach(function (c) { var p = glPos(c.lat, c.lon, S.rot), el = g.querySelector('.nc-gl-city[data-k="' + c.k + '"]'); el.style.left = p.x + '%'; el.style.top = p.y + '%'; el.classList.toggle('dark', Math.cos(p.a) < 0); });
      var h = homeHour();
      g.querySelector('.nc-gl-time').innerHTML = '<b>' + esc(clockText(h)) + '</b><span>' + esc(G.inHome) + '</span>' + G.cities.filter(function (c) { return !c.home; }).map(function (c) { return '<span class="nc-gl-other">' + esc(c.name) + ': ' + (S.answered ? esc(clockText(h + c.offset)) : '?') + '</span>'; }).join('');
    }
    function draw() {
      var T = G.targets[S.step];
      g.querySelector('.nc-gl-goal').innerHTML = T ? '🎯 ' + esc(T.goal) : '';
      g.querySelector('.nc-gl-check').hidden = !T || !!S.asking;
      var ask = g.querySelector('.nc-gl-ask'); ask.hidden = !S.asking;
      if (S.asking && T) {
        g.querySelector('.nc-gl-q').textContent = T.q;
        var oc = g.querySelector('.nc-gl-opts');
        if (oc.dataset.step !== String(S.step)) {
          oc.dataset.step = S.step; g.querySelector('.nc-gl-afb').innerHTML = '';
          oc.innerHTML = T.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-gl-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('');
          $$('.nc-gl-o', oc).forEach(function (x) {
            x.addEventListener('click', function () {
              var o = T.opts[+x.dataset.i];
              if (o.ok) { S.got[S.step] = T.done; S.step++; S.asking = 0; save(); ping(); fb.innerHTML = ''; draw(); render(); }
              else { ping(true); x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); g.querySelector('.nc-gl-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
            });
          });
        }
      }
      g.querySelector('.nc-gl-done').innerHTML = G.targets.map(function (t, i) { return S.got[i] ? '<li>✅ ' + esc(S.got[i]) + '</li>' : ''; }).join('');
      var allT = S.step >= G.targets.length;
      g.querySelector('.nc-gl-final').hidden = !allT;
      if (S.answered) { $$('.nc-gl-fo', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!G.opts[+x.dataset.i].ok); }); g.querySelector('.nc-gl-ffb').innerHTML = '✅ ' + esc(G.win); }
      g.querySelector('.nc-gl-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    function turn(dRad) { if (S.asking && dRad) return; S.rot = ((S.rot + dRad) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); if (!S.asking) fb.innerHTML = ''; save(); render(); }
    g.querySelector('.nc-gl-fwd').addEventListener('click', function () { turn(Math.PI / 12); });
    g.querySelector('.nc-gl-back').addEventListener('click', function () { turn(-Math.PI / 12); });
    var wrap = g.querySelector('.nc-gl-wrap');
    wrap.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || S.asking) return; e.preventDefault();
      var bb = wrap.getBoundingClientRect(), cx = bb.left + bb.width / 2, cy = bb.top + bb.height / 2, a0 = Math.atan2(cy - e.clientY, e.clientX - cx), r0 = S.rot, raf = 0;
      function mv(ev) { var a = Math.atan2(cy - ev.clientY, ev.clientX - cx); S.rot = r0 + (a - a0); if (!raf) raf = requestAnimationFrame(function () { raf = 0; render(); }); }
      function up() { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); turn(0); }
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    g.querySelector('.nc-gl-check').addEventListener('click', function () {
      var T = G.targets[S.step]; if (!T) return;
      var h = homeHour(), d = Math.abs(((h - T.hour) % 24 + 36) % 24 - 12);
      if (d <= G.tol) { S.asking = 1; S.rot = (T.hour - 12) * Math.PI / 12 - home.lon * Math.PI / 180; save(); ping(); fb.innerHTML = '✅ ' + esc(T.yes); render(); draw(); }
      else { ping(true); fb.innerHTML = '<span class="nc-ask-no">🤔 ' + esc(G.notYet.replace('{now}', clockText(h)).replace('{goal}', T.short)) + '</span>'; }
    });
    $$('.nc-gl-fo', g).forEach(function (x) {
      x.addEventListener('click', function () {
        if (S.answered) return;
        var o = G.opts[+x.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ globe: 1 }); note('🌍 ' + esc(G.doneNote)); render(); }
        else { ping(true); x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); g.querySelector('.nc-gl-ffb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-gl-again').addEventListener('click', function () { S.step = 0; S.got = {}; S.asking = 0; S.answered = 0; S.rot = G.startRot * Math.PI / 180; save(); fb.innerHTML = ''; g.querySelector('.nc-gl-ffb').innerHTML = ''; $$('.nc-gl-fo', g).forEach(function (x) { x.disabled = false; x.classList.remove('ok'); }); draw(); render(); });
    EXTRA_LINES.push(function () { return ['--- PART 2: TURN THE GLOBE TO THE TIME ---', S.answered ? G.line : '(not finished yet)']; });
    window.NC_GLOBE = { hour: homeHour, turnTo: function (h) { S.rot = (h - 12) * Math.PI / 12 - home.lon * Math.PI / 180; render(); } };
    render(); draw();
    glTextures(G.tex, function (t) { tex = t; g.querySelector('.nc-gl-load').hidden = true; render(); });
  }

  /* Part 3: spin vs orbit counter. One spin = 1 sunrise; one trip around the Sun = about 365 */
  function buildSpinOrbit() {
    var O = D.spinorbit; if (!O) return;
    var p3 = $$('#tab-lesson .card-head-label').filter(function (e) { return /Part 3|Section 3/.test(e.textContent); })[0];
    var body = p3 && p3.closest('.card').querySelector('.card-body'); if (!body) throw new Error('Part 3 card missing');
    store.spinorbit = store.spinorbit || {}; var S = store.spinorbit;
    var g = mk('div', 'nc-g nc-so');
    g.innerHTML = gameHead(O.kicker, O.title) + '<p class="nc-p">' + esc(O.intro) + '</p>' + job(O.job) +
      '<div class="nc-so-stage"><svg viewBox="0 0 300 300" role="img" aria-label="' + esc(O.alt) + '"><circle cx="150" cy="150" r="118" fill="none" stroke="#c9b99f" stroke-width="1.5" stroke-dasharray="4 5"/>' +
        '<clipPath id="ncSoClip"><circle cx="150" cy="150" r="23"/></clipPath><image href="' + esc(O.sunImg) + '" x="124" y="124" width="52" height="52" clip-path="url(#ncSoClip)"/>' +
        '<g class="nc-so-earth"><circle r="15" fill="#2f6fb0"/><path class="nc-so-dark" d="M0,-15 A15,15 0 0 0 0,15 Z" fill="#0b1430" opacity="0.85"/><circle class="nc-so-you" r="3.4" fill="#ffd36b" stroke="#0E1C42" stroke-width="1"/></g></svg>' +
        '<span class="nc-so-tag">' + esc(O.modelTag) + '</span></div>' +
      '<div class="nc-so-btns"><button type="button" class="nc-btn nc-so-spin">' + esc(O.spinLabel) + '</button><button type="button" class="nc-btn nc-so-orbit">' + esc(O.orbitLabel) + '</button></div>' +
      '<div class="nc-so-count" aria-live="polite"><b>0</b><span>' + esc(O.countLabel) + '</span></div>' +
      '<div class="nc-so-table"></div>' +
      '<div class="nc-so-ask" hidden><div class="nc-q">' + esc(O.q) + '</div><div class="nc-opts">' + O.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-so-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-so-afb" aria-live="polite"></div></div>' +
      '<div class="nc-wow nc-so-wow" hidden><div class="nc-wow-k">' + esc(O.wow.k) + '</div><blockquote class="nc-wow-q">' + esc(O.wow.head) + '</blockquote><p class="nc-wow-nums">' + esc(O.wow.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-so-again" hidden>' + esc(O.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(O.credit) + '</p>';
    body.appendChild(g);
    var earth = g.querySelector('.nc-so-earth'), dark = g.querySelector('.nc-so-dark'), you = g.querySelector('.nc-so-you'), cnt = g.querySelector('.nc-so-count b'), busy = false;
    var pos = 0, spin = Math.PI; // pos: angle of Earth around the Sun; spin: angle of "you" on Earth (π = facing away = midnight)
    function place() {
      var ex = 150 + 118 * Math.cos(pos), ey = 150 - 118 * Math.sin(pos);
      earth.setAttribute('transform', 'translate(' + ex.toFixed(2) + ',' + ey.toFixed(2) + ')');
      var toSun = Math.atan2(-(150 - ey), 150 - ex); // screen angle from Earth to Sun (math coords, y up)
      dark.setAttribute('transform', 'rotate(' + (-(toSun * 180 / Math.PI)) + ')');
      var a = toSun + spin; you.setAttribute('cx', (15 * Math.cos(a)).toFixed(2)); you.setAttribute('cy', (-15 * Math.sin(a)).toFixed(2));
    }
    function run(kind) {
      if (busy) return; busy = true;
      var dur = kind === 'spin' ? O.spinMs : O.orbitMs, t0 = null, p0 = pos, s0 = spin, total = kind === 'spin' ? 1 : O.days;
      var RM2 = RM; if (RM2) dur = 300;
      g.querySelector('.nc-so-' + (kind === 'spin' ? 'spin' : 'orbit')).disabled = true;
      function step(ts) {
        if (t0 == null) t0 = ts; var f = Math.min(1, (ts - t0) / dur);
        spin = s0 + 2 * Math.PI * total * f; if (kind === 'orbit') pos = p0 + 2 * Math.PI * f;
        you.setAttribute('opacity', kind === 'orbit' && f < 1 ? '0.35' : '1');
        cnt.textContent = kind === 'spin' ? (f >= 0.5 ? 1 : 0) : Math.floor(O.days * f);
        place();
        if (f < 1) requestAnimationFrame(step);
        else { busy = false; spin = s0; S[kind] = 1; save(); ping(); cnt.textContent = kind === 'spin' ? '1' : O.daysText; g.querySelector('.nc-so-' + (kind === 'spin' ? 'spin' : 'orbit')).disabled = false; draw(); }
      }
      requestAnimationFrame(step);
    }
    function draw() {
      g.querySelector('.nc-so-table').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span>' + esc(O.colMove) + '</span><span>' + esc(O.colSun) + '</span><span>' + esc(O.colTime) + '</span></div>' +
        O.rows.map(function (r) { return '<div class="nc-mt-r"><b>' + esc(r.move) + '</b><span>' + (S[r.k] ? esc(r.sun) : '?') + '</span><span>' + (S[r.k] ? esc(r.time) : '?') + '</span></div>'; }).join('');
      g.querySelector('.nc-so-ask').hidden = !(S.spin && S.orbit);
      if (S.answered) { $$('.nc-so-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!O.opts[+x.dataset.i].ok); }); g.querySelector('.nc-so-afb').innerHTML = '✅ ' + esc(O.win); }
      g.querySelector('.nc-so-wow').hidden = !S.answered;
      g.querySelector('.nc-so-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      refresh();
    }
    g.querySelector('.nc-so-spin').addEventListener('click', function () { run('spin'); });
    g.querySelector('.nc-so-orbit').addEventListener('click', function () { run('orbit'); });
    $$('.nc-so-o', g).forEach(function (x) {
      x.addEventListener('click', function () {
        if (S.answered) return;
        var o = O.opts[+x.dataset.i];
        if (o.ok) { S.answered = 1; save(); ping(); bind({ spinorbit: 1 }); note('🔄 ' + esc(O.doneNote)); }
        else { ping(true); x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); g.querySelector('.nc-so-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-so-again').addEventListener('click', function () { S.spin = 0; S.orbit = 0; S.answered = 0; save(); cnt.textContent = '0'; g.querySelector('.nc-so-afb').innerHTML = ''; $$('.nc-so-o', g).forEach(function (x) { x.disabled = false; x.classList.remove('ok'); }); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 3: SPIN VS ORBIT ---', S.answered ? O.line : '(not finished yet)']; });
    place(); draw();
  }

  /* Part 4: sunrise race. Predict the order four U.S. cities see sunrise, run the spin over real day and night maps, check real USNO times */
  function buildRace() {
    var Q = D.race; if (!Q) return;
    var act = $('#tab-lesson .act-body'); if (!act) throw new Error('lesson body missing');
    store.race = store.race || {}; var S = store.race; S.order = S.order || [];
    var sec4 = mk('div', 'nc-part4');
    sec4.innerHTML = '<div class="card theme-sky nc-p4card"><div class="card-head"><div class="card-head-icon">' + esc(Q.icon) + '</div><div><div class="card-head-label">Part 4</div><div class="card-head-title">' + esc(Q.cardTitle) + '</div></div></div><div class="card-body"><p>' + esc(Q.cardIntro) + '</p><div class="nc-g nc-rc"></div></div></div>';
    act.appendChild(sec4);
    var g = sec4.querySelector('.nc-rc'), byK = {}; Q.cities.forEach(function (c) { byK[c.k] = c; });
    g.innerHTML = gameHead(Q.kicker, Q.title) + '<p class="nc-p">' + esc(Q.intro) + '</p>' + job(Q.job) +
      '<div class="nc-q">' + esc(Q.predictQ) + '</div><div class="nc-rc-pick"></div><div class="nc-rc-order" aria-live="polite"></div>' +
      '<div class="nc-rc-ctl"><button type="button" class="nc-cup-edit nc-rc-reset">' + esc(Q.resetLabel) + '</button><button type="button" class="nc-btn nc-rc-run">' + esc(Q.runLabel) + '</button></div>' +
      '<div class="nc-rc-map"><canvas width="1200" height="611" role="img" aria-label="' + esc(Q.alt) + '"></canvas>' + Q.cities.map(function (c) { return '<span class="nc-rc-city" data-k="' + c.k + '" style="left:' + c.mx + '%;top:' + c.my + '%"><i></i><b>' + esc(c.name) + '</b><em></em></span>'; }).join('') +
        '<span class="nc-rc-clock" aria-live="polite"></span><span class="nc-rc-tag">' + esc(Q.modelTag) + '</span><span class="nc-gl-load">' + esc(Q.loading) + '</span></div>' +
      '<div class="nc-rc-result"></div>' +
      '<div class="nc-rc-ask" hidden><div class="nc-q">' + esc(Q.q) + '</div><div class="nc-opts">' + Q.opts.map(function (o, i) { return '<button type="button" class="nc-opt nc-rc-o" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div><div class="nc-fb nc-rc-afb" aria-live="polite"></div></div>' +
      '<div class="nc-reveal nc-rc-reveal" hidden><h5>' + esc(Q.reveal.title) + '</h5><p class="nc-p nc-rc-verdict"></p></div>' +
      '<div class="nc-wow nc-rc-twist" hidden><div class="nc-wow-k">' + esc(Q.twist.k) + '</div><blockquote class="nc-wow-q">' + esc(Q.twist.head) + '</blockquote><p class="nc-wow-nums">' + esc(Q.twist.line) + '</p></div>' +
      '<button type="button" class="nc-cup-edit nc-rc-again" hidden>' + esc(Q.againLabel) + '</button>' +
      '<p class="nc-credit">' + esc(Q.credit) + '</p>';
    var cv = g.querySelector('canvas'), ctx = cv.getContext('2d'), tex = null, T = Q.tStart, busy = false;
    var real = Q.cities.slice().sort(function (a, b) { return a.rise - b.rise; }).map(function (c) { return c.k; });
    function hm(t) { var h = Math.floor(t), m = Math.round((t - h) * 60); if (m === 60) { h++; m = 0; } return (h > 12 ? h - 12 : h) + ':' + (m < 10 ? '0' : '') + m + (h < 12 ? ' a.m.' : ' p.m.'); }
    function termX(t) { var lon = Q.term.lon0 + Q.term.rate * (t - Q.term.t0); return (lon - Q.box.lon0) / (Q.box.lon1 - Q.box.lon0); }
    function paint() {
      if (!tex) return;
      var W = cv.width, H = cv.height, xx = termX(T) * W;
      ctx.drawImage(tex.night, 0, 0, W, H);
      ctx.save(); ctx.beginPath(); ctx.rect(xx, 0, W - xx, H); ctx.clip(); ctx.drawImage(tex.day, 0, 0, W, H); ctx.restore();
      var gr = ctx.createLinearGradient(xx - 14, 0, xx + 14, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr; ctx.fillRect(xx - 14, 0, 28, H);
      ctx.strokeStyle = 'rgba(255,211,107,.9)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(xx, 0); ctx.lineTo(xx, H); ctx.stroke(); ctx.setLineDash([]);
    }
    function marks() {
      Q.cities.forEach(function (c) { var el = g.querySelector('.nc-rc-city[data-k="' + c.k + '"]'), lit = T >= c.rise; el.classList.toggle('lit', lit); el.querySelector('em').textContent = lit && S.ran ? hm(c.rise) : ''; });
      g.querySelector('.nc-rc-clock').textContent = Q.clockSay.replace('{t}', hm(T));
    }
    function hits() { return S.order.filter(function (k, i) { return real[i] === k; }).length; }
    function draw() {
      g.querySelector('.nc-rc-pick').innerHTML = Q.cities.map(function (c) { var n = S.order.indexOf(c.k); return '<button type="button" class="nc-opt nc-rc-c' + (n > -1 ? ' sel' : '') + '" data-k="' + c.k + '"' + (S.locked ? ' disabled' : '') + '>' + (n > -1 ? '<i>' + (n + 1) + '</i> ' : '') + esc(c.name) + '</button>'; }).join('');
      g.querySelector('.nc-rc-order').innerHTML = S.order.length ? esc(Q.yourOrder) + ' ' + S.order.map(function (k, i) { return (i + 1) + '. ' + esc(byK[k].name); }).join(' → ') : esc(Q.pickSay);
      g.querySelector('.nc-rc-reset').hidden = !!S.locked || !S.order.length;
      var rb = g.querySelector('.nc-rc-run'); rb.disabled = S.order.length < Q.cities.length || busy; rb.hidden = !!S.ran;
      if (S.ran) {
        g.querySelector('.nc-rc-result').innerHTML = '<div class="nc-mt-r nc-mt-rh"><span>' + esc(Q.colCity) + '</span><span>' + esc(Q.colFl) + '</span><span>' + esc(Q.colLocal) + '</span></div>' +
          real.map(function (k) { var c = byK[k]; return '<div class="nc-mt-r"><b>' + esc(c.name) + '</b><span>' + hm(c.rise) + '</span><span>' + hm(c.local) + '</span></div>'; }).join('') +
          '<p class="nc-p nc-rc-score">' + esc(Q.scoreSay.replace('{n}', hits())) + '</p>';
      } else g.querySelector('.nc-rc-result').innerHTML = '';
      g.querySelector('.nc-rc-ask').hidden = !S.ran;
      if (S.answered) {
        $$('.nc-rc-o', g).forEach(function (x) { x.disabled = true; x.classList.toggle('ok', !!Q.opts[+x.dataset.i].ok); }); g.querySelector('.nc-rc-afb').innerHTML = '✅ ' + esc(Q.win);
        var sh = window.NC_SHADE && window.NC_SHADE();
        g.querySelector('.nc-rc-verdict').textContent = sh ? Q.reveal.score.replace('{pct}', sh.pct).replace('{side}', sh.side) + ' ' + (sh.cause === Q.reveal.rightCause ? Q.reveal.causeYes : Q.reveal.causeNo.replace('{cause}', D.shade ? D.shade.causes[sh.cause] : '')) : Q.reveal.notSaved;
      }
      g.querySelector('.nc-rc-reveal').hidden = !S.answered;
      g.querySelector('.nc-rc-twist').hidden = !S.answered;
      g.querySelector('.nc-rc-again').hidden = !S.answered;
      g.classList.toggle('nc-done', !!S.answered);
      $$('.nc-rc-c', g).forEach(function (b) { b.addEventListener('click', function () { if (S.locked) return; var k = b.dataset.k, n = S.order.indexOf(k); if (n > -1) S.order.splice(n, 1); else S.order.push(k); save(); draw(); }); });
      refresh();
    }
    g.querySelector('.nc-rc-reset').addEventListener('click', function () { if (S.locked) return; S.order = []; save(); draw(); });
    g.querySelector('.nc-rc-run').addEventListener('click', function () {
      if (S.order.length < Q.cities.length || busy) return;
      S.locked = 1; save(); busy = true; draw();
      var t0 = null, dur = RM ? 400 : Q.runMs;
      function step(ts) { if (t0 == null) t0 = ts; var f = Math.min(1, (ts - t0) / dur); T = Q.tStart + (Q.tEnd - Q.tStart) * f; paint(); marks(); if (f < 1) requestAnimationFrame(step); else { busy = false; S.ran = 1; save(); ping(); draw(); marks(); } }
      requestAnimationFrame(step);
    });
    $$('.nc-rc-o', g).forEach(function (x) {
      x.addEventListener('click', function () {
        if (S.answered) return;
        var o = Q.opts[+x.dataset.i];
        if (o.ok) {
          S.answered = 1; save(); ping(); bind({ race: 1 }); note('🌅 ' + esc(Q.doneNote));
          try { store.shade = store.shade || {}; store.shade.revealed = 1; save(); document.dispatchEvent(new Event('nc:shade')); } catch (e) {}
        } else { ping(true); x.classList.add('no'); setTimeout(function () { x.classList.remove('no'); }, 700); g.querySelector('.nc-rc-afb').innerHTML = '<span class="nc-ask-no">🤔 ' + esc(o.hint) + '</span>'; }
        draw();
      });
    });
    g.querySelector('.nc-rc-again').addEventListener('click', function () { S.order = []; S.locked = 0; S.ran = 0; S.answered = 0; T = Q.tStart; save(); g.querySelector('.nc-rc-afb').innerHTML = ''; $$('.nc-rc-o', g).forEach(function (x) { x.disabled = false; x.classList.remove('ok'); }); paint(); marks(); draw(); });
    EXTRA_LINES.push(function () { return ['--- PART 4: SUNRISE RACE ---', S.answered ? Q.line.replace('{mine}', S.order.map(function (k) { return byK[k].name; }).join(', ')).replace('{n}', hits()) : '(not finished yet)']; });
    if (S.ran) T = Q.tEnd;
    draw(); marks();
    (function () { var out = {}, left = 2; ['day', 'night'].forEach(function (k) { var im = new Image(); im.onload = function () { out[k] = im; if (--left === 0) { tex = out; g.querySelector('.nc-gl-load').hidden = true; paint(); } }; im.src = Q.map[k]; }); })();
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
    PRED_LINE = function () {
      if (!S.saved) return ['--- WARM-UP: PLANT THREE SHADOW TIPS ---', '(not saved yet)'];
      return ['--- WARM-UP: PLANT THREE SHADOW TIPS ---', P.lineSaved + ' ' + P.times.map(function (t) { var p = S.at[t.k]; return t.label + ': ' + suLen(lenOf(p)) + ', ' + suDir(dirOf(p)); }).join('; ') + '.'];
    };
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

  function boot() {
    guard('lean', buildLean);
    guard('tabs', buildTabs);
    guard('opener', buildOpener);
    guard('bets', buildBets);
    guard('cups', buildCups);
    guard('rewind', buildRewind);
    guard('turn', buildTurn);
    guard('pin', buildPin);
    guard('beat', buildBeat);
    guard('stack', buildStack);
    guard('wordlens', buildWordLens);
    guard('source', buildSource);
    guard('trace', buildTrace);
    guard('vein', buildVein);
    guard('clock', buildClock);
    guard('giant', buildGiant);
    guard('pairs', buildPairs);
    guard('clue', buildClue);
    guard('lamp', buildLamp);
    guard('sort', buildSort);
    guard('air', buildAir);
    guard('beam', buildBeam);
    guard('flip', buildFlip);
    guard('knock', buildKnock);
    guard('gauge', buildGauge);
    guard('bag', buildBag);
    guard('timelapse', buildTimelapse);
    guard('jars', buildJars);
    guard('pour', buildPour);
    guard('pond', buildPond);
    guard('reflex', buildReflex);
    guard('peek', buildPeek);
    guard('otherside', buildOtherSide);
    guard('meter', buildMeter);
    guard('yard', buildYard);
    guard('draw', buildDraw);
    guard('team', buildTeam);
    guard('lab', buildLab);
    guard('cargo', buildCargo);
    guard('bench', buildBench);
    guard('cases', buildCases);
    guard('menu', buildMenu);
    guard('caliper', buildCaliper);
    guard('shadow', buildShadow);
    guard('flaw', buildFlaw);
    guard('beaklab', buildBeakLab);
    guard('tray', buildTray);
    guard('winter', buildWinter);
    guard('band', buildBand);
    guard('drain', buildDrain);
    guard('pie', buildPie);
    guard('dial', buildDial);
    guard('onebird', buildOneBird);
    guard('grid', buildGrid);
    guard('find', buildFind);
    guard('season', buildSeason);
    guard('hatch', buildHatch);
    guard('lens', buildLens);
    guard('swap', buildSwap);
    guard('kit', buildKit);
    guard('glove', buildGlove);
    guard('matrix', buildMatrix);
    guard('balance', buildBalance);
    guard('tracks', buildTracks);
    guard('loop', buildLoop);
    guard('atom', buildAtom);
    guard('pack', buildPack);
    guard('arrows', buildArrows);
    guard('split', buildSplit);
    guard('grow', buildGrow);
    guard('board', buildBoard);
    guard('dim', buildDim);
    guard('scope', buildScope);
    guard('skytap', buildSkyTap);
    guard('tilt', buildTilt);
    guard('nest', buildNest);
    guard('here', buildHere);
    guard('moons', buildMoons);
    guard('crowd', buildCrowd);
    guard('realmodel', buildRealModel);
    guard('mymap', buildMyMap);
    guard('size', buildSize);
    guard('hole', buildHole);
    guard('planets', buildPlanets);
    guard('move', buildMove);
    guard('squares', buildSquares);
    guard('plot', buildPlot);
    guard('lamps', buildLamps);
    guard('dials', buildDials);
    guard('power', buildPower);
    guard('startable', buildStarTable);
    guard('shade', buildShade);
    guard('seems', buildSeems);
    guard('globe', buildGlobe);
    guard('spinorbit', buildSpinOrbit);
    guard('race', buildRace);
    guard('tips', buildTips);
    guard('blink', buildBlink);
    guard('sunpath', buildSunPath);
    guard('trail', buildTrail);
    guard('tipmap', buildTipMap);
    guard('assignment', buildAssignment);
    guard('quizcard', function () { var q = $('#tab-quiz'); if (q) putKeeper('k-quiz', q, 'prepend'); });
    guard('wonder', buildWonder);
    guard('tools', buildTools);
    guard('starthere', buildStartHere);
    guard('onestep', loadOneStep);
    window.__ncSparkleAPI = {
      store: store, voice: Voice,
      teardown: function () {
        Voice.stop();
        document.querySelectorAll('.nc-wx,.nc-op,.nc-g,.nc-np,.nc-sort-ghost,.nc-k,.nc-wl,.nc-part4,.nc-plan,.nc-dock,.nc-ribbon,.nc-notes,.nc-tab-n,.nc-journal-btn').forEach(function (e) { e.remove(); });
        document.querySelectorAll('.nc-hide').forEach(function (e) { e.classList.remove('nc-hide'); });
        document.querySelectorAll('.tab-btn[hidden]').forEach(function (b) { b.hidden = false; });
        var ex = document.getElementById('tab-explore'); if (ex) ex.classList.remove('nc-merged');
        document.documentElement.classList.remove('nc-on', 'nc-hl-on');
      }
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
