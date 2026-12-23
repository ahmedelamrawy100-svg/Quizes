/* ==========================================================================
   ES-module view of the site's level curve.

   The formula lives in pt-level.js and nowhere else. This file only re-exports
   it, so a page that uses `import` reaches exactly the same numbers as a page
   that loads the classic script. Do not add a second formula here.
   ========================================================================== */
import './pt-level.js';

const P = globalThis.PTLevel;

export const LEVEL_CAP = P.LEVEL_CAP;
export const LEVEL_CURVE_STEP = P.LEVEL_CURVE_STEP;
export const levelFor = P.levelFor;
export const xpForLevel = P.xpForLevel;
export const xpForNextLevel = P.xpForNextLevel;
export const maxXp = P.maxXp;
export const levelInfo = P.levelInfo;
export const levelLabel = P.levelLabel;
