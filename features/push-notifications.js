/* ═══════════════════════════════════════════════════════════════════
   FEATURE 14: NOTIFICATIONS OUTSIDE THE PAGE

   What this file can and cannot do, honestly:

   * IN-SITE (works today): every notification record written through
     assets/ui/pt-notify-core.js is shown by notifications.js as a toast and,
     if the player allowed browser notifications, as a system notification —
     but only while a tab of the site is open, because it is the page that
     shows it.

   * BACKGROUND PUSH (does not work today, and cannot from GitHub Pages
     alone): a closed tab can only be woken by a push service, which needs
       (1) a VAPID key pair, public half configured here,
       (2) a PushSubscription stored per player,
       (3) something that sends to that subscription with the private half.
     The service worker already has the `push` and `notificationclick`
     handlers (service-worker.js), and this file already subscribes and
     stores the subscription — but there is no key configured and no sender,
     because GitHub Pages serves static files only. Add the public key at
     site_config/vapid_public_key (or localStorage 'vapid_key') and a sender
     holding the private key (a Cloud Function or a Cloudflare Worker), and
     this path starts delivering. Until then nothing here claims to.

   Node: user_notifications/{user}/{id} = the one record shape, see
   assets/ui/pt-notify-core.js. This file never writes its own shape and
   never marks a record read.
   ═══════════════════════════════════════════════════════════════════ */

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, get, set, onValue } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
import './../assets/ui/pt-notify-core.js';

const FB = { apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo", authDomain: "quiz-hub-app-f4cd0.firebaseapp.com", databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com", projectId: "quiz-hub-app-f4cd0", storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app", messagingSenderId: "282772179392", appId: "1:282772179392:web:64646d757592b29ff3a025" };
const db = getDatabase(getApps().length ? getApps()[0] : initializeApp(FB));
const CU = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase();

/* the public half of the push key pair; empty until someone configures it */
async function vapidPublicKey() {
  const local = (localStorage.getItem('vapid_key') || '').trim();
  if (local) return local;
  try {
    const snap = await get(ref(db, 'site_config/vapid_public_key'));
    return snap.exists() ? String(snap.val() || '').trim() : '';
  } catch (e) { return ''; }
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export async function requestPermission() {
  if (!('Notification' in window)) return { error: 'المتصفح مش بيدعم الإشعارات' };
  if (Notification.permission === 'denied') return { error: 'الإشعارات مرفوضة من إعدادات المتصفح' };

  let permission = Notification.permission;
  if (permission !== 'granted') permission = await Notification.requestPermission();
  if (permission !== 'granted') return { error: 'المستخدم رفض الإشعارات' };

  let sw = null;
  if ('serviceWorker' in navigator) {
    try { sw = await navigator.serviceWorker.register('./service-worker.js'); localStorage.setItem('sw_registered', 'true'); }
    catch (e) { console.warn('[push] service worker registration failed', e); }
  }
  localStorage.setItem('push_permission', 'granted');

  /* background push only if a key exists AND the browser can subscribe */
  const background = await subscribeToPush(sw);
  return { granted: true, background: background.ok, backgroundReason: background.reason };
}

/* stores this browser's subscription for the signed-in player. Returns
   {ok:false, reason} instead of pretending when it cannot. */
async function subscribeToPush(sw) {
  if (!sw || !sw.pushManager) return { ok: false, reason: 'no-push-manager' };
  const key = await vapidPublicKey();
  if (!key) return { ok: false, reason: 'no-vapid-key' };
  if (!CU) return { ok: false, reason: 'no-user' };
  try {
    const existing = await sw.pushManager.getSubscription();
    const sub = existing || await sw.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(key)
    });
    await set(ref(db, 'push_subscriptions/' + CU), Object.assign(sub.toJSON(), { user: CU, at: Date.now() }));
    return { ok: true };
  } catch (e) {
    console.warn('[push] subscribe failed', e);
    return { ok: false, reason: String(e && e.message || e) };
  }
}

