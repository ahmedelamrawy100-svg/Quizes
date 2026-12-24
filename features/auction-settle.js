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
   ended. That is why sweepAuctions() runs on every page (see
   firebase-shared.js) and why .github/workflows/settle-auctions.yml runs the
   same sweep from a scheduled job.

   A payout never half-happens in silence:
     - every transfer writes a paid_<step> flag when it commits, so a retry
       finishes only the steps still missing and nothing is paid twice;
     - a payout that fails keeps the lot, sets payoutError and returns null, so
       no screen can announce a win or a sale that did not land;
     - only a fully paid lot is deleted, and a finished lot nobody cleaned up
       is dropped by the next sweep.

   Returns the settled record, or null when this call did not settle it.
   ═══════════════════════════════════════════════════════════════════ */

import { db, ref, get, update, remove, currentUser } from '../firebase-shared.js';
import { runTransaction } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

/* how long a finished lot stays readable, so the other open tabs can show the
   result before the record goes */
const KEEP_FINISHED_MS = 4000;
/* a finished lot older than this is dropped by the next sweep, even when the
   tab that finished it closed before its own timer ran — that is what stops the
   auctions node from growing */
const STALE_FINISHED_MS = 5 * 60 * 1000;
/* a lot whose payout failed is retried by the sweep at most this many times */
const MAX_PAYOUT_ATTEMPTS = 3;

/* ═══ the transfers a lot owes, in order, each with the flag that records it ═══ */
function payoutSteps(a) {
  const giveCard = (user) => () => runTransaction(
    ref(db, `users_data/${user}/cards/${a.cardId}`), (c) => (Number(c) || 0) + 1
  );
  const giveCoins = (user) => () => runTransaction(
    ref(db, `users_data/${user}/coins`), (c) => (Number(c) || 0) + (Number(a.currentPrice) || 0)
  );

  if (a.status === 'canceled') {
    /* a canceled lot owes the standing bid back to the bidder and the card back
       to the seller */
    const steps = [];
    if (a.topBidder) { steps.push({ key: 'refund', run: giveCoins(a.topBidder) }); }
    steps.push({ key: 'sellerCard', run: giveCard(a.seller) });
    return steps;
  }
  if (a.topBidder) {
    return [
      { key: 'winnerCard', run: giveCard(a.topBidder) },
      { key: 'sellerCoins', run: giveCoins(a.seller) }
    ];
  }
  /* nobody bid: the escrowed card simply goes home */
  return [{ key: 'sellerCard', run: giveCard(a.seller) }];
}

/* Pay what the lot owes, skipping the steps an earlier attempt committed.
   Returns true only when every step is on the server; on failure the lot is
   left in place, flagged, and false comes back. */
async function payOut(auctionId, a) {
  for (const step of payoutSteps(a)) {
    const flag = 'paid_' + step.key;
    if (a[flag]) { continue; }
    try {
      const res = await step.run();
      if (res && res.committed === false) { throw new Error(`the ${step.key} transfer did not commit`); }
    } catch (e) {
      a.payoutError = String((e && e.message) || e || 'payout failed').slice(0, 200);
      await update(ref(db, 'auctions/' + auctionId), {
        payoutError: a.payoutError,
        payoutFailedAt: Date.now(),
        payoutAttempts: (Number(a.payoutAttempts) || 0) + 1
      }).catch(() => {});
      return false;
    }
    /* the flag is written before the next transfer: a client that dies between
       the two leaves a lot a retry finishes, not one that pays twice */
    await update(ref(db, 'auctions/' + auctionId), { [flag]: true }).catch(() => {});
    a[flag] = true;
  }
  return true;
}

/* mark the lot paid, then let the other tabs read the result for a moment */
async function dropWhenPaid(auctionId) {
  await update(ref(db, 'auctions/' + auctionId), { paidAt: Date.now(), payoutError: null }).catch(() => {});
  setTimeout(() => { remove(ref(db, 'auctions/' + auctionId)).catch(() => {}); }, KEEP_FINISHED_MS);
}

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

  /* 2. move what the result says moves — and only report a result that moved.
     The record stays (flagged) when a transfer fails: the card and the coins are
     still accounted for, nothing is deleted, and the next sweep or a human can
     finish it. Returning null keeps every caller from toasting a payout that
     never landed. */
  if (!(await payOut(auctionId, a))) {
    console.warn('[auction] payout failed for', auctionId, '—', a.payoutError);
    return null;
  }

  /* 3. let the other clients see the result for a moment, then drop the lot */
  await dropWhenPaid(auctionId);
  return a;
}

