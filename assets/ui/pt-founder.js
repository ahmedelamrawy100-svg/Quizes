/* ==========================================================================
   Plot Twist — "اللاعبين الأوائل" (the first players).

   The first fifty accounts that opened the site after the launch reward
   shipped own one cosmetic mark: a gold ring around their avatar, carrying one
   tick per place the reward had. The node is called launch/founders and not
   launch/first50 on purpose: the number is the one thing Ahmed keeps changing,
   and it lives in the node's own `cap` field, not in its path. It is a badge, not a rank: nothing here writes roles/users, nothing
   here is read by staff-gate.js, and no gate in the site asks about it. A
   founder keeps exactly the powers they had before.

   Who is a founder is not stored twice. The claim record itself is the list —
   launch/founders/claims/<user> — and this file only reads its keys, shallow, so
   it never pulls another player's balances or timestamps into the page.

   Classic script, because the avatar component that needs it is a classic
   script too:

     <script src="assets/ui/pt-founder.js"></script>      ->  window.PTFounder

   ES modules can use it the same way (import() of this file works: it exports
   nothing and only sets window.PTFounder).

     PTFounder.is(name)              is this account a founder (false until loaded)
     PTFounder.attach(node, name)    put the ring on an avatar box, whenever the
                                     list arrives
     PTFounder.decorate(root)        the same for every [data-ptf-name] in root
     PTFounder.ringHTML()            the ring markup alone
     PTFounder.tagHTML(lang)         the "اللاعبين الأوائل" chip
     PTFounder.label(lang)           the name alone
     PTFounder.add(name)             a claim just happened on this page
     PTFounder.ready()               Promise, resolves once the list is in
     PTFounder.refresh()             drop the cache and read again
   ========================================================================== */
