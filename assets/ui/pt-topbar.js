/* ==========================================================================
   Boss Rush — shared top bar with the EN/AR switch
   One component for every page: back link (optional), brand, coins (optional),
   and the language switch. The switch flips <html lang> and <html dir>,
   remembers the choice under the key the rest of the site already uses ('lang'),
   and fires a 'pt:lang' event so a page can re-render its own strings.

   <div id="pt-top"></div>
   <script src="assets/ui/pt-topbar.js"></script>
   <script>
     PTTopbar.mount(document.getElementById('pt-top'), {
       back: 'index.html', backLabel: 'رجوع',
       coins: 2840, avatar: 'ك', level: 42, name: 'كريم'
     });
   </script>
   ========================================================================== */
(function () {
  'use strict';

  function currentLang() {
    return localStorage.getItem('lang') === 'en' ? 'en' : 'ar';
  }

  function applyLang(lang) {
    var html = document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'en' ? 'ltr' : 'rtl');
    localStorage.setItem('lang', lang);
    document.dispatchEvent(new CustomEvent('pt:lang', { detail: { lang: lang } }));
  }

  function mount(host, opts) {
    if (!host) { return null; }
    var o = opts || {};
    var base = o.assetBase || 'assets/ui/';
    var lang = currentLang();

    host.classList.add('pt-topnav');
    host.innerHTML = '';

    var right = document.createElement('div');
    right.className = 'pt-topnav-side';
    if (o.back) {
      var a = document.createElement('a');
      a.className = 'pt-topnav-back';
      a.href = o.back;
      a.textContent = lang === 'en' ? (o.backLabelEn || 'Back') : (o.backLabel || 'رجوع');
      right.appendChild(a);
    }
    var brand = document.createElement('span');
    brand.className = 'pt-brand';
    brand.innerHTML = 'BOSS RUSH<i>BR</i>';
    right.appendChild(brand);

    var left = document.createElement('div');
    left.className = 'pt-topnav-side';

    if (typeof o.coins === 'number') {
      var coin = document.createElement('span');
      coin.className = 'pt-pill pt-pill--gold';
      coin.innerHTML = '<img class="pt-art" src="' + base + 'coin.png" alt=""><span>' +
        o.coins.toLocaleString('en-US') + '</span>';
      left.appendChild(coin);
    }
    if (o.level && window.PTLevel) {
      var who = document.createElement('span');
      who.className = 'pt-avatar';
      who.innerHTML = '<span class="pt-face">' + (o.avatar || '') + '</span><span>' +
        window.PTLevel.levelLabel(o.xp || 0, o.name || '', lang) + '</span>';
      left.appendChild(who);
    }

    var sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'pt-lang';
    sw.setAttribute('aria-label', lang === 'en' ? 'Switch to Arabic' : 'التبديل للإنجليزي');
    sw.innerHTML = '<span class="' + (lang === 'ar' ? 'is-on' : '') + '">ع</span><span class="' + (lang === 'en' ? 'is-on' : '') + '">EN</span>';
    sw.addEventListener('click', function () {
      lang = lang === 'ar' ? 'en' : 'ar';
      applyLang(lang);
      mount(host, o);
    });
    left.appendChild(sw);

    /* the site's one sound switch and its volume, on every page with a top bar */
    if (window.ptSfx && window.ptSfx.mountControl) {
      var sfxHost = document.createElement('div');
      sfxHost.className = 'pt-topnav-sfx';
      left.appendChild(sfxHost);
      window.ptSfx.mountControl(sfxHost, { mode: 'both' });
    }

    host.appendChild(right);
    host.appendChild(left);

    if (!document.documentElement.getAttribute('dir')) { applyLang(lang); }
    return host;
  }

  window.PTTopbar = { mount: mount, applyLang: applyLang, currentLang: currentLang };
})();
