/* ==========================================================================
   Plot Twist — the one place the saved light/dark choice is read.
   Every page takes the mode from here: localStorage 'theme' ('light' | 'dark'),
   the key index.html's switch already writes.

   It does three things:
   1. sets html[data-theme] and body.light-mode, so both the new token system
      (pt-theme.css) and the old body.light-mode rules in style.css react;
   2. injects override rules that BEAT theme-engine's forced background —
      theme-engine writes `html{background:#050510!important}` and
      `body{background-color:#050510!important}`, and an !important rule on a
      bare element loses to one with higher specificity, which is what the
      html[data-theme="light"] selectors below are for;
   3. follows the choice across tabs (storage event) and exposes window.PTMode
      so a page's own switch can call PTMode.apply() after it toggles.

   Load it in <head> on any page that does not already load theme-engine.js:
     <script src="assets/ui/pt-mode.js"></script>
   ========================================================================== */
(function () {
  'use strict';

  var STYLE_ID = 'pt-mode-style';
  var KEY = 'theme';

  /* 'theme' is the key the site reads. Pages used to save their own
     ('pt-theme', 'pt_theme', 'sp-theme'), so a player who picked light on one of
     them keeps it: the first older key found is copied to 'theme' once. */
  var LEGACY_KEYS = ['pt-theme', 'pt_theme', 'sp-theme'];
  function saved() {
    try {
      var v = localStorage.getItem(KEY);
      if (v === 'light' || v === 'dark') { return v; }
      for (var i = 0; i < LEGACY_KEYS.length; i++) {
        var old = localStorage.getItem(LEGACY_KEYS[i]);
        if (old === 'light' || old === 'dark') { localStorage.setItem(KEY, old); return old; }
      }
      return 'dark';
    } catch (e) { return 'dark'; }
  }

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) { return; }
    var st = document.createElement('style');
    st.id = STYLE_ID;
    /* specificity 0,1,1 and 0,1,2 — both above theme-engine's bare html/body */
    st.textContent =
      'html[data-theme="light"]{background:#F3F1FD !important;}' +
      'html[data-theme="light"] body{background-color:#F3F1FD !important;' +
      'background-image:none !important;color:#1B1730 !important;}' +
      'html[data-theme="dark"]{background:#05060B !important;}' +
      'html[data-theme="dark"] body{background-color:#05060B !important;}';
    document.head.appendChild(st);
  }

  function apply(mode) {
    var m = mode === 'light' ? 'light' : 'dark';
    ensureStyle();
    document.documentElement.setAttribute('data-theme', m);
    if (document.body) {
      document.body.classList.toggle('light-mode', m === 'light');
    } else {
      document.addEventListener('DOMContentLoaded', function () {
        document.body.classList.toggle('light-mode', m === 'light');
      }, { once: true });
    }
    document.documentElement.style.colorScheme = m;
    return m;
  }

  function set(mode) {
    try { localStorage.setItem(KEY, mode === 'light' ? 'light' : 'dark'); } catch (e) {}
    apply(mode);
  }

  function toggle() {
    set(saved() === 'light' ? 'dark' : 'light');
    return saved();
  }

  window.PTMode = { apply: apply, set: set, toggle: toggle, saved: saved };

  /* --- language: the same one-place bridge, so direction follows the language
     everywhere instead of per page. key 'lang' is the one the site already writes. */
  var LANG_KEY = 'lang';

  function savedLang() {
    try { return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'ar'; }
    catch (e) { return 'ar'; }
  }

  function applyLang(lang) {
    var l = lang === 'en' ? 'en' : 'ar';
    document.documentElement.setAttribute('lang', l);
    document.documentElement.setAttribute('dir', l === 'en' ? 'ltr' : 'rtl');
    try { document.dispatchEvent(new CustomEvent('pt-lang-change', { detail: { lang: l } })); } catch (e) {}
    return l;
  }

  window.PTMode.applyLang = applyLang;
  window.PTMode.savedLang = savedLang;
  window.PTMode.setLang = function (l) {
    try { localStorage.setItem(LANG_KEY, l === 'en' ? 'en' : 'ar'); } catch (e) {}
    return applyLang(l);
  };


  apply(saved());
  applyLang(savedLang());

  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { apply(saved()); }
    if (e.key === LANG_KEY) { applyLang(savedLang()); }
  });
})();

/* Shared notification drawer loader. */
(function () {
  var from = document.currentScript && document.currentScript.src;
  function load() {
    if (!from || !document.head || document.getElementById('notifDrawer') ||
        document.getElementById('ptnbDrawer') || document.querySelector('script[src*="pt-notif.js"]')) return;
    var s = document.createElement('script');
    s.src = new URL('pt-notif.js', from).href; document.head.appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load, { once: true }); else load();
})();
