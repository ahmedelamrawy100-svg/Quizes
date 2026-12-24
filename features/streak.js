/* ==========================================================================
   Boss Rush — the daily streak, and the two shop items that touch it
   --------------------------------------------------------------------------
   The streak is one quiz a day: users_data/<user>/streak holds how many days
   in a row, lastPlay the day it was last counted. Two shop items promise to
   work on it and neither did anything before this file existed:

     Shield (300)      "prevents a streak break"
     Fix Streak (250)  "restores a broken streak"

   Both rules live here, next to each other, so the quiz engine that credits the
   streak and the inventory page that spends a Fix Streak cannot drift apart:

     played yesterday   the streak grows by one
     missed a day       a Shield in the account absorbs the break and the streak
                        still grows; without one the streak drops to 1 and its
                        old value is kept in streakBrokenFrom
     Fix Streak         puts streakBrokenFrom back as the streak and counts today
                        as the day it resumed, so the next quiz does not break it
                        again

   Firebase is passed in ({ db, ref, get, update, runTransaction }) so this file
   has no import of its own and the rules can be checked without a browser.
   ========================================================================== */

const pathOf = (user) => 'users_data/' + String(user || '').trim().toLowerCase();

/* take one of an item out of the account, whoever is asking. The transaction is
   the guard, so two tabs cannot spend the same last copy. */
export async function spendItem(api, user, itemId) {
  const path = pathOf(user) + '/inventory/' + itemId;
  let calls = 0;
  let have = 0;
  try {
    const snap = await api.get(api.ref(api.db, path));
    have = snap && snap.exists() ? Number(snap.val()) || 0 : 0;
    if (have <= 0) return false;
    const res = await api.runTransaction(api.ref(api.db, path), (cur) => {
      if (cur === null) {
        /* the SDK's first call runs against the local cache; answer it with the
           value just read or the transaction aborts before it starts */
        const left = have - 1;
        return calls++ === 0 ? (left > 0 ? left : null) : undefined;
      }
      const n = Number(cur) || 0;
      if (n <= 0) return;
      return n - 1 > 0 ? n - 1 : null;
    });
    return !!(res && res.committed);
  } catch (e) {
    console.warn('streak item spend failed', e);
    return false;
  }
}

export async function readStreak(api, user) {
  const base = pathOf(user);
  const [streakSnap, lastSnap, brokenSnap, bestSnap] = await Promise.all([
    api.get(api.ref(api.db, base + '/streak')),
    api.get(api.ref(api.db, base + '/lastPlay')),
    api.get(api.ref(api.db, base + '/streakBrokenFrom')),
    api.get(api.ref(api.db, base + '/bestStreak'))
  ]);
  return {
    streak: Number(streakSnap && streakSnap.exists() ? streakSnap.val() : 0) || 0,
    lastPlay: lastSnap && lastSnap.exists() ? lastSnap.val() : null,
    brokenFrom: Number(brokenSnap && brokenSnap.exists() ? brokenSnap.val() : 0) || 0,
    best: Number(bestSnap && bestSnap.exists() ? bestSnap.val() : 0) || 0
  };
}

/* Count today's quiz against the streak.
   Returns { counted:false } when today is already counted, otherwise
   { counted:true, streak, shielded, broke, previous, bonusXP }. */
export async function creditDailyStreak(api, user, opts) {
  const base = pathOf(user);
  const today = new Date();
  const todayKey = today.toDateString();
  const yesterday = new Date(today.getTime());
  yesterday.setDate(yesterday.getDate() - 1);

  const before = await readStreak(api, user);
  if (before.lastPlay === todayKey) return { counted: false, streak: before.streak };
  const shields = await api.get(api.ref(api.db, base + '/inventory/shield'))
    .then((s) => Number(s && s.exists() ? s.val() : 0) || 0)
    .catch(() => 0);

  let next = 1;
  let shielded = false;
  let broke = false;
  if (before.lastPlay === yesterday.toDateString()) {
    next = before.streak + 1;
  } else if (before.streak > 0 && shields > 0 && await spendItem(api, user, 'shield')) {
    shielded = true;
    next = before.streak + 1;
  } else if (before.streak > 0) {
    broke = true;
    next = 1;
  }

  const updates = {};
  updates[base + '/streak'] = next;
  updates[base + '/lastPlay'] = todayKey;
  /* the best streak is its own number: the streak drops to 1 after a missed
     day (or a break), and "أفضل سلسلة" must not follow it down */
  if (next > before.best) updates[base + '/bestStreak'] = next;
  if (broke) updates[base + '/streakBrokenFrom'] = before.streak;
  await api.update(api.ref(api.db), updates);

  const bonusXP = next * 5;
  try {
    const xpSnap = await api.get(api.ref(api.db, base + '/xp'));
    const xp = xpSnap && xpSnap.exists() ? Number(xpSnap.val()) || 0 : 0;
    await api.set(api.ref(api.db, base + '/xp'), xp + bonusXP);
  } catch (e) {
    console.warn('streak xp failed', e);
  }

  return { counted: true, streak: next, shielded, broke, previous: before.streak, bonusXP };
}

/* Fix Streak: put a broken streak back. Nothing is spent when the account has no
   broken streak to restore, so the item can never burn for nothing. */
export async function fixStreak(api, user) {
  const base = pathOf(user);
  const now = await readStreak(api, user);
  if (!(now.brokenFrom > 0) || now.streak >= now.brokenFrom) {
    return { ok: false, reason: 'no-broken-streak', streak: now.streak };
  }
  if (!await spendItem(api, user, 'fix_streak')) {
    return { ok: false, reason: 'no-item', streak: now.streak };
  }
  const updates = {};
  updates[base + '/streak'] = now.brokenFrom;
  updates[base + '/lastPlay'] = new Date().toDateString();
  updates[base + '/streakBrokenFrom'] = null;
  try {
    await api.update(api.ref(api.db), updates);
  } catch (e) {
    console.warn('fix streak write failed', e);
    /* the item was already spent: hand it back rather than lose it */
    await api.runTransaction(api.ref(api.db, base + '/inventory/fix_streak'),
      (cur) => (Number(cur) || 0) + 1).catch(() => {});
    return { ok: false, reason: 'write-failed', streak: now.streak };
  }
  return { ok: true, restored: now.brokenFrom };
}
