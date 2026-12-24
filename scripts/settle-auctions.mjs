/* ==========================================================================
   Close every auction whose time is up — from a scheduled job, not from a
   player's open tab.

   Before this, a lot only settled when somebody opened an auction page, so the
   seller's card stayed out of their inventory for as long as the site was
   quiet (the reported lot: ended 00:41 UTC, settled 02:57 UTC).

   Run by .github/workflows/settle-auctions.yml every 5 minutes. No secrets and
   no SDK: it speaks the Firebase Realtime Database REST API directly, and it
   uses ETags, so an If-Match PUT is the same compare-and-swap the site's
   transaction does. The job and a browser can race for the same lot and only
   one of them wins; the loser moves on.

   It settles against the lot as it stood at endsAt, exactly like the browser
   does: bids are refused after endsAt, so the winner is whoever was leading
   when the clock ran out, however late the settlement happens.

   Node 20 (global fetch).
   ========================================================================== */

const DB = 'https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

async function main() {
  const { value: all } = await read('auctions');
  if (!all) {
    console.log('no auctions');
    return 0;
  }

  const due = Object.entries(all)
    .filter(([, a]) => a && a.status === 'active' && Date.now() >= Number(a.endsAt))
    .map(([id]) => id);

  if (!due.length) {
    console.log('nothing due');
    return 0;
  }

  let failures = 0;
  for (const id of due) {
    /* re-read this lot on its own: the shallow list may be a moment old, and
       the ETag has to belong to the exact value we claim on */
    const { etag, value: lot } = await read('auctions/' + id);
    if (!lot || lot.status !== 'active' || Date.now() < Number(lot.endsAt)) {
      continue;
    }

    const settled = Object.assign({}, lot, {
      status: lot.topBidder ? 'settled' : 'returned',
      endedAt: Number(lot.endsAt) || null,
      settledAt: Date.now()
    });

    if (!(await putIfMatch('auctions/' + id, settled, etag))) {
      console.log(`lost the race for ${id}, another client settled it`);
      continue;
    }

    let paid = true;
    if (lot.topBidder) {
      paid = await bump(`users_data/${lot.topBidder}/cards/${lot.cardId}`, 1);
      paid = paid && await bump(`users_data/${lot.seller}/coins`, Number(lot.currentPrice) || 0);
    } else {
      paid = await bump(`users_data/${lot.seller}/cards/${lot.cardId}`, 1);
    }

    if (!paid) {
      /* the lot stays marked settled so it is visible instead of silently
         lost; a human should look at it rather than pay it twice */
      failures++;
      console.error(`settled ${id} but could not move the card or the coins — left the record in place`);
      continue;
    }

    await fetch(`${DB}/auctions/${id}.json`, { method: 'DELETE' });
    console.log(
      lot.topBidder
        ? `settled ${id}: ${lot.cardId} -> ${lot.topBidder}, ${Number(lot.currentPrice) || 0} coins -> ${lot.seller}`
        : `settled ${id}: no bids, ${lot.cardId} back to ${lot.seller}`
    );
  }

  return failures ? 1 : 0;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
