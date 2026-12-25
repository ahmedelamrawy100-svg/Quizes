/* ==========================================================================
   Boss Rush inside Telegram — the Mini App adapter.

   Every page loads this file. In a normal browser it does nothing at all: it
   returns before it touches the page unless Telegram launched the page as a
   Mini App (Telegram puts its signed payload in the URL: #tgWebAppData=…).

   Inside Telegram it:
     - loads telegram.org/js/telegram-web-app.js once, then ready() + expand()
       so the whole site fills the screen;
     - pads the page by the device safe areas (notch, home bar) and keeps the
       page at least as tall as the viewport, so nothing hides behind the
       Telegram chrome;
     - keeps the Telegram header / bottom bar the same colour as the site, and
       re-syncs when the player switches the site theme;
     - wires the Telegram back button to the site's own history back;
     - opens outside links in Telegram's browser instead of replacing the site
       inside a window with no address bar;
     - asks the bot's Worker which site account this Telegram chat is linked to
       and pre-fills the username on the sign-in card.

   It never signs anyone in. The site's login is a real Firebase Auth session
   (username@quizhub.com + password); nothing here writes a session, a token
   or localStorage, and the password stays the player's. The only thing the
   Worker returns is the account name already linked to this chat through the
   bot's PT-XXXXX code, so the player does not have to retype their username.

   Nothing here restyles the site: every rule is scoped to html.pt-tg, a class
   only added inside Telegram.

     <script src="/Quizes/assets/ui/pt-telegram.js?v=1" defer></script>
   ========================================================================== */
