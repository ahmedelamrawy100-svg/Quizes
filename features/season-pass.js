import { db, ref, get, set, update, onValue, currentUser, isLoggedIn, showToast } from '../firebase-shared.js';
import { runTransaction } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';
import '../assets/ui/pt-notify-core.js';

export function listenCurrentSeason(callback) {
    if (!isLoggedIn()) return () => {};
    return onValue(ref(db, 'season_pass/current'), snap => {
        callback(snap.val());
    });
}

export function listenUserProgress(seasonId, callback) {
    if (!isLoggedIn() || !seasonId) return () => {};
    return onValue(ref(db, `users_data/${currentUser}/season_pass/${seasonId}`), snap => {
        const data = snap.val() || {};
        // إصلاح مشكلة الـ undefined
        const safeData = {
            xp: data.xp || 0,
            isVip: data.isVip || false,
            claimedFree: data.claimedFree || {},
            claimedPremium: data.claimedPremium || {}
        };
        callback(safeData);
    });
}

export async function addSeasonXP(amount) {
    if (!isLoggedIn()) return;
    try {
        const seasonSnap = await get(ref(db, 'season_pass/current'));
        if (!seasonSnap.exists()) return;
        const season = seasonSnap.val();
        
        if (Date.now() > season.endTime) return;

        const progressRef = ref(db, `users_data/${currentUser}/season_pass/${season.id}`);
        const progressSnap = await get(progressRef);
        let progress = progressSnap.val() || {};
        
        progress.xp = (progress.xp || 0) + amount;
        progress.isVip = progress.isVip || false;
        progress.claimedFree = progress.claimedFree || {};
        progress.claimedPremium = progress.claimedPremium || {};

        await set(progressRef, progress);
    } catch(e) { console.warn('Season XP Error:', e); }
}

export async function claimSeasonReward(tierId, isPremium) {
    if (!isLoggedIn()) return { error: 'سجل دخول الأول', code: 'login' };

    const seasonSnap = await get(ref(db, 'season_pass/current'));
    if (!seasonSnap.exists()) return { error: 'لا يوجد موسم نشط', code: 'noSeason' };
    const season = seasonSnap.val();
    const tier = season.tiers && season.tiers[tierId];
    if (!tier) return { error: 'المستوى غير موجود', code: 'noTier' };

    const reward = isPremium ? tier.premium : tier.free;
    if (!reward) return { error: 'لا توجد جائزة لهذا المسار', code: 'noReward' };

    const userRef = ref(db, `users_data/${currentUser}`);
    const warmSnap = await get(userRef);
    const warmUser = cloneRecord(warmSnap.val());
    let coldCalls = 0;
    let rejection = '';

    const tx = await runTransaction(userRef, current => {
        rejection = '';
        if (current === null) {
            if (coldCalls++ > 0) return;
            current = warmUser;
        }

        const user = cloneRecord(current);
        const seasons = cloneRecord(user.season_pass);
        const progress = cloneRecord(seasons[season.id]);
        const currentXP = Number(progress.xp) || 0;
        const claimField = isPremium ? 'claimedPremium' : 'claimedFree';
        const claims = progress[claimField] && typeof progress[claimField] === 'object'
            ? progress[claimField] : {};
        const claimKey = String(tierId);

        if (currentXP < Number(tier.xpNeeded || 0)) { rejection = 'xp'; return; }
        if (isPremium && !progress.isVip) { rejection = 'vip'; return; }
        if (claims[claimKey]) { rejection = 'claimed'; return; }

        if (reward.type === 'coins') {
            user.coins = (Number(user.coins) || 0) + (Number(reward.amount) || 0);
        } else if (reward.type === 'xp') {
            user.xp = (Number(user.xp) || 0) + (Number(reward.amount) || 0);
        } else if (reward.type === 'gems') {
            user.gems = (Number(user.gems) || 0) + (Number(reward.amount) || 0);
        } else if (reward.type === 'item') {
            const inventory = cloneRecord(user.inventory);
            inventory[reward.itemId] = (Number(inventory[reward.itemId]) || 0) + (Number(reward.qty) || 1);
            user.inventory = inventory;
        } else if (reward.type === 'theme') {
            const ownedThemes = cloneRecord(user.ownedThemes);
            ownedThemes[reward.themeId] = true;
            user.ownedThemes = ownedThemes;
        }

        claims[claimKey] = true;
        progress[claimField] = claims;
        seasons[season.id] = progress;
        user.season_pass = seasons;
        return user;
    });

    if (!tx.committed) {
        if (rejection === 'xp') return { error: 'لم تصل لهذا المستوى بعد', code: 'xp' };
        if (rejection === 'vip') return { error: 'هذه الجايزة للـ VIP فقط', code: 'vip' };
        if (rejection === 'claimed') return { error: 'لقد استلمت هذه الجايزة بالفعل', code: 'claimed' };
        return { error: 'تعذر استلام الجائزة، جرب تاني', code: 'retry' };
    }

    notifySelf('season_reward', 'استلمت جايزة الموسم',
      'المستوى ' + tierId + ' · ' + (reward.type || '') + ' ' + (reward.amount || reward.itemId || reward.themeId || ''),
      'season-pass.html');
    return { success: true };
}