/* A seller takes a live lot back: the escrowed card returns to their inventory
   and a standing bid goes back to the bidder. Only before endsAt — after that
   the lot is the settlement's job, and canceling it would rob the winner. */
export async function cancelAuction(auctionId) {
  if (!auctionId || !currentUser) { return null; }

  const warm = await get(ref(db, 'auctions/' + auctionId)).catch(() => null);
  const first = warm && warm.val();
  if (!first || first.status !== 'active') { return null; }
  if (first.seller !== currentUser) { return null; }
  if (Date.now() >= Number(first.endsAt)) { return null; }

  const canceledOf = (a) => Object.assign({}, a, {
    status: 'canceled',
    canceledAt: Date.now(),
    canceledBy: currentUser,
    endedAt: Number(a.endsAt) || null
  });
  let calls = 0;
  let claim;
  try {
    claim = await runTransaction(ref(db, 'auctions/' + auctionId), (a) => {
      if (a === null) { return calls++ === 0 ? canceledOf(first) : undefined; }
      if (a.status !== 'active') { return; }
      if (a.seller !== currentUser) { return; }
      if (Date.now() >= Number(a.endsAt)) { return; }
      return canceledOf(a);
    });
  } catch (e) {
    return null;
  }
  if (!claim || !claim.committed) { return null; }

  const a = claim.snapshot.val();
  if (!a) { return null; }

  if (!(await payOut(auctionId, a))) {
    /* the lot is already marked canceled, so the settlement cannot pay it out a
       second time; the flagged record is finished by the sweep */
    console.warn('[auction] cancel payout failed for', auctionId, '—', a.payoutError);
    return null;
  }
  await dropWhenPaid(auctionId);
  return a;
}

/* Finish a lot whose payout did not commit. Only the missing transfers run, so a
   card that already reached the winner is never added twice. */
export async function repairAuction(auctionId, known) {
  let a = known;
  if (!a) {
    const snap = await get(ref(db, 'auctions/' + auctionId)).catch(() => null);
    a = snap ? snap.val() : null;
  }
  if (!a || a.paidAt) { return null; }
  if (a.status !== 'settled' && a.status !== 'returned' && a.status !== 'canceled') { return null; }
  if ((Number(a.payoutAttempts) || 0) >= MAX_PAYOUT_ATTEMPTS) { return null; }
  if (!(await payOut(auctionId, a))) { return null; }
  await dropWhenPaid(auctionId);
  return a;
}

/* One pass over the auctions node: close what is due, finish what failed to pay,
   and drop the finished lots the tabs left behind. Every page runs this, so a lot
   closes on the next visit from anyone instead of waiting for an auction tab or
   for the scheduled job. */
let sweeping = false;
export async function sweepAuctions(onSettled) {
  const out = { settled: [], repaired: [], pruned: [] };
  if (sweeping) { return out; }
  sweeping = true;
  try {
    const snap = await get(ref(db, 'auctions')).catch(() => null);
    const all = (snap && snap.val()) || {};
    const now = Date.now();
    for (const [id, a] of Object.entries(all)) {
      if (!a || typeof a !== 'object') { continue; }

      if (a.status === 'active') {
        if (now >= Number(a.endsAt)) {
          const settled = await settleAuction(id).catch(() => null);
          if (settled) {
            out.settled.push(id);
            if (typeof onSettled === 'function') {
              try { onSettled(id, settled); } catch (e) { /* a broken toast must not stop the sweep */ }
            }
          }
        }
        continue;
      }

      if (a.status !== 'settled' && a.status !== 'returned' && a.status !== 'canceled') { continue; }

      /* finished but not paid (a tab died mid-payout, or a transfer failed) */
      if (!a.paidAt) {
        if (await repairAuction(id, a).catch(() => null)) { out.repaired.push(id); }
        continue;
      }

      const finishedAt = Number(a.settledAt || a.canceledAt) || 0;
      if (now - finishedAt >= STALE_FINISHED_MS) {
        await remove(ref(db, 'auctions/' + id)).catch(() => {});
        out.pruned.push(id);
      }
    }
  } finally {
    sweeping = false;
  }
  return out;
}

/* kept for the screens that already call it: the same sweep, with their toast */
export async function settleDueAuctions(settle) {
  const res = await sweepAuctions(settle);
  return res.settled;
}
