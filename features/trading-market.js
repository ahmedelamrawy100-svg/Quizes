import { db, ref, get, set, update, push, remove, onValue, currentUser, showToast, escapeHtml } from '../firebase-shared.js';
import { runTransaction } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';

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
  const snap = await get(ref(db, `market/listings/${listingId}`));
  if (!snap.exists()) return { error: m().gone };
  const listing = snap.val();
  if (listing.status !== 'active') return { error: m().notAvail };
  if (listing.seller === currentUser) return { error: m().ownItem };
  
  const coinsSnap = await get(ref(db, `users_data/${currentUser}/coins`));
  const coins = coinsSnap.val() || 0;
  if (coins < listing.price) return { error: m().need(listing.price - coins) };
  
  const sellerEarn = Math.floor(listing.price * (1 - COMMISSION));
  
  // خصم من المشتري
  await set(ref(db, `users_data/${currentUser}/coins`), coins - listing.price);
  // أضف للبائع
  const sellerCoinsSnap = await get(ref(db, `users_data/${listing.seller}/coins`));
  await set(ref(db, `users_data/${listing.seller}/coins`), (sellerCoinsSnap.val() || 0) + sellerEarn);
  
  // أضف للمشتري
  const invSnap = await get(ref(db, `users_data/${currentUser}/inventory/${listing.itemId}`));
  await set(ref(db, `users_data/${currentUser}/inventory/${listing.itemId}`), (invSnap.val() || 0) + listing.qty);
  
  // اقفل الإعلان
  await update(ref(db, `market/listings/${listingId}`), { status: 'sold', soldAt: Date.now() });
  
  // سجل
  await push(ref(db, 'market/history'), {
    buyer: currentUser, seller: listing.seller, itemId: listing.itemId,
    qty: listing.qty, price: listing.price, commission: listing.price - sellerEarn, time: Date.now()
  });
  
  return { success: true };
}

export async function cancelListing(listingId) {
  const snap = await get(ref(db, `market/listings/${listingId}`));
  if (!snap.exists()) return { error: m().notFound };
  const l = snap.val();
  if (l.seller !== currentUser) return { error: m().notYours };
  if (l.status !== 'active') return { error: m().closed };
  
  const invSnap = await get(ref(db, `users_data/${currentUser}/inventory/${l.itemId}`));
  await set(ref(db, `users_data/${currentUser}/inventory/${l.itemId}`), (invSnap.val() || 0) + l.qty);
  await update(ref(db, `market/listings/${listingId}`), { status: 'cancelled' });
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