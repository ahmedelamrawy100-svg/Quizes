/* ==========================================================================
   Boss Rush — a tab that can be linked to.
   --------------------------------------------------------------------------
   A tab that only exists after a click is a place nobody can send a link to.
   This helper makes the tab strips that already exist addressable, without
   touching how any of them work:

     <script src="assets/ui/pt-tabs-url.js" defer
             data-tab-selector=".sp-tab" data-tab-attr="data-tab"></script>

   On load it reads ?tab=<value> (or #<value> when there is no query), finds
   the matching tab and clicks it, so the page's own handler does the work and
   the page's own state stays the only source of truth. It then keeps the URL
   in step: clicking a tab writes ?tab=<value> with history.replaceState, so
   the address bar always shows where the person is.

   With no ?tab= in the URL it does nothing at all — a page opened the way it
   is opened today behaves exactly as it does today.

   A tab behind a sign-in wall or an empty state still resolves: the click
   lands, the page shows its own gate, and the URL keeps the tab.
   ========================================================================== */
(function () {
  'use strict';

  var ACTIVE = ['is-active', 'active', 'is-on', 'is-selected'];

  function script() {
    return document.currentScript || document.querySelector('script[data-tab-selector]');
  }

  function wanted() {
    var v = '';
    try { v = new URLSearchParams(location.search).get('tab') || ''; } catch (e) { v = ''; }
    if (!v) v = String(location.hash || '').replace(/^#/, '');
    return v ? String(v).trim() : '';
  }

  function isActive(el) {
    if (!el) return false;
    if (el.getAttribute && el.getAttribute('aria-selected') === 'true') return true;
    var cls = ' ' + String(el.className || '') + ' ';
    for (var i = 0; i < ACTIVE.length; i++) {
      if (cls.indexOf(' ' + ACTIVE[i] + ' ') >= 0) return true;
    }
    return false;
  }

  function find(selector, attr, value) {
    var list;
    try { list = document.querySelectorAll(selector); } catch (e) { return null; }
    for (var i = 0; i < list.length; i++) {
      if (list[i].getAttribute(attr) === value) return list[i];
    }
    return null;
  }

  function remember(value) {
    if (!value) return;
    try {
      var url = new URL(location.href);
      if (url.searchParams.get('tab') === value) return;
      url.searchParams.set('tab', value);
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) { /* a browser that will not take it keeps the URL it has */ }
  }

  function apply(opts) {
    var o = opts || {};
    var attr = o.attr || 'data-tab';
    var selector = o.selector || ('[' + attr + ']');
    var want = wanted();
    if (!want) return;                       /* no ?tab=, nothing changes */

    var tries = 0;
    (function attempt() {
      var el = find(selector, attr, want);
      if (el) {
        if (isActive(el)) { remember(want); return; }
        try { el.click(); } catch (e) {}
        /* a strip that re-renders itself (the card shop rebuilds its pills on
           every pick) replaces the button under us, so look again next round */
        if (isActive(find(selector, attr, want))) { remember(want); return; }
      }
      if (++tries < 20) setTimeout(attempt, 130);
    })();

    document.addEventListener('click', function (ev) {
      var node = ev.target;
      var b = node && node.closest ? node.closest(selector) : null;
      if (!b) return;
      var v = b.getAttribute(attr);
      if (v) remember(v);
    }, true);
  }

  var s = script();
  if (!s) return;
  apply({
    selector: s.getAttribute('data-tab-selector') || '',
    attr: s.getAttribute('data-tab-attr') || 'data-tab'
  });
})();
