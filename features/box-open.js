/* ==========================================================================
   Boss Rush — opening the five shop boxes
   --------------------------------------------------------------------------
   The shop sells box_bronze, box_silver, box_gold, box_diamond and
   box_legendary. Until now the ids existed only in the shop's price list and
   the art catalogue: nothing took one out of the inventory and nothing paid
   anything back, so 150-2000 coins bought a picture.

   This file is the one place a box is opened. It carries the odds, the roll,
   and the writes, and it talks to Firebase through an api object the caller
   passes in ({ db, ref, get, runTransaction }) so it has no import of its own
   and the odds can be checked outside a browser.

   What a box pays goes to the same nodes the rest of the site reads:
     coins -> users_data/<user>/coins          (the shop, quiz-payout, profile)
     item  -> users_data/<user>/inventory/<id> (the shop's own grants, the quiz
                                                helper panel, the inventory grid)

   The odds are honest: every weight below is what the roll uses, the dialog
   prints the same percentages, and each tier's average payout is at least its
   price (see evOf() and the numbers in the header of each tier).
   ========================================================================== */

/* what a reward item is worth in coins - the shop's own price for it. Used for
   the average-payout check and for nothing else: an item reward is handed over
   as the item, never converted to coins. */
export const ITEM_VALUE = {
  freeze10: 50,
  add30: 80,
  fifty: 60,
  skip: 80,
  second_chance: 90,
  hint_half: 100,
  reveal: 200,
  double_xp: 200,
  fix_streak: 250,
  shield: 300,
  team_boost: 300,
  box_silver: 300,
  box_gold: 600,
  box_diamond: 1000,
  box_legendary: 2000
};

/* name and art for every id a box can hand back, in both languages */
export const REWARD_META = {
  freeze10: { ar: 'تجميد الوقت 10ث', en: 'Freeze 10s', art: 'assets/shop/a-freeze.png' },
  add30: { ar: 'إضافة 30 ثانية', en: '+30 Seconds', art: 'assets/shop/a-addtime.png' },
  fifty: { ar: 'حذف إجابتين 50/50', en: '50/50', art: 'assets/shop/a-scissors.png' },
  skip: { ar: 'تخطي سؤال', en: 'Skip Question', art: 'assets/shop/a-skip.png' },
  second_chance: { ar: 'فرصة ثانية', en: 'Second Chance', art: 'assets/shop/a-dice.png' },
  hint_half: { ar: 'تلميح', en: 'Hint', art: 'assets/shop/a-bulb.png' },
  reveal: { ar: 'إظهار الإجابة', en: 'Reveal Answer', art: 'assets/shop/a-eye.png' },
  double_xp: { ar: 'مضاعف XP', en: 'Double XP', art: 'assets/shop/a-xp.png' },
  fix_streak: { ar: 'إصلاح الستريك', en: 'Fix Streak', art: 'assets/shop/a-flame.png' },
  shield: { ar: 'درع الحماية', en: 'Shield', art: 'assets/shop/a-shield.png' },
  team_boost: { ar: 'دعم التيم', en: 'Team Boost', art: 'assets/shop/a-swords.png' },
  box_silver: { ar: 'صندوق فضي', en: 'Silver Box', art: 'assets/shop/a-box-silver.png' },
  box_gold: { ar: 'صندوق ذهبي', en: 'Gold Box', art: 'assets/shop/a-box-gold.png' },
  box_diamond: { ar: 'صندوق ألماسي', en: 'Diamond Box', art: 'assets/shop/a-box-diamond.png' },
  box_legendary: { ar: 'صندوق أسطوري', en: 'Legendary Box', art: 'assets/shop/a-box-legendary.png' }
};

/* The five tiers. `coins` is an inclusive range, `item` is one inventory row.
   A box inside a box is just an item reward: the silver box it hands back can
   be opened from the inventory like any other. */
