import { db, ref, get, set, update, currentUser, showToast } from '../firebase-shared.js';

export const AVATAR_CATALOG = [
  { id: 'default', name: 'افتراضي', icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="8" r="3.8"/><path d="M4.6 21v-1.4a5.6 5.6 0 0 1 5.6-5.6h3.6a5.6 5.6 0 0 1 5.6 5.6V21"/></svg>', price: 0, rarity: 'common' },
  { id: 'ninja', name: 'نينجا', icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="8" r="3.8"/><path d="M4.6 21v-1.4a5.6 5.6 0 0 1 5.6-5.6h3.6a5.6 5.6 0 0 1 5.6 5.6V21"/></svg>', price: 500, rarity: 'common' },
  { id: 'knight', name: 'فارس', icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 3 4.6 6v5.8c0 4.4 3.1 7.8 7.4 9 4.3-1.2 7.4-4.6 7.4-9V6z"/></svg>', price: 800, rarity: 'common' },
  { id: 'wizard', name: 'ساحر', icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="8" r="3.8"/><path d="M4.6 21v-1.4a5.6 5.6 0 0 1 5.6-5.6h3.6a5.6 5.6 0 0 1 5.6 5.6V21"/></svg>', price: 1000, rarity: 'rare' },
  { id: 'dragon', name: 'تنين', icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="8" r="3.8"/><path d="M4.6 21v-1.4a5.6 5.6 0 0 1 5.6-5.6h3.6a5.6 5.6 0 0 1 5.6 5.6V21"/></svg>', price: 2500, rarity: 'rare' },
  { id: 'pirate', name: 'قرصان', icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="8" r="3.8"/><path d="M4.6 21v-1.4a5.6 5.6 0 0 1 5.6-5.6h3.6a5.6 5.6 0 0 1 5.6 5.6V21"/></svg>', price: 1500, rarity: 'rare' },
  { id: 'ghost', name: 'شبح', icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M5.4 21V10.4a6.6 6.6 0 0 1 13.2 0V21l-2.2-1.7-2.2 1.7-2.2-1.7-2.2 1.7-2.2-1.7z"/><circle cx="9.8" cy="10.6" r="1" fill="currentColor" stroke="none"/><circle cx="14.2" cy="10.6" r="1" fill="currentColor" stroke="none"/></svg>', price: 2000, rarity: 'epic' },
  { id: 'robot', name: 'روبوت', icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4"/><circle cx="12" cy="4" r="1.1"/><circle cx="9" cy="13.6" r="1.1"/><circle cx="15" cy="13.6" r="1.1"/><path d="M2 12.5v3.4"/><path d="M22 12.5v3.4"/></svg>', price: 3000, rarity: 'epic' },
  { id: 'alien', name: 'فضائي', icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="8" r="3.8"/><path d="M4.6 21v-1.4a5.6 5.6 0 0 1 5.6-5.6h3.6a5.6 5.6 0 0 1 5.6 5.6V21"/></svg>', price: 3500, rarity: 'epic' },
  { id: 'king', name: 'ملك', icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M4 17.5h16"/><path d="M5.2 17.5 3.4 7.6l4.9 3.5L12 5.4l3.7 5.7 4.9-3.5-1.8 9.9"/></svg>', price: 5000, rarity: 'legendary' },
  { id: 'phoenix', name: 'عنقاء', icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 3c3.2 4 5.6 6.2 5.6 9.7A5.6 5.6 0 0 1 6.4 12.7C6.4 9.6 8 7.6 9.4 5.6c.4 2 1.4 3 2.5 3.6.7-2 .4-4.1.1-6.2z"/></svg>', price: 8000, rarity: 'legendary' },
  { id: 'mystery_rare', name: 'أسطوري', icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M6.4 3.4h11.2l3.4 5.4L12 21 3 8.8z"/><path d="M3 8.8h18"/><path d="m9.2 3.4-2.4 5.4L12 21"/><path d="m14.8 3.4 2.4 5.4L12 21"/></svg>', price: 0, rarity: 'legendary', hidden: true }
];

const RARITY_COLORS = { common: '#888', rare: '#2196f3', epic: '#9c27b0', legendary: '#ffd700' };

export async function getCurrentAvatar() {
  const snap = await get(ref(db, `avatars/current/${currentUser}`));
  return snap.val() || 'default';
}

export async function getOwnedAvatars() {
  const snap = await get(ref(db, `avatars/owned/${currentUser}`));
  return snap.val() || { default: true };
}

export async function buyAvatar(avatarId) {
  const av = AVATAR_CATALOG.find(a => a.id === avatarId);
  if (!av) return { error: 'مش موجود' };
  if (av.price === 0) return { error: 'مجاني بالفعل' };
  
  const rank = window.PTPricing ? await window.PTPricing.load({ get, ref, db }, currentUser) : null;
  const price = window.PTPricing ? window.PTPricing.price(av.price, rank && rank.value) : av.price;

  const coinsSnap = await get(ref(db, `users_data/${currentUser}/coins`));
  const coins = coinsSnap.val() || 0;
  if (coins < price) return { error: price === 0 ? '' : `محتاج ${price} كوينز` };

  await update(ref(db, `users_data/${currentUser}`), { coins: coins - price });
  await set(ref(db, `avatars/owned/${currentUser}/${avatarId}`), true);
  return { success: true };
}

export async function equipAvatar(avatarId) {
  const owned = await getOwnedAvatars();
  if (!owned[avatarId]) return { error: 'مش عندك الأفاتار ده' };
  await set(ref(db, `avatars/current/${currentUser}`), avatarId);
  return { success: true };
}

export async function renderAvatarsGrid(container) {
  const owned = await getOwnedAvatars();
  const current = await getCurrentAvatar();
  
  container.innerHTML = AVATAR_CATALOG.filter(a => !a.hidden || owned[a.id]).map(av => {
    const isOwned = !!owned[av.id];
    const isActive = current === av.id;
    return `
      <div class="theme-card ${isActive ? 'active' : ''}" style="border-color:${RARITY_COLORS[av.rarity]};">
        ${isActive ? '<span class="theme-active-badge"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M20 6.5 9.2 17.3 4 12.1"/></svg></span>' : ''}
        <div style="font-size:60px;margin:15px 0;">${av.icon}</div>
        <div class="theme-name">${av.name}</div>
        <div style="font-size:10px;color:${RARITY_COLORS[av.rarity]};font-weight:bold;">${av.rarity.toUpperCase()}</div>
        ${isOwned 
          ? (isActive ? '<div style="color:#4caf50;margin-top:8px;font-weight:bold;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M20 6.5 9.2 17.3 4 12.1"/></svg> مفعل</div>' : `<button class="nf-btn nf-btn-success" style="width:100%;margin-top:8px;font-size:12px;" onclick="window._equipAvatar('${av.id}')">استخدم</button>`)
          : `<div class="theme-price" style="margin:8px 0;">${av.price} <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="12" r="8.6"/><path d="M12 5.6v12.8"/><path d="M15 9.4c0-1.3-1.34-2.1-3-2.1s-3 .8-3 2.1 1.34 1.9 3 2.2 3 .9 3 2.2-1.34 2.1-3 2.1-3-.8-3-2.1"/></svg></div><button class="nf-btn nf-btn-primary" style="width:100%;font-size:12px;" onclick="window._buyAvatar('${av.id}')"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M2.6 3.4h2.2l2.6 11.2h11"/><path d="M6.6 6.6h15l-1.8 6.2a2 2 0 0 1-1.9 1.4H8.4"/><circle cx="9.6" cy="19.6" r="1.6"/><circle cx="17.6" cy="19.6" r="1.6"/></svg> شراء</button>`}
      </div>
    `;
  }).join('');
}

window._buyAvatar = async (id) => {
  const r = await buyAvatar(id);
  if (r.error) return showToast(r.error, 'error');
  showToast('اشتريت الأفاتار!', 'gold');
  renderAvatarsGrid(document.getElementById('avatarsGrid'));
};

window._equipAvatar = async (id) => {
  const r = await equipAvatar(id);
  if (r.error) return showToast(r.error, 'error');
  showToast('الأفاتار اتفعل', 'info');
  renderAvatarsGrid(document.getElementById('avatarsGrid'));
};

window.NFAvatars = { AVATAR_CATALOG, getCurrentAvatar, getOwnedAvatars, buyAvatar, equipAvatar, renderAvatarsGrid };