(function () {
  'use strict';

  var SCRIPT_SRC = 'https://telegram.org/js/telegram-web-app.js?65';
  var SESSION_URL = 'https://plottwist-bot.ahmedelamrawy100.workers.dev/app/session';
  var WHO_KEY = 'ptTgWho';          // sessionStorage: the linked account, 30 min
  var DEPTH_KEY = 'ptTgDepth';      // sessionStorage: how deep inside the site we are
  var WHO_TTL = 30 * 60 * 1000;      // مربوط: مفيش داعي نسأل تاني كل صفحة
  var WHO_TTL_EMPTY = 2 * 60 * 1000; // مش مربوط: بنسأل تاني بسرعة، يمكن ربطه دلوقتي
  var DARK = '#0B0D14';             // the site's own background (index.html :root)
  var LIGHT = '#f0f2f5';            // body.light-mode

  /* ---------- are we inside Telegram? ---------- */

  function payloadInUrl() {
    try {
      var hay = (location.hash || '') + '&' + (location.search || '');
      return /[?&#]tgWebAppData=/.test(hay) || /[?&#]tgWebAppVersion=/.test(hay);
    } catch (e) { return false; }
  }

  function loadScript(done) {
    var s = document.createElement('script');
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = done;
    s.onerror = function () { /* من غير سكريبت تيليجرام: الصفحة زي ما هي */ };
    (document.head || document.documentElement).appendChild(s);
  }

  /* ---------- the adapter ---------- */

  function start(wa) {
    var root = document.documentElement;
    root.classList.add('pt-tg');
    injectStyle();

    try { wa.ready(); } catch (e) {}
    try { wa.expand(); } catch (e) {}

    theme(wa);
    viewport(wa);
    back(wa);
    outsideLinks(wa);

    if (wa.onEvent) {
      try { wa.onEvent('themeChanged', function () { theme(wa); }); } catch (e) {}
      try { wa.onEvent('viewportChanged', function () { viewport(wa); }); } catch (e) {}
    }
    watchSiteTheme(wa);

    /* قبل identify: هي اللي بتكتب linked/account على الكائن ده */
    window.PTBossRushTelegram = { inside: true, platform: wa.platform || '', version: wa.version || '', linked: null, account: '' };
    identify(wa);
  }

  /* ---------- theme + safe area + viewport ---------- */

  /* لون الخلفية اللي الصفحة شغالة بيه فعلاً — الثيمات بتغيّره بـ !important،
     فبنقرا اللون المحسوب بدل ما نفترض لون ثابت */
  function rgbToHex(value) {
    var m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/.exec(String(value || '').trim());
    if (!m) return '';
    if (m[4] !== undefined && Number(m[4]) === 0) return '';          // شفاف
    var two = function (x) { var s = Number(x).toString(16); return s.length === 1 ? '0' + s : s; };
    return '#' + two(m[1]) + two(m[2]) + two(m[3]);
  }

  function siteBg() {
    var pick = function (el) {
      try { return el ? rgbToHex(getComputedStyle(el).backgroundColor) : ''; } catch (e) { return ''; }
    };
    var light = false;
    try { light = !!(document.body && document.body.classList.contains('light-mode')); } catch (e) {}
    return pick(document.body) || pick(document.documentElement) || (light ? LIGHT : DARK);
  }

  /* The site is a dark game with its own light/dark switch. Painting Telegram's
     light theme over it would break every contrast the pages were built with,
     so the direction is the other way round: the Telegram chrome takes the
     site's colour. Telegram's own theme params stay available to the pages as
     the --tg-theme-* variables the official script sets. */
  function theme(wa) {
    var color = siteBg();
    try { wa.setHeaderColor(color); } catch (e) {}
    try { if (wa.setBackgroundColor) wa.setBackgroundColor(color); } catch (e) {}
    try { if (wa.setBottomBarColor) wa.setBottomBarColor(color); } catch (e) {}
    try { document.documentElement.style.setProperty('--pt-tg-bg', color); } catch (e) {}
  }

  /* الثيم الموسمي بيرسم بعد تحميل الصفحة، فبنتابع تغيّر كلاس/ستايل البودي
     وكمان بنعيد المزامنة مرة بعد التحميل */
  function watchSiteTheme(wa) {
    try {
      if (window.MutationObserver && document.body) {
        new MutationObserver(function () { theme(wa); })
          .observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
      }
    } catch (e) {}
    setTimeout(function () { theme(wa); }, 1500);
    window.addEventListener('load', function () { theme(wa); });
  }

  function viewport(wa) {
    try {
      var h = Number(wa.viewportStableHeight) || 0;
      if (h > 0) document.documentElement.style.setProperty('--pt-tg-vh', h + 'px');
    } catch (e) {}
  }

  var STYLE_ID = 'pt-tg-style';

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      /* الحواف الآمنة (النوتش وشريط الهوم) بتتحط على html مش على body،
         عشان ما نلمسش padding أي صفحة */
      'html.pt-tg{padding-top:max(var(--tg-safe-area-inset-top,0px),var(--tg-content-safe-area-inset-top,0px));',
      'padding-bottom:max(var(--tg-safe-area-inset-bottom,0px),var(--tg-content-safe-area-inset-bottom,0px));',
      'padding-left:var(--tg-safe-area-inset-left,0px);padding-right:var(--tg-safe-area-inset-right,0px);',
      'box-sizing:border-box;background:var(--pt-tg-bg,#0B0D14);}',
      /* ارتفاع الميني أب: 100vh جوه تيليجرام مش دايماً الطول الحقيقي */
      'html.pt-tg body{min-height:calc(var(--pt-tg-vh,100vh) - max(var(--tg-safe-area-inset-top,0px),var(--tg-content-safe-area-inset-top,0px)) - max(var(--tg-safe-area-inset-bottom,0px),var(--tg-content-safe-area-inset-bottom,0px)));}'
    ].join('');
    var el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = css;
    (document.head || document.documentElement).appendChild(el);
  }

  /* ---------- back button = the site's own back ---------- */

  function navDepth() {
    var stored = null;
    try { stored = sessionStorage.getItem(DEPTH_KEY); } catch (e) {}
    var type = 'navigate';
    try {
      var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      if (nav && nav.type) type = nav.type;
    } catch (e) {}
    var depth;
    if (stored === null) depth = 0;                                   // أول صفحة في الميني أب
    else if (type === 'back_forward') depth = Math.max(0, Number(stored) - 1);
    else depth = Number(stored) + 1;
    try { sessionStorage.setItem(DEPTH_KEY, String(depth)); } catch (e) {}
    return depth;
  }

  function back(wa) {
    if (!wa.BackButton) return;
    var depth = navDepth();
    try { depth > 0 ? wa.BackButton.show() : wa.BackButton.hide(); } catch (e) {}
    try {
      wa.BackButton.onClick(function () {
        if (depth > 0) { try { history.back(); return; } catch (e) {} }
        try { wa.BackButton.hide(); } catch (e) {}
      });
    } catch (e) {}
  }

  /* ---------- links that leave the site ---------- */

  function outsideLinks(wa) {
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (!href || /^(mailto:|tel:|javascript:|#)/i.test(href)) return;
      var url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (url.origin === location.origin) return;
      if (/(^|\.)t\.me$|(^|\.)telegram\.me$|(^|\.)telegram\.org$/i.test(url.hostname)) {
        e.preventDefault();
        try { wa.openTelegramLink(a.href); } catch (err) {}
        return;
      }
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
      e.preventDefault();
      try { wa.openLink(a.href); } catch (err) {}
    }, true);
  }

  /* ---------- who is this chat? (username pre-fill only) ---------- */

  function identify(wa) {
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(WHO_KEY) || 'null'); } catch (e) {}
    if (cached && cached.at && Date.now() - cached.at < (cached.linked ? WHO_TTL : WHO_TTL_EMPTY)) { apply(cached); return; }

    var initData = String(wa.initData || '');
    if (!initData) return;
    var url = window.PT_TG_SESSION_URL || SESSION_URL;
    try {
      fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ initData: initData }),
        credentials: 'omit',
        cache: 'no-store'
      }).then(function (r) { return r.json(); }).then(function (out) {
        var rec = { at: Date.now(), linked: !!(out && out.ok && out.linked), account: (out && out.account) || '' };
        try { sessionStorage.setItem(WHO_KEY, JSON.stringify(rec)); } catch (e) {}
        apply(rec);
      }).catch(function () { /* البوت مش رادّ: اللاعب يسجل دخوله بنفسه زي العادي */ });
    } catch (e) {}
  }

  function apply(rec) {
    if (window.PTBossRushTelegram) {
      window.PTBossRushTelegram.linked = !!rec.linked;
      window.PTBossRushTelegram.account = rec.account || '';
    }
    if (rec.linked && rec.account) prefill(rec.account);
  }

  /* بيملأ اسم المستخدم بس، ولو الخانة فاضية. كلمة المرور لسه على اللاعب:
     الدخول الحقيقي في الموقع جلسة Firebase Auth، ومفيش حاجة هنا بتعمل جلسة. */
  function prefill(name) {
    var tries = 0;
    (function look() {
      var input = document.getElementById('usernameInput');
      var shown = input && (input.offsetParent !== null || input.getClientRects().length > 0);
      if (shown && !input.value) {
        input.value = name;
        try { input.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
        var pass = document.getElementById('passwordInput');
        if (pass && !pass.value) { try { pass.focus({ preventScroll: true }); } catch (e) { try { pass.focus(); } catch (e2) {} } }
        hint(name);
        return;
      }
      if (++tries > 80) return;
      setTimeout(look, 250);
    })();
  }

  function hint(name) {
    var en = false;
    try { en = (localStorage.getItem('lang') || 'ar') === 'en'; } catch (e) {}
    var msg = en
      ? 'Welcome back, ' + name + ' — just your password.'
      : 'أهلاً ' + name + ' — اكتب كلمة المرور وخلاص.';
    if (typeof window.showToast === 'function') { try { window.showToast(msg); } catch (e) {} }
  }

  /* ---------- boot ---------- */

  function boot() {
    var wa = window.Telegram && window.Telegram.WebApp;
    if (wa && (wa.initData || payloadInUrl())) return start(wa);
    if (!payloadInUrl()) return;                 // متصفح عادي: مفيش أي حاجة بتحصل
    loadScript(function () {
      var ready = window.Telegram && window.Telegram.WebApp;
      if (ready) start(ready);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
