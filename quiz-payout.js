/* ==========================================================================
   Boss Rush — the quiz payout. One calculation, every quiz that pays.

   The numbers are the owner's, and this file is the only place they exist:
     normal completion   75 coins + 5 gems at 70% of the questions or better
     below 70%           both scale by score/70: coins floor(75 x pct/70) and
                         never below 1 coin, gems floor(5 x pct/70) and zero
                         under 20%
     speedrun            the scaled payout, then 50% more: 112 coins + 7 gems
                         at a full score, floored after both steps

   The owner's worked examples, which the rounding has to keep: 50% pays 53
   coins (floor(75 x 50/70), not 54) and 30% pays 32.

   What still multiplies, and what never does:
     - coins are multiplied by the seasonal event, the Double Coins boost and
       the equipped character's perk, in that order, the same multipliers the
       result screen prints;
     - gems are premium currency and are never multiplied by a season or a
       boost; the speedrun multiplier is the one thing that lifts them, and it
       is applied before the score scaling is rounded;
     - the score scaling above is the only thing that cuts a payout down.

   Loaded two ways, which is why it writes to window instead of exporting:
   quiz-core.js imports it as a module (every *Quiz.html page), and quiz.html
   loads it with a plain <script> tag before its own inline script.
   ========================================================================== */
(function (root) {
  'use strict';

  /* the numbers live in assets/data/quiz-rewards.js. These are the fallbacks
     for the case where that file did not load, never a second definition: every
     value below is read from the file when it is there. */
  var FALLBACK = { coins: 75, gems: 5, speedrunMultiplier: 1.5, fullPct: 70, gemCutoff: 20 };

  function rewards() {
    var R = (root && root.PT_QUIZ_REWARDS) || {};
    var pick = function (key) {
      var n = Number(R[key]);
      return isFinite(n) && n > 0 ? n : FALLBACK[key];
    };
    var cutoff = Number(R.gemCutoff);
    return {
      coins: pick('coins'),
      gems: pick('gems'),
      speedrunMultiplier: pick('speedrunMultiplier'),
      fullPct: pick('fullPct'),
      gemCutoff: isFinite(cutoff) && cutoff >= 0 ? cutoff : FALLBACK.gemCutoff
    };
  }

  function whole(n) {
    n = Number(n);
    if (!isFinite(n) || n < 0) return 0;
    return Math.floor(n);
  }

  /* compute({ score, total, speedrun, coinMultiplier }) ->
       { coins, gems, speedrun, pct, fullPct, scaled }
     score is the run's points and total is how many questions it had; a run
     with no total (a challenge, an old caller) counts as a full score, which is
     the pre-scaling behaviour. coinMultiplier is the product of the coin-only
     multipliers (seasonal event x Double Coins). Missing or nonsense values
     count as 1. */
  function compute(opts) {
    opts = opts || {};
    var R = rewards();
    var mult = Number(opts.coinMultiplier);
    if (!isFinite(mult) || mult <= 0) mult = 1;

    var total = Number(opts.total);
    var score = Number(opts.score);
    var pct = 100;
    if (isFinite(total) && total > 0 && isFinite(score)) {
      pct = Math.max(0, Math.min(score, total)) / total * 100;
    }

    var scale = pct >= R.fullPct ? 1 : Math.max(0, pct) / R.fullPct;
    /* a finished quiz never pays nothing: the floor is one coin */
    var coins = scale >= 1 ? R.coins : Math.max(1, Math.floor(R.coins * scale));
    var gems = pct < R.gemCutoff ? 0 : Math.floor(R.gems * scale);

    /* the speedrun bonus sits on top of the scaled payout and is floored after
       it, so a full-score speedrun still pays the 112 and 7 it always did */
    if (opts.speedrun) {
      coins = Math.floor(coins * R.speedrunMultiplier);
      gems = Math.floor(gems * R.speedrunMultiplier);
    }

    return {
      coins: whole(coins * mult),
      gems: whole(gems),
      speedrun: !!opts.speedrun,
      pct: Math.round(pct * 10) / 10,
      fullPct: R.fullPct,
      scaled: scale < 1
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
