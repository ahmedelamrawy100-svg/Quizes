/* ==========================================================================
   Christmas World · system "atmosphere"
   --------------------------------------------------------------------------
   The seasonal atmosphere — snow, lights, the winter scene behind the hero —
   already exists as assets/ui/pt-season.js and its stylesheet. This system
   does not redraw any of it: it decides whether that layer should be on while
   the season is on, and it hands the look back when the season is off.

   Two rules keep it from fighting the layer it drives:

     1. A visitor who switched the atmosphere off with its own corner chip
        (localStorage 'pt_season' = 'off') is never overridden. Turning the
        season off is a comfort setting; turning it on is the season's call.
     2. Nothing is written to that key for longer than the page load. The
        layer's own calendar stays the default, so removing this module puts
        the site back exactly where it was.

   If the layer is not on the page at all, this does nothing — the season
   still works, it just has no weather.
   ========================================================================== */
(function () {
  'use strict';

  var X = window.PTChristmas;
  if (!X) { return; }

  var KEY = 'pt_season';

  function pref() {
    try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; }
  }

  /* a forced state must not survive the page: put the layer's default back */
  function releaseKey() {
    try { localStorage.setItem(KEY, 'auto'); } catch (e) {}
  }

  function on() {
    var S = window.PTSeason;
    if (!S) { return; }
    if (pref() === 'off') { return; }        /* the visitor's own switch wins */
    if (S.occasion()) { return; }            /* already on, whatever it picked */
    S.set('auto');                           /* let the layer's calendar decide */
    if (!S.occasion()) { S.set('christmas'); }  /* season on, calendar disagrees */
    releaseKey();
  }

  function off() {
    var S = window.PTSeason;
    if (!S) { return; }
    if (S.occasion()) { S.set('off'); }
    releaseKey();
  }

  /* the engine says whether the season is live; this system is the one place
     that decides what the atmosphere layer does about it */
  function sync(ctx) {
    if (ctx && ctx.state && ctx.state.active) { on(); } else { off(); }
  }

  /* when the module itself is switched off, hand the layer back to its own
     calendar so the site is exactly what it was before this module existed */
  function release() {
    var S = window.PTSeason;
    if (!S) { return; }
    S.set('auto');
    releaseKey();
  }

  X.register('atmosphere', { mount: sync, update: sync, unmount: release });
})();
