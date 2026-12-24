/* Boss Rush — the one calculation of the numbers the achievements are measured by.
   achievements.html prints these numbers and profile.html re-checks the badges it
   wears with the same ones, so the two pages can no longer disagree about how many
   quizzes an account has played.

   Quizzes played is counted from scores/ — a finished round is saved there — and
   never from users_data/<user>/progress, which only holds the rounds still in play.

   A source the caller did not load comes back as null. Unknown is not zero: a badge
   is never taken away for a number nobody looked at. */

import { levelInfo } from './pt-level.mjs';

export function achievementStats(src) {
  const s = src || {};
  const u = s.user || {};
  const sc = s.scores || {};
  let correct = 0, perfect = 0, points = 0, done = 0, totalQ = 0;

  Object.keys(sc).forEach(q => {
    const tries = sc[q] || {};
    let best = 0;
    Object.keys(tries).forEach(k => {
      const a = tries[k] || {};
      const score = Number(a.score) || 0, total = Number(a.total) || 0;
      if (score > best) best = score;
      if (total > 0) {
        const c = Math.max(0, Math.min(score, total));
        correct += c; totalQ += total;
        if (c >= total) perfect++;
      }
    });
    points += best;
    if (best > 0) done++;
  });

  /* the best streak the account ever reached: the current one falls back to a
     missed day, the stored best does not */
  const bestStreak = u.bestStreak != null ? Number(u.bestStreak) || 0 : Number(u.streak) || 0;
  const days = new Set(Object.keys(u.history || {}).map(k => {
    try { return new Date(u.history[k].time).toISOString().slice(0, 10); } catch (e) { return ''; }
  }).filter(Boolean)).size;

  const out = {
    xp: Number(u.xp || 0),
    coins: Number(u.coins || 0),
    streak: bestStreak,
    fast_answers: Number(u.fast_answers || 0),
    achievements_count: Object.keys(u.achievements || {}).length,
    items_bought: Object.keys(u.inventory || {}).reduce((t, k) => t + (Number(u.inventory[k]) || 0), 0),
    themes_owned: Object.keys(u.ownedThemes || {}).length,
    quizzes_played: done,
    days_played: days,
    perfect_quizzes: perfect,
    correct_count: correct,
    points: points,
    level: levelInfo(u.xp).level,
    clans_joined: Object.keys(u.joined_clans || {}).length,
    team_joined: Object.keys(u.main_teams || {}).length > 0 ? 1 : 0
  };

  out.friends_count = s.friends == null ? null : Object.keys(s.friends || {}).length;
  out.boxes_opened = s.boxes == null ? null : Number(s.boxes) || 0;
  out.avatars_owned = s.avatars == null ? null : Object.keys(s.avatars || {}).length;
  out.speedruns_played = s.runs == null ? null : Object.keys(s.runs || {})
    .filter(k => String((s.runs[k] || {}).user || '').trim().toLowerCase() === String(s.me || '').trim().toLowerCase()).length;
  out.is_team_leader = s.clans == null ? null : (Object.keys(u.joined_clans || {}).some(id =>
    String((s.clans[id] || {}).owner || '').trim().toLowerCase() === String(s.me || '').trim().toLowerCase()) ? 1 : 0);

  return out;
}

/* true when the number still meets the target, false when it no longer does, and
   true when the caller never loaded that number (nothing to take the badge away on) */
export function qualifies(ach, stats) {
  if (!ach || !ach.stat) return true;
  const cur = stats ? stats[ach.stat] : null;
  if (cur === null || cur === undefined) return true;
  return Number(cur) >= Number(ach.target);
}

/* the badges a profile wears: unlocked and still true, at most one per stat */
export function wornBadges(ACH, stored, stats, max) {
  const bag = stored || {};
  const isOn = id => bag[id] === true || bag[id] === 1 || (bag[id] && bag[id].unlocked === true);
  const seen = new Set();
  const out = [];
  (ACH || []).forEach(a => {
    if (!isOn(a.id) || !qualifies(a, stats)) return;
    if (out.length >= (max || 5) || seen.has(a.stat)) return;
    seen.add(a.stat);
    out.push(a);
  });
  return out;
}
