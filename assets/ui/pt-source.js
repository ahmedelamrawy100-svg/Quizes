/* ==========================================================================
   Plot Twist — where a visitor came from.

   A campaign link carries ?from=tt (or dc, gr, …). This file remembers that
   token for the visitor and nothing else: it is written onto the account once,
   the first time that visitor signs up or claims the launch reward, so Ahmed can
   count where players came from after the launch.

   It is a hint, not a fact. A player can put ?from=anything in the address bar,
   and a value here never decides a reward, a permission or an identity — the
   launch reward is the same for every source today (Ahmed's call, 23 Dec 2026).

   Only the sanitised token is stored: the rest of the query string, the path
   and the referrer are never kept.

     <script src="assets/ui/pt-source.js"></script>   ->  window.PTSource

     PTSource.get()    the remembered token, '' when there is none
     PTSource.init()   read the URL again (safe to call any number of times)
   ========================================================================== */
(function (root) {
  'use strict';

  var KEY = 'ptSrc';
  var AT = 'ptSrcAt';
  var PARAM = 'from';
  var SHAPE = /^[a-z0-9_-]{1,24}$/;

  function clean(value) {
    var v = String(value == null ? '' : value).trim().toLowerCase();
    return SHAPE.test(v) ? v : '';
  }

  function fromUrl() {
    try {
      var params = new URLSearchParams(location.search);
      return clean(params.get(PARAM));
    } catch (e) {
      return '';
    }
  }

  function get() {
    try {
      var v = clean(localStorage.getItem(KEY));
      return v;
    } catch (e) { return ''; }
  }

  function init() {
    var incoming = fromUrl();
    if (!incoming) return get();
    /* first source wins: a visitor who arrived from a TikTok link and later
       opened a Discord link stays a TikTok arrival, which is what the launch
       numbers should say */
    if (get()) return get();
    try {
      localStorage.setItem(KEY, incoming);
      localStorage.setItem(AT, String(Date.now()));
    } catch (e) { /* private mode: nothing is remembered, nothing breaks */ }
    return incoming;
  }

  root.PTSource = { get: get, init: init, clean: clean };

  init();
})(typeof window !== 'undefined' ? window : this);
