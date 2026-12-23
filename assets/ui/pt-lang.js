/* Plot Twist — shared EN/AR switch.
   Marks up static copy with data-ar / data-en (+ data-ar-ph / data-en-ph for
   placeholders, data-html when the value is markup). Sets lang + dir, keeps the
   choice in localStorage.lang (same key index.html uses), and dispatches
   'pt-lang-change' so page scripts can re-render dynamic strings.
   Dynamic copy: window.PTLang.t('عربي', 'English'). */
(function () {
  var KEY = 'lang';

  function current() {
    try { return localStorage.getItem(KEY) === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; }
  }

  function apply(lang) {
    lang = lang === 'en' ? 'en' : 'ar';
    var dir = lang === 'en' ? 'ltr' : 'rtl';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    if (document.body) document.body.dir = dir;

    document.querySelectorAll('[data-ar][data-en]').forEach(function (el) {
      var v = lang === 'en' ? el.getAttribute('data-en') : el.getAttribute('data-ar');
      if (el.hasAttribute('data-html')) el.innerHTML = v;
      else el.textContent = v;
    });
    document.querySelectorAll('[data-ar-ph][data-en-ph]').forEach(function (el) {
      el.placeholder = lang === 'en' ? el.getAttribute('data-en-ph') : el.getAttribute('data-ar-ph');
    });
    document.querySelectorAll('[data-ar-label][data-en-label]').forEach(function (el) {
      var v = lang === 'en' ? el.getAttribute('data-en-label') : el.getAttribute('data-ar-label');
      el.setAttribute('aria-label', v);
      el.setAttribute('title', v);
    });
    document.querySelectorAll('[data-pt-lang-btn]').forEach(function (b) {
      b.textContent = lang === 'en' ? 'ع' : 'EN';
      b.setAttribute('aria-pressed', lang === 'en' ? 'true' : 'false');
      b.setAttribute('data-ar-label', 'تبديل اللغة');
      b.setAttribute('data-en-label', 'Switch language');
      b.setAttribute('aria-label', lang === 'en' ? 'Switch language' : 'تبديل اللغة');
      b.setAttribute('title', lang === 'en' ? 'Switch language' : 'تبديل اللغة');
    });
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    document.dispatchEvent(new CustomEvent('pt-lang-change', { detail: { lang: lang } }));
  }

  window.PTLang = {
    current: current,
    get: current,
    apply: apply,
    toggle: function () { var n = current() === 'en' ? 'ar' : 'en'; apply(n); return n; },
    t: function (ar, en) { return current() === 'en' ? en : ar; }
  };

  function boot() {
    apply(current());
    document.querySelectorAll('[data-pt-lang-btn]').forEach(function (b) {
      b.addEventListener('click', function () { window.PTLang.toggle(); });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