export const BOXES = {
  box_bronze: {
    id: 'box_bronze', price: 150, ar: 'صندوق برونزي', en: 'Bronze Box', art: 'assets/shop/a-box-bronze.png',
    /* average payout 158 coins (105% of 150) */
    odds: [
      { w: 50, coins: [100, 160] },
      { w: 25, coins: [160, 220] },
      { w: 13, coins: [230, 310] },
      { w: 8, item: 'fifty', qty: 1 },
      { w: 3, item: 'hint_half', qty: 1 },
      { w: 1, item: 'box_silver', qty: 1 }
    ]
  },
  box_silver: {
    id: 'box_silver', price: 300, ar: 'صندوق فضي', en: 'Silver Box', art: 'assets/shop/a-box-silver.png',
    /* average payout 307 coins (103% of 300) */
    odds: [
      { w: 45, coins: [220, 320] },
      { w: 25, coins: [320, 420] },
      { w: 15, coins: [430, 550] },
      { w: 8, item: 'skip', qty: 1 },
      { w: 5, item: 'second_chance', qty: 1 },
      { w: 1, item: 'shield', qty: 1 },
      { w: 1, item: 'box_gold', qty: 1 }
    ]
  },
  box_gold: {
    id: 'box_gold', price: 600, ar: 'صندوق ذهبي', en: 'Gold Box', art: 'assets/shop/a-box-gold.png',
    /* average payout 615 coins (103% of 600) */
    odds: [
      { w: 40, coins: [480, 640] },
      { w: 25, coins: [640, 840] },
      { w: 18, coins: [840, 1050] },
      { w: 8, item: 'hint_half', qty: 1 },
      { w: 5, item: 'reveal', qty: 1 },
      { w: 2, item: 'fix_streak', qty: 1 },
      { w: 1, item: 'shield', qty: 1 },
      { w: 1, item: 'box_diamond', qty: 1 }
    ]
  },
  box_diamond: {
    id: 'box_diamond', price: 1000, ar: 'صندوق ألماسي', en: 'Diamond Box', art: 'assets/shop/a-box-diamond.png',
    /* average payout 1046 coins (105% of 1000) */
    odds: [
      { w: 45, coins: [880, 1080] },
      { w: 28, coins: [1080, 1340] },
      { w: 14, coins: [1340, 1700] },
      { w: 6, item: 'team_boost', qty: 1 },
      { w: 4, item: 'double_xp', qty: 1 },
      { w: 2, item: 'reveal', qty: 1 },
      { w: 1, item: 'shield', qty: 1 },
      { w: 1, item: 'box_legendary', qty: 1 }
    ]
  },
  box_legendary: {
    id: 'box_legendary', price: 2000, ar: 'صندوق أسطوري', en: 'Legendary Box', art: 'assets/shop/a-box-legendary.png',
    /* average payout 2108 coins (105% of 2000) */
    odds: [
      { w: 45, coins: [1700, 2100] },
      { w: 30, coins: [2100, 2600] },
      { w: 17, coins: [2600, 3400] },
      { w: 3, item: 'team_boost', qty: 1 },
      { w: 2, item: 'shield', qty: 1 },
      { w: 2, item: 'box_diamond', qty: 1 },
      { w: 1, item: 'fix_streak', qty: 1 }
    ]
  }
};

export const isBox = (id) => Object.prototype.hasOwnProperty.call(BOXES, id);

/* the average coin value of one opening, at the weights above */
export function evOf(boxId) {
  const box = BOXES[boxId];
  if (!box) return 0;
  const total = box.odds.reduce((s, row) => s + row.w, 0);
  return box.odds.reduce((s, row) => {
    const value = row.coins ? (row.coins[0] + row.coins[1]) / 2 : (ITEM_VALUE[row.item] || 0) * (row.qty || 1);
    return s + (row.w / total) * value;
  }, 0);
}

/* one row per outcome, as the dialog prints it: chance, and what it pays */
export function oddsRows(boxId, lang) {
  const box = BOXES[boxId];
  if (!box) return [];
  const total = box.odds.reduce((s, row) => s + row.w, 0);
  const en = lang === 'en';
  return box.odds.map((row) => {
    const pct = (row.w / total) * 100;
    if (row.coins) {
      /* the range is wrapped in a left-to-right isolate: on an RTL page a bare
         "100–160" is reordered and reads as "160–100" */
      const range = '\u2066' + row.coins[0] + '–' + row.coins[1] + '\u2069';
      return { pct, ar: range + ' كوينز', en: row.coins[0] + '–' + row.coins[1] + ' coins', kind: 'coins' };
    }
    const meta = REWARD_META[row.item] || { ar: row.item, en: row.item };
    const qty = row.qty || 1;
    return {
      pct,
      ar: (en ? meta.en : meta.ar) + (qty > 1 ? ' ×' + qty : ''),
      en: meta.en + (qty > 1 ? ' ×' + qty : ''),
      kind: 'item'
    };
  });
}

