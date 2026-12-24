/* Boss Rush — Christmas World / system: christmas-reindeer
   "Reindeer Race": tap to run. You against two rivals over a short course;
   every tap moves you, the rivals move on their own. First over the line wins.
   Registers one mount into the element the engine hands it. */
(function () {
  'use strict';
  var ID = 'christmas-reindeer';

  /* This game owns one page. The engine mounts page-surface systems from
     the config, so a page that is not ours must never get our markup. */
  var PAGE = 'reindeer.html';
  function onOwnPage() {
    try { return location.pathname.split('/').pop() === PAGE; } catch (e) { return true; }
  }
  var GAME = 'reindeer';
  var SELF = (document.currentScript && document.currentScript.src) || '';
  var MODES = { easy: { dist: 50, step: 2.4, a: 5.6, b: 4.8 }, normal: { dist: 60, step: 2.0, a: 6.6, b: 5.6 }, hard: { dist: 70, step: 1.8, a: 7.6, b: 6.6 } };
  var WIN = 1000, SECOND = 700, THIRD = 400, TIME_BONUS = 200;
  var BEST_KEY = 'xmas.reindeer.best';
  var T = {
    ar: { pick: 'اختار المسافة', blurb: 'دوس على الزرار أو المسافة بسرعة. كل دوسة بتقدّمك، والرنة التانية بتجري لوحدها.',
      easy: 'قصير', normal: 'متوسط', hard: 'طويل', start: 'ابدأ', best: 'أفضل نتيجة:',
      go: 'اجري!', restart: 'من الأول', again: 'العب تاني', win: 'كسبت السباق!', lose: 'خسرت السباق',
      place: 'مركزك', you: 'انت', rival1: 'رنة ١', rival2: 'رنة ٢', score: 'نقاط', time: 'وقت', lane: 'مسار السباق' },
    en: { pick: 'Pick a distance', blurb: 'Tap the button or the space bar fast. Every tap moves you forward; the other reindeer run on their own.',
      easy: 'Short', normal: 'Medium', hard: 'Long', start: 'Start', best: 'Best:',
      go: 'Run!', restart: 'Restart', again: 'Play again', win: 'You won the race!', lose: 'You lost the race',
      place: 'Your place', you: 'You', rival1: 'Reindeer 1', rival2: 'Reindeer 2', score: 'Score', time: 'Time', lane: 'Race track' }
  };
  var S = { lang: 'ar', mode: 'normal', dist: 60, step: 2, a: 6.6, b: 5.6, me: 0, r1: 0, r2: 0,
            t0: 0, raf: null, last: 0, live: false, over: false, el: null, ctx: null };

  function L(k) { var d = T[S.lang] || T.ar; return d[k] !== undefined ? d[k] : k; }
  function best() { try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; } }
  function saveBest(v) { try { if (v > best()) { localStorage.setItem(BEST_KEY, String(v)); } } catch (e) {} }
  function maxScore() { return WIN + TIME_BONUS; }
  function q(s) { return S.el ? S.el.querySelector(s) : null; }
  function qa(s) { return S.el ? Array.prototype.slice.call(S.el.querySelectorAll(s)) : []; }
  function screen(n) { qa('.r-screen').forEach(function (e) { e.hidden = e.getAttribute('data-screen') !== n; }); }
  function setBest() { qa('[data-best]').forEach(function (e) { e.textContent = String(best()); }); }
  function emit(name, d) {
    if (!S.el) { return; }
    d = d || {}; d.game = GAME;
    try { S.el.dispatchEvent(new CustomEvent('xmas:' + name, { detail: d, bubbles: true })); } catch (e) {}
  }
  var SPRITE = '<svg width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true" focusable="false">' +
    '<symbol id="xmr-deer" viewBox="0 0 24 24"><path d="M12 8.6c2 0 3.4 1.6 3.4 3.8 0 3.4-1.4 6-3.4 6s-3.4-2.6-3.4-6c0-2.2 1.4-3.8 3.4-3.8z"/><path d="M9.4 8.2 7.4 5.6M7.4 5.6 5.4 5M7.4 5.6 6.8 3.6"/><path d="M14.6 8.2l2-2.6M16.6 5.6l2-.6M16.6 5.6l.6-2"/><path d="M10.6 11.4v.01M13.4 11.4v.01"/></symbol>' +
    '<symbol id="xmr-trophy" viewBox="0 0 24 24"><path d="M8 4h8v5.2a4 4 0 0 1-8 0z"/><path d="M8 5.4H5.4v1.8A3.2 3.2 0 0 0 8.6 10.4"/><path d="M16 5.4h2.6v1.8a3.2 3.2 0 0 1-3.2 3.2"/><path d="M12 13.2V17"/><path d="M9.8 17h4.4l.6 3.2H9.2z"/></symbol>' +
    '<symbol id="xmr-flag" viewBox="0 0 24 24"><path d="M6 3v18"/><path d="M6 4.6h11l-2 4 2 4H6"/></symbol>' +
    '</svg>';
  function template() {
    return SPRITE +
    '<div class="r-panel r-screen" data-screen="start"><div class="r-hero">' +
      '<svg class="r-art r-ico" aria-hidden="true"><use href="#xmr-deer"/></svg>' +
      '<h2 data-i18n="pick"></h2><p data-i18n="blurb"></p>' +
      '<div class="r-pick">' +
        '<button class="r-btn r-btn--ghost" type="button" data-mode="easy" data-i18n="easy"></button>' +
        '<button class="r-btn" type="button" data-mode="normal" data-i18n="normal"></button>' +
        '<button class="r-btn r-btn--ghost" type="button" data-mode="hard" data-i18n="hard"></button>' +
      '</div>' +
      '<button class="r-btn" type="button" data-act="start" data-i18n="start"></button>' +
      '<p class="r-note" style="margin-top:12px"><span data-i18n="best"></span> <b data-best style="color:var(--r-gold);direction:ltr;display:inline-block">0</b></p>' +
    '</div></div>' +
    '<div class="r-panel r-screen" data-screen="play" hidden>' +
      '<div class="r-bar">' +
        '<span class="r-chip"><span data-i18n="place"></span> <b data-place>1</b></span>' +
        '<span class="r-chip"><span data-i18n="time"></span> <b data-time>0.0</b></span>' +
        '<span class="r-chip"><span data-i18n="score"></span> <b data-score>0</b></span>' +
      '</div>' +
      '<div class="r-track" data-track role="img">' +
        '<div class="r-lane"><span style="inset-inline-end:0"></span><svg class="r-runner" data-r1 aria-hidden="true"><use href="#xmr-deer"/></svg><em class="r-name" data-i18n="rival1"></em></div>' +
        '<div class="r-lane"><span style="inset-inline-end:0"></span><svg class="r-runner" data-r2 aria-hidden="true"><use href="#xmr-deer"/></svg><em class="r-name" data-i18n="rival2"></em></div>' +
        '<div class="r-lane"><span style="inset-inline-end:0"></span><svg class="r-runner me" data-me aria-hidden="true"><use href="#xmr-deer"/></svg><em class="r-name" data-i18n="you"></em></div>' +
      '</div>' +
      '<button class="r-btn r-big" type="button" data-act="tap" data-i18n="go"></button>' +
      '<div class="r-foot" style="margin-top:10px"><p class="r-note" data-note>&nbsp;</p>' +
        '<button class="r-btn r-btn--ghost" type="button" data-act="quit" data-i18n="restart"></button></div>' +
    '</div>' +
    '<div class="r-panel r-screen" data-screen="result" hidden><div class="r-hero">' +
      '<svg class="r-art r-ico" aria-hidden="true"><use href="#xmr-trophy"/></svg>' +
      '<h2 data-res-title></h2><div class="r-score" data-res-score>0</div>' +
      '<div class="r-stats">' +
        '<div class="r-stat"><b data-res-place>1</b><span data-i18n="place"></span></div>' +
        '<div class="r-stat"><b data-res-time>0.0</b><span data-i18n="time"></span></div>' +
        '<div class="r-stat"><b data-res-best>0</b><span data-i18n="best"></span></div>' +
      '</div>' +
      '<button class="r-btn" type="button" data-act="again" data-i18n="again"></button>' +
    '</div></div>';
  }

  function place() {
    var me = S.me, ahead = 0;
    if (S.r1 > me) { ahead++; }
    if (S.r2 > me) { ahead++; }
    return ahead + 1;
  }
  function paint() {
    var m = q('[data-me]'), a = q('[data-r1]'), b = q('[data-r2]');
    var pct = function (v) { return (4 + Math.min(1, v / S.dist) * 92) + '%'; };
    if (m) { m.style.left = pct(S.me); }
    if (a) { a.style.left = pct(S.r1); }
    if (b) { b.style.left = pct(S.r2); }
    var p = q('[data-place]'); if (p) { p.textContent = String(place()); }
    var t = q('[data-time]'); if (t) { t.textContent = ((Date.now() - S.t0) / 1000).toFixed(1); }
  }
  function loop(ts) {
    if (!S.live) { return; }
    if (!S.last) { S.last = ts; }
    var dt = Math.min(0.06, (ts - S.last) / 1000); S.last = ts;
    if (S.r1 < S.dist) { S.r1 = Math.min(S.dist, S.r1 + S.a * dt); }
    if (S.r2 < S.dist) { S.r2 = Math.min(S.dist, S.r2 + S.b * dt); }
    paint();
    if (S.r1 >= S.dist || S.r2 >= S.dist) { finish(); return; }
    S.raf = requestAnimationFrame(loop);
  }
  function stopLoop() { S.live = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = null; } }

  function start(mode) {
    if (mode && MODES[mode]) { S.mode = mode; }
    var m = MODES[S.mode];
    S.dist = m.dist; S.step = m.step; S.a = m.a; S.b = m.b;
    S.me = 0; S.r1 = 0; S.r2 = 0; S.over = false; S.last = 0; S.t0 = Date.now();
    screen('play');
    q('[data-note]').innerHTML = '&nbsp;';
    q('[data-score]').textContent = '0';
    paint();
    S.live = true; S.raf = requestAnimationFrame(loop);
    emit('start', { dist: S.dist, max: maxScore() });
  }

  function tap() {
    if (!S.live || S.over) { return; }
    S.me = Math.min(S.dist, S.me + S.step);
    paint();
    if (S.me >= S.dist) { finish(); }
  }

  function reward(sc) {
    try {
      if (!window.PTChristmas || typeof window.PTChristmas.reward !== 'function') { return; }
      var st = (typeof window.PTChristmas.state === 'function') ? window.PTChristmas.state() : null;
      window.PTChristmas.reward({ source: ID, awardId: 'reindeer-' + S.mode, seasonId: (st && st.start) || '', score: sc,
        proof: { place: place(), seconds: (Date.now() - S.t0) / 1000, dist: S.dist, max: maxScore() } });
    } catch (e) {}
  }

  function finish() {
    if (S.over) { return; }
    S.over = true;
    stopLoop();
    var p = place();
    var secs = (Date.now() - S.t0) / 1000;
    var bonus = p === 1 ? Math.max(0, Math.round(TIME_BONUS * Math.max(0, (14 - secs) / 14))) : 0;
    var sc = (p === 1 ? WIN : p === 2 ? SECOND : THIRD) + bonus;
    saveBest(sc); setBest();
    screen('result');
    q('[data-res-title]').textContent = p === 1 ? L('win') : L('lose');
    q('[data-res-score]').textContent = String(sc);
    q('[data-res-place]').textContent = String(p);
    q('[data-res-time]').textContent = secs.toFixed(1);
    q('[data-res-best]').textContent = String(best());
    emit('finish', { score: sc, max: maxScore(), place: p, seconds: secs, snowflakes: p === 1 ? 3 : p === 2 ? 2 : 1 });
    reward(sc);
  }

  function reset() { stopLoop(); S.over = false; screen('start'); setBest(); emit('reset', {}); }
  function applyLang() { qa('[data-i18n]').forEach(function (e) { e.textContent = L(e.getAttribute('data-i18n')); }); setBest(); }
  function onClick(e) {
    var b = e.target.closest('[data-act],[data-mode]');
    if (!b || !S.el.contains(b)) { return; }
    var act = b.getAttribute('data-act');
    if (act === 'start') { start(b.getAttribute('data-mode') || undefined); }
    else if (act === 'tap') { tap(); }
    else if (act === 'quit') { reset(); }
    else if (act === 'again') { reset(); start(); }
    else if (b.hasAttribute('data-mode')) {
      qa('[data-mode]').forEach(function (x) { x.className = 'r-btn' + (x === b ? '' : ' r-btn--ghost'); });
      S.mode = b.getAttribute('data-mode');
    }
  }
  function onKey(e) {
    if (!S.el || q('[data-screen="play"]').hidden) { return; }
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); tap(); }
  }
  function onLangChange() {
    var l = (window.PTLang && typeof window.PTLang.current === 'function') ? window.PTLang.current() : S.lang;
    if (l !== S.lang) { S.lang = l === 'en' ? 'en' : 'ar'; applyLang(); }
  }
  function ensureSheet() {
    var found = Array.prototype.some.call(document.querySelectorAll('link[rel="stylesheet"]'), function (l) {
      return (l.getAttribute('href') || '').indexOf('christmas-reindeer.css') !== -1; });
    if (found || !SELF) { return; }
    var link = document.createElement('link'); link.rel = 'stylesheet';
    link.href = SELF.replace(/systems\/christmas-reindeer\.js.*$/, 'systems/christmas-reindeer.css');
    document.head.appendChild(link);
  }
  function qaHooks() {
    if (!S.el) { return; }
    var m = /[?&]shot=(play|result)\b/.exec(location.search);
    if (m) {
      start('normal');
      if (m[1] === 'result') { S.r1 = S.dist; finish(); }
      else { for (var i = 0; i < 6; i++) { tap(); } }
    }
    if (/[?&]selftest=1/.test(location.search)) {
      var fin = null, out = {};
      S.el.addEventListener('xmas:finish', function (e) { fin = e.detail; });
      start('easy');
      while (!S.over) { tap(); }
      out.place = fin ? fin.place : 0; out.score = fin ? fin.score : 0; out.max = fin ? fin.max : 0;
      out.ok = !!fin && out.place === 1 && out.score >= 1000;
      var el = document.createElement('p'); el.id = 'xm-selftest';
      el.textContent = 'SELFTEST ' + JSON.stringify(out); S.el.appendChild(el);
      document.title = (out.ok ? 'SELFTEST-OK ' : 'SELFTEST-FAIL ') + out.score + '/' + out.max;
    }
  }
  function mount(ctx) {
    if (!onOwnPage()) { return; }
    ensureSheet();
    S.ctx = ctx; S.el = ctx.el;
    S.lang = (typeof ctx.lang === 'function' && ctx.lang() === 'en') ? 'en' : 'ar';
    S.el.classList.add('xm-race');
    S.el.innerHTML = template();
    S.el.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pt-lang-change', onLangChange);
    applyLang(); screen('start');
    emit('ready', { max: maxScore() });
    qaHooks();
  }
  function update(ctx) {
    if (!S.el) { return; }
    S.ctx = ctx;
    var l = (typeof ctx.lang === 'function' && ctx.lang() === 'en') ? 'en' : 'ar';
    if (l !== S.lang) { S.lang = l; applyLang(); }
  }
  function unmount() {
    stopLoop();
    if (S.el) { S.el.removeEventListener('click', onClick); S.el.innerHTML = ''; }
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('pt-lang-change', onLangChange);
    S.el = null; S.ctx = null;
  }

  /* ---- game registry for the world and the Daily Challenge ------------- */
  /* One list of every game this build ships, so a card can build a Play link
     without hardcoding a path. PTChristmas.page(id) wins when the engine knows
     a registered page; the url here is the fallback. */
  window.PTChristmasGames = window.PTChristmasGames || {};
  window.PTChristmasGames.list = function () {
    var base = [
      { id: 'trivia', url: 'xmas/games/trivia.html' },
      { id: 'memory', url: 'xmas/games/memory.html' },
      { id: 'gifthunt', url: 'xmas/games/gift-hunt.html' },
      { id: 'snowball', url: 'xmas/games/snowball.html' },
      { id: 'reindeer', url: 'xmas/games/reindeer.html' },
      { id: 'icepuzzle', url: 'xmas/games/ice-puzzle.html' },
      { id: 'riddles', url: 'xmas/games/riddles.html' },
      { id: 'song', url: 'xmas/games/guess-the-song.html' }
    ];
    return base.map(function (g) {
      var p = null;
      try { p = (window.PTChristmas && typeof window.PTChristmas.page === 'function') ? window.PTChristmas.page(g.id) : null; } catch (e) {}
      return { id: g.id, url: p || g.url };
    });
  };

  if (window.PTChristmas && typeof window.PTChristmas.register === 'function') {
    window.PTChristmas.register(ID, { mount: mount, update: update, unmount: unmount, page: 'xmas/games/reindeer.html' });
  }
  window.XmasGame = { id: ID, score: function () { return 0; }, max: maxScore, start: start, reset: reset,
    state: function () { return { me: S.me, r1: S.r1, r2: S.r2, dist: S.dist, over: S.over, best: best() }; },
    _tap: tap, _setRivals: function (a, b) { S.r1 = a; S.r2 = b; } };
})();