/* Clone Firebase JSON values before changing them inside a transaction. */
function cloneRecord(value) {
    return value && typeof value === 'object' && !Array.isArray(value)
        ? JSON.parse(JSON.stringify(value)) : {};
}

/* The central owner log is a reporting copy. The completed purchase and its
   pending mirror marker already live together in users_data/<user>. */
async function mirrorVipPurchase(record) {
    const purchaseId = record.purchaseId;
    const userRef = ref(db, `users_data/${record.user}/purchaseHistory/${purchaseId}`);
    try {
        await update(ref(db, 'economy/purchases'), {
            [purchaseId]: {
                user: record.user,
                product: record.product,
                price: record.price,
                currency: record.currency,
                time: record.time,
                seasonId: record.seasonId,
                purchaseId: purchaseId
            }
        });
        try {
            await update(userRef, { mirrorStatus: 'written' });
        } catch (markerError) {
            console.warn('VIP purchase was mirrored, but its local status marker did not update.', purchaseId, markerError);
        }
    } catch (mirrorError) {
        console.error('VIP purchase ledger is in users_data; the economy mirror needs reconciliation.', purchaseId, mirrorError);
        try {
            await update(userRef, { mirrorStatus: 'pending', mirrorAttemptedAt: Date.now() });
        } catch (markerError) {
            console.error('Could not update the VIP mirror status marker.', purchaseId, markerError);
        }
    }
}

/* The VIP pass is bought with gems — the premium currency a 10/10 round pays. */
export const VIP_GEM_PRICE = 100;

export async function buyVipPass() {
    if (!isLoggedIn()) return { error: 'سجل دخول الأول', code: 'login' };

    const seasonSnap = await get(ref(db, 'season_pass/current'));
    if (!seasonSnap.exists()) return { error: 'لا يوجد موسم نشط', code: 'noSeason' };
    const season = seasonSnap.val();
    const price = Number(season.vipGemPrice || VIP_GEM_PRICE);
    if (!Number.isSafeInteger(price) || price <= 0) {
        return { error: 'سعر مسار VIP غير صالح', code: 'price' };
    }

    const safeSeasonId = String(season.id).replace(/[.#$\/\[\]]/g, '_');
    const purchaseId = 'vip_' + safeSeasonId;
    const purchasedAt = Date.now();
    const purchaseRecord = {
        purchaseId: purchaseId,
        user: currentUser,
        product: 'Season VIP Pass',
        type: 'season_vip_pass',
        price: price,
        currency: 'gems',
        time: purchasedAt,
        seasonId: season.id,
        status: 'completed',
        mirrorStatus: 'pending'
    };

    const userRef = ref(db, `users_data/${currentUser}`);
    const warmSnap = await get(userRef);
    const warmUser = cloneRecord(warmSnap.val());
    let coldCalls = 0;
    let rejection = '';
    let gemsOnReject = 0;
    let existingPurchase = null;

    const tx = await runTransaction(userRef, current => {
        rejection = '';
        existingPurchase = null;
        if (current === null) {
            if (coldCalls++ > 0) return;
            current = warmUser;
        }

        const user = cloneRecord(current);
        const seasons = cloneRecord(user.season_pass);
        const progress = cloneRecord(seasons[season.id]);
        const purchases = cloneRecord(user.purchaseHistory);

        if (progress.isVip) {
            rejection = 'vip';
            existingPurchase = purchases[purchaseId] || null;
            return;
        }

        const gems = Number(user.gems) || 0;
        gemsOnReject = gems;
        if (gems < price) { rejection = 'gems'; return; }

        user.gems = gems - price;
        progress.isVip = true;
        seasons[season.id] = progress;
        user.season_pass = seasons;
        purchases[purchaseId] = purchaseRecord;
        user.purchaseHistory = purchases;
        return user;
    });

    if (!tx.committed) {
        if (rejection === 'vip') {
            if (existingPurchase && existingPurchase.mirrorStatus !== 'written') {
                await mirrorVipPurchase(existingPurchase);
            }
            return { error: 'أنت تمتلك الـ VIP بالفعل!', code: 'vip', price: price, gems: gemsOnReject };
        }
        if (rejection === 'gems') {
            return { error: `تحتاج ${price} جوهرة`, code: 'gems', price: price, gems: gemsOnReject };
        }
        return { error: 'تعذر إتمام الشراء، جرب تاني', code: 'retry' };
    }

    const updatedUser = tx.snapshot.val() || {};
    const committedPurchase = (updatedUser.purchaseHistory || {})[purchaseId] || purchaseRecord;
    await mirrorVipPurchase(committedPurchase);
    return { success: true, price: price, gems: Number(updatedUser.gems) || 0, purchaseId: purchaseId };
}

function notifySelf(kind, title, body, link) {
    if (!window.PTNotify) return;
    window.PTNotify.send({ to: currentUser, kind: kind, title: title, body: body || '', actor: '', link: link || '' }).catch(() => { });
}

window.NFSeasonPass = { listenCurrentSeason, listenUserProgress, addSeasonXP, claimSeasonReward, buyVipPass };
