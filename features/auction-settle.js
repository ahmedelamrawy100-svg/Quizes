/* ═══════════════════════════════════════════════════════════════════
   AUCTION SETTLEMENT — the one place an auction is closed.

   Both auction screens use this:
     features/live-auctions.js  (auctions.html)
     live-auction.html          (the live room)

   The transaction on auctions/<id> is the lock: it only commits while the
   lot is still 'active' and its time is up, so two clients racing to settle
   the same lot cannot both win — the loser aborts and returns null.

   Time is the lot's own: settlement always happens against the state the lot
   had when endsAt passed, because bids are refused after endsAt. A lot that
   nobody looked at for two hours still pays the bid that was standing when it
   ended; only the escrow is held longer than it should be, and that is what
   .github/workflows/settle-auctions.yml exists to stop.

   Returns the settled record, or null when this call did not settle it.
   ═══════════════════════════════════════════════════════════════════ */

import { db, ref, get, remove } from '../firebase-shared.js';
import { runTransaction } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

export async function settleAuction(auctionId) {
  if (!auctionId) { return null; }

  /* 0. warm read: a transaction on a path this client has never read is called
     with null first, which would look like "no such lot" and abort. Read it,
     check it is due, then let the transaction be the lock. */
  const warm = await get(ref(db, 'auctions/' + auctionId)).catch(() => null);
  const first = warm && warm.val();
  if (!first || first.status !== 'active' || Date.now() < Number(first.endsAt)) { return null; }

  /* 1. claim the settlement.
     The SDK always calls the update function once against the local (empty)
     cache before it has the server value, and returning undefined there aborts
     the transaction outright. So that first call answers with the record we
     just read, and the server value on the next call is the real guard: if
     another client settled first, status is no longer 'active' and we abort. */
  const settleOf = (a) => Object.assign({}, a, {
    status: a.topBidder ? 'settled' : 'returned',
    /* when the lot actually ended, next to when it was closed: the gap between
       the two is the escrow time nobody should have to pay */
    endedAt: Number(a.endsAt) || null,
    settledAt: Date.now()
  });
  let calls = 0;
  let claim;
  try {
    claim = await runTransaction(ref(db, 'auctions/' + auctionId), (a) => {
      if (a === null) { return calls++ === 0 ? settleOf(first) : undefined; }
      if (a.status !== 'active') { return; }
      if (Date.now() < Number(a.endsAt)) { return; }
      return settleOf(a);
    });
  } catch (e) {
    return null;
  }
  if (!claim || !claim.committed) { return null; }

  const a = claim.snapshot.val();
  if (!a) { return null; }

  /* 2. move what the result says moves */
  try {
    if (a.topBidder) {
      await runTransaction(ref(db, 'users_data/' + a.topBidder + '/cards/' + a.cardId), (c) => (Number(c) || 0) + 1);
      await runTransaction(ref(db, 'users_data/' + a.seller + '/coins'), (c) => (Number(c) || 0) + (Number(a.currentPrice) || 0));
    } else {
      await runTransaction(ref(db, 'users_data/' + a.seller + '/cards/' + a.cardId), (c) => (Number(c) || 0) + 1);
    }
  } catch (e) {
    /* the lot stays marked settled; the transfers are idempotent retries for the caller */
  }

  /* 3. let the other clients see the result for a moment, then drop the lot */
  setTimeout(() => { remove(ref(db, 'auctions/' + auctionId)).catch(() => {}); }, 4000);

  return a;
}

/* Close every lot that ran out of time, in one pass. The auction screens call
   this whenever the auctions node changes, so opening any page settles the
   backlog instead of waiting for a countdown that is only drawn on one tab. */
export async function settleDueAuctions(settle) {
  const close = settle || settleAuction;
  const snap = await get(ref(db, 'auctions')).catch(() => null);
  const all = (snap && snap.val()) || {};
  const now = Date.now();
  const due = Object.keys(all).filter((id) => {
    const a = all[id];
    return a && a.status === 'active' && now >= Number(a.endsAt);
  });
  const done = [];
  for (const id of due) {
    const settled = await close(id).catch(() => null);
    if (settled) done.push(id);
  }
  return done;
}
