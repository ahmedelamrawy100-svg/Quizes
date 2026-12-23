import { db, ref, get, set, update, push, remove, onValue, currentUser, showToast, escapeHtml } from '../firebase-shared.js';
import { runTransaction } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';
import { spendCoins } from './coin-spend.js';

const COMMISSION = 0.05; // 5%

/* رسائل مترجمة حسب اللغة */
const L = () => localStorage.getItem('lang') || 'ar';
const M = {
  ar: {
    minPrice: 'أقل سعر 10 كوينز', badQty: 'الكمية غلط', notEnough: 'مش عندك كمية كافية',
    gone: 'الإعلان انتهى', notAvail: 'مش متاح', ownItem: 'مش تقدر تشتري حاجتك',
    need: (p) => `محتاج ${p} كوينز زيادة`, notFound: 'مش موجود', notYours: 'مش إعلانك', closed: 'مقفول',
    pickItem: 'اختار أداة الأول', failed: 'الإعلان ما اتعملش، جرّب تاني', taken: 'حد تاني اشترى الإعلان ده'
  },
  en: {
    minPrice: 'Minimum price is 10 coins', badQty: 'Invalid quantity', notEnough: "You don't have enough quantity",
    gone: 'Listing expired', notAvail: 'Unavailable', ownItem: "You can't buy your own listing",
    need: (p) => `You need ${p} more coins`, notFound: 'Not found', notYours: "Not your listing", closed: 'Closed',
    pickItem: 'Pick an item first', failed: 'The listing was not created, try again', taken: 'Someone else bought this listing'
  }
};
const m = () => M[L()] || M.ar;

export async function createListing(itemId, qty, price, type = 'item') {
  /* The form sends whatever is in the boxes. parseInt('') is NaN, and both of the
     old checks (price < 10, qty < 1) are false for NaN, so an empty quantity or
     price went straight through and the database rejected the NaN write: the
     button did nothing at all, and the items had already left the inventory.
     Validate as numbers before anything is touched. */
  const q = Math.floor(Number(qty));
  const p = Math.floor(Number(price));
  if (!itemId) return { error: m().pickItem };
  if (!Number.isFinite(q) || q < 1) return { error: m().badQty };
  if (!Number.isFinite(p) || p < 10) return { error: m().minPrice };

  const invRef = ref(db, `users_data/${currentUser}/inventory/${itemId}`);
  /* read first (the transaction's cold call arrives as null and would abort),
     then take the stock in one transaction so two taps cannot list the same
     items twice */
  const invSnap = await get(invRef);
  const has = Number(invSnap.val()) || 0;
  if (has < q) return { error: m().notEnough };

  let calls = 0;
  const dec = await runTransaction(invRef, (c) => {
    if (c === null) return calls++ === 0 ? has - q : undefined;
    const now = Number(c) || 0;
    if (now < q) return;                 // the server says no
    return now - q;
  });
  if (!dec.committed) return { error: m().notEnough };

  try {
    const newRef = push(ref(db, 'market/listings'));
    await set(newRef, {
      seller: currentUser, type, itemId, qty: q, price: p,
      createdAt: Date.now(), status: 'active'
    });
    return { success: true, listingId: newRef.key };
  } catch (e) {
    /* the listing never landed: put the stock back instead of eating it */
    try { await runTransaction(invRef, (c) => (Number(c) || 0) + q); } catch (e2) {}
    return { error: m().failed };
  }
}

