/* ==========================================================================
   Boss Rush — the quiz reward numbers. This file is the definition.

   Anything that needs to know what a finished quiz pays reads it from here:
   quiz-payout.js (which does the calculation and the write), the quiz cards on
   index.html and library.html, and quiz-core.js.

   Loaded two ways, so it sets a global instead of exporting: a plain <script>
   tag on the pages that need it, and a side-effect import from quiz-core.js,
   which is a module. A classic script's body is valid module code, so one file
   serves both.

   Every consumer keeps a fallback for these numbers, so a bad deploy cannot
   zero anyone's payout. Do not add a second copy of them anywhere.
   ========================================================================== */
(function (root) {
  'use strict';
  root.PT_QUIZ_REWARDS = {
    /* a finished quiz, whatever the score */
    coins: 75,
    gems: 5,
    /* a speedrun pays 50% more: 112 coins and 7 gems, rounded down */
    speedrunMultiplier: 1.5,
    /* kept for the pages that describe the payout in words */
    fullPct: 70,
    gemCutoff: 20
  };
})(typeof window !== 'undefined' ? window : this);
