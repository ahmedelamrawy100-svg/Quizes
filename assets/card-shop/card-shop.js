/* ==========================================================================
   Plot Twist — متجر البطاقات / Card shop
   Reference: reference/card-collection.jpg
   No build step, no dependencies. Renders the grid from CARD data, keeps the
   wallet + owned cards in localStorage, and runs the daily-bundle countdown.
   Theme / language contract (same as the rest of the site):
     <html data-theme="dark|light" lang="ar|en" dir="rtl|ltr">
     localStorage keys: 'pt-theme' and 'lang'
     ?theme=light&lang=en override for a single link (and are remembered)
     If assets/ui/pt-mode.js is present it exposes window.PTMode; when it has
     setTheme/setLang we call through to it so the two stay in sync.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- content ---------- */
  var I18N = {
    ar: {
      'brand.sub': 'متجر البطاقات والمقتنيات',
      'cur.ticket': 'تذكرة نادرة', 'cur.gem': 'كرستالة', 'cur.coin': 'عملة ذهبية',
      'search.ph': 'ابحث عن بطاقة، فيلم أو دورة...',
      'tab.profile': 'الملف الشخصي', 'tab.shop': 'متجر البطاقات', 'tab.collection': 'مجموعتي',
      'tab.market': 'سوق اللاعبين', 'tab.achv': 'الإنجازات',
      'rail.home': 'الرئيسية', 'rail.boss': 'تحدي البوس', 'rail.shop': 'متجر البطاقات',
      'rail.rare': 'المجموعة النادرة', 'rail.auction': 'المزاد المباشر',
      'rail.top': 'المتصدرون', 'rail.daily': 'الجوائز اليومية',
      'sort.new': 'الأحدث', 'sort.rar': 'الأعلى ندرة',
      'cat.all': 'الكل', 'cat.cinematic': 'بطاقات سينمائية أسطورية',
      'cat.superhero': 'أبطال خارقون', 'cat.mystery': 'رعب وغموض', 'cat.games': 'ألعاب كلاسيكية',
      'buy': 'شراء البطاقة', 'confirm': 'تأكيد الشراء', 'owned': 'مملوكة',
      'coin': 'عملة', 'coins': 'عملة',
      'bundle.title': 'عرض الحزمة الأسطورية اليومية', 'bundle.disc': 'خصم 25%',
      'prog.label': 'البطاقات المكتملة:',
      'online': 'متصل', 'empty': 'مفيش بطاقة بالاسم ده',
      'toast.bought': 'تم شراء البطاقة، بقت في مجموعتك',
      'toast.need': 'مش معاك عملات كفاية للبطاقة دي',
      'theme': 'تبديل الوضع', 'lang': 'التبديل للإنجليزي', 'menu': 'القائمة',
      'stat.attack': 'الهجوم', 'stat.defense': 'الدفاع', 'stat.stealth': 'التخفي',
      'stat.mystery': 'الغموض', 'stat.influence': 'النفوذ', 'stat.intellect': 'الذكاء',
      'stat.speed': 'السرعة', 'stat.magic': 'السحر',
      'rar.legendary': 'أسطوري', 'rar.epic': 'ملحمي', 'rar.rare': 'نادر'
    },
    en: {
      'brand.sub': 'Cards & collectibles shop',
      'cur.ticket': 'rare ticket', 'cur.gem': 'crystal', 'cur.coin': 'gold coin',
      'search.ph': 'Search a card, movie or quiz...',
      'tab.profile': 'Profile', 'tab.shop': 'Card shop', 'tab.collection': 'My collection',
      'tab.market': 'Players market', 'tab.achv': 'Achievements',
      'rail.home': 'Home', 'rail.boss': 'Boss challenge', 'rail.shop': 'Card shop',
      'rail.rare': 'Rare collection', 'rail.auction': 'Live auction',
      'rail.top': 'Leaderboard', 'rail.daily': 'Daily rewards',
      'sort.new': 'Newest', 'sort.rar': 'Highest rarity',
      'cat.all': 'All', 'cat.cinematic': 'Legendary cinematic',
      'cat.superhero': 'Superheroes', 'cat.mystery': 'Horror & mystery', 'cat.games': 'Classic games',
      'buy': 'Buy card', 'confirm': 'Confirm purchase', 'owned': 'Owned',
      'coin': 'coins', 'coins': 'coins',
      'bundle.title': 'Daily legendary bundle', 'bundle.disc': '25% off',
      'prog.label': 'Cards completed:',
      'online': 'Online', 'empty': 'No card with that name',
      'toast.bought': 'Card bought, it is in your collection now',
      'toast.need': 'Not enough coins for this card',
      'theme': 'Toggle theme', 'lang': 'Switch to Arabic', 'menu': 'Menu',
      'stat.attack': 'Attack', 'stat.defense': 'Defense', 'stat.stealth': 'Stealth',
      'stat.mystery': 'Mystery', 'stat.influence': 'Influence', 'stat.intellect': 'Intellect',
      'stat.speed': 'Speed', 'stat.magic': 'Magic',
      'rar.legendary': 'Legendary', 'rar.epic': 'Epic', 'rar.rare': 'Rare'
    }
  };

  var RARITY_EN = { legendary: 'LEGENDARY', epic: 'EPIC', rare: 'RARE' };
  var RARITY_RANK = { legendary: 3, epic: 2, rare: 1 };

  var CARDS = [
    { id: 'phantom', rarity: 'legendary', art: 'assets/ui/pt-av-phantom.jpg', price: 3500,
      cats: ['cinematic'], name: { ar: 'الشبح', en: 'The Phantom' }, sub: { ar: 'سيد الظلال', en: 'Lord of Shadows' },
      stats: [['attack', 98], ['defense', 92], ['stealth', 95]] },

    { id: 'hacker', rarity: 'epic', art: 'assets/ui/pt-av-hacker.jpg', price: 2400,
      cats: ['games', 'superhero'], name: { ar: 'الهاكر', en: 'The Hacker' }, sub: { ar: 'اختراق الأنظمة', en: 'System Breaker' },
      stats: [['attack', 94], ['defense', 88], ['mystery', 96]] },

    { id: 'director', rarity: 'legendary', art: 'assets/ui/pt-av-director.jpg', price: 3800,
      cats: ['cinematic'], name: { ar: 'المخرج', en: 'The Director' }, sub: { ar: 'صانع المشاهد', en: 'Scene Maker' },
      stats: [['attack', 85], ['influence', 99], ['intellect', 97]] },

    { id: 'detective', rarity: 'rare', art: 'assets/ui/pt-av-detective.jpg', price: 1650,
      cats: ['mystery'], name: { ar: 'المحقق', en: 'The Detective' }, sub: { ar: 'عين المدينة', en: 'Eye of the City' },
      stats: [['attack', 89], ['speed', 91], ['magic', 84]] },

    { id: 'agent', rarity: 'epic', art: 'assets/ui/pt-av-agent.jpg', price: 2900,
      cats: ['mystery', 'superhero'], name: { ar: 'العميل', en: 'The Agent' }, sub: { ar: 'الظل الأول', en: 'First Shadow' },
      stats: [['attack', 92], ['speed', 94], ['mystery', 90]] },

    { id: 'android', rarity: 'legendary', art: 'assets/ui/pt-av-android.jpg', price: 4200,
      cats: ['superhero', 'games'], name: { ar: 'الأندرويد', en: 'The Android' }, sub: { ar: 'آلة الحرب', en: 'War Machine' },
      stats: [['attack', 97], ['defense', 99], ['intellect', 93]] },

    { id: 'reporter', rarity: 'rare', art: 'assets/ui/pt-av-reporter.jpg', price: 1450,
      cats: ['mystery'], name: { ar: 'المراسل', en: 'The Reporter' }, sub: { ar: 'صوت الحقيقة', en: 'Voice of Truth' },
      stats: [['attack', 86], ['speed', 88], ['influence', 92]] },

    { id: 'intern', rarity: 'rare', art: 'assets/ui/pt-av-intern.jpg', price: 1200,
      cats: ['games', 'cinematic'], name: { ar: 'المتدرب', en: 'The Intern' }, sub: { ar: 'الورقة الجديدة', en: 'The New Card' },
      stats: [['attack', 81], ['defense', 84], ['intellect', 90]] }
  ];

  var DEFAULT_STATE = {
    coins: 14520, gems: 480, tickets: 18,
    progressNow: 42, progressAll: 120,
    owned: { agent: 2, reporter: 1, intern: 3 }
  };

  var KEY = 'pt-cardshop-v1';
  var LANG_KEY = 'lang';
  var THEME_KEY = 'pt-theme';

  var state = load();
  var lang = currentLang();
  var theme = currentTheme();
  var filter = 'all';
  var sort = 'new';
  var query = '';
  var pendingBuy = null;      // { id, timer } for the two-step confirm
  var toastTimer = null;
  var cdTimer = null;

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function t(key) { return (I18N[lang] && I18N[lang][key]) || (I18N.ar[key] || key); }
  function nf(n) { return Number(n).toLocaleString(lang === 'en' ? 'en-US' : 'en-US'); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (html != null) { n.innerHTML = html; }
    return n;
  }
  function ico(name) { return '<span class="cs-ico cs-ico--' + name + '" aria-hidden="true"></span>'; }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) { return JSON.parse(JSON.stringify(DEFAULT_STATE)); }
      var s = JSON.parse(raw);
      return {
        coins: typeof s.coins === 'number' ? s.coins : DEFAULT_STATE.coins,
        gems: typeof s.gems === 'number' ? s.gems : DEFAULT_STATE.gems,
        tickets: typeof s.tickets === 'number' ? s.tickets : DEFAULT_STATE.tickets,
        progressNow: typeof s.progressNow === 'number' ? s.progressNow : DEFAULT_STATE.progressNow,
        progressAll: typeof s.progressAll === 'number' ? s.progressAll : DEFAULT_STATE.progressAll,
        owned: s.owned && typeof s.owned === 'object' ? s.owned : {}
      };
    } catch (e) { return JSON.parse(JSON.stringify(DEFAULT_STATE)); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }
  function ownedCount(id) { return state.owned[id] || 0; }

  /* ---------- theme + language ---------- */
  function readParam(name) {
    try { return new URLSearchParams(location.search).get(name); } catch (e) { return null; }
  }
  function currentLang() {
    var p = readParam('lang');
    if (p === 'ar' || p === 'en') { return p; }
    try { if (localStorage.getItem(LANG_KEY) === 'en') { return 'en'; } } catch (e) {}
    return 'ar';
  }
  function currentTheme() {
    var p = readParam('theme');
    if (p === 'light' || p === 'dark') { return p; }
    try { if (localStorage.getItem(THEME_KEY) === 'light') { return 'light'; } } catch (e) {}
    return 'dark';
  }

  function applyTheme(next, remember) {
    theme = next;
    var html = document.documentElement;
    html.setAttribute('data-theme', theme);
    if (remember !== false) { try { localStorage.setItem(THEME_KEY, theme); } catch (e) {} }
    var btn = $('#themeBtn');
    if (btn) {
      btn.setAttribute('aria-label', t('theme'));
      btn.setAttribute('title', t('theme'));
      btn.innerHTML = '<span class="cs-ico cs-ico--' + (theme === 'light' ? 'sun' : 'moon') + '"></span>';
    }
    if (window.PTMode && typeof window.PTMode.setTheme === 'function') {
      try { window.PTMode.setTheme(theme); } catch (e) {}
    }
  }

  function applyLang(next, remember) {
    lang = next;
    var html = document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'en' ? 'ltr' : 'rtl');
    if (remember !== false) { try { localStorage.setItem(LANG_KEY, lang); } catch (e) {} }
    $$('.cs-lang span').forEach(function (s) {
      s.classList.toggle('is-on', s.getAttribute('data-l') === lang);
    });
    var langBtn = $('#langBtn');
    if (langBtn) { langBtn.setAttribute('aria-label', t('lang')); }
    translate();
    renderPills();
    renderCards();
    renderStats();
    if (window.PTMode && typeof window.PTMode.setLang === 'function') {
      try { window.PTMode.setLang(lang); } catch (e) {}
    }
  }

  function translate() {
    $$('[data-i18n]').forEach(function (n) { n.textContent = t(n.getAttribute('data-i18n')); });
    $$('[data-i18n-ph]').forEach(function (n) { n.setAttribute('placeholder', t(n.getAttribute('data-i18n-ph'))); });
    var s = $('#sortLabel');
    if (s) {
      s.innerHTML = '<b data-sort="new" class="' + (sort === 'new' ? 'is-on' : '') + '">' + t('sort.new') + '</b>' +
                    '<i>·</i><b data-sort="rar" class="' + (sort === 'rar' ? 'is-on' : '') + '">' + t('sort.rar') + '</b>';
    }
    var menuBtn = $('#menuBtn');
    if (menuBtn) { menuBtn.setAttribute('aria-label', t('menu')); }
  }

  /* ---------- pills ---------- */
  var CATS = ['all', 'cinematic', 'superhero', 'mystery', 'games'];
  function renderPills() {
    var host = $('#pills');
    if (!host) { return; }
    host.innerHTML = '';
    CATS.forEach(function (c) {
      var b = el('button', 'cs-pill' + (filter === c ? ' is-on' : ''), t('cat.' + c));
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', filter === c ? 'true' : 'false');
      b.addEventListener('click', function () { filter = c; renderPills(); renderCards(); });
      host.appendChild(b);
    });
  }

  /* ---------- cards ---------- */
  function visibleCards() {
    var q = query.trim().toLowerCase();
    var list = CARDS.filter(function (c) {
      if (filter !== 'all' && c.cats.indexOf(filter) === -1) { return false; }
      if (!q) { return true; }
      var hay = (c.name.ar + ' ' + c.sub.ar + ' ' + c.name.en + ' ' + c.sub.en + ' ' + c.id).toLowerCase();
      return hay.indexOf(q) !== -1;
    });
    if (sort === 'rar') {
      list = list.slice().sort(function (a, b) { return RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity]; });
    }
    return list;
  }

  function renderCards() {
    var grid = $('#grid');
    if (!grid) { return; }
    var list = visibleCards();
    grid.innerHTML = '';

    list.forEach(function (c) {
      var owned = ownedCount(c.id);
      var card = el('article', 'cs-card' + (owned ? ' is-owned' : ''));
      card.setAttribute('data-rarity', c.rarity);
      card.setAttribute('data-id', c.id);

      var panel = el('div', 'cs-card__panel');

      var art = el('div', 'cs-card__art');
      art.innerHTML = '<img src="' + c.art + '" alt="' + c.name[lang] + ' · ' + c.sub[lang] + '" loading="eager" decoding="sync">';
      panel.appendChild(art);
      if (owned > 1) {
        panel.appendChild(el('span', 'cs-card__dup', '×' + owned));
      }

      var name = el('h3', 'cs-card__name');
      name.innerHTML = c.name[lang] + '<i>•</i>' + c.sub[lang];
      panel.appendChild(name);

      var stats = el('div', 'cs-card__stats');
      stats.innerHTML = c.stats.map(function (s) {
        return '<span>' + t('stat.' + s[0]) + ': <b>' + s[1] + '</b></span>';
      }).join('<i>|</i>');
      panel.appendChild(stats);

      var chip = el('div', 'cs-card__chip');
      chip.innerHTML = '<i>◆</i><span>' + RARITY_EN[c.rarity] + '</span>' +
        (lang === 'ar' ? '<i>•</i><span class="ar">' + t('rar.' + c.rarity) + '</span>' : '');
      panel.appendChild(chip);
      card.appendChild(panel);

      var foot = el('div', 'cs-card__foot');
      var price = el('span', 'cs-price' + (owned ? ' is-muted' : ''),
        '<img src="assets/ui/coin.png" alt=""><b>' + nf(c.price) + '</b><span>' + t('coin') + '</span>');

      if (owned) {
        foot.appendChild(el('span', 'cs-owned', ico('check') + '<span>' + t('owned') + '</span>'));
      } else {
        var btn = el('button', 'cs-buy', ico('cart') + '<span>' + t('buy') + '</span>');
        btn.type = 'button';
        btn.setAttribute('data-buy', c.id);
        btn.addEventListener('click', function () { onBuyClick(c, btn); });
        foot.appendChild(btn);
      }
      foot.appendChild(price);
      card.appendChild(foot);
      grid.appendChild(card);
    });

    var empty = $('#empty');
    if (empty) { empty.hidden = list.length > 0; }
  }

  /* ---------- wallet + buying ---------- */
  function renderStats() {
    var coins = $('[data-bal="coins"]');
    var gems = $('[data-bal="gems"]');
    var tickets = $('[data-bal="tickets"]');
    if (coins) { coins.textContent = nf(state.coins); }
    if (gems) { gems.textContent = nf(state.gems); }
    if (tickets) { tickets.textContent = nf(state.tickets); }
    var now = $('#progNow');
    var all = $('#progAll');
    var fill = $('#progFill');
    if (now) { now.textContent = nf(state.progressNow); }
    if (all) { all.textContent = nf(state.progressAll); }
    if (fill) { fill.style.width = Math.min(100, (state.progressNow / state.progressAll) * 100).toFixed(2) + '%'; }
  }

  function onBuyClick(card, btn) {
    var id = card.id;
    if (pendingBuy && pendingBuy.id === id) {
      clearTimeout(pendingBuy.timer);
      pendingBuy = null;
      commitBuy(card);
      return;
    }
    if (pendingBuy) { clearTimeout(pendingBuy.timer); resetPending(); }
    if (state.coins < card.price) { toast(t('toast.need')); return; }

    var label = btn.querySelector('span:not(.cs-ico)');
    if (label) { label.textContent = t('confirm'); }
    btn.classList.add('is-confirm');
    btn.style.background = 'linear-gradient(160deg, var(--cs-gold-2), var(--cs-gold))';
    btn.style.color = '#2A1B00';
    pendingBuy = {
      id: id,
      timer: setTimeout(function () { pendingBuy = null; resetPending(); }, 4500)
    };
  }

  function resetPending() {
    $$('.cs-buy').forEach(function (b) {
      var label = b.querySelector('span:not(.cs-ico)');
      if (label) { label.textContent = t('buy'); }
      b.classList.remove('is-confirm');
      b.style.background = '';
      b.style.color = '';
    });
  }

  function commitBuy(card) {
    if (state.coins < card.price) { toast(t('toast.need')); resetPending(); return; }
    var isNew = ownedCount(card.id) === 0;
    state.coins -= card.price;
    state.owned[card.id] = ownedCount(card.id) + 1;
    if (isNew) { state.progressNow = Math.min(state.progressAll, state.progressNow + 1); }
    save();
    renderStats();
    renderCards();
    toast(t('toast.bought'));
  }

  function toast(msg) {
    var n = $('#toast');
    if (!n) { return; }
    n.textContent = msg;
    n.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { n.classList.remove('is-on'); }, 2600);
  }

  /* ---------- daily bundle countdown (resets at local midnight) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tickCountdown() {
    var now = new Date();
    var end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    var left = Math.max(0, Math.floor((end - now) / 1000));
    var h = Math.floor(left / 3600);
    var m = Math.floor((left % 3600) / 60);
    var s = left % 60;
    var out = $('#cd');
    if (out) { out.textContent = pad(h) + ':' + pad(m) + ':' + pad(s); }
  }

  /* ---------- xp dots ---------- */
  function renderXp() {
    var host = $('#xpDots');
    if (!host) { return; }
    var total = 14, done = Math.round(total * 0.96);
    var html = '';
    for (var i = 0; i < total; i++) { html += '<i class="' + (i < done ? 'is-on' : '') + '"></i>'; }
    host.innerHTML = html;
  }

  /* ---------- mobile drawer ---------- */
  function initDrawer() {
    var rail = $('#rail'), scrim = $('#scrim'), btn = $('#menuBtn');
    if (!rail || !btn) { return; }
    function setOpen(open) {
      rail.classList.toggle('is-open', open);
      if (scrim) { scrim.hidden = !open; }
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function () { setOpen(!rail.classList.contains('is-open')); });
    if (scrim) { scrim.addEventListener('click', function () { setOpen(false); }); }
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setOpen(false); } });
  }

  /* ---------- boot ---------- */
  function init() {
    // URL params win, then storage; nothing else to do for theme before paint
    applyTheme(theme, !!readParam('theme'));
    applyLang(lang, !!readParam('lang'));
    applyTheme(theme, false);   // re-run so the toggle icon follows the language

    renderXp();
    renderStats();
    renderPills();
    renderCards();
    tickCountdown();
    cdTimer = setInterval(tickCountdown, 1000);

    var themeBtn = $('#themeBtn');
    if (themeBtn) { themeBtn.addEventListener('click', function () { applyTheme(theme === 'light' ? 'dark' : 'light'); }); }
    var langBtn = $('#langBtn');
    if (langBtn) { langBtn.addEventListener('click', function () { applyLang(lang === 'en' ? 'ar' : 'en'); }); }

    var sortBtn = $('#sortBtn');
    if (sortBtn) {
      sortBtn.addEventListener('click', function () {
        sort = sort === 'new' ? 'rar' : 'new';
        translate();
        renderCards();
      });
    }

    var q = $('#q');
    if (q) {
      q.addEventListener('input', function () { query = q.value; renderCards(); });
    }

    initDrawer();

    // let screenshots and tests know the page has settled: fonts + every image decoded
    function settle() { document.documentElement.setAttribute('data-ready', '1'); }
    function decodeAll() {
      var imgs = [].slice.call(document.images || []);
      return Promise.all(imgs.map(function (im) {
        if (im.decode) { return im.decode().catch(function () {}); }
        return Promise.resolve();
      }));
    }
    // an image can be decoded and still miss the next composited frame, which paints the
    // art box's dark background instead. Force a layout + two frames after decode.
    function paintBarrier() {
      void document.body.offsetHeight;
      return new Promise(function (res) {
        requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(res, 60); }); });
      });
    }
    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    var hardStop = new Promise(function (res) { setTimeout(res, 2200); });
    Promise.race([fontsReady.then(decodeAll).then(paintBarrier), hardStop]).then(function () {
      requestAnimationFrame(function () { setTimeout(settle, 120); });
    }).catch(function () { setTimeout(settle, 200); });
    setTimeout(settle, 3200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
