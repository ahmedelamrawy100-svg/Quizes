/* Boss Rush — Christmas World / system: christmas-spotdiff
   "Find the Difference": two panels of the same snowy scene, drawn as SVG
   shapes in this file. Six shapes change between the panels; tap each one.
   Registers one mount into the element the engine hands it. */
(function () {
  'use strict';
  var ID = 'christmas-spotdiff';

  /* This game owns one page. The engine mounts page-surface systems from
     the config, so a page that is not ours must never get our markup. */
  var PAGE = 'find-the-difference.html';
  function onOwnPage() {
    try { return location.pathname.split('/').pop() === PAGE; } catch (e) { return true; }
  }
  var GAME = 'spotdiff';
  var SELF = (document.currentScript && document.currentScript.src) || '';
  var PER_FIND = 100, PER_WRONG = 20, FLOOR = 0, BEST_KEY = 'xmas.spotdiff.best';
  var T = {
    ar: { title: 'لاقي الفرق', blurb: 'الصورتين زي بعض إلا ٦ حاجات. دوس على كل فرق في أي صورة.',
      start: 'ابدأ', best: 'أفضل نتيجة:', found: 'لقيت واحد!', wrong: 'مش هنا', done: 'لقيتهم كلهم!', misses: 'غلطات', missOne: 'غلطة',
      again: 'العب تاني', restart: 'من الأول', foundLabel: 'فرق', score: 'نقاط', time: 'وقت',
      panelA: 'الصورة أ', panelB: 'الصورة ب', total: 'الفرق' },
    en: { title: 'Find the Difference', blurb: 'The two pictures match except for six things. Tap each difference on either picture.',
      start: 'Start', best: 'Best:', found: 'Found one!', wrong: 'Not here', done: 'All six found!', misses: 'misses', missOne: 'miss',
      again: 'Play again', restart: 'Restart', foundLabel: 'Found', score: 'Score', time: 'Time',
      panelA: 'Picture A', panelB: 'Picture B', total: 'Differences' }
  };
  var S = { lang: 'ar', found: {}, wrong: 0, t0: 0, timer: null, seconds: 0, live: false, el: null, ctx: null };

  /* the six differences: id, hotspot centre and radius in viewBox units (320x240) */
  var D = [
    { id: 'moon', cx: 268, cy: 44, r: 26 },
    { id: 'star', cx: 60, cy: 40, r: 22 },
    { id: 'bauble', cx: 96, cy: 150, r: 20 },
    { id: 'hat', cx: 160, cy: 146, r: 22 },
    { id: 'window', cx: 240, cy: 176, r: 24 },
    { id: 'ribbon', cx: 60, cy: 206, r: 22 }
  ];

  function L(k) { var d = T[S.lang] || T.ar; return d[k] !== undefined ? d[k] : k; }
  function best() { try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; } }
  function saveBest(v) { try { if (v > best()) { localStorage.setItem(BEST_KEY, String(v)); } } catch (e) {} }
  function maxScore() { return D.length * PER_FIND; }
  function score() { return Math.max(FLOOR, Object.keys(S.found).length * PER_FIND - S.wrong * PER_WRONG); }
  function q(s) { return S.el ? S.el.querySelector(s) : null; }
  function qa(s) { return S.el ? Array.prototype.slice.call(S.el.querySelectorAll(s)) : []; }
  function screen(n) { qa('.q-screen').forEach(function (e) { e.hidden = e.getAttribute('data-screen') !== n; }); }
  function setBest() { qa('[data-best]').forEach(function (e) { e.textContent = String(best()); }); }
  function emit(name, d) {
    if (!S.el) { return; }
    d = d || {}; d.game = GAME;
    try { S.el.dispatchEvent(new CustomEvent('xmas:' + name, { detail: d, bubbles: true })); } catch (e) {}
  }
  function mmss(s) { var m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }

  /* ---- the scene, drawn twice: alt=false is picture A, alt=true is B --- */
  function scene(alt) {
    var sky = '<rect x="0" y="0" width="320" height="240" fill="#0C1526"/>';
    var moon = alt
      ? '<circle cx="268" cy="44" r="17" fill="#F6E7B8"/><circle cx="258" cy="40" r="15" fill="#0C1526"/>'
      : '<circle cx="268" cy="44" r="17" fill="#F6E7B8"/>';
    var stars = '<circle cx="120" cy="30" r="2" fill="#EAF6FF"/><circle cx="200" cy="22" r="2" fill="#EAF6FF"/>' +
      (alt ? '<circle cx="60" cy="40" r="4" fill="#EAF6FF"/><circle cx="236" cy="62" r="2" fill="#EAF6FF"/>'
           : '<circle cx="236" cy="62" r="2" fill="#EAF6FF"/>');
    var ground = '<path d="M0 196c40-14 74 8 110 2s66-16 104-6 76 12 106 4v44H0z" fill="#EAF6FF"/>';
    var tree = '<rect x="92" y="150" width="8" height="46" fill="#6B4A2F"/>' +
      '<path d="M96 96 62 156h68z" fill="#0F4A35"/><path d="M96 74 68 128h56z" fill="#12654A"/>' +
      (alt ? '<circle cx="96" cy="150" r="5" fill="#F3C777"/>' : '<circle cx="96" cy="150" r="5" fill="#A3122B"/>');
    var snowman = '<circle cx="160" cy="196" r="22" fill="#F7FAFF"/><circle cx="160" cy="162" r="15" fill="#F7FAFF"/>' +
      '<circle cx="155" cy="159" r="1.8" fill="#0C1526"/><circle cx="165" cy="159" r="1.8" fill="#0C1526"/>' +
      '<path d="M160 164l7 3-7 3z" fill="#E8853A"/>' +
      (alt ? '<path d="M146 148h28l-4-9h-20z" fill="#A3122B"/>'
           : '<path d="M146 148h28l-4-9h-20z" fill="#A3122B"/><rect x="145" y="144" width="30" height="4" fill="#F3C777"/>');
    var house = '<rect x="206" y="150" width="72" height="52" fill="#12314A"/><path d="M200 150l42-30 42 30z" fill="#A3122B"/>' +
      '<rect x="236" y="176" width="16" height="26" fill="#0C1526"/>' +
      (alt ? '<rect x="212" y="162" width="14" height="14" fill="#F3C777"/>'
           : '<rect x="212" y="162" width="14" height="14" fill="#F3C777"/><rect x="262" y="162" width="14" height="14" fill="#F3C777"/>');
    var gift = '<rect x="44" y="196" width="34" height="26" rx="3" fill="#0F4A35"/>' +
      (alt ? '<rect x="58" y="196" width="6" height="26" fill="#F3C777"/>' : '<rect x="58" y="196" width="6" height="26" fill="#EAF6FF"/>') +
      '<rect x="44" y="206" width="34" height="5" fill="#F3C777"/>';
    return '<svg viewBox="0 0 320 240" role="img" aria-label="' + L(alt ? 'panelB' : 'panelA') + '">' +
      sky + moon + stars + ground + tree + snowman + house + gift + '</svg>';
  }

  var SPRITE = '<svg width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true" focusable="false">' +
    '<symbol id="xms2-note" viewBox="0 0 24 24"><circle cx="7" cy="17" r="2.6"/><circle cx="17" cy="15" r="2.6"/><path d="M9.6 17V6.4l10-2v10.2"/></symbol>' +
    '<symbol id="xms2-trophy" viewBox="0 0 24 24"><path d="M8 4h8v5.2a4 4 0 0 1-8 0z"/><path d="M8 5.4H5.4v1.8A3.2 3.2 0 0 0 8.6 10.4"/><path d="M16 5.4h2.6v1.8a3.2 3.2 0 0 1-3.2 3.2"/><path d="M12 13.2V17"/><path d="M9.8 17h4.4l.6 3.2H9.2z"/></symbol>' +
    '</svg>';
  function template() {
    var hots = D.map(function (d) {
      return '<button class="d-hot" type="button" data-hot="' + d.id + '" ' +
        'style="left:' + ((d.cx - d.r) / 320 * 100) + '%;top:' + ((d.cy - d.r) / 240 * 100) + '%;' +
        'width:' + (d.r * 2 / 320 * 100) + '%;height:' + (d.r * 2 / 240 * 100) + '%" ' +
        'aria-label="' + L('foundLabel') + '"></button>';
    }).join('');
    return SPRITE + '<div class="q-panel q-screen" data-screen="start"><div class="q-hero">' +
      '<svg class="q-art q-ico" aria-hidden="true"><use href="#xms2-note"/></svg>' +
      '<h2 data-i18n="title"></h2><p data-i18n="blurb"></p>' +
      '<button class="q-btn" type="button" data-act="start" data-i18n="start"></button>' +
      '<p class="q-note" style="margin-top:12px"><span data-i18n="best"></span> <b data-best style="color:var(--q-gold);direction:ltr;display:inline-block">0</b></p>' +
    '</div></div>' +
    '<div class="q-panel q-screen" data-screen="play" hidden>' +
      '<div class="q-bar">' +
        '<span class="q-chip"><span data-i18n="foundLabel"></span> <b data-found>0/6</b></span>' +
        '<span class="q-chip"><span data-i18n="time"></span> <b data-time>0:00</b></span>' +
        '<span class="q-chip"><span data-i18n="score"></span> <b data-score>600</b></span>' +
      '</div>' +
      '<div class="d-panels">' +
        '<div class="d-panel" data-panel="0">' + scene(false) + hots + '</div>' +
        '<div class="d-panel" data-panel="1">' + scene(true) + hots + '</div>' +
      '</div>' +
      '<div class="q-foot"><p class="q-note" data-note>&nbsp;</p>' +
        '<button class="q-btn q-btn--ghost" type="button" data-act="quit" data-i18n="restart"></button></div>' +
    '</div>' +
    '<div class="q-panel q-screen" data-screen="result" hidden><div class="q-hero">' +
      '<svg class="q-art q-ico" aria-hidden="true"><use href="#xms2-trophy"/></svg>' +
      '<h2 data-res-title></h2><p class="q-note" data-res-sub style="margin:0 0 6px"></p><div class="q-score" data-res-score>0</div>' +
      '<div class="q-stats">' +
        '<div class="q-stat"><b data-res-found>0</b><span data-i18n="total"></span></div>' +
        '<div class="q-stat"><b data-res-time>0:00</b><span data-i18n="time"></span></div>' +
        '<div class="q-stat"><b data-res-best>0</b><span data-i18n="best"></span></div>' +
      '</div>' +
      '<button class="q-btn" type="button" data-act="again" data-i18n="again"></button>' +
    '</div></div>';
  }

  function startTimer() {
    stopTimer();
    S.timer = setInterval(function () {
      S.seconds = Math.floor((Date.now() - S.t0) / 1000);
      var e = q('[data-time]'); if (e) { e.textContent = mmss(S.seconds); }
    }, 500);
  }
  function stopTimer() { if (S.timer) { clearInterval(S.timer); S.timer = null; } }

  function start() {
    S.found = {}; S.wrong = 0; S.seconds = 0; S.t0 = Date.now(); S.live = true;
    screen('play');
    qa('.d-hot').forEach(function (b) { b.classList.remove('found'); b.disabled = false; });
    q('[data-found]').textContent = '0/' + D.length;
    q('[data-score]').textContent = String(maxScore());
    q('[data-note]').innerHTML = '&nbsp;';
    startTimer();
    emit('start', { max: maxScore() });
  }

  function tap(id) {
    if (!S.live || S.found[id]) { return; }
    if (!D.some(function (d) { return d.id === id; })) { return; }
    S.found[id] = true;
    qa('.d-hot[data-hot="' + id + '"]').forEach(function (b) { b.classList.add('found'); b.disabled = true; });
    q('[data-found]').textContent = Object.keys(S.found).length + '/' + D.length;
    q('[data-score]').textContent = String(score());
    q('[data-note]').textContent = L('found');
    emit('score', { score: score(), max: maxScore(), found: Object.keys(S.found).length, total: D.length });
    if (Object.keys(S.found).length === D.length) { finish(); }
  }
  function miss() {
    if (!S.live) { return; }
    S.wrong += 1;
    q('[data-score]').textContent = String(score());
    q('[data-note]').textContent = L('wrong') + ' \u200E-' + PER_WRONG;
  }

  function reward(sc) {
    try {
      if (!window.PTChristmas || typeof window.PTChristmas.reward !== 'function') { return; }
      var st = (typeof window.PTChristmas.state === 'function') ? window.PTChristmas.state() : null;
      window.PTChristmas.reward({ source: ID, awardId: 'spotdiff', seasonId: (st && st.start) || '', score: sc,
        proof: { found: Object.keys(S.found).length, total: D.length, wrong: S.wrong, seconds: S.seconds, max: maxScore() } });
    } catch (e) {}
  }

  function finish() {
    S.live = false; stopTimer();
    var sc = score();
    saveBest(sc); setBest();
    screen('result');
    q('[data-res-title]').textContent = L('done');
    q('[data-res-sub]').textContent = Object.keys(S.found).length + '/' + D.length + ' \u00B7 ' + S.wrong + ' ' + (S.wrong === 1 ? L('missOne') : L('misses'));
    q('[data-res-score]').textContent = String(sc);
    q('[data-res-found]').textContent = Object.keys(S.found).length + '/' + D.length;
    q('[data-res-time]').textContent = mmss(S.seconds);
    q('[data-res-best]').textContent = String(best());
    emit('finish', { score: sc, max: maxScore(), found: Object.keys(S.found).length, total: D.length,
                     wrong: S.wrong, seconds: S.seconds, snowflakes: 2 });
    reward(sc);
  }
  function reset() { S.live = false; stopTimer(); screen('start'); setBest(); emit('reset', {}); }
  function applyLang() { qa('[data-i18n]').forEach(function (e) { e.textContent = L(e.getAttribute('data-i18n')); }); setBest(); }
  function onClick(e) {
    var hot = e.target.closest('.d-hot');
    var b = e.target.closest('[data-act]');
    if (hot && S.el.contains(hot)) { tap(hot.getAttribute('data-hot')); return; }
    if (!b || !S.el.contains(b)) {
      if (S.live && e.target.closest('.d-panel')) { miss(); }
      return;
    }
    var act = b.getAttribute('data-act');
    if (act === 'start') { start(); }
    else if (act === 'quit') { reset(); }
    else if (act === 'again') { reset(); start(); }
  }
  function onLangChange() {
    var l = (window.PTLang && typeof window.PTLang.current === 'function') ? window.PTLang.current() : S.lang;
    if (l !== S.lang) { S.lang = l === 'en' ? 'en' : 'ar'; applyLang(); }
  }
  function ensureSheet() {
    var found = Array.prototype.some.call(document.querySelectorAll('link[rel="stylesheet"]'), function (l) {
      return (l.getAttribute('href') || '').indexOf('christmas-spotdiff.css') !== -1; });
    if (found || !SELF) { return; }
    var link = document.createElement('link'); link.rel = 'stylesheet';
    link.href = SELF.replace(/systems\/christmas-spotdiff\.js.*$/, 'systems/christmas-spotdiff.css');
    document.head.appendChild(link);
  }
  function qaHooks() {
    if (!S.el) { return; }
    var m = /[?&]shot=(play|result)\b/.exec(location.search);
    if (m) {
      start();
      if (m[1] === 'result') { D.slice(0, 5).forEach(function (d) { tap(d.id); }); miss(); tap(D[5].id); }
      else { tap(D[0].id); tap(D[1].id); miss(); }
    }
    if (/[?&]selftest=1/.test(location.search)) {
      var fin = null, out = {};
      S.el.addEventListener('xmas:finish', function (e) { fin = e.detail; });
      start(); D.forEach(function (d) { tap(d.id); });
      out.found = fin ? fin.found : 0; out.score = fin ? fin.score : 0; out.max = fin ? fin.max : 0;
      out.ok = !!fin && out.found === 6 && out.score === out.max;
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
    S.el.classList.add('xm-diff');
    S.el.innerHTML = template();
    S.el.addEventListener('click', onClick);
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
    stopTimer();
    if (S.el) { S.el.removeEventListener('click', onClick); S.el.innerHTML = ''; }
    document.removeEventListener('pt-lang-change', onLangChange);
    S.el = null; S.ctx = null;
  }
  window.PTChristmasGames = window.PTChristmasGames || {};
  window.PTChristmasGames.list = function () {
    var base = [
      { id: 'trivia', url: 'xmas/games/trivia.html' }, { id: 'memory', url: 'xmas/games/memory.html' },
      { id: 'gifthunt', url: 'xmas/games/gift-hunt.html' }, { id: 'snowball', url: 'xmas/games/snowball.html' },
      { id: 'reindeer', url: 'xmas/games/reindeer.html' }, { id: 'icepuzzle', url: 'xmas/games/ice-puzzle.html' },
      { id: 'riddles', url: 'xmas/games/riddles.html' }, { id: 'song', url: 'xmas/games/guess-the-song.html' }
      /* spotdiff is built and registered but kept out of the rotation on purpose:
         add { id: 'spotdiff', url: 'xmas/games/find-the-difference.html' } here when
         the world wants it playable. */
    ];
    return base.map(function (g) {
      var p = null;
      try { p = (window.PTChristmas && typeof window.PTChristmas.page === 'function') ? window.PTChristmas.page(g.id) : null; } catch (e) {}
      return { id: g.id, url: p || g.url };
    });
  };
  if (window.PTChristmas && typeof window.PTChristmas.register === 'function') {
    window.PTChristmas.register(ID, { mount: mount, update: update, unmount: unmount, page: 'xmas/games/find-the-difference.html' });
  }
  window.XmasGame = { id: ID, score: score, max: maxScore, start: start, reset: reset,
    state: function () { return { found: Object.keys(S.found).length, wrong: S.wrong, seconds: S.seconds, best: best() }; },
    _tap: tap };
})();
