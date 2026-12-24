/* ==========================================================================
   Boss Rush — Christmas World / system: christmas-gifthunt
   "Gift Hunt": gifts are hidden in the snow. Dig a tile and it tells you how
   many gifts sit in the eight tiles around it. Find them all before the digs
   run out. Registers one mount into the element the engine hands it.

   Cost: DOM only. No canvas, no images, no audio, no fonts.
   ========================================================================== */
(function () {
  'use strict';
  var ID = 'christmas-gifthunt';

  /* This game owns one page. The engine mounts page-surface systems from
     the config, so a page that is not ours must never get our markup. */
  var PAGE = 'gift-hunt.html';
  function onOwnPage() {
    try { return location.pathname.split('/').pop() === PAGE; } catch (e) { return true; }
  }
  var GAME = 'gifthunt';
  var SELF = (document.currentScript && document.currentScript.src) || '';
  var MODES = {
    easy:   { size: 5, gifts: 5,  digs: 12 },
    normal: { size: 6, gifts: 8,  digs: 14 },
    hard:   { size: 7, gifts: 12, digs: 18 }
  };
  var PER_GIFT = 100, PER_LEFT = 40;
  var BEST_KEY = 'xmas.gifthunt.best';

  var T = {
    ar: { title: 'البحث عن الهدايا', pick: 'اختار الملعب',
      blurb: 'الهدايا مدفونة في التلج. كل حفرة بتقولك كام هدية حوالين المربع. لمّ الهدايا كلها قبل ما الحفر تخلص.',
      easy: '٥×٥', normal: '٦×٦', hard: '٧×٧', hfield: 'حجم الملعب', start: 'ابدأ', best: 'أفضل نتيجة:',
      gifts: 'هدايا', digs: 'حفر', score: 'نقاط', restart: 'من الأول', again: 'العب تاني',
      found: 'لقيت هدية!', near: 'هدايا حوالين المكان ده: ', none: 'مفيش حواليك هدايا',
      win: 'لمّيت الهدايا كلها!', lose: 'الحفر خلصت', winSub: 'خلصتها بـ', loseSub: 'لقيت',
      of: 'من', digsLeft: 'فاضل', tile: 'مربع متغطي', giftTile: 'هدية' },
    en: { title: 'Gift Hunt', pick: 'Pick a field',
      blurb: 'The gifts are buried in the snow. Every dig tells you how many gifts sit in the eight tiles around it. Find them all before the digs run out.',
      easy: '5×5', normal: '6×6', hard: '7×7', hfield: 'Field size', start: 'Start', best: 'Best:',
      gifts: 'Gifts', digs: 'Digs', score: 'Score', restart: 'Restart', again: 'Play again',
      found: 'Gift found!', near: 'Gifts around this spot: ', none: 'No gifts around here',
      win: 'All gifts found!', lose: 'Out of digs', winSub: 'Cleared in', loseSub: 'Found',
      of: 'of', digsLeft: 'left', tile: 'Covered tile', giftTile: 'Gift' }
  };

  var S = { lang: 'ar', mode: 'normal', size: 6, gifts: 8, digs: 14, digsLeft: 0, found: 0,
            cells: [], over: false, el: null, ctx: null, t0: 0 };

  function L(k) { var d = T[S.lang] || T.ar; return d[k] !== undefined ? d[k] : k; }
  function best() { try { return parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { return 0; } }
  function saveBest(v) { try { if (v > best()) { localStorage.setItem(BEST_KEY, String(v)); } } catch (e) {} }
  function score() { return S.found * PER_GIFT + (S.over && S.found === S.gifts ? S.digsLeft * PER_LEFT : 0); }
  function maxScore() { return S.gifts * PER_GIFT + (S.digs - S.gifts) * PER_LEFT; }
  function q(sel) { return S.el ? S.el.querySelector(sel) : null; }
  function qa(sel) { return S.el ? Array.prototype.slice.call(S.el.querySelectorAll(sel)) : []; }
  function screen(n) { qa('.h-screen').forEach(function (e) { e.hidden = e.getAttribute('data-screen') !== n; }); }
  function setBest() { qa('[data-best]').forEach(function (e) { e.textContent = String(best()); }); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function emit(name, d) {
    if (!S.el) { return; }
    d = d || {}; d.game = GAME;
    try { S.el.dispatchEvent(new CustomEvent('xmas:' + name, { detail: d, bubbles: true })); } catch (e) {}
  }

  var SPRITE = '<svg width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true" focusable="false">' +
    '<symbol id="xmh-gift" viewBox="0 0 24 24"><path d="M3.6 9.6h16.8v3.2H3.6z"/><path d="M5 12.8h14v7.6H5z"/><path d="M12 9.6v10.8"/><path d="M12 9.6C10.2 9.6 7.8 9 7.8 7.2a2.2 2.2 0 0 1 4.2-1 2.2 2.2 0 0 1 4.2 1c0 1.8-2.4 2.4-4.2 2.4z"/></symbol>' +
    '<symbol id="xmh-snow" viewBox="0 0 24 24"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><path d="M12 6.4 9.8 4.4M12 6.4l2.2-2M12 17.6l-2.2 2M12 17.6l2.2 2"/></symbol>' +
    '<symbol id="xmh-trophy" viewBox="0 0 24 24"><path d="M8 4h8v5.2a4 4 0 0 1-8 0z"/><path d="M8 5.4H5.4v1.8A3.2 3.2 0 0 0 8.6 10.4"/><path d="M16 5.4h2.6v1.8a3.2 3.2 0 0 1-3.2 3.2"/><path d="M12 13.2V17"/><path d="M9.8 17h4.4l.6 3.2H9.2z"/></symbol>' +
    '<symbol id="xmh-sad" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.4"/><path d="M8.8 15.4c1.8-1.8 4.6-1.8 6.4 0"/><path d="M9.4 9.6v.01M14.6 9.6v.01"/></symbol>' +
    '</svg>';

  function template() {
    return SPRITE +
    '<div class="h-panel h-screen" data-screen="start">' +
      '<div class="h-hero">' +
        '<svg class="h-art h-ico" aria-hidden="true"><use href="#xmh-gift"/></svg>' +
        '<h2 data-i18n="pick"></h2><p data-i18n="blurb"></p>' +
        '<p class="h-note" data-i18n="hfield" style="margin:0 0 6px"></p>' +
        '<div class="h-pick">' +
          '<button class="h-btn h-btn--ghost" type="button" data-mode="easy" data-i18n="easy"></button>' +
          '<button class="h-btn" type="button" data-mode="normal" data-i18n="normal"></button>' +
          '<button class="h-btn h-btn--ghost" type="button" data-mode="hard" data-i18n="hard"></button>' +
        '</div>' +
        '<button class="h-btn" type="button" data-act="start" data-i18n="start"></button>' +
        '<p class="h-note" style="margin-top:12px"><span data-i18n="best"></span> <b data-best style="color:var(--h-gold);direction:ltr;display:inline-block">0</b></p>' +
      '</div>' +
    '</div>' +
    '<div class="h-panel h-screen" data-screen="play" hidden>' +
      '<div class="h-bar">' +
        '<span class="h-chip"><span data-i18n="gifts"></span> <b data-found>0/8</b></span>' +
        '<span class="h-chip"><span data-i18n="digs"></span> <b data-digs>14</b></span>' +
        '<span class="h-chip"><span data-i18n="score"></span> <b data-score>0</b></span>' +
      '</div>' +
      '<div class="h-grid" data-grid role="grid"></div>' +
      '<div class="h-foot"><p class="h-note" data-note>&nbsp;</p>' +
        '<button class="h-btn h-btn--ghost" type="button" data-act="quit" data-i18n="restart"></button></div>' +
    '</div>' +
    '<div class="h-panel h-screen" data-screen="result" hidden>' +
      '<div class="h-hero">' +
        '<svg class="h-art h-ico" data-res-icon aria-hidden="true"><use href="#xmh-trophy"/></svg>' +
        '<h2 data-res-title></h2><p data-res-sub></p>' +
        '<div class="h-score" data-res-score>0</div>' +
        '<div class="h-stats">' +
          '<div class="h-stat"><b data-res-found>0</b><span data-i18n="gifts"></span></div>' +
          '<div class="h-stat"><b data-res-left>0</b><span data-i18n="digs"></span></div>' +
          '<div class="h-stat"><b data-res-best>0</b><span data-i18n="best"></span></div>' +
        '</div>' +
        '<button class="h-btn" type="button" data-act="again" data-i18n="again"></button>' +
      '</div>' +
    '</div>';
  }

  function neighbours(idx) {
    var n = S.size, r = Math.floor(idx / n), c = idx % n, out = [];
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) { continue; }
        var rr = r + dr, cc = c + dc;
        if (rr >= 0 && rr < n && cc >= 0 && cc < n) { out.push(rr * n + cc); }
      }
    }
    return out;
  }

  function build() {
    var total = S.size * S.size;
    var cells = [];
    for (var i = 0; i < total; i++) { cells.push({ gift: false, open: false, count: 0 }); }
    var spots = shuffle(cells.map(function (_, k) { return k; })).slice(0, S.gifts);
    spots.forEach(function (k) { cells[k].gift = true; });
    cells.forEach(function (c, k) {
      if (c.gift) { c.count = -1; return; }
      c.count = neighbours(k).filter(function (j) { return cells[j].gift; }).length;
    });
    return cells;
  }

  function renderGrid() {
    var g = q('[data-grid]');
    g.style.gridTemplateColumns = 'repeat(' + S.size + ', minmax(0,1fr))';
    g.setAttribute('aria-label', L('title'));
    g.innerHTML = '';
    S.cells.forEach(function (cell, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'h-tile';
      b.setAttribute('data-i', String(i));
      b.setAttribute('aria-label', L('tile'));
      b.addEventListener('click', function () { dig(i); });
      g.appendChild(b);
    });
  }

  function paint(i) {
    var cell = S.cells[i], b = q('.h-tile[data-i="' + i + '"]');
    if (!cell || !b) { return; }
    b.disabled = true;
    b.classList.add('is-open');
    if (cell.gift) {
      b.classList.add('is-gift');
      b.innerHTML = '<svg class="h-ico" aria-hidden="true"><use href="#xmh-gift"/></svg>';
      b.setAttribute('aria-label', L('giftTile'));
    } else {
      b.classList.add('is-empty');
      b.innerHTML = '<span class="h-n">' + cell.count + '</span>';
      b.setAttribute('aria-label', String(cell.count));
    }
  }

  function start(mode) {
    if (mode && MODES[mode]) { S.mode = mode; }
    var m = MODES[S.mode];
    S.size = m.size; S.gifts = m.gifts; S.digs = m.digs;
    S.digsLeft = S.digs; S.found = 0; S.over = false; S.t0 = Date.now();
    S.cells = build();
    screen('play');
    renderGrid();
    q('[data-found]').textContent = '0/' + S.gifts;
    q('[data-digs]').textContent = String(S.digsLeft);
    q('[data-score]').textContent = '0';
    q('[data-note]').innerHTML = '&nbsp;';
    emit('start', { gifts: S.gifts, digs: S.digs, max: maxScore() });
  }

  function dig(i) {
    if (S.over || !S.cells[i] || S.cells[i].open) { return; }
    var cell = S.cells[i];
    cell.open = true;
    S.digsLeft -= 1;
    if (cell.gift) { S.found += 1; }
    paint(i);
    q('[data-found]').textContent = S.found + '/' + S.gifts;
    q('[data-digs]').textContent = String(S.digsLeft);
    q('[data-score]').textContent = String(score());
    q('[data-note]').textContent = cell.gift ? L('found')
      : (cell.count === 0 ? L('none') : L('near') + cell.count);
    emit('score', { score: score(), max: maxScore(), found: S.found, gifts: S.gifts, digsLeft: S.digsLeft });

    if (S.found === S.gifts) { finish(true); return; }
    if (S.digsLeft === 0) { finish(false); return; }
  }

  function reward(sc, won) {
    try {
      if (!window.PTChristmas || typeof window.PTChristmas.reward !== 'function') { return; }
      var st = (typeof window.PTChristmas.state === 'function') ? window.PTChristmas.state() : null;
      window.PTChristmas.reward({
        source: ID, awardId: 'gifthunt-' + S.mode, seasonId: (st && st.start) || '', score: sc,
        proof: { found: S.found, gifts: S.gifts, digs: S.digs, digsLeft: S.digsLeft, won: won, max: maxScore() }
      });
    } catch (e) { /* a refused reward never breaks the game */ }
  }

  function finish(won) {
    S.over = true;
    var sc = score();
    saveBest(sc); setBest();
    screen('result');
    q('[data-res-title]').textContent = won ? L('win') : L('lose');
    q('[data-res-sub]').textContent = won
      ? L('winSub') + ' ' + (S.digs - S.digsLeft) + ' ' + L('digs')
      : L('loseSub') + ' ' + S.found + ' ' + L('of') + ' ' + S.gifts;
    q('[data-res-score]').textContent = String(sc);
    q('[data-res-found]').textContent = S.found + '/' + S.gifts;
    q('[data-res-left]').textContent = String(S.digsLeft);
    q('[data-res-best]').textContent = String(best());
    var use = q('[data-res-icon] use');
    if (use) { use.setAttribute('href', won ? '#xmh-trophy' : '#xmh-sad'); }
    /* reveal the ones that were missed */
    S.cells.forEach(function (c, i) { if (c.gift && !c.open) { paint(i); } });
    emit('finish', { score: sc, max: maxScore(), found: S.found, gifts: S.gifts, won: won,
                     digs: S.digs, digsLeft: S.digsLeft, snowflakes: won ? S.gifts : S.found });
    reward(sc, won);
  }

  function reset() {
    S.over = false;
    screen('start'); setBest();
    emit('reset', {});
  }

  function applyLang() {
    qa('[data-i18n]').forEach(function (e) { e.textContent = L(e.getAttribute('data-i18n')); });
    var g = q('[data-grid]');
    if (g) { g.setAttribute('aria-label', L('title')); }
    qa('.h-tile').forEach(function (b) {
      var i = Number(b.getAttribute('data-i')), c = S.cells[i];
      if (!c) { return; }
      if (c.gift && c.open) { b.setAttribute('aria-label', L('giftTile')); }
      else if (c.open) { b.setAttribute('aria-label', String(c.count)); }
      else { b.setAttribute('aria-label', L('tile')); }
    });
    setBest();
  }

  function onClick(e) {
    var b = e.target.closest('[data-act],[data-mode]');
    if (!b || !S.el.contains(b)) { return; }
    var act = b.getAttribute('data-act');
    if (act === 'start') { start(b.getAttribute('data-mode') || undefined); }
    else if (act === 'quit') { reset(); }
    else if (act === 'again') { reset(); start(); }
    else if (b.hasAttribute('data-mode')) {
      qa('[data-mode]').forEach(function (x) { x.className = 'h-btn' + (x === b ? '' : ' h-btn--ghost'); });
      S.mode = b.getAttribute('data-mode');
    }
  }
  function onLangChange() {
    var l = (window.PTLang && typeof window.PTLang.current === 'function') ? window.PTLang.current() : S.lang;
    if (l !== S.lang) { S.lang = l === 'en' ? 'en' : 'ar'; applyLang(); }
  }

  function ensureSheet() {
    var found = Array.prototype.some.call(document.querySelectorAll('link[rel="stylesheet"]'), function (l) {
      return (l.getAttribute('href') || '').indexOf('christmas-gifthunt.css') !== -1;
    });
    if (found || !SELF) { return; }
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = SELF.replace(/systems\/christmas-gifthunt\.js.*$/, 'systems/christmas-gifthunt.css');
    link.setAttribute('data-xm-sheet', ID);
    document.head.appendChild(link);
  }

  /* ---- QA only: inert without the query param -------------------------- */
  function qaHooks() {
    if (!S.el) { return; }
    var m = /[?&]shot=(play|result)\b/.exec(location.search);
    if (m) {
      start('normal');
      var order = S.cells.map(function (c, i) { return i; }).filter(function (i) { return S.cells[i].gift; });
      var stop = m[1] === 'result' ? order.length : 3;
      for (var i = 0; i < stop; i++) { dig(order[i]); }
      if (m[1] === 'play') { var empty = S.cells.map(function (c, k) { return k; }).filter(function (k) { return !S.cells[k].gift; }); dig(empty[0]); dig(empty[3]); }
    }
    if (/[?&]selftest=1/.test(location.search)) {
      var fin = null, out = {};
      S.el.addEventListener('xmas:finish', function (e) { fin = e.detail; });
      start('normal');
      var g = S.cells.map(function (c, i) { return i; }).filter(function (i) { return S.cells[i].gift; });
      g.forEach(function (i) { dig(i); });
      out.won = fin ? fin.won : false;
      out.found = fin ? fin.found : 0;
      out.gifts = fin ? fin.gifts : 0;
      out.digsLeft = fin ? fin.digsLeft : 0;
      out.score = fin ? fin.score : 0;
      out.max = fin ? fin.max : 0;
      out.ok = out.won && out.found === 8 && out.digsLeft === 6 && out.score === out.max;
      var el = document.createElement('p');
      el.id = 'xm-selftest'; el.textContent = 'SELFTEST ' + JSON.stringify(out);
      S.el.appendChild(el);
      document.title = (out.ok ? 'SELFTEST-OK ' : 'SELFTEST-FAIL ') + out.score + '/' + out.max;
    }
  }

  function mount(ctx) {
    if (!onOwnPage()) { return; }
    ensureSheet();
    S.ctx = ctx; S.el = ctx.el;
    S.lang = (typeof ctx.lang === 'function' && ctx.lang() === 'en') ? 'en' : 'ar';
    S.el.classList.add('xm-hunt');
    S.el.innerHTML = template();
    S.el.addEventListener('click', onClick);
    document.addEventListener('pt-lang-change', onLangChange);
    applyLang();
    screen('start');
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
    if (S.el) { S.el.removeEventListener('click', onClick); S.el.innerHTML = ''; }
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
    window.PTChristmas.register(ID, { mount: mount, update: update, unmount: unmount, page: 'xmas/games/gift-hunt.html' });
  }
  window.XmasGame = { id: ID, score: score, max: maxScore, start: start, reset: reset,
    state: function () { return { score: score(), max: maxScore(), found: S.found, gifts: S.gifts,
      digsLeft: S.digsLeft, over: S.over, best: best() }; },
    _dig: dig, _cells: function () { return S.cells.map(function (c) { return c.gift; }); } };
})();
