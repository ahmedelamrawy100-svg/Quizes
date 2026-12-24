/* Boss Rush — Christmas World / system: christmas-snowball
   "Snowball Fight": time the throw. A marker sweeps the meter; stop it inside
   the zone and the closer to the middle, the more it scores. Eight throws.
   Registers one mount into the element the engine hands it. */
(function () {
  'use strict';
  var ID = 'christmas-snowball';

  /* This game owns one page. The engine mounts page-surface systems from
     the config, so a page that is not ours must never get our markup. */
  var PAGE = 'snowball.html';
  function onOwnPage() {
    try { return location.pathname.split('/').pop() === PAGE; } catch (e) { return true; }
  }
  var GAME = 'snowball';
  var SELF = (document.currentScript && document.currentScript.src) || '';
  var MODES = { easy: { rounds: 6, half: 18 }, normal: { rounds: 8, half: 14 }, hard: { rounds: 10, half: 10 } };
  var PER_HIT = 100, BEST_KEY = 'xmas.snowball.best';
  var T = {
    ar: { pick: 'اختار المستوى', blurb: 'المؤشر بيمشي على الشريط. وقّفه جوّه المنطقة الذهبية، وكل ما تقرب من النص النقاط تزيد.',
      easy: '٦ رميات', normal: '٨ رميات', hard: '١٠ رميات', start: 'ابدأ', best: 'أفضل نتيجة:',
      round: 'رمية', score: 'نقاط', throw: 'ارمِ', restart: 'من الأول', again: 'العب تاني',
      hit: 'إصابة! +', miss: 'بره المنطقة', done: 'خلصت الرميات', perfect: 'كلها في النص!',
      total: 'الرميات', hits: 'إصابات', aim: 'شريط التصويب' },
    en: { pick: 'Pick a level', blurb: 'The marker sweeps the bar. Stop it inside the golden zone; the closer to the middle, the more it scores.',
      easy: '6 throws', normal: '8 throws', hard: '10 throws', start: 'Start', best: 'Best:',
      round: 'Throw', score: 'Score', throw: 'Throw', restart: 'Restart', again: 'Play again',
      hit: 'Hit! +', miss: 'Outside the zone', done: 'Out of snowballs', perfect: 'All dead centre!',
      total: 'Throws', hits: 'Hits', aim: 'Aim bar' }
  };
  var S = { lang: 'ar', mode: 'normal', rounds: 8, half: 14, round: 0, score: 0, hits: 0,
            pos: 0, dir: 1, raf: null, last: 0, live: false, el: null, ctx: null };

  function L(k) { var d = T[S.lang] || T.ar; return d[k] !== undefined ? d[k] : k; }
  function best() { try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; } }
  function saveBest(v) { try { if (v > best()) { localStorage.setItem(BEST_KEY, String(v)); } } catch (e) {} }
  function maxScore() { return S.rounds * PER_HIT; }
  function q(s) { return S.el ? S.el.querySelector(s) : null; }
  function qa(s) { return S.el ? Array.prototype.slice.call(S.el.querySelectorAll(s)) : []; }
  function screen(n) { qa('.s-screen').forEach(function (e) { e.hidden = e.getAttribute('data-screen') !== n; }); }
  function setBest() { qa('[data-best]').forEach(function (e) { e.textContent = String(best()); }); }
  function emit(name, d) {
    if (!S.el) { return; }
    d = d || {}; d.game = GAME;
    try { S.el.dispatchEvent(new CustomEvent('xmas:' + name, { detail: d, bubbles: true })); } catch (e) {}
  }
  var SPRITE = '<svg width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true" focusable="false">' +
    '<symbol id="xms-snowman" viewBox="0 0 24 24"><circle cx="12" cy="16" r="4.8"/><circle cx="12" cy="9.2" r="3"/><path d="M9.2 5.6h5.6M9.6 5.6V4.2h4.8v1.4"/><path d="M10.8 8.8v.01M13.2 8.8v.01"/><path d="M4.4 12.4 7.4 14M19.6 12.4 16.6 14"/><path d="M12 12.2v3.6"/></symbol>' +
    '<symbol id="xms-trophy" viewBox="0 0 24 24"><path d="M8 4h8v5.2a4 4 0 0 1-8 0z"/><path d="M8 5.4H5.4v1.8A3.2 3.2 0 0 0 8.6 10.4"/><path d="M16 5.4h2.6v1.8a3.2 3.2 0 0 1-3.2 3.2"/><path d="M12 13.2V17"/><path d="M9.8 17h4.4l.6 3.2H9.2z"/></symbol>' +
    '<symbol id="xms-snow" viewBox="0 0 24 24"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/></symbol>' +
    '</svg>';
  function template() {
    return SPRITE +
    '<div class="s-panel s-screen" data-screen="start"><div class="s-hero">' +
      '<svg class="s-art s-ico" aria-hidden="true"><use href="#xms-snowman"/></svg>' +
      '<h2 data-i18n="pick"></h2><p data-i18n="blurb"></p>' +
      '<div class="s-pick">' +
        '<button class="s-btn s-btn--ghost" type="button" data-mode="easy" data-i18n="easy"></button>' +
        '<button class="s-btn" type="button" data-mode="normal" data-i18n="normal"></button>' +
        '<button class="s-btn s-btn--ghost" type="button" data-mode="hard" data-i18n="hard"></button>' +
      '</div>' +
      '<button class="s-btn" type="button" data-act="start" data-i18n="start"></button>' +
      '<p class="s-note" style="margin-top:12px"><span data-i18n="best"></span> <b data-best style="color:var(--s-gold);direction:ltr;display:inline-block">0</b></p>' +
    '</div></div>' +
    '<div class="s-panel s-screen" data-screen="play" hidden>' +
      '<div class="s-bar">' +
        '<span class="s-chip"><span data-i18n="round"></span> <b data-round>1/8</b></span>' +
        '<span class="s-chip"><span data-i18n="hits"></span> <b data-hits>0</b></span>' +
        '<span class="s-chip"><span data-i18n="score"></span> <b data-score>0</b></span>' +
      '</div>' +
      '<div class="s-stage">' +
        '<svg class="s-target s-ico" data-target aria-hidden="true"><use href="#xms-snowman"/></svg>' +
        '<div class="s-meter" data-meter role="img"><span class="s-zone" data-zone></span><span class="s-mark" data-mark></span></div>' +
      '</div>' +
      '<div class="s-foot"><p class="s-note" data-note>&nbsp;</p>' +
        '<button class="s-btn" type="button" data-act="throw" data-i18n="throw"></button></div>' +
    '</div>' +
    '<div class="s-panel s-screen" data-screen="result" hidden><div class="s-hero">' +
      '<svg class="s-art s-ico" aria-hidden="true"><use href="#xms-trophy"/></svg>' +
      '<h2 data-res-title></h2><div class="s-score" data-res-score>0</div>' +
      '<div class="s-stats">' +
        '<div class="s-stat"><b data-res-hits>0</b><span data-i18n="hits"></span></div>' +
        '<div class="s-stat"><b data-res-total>0</b><span data-i18n="total"></span></div>' +
        '<div class="s-stat"><b data-res-best>0</b><span data-i18n="best"></span></div>' +
      '</div>' +
      '<button class="s-btn" type="button" data-act="again" data-i18n="again"></button>' +
    '</div></div>';
  }

  function paintZone() {
    var z = q('[data-zone]');
    if (z) { z.style.width = (S.half * 2) + '%'; }
    var m = q('[data-mark]');
    if (m) { m.style.left = S.pos + '%'; }
  }
  function loop(ts) {
    if (!S.live) { return; }
    if (!S.last) { S.last = ts; }
    var dt = Math.min(0.05, (ts - S.last) / 1000); S.last = ts;
    S.pos += S.dir * (34 + S.round * 2) * dt;
    if (S.pos >= 100) { S.pos = 100; S.dir = -1; }
    if (S.pos <= 0) { S.pos = 0; S.dir = 1; }
    var m = q('[data-mark]'); if (m) { m.style.left = S.pos + '%'; }
    S.raf = requestAnimationFrame(loop);
  }
  function stopLoop() { S.live = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = null; } }

  function start(mode) {
    if (mode && MODES[mode]) { S.mode = mode; }
    var m = MODES[S.mode];
    S.rounds = m.rounds; S.half = m.half; S.round = 0; S.score = 0; S.hits = 0;
    S.pos = 0; S.dir = 1; S.last = 0;
    screen('play');
    q('[data-round]').textContent = '1/' + S.rounds;
    q('[data-hits]').textContent = '0';
    q('[data-score]').textContent = '0';
    q('[data-note]').innerHTML = '&nbsp;';
    paintZone();
    S.live = true; S.raf = requestAnimationFrame(loop);
    emit('start', { rounds: S.rounds, max: maxScore() });
  }

  function throwBall() {
    if (!S.live) { return; }
    var dist = Math.abs(S.pos - 50);
    var hit = dist <= S.half;
    var gained = hit ? Math.max(10, Math.round(PER_HIT * (1 - dist / S.half))) : 0;
    S.score += gained; if (hit) { S.hits += 1; }
    S.round += 1;
    var t = q('[data-target]');
    if (t) { t.classList.add('hit'); setTimeout(function () { if (t) { t.classList.remove('hit'); } }, 260); }
    q('[data-score]').textContent = String(S.score);
    q('[data-hits]').textContent = String(S.hits);
    q('[data-note]').textContent = hit ? L('hit') + gained : L('miss');
    emit('score', { score: S.score, max: maxScore(), round: S.round, rounds: S.rounds, hits: S.hits });
    if (S.round >= S.rounds) { finish(); return; }
    q('[data-round]').textContent = (S.round + 1) + '/' + S.rounds;
    S.half = Math.max(6, S.half - 1);
    paintZone();
  }

  function reward(sc) {
    try {
      if (!window.PTChristmas || typeof window.PTChristmas.reward !== 'function') { return; }
      var st = (typeof window.PTChristmas.state === 'function') ? window.PTChristmas.state() : null;
      window.PTChristmas.reward({ source: ID, awardId: 'snowball-' + S.mode, seasonId: (st && st.start) || '', score: sc,
        proof: { hits: S.hits, rounds: S.rounds, max: maxScore() } });
    } catch (e) {}
  }

  function finish() {
    stopLoop();
    saveBest(S.score); setBest();
    screen('result');
    q('[data-res-score]').textContent = String(S.score);
    q('[data-res-hits]').textContent = String(S.hits);
    q('[data-res-total]').textContent = String(S.rounds);
    q('[data-res-best]').textContent = String(best());
    q('[data-res-title]').textContent = S.hits === S.rounds ? L('perfect') : L('done');
    emit('finish', { score: S.score, max: maxScore(), hits: S.hits, rounds: S.rounds, snowflakes: S.hits });
    reward(S.score);
  }

  function reset() { stopLoop(); S.round = 0; S.score = 0; S.hits = 0; screen('start'); setBest(); emit('reset', {}); }

  function applyLang() { qa('[data-i18n]').forEach(function (e) { e.textContent = L(e.getAttribute('data-i18n')); }); setBest(); }

  function onClick(e) {
    var b = e.target.closest('[data-act],[data-mode]');
    if (!b || !S.el.contains(b)) { return; }
    var act = b.getAttribute('data-act');
    if (act === 'start') { start(b.getAttribute('data-mode') || undefined); }
    else if (act === 'throw') { throwBall(); }
    else if (act === 'quit') { reset(); }
    else if (act === 'again') { reset(); start(); }
    else if (b.hasAttribute('data-mode')) {
      qa('[data-mode]').forEach(function (x) { x.className = 's-btn' + (x === b ? '' : ' s-btn--ghost'); });
      S.mode = b.getAttribute('data-mode');
    }
  }
  function onKey(e) {
    if (!S.el || q('[data-screen="play"]').hidden) { return; }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); throwBall(); }
  }
  function onLangChange() {
    var l = (window.PTLang && typeof window.PTLang.current === 'function') ? window.PTLang.current() : S.lang;
    if (l !== S.lang) { S.lang = l === 'en' ? 'en' : 'ar'; applyLang(); }
  }
  function ensureSheet() {
    var found = Array.prototype.some.call(document.querySelectorAll('link[rel="stylesheet"]'), function (l) {
      return (l.getAttribute('href') || '').indexOf('christmas-snowball.css') !== -1; });
    if (found || !SELF) { return; }
    var link = document.createElement('link'); link.rel = 'stylesheet';
    link.href = SELF.replace(/systems\/christmas-snowball\.js.*$/, 'systems/christmas-snowball.css');
    document.head.appendChild(link);
  }
  function qaHooks() {
    if (!S.el) { return; }
    var m = /[?&]shot=(play|result)\b/.exec(location.search);
    if (m) {
      start('normal');
      if (m[1] === 'result') { S.pos = 50; throwBall(); S.pos = 54; throwBall(); while (S.live) { S.pos = 50; throwBall(); } }
      else { S.pos = 50; throwBall(); }
    }
    if (/[?&]selftest=1/.test(location.search)) {
      var fin = null, out = {};
      S.el.addEventListener('xmas:finish', function (e) { fin = e.detail; });
      start('easy');
      while (S.live) { S.pos = 50; throwBall(); }
      out.score = fin ? fin.score : 0; out.hits = fin ? fin.hits : 0; out.max = fin ? fin.max : 0;
      out.ok = !!fin && out.hits === 6 && out.score === out.max;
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
    S.el.classList.add('xm-snow');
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
    window.PTChristmas.register(ID, { mount: mount, update: update, unmount: unmount, page: 'xmas/games/snowball.html' });
  }
  window.XmasGame = { id: ID, score: function () { return S.score; }, max: maxScore, start: start, reset: reset,
    state: function () { return { score: S.score, max: maxScore(), round: S.round, hits: S.hits, best: best() }; },
    _throw: throwBall, _aim: function (p) { S.pos = p; } };
})();
