/* ==========================================================================
   Close every auction whose time is up — from a scheduled job, not from a
   player's open tab.

   Before this, a lot only settled when somebody opened an auction page, so the
   seller's card stayed out of their inventory for as long as the site was
   quiet (the reported lot: ended 00:41 UTC, settled 02:57 UTC).

   Run by .github/workflows/settle-auctions.yml. GitHub's scheduler is
   best-effort and an every-five-minutes cron on a public repo can go hours
   between fires
   (measured: one fire in the first eight hours), so this job does not assume it
   was called on time:
     - it keeps sweeping for WORK_BUDGET_MS, so one late fire still covers a
       window instead of a single instant;
     - the site itself sweeps on every page load (firebase-shared.js), so a
       visitor closes a lot within seconds anyway.

   No secrets and no SDK: it speaks the Firebase Realtime Database REST API
   directly, and it uses ETags, so an If-Match PUT is the same compare-and-swap
   the site's transaction does. The job and a browser can race for the same lot
   and only one of them wins; the loser moves on.

   It settles against the lot as it stood at endsAt, exactly like the browser
   does: bids are refused after endsAt, so the winner is whoever was leading
   when the clock ran out, however late the settlement happens.

   The payout is all-or-nothing, the same way features/auction-settle.js does
   it: each transfer writes a paid_<step> flag when it lands, a failure leaves
   the lot in place and flagged instead of deleting it, and only a fully paid
   lot is removed. Finished lots older than KEEP_FINISHED_MS are dropped, so the
   auctions node stops growing even when a tab closed before its own cleanup.

   Node 20 (global fetch).
   ========================================================================== */

const DB = 'https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* the same window the browser keeps a finished lot readable for */
const KEEP_FINISHED_MS = 5 * 60 * 1000;
/* a lot whose payout keeps failing is retried this many times, then left for a
   human instead of being hammered forever */
const MAX_PAYOUT_ATTEMPTS = 3;
/* how long one job run keeps sweeping: under the workflow's 6-minute timeout */
const WORK_BUDGET_MS = Number(process.env.SETTLE_BUDGET_MS || 260000);
const PASS_GAP_MS = Number(process.env.SETTLE_PASS_GAP_MS || 20000);

async function read(path) {
  const res = await fetch(`${DB}/${path}.json`, { headers: { 'X-Firebase-ETag': 'true' } });
  if (res.status === 404) return { etag: 'null', value: null };
  if (!res.ok) throw new Error(`GET ${path} -> ${res.status}`);
  const etag = res.headers.get('etag') || 'null';
  return { etag, value: await res.json() };
}

/* an If-Match PUT is the compare-and-swap: 200 means we won the write, 412
   means the value moved since we read it. No print=silent here — the database
   rejects that combination with a 400. */
async function putIfMatch(path, value, etag) {
  const res = await fetch(`${DB}/${path}.json`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', 'if-match': etag },
    body: JSON.stringify(value)
  });
  return res.ok;
}

/* a partial write: only the keys given, so a paid_ flag can be recorded without
   rewriting the whole lot (and without needing its ETag) */
async function patch(path, value) {
  const res = await fetch(`${DB}/${path}.json`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(value)
  });
  if (!res.ok) throw new Error(`PATCH ${path} -> ${res.status}`);
}

async function drop(path) {
  const res = await fetch(`${DB}/${path}.json`, { method: 'DELETE' });
  return res.ok;
}

/* add to a number the way a transaction would: read the current value and the
   ETag, write the sum back only if nothing moved in between */
async function bump(path, delta, tries = 6) {
  const amount = Number(delta) || 0;
  if (!amount) return true;
  for (let i = 0; i < tries; i++) {
    const { etag, value } = await read(path);
    const next = (Number(value) || 0) + amount;
    if (await putIfMatch(path, next, etag)) return true;
    await sleep(150);
  }
  return false;
}

/* what a lot owes, in the order it owes it — the same list the browser uses */
function payoutSteps(lot) {
  const card = (user) => () => bump(`users_data/${user}/cards/${lot.cardId}`, 1);
  const coins = (user) => () => bump(`users_data/${user}/coins`, Number(lot.currentPrice) || 0);

  if (lot.status === 'canceled') {
    const steps = [];
    if (lot.topBidder) steps.push(['refund', coins(lot.topBidder)]);
    steps.push(['sellerCard', card(lot.seller)]);
    return steps;
  }
  if (lot.topBidder) {
    return [['winnerCard', card(lot.topBidder)], ['sellerCoins', coins(lot.seller)]];
  }
  return [['sellerCard', card(lot.seller)]];
}