/* the roll: one weight out of the tier's total */
export function rollBox(boxId, rand) {
  const box = BOXES[boxId];
  if (!box) return null;
  const r = typeof rand === 'function' ? rand() : Math.random();
  const total = box.odds.reduce((s, row) => s + row.w, 0);
  let point = r * total;
  for (const row of box.odds) {
    point -= row.w;
    if (point < 0) return row;
  }
  return box.odds[box.odds.length - 1];
}

/* the coins a coins-row pays, at this opening's own roll */
function coinsFor(row, rand) {
  const r = typeof rand === 'function' ? rand() : Math.random();
  const lo = Math.min(row.coins[0], row.coins[1]);
  const hi = Math.max(row.coins[0], row.coins[1]);
  return Math.floor(r * (hi - lo + 1)) + lo;
}

/* the label and art of one reward, for the result screen */
export function rewardView(boxId, reward) {
  const meta = REWARD_META[reward.item] || null;
  return {
    kind: reward.item ? 'item' : 'coins',
    itemId: reward.item || null,
    amount: reward.amount || 0,
    art: meta ? meta.art : 'assets/ui/coin-gold.png',
    ar: meta ? meta.ar : reward.amount + ' كوينز',
    en: meta ? meta.en : reward.amount + ' coins'
  };
}

/* ---------------------------------------------------------------------------
   openBox(api, user, boxId)
   Takes one box out of the inventory and pays its reward.

   The box comes out first and the reward is paid after, so a player who taps
   twice at once cannot open one box twice: the second transaction finds the
   row already at zero and aborts before anything is paid.

   Returns { ok:true, reward:{ item?, amount }, box } or { ok:false, reason }.
   --------------------------------------------------------------------------- */
export async function openBox(api, user, boxId, opts) {
  const box = BOXES[boxId];
  if (!box) return { ok: false, reason: 'unknown-box' };
  const who = String(user || '').trim().toLowerCase();
  if (!who) return { ok: false, reason: 'no-user' };
  if (!api || !api.db || !api.ref || !api.runTransaction) return { ok: false, reason: 'no-api' };

  const invPath = 'users_data/' + who + '/inventory/' + boxId;

  /* the warm read answers the SDK's first (cold-cache) transaction call */
  const warm = await api.get(api.ref(api.db, invPath)).catch(() => null);
  const have = Number(warm && warm.val()) || 0;
  if (have <= 0) return { ok: false, reason: 'no-box' };

  let calls = 0;
  let taken;
  try {
    taken = await api.runTransaction(api.ref(api.db, invPath), (cur) => {
      if (cur === null) {
        /* the cold call: answer it, or the transaction aborts before it starts */
        const left = have - 1;
        return calls++ === 0 ? (left > 0 ? left : null) : undefined;
      }
      const n = Number(cur) || 0;
      if (n <= 0) return;                    // someone else opened the last one
      return n - 1 > 0 ? n - 1 : null;
    });
  } catch (e) {
    return { ok: false, reason: 'race' };
  }
  if (!taken || !taken.committed) return { ok: false, reason: 'no-box' };

  /* opts.rand exists so a test can land on a chosen outcome; a real opening
     never passes it and uses Math.random */
  const rand = opts && typeof opts.rand === 'function' ? opts.rand : Math.random;
  const row = rollBox(boxId, rand);
  const reward = row.coins
    ? { amount: coinsFor(row, rand) }
    : { item: row.item, amount: row.qty || 1 };

  try {
    if (reward.item) {
      const path = 'users_data/' + who + '/inventory/' + reward.item;
      await api.runTransaction(api.ref(api.db, path), (cur) => (Number(cur) || 0) + reward.amount);
    } else {
      const path = 'users_data/' + who + '/coins';
      await api.runTransaction(api.ref(api.db, path), (cur) => (Number(cur) || 0) + reward.amount);
    }
  } catch (e) {
    /* the box is gone and the reward did not land: say so instead of reporting
       a win the account never got */
    return { ok: false, reason: 'grant-failed', reward };
  }

  return { ok: true, box, reward };
}