export function getPermissionStatus() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission; // 'granted' | 'denied' | 'default'
}

/* the staff path (admin/owner panels): one record per player, same shape as
   every other notification, with the staff member as the actor */
export async function sendPushNotification(targetUser, title, body, link) {
  if (!window.PTNotify) return { ok: false, skipped: 'no-core' };
  return window.PTNotify.send({
    to: targetUser, kind: 'staff_announcement', title: title, body: body || '',
    link: link || 'notifications.html', actor: CU
  });
}

/* shows what arrives while the page is open. It never marks anything read:
   seeing a toast is not reading the record. */
export function initPushListener() {
  if (!CU || !window.PTNotify) return;
  const seen = new Set();
  onValue(ref(db, `user_notifications/${CU}`), snap => {
    const data = snap.val() || {};
    Object.entries(data).forEach(([id, n]) => {
      if (!n || n.read) return;
      if (seen.has(id)) return;
      seen.add(id);
      const title = n.title || 'Plot Twist';
      const body = n.body || n.message || '';
      if (Notification.permission === 'granted') {
        try { new Notification(title, { body, icon: 'pic/Logo.png', badge: 'pic/Logo.png', tag: id }); }
        catch (e) { console.warn('[push] system notification failed', e); }
      }
      showPushToast(title, body, n.link || '');
    });
  });
}

function showPushToast(title, body, link) {
  const c = document.getElementById('nf-toast-container') || (() => {
    const cc = document.createElement('div');
    cc.id = 'nf-toast-container'; cc.className = 'nf-toast-container';
    document.body.appendChild(cc); return cc;
  })();
  const t = document.createElement('div');
  t.className = 'nf-toast gold';
  if (link) t.style.cursor = 'pointer';
  t.innerHTML = `<div style="font-weight:900;">${title || ''}</div>` +
    (body ? `<div style="font-size:13px; margin-top:4px;">${body}</div>` : '');
  if (link) t.onclick = () => { window.location.href = link; };
  c.appendChild(t);
  setTimeout(() => t.remove(), 6000);
}

export function renderPushPermissionBox(container) {
  if (!container) return;
  const status = getPermissionStatus();
  const note = 'التنبيهات بتظهر وأنت فاتح الموقع. الإشعارات وأنت بره الموقع محتاجة مفتاح VAPID وسيرفر يبعت، وده لسه مش متظبط.';
  if (status === 'granted') {
    container.innerHTML = `<div class="push-permission-box">
      <h4>الإشعارات مفعلة</h4>
      <p>هتشوف تنبيهات الموقع على المتصفح وهو مفتوح.</p>
      <p style="opacity:.75">${note}</p>
    </div>`;
    return;
  }
  if (status === 'denied') {
    container.innerHTML = `<div class="push-permission-box">
      <h4>الإشعارات مرفوضة</h4>
      <p>افتح إعدادات المتصفح وسمح بالإشعارات للموقع.</p>
    </div>`;
    return;
  }
  container.innerHTML = `<div class="push-permission-box">
    <h4>فعّل الإشعارات</h4>
    <p>عشان توصلك التنبيهات على المتصفح.</p>
    <button class="push-enable-btn" onclick="window._enablePush()">فعّل الآن</button>
    <p style="opacity:.75">${note}</p>
  </div>`;
}

window._enablePush = async () => {
  const r = await requestPermission();
  if (r.error) return showToast(r.error, 'error');
  showToast('الإشعارات مفعلة!', 'success');
  initPushListener();
  renderPushPermissionBox(document.getElementById('push-permission-container'));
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

window.NFPush = { requestPermission, getPermissionStatus, sendPushNotification, initPushListener, renderPushPermissionBox };
/* notifications.js loads after this file on the pages that load both and owns the
   NFPush name; it asks this object so the honest answer wins either way */
window.__NFPushFeature = { requestPermission, getPermissionStatus, sendPushNotification, initPushListener, renderPushPermissionBox };
