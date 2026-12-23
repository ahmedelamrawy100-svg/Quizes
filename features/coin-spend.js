/* ═══════════════════════════════════════════════════════════════════
   COIN SPEND — the one place a player pays coins.

   Why this exists: the Firebase SDK always calls a transaction's update
   function once against the local (often empty) cache before it has the
   server value, and returning undefined on that first call aborts the whole
   transaction. A handler written as "if (balance < cost) return;" therefore
   silently does nothing when the page is not already listening to that path —
   the player taps buy, nothing happens, no error.

   So: read the balance, answer that first call with the answer we already
   know, and let the server value on the next call be the real guard.

   Returns { ok: true, balance } after a committed spend,
           { ok: false, reason: 'insufficient' | 'race' | 'bad-amount', balance }.
   ═══════════════════════════════════════════════════════════════════ */

import { db, ref, get } from '../firebase-shared.js';
import { runTransaction } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

export async function spendCoins(user, amount) {
  const who = String(user || '').trim().toLowerCase();
  const cost = Math.floor(Number(amount));
  if (!who || !(cost > 0)) { return { ok: false, reason: 'bad-amount', balance: 0 }; }

  const path = 'users_data/' + who + '/coins';

  /* warm read: this is both the early refusal and the answer to the SDK's
     first (cold-cache) call */
  const warm = await get(ref(db, path)).catch(() => null);
  const balance = Number(warm && warm.val()) || 0;
  if (balance < cost) { return { ok: false, reason: 'insufficient', balance }; }

  let calls = 0;
  let res;
  try {
    res = await runTransaction(ref(db, path), (cur) => {
      if (cur === null) {
        /* the cold call: answer it, or the transaction aborts before it starts */
        return calls++ === 0 ? balance - cost : undefined;
      }
      const now = Number(cur) || 0;
      if (now < cost) { return; }        // the server says no: abort for real
      return now - cost;
    });
  } catch (e) {
    return { ok: false, reason: 'race', balance };
  }

  if (!res || !res.committed) { return { ok: false, reason: 'race', balance }; }
  return { ok: true, balance: Number(res.snapshot && res.snapshot.val()) || 0 };
}
