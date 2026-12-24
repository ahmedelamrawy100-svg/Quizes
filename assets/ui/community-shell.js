/* ==========================================================================
   Boss Rush — community shell (top bar + player stats)
   Shared by inbox.html, teams.html, comments.html, community-quizzes.html.
   Reads the player's own record over the Firebase REST API (one small GET),
   so the pages do not each open their own Firebase app just for the header.
   ========================================================================== */
(function () {
  var RTDB = 'https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com';
  var me = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase();
  var guest = !me || me === 'زائر' || me === 'unknown';

  var L = {
    ar: { home: 'رجوع للرئيسية', level: 'المستوى', coins: 'كوينز', friends: 'أصدقاء', me: 'أنت', guest: 'زائر', signin: 'سجّل دخولك', theme: 'الوضع', lang: 'EN', sub: 'المجتمع والصندوق' },
    en: { home: 'Back to home', level: 'Level', coins: 'Coins', friends: 'Friends', me: 'You', guest: 'Guest', signin: 'Sign in', theme: 'Theme', lang: 'ع', sub: 'Community & Inbox' }
  };
  function lang() { return localStorage.getItem('lang') === 'en' ? 'en' : 'ar'; }
  function t(k) { return (L[lang()] || L.ar)[k]; }

  var DEFAULT_AV = 'assets/ui/pt-avatar-default.png';
  var state = { user: null, friends: 0 };

  /* the site's one formatter is assets/ui/pt-compact.js (window.ptCompactNumber),
     the same one the home page prints. Without it this header said 1001K for a
     balance the home page showed as 1M. The copy below only serves a page that
     has not loaded that script, and keeps the same rules. */
  function compact(n) {
    if (typeof window.ptCompactNumber === 'function') { return window.ptCompactNumber(n); }
    var v = Number(n) || 0, a = Math.abs(v), trim = function (s) { return String(s).replace(/\.0$/, ''); };
    if (a >= 1e15) return trim((v / 1e15).toFixed(1)) + 'Q';
    if (a >= 1e12) return trim((v / 1e12).toFixed(a >= 1e13 ? 0 : 1)) + 'T';
    if (a >= 1e9) return trim((v / 1e9).toFixed(a >= 1e10 ? 0 : 1)) + 'B';
    if (a >= 1e6) return trim((v / 1e6).toFixed(a >= 1e7 ? 0 : 1)) + 'M';
    if (a >= 1e4) return trim((v / 1e3).toFixed(0)) + 'K';
    return v.toLocaleString('en-US');
  }

  /* the site's one curve (assets/ui/pt-level.js); this file keeps no formula of its own */
  function levelOf(u) {
    if (!u) return 1;
    return window.PTLevel ? window.PTLevel.levelInfo(u.xp).level : 1;
  }

  function avOf(u) {
    return (u && (u.profilePic || u.avatar)) || DEFAULT_AV;
  }

  function applyTheme() {
    /* the site's switch writes 'theme' (pt-mode.js and every page read that key);
       reading 'pt-theme' here left these pages dark while the rest of the site went light */
    var th = localStorage.getItem('theme') === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', th);
    var surf = document.querySelector('.pt-surface');
    if (surf) surf.setAttribute('data-theme', th);
    var b = document.getElementById('cmThemeBtn');
    if (b) b.title = t('theme');
  }

  function render() {
    var bar = document.getElementById('cmBar');
    if (!bar) return;
    var u = state.user || {};
    var name = u.displayName || u.username || (guest ? t('guest') : me);
    bar.innerHTML =
      '<a class="cm-brand" href="index.html" title="' + t('home') + '">' +
        '<img src="pic/Logo.png" alt="">' +
        '<span><b>Boss Rush</b><small>' + t('sub') + '</small></span>' +
      '</a>' +
      /* a guest has no level, coins or friends: the stat row would be three zeros
         standing in for a record that does not exist, so it is not drawn at all */
      (guest ? '' : '<div class="cm-stats">' +
        '<span class="cm-stat cm-stat--violet"><img src="assets/ui/pt-level-ring.png" alt=""><b>' + levelOf(u) + '</b><small>' + t('level') + '</small></span>' +
        '<span class="cm-stat cm-stat--gold" id="cmCoins"><img src="assets/ui/coin-gold.png" alt=""><b>0</b><small>' + t('coins') + '</small></span>' +
        '<span class="cm-stat"><img src="assets/ui/lb-ico-chart.png" alt=""><b id="cmFriends">' + (state.friends || 0) + '</b><small>' + t('friends') + '</small></span>' +
      '</div>') +
      (guest
        ? '<a class="cm-me" href="index.html?signin=1" style="text-decoration:none;color:inherit;"><span><b>' + t('guest') + '</b><span>' + t('signin') + '</span></span></a>'
        : '<div class="cm-me">' +
            '<img src="' + avOf(u) + '" alt="" id="cmMeAv">' +
            '<span><b>' + (name || t('guest')) + '</b><span>' + t('me') + '</span></span>' +
          '</div>') +
      '<div class="cm-tools">' +
        '<a class="cm-tool" href="index.html" title="' + t('home') + '"><img src="assets/ui/lb-ico-chev-left.png" alt=""></a>' +
        '<button class="cm-tool" id="cmLangBtn" type="button">' + t('lang') + '</button>' +
        '<button class="cm-tool" id="cmThemeBtn" type="button" title="' + t('theme') + '"><img src="assets/ui/sp-ic-sun.png" alt=""></button>' +
      '</div>';

    var lb = document.getElementById('cmLangBtn');
    if (lb) lb.onclick = function () {
      localStorage.setItem('lang', lang() === 'en' ? 'ar' : 'en');
      location.reload();
    };
    var tb = document.getElementById('cmThemeBtn');
    if (tb) tb.onclick = function () {
      localStorage.setItem('theme', localStorage.getItem('theme') === 'light' ? 'dark' : 'light');
      applyTheme();
      document.dispatchEvent(new CustomEvent('cm-theme'));
    };
    var coins = document.getElementById('cmCoins');
    if (coins && u && u.coins != null) {
      coins.querySelector('b').textContent = compact(u.coins);
      coins.title = Number(u.coins).toLocaleString('en-US') + ' coins';
    }
  }

  /* the page's own language switch fires pt:lang. The bar is drawn once, from
     localStorage, so without this it kept the old language until a reload. */
  document.addEventListener('pt:lang', function () { applyTheme(); render(); });

  async function load() {
    if (guest) { render(); return; }
    try {
      var r = await fetch(RTDB + '/users_data/' + me + '.json', { cache: 'no-store' });
      state.user = (await r.json()) || {};
    } catch (e) { state.user = {}; }
    try {
      var f = await fetch(RTDB + '/friends/' + me + '.json', { cache: 'no-store' });
      var fv = (await f.json()) || {};
      state.friends = Object.keys(fv).length;
    } catch (e) { }
    render();
  }

  applyTheme();
  window.CMShell = {
    me: me, guest: guest, lang: lang, t: t, compact: compact, levelOf: levelOf, avOf: avOf,
    data: function () { return state; },
    reload: load,
    avatarFor: function (u) {
      var rec = (state.user && String(u).toLowerCase() === me) ? state.user : null;
      return rec ? avOf(rec) : null;
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();

/* ---------- language: any element with data-ar / data-en follows <html lang> ---------- */
(function () {
  function applyDataLang() {
    var L = document.documentElement.lang === 'en' ? 'en' : 'ar';
    var nodes = document.querySelectorAll('[data-ar][data-en]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i], v = el.getAttribute('data-' + L);
      if (v == null) continue;
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        if (el.placeholder !== v) el.placeholder = v;
      } else if (el.textContent.trim() !== v) {
        el.textContent = v;
      }
    }
  }
  window.cmApplyDataLang = applyDataLang;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyDataLang);
  else applyDataLang();
  new MutationObserver(applyDataLang).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
