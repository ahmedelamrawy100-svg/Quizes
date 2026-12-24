/* ==========================================================================
   Boss Rush — متجر البطاقات / Card shop
   Reference: reference/card-collection.jpg
   No build step, no dependencies beyond the site's own Firebase modules.

   The wallet is the signed-in account, never a local copy:
     users_data/<user>/coins        the balance the header shows and a buy charges
     users_data/<user>/gems         the second header chip
     users_data/<user>/cards/<id>   the collection inventory.html reads
   A purchase spends through features/coin-spend.js (the one place a player pays)
   and then adds the card to users_data/<user>/cards, so the card really lands in
   the collection and the balance really drops. There is no localStorage wallet.

   Card ids, prices and art come from features/card-shop-cards.js, which
   inventory.html also reads, so a bought card shows up there by name.

   Theme / language contract (same as the rest of the site):
     <html data-theme="dark|light" lang="ar|en" dir="rtl|ltr">
     localStorage keys: 'theme' and 'lang' (the keys every other page reads)
     ?theme=light&lang=en override for a single link (and are remembered)
   ========================================================================== */
import { db, ref, onValue } from '../../firebase-shared.js';
import { runTransaction } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';
import { spendCoins } from '../../features/coin-spend.js';
import { levelInfo } from '../ui/pt-level.mjs';
import { CARD_SHOP_CARDS } from '../../features/card-shop-cards.js';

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
      'online': 'متصل', 'empty': 'مفيش بطاقة بالاسم ده', 'level': 'المستوى',
      'nav.sections': 'أقسام المتجر', 'nav.cats': 'التصنيفات', 'search.label': 'بحث', 'sort.label': 'ترتيب',
      'toast.bought': 'تم شراء البطاقة، بقت في مجموعتك',
      'toast.need': 'مش معاك عملات كفاية للبطاقة دي',
      'toast.login': 'سجّل دخولك الأول عشان تشتري',
      'toast.err': 'حصلت مشكلة والشراء ما كملش، جرّب تاني',
      'toast.grant': 'العملات اتخصمت بس البطاقة لسه ما ظهرتش، حدّث الصفحة',
      'search.scope': 'البحث شغال على كل التصنيفات',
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
      'online': 'Online', 'empty': 'No card with that name', 'level': 'Level',
      'nav.sections': 'Store sections', 'nav.cats': 'Categories', 'search.label': 'Search', 'sort.label': 'Sort',
      'toast.bought': 'Card bought, it is in your collection now',
      'toast.need': 'Not enough coins for this card',
      'toast.login': 'Sign in first to buy a card',
      'toast.err': 'Something went wrong and the purchase did not finish, try again',
      'toast.grant': 'The coins were charged but the card has not shown up yet, refresh the page',
      'search.scope': 'Searching every category',
      'theme': 'Toggle theme', 'lang': 'Switch to Arabic', 'menu': 'Menu',
      'stat.attack': 'Attack', 'stat.defense': 'Defense', 'stat.stealth': 'Stealth',
      'stat.mystery': 'Mystery', 'stat.influence': 'Influence', 'stat.intellect': 'Intellect',
      'stat.speed': 'Speed', 'stat.magic': 'Magic',
      'rar.legendary': 'Legendary', 'rar.epic': 'Epic', 'rar.rare': 'Rare'
    }
  };

  var RARITY_EN = { legendary: 'LEGENDARY', epic: 'EPIC', rare: 'RARE' };
  var RARITY_RANK = { legendary: 3, epic: 2, rare: 1 };

  /* the shelf, from the one shared list (inventory.html reads the same file) */
  var CARDS = CARD_SHOP_CARDS;

  var LANG_KEY = 'lang';
  var THEME_KEY = 'theme';                 // the key the whole site reads
  var LEGACY_THEME_KEYS = ['pt-theme', 'pt_theme', 'sp-theme'];
  var LEGACY_WALLET_KEY = 'pt-cardshop-v1'; // the old fake local wallet, dropped on sight

  var me = (function () {
    try { return (localStorage.getItem('loggedInUser') || '').trim().toLowerCase(); } catch (e) { return ''; }
  })();
  var signedIn = !!me && me !== 'زائر' && me !== 'unknown';

  /* the account as the database has it. coins/gems stay null until it answers,
     so the chips never show a made-up number. */
  var acct = { loaded: false, coins: null, gems: null, xp: 0, cards: {}, profilePic: '' };

  var lang = currentLang();
  var theme = currentTheme();
  var filter = 'all';
  var sort = 'new';
  var query = '';
  var pendingBuy = null;      // { id, timer } for the two-step confirm
  var busy = false;           // a purchase is in flight
  var toastTimer = null;

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function t(key) { return (I18N[lang] && I18N[lang][key]) || (I18N.ar[key] || key); }
  function nf(n) { return Number(n).toLocaleString('en-US'); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (html != null) { n.innerHTML = html; }
    return n;
  }
  function ico(name) { return '<span class="cs-ico cs-ico--' + name + '" aria-hidden="true"></span>'; }
  function ownedCount(id) { return Number(acct.cards[id]) || 0; }
  function balance() { return Number(acct.coins) || 0; }

  /* drop the old local wallet so nothing can read a stale 14,520 again */
  try { localStorage.removeItem(LEGACY_WALLET_KEY); } catch (e) {}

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
  /* one theme key for the whole site. A player who picked a theme back when this
     page wrote 'pt-theme' (or 'pt_theme' / 'sp-theme' elsewhere) keeps it. */
  function currentTheme() {
    var p = readParam('theme');
    if (p === 'light' || p === 'dark') { return p; }
    try {
      var saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') { return saved; }
      for (var i = 0; i < LEGACY_THEME_KEYS.length; i++) {
        var old = localStorage.getItem(LEGACY_THEME_KEYS[i]);
        if (old === 'light' || old === 'dark') {
          localStorage.setItem(THEME_KEY, old);
          return old;
        }
      }
    } catch (e) {}
    return 'dark';
  }

  function applyTheme(next, remember) {
    theme = next === 'light' ? 'light' : 'dark';
    var html = document.documentElement;
    html.setAttribute('data-theme', theme);
    if (remember !== false) { try { localStorage.setItem(THEME_KEY, theme); } catch (e) {} }
    var btn = $('#themeBtn');
    if (btn) {
      btn.setAttribute('aria-label', t('theme'));
      btn.setAttribute('title', t('theme'));
      btn.innerHTML = '<span class="cs-ico cs-ico--' + (theme === 'light' ? 'sun' : 'moon') + '"></span>';
    }
    if (window.PTMode && typeof window.PTMode.set === 'function') {
      try { window.PTMode.set(theme); } catch (e) {}
    }
  }

  function applyLang(next, remember) {
    lang = next === 'en' ? 'en' : 'ar';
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
    renderWallet();
    /* the side panel's name and level are text too: without this they kept the
       language the page was opened in until the next account snapshot */
    renderProfile();
    if (window.PTMode && typeof window.PTMode.setLang === 'function') {
      try { window.PTMode.setLang(lang); } catch (e) {}
    }
  }

  function translate() {
    $$('[data-i18n]').forEach(function (n) { n.textContent = t(n.getAttribute('data-i18n')); });
    $$('[data-i18n-ph]').forEach(function (n) { n.setAttribute('placeholder', t(n.getAttribute('data-i18n-ph'))); });
    /* the landmarks and the sort/search controls carry an accessible name in the
       page's language; these four used to keep the Arabic they were written in */
    $$('[data-i18n-aria]').forEach(function (n) { n.setAttribute('aria-label', t(n.getAttribute('data-i18n-aria'))); });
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
      /* the pill's category, so a link can land on it (assets/ui/pt-tabs-url.js) */
      b.setAttribute('data-cat', c);
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', filter === c ? 'true' : 'false');
      b.addEventListener('click', function () { filter = c; renderPills(); renderCards(); });
      host.appendChild(b);
    });
  }

  /* ---------- cards ---------- */
  function matches(c, q) {
    var hay = (c.name_ar + ' ' + c.sub_ar + ' ' + c.name_en + ' ' + c.sub_en + ' ' + c.id).toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  /* A search looks at every card on the shelf: picking "Superheroes" and typing
     "phantom" must find The Phantom, not claim no such card exists. The pills
     still filter the list, but never behind a search's back - the note under the
     filters says the search covers every category. */
  function visibleCards() {
    var q = query.trim().toLowerCase();
    var list = CARDS.filter(function (c) {
      if (q) { return matches(c, q); }
      return filter === 'all' || c.cats.indexOf(filter) !== -1;
    });
    if (sort === 'rar') {
      list = list.slice().sort(function (a, b) { return RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity]; });
    }
    return list;
  }

  /* One shop item: the character. The art is the tile (same fixed portrait
     ratio for every item, so the grid lines up), and the name, rarity marker
     and stats are stacked under it in the tile's own panel. Nothing is drawn
     on top of the art except how many the player already owns. */
  function characterTile(c, owned) {
    var name = c['name_' + lang];
    var sub = c['sub_' + lang];
    var tile = el('div', 'cs-char');

    var art = el('div', 'cs-char__art');
    var img = document.createElement('img');
    img.className = 'cs-char__img';
    img.src = c.art;
    img.alt = sub ? (name + ' · ' + sub) : name;
    img.loading = 'lazy';
    img.decoding = 'async';
    art.appendChild(img);
    if (owned > 1) { art.appendChild(el('span', 'cs-char__dup', '×' + owned)); }
    tile.appendChild(art);

    var body = el('div', 'cs-char__body');
    var head = el('div', 'cs-char__head');
    var nameEl = el('b', 'cs-char__name');
    nameEl.textContent = name;
    head.appendChild(nameEl);
    head.appendChild(el('span', 'cs-char__rar', lang === 'ar' ? t('rar.' + c.rarity) : RARITY_EN[c.rarity]));
    body.appendChild(head);

    if (sub) {
      var subEl = el('span', 'cs-char__sub');
      subEl.textContent = sub;
      body.appendChild(subEl);
    }

    var stats = el('ul', 'cs-char__stats');
    c.stats.forEach(function (s) {
      var li = el('li', 'cs-char__stat');
      var label = el('span', 'cs-char__stat-l');
      label.textContent = t('stat.' + s[0]);
      var value = el('b', 'cs-char__stat-v');
      value.textContent = String(s[1]);
      value.setAttribute('dir', 'ltr');
      var bar = el('span', 'cs-char__stat-bar');
      var fill = el('i');
      fill.style.width = Math.max(0, Math.min(100, Number(s[1]) || 0)) + '%';
      bar.appendChild(fill);
      li.appendChild(label);
      li.appendChild(value);
      li.appendChild(bar);
      stats.appendChild(li);
    });
    body.appendChild(stats);
    tile.appendChild(body);

    return tile;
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

      /* the item is a character, not a trading card: big art, then the name,
         the rarity marker and the stats under it. No frame artwork, no art
         window and no nameplate - those belong to the shared card component
         (assets/ui/pt-card.mjs), which the auction and the collection still
         use and which this page no longer draws. */
      card.appendChild(characterTile(c, owned));

      var foot = el('div', 'cs-card__foot');
      var price = el('span', 'cs-price' + (owned ? ' is-muted' : ''),
        '<img src="assets/ui/coin.png" alt=""><b>' + nf(c.price) + '</b><span>' + t('coin') + '</span>');

      if (owned) {
        foot.appendChild(el('span', 'cs-owned', ico('check') + '<span>' + t('owned') + '</span>'));
      } else {
        var btn = el('button', 'cs-buy', ico('cart') + '<span>' + t('buy') + '</span>');
        btn.type = 'button';
        btn.setAttribute('data-buy', c.id);
        /* a signed-out player still gets a tap: the click says to sign in first,
           which a disabled button could never do */
        btn.disabled = busy;
        btn.addEventListener('click', function () { onBuyClick(c, btn); });
        foot.appendChild(btn);
      }
      foot.appendChild(price);
      card.appendChild(foot);
      grid.appendChild(card);
    });

    var empty = $('#empty');
    if (empty) { empty.hidden = list.length > 0; }

    /* say out loud that a search is not limited to the selected pill */
    var note = $('#searchNote');
    if (note) {
      var show = !!query.trim() && filter !== 'all';
      note.hidden = !show;
      note.textContent = show ? t('search.scope') : '';
    }
  }

  /* ---------- wallet + buying ---------- */
  function renderWallet() {
    var coins = $('[data-bal="coins"]');
    var gems = $('[data-bal="gems"]');
    var chips = $('#curChips');
    if (acct.coins == null) {
      if (chips) { chips.style.display = 'none'; }
      return;
    }
    if (coins) { coins.textContent = nf(acct.coins); }
    if (gems) { gems.textContent = nf(acct.gems == null ? 0 : acct.gems); }
    if (chips) { chips.style.display = ''; }
  }

  function renderProfile() {
    if (!acct.loaded) { return; }
    var nameEl = $('#profName');
    var lvlEl = $('#profLevel');
    var lvlTxt = $('#profLevelTxt');
    var xpEl = $('#profXp');
    var ava = $('#profAva');
    var dots = $('#xpDots');
    var xp = Number(acct.xp) || 0;
    var lv = levelInfo(xp);
    var level = lv.level;
    var into = lv.xpInLevel;
    if (nameEl) { nameEl.textContent = me || ''; }
    if (lvlEl) { lvlEl.textContent = String(level); }
    if (lvlTxt) { lvlTxt.textContent = t('level') + ' ' + level; }
    if (xpEl) { xpEl.innerHTML = lv.isMax ? ('MAX · ' + nf(xp) + ' XP') : (nf(into) + ' / ' + nf(lv.xpForNext) + ' XP <i>(' + Math.round(lv.pct) + '%)</i>'); }
    if (ava && acct.profilePic) { ava.src = acct.profilePic; }
    if (dots) {
      var filled = lv.isMax ? 14 : Math.round((lv.pct / 100) * 14);
      var html = '';
      for (var i = 0; i < 14; i++) { html += '<i class="' + (i < filled ? 'is-on' : '') + '"></i>'; }
      dots.innerHTML = html;
    }
  }

  function onBuyClick(card, btn) {
    if (busy) { return; }
    if (!signedIn) { toast(t('toast.login')); return; }
    var id = card.id;
    if (pendingBuy && pendingBuy.id === id) {
      clearTimeout(pendingBuy.timer);
      pendingBuy = null;
      commitBuy(card, btn);
      return;
    }
    if (pendingBuy) { clearTimeout(pendingBuy.timer); resetPending(); }
    if (!acct.loaded) { toast(t('toast.err')); return; }
    if (balance() < card.price) { toast(t('toast.need')); return; }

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

  /* the real purchase: charge the account, then put the card in the collection */
  async function commitBuy(card, btn) {
    if (busy) { return; }
    if (!signedIn) { toast(t('toast.login')); return; }
    if (balance() < card.price) { toast(t('toast.need')); resetPending(); return; }

    busy = true;
    if (btn) {
      btn.disabled = true;
      var label = btn.querySelector('span:not(.cs-ico)');
      if (label) { label.textContent = t('confirm'); }
    }
    try {
      /* claim the card first, pay second: the player can never be charged for a
         card the grant failed to deliver. If the charge does not go through the
         claim is handed straight back. */
      try {
        var res = await runTransaction(ref(db, 'users_data/' + me + '/cards/' + card.id), function (cur) {
          return (Number(cur) || 0) + 1;
        });
        if (!res || !res.committed) throw new Error('grant not committed');
        acct.cards[card.id] = Number(res.snapshot && res.snapshot.val()) || (ownedCount(card.id) + 1);
      } catch (e) {
        toast(t('toast.grant'));
        return;
      }
      var paid = await spendCoins(me, card.price);
      if (!paid || !paid.ok) {
        /* the charge did not happen: take the claimed card back */
        try {
          await runTransaction(ref(db, 'users_data/' + me + '/cards/' + card.id), function (cur) {
            var now = Number(cur) || 0;
            return now > 0 ? now - 1 : 0;
          });
        } catch (e) { /* the claim is the only thing at risk here, never the balance */ }
        acct.cards[card.id] = ownedCount(card.id);
        renderCards();
        renderWallet();
        toast(paid && paid.reason === 'insufficient' ? t('toast.need') : t('toast.err'));
        return;
      }
      /* the balance the server left behind, so the header is right even before
         the listener fires */
      acct.coins = Number(paid.balance);
      renderWallet();
      renderCards();
      toast(t('toast.bought'));
    } catch (e) {
      toast(t('toast.err'));
    } finally {
      busy = false;
      resetPending();
      $$('.cs-buy').forEach(function (b) { b.disabled = false; });
    }
  }

  function toast(msg) {
    var n = $('#toast');
    if (!n) { return; }
    n.textContent = msg;
    n.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { n.classList.remove('is-on'); }, 2600);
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

  /* ---------- the account ---------- */
  function listenAccount() {
    if (!signedIn) { return; }
    onValue(ref(db, 'users_data/' + me), function (snap) {
      var u = snap.val() || {};
      acct.coins = Number(u.coins) || 0;
      acct.gems = u.gems == null ? 0 : Number(u.gems) || 0;
      acct.xp = Number(u.xp) || 0;
      acct.cards = u.cards || {};
      acct.profilePic = (typeof u.profilePic === 'string' && /^https?:/.test(u.profilePic)) ? u.profilePic : '';
      acct.loaded = true;
      renderWallet();
      renderProfile();
      renderCards();
    }, function () {
      /* a read error is not a zero balance: keep the chips hidden and say so */
      acct.loaded = false;
      renderWallet();
    });
  }

  /* ---------- boot ---------- */
  function init() {
    applyTheme(theme, !!readParam('theme'));
    applyLang(lang, !!readParam('lang'));
    applyTheme(theme, false);   // re-run so the toggle icon follows the language

    renderWallet();
    renderPills();
    renderCards();

    var themeBtn = $('#themeBtn');
    if (themeBtn) { themeBtn.addEventListener('click', function () { applyTheme(theme === 'light' ? 'dark' : 'light'); }); }
    var langBtn = $('#langBtn');
    if (langBtn) { langBtn.addEventListener('click', function () { applyLang(lang === 'en' ? 'ar' : 'en'); }); }

    var sortBtn = $('#sortBtn');
    if (sortBtn) {
      sortBtn.addEventListener('click', function (e) {
        /* the control shows both orders as two labels; tapping one picks that
           order instead of toggling whichever is not current */
        var picked = e.target && e.target.closest ? e.target.closest('[data-sort]') : null;
        var wanted = picked ? picked.getAttribute('data-sort') : null;
        sort = (wanted === 'new' || wanted === 'rar') ? wanted : (sort === 'new' ? 'rar' : 'new');
        translate();
        renderCards();
      });
    }

    var q = $('#q');
    if (q) {
      q.addEventListener('input', function () { query = q.value; renderCards(); });
    }

    initDrawer();
    listenAccount();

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
