/* ═══════════════════════════════════════════════════════════════════
   OWNED THEMES — every theme a player owns, from both records.

   season-pass.html used to write a claimed theme to
     purchased_themes/<user>/<themeId> = { boughtAt, price: 0 }
   while shop.html, season-pass.html and inventory.html all read
     users_data/<user>/ownedThemes/<themeId> = true
   so a theme the player had already claimed never showed as owned.

   The claim now writes users_data/<user>/ownedThemes, the key the rest of the
   site reads. Themes that were claimed before that fix still sit in
   purchased_themes, and that node is not dead data: features/card-trading.js
   moves themes between players through it (it writes the receiver's entry and
   clears the giver's). So this is a READ of both records, never a copy: a theme
   traded away disappears from its old owner at once, and nothing is written
   behind the trading flow's back.
   ═══════════════════════════════════════════════════════════════════ */

export async function ownedThemesFor(db, ref, get, user) {
  const who = String(user || '').trim().toLowerCase();
  if (!who) { return {}; }

  const merged = {};
  const [ownedSnap, legacySnap] = await Promise.all([
    get(ref(db, 'users_data/' + who + '/ownedThemes')).catch(() => null),
    get(ref(db, 'purchased_themes/' + who)).catch(() => null)
  ]);

  const owned = (ownedSnap && ownedSnap.val()) || {};
  Object.keys(owned).forEach((id) => { if (owned[id]) { merged[id] = true; } });

  const legacy = (legacySnap && legacySnap.val()) || {};
  Object.keys(legacy).forEach((id) => { if (legacy[id]) { merged[id] = true; } });

  return merged;
}
