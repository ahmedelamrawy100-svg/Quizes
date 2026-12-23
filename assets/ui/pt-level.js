/* ==========================================================================
   Plot Twist — the site's level curve. This file is the only place a level is
   worked out from XP.

   Level 1 starts at 0 XP. Every level costs a little more than the one before
   it, by the same amount each time, so the requirement climbs in a straight
   line and the XP needed to reach a level grows as a smooth curve. Nothing
   steps and nothing jumps:

     level 2 at 100 XP   3 at 300   4 at 600   5 at 1,000   10 at 4,500

   Two numbers shape the whole game:

     LEVEL_CURVE_STEP  how much more each level costs than the one before it.
                       Change this one constant to retune the curve.
     LEVEL_CAP         the highest level that exists.

   Nothing else on the site may work out a level on its own. Every page calls
   levelInfo() here, or imports its ES-module twin pt-level.mjs, which is a
   thin re-export of this file.

   Classic script, for pages that have no imports:
     <script src="assets/ui/pt-level.js"></script>      ->  window.PTLevel
   ========================================================================== */
(function (root) {
  'use strict';

  /* ── the two knobs ──────────────────────────────────────────────────────── */
  var LEVEL_CAP = 100;          /* the last level a player can reach */
  var LEVEL_CURVE_STEP = 100;   /* XP added to each level's cost over the last one */

  /* The XP total that level `level` begins at.
     level 1 = 0, level 2 = STEP, level 3 = STEP*3, level 4 = STEP*6,
     level 5 = STEP*10 ... = STEP * (level-1) * level / 2 */
  function xpForLevel(level) {
    var n = Math.max(0, Math.floor(Number(level) || 1) - 1);
    return LEVEL_CURVE_STEP * n * (n + 1) / 2;
  }

  /* What one whole level costs: the gap between its start and the next start.
     0 once the cap is reached, because there is nothing left to earn. */
  function xpForNextLevel(level) {
    var lv = Math.max(1, Math.min(LEVEL_CAP, Math.floor(Number(level) || 1)));
    if (lv >= LEVEL_CAP) return 0;
    return xpForLevel(lv + 1) - xpForLevel(lv);
  }

  /* The XP total needed to reach the top level. */
  function maxXp() {
    return xpForLevel(LEVEL_CAP);
  }

  /* Which level a total XP number lands on, always 1..LEVEL_CAP. */
  function levelFor(xpRaw) {
    var xp = Math.max(0, Number(xpRaw) || 0);
    /* closed form for the triangular curve, then a correction pass so a total
       sitting exactly on a boundary can never land one level off through
       floating-point drift */
    var n = Math.floor((Math.sqrt(1 + (8 * xp) / LEVEL_CURVE_STEP) - 1) / 2);
    if (!isFinite(n) || n < 0) n = 0;
    while (n < LEVEL_CAP - 1 && xpForLevel(n + 2) <= xp) n++;
    while (n > 0 && xpForLevel(n + 1) > xp) n--;
    return Math.max(1, Math.min(LEVEL_CAP, n + 1));
  }

  /* Everything a page needs to draw a level, from one total XP number.
       level          1..LEVEL_CAP
       xp             the total, never negative
       total          the same total, kept for older callers
       xpAtLevelStart the XP this level begins at
       xpForNext      what the whole level costs (0 at the cap)
       xpInLevel      how far into the level the player is (0 at the cap)
       xpToNext       how much is left to the next level (0 at the cap)
       pct            0..100, the bar width
       isMax          true at the cap */
  function levelInfo(xpRaw) {
    var xp = Math.max(0, Number(xpRaw) || 0);
    var level = levelFor(xp);
    var isMax = level >= LEVEL_CAP;
    var xpAtLevelStart = xpForLevel(level);
    var xpForNext = isMax ? 0 : xpForLevel(level + 1) - xpAtLevelStart;
    var xpInLevel = isMax ? 0 : xp - xpAtLevelStart;
    var xpToNext = isMax ? 0 : Math.max(0, xpForNext - xpInLevel);
    var pct = isMax ? 100 : Math.max(0, Math.min(100, (xpInLevel / xpForNext) * 100));
    return {
      level: level,
      xp: xp,
      total: xp,
      xpAtLevelStart: xpAtLevelStart,
      xpForNext: xpForNext,
      xpInLevel: xpInLevel,
      xpToNext: xpToNext,
      pct: pct,
      isMax: isMax
    };
  }

  /* "مستوى 42 · كريم" / "Level 42 · Karim" */
  function levelLabel(xp, name, lang) {
    var lv = levelInfo(xp).level;
    var word = lang === 'en' ? 'Level' : 'مستوى';
    return name ? word + ' ' + lv + ' · ' + name : word + ' ' + lv;
  }

  root.PTLevel = {
    LEVEL_CAP: LEVEL_CAP,
    LEVEL_CURVE_STEP: LEVEL_CURVE_STEP,
    levelFor: levelFor,
    xpForLevel: xpForLevel,
    xpForNextLevel: xpForNextLevel,
    maxXp: maxXp,
    levelInfo: levelInfo,
    levelLabel: levelLabel
  };
})(typeof window !== 'undefined' ? window : globalThis);
