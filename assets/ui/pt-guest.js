/* Plot Twist — guest mode (a visitor with no session).

   The site is playable without an account: the homepage, the library and every
   quiz. What a guest may not do is touch a player's own record. This file is the
   one definition of "guest", plus the gate that turns an account-only tap into
   the sign-in card instead of a half-loaded page.

   Loaded by index.html and imported by quiz-core.js, so the homepage and every
   quiz page share it. */

(function () {
  'use strict';

  var NON_PLAYER = ['', 'زائر', 'guest', 'unknown'];

  function storedName() {
    try { return String(localStorage.getItem('loggedInUser') || '').trim().toLowerCase(); }
    catch (e) { return ''; }
  }

  function isGuest() { return NON_PLAYER.indexOf(storedName()) >= 0; }

  /* pages that read or write a player's own record */
  var ACCOUNT_PAGES = [
    'shop.html', 'market.html', 'inventory.html', 'card-shop.html', 'season-pass.html',
    'avatars.html', 'achievements.html', 'daily-quests.html', 'profile.html', 'account.html',
    'inbox.html', 'messages.html', 'notifications.html', 'teams.html', 'rooms.html', 'chat.html',
    'card-battle.html', 'bomb.html', 'imposter.html', 'co-op.html', 'detective.html',
    'spot-the-lie.html', 'turn-battle.html', 'story.html', 'world-map.html',
    'auctions.html', 'live-auction.html',
    'admin.html', 'owner.html', 'owner-season.html', 'manager.html', 'partner.html',
    'tester.html', 'dev-dashboard.html', 'restricted.html'
  ];

  function pageOf(href) {
    try { return new URL(href, location.href).pathname.split('/').pop().toLowerCase(); }
    catch (e) { return ''; }
  }

  function noticeText() {
    var en = false;
    try { en = (localStorage.getItem('lang') || 'ar') === 'en'; } catch (e) {}
    return en
      ? 'That part needs an account. Sign in, or create one in a few seconds, and come right back.'
      : 'الحتة دي محتاجة حساب. سجّل دخولك أو اعمل حساب في ثواني وارجع كمّل.';
  }

  /* the homepage owns the one sign-in card; every other page sends the visitor to it */
  function askToSignIn(message) {
    var text = String(message || noticeText()).trim();
    if (typeof window.ptOpenAuth === 'function') { window.ptOpenAuth(text); return; }
    try { sessionStorage.setItem('ptSignInNotice', text); } catch (e) {}
    try { location.href = new URL('index.html?signin=1', location.href).toString(); }
    catch (e) { location.href = 'index.html?signin=1'; }
  }

  function block(event) {
    event.preventDefault();
    event.stopPropagation();
    askToSignIn();
  }

  /* one capture-phase gate for every account-only link, on every page */
  document.addEventListener('click', function (event) {
    if (!isGuest() || event.defaultPrevented) return;
    var node = event.target;
    while (node && node.nodeType === 1) {
      if (node.hasAttribute('data-account-only')) { block(event); return; }
      if (node.tagName === 'A') {
        var href = node.getAttribute('href') || '';
        if (href && href.charAt(0) !== '#' && ACCOUNT_PAGES.indexOf(pageOf(href)) >= 0) { block(event); return; }
      }
      if (node === document.body) break;
      node = node.parentNode;
    }
  }, true);

  /* Pages that draw their own header (library, search, movie genie, the arenas)
     show a coin/gem balance read from the player's record. A guest has no record,
     so the chip is hidden instead of sitting there at zero. */
  var GUEST_HIDE = ['#navCoinDisplay', '[data-gem-chip]', '.pt-gem-row', '[data-account-only]'];

  function markGuest() {
    if (!isGuest()) return;
    try { document.body.classList.add('is-guest'); } catch (e) {}
    if (document.getElementById('ptGuestStyles')) return;
    var st = document.createElement('style');
    st.id = 'ptGuestStyles';
    st.textContent = GUEST_HIDE.map(function (sel) { return 'body.is-guest ' + sel; }).join(',') + '{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', markGuest);
  else markGuest();

  window.PTGuest = {
    isGuest: isGuest,
    name: storedName,
    askToSignIn: askToSignIn,
    /* the one thing that matters for the database: a guest never writes */
    canWrite: function () { return !isGuest(); }
  };
})();
