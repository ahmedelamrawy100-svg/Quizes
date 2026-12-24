/* ==========================================================================
   Boss Rush — the quiz payout. One calculation, every quiz that pays.

   The numbers are the owner's, and this file is the only place they exist:
     normal completion   75 coins + 5 gems
     speedrun            50% more = 112 coins + 7 gems (rounded down)

   What still multiplies, and what never does:
     - coins are multiplied by the seasonal event, the Double Coins boost and
       the equipped character's perk, in that order, the same multipliers the
       result screen prints;
     - gems are premium currency and are never multiplied, the same rule the
       shop uses for a gem-priced item;
     - nothing is scaled down for a low score: a finished quiz pays the full
       amount, and a speedrun pays the speedrun amount.

   Loaded two ways, which is why it writes to window instead of exporting:
   quiz-core.js imports it as a module (every *Quiz.html page), and quiz.html
   loads it with a plain <script> tag before its own inline script.
   ========================================================================== */
(function (root) {
  'use strict';

  /* the numbers live in assets/data/quiz-rewards.js. These are the fallbacks
     for the case where that file did not load, never a second definition: every
     value below is read from the file when it is there. */
  var FALLBACK = { coins: 75, gems: 5, speedrunMultiplier: 1.5 };

  function rewards() {
    var R = (root && root.PT_QUIZ_REWARDS) || {};
    var pick = function (key) {
      var n = Number(R[key]);
      return isFinite(n) && n > 0 ? n : FALLBACK[key];
    };
    return {
      coins: pick('coins'),
      gems: pick('gems'),
      speedrunMultiplier: pick('speedrunMultiplier')
    };
  }

  function whole(n) {
    n = Number(n);
    if (!isFinite(n) || n < 0) return 0;
    return Math.floor(n);
  }

  /* compute({ speedrun, coinMultiplier }) -> { coins, gems, speedrun }
     coinMultiplier is the product of the coin-only multipliers (seasonal
     event × Double Coins). Missing or nonsense values count as 1. */
  function compute(opts) {
    opts = opts || {};
    var R = rewards();
    var speed = opts.speedrun ? R.speedrunMultiplier : 1;
    var mult = Number(opts.coinMultiplier);
    if (!isFinite(mult) || mult <= 0) mult = 1;
    return {
      coins: whole(R.coins * speed * mult),
      gems: whole(R.gems * speed),
      speedrun: !!opts.speedrun
    };
  }

  /* grant(user, payout, api) -> { coins, gems } | null
     The one write path: users_data/<user>/coins and users_data/<user>/gems,
     the two balances the shop, the card shop and the profile read. Both are
     transactions, so two tabs finishing at once cannot overwrite each other.
     api is optional; it exists for quiz-core.js, whose Firebase handles are
     module-scoped, and defaults to the window the page already set up. */
  function grant(user, payout, api) {
    var A = api || root;
    if (!user || !payout || !A || !A.db || !A.ref || !A.runTransaction) {
      return Promise.resolve(null);
    }
    var coins = whole(payout.coins);
    var gems = whole(payout.gems);
    var coinsPath = 'users_data/' + user + '/coins';
    var gemsPath = 'users_data/' + user + '/gems';
    return A.runTransaction(A.ref(A.db, coinsPath), function (cur) { return (Number(cur) || 0) + coins; })
      .then(function () {
        return A.runTransaction(A.ref(A.db, gemsPath), function (cur) { return (Number(cur) || 0) + gems; });
      })
      .then(function () { return { coins: coins, gems: gems }; })
      .catch(function (e) {
        try { console.warn('quiz payout write failed', e); } catch (err) {}
        return null;
      });
  }

  root.PTQuizPayout = {
    rewards: rewards,
    compute: compute,
    grant: grant
  };

  /* the numbers a quiz card advertises, read from the definition on every
     access so a card can never print a value the payout does not use */
  Object.defineProperty(root.PTQuizPayout, 'maxCoins', { get: function () { return rewards().coins; } });
  Object.defineProperty(root.PTQuizPayout, 'maxGems', { get: function () { return rewards().gems; } });
})(typeof window !== 'undefined' ? window : this);
