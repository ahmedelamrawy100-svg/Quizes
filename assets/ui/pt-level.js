/* ==========================================================================
   Plot Twist — shared level helper (classic script)
   The one place that turns an XP number into a level, so every page agrees.
   level = floor(xp / 1000) + 1   (the formula quiz-core.js and leaderboard use)

   Use:  <script src="assets/ui/pt-level.js"></script>   ->  window.PTLevel
         PTLevel.levelInfo(xp) -> { level, xpInLevel, xpToNext, pct, total }
         PTLevel.levelLabel(xp, name, lang) -> "مستوى 42 · كريم"

   Prefer ES modules? import from './pt-level.mjs' instead; same functions.
   ========================================================================== */
(function (root) {
  'use strict';

  var LEVEL_STEP = 1000;

  function levelInfo(xp) {
    var total = Math.max(0, Number(xp) || 0);
    var level = Math.floor(total / LEVEL_STEP) + 1;
    var xpInLevel = total - (level - 1) * LEVEL_STEP;
    var pct = Math.max(0, Math.min(100, Math.round((xpInLevel / LEVEL_STEP) * 100)));
    return { level: level, xpInLevel: xpInLevel, xpToNext: LEVEL_STEP - xpInLevel, pct: pct, total: total };
  }

  function levelLabel(xp, name, lang) {
    var lv = levelInfo(xp).level;
    var word = lang === 'en' ? 'Level' : 'مستوى';
    return name ? word + ' ' + lv + ' · ' + name : word + ' ' + lv;
  }

  root.PTLevel = { levelInfo: levelInfo, levelLabel: levelLabel, LEVEL_STEP: LEVEL_STEP };
})(typeof window !== 'undefined' ? window : this);
