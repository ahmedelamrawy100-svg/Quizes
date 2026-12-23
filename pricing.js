/* Plot Twist — rank-aware pricing.
   Owner pays nothing. Admin, Manager, Partner, Builder and Tester pay half.
   The multiplier is applied to the price the page already computed, so an item
   that is already discounted is halved again. Coins and gems only — nothing
   here touches XP, points or free items, and no price ever goes up.

   Ranks come from roles/users/<name> (comma-separated, up to 10), so an
   account holding several ranks gets the best one it holds. */
(function () {
  const FREE = ['owner'];
  const HALF = ['admin', 'manager', 'partner', 'builder', 'tester'];

  function rolesOf(value) {
    if (window.NFRoles) return window.NFRoles.parse(value);
    return String(value || '').split(',').map(function (r) { return r.trim(); }).filter(Boolean);
  }

  function multiplier(value) {
    const list = rolesOf(value).map(function (r) { return r.toLowerCase(); });
    if (list.some(function (r) { return FREE.indexOf(r) !== -1; })) return 0;
    if (list.some(function (r) { return HALF.indexOf(r) !== -1; })) return 0.5;
    return 1;
  }

  function price(base, value) {
    const n = Number(base);
    if (!isFinite(n) || n <= 0) return 0;
    const m = multiplier(value);
    if (m === 1) return n;
    return Math.max(0, Math.round(n * m));
  }

  function isFree(value) { return multiplier(value) === 0; }

  /* One read per page: call once, then price() and cached() are synchronous. */
  const cache = { user: '', value: '', multiplier: 1, isOwner: false, loaded: false };
  async function load(fb, user) {
    const res = window.NFRoles ? await window.NFRoles.resolve(fb, user) : { value: '', isOwner: false };
    cache.user = user || '';
    cache.value = res.value || '';
    cache.multiplier = multiplier(cache.value);
    cache.isOwner = !!res.isOwner;
    cache.loaded = true;
    return cache;
  }
  function cached() { return cache; }

  /* Auto-load the signed-in account's ranks so any page that includes this
     file has correct prices without wiring Firebase itself. Read-only. */
  const DB_URL = 'https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com';
  function autoLoad() {
    let user = '';
    try { user = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase(); } catch (e) { return; }
    if (!user || typeof fetch !== 'function') return;
    fetch(DB_URL + '/roles/users/' + encodeURIComponent(user) + '.json')
      .then(function (r) { return r.ok ? r.json() : ''; })
      .then(function (value) {
        cache.user = user;
        cache.value = typeof value === 'string' ? value : (value == null ? '' : '');
        cache.multiplier = multiplier(cache.value);
        cache.isOwner = isOwnerValue(cache.value);
        cache.loaded = true;
        try { window.dispatchEvent(new CustomEvent('pt:rankready', { detail: cache })); } catch (e) {}
      })
      .catch(function () {});
  }
  function isOwnerValue(value) {
    return rolesOf(value).some(function (r) { return String(r).toLowerCase() === 'owner'; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoLoad);
  else autoLoad();

  window.PTPricing = {
    FREE: FREE,
    HALF: HALF,
    rolesOf: rolesOf,
    multiplier: multiplier,
    price: price,
    isFree: isFree,
    load: load,
    cached: cached
  };
})();