(function (root) {
  'use strict';

  var RTDB = 'https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com';
  var NODE = '/launch/founders/claims';
  var CAP = 50;
  var TTL = 5 * 60 * 1000;          /* a fresh list for five minutes */
  var FAIL_TTL = 60 * 1000;         /* a failed read is retried after a minute */
  var STORE = 'ptFounders';

  var SELF = document.currentScript && document.currentScript.src;
  var CSS = (function () {
    try { return SELF ? new URL('pt-founder.css', SELF).href : 'assets/ui/pt-founder.css'; }
    catch (e) { return 'assets/ui/pt-founder.css'; }
  })();

  /* names that are not an account: they can never be a founder */
  var NOT_PLAYER = {
    '': 1, '?': 1, '-': 1,
    '\u0632\u0627\u0626\u0631': 1,        /* زائر */
    guest: 1, player: 1, unknown: 1, host: 1,
    '\u0644\u0627\u0639\u0628': 1,        /* لاعب */
    '\u0628\u0648\u062a': 1,              /* بوت */
    '\u0645\u0636\u064a\u0641': 1          /* مضيف */
  };

  var set = null;                   /* {key: 1} once the list is in */
  var loading = null;
  var listeners = [];

  function keyOf(name) {
    return String(name == null ? '' : name).trim().toLowerCase();
  }

  function lang() {
    return localStorage.getItem('lang') === 'en' ? 'en' : 'ar';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* ---------- the list ---------- */

  function readStore() {
    try {
      var raw = sessionStorage.getItem(STORE);
      if (!raw) return null;
      var box = JSON.parse(raw);
      if (!box || !box.t || !box.names) return null;
      var age = Date.now() - Number(box.t);
      var limit = box.ok ? TTL : FAIL_TTL;
      if (!(age >= 0 && age < limit)) return null;
      return { ok: !!box.ok, names: box.names };
    } catch (e) { return null; }
  }

  function writeStore(names, ok) {
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ t: Date.now(), ok: !!ok, names: names || {} }));
    } catch (e) { /* private mode: the list just lives for this page */ }
  }

  function load() {
    if (loading) return loading;

    var cached = readStore();
    if (cached) {
      set = cached.ok ? cached.names : null;
      loading = Promise.resolve(set);
      return loading;
    }

    loading = fetch(RTDB + NODE + '.json?shallow=true', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        /* shallow=true answers {user: true}; a plain read answers {user: {...}}.
           Both are accepted so a rules change on the server cannot break this. */
        var names = {};
        if (data && typeof data === 'object') {
          Object.keys(data).forEach(function (k) {
            if (data[k]) names[keyOf(k)] = 1;
          });
        }
        set = names;
        writeStore(names, true);
        return names;
      })
      .catch(function () {
        set = null;
        writeStore({}, false);
        return null;
      })
      .then(function (names) {
        loading = null;
        fire();
        return names;
      });

    return loading;
  }

  function fire() {
    var list = listeners.slice();
    listeners.length = 0;
    list.forEach(function (fn) {
      try { fn(); } catch (e) { /* one broken avatar must not stop the rest */ }
    });
  }

  function ready() {
    if (set) return Promise.resolve(set);
    return load();
  }

  function is(name) {
    var key = keyOf(name);
    if (!key || NOT_PLAYER[key]) return false;
    if (!set) { ready(); return false; }
    return !!set[key];
  }

  function add(name) {
    var key = keyOf(name);
    if (!key || NOT_PLAYER[key]) return;
    if (!set) set = {};
    set[key] = 1;
    var names = {};
    Object.keys(set).forEach(function (k) { names[k] = 1; });
    writeStore(names, true);
    fire();
  }

  function refresh() {
    try { sessionStorage.removeItem(STORE); } catch (e) {}
    set = null;
    loading = null;
    return ready();
  }

  /* ---------- the artwork ---------- */

  var seq = 0;

  function polar(r, deg) {
    var a = (deg - 90) * Math.PI / 180;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
  }

  function n(v) { return Math.round(v * 100) / 100; }

  /* One tick per slot, then the band. Radii are in a 100-unit box that is 152%
     of the avatar, so the band sits outside the widest rank band (1.13x the
     avatar's radius) and the ticks stop at 1.36x.

     The ticks are a dashed circle, not one element per slot: at fifty slots the
     dash length is computed from the circumference, so the ring always carries
     exactly as many marks as the reward had places, and stays a ring and not a
     smear when the number grows. */
  var BAND_R = 40;
  var TICK_R = 43.3;

  function ringSVG() {
    var gid = 'ptfg' + (++seq);
    var out = '';

    out += '<defs><linearGradient id="' + gid + '" x1="0.1" y1="0" x2="0.9" y2="1">' +
      '<stop offset="0" class="ptf-hi"/><stop offset="0.55" class="ptf-mid"/><stop offset="1" class="ptf-lo"/>' +
      '</linearGradient></defs>';

    out += '<circle class="ptf-key" cx="50" cy="50" r="' + n(BAND_R - 1.6) + '"/>';
    out += '<circle class="ptf-band" cx="50" cy="50" r="' + BAND_R + '" stroke="url(#' + gid + ')"/>';

    /* exactly CAP marks around the circle */
    var circ = 2 * Math.PI * TICK_R;
    var step = circ / CAP;
    var dash = Math.max(0.8, Math.min(2.2, step * 0.36));
    out += '<circle class="ptf-tick" cx="50" cy="50" r="' + TICK_R + '"' +
      ' stroke-dasharray="' + n(dash) + ' ' + n(step - dash) + '" stroke-dashoffset="0"/>';

    var s1 = polar(BAND_R, 318), s2 = polar(BAND_R, 42);
    out += '<path class="ptf-lip" d="M' + n(s1[0]) + ' ' + n(s1[1]) + 'A' + BAND_R + ' ' + BAND_R + ' 0 0 1 ' +
      n(s2[0]) + ' ' + n(s2[1]) + '"/>';

    return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + out + '</svg>';
  }

  function ringHTML() {
    return '<span class="ptf-ring" aria-hidden="true">' + ringSVG() + '</span>';
  }

  function label(l) {
    return l === 'en' ? 'First Players' : '\u0627\u0644\u0644\u0627\u0639\u0628\u064a\u0646 \u0627\u0644\u0623\u0648\u0627\u0626\u0644';
  }

  function tagHTML(l) {
    return '<span class="ptf-tag">' + esc(label(l || lang())) + '</span>';
  }

  /* ---------- putting it on an avatar ---------- */

  function css() {
    if (document.querySelector('link[href*="pt-founder.css"]')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = CSS;
    document.head.appendChild(link);
  }

  function ownRing(node) {
    var kids = node.children, i;
    for (i = 0; i < kids.length; i++) {
      if (kids[i].classList && kids[i].classList.contains('ptf-ring')) return kids[i];
    }
    return null;
  }

  function attach(node, name) {
    if (!node) return;
    var key = keyOf(name);
    if (!key || NOT_PLAYER[key]) return;

    function paint() {
      if (!is(key)) return;
      if (ownRing(node)) return;
      node.classList.add('ptf-host');
      node.insertAdjacentHTML('beforeend', ringHTML());
    }

    if (set) { paint(); return; }
    ready().then(paint);
  }

  function decorate(scope) {
    var host = scope || document;
    var nodes = host.querySelectorAll('[data-ptf-name]');
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var name = node.getAttribute('data-ptf-name') || '';
      node.removeAttribute('data-ptf-name');
      attach(node, name);
    }
    return nodes.length;
  }

  function start() {
    css();
    /* avatars that were written as markup with a name on them */
    decorate(document);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  root.PTFounder = {
    CAP: CAP,
    label: label,
    tagHTML: tagHTML,
    ringHTML: ringHTML,
    ringSVG: ringSVG,
    is: is,
    add: add,
    ready: ready,
    refresh: refresh,
    attach: attach,
    decorate: decorate
  };
})(typeof window !== 'undefined' ? window : this);
