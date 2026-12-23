/* ES module twin of pt-level.js — same numbers, for pages that use import */
export const LEVEL_STEP = 1000;

export function levelInfo(xp) {
  const total = Math.max(0, Number(xp) || 0);
  const level = Math.floor(total / LEVEL_STEP) + 1;
  const xpInLevel = total - (level - 1) * LEVEL_STEP;
  const pct = Math.max(0, Math.min(100, Math.round((xpInLevel / LEVEL_STEP) * 100)));
  return { level, xpInLevel, xpToNext: LEVEL_STEP - xpInLevel, pct, total };
}

export function levelLabel(xp, name, lang) {
  const lv = levelInfo(xp).level;
  const word = lang === 'en' ? 'Level' : 'مستوى';
  return name ? word + ' ' + lv + ' · ' + name : word + ' ' + lv;
}
