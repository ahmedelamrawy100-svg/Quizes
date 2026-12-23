/* ==========================================================================
   Plot Twist — the account avatar in the battle header.

   The battle header (.ptb-bar) is the same markup on the five arena pages:
   rooms, turn-battle, card-battle, imposter, bomb. Its account pill carries the
   level ring and the level/name line, and it never carried a face. This puts the
   signed-in account's avatar there, wearing the same rank frame the profile page
   and the arena avatars use:

     <script type="module" src="assets/ui/pt-account-chip.js"></script>

   The frame, its ladder and its precedence come from assets/ui/pt-rank-frame.js
   and the rank from roles/users/<name>, so nothing is copied here. The photo is
   users_data/<name>/profilePic, and the account's initials stand in when there
   is no photo or the photo fails — the same fallback the arena avatar uses.

   A guest (no session) gets no frame, and a bot never gets one. The avatar is
   inserted inside the existing pill, so the bar's height and its other contents
   are untouched. Its box is styled in pt-battles.css (.ptb-ava).
   ========================================================================== */
(function () {
  'use strict';

  var RTDB = 'https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com';
  var GUEST = ['', 'زائر', 'unknown'];
  var BOTS = ['بوت الساحة الخارق', 'Arena Master Bot'];

  function lang() {
    return localStorage.getItem('lang') === 'en' ? 'en' : 'ar';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* two letters, the way the arena avatar and the profile friends list do it */
  function initials(source) {
    var clean = String(source || '').replace(/[^\p{L}\p{N}]/gu, '');
    return (clean.slice(0, 2) || '?').toUpperCase();
  }

  function readJSON(path) {
    return fetch(RTDB + path + '.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  /* the helper is normally already on the page (the arena imports it); load it
     only when it is not, and never let a missing helper break the header */
  function helper() {
    if (window.PTRank) return Promise.resolve(window.PTRank);
    return import(new URL('pt-rank-frame.js', import.meta.url).href).catch(function () { return null; });
  }

  /* the frame is drawn by pt-rank-frame.css. card-battle already links it; the
     other four arena pages do not, and an unstyled frame is a bare circle, so the
     component carries its own stylesheet instead of asking five pages to. */
  function style() {
    return new Promise(function (done) {
      if (document.querySelector('link[href*="pt-rank-frame.css"]')) return done();
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = new URL('pt-rank-frame.css', import.meta.url).href;
      link.addEventListener('load', function () { done(); });
      link.addEventListener('error', function () { done(); });
      document.head.appendChild(link);
    });
  }

  function box(pill) {
    var el = pill.querySelector('.ptb-ava');
    if (el) return el;
    el = document.createElement('span');
    el.className = 'ptb-ava';
    el.id = 'barAva';
    /* the level ring keeps its place: the face goes just before it */
    var ring = pill.querySelector('.ptb-level-ring');
    pill.insertBefore(el, ring || pill.firstChild);
    return el;
  }

  /* the face only ever adds the photo or the initials: the frame is already in
     the box and must survive, so nothing here clears it */
  function face(el, url, name) {
    var old = el.querySelector('img, .ptb-ava-ini');
    if (old) old.remove();
    el.classList.remove('ptb-ava--ini');
    var ini = function () {
      el.classList.add('ptb-ava--ini');
      el.insertAdjacentHTML('beforeend', '<span class="ptb-ava-ini">' + esc(initials(name)) + '</span>');
    };
    if (!url) { ini(); return; }
    var img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    /* a dead photo falls back to the initials, never to an empty circle */
    img.addEventListener('error', function () { img.remove(); ini(); });
    img.src = url;
    el.appendChild(img);
  }

  var busy = false;

  function paint() {
    var pill = document.getElementById('barLevel');
    if (!pill) return;
    var me = String(localStorage.getItem('loggedInUser') || '').trim().toLowerCase();
    if (GUEST.indexOf(me) >= 0) return;                 /* a guest gets no frame */
    if (busy) return;
    busy = true;

    Promise.all([
      helper(),
      style(),
      readJSON('/roles/users/' + encodeURIComponent(me)),
      readJSON('/users_data/' + encodeURIComponent(me))
    ]).then(function (out) {
      var RF = out[0], role = out[2], user = out[3] || {};
      if (!RF || typeof RF.rankFrameHTML !== 'function') return;
      var shown = String(user.displayName || user.username || me).trim();
      if (BOTS.indexOf(shown) >= 0) return;             /* a bot never gets one */

      var el = box(pill);
      el.innerHTML = RF.rankFrameHTML(role, { lang: lang() });
      el.title = RF.rankLabel(role, lang());
      face(el, /^https?:/i.test(String(user.profilePic || '')) ? String(user.profilePic) : '', shown);
    }).catch(function () {
      /* nothing to draw: the pill stays exactly as it was */
    }).then(function () { busy = false; });
  }

  function start() {
    paint();
    /* the level/name line re-paints on a language switch; the frame follows */
    document.addEventListener('pt-lang-change', paint);
    document.addEventListener('pt:lang', paint);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.PTAccountChip = { paint: paint };
})();
