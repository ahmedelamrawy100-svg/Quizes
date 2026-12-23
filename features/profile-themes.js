/* ═══════════════════════════════════════════════════════════════════
   FEATURE 7: PROFILE THEMES (ثيمات البروفايل)
   Node: purchased_themes/{userId}/{themeId} = true
         users_data/{userId}/activeTheme = themeId
   ═══════════════════════════════════════════════════════════════════ */

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, get, set, update, onValue } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const FB = { apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo", authDomain: "quiz-hub-app-f4cd0.firebaseapp.com", databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com", projectId: "quiz-hub-app-f4cd0", storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app", messagingSenderId: "282772179392", appId: "1:282772179392:web:64646d757592b29ff3a025" };
const db = getDatabase(getApps().length ? getApps()[0] : initializeApp(FB));
const CU = (localStorage.getItem('loggedInUser') || '').toLowerCase();

// كتالوج الثيمات
export const PROFILE_THEMES = [
  { id: 'default',   name: 'افتراضي',  icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="12" r="5.6" fill="#F5F6FA" stroke="none"/></svg>', price: 0,    colors: ['#ff0000', '#111'] },
  { id: 'neon',      name: 'نيون',     icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M6.4 3.4h11.2l3.4 5.4L12 21 3 8.8z"/><path d="M3 8.8h18"/><path d="m9.2 3.4-2.4 5.4L12 21"/><path d="m14.8 3.4 2.4 5.4L12 21"/></svg>', price: 500,  colors: ['#00ffff', '#0a0a2e'] },
  { id: 'gold',      name: 'ذهبي',     icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M4 17.5h16"/><path d="M5.2 17.5 3.4 7.6l4.9 3.5L12 5.4l3.7 5.7 4.9-3.5-1.8 9.9"/></svg>', price: 1000, colors: ['#ffd700', '#1a1a00'] },
  { id: 'ocean',     name: 'محيط',     icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M2.4 8.2c2-1.9 4-1.9 6 0s4 1.9 6 0 4-1.9 6 0"/><path d="M2.4 14c2-1.9 4-1.9 6 0s4 1.9 6 0 4-1.9 6 0"/><path d="M2.4 19.8c2-1.9 4-1.9 6 0s4 1.9 6 0 4-1.9 6 0"/></svg>', price: 800,  colors: ['#0088cc', '#001a2e'] },
  { id: 'forest',    name: 'غابة',     icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 2.8 6.6 10h3.2L5.4 16.4h13.2L14.2 10h3.2z"/><path d="M12 16.4v4.8"/></svg>', price: 800,  colors: ['#10b981', '#0a1a10'] },
  { id: 'sunset',    name: 'غروب',     icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.4v2.6"/><path d="M12 19v2.6"/><path d="m4.9 4.9 1.9 1.9"/><path d="m17.2 17.2 1.9 1.9"/><path d="M2.4 12h2.6"/><path d="M19 12h2.6"/><path d="m6.8 17.2-1.9 1.9"/><path d="m19.1 4.9-1.9 1.9"/></svg>', price: 1200, colors: ['#ec4899', '#2e001a'] },
  { id: 'blood',     name: 'دم',       icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M12 3.2c3.4 4.2 5.6 7 5.6 9.8a5.6 5.6 0 0 1-11.2 0c0-2.8 2.2-5.6 5.6-9.8z"/></svg>', price: 1500, colors: ['#ef4444', '#1a0000'] },
  { id: 'galaxy',    name: 'مجرة',     icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M11 3.2a.9.9 0 0 1 1.7 0l1 4.4a2 2 0 0 0 1.5 1.5l4.4 1a.9.9 0 0 1 0 1.7l-4.4 1a2 2 0 0 0-1.5 1.5l-1 4.4a.9.9 0 0 1-1.7 0l-1-4.4a2 2 0 0 0-1.5-1.5l-4.4-1a.9.9 0 0 1 0-1.7l4.4-1a2 2 0 0 0 1.5-1.5z"/><path d="M18.6 3v3.2"/><path d="M20.2 4.6h-3.2"/></svg>', price: 2000, colors: ['#a855f7', '#1a002e'] },
  { id: 'legendary', name: 'أسطوري',   icon: '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M6.4 3.4h11.2l3.4 5.4L12 21 3 8.8z"/><path d="M3 8.8h18"/><path d="m9.2 3.4-2.4 5.4L12 21"/><path d="m14.8 3.4 2.4 5.4L12 21"/></svg>', price: 5000, colors: ['#ffd700', '#a855f7'] },
];

let ownedCache = {};
let activeThemeId = 'default';

export function initThemes() {
  if (!CU) return;
  onValue(ref(db, `purchased_themes/${CU}`), snap => {
    ownedCache = snap.val() || {};
    ownedCache['default'] = true;
  });
  onValue(ref(db, `users_data/${CU}/activeTheme`), snap => {
    activeThemeId = snap.val() || 'default';
    applyTheme(activeThemeId);
  });
}

export function applyTheme(themeId) {
  const theme = PROFILE_THEMES.find(t => t.id === themeId) || PROFILE_THEMES[0];
  document.documentElement.style.setProperty('--accent', theme.colors[0]);
  document.documentElement.style.setProperty('--primary', theme.colors[0]);
}

export async function buyTheme(themeId) {
  const theme = PROFILE_THEMES.find(t => t.id === themeId);
  if (!theme) return { error: 'الثيم مش موجود' };
  if (ownedCache[themeId]) return { error: 'الثيم عندك بالفعل' };

  const rank = window.PTPricing ? await window.PTPricing.load({ get, ref, db }, CU) : null;
  const price = window.PTPricing ? window.PTPricing.price(theme.price, rank && rank.value) : theme.price;

  const coinsSnap = await get(ref(db, `users_data/${CU}/coins`));
  const coins = coinsSnap.val() || 0;
  if (coins < price) return { error: `محتاج ${price} كوينز (عندك ${coins})` };

  await update(ref(db, `users_data/${CU}`), { coins: coins - price });
  await set(ref(db, `purchased_themes/${CU}/${themeId}`), { boughtAt: Date.now(), price: price });
  return { success: true };
}

export async function activateTheme(themeId) {
  if (!ownedCache[themeId] && themeId !== 'default') {
    return { error: 'لازم تشتري الثيم الأول' };
  }
  await set(ref(db, `users_data/${CU}/activeTheme`), themeId);
  activeThemeId = themeId;
  applyTheme(themeId);
  return { success: true };
}

export function renderThemesGrid(container) {
  if (!CU) { container.innerHTML = '<p style="text-align:center;padding:20px;color:#aaa;">سجل دخول الأول</p>'; return; }
  container.innerHTML = PROFILE_THEMES.map(theme => {
    const owned = !!ownedCache[theme.id];
    const active = activeThemeId === theme.id;
    return `
      <div class="theme-card ${active ? 'active' : ''}" data-theme="${theme.id}">
        ${active ? '<span class="theme-active-badge"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M20 6.5 9.2 17.3 4 12.1"/></svg> نشط</span>' : ''}
        <div class="theme-preview" style="background: linear-gradient(135deg, ${theme.colors[0]}, ${theme.colors[1]});">
          <div style="position:absolute; bottom:8px; right:8px; font-size:24px;">${theme.icon}</div>
        </div>
        <div class="theme-name">${theme.name}</div>
        <div class="theme-price">${owned ? (active ? '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M20 6.5 9.2 17.3 4 12.1"/></svg> نشط' : '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M20 6.5 9.2 17.3 4 12.1"/></svg> مملوك') : `${theme.price} <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="12" cy="12" r="8.6"/><path d="M12 5.6v12.8"/><path d="M15 9.4c0-1.3-1.34-2.1-3-2.1s-3 .8-3 2.1 1.34 1.9 3 2.2 3 .9 3 2.2-1.34 2.1-3 2.1-3-.8-3-2.1"/></svg>`}</div>
        ${!owned ? `<button class="nf-btn nf-btn-primary" style="width:100%; margin-top:8px; font-size:12px;" onclick="window._buyTheme('${theme.id}', this)"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M2.6 3.4h2.2l2.6 11.2h11"/><path d="M6.6 6.6h15l-1.8 6.2a2 2 0 0 1-1.9 1.4H8.4"/><circle cx="9.6" cy="19.6" r="1.6"/><circle cx="17.6" cy="19.6" r="1.6"/></svg> شراء</button>` : 
          (!active ? `<button class="nf-btn nf-btn-success" style="width:100%; margin-top:8px; font-size:12px;" onclick="window._activateTheme('${theme.id}')"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M20 6.5 9.2 17.3 4 12.1"/></svg> استخدم</button>` : '')}
      </div>
    `;
  }).join('');
}

window._buyTheme = async (themeId, btn) => {
  btn.disabled = true;
  btn.textContent = '...';
  const r = await buyTheme(themeId);
  if (r.error) { btn.disabled = false; btn.textContent = 'شراء'; return showToast(r.error, 'error'); }
  showToast('اشتريت الثيم!', 'gold');
  renderThemesGrid(document.getElementById('themes-grid'));
};

window._activateTheme = async (themeId) => {
  const r = await activateTheme(themeId);
  if (r.error) return showToast(r.error, 'error');
  showToast('الثيم اتنشط', 'info');
  renderThemesGrid(document.getElementById('themes-grid'));
};

function showToast(msg, type = 'success') {
  const c = document.getElementById('nf-toast-container') || (() => {
    const cc = document.createElement('div');
    cc.id = 'nf-toast-container'; cc.className = 'nf-toast-container';
    document.body.appendChild(cc); return cc;
  })();
  const t = document.createElement('div');
  t.className = 'nf-toast ' + (type !== 'success' ? type : '');
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

window.NFThemes = { initThemes, buyTheme, activateTheme, renderThemesGrid, PROFILE_THEMES };