export async function buyListing(listingId) {
  const listingRef = ref(db, `market/listings/${listingId}`);
  const snap = await get(listingRef);
  if (!snap.exists()) return { error: m().gone };
  const listing = snap.val();
  if (listing.status !== 'active') return { error: m().notAvail };
  if (listing.seller === currentUser) return { error: m().ownItem };

  const price = Math.floor(Number(listing.price)) || 0;
  const qty = Math.max(1, Math.floor(Number(listing.qty)) || 1);
  const coinsSnap = await get(ref(db, `users_data/${currentUser}/coins`));
  const coins = Number(coinsSnap.val()) || 0;
  if (coins < price) return { error: m().need(price - coins) };

  /* claim the listing in one transaction first: two fast taps (or two tabs) used
     to both pass the status check and both charge the buyer. The cold call gets
     the snapshot read above, and the server re-runs against the real value, so a
     listing taken meanwhile aborts the claim. */
  const claim = await runTransaction(listingRef, (l) => {
    const cur = l || listing;
    if (!cur || cur.status !== 'active' || cur.seller === currentUser) return; // abort
    return Object.assign({}, cur, { status: 'sold', soldAt: Date.now(), buyer: currentUser });
  });
  if (!claim.committed) return { error: m().taken };

  /* charge through the one shared spender; if it cannot pay, hand the listing back */
  const paid = await spendCoins(currentUser, price);
  if (!paid || !paid.ok) {
    try {
      await runTransaction(listingRef, (l) => (l && l.status === 'sold' && l.buyer === currentUser)
        ? Object.assign({}, l, { status: 'active', buyer: null, soldAt: null })
        : l);
    } catch (e) {}
    return { error: paid && paid.reason === 'insufficient'
      ? m().need(price - (Number(paid.balance) || 0))
      : m().failed };
  }

  const sellerEarn = Math.floor(price * (1 - COMMISSION));
  try {
    await runTransaction(ref(db, `users_data/${listing.seller}/coins`), (c) => (Number(c) || 0) + sellerEarn);
    await runTransaction(ref(db, `users_data/${currentUser}/inventory/${listing.itemId}`), (c) => (Number(c) || 0) + qty);
    await push(ref(db, 'market/history'), {
      buyer: currentUser, seller: listing.seller, itemId: listing.itemId,
      qty: qty, price: price, commission: price - sellerEarn, time: Date.now()
    });
  } catch (e) {
    /* the buyer paid but the seller credit or the item hand-over failed: give the
       coins back and put the listing back on sale rather than leaving it paid for
       and undelivered */
    try {
      await runTransaction(ref(db, `users_data/${currentUser}/coins`), (c) => (Number(c) || 0) + price);
      await runTransaction(listingRef, (l) => (l && l.status === 'sold' && l.buyer === currentUser)
        ? Object.assign({}, l, { status: 'active', buyer: null, soldAt: null })
        : l);
    } catch (e2) {}
    return { error: m().failed };
  }

  return { success: true };
}

export async function cancelListing(listingId) {
  const listingRef = ref(db, `market/listings/${listingId}`);
  const snap = await get(listingRef);
  if (!snap.exists()) return { error: m().notFound };
  const l = snap.val();
  if (l.seller !== currentUser) return { error: m().notYours };
  if (l.status !== 'active') return { error: m().closed };

  const qty = Math.max(1, Math.floor(Number(l.qty)) || 1);
  /* close the listing first, in one transaction: two fast taps on Cancel used to
     both read status 'active' and both hand the items back, duplicating stock */
  const claim = await runTransaction(listingRef, (cur) => {
    const c = cur || l;
    if (!c || c.status !== 'active' || c.seller !== currentUser) return; // abort
    return Object.assign({}, c, { status: 'cancelled', cancelledAt: Date.now() });
  });
  if (!claim.committed) return { error: m().closed };

  await runTransaction(ref(db, `users_data/${currentUser}/inventory/${l.itemId}`), (c) => (Number(c) || 0) + qty);
  return { success: true };
}

export function listenListings(callback) {
  return onValue(ref(db, 'market/listings'), snap => {
    const data = snap.val() || {};
    const active = Object.entries(data)
      .filter(([, v]) => v.status === 'active')
      .sort((a, b) => b[1].createdAt - a[1].createdAt);
    callback(active);
  });
}

window.NFMarket = { createListing, buyListing, cancelListing, listenListings };