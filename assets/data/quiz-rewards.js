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
    /* a finished quiz at 70% of the questions or better */
    coins: 75,
    gems: 5,
    /* a speedrun pays 50% more on top of the scaled payout: 112 coins and 7 gems
       at a full score, rounded down after both steps */
    speedrunMultiplier: 1.5,
    /* below this share of the questions both rewards scale by pct/fullPct; the
       payout calculation reads both values, they are not decoration */
    fullPct: 70,
    /* under this share of the questions a run pays no gems at all */
    gemCutoff: 20
  };
})(typeof window !== 'undefined' ? window : this);
