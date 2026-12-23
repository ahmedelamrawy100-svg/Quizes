/* Applies the saved mode and language before the page paints.
   The site's shared bridge is assets/ui/pt-mode.js (window.PTMode). This file only
   fills in when that script is not reachable, using the same contract the rest of
   the site writes: localStorage 'theme' ('light'|'dark') and 'lang' ('ar'|'en'),
   mirrored onto html[data-theme] / html[lang] / html[dir].
   ?theme=light|dark and ?lang=ar|en win over the saved values (handy for demos). */
(function () {
  'use strict';
  var M = window.PTMode;
  var params = new URLSearchParams(window.location.search);

  function stored(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
  }

  var theme = params.get('theme') || stored('theme', 'dark');
  theme = theme === 'light' ? 'light' : 'dark';
  var lang = params.get('lang') || stored('lang', 'ar');
  lang = lang === 'en' ? 'en' : 'ar';

  if (M && typeof M.set === 'function' && typeof M.setLang === 'function') {
    M.set(theme);
    M.setLang(lang);
  } else {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', lang === 'en' ? 'ltr' : 'rtl');
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem('theme', theme);
      localStorage.setItem('lang', lang);
    } catch (e) { /* private mode */ }
  }
})();