/* pay only what is still missing, so a retry never pays twice */
async function payOut(id, lot) {
  for (const [key, run] of payoutSteps(lot)) {
    if (lot['paid_' + key]) continue;
    if (!(await run())) {
      const payoutError = `could not finish the ${key} transfer`;
      await patch(`auctions/${id}`, {
        payoutError,
        payoutFailedAt: Date.now(),
        payoutAttempts: (Number(lot.payoutAttempts) || 0) + 1
      });
      lot.payoutError = payoutError;
      return false;
    }
    lot['paid_' + key] = true;
    await patch(`auctions/${id}`, { ['paid_' + key]: true });
  }
  return true;
}

async function finish(id) {
  await patch(`auctions/${id}`, { paidAt: Date.now(), payoutError: null });
  await drop(`auctions/${id}`);
}

async function pass() {
  const out = { closed: 0, finished: 0, pruned: 0, failures: 0 };
  const { value: all } = await read('auctions');
  if (!all) return out;

  for (const [id, lot] of Object.entries(all)) {
    if (!lot || typeof lot !== 'object') continue;

    if (lot.status === 'active') {
      if (Date.now() < Number(lot.endsAt)) continue;
      /* re-read this lot on its own: the shallow list may be a moment old, and
         the ETag has to belong to the exact value we claim on */
      const { etag, value: fresh } = await read('auctions/' + id);
      if (!fresh || fresh.status !== 'active' || Date.now() < Number(fresh.endsAt)) continue;

      const settled = Object.assign({}, fresh, {
        status: fresh.topBidder ? 'settled' : 'returned',
        endedAt: Number(fresh.endsAt) || null,
        settledAt: Date.now()
      });
      if (!(await putIfMatch('auctions/' + id, settled, etag))) {
        console.log(`lost the race for ${id}, another client settled it`);
        continue;
      }
      if (await payOut(id, settled)) {
        await finish(id);
        out.closed++;
        console.log(settled.topBidder
          ? `settled ${id}: ${settled.cardId} -> ${settled.topBidder}, ${Number(settled.currentPrice) || 0} coins -> ${settled.seller}`
          : `settled ${id}: no bids, ${settled.cardId} back to ${settled.seller}`);
      } else {
        /* the lot stays marked settled and flagged, so it is visible instead of
           silently lost; the browser sweep or a human finishes it */
        out.failures++;
        console.error(`settled ${id} but the payout did not finish — left the record in place`);
      }
      continue;
    }

    if (lot.status !== 'settled' && lot.status !== 'returned' && lot.status !== 'canceled') continue;

    if (!lot.paidAt) {
      if ((Number(lot.payoutAttempts) || 0) >= MAX_PAYOUT_ATTEMPTS) {
        console.error(`needs a human: ${id} — ${lot.payoutError || 'unpaid'}`);
        continue;
      }
      if (await payOut(id, lot)) {
        await finish(id);
        out.finished++;
        console.log(`finished the payout for ${id}`);
      } else {
        out.failures++;
      }
      continue;
    }

    const finishedAt = Number(lot.settledAt || lot.canceledAt) || 0;
    if (Date.now() - finishedAt >= KEEP_FINISHED_MS) {
      await drop('auctions/' + id);
      out.pruned++;
    }
  }
  return out;
}

async function main() {
  const started = Date.now();
  const total = { closed: 0, finished: 0, pruned: 0, failures: 0 };
  let rounds = 0;
  for (;;) {
    rounds++;
    try {
      const r = await pass();
      total.closed += r.closed;
      total.finished += r.finished;
      total.pruned += r.pruned;
      total.failures += r.failures;
    } catch (err) {
      total.failures++;
      console.error(`pass ${rounds} failed:`, err);
    }
    if (Date.now() - started + PASS_GAP_MS >= WORK_BUDGET_MS) break;
    await sleep(PASS_GAP_MS);
  }
  console.log(`${rounds} passes: ${total.closed} closed, ${total.finished} finished late, ${total.pruned} old records dropped, ${total.failures} failures`);
  return total.failures ? 1 : 0;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
