/* ═══════════════════════════════════════════════════════════════════
   QUIZ HUB — UNIFIED NOTIFICATIONS ENGINE (v3)
   The ONLY file responsible for all notifications site-wide.
   ═══════════════════════════════════════════════════════════════════ */

import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue, get, set, remove, update, push, onDisconnect } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const FB = { apiKey: "AIzaSyBmyW4tZGJfcHJ4jKSD3_6hebZK58Y3jXo", authDomain: "quiz-hub-app-f4cd0.firebaseapp.com", databaseURL: "https://quiz-hub-app-f4cd0-default-rtdb.firebaseio.com", projectId: "quiz-hub-app-f4cd0", storageBucket: "quiz-hub-app-f4cd0.firebasestorage.app", messagingSenderId: "282772179392", appId: "1:282772179392:web:64646d757592b29ff3a025" };
const app = getApps().length ? getApp() : initializeApp(FB);
const db = getDatabase(app);

window.db = db; window.ref = ref; window.get = get; window.set = set;
window.remove = remove; window.update = update; window.push = push;

const CU = (localStorage.getItem('loggedInUser') || '').trim().toLowerCase();
const TITLE_ORIGINAL = document.title;
let unreadCount = 0;

/* ─── READ STATE: one definition, one source ───
   users_data/<user>/readState/notifications holds the last time the player
   opened the notification centre. Unread = anything with a newer timestamp,
   and with no marker at all everything is unread. Markers are never seeded,
   and nothing is ever marked read here: seeing a toast is not reading it. */
const READ_STATE_KEY = 'users_data/' + CU + '/readState/notifications';
let readMarker = null;
const unreadSources = { notifs: {}, requests: {}, messages: {}, warning: null };
const notifTime = (n) => Number(n && n.time) || 0;
function countUnread() {
  const after = (t) => (Number(t) || 0) > (readMarker || 0);
  let n = 0;
  Object.values(unreadSources.notifs).forEach((x) => { if (after(notifTime(x))) n++; });
  Object.values(unreadSources.requests).forEach((x) => { if (after(notifTime(x))) n++; });
  Object.values(unreadSources.messages).forEach((x) => { if (after(notifTime(x))) n++; });
  if (unreadSources.warning && after(notifTime(unreadSources.warning))) n++;
  return n;
}
function refreshUnread() { unreadCount = countUnread(); updateTabTitle(); }
if (CU && CU !== 'unknown' && CU !== 'زائر') {
  get(ref(db, READ_STATE_KEY)).then((snap) => {
    readMarker = Number(snap.val()) || null;
    refreshUnread();
  }).catch(() => {});
}

/* ─── 1. TOAST SYSTEM ─── */
function ensureToastContainer() {
  let c = document.getElementById('nf-toast-container');
  if (!c) {
    c = document.createElement('div');
    c.id = 'nf-toast-container';
    c.style.cssText = 'position:fixed;top:20px;right:20px;z-index:999999;display:flex;flex-direction:column;gap:10px;pointer-events:none;direction:rtl;max-width:calc(100vw - 40px);';
    document.body.appendChild(c);
  }
  return c;
}

export function showToast(title, message = '', type = 'info', duration = 4500) {
  const c = ensureToastContainer();
  const colors = { success: '#10b981', error: '#ef4444', info: '#00bcd4', warning: '#ff9800', gold: '#ffd700' };
  const borderColor = colors[type] || colors.info;

  const t = document.createElement('div');
  t.style.cssText = `background:#111; border-right:5px solid ${borderColor}; color:#fff; padding:14px 20px; border-radius:10px; box-shadow:0 8px 30px rgba(0,0,0,0.5); font-family:Cairo,sans-serif; min-width:250px; max-width:400px; pointer-events:auto; display:flex; flex-direction:column; gap:5px; animation:nfToastIn 0.3s ease-out;`;
  t.innerHTML = message
    ? `<div style="font-weight:900; font-size:14px; color:${borderColor};">${title}</div><div style="font-size:13px; line-height:1.4; color:#ddd;">${message}</div>`
    : `<div style="font-weight:bold; font-size:14px;">${title}</div>`;
  
  if (!document.getElementById('nf-toast-style')) {
    const s = document.createElement('style');
    s.id = 'nf-toast-style';
    s.textContent = `@keyframes nfToastIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }`;
    document.head.appendChild(s);
  }

  c.appendChild(t);
  setTimeout(() => {
    t.style.transition = '0.3s'; t.style.opacity = '0'; t.style.transform = 'translateX(100%)';
    setTimeout(() => t.remove(), 300);
  }, duration);
}
window.showToast = showToast;

/* ─── 2. PUSH NOTIFICATION TO A USER ─── */
export async function triggerNotification(targetUser, title, message, type = 'info', isGlobal = false) {
  if (!targetUser && !isGlobal) return;
  const payload = { title, message, type, time: Date.now(), read: false };
  try {
    if (isGlobal) await push(ref(db, 'global_notifications'), payload);
    else await push(ref(db, `user_notifications/${targetUser.toLowerCase()}`), payload);
  } catch (e) { console.warn('[notify] push failed', e); }
}
window.triggerNotification = triggerNotification;

/* ─── 3. BROWSER PUSH PERMISSION ─── */
export async function requestPushPermission() {
  if (!('Notification' in window)) return { error: 'Browser does not support notifications' };
  if (Notification.permission === 'granted') return { granted: true };
  if (Notification.permission === 'denied') return { error: 'Notifications are blocked in browser settings' };
  const permission = await Notification.requestPermission();
  if (permission === 'granted') {
    if ('serviceWorker' in navigator) {
      try { await navigator.serviceWorker.register('/service-worker.js'); } catch(e) {}
    }
    localStorage.setItem('push_permission', 'granted');
    return { granted: true };
  }
  return { error: 'User declined notifications' };
}
window.requestPushPermission = requestPushPermission;

export function getPushPermission() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}
window.getPushPermission = getPushPermission;

export function renderPushPermissionBox(container) {
  if (!container) return;
  const status = getPushPermission();
  if (status === 'granted') {
    container.innerHTML = `<div style="background:rgba(16,185,129,0.1);border:2px solid #10b981;border-radius:14px;padding:20px;text-align:center;"><h4 style="color:#10b981;margin-bottom:8px;"> Notifications enabled</h4><p style="color:#aaa;font-size:13px;">You'll receive all new notifications in the browser</p></div>`;
    return;
  }
  if (status === 'denied') {
    container.innerHTML = `<div style="background:rgba(239,68,68,0.1);border:2px solid #ef4444;border-radius:14px;padding:20px;text-align:center;"><h4 style="color:#ef4444;margin-bottom:8px;"> Notifications blocked</h4><p style="color:#aaa;font-size:13px;">Enable them from browser settings</p></div>`;
    return;
  }
  container.innerHTML = `<div style="background:rgba(168,85,247,0.1);border:2px solid #a855f7;border-radius:14px;padding:20px;text-align:center;"><h4 style="color:#a855f7;margin-bottom:10px;"> Enable Notifications</h4><p style="color:#aaa;font-size:13px;margin-bottom:14px;">Get badges and challenges in real time</p><button onclick="window._enablePush()" style="padding:12px 24px;background:#a855f7;color:#fff;border:none;border-radius:8px;font-family:Cairo;font-weight:900;cursor:pointer;"> Enable Now</button></div>`;
}
window.renderPushPermissionBox = renderPushPermissionBox;

window._enablePush = async () => {
  const r = await requestPushPermission();
  if (r.error) return showToast('', r.error, 'error');
  showToast('', 'Notifications enabled!', 'success');
  const box = document.getElementById('push-permission-container');
  if (box) renderPushPermissionBox(box);
};

/* ─── 4. TAB TITLE UNREAD BADGE ─── */
function updateTabTitle() {
  document.title = unreadCount > 0 ? `(${unreadCount})  ${TITLE_ORIGINAL}` : TITLE_ORIGINAL;
}
/* a focus is not a read: the count comes from the marker, never from the tab */

/* ─── 5. LISTEN TO USER NOTIFICATIONS ─── */
function listenUserNotifications() {
  if (!CU || CU === 'unknown' || CU === 'زائر') return;
  
  let seen = null;
  onValue(ref(db, `user_notifications/${CU}`), (snap) => {
    const data = snap.val() || {};
    unreadSources.notifs = data;

    const unread = Object.entries(data).filter(([, n]) => notifTime(n) > (readMarker || 0));
    if (seen === null) {
      seen = new Set(Object.keys(data));
      const latest = unread[unread.length - 1];
      if (latest) showToast(latest[1].title || ' New notification', latest[1].message || '', latest[1].type || 'info');
    } else {
      unread.forEach(([id, n]) => {
        if (seen.has(id)) return;
        seen.add(id);
        showToast(n.title || '', n.message || '', n.type || 'info');
        if (Notification.permission === 'granted') {
          try {
            new Notification(n.title || 'Plot Twist', { body: n.message || '', icon: '/pic/Logo.png', badge: '/pic/Logo.png', tag: id });
          } catch(e) {}
        }
      });
    }
    refreshUnread();
  });

  let isGlobalFirst = true;
  onValue(ref(db, 'global_notifications'), (snap) => {
    if (isGlobalFirst) { isGlobalFirst = false; return; }
    const data = snap.val() || {};
    const keys = Object.keys(data);
    const latestId = keys[keys.length - 1];
    if (latestId) {
      const n = data[latestId];
      showToast(` ${n.title || ''}`, n.message || '', n.type || 'warning');
    }
  });
}

/* ─── 6. CHALLENGE POPUP ─── */
function listenChallenges() {
  if (!CU) return;
  let popup = document.getElementById('challengePopup');
  if (!popup) {
    popup = document.createElement('div');
    popup.id = 'challengePopup';
    popup.style.cssText = `display:none; position:fixed; top:20px; left:50%; transform:translateX(-50%); background:#111; border:2px solid #ff0000; border-radius:15px; padding:20px; z-index:9999999; text-align:center; color:#fff; font-family:'Cairo',sans-serif; box-shadow:0 0 30px rgba(255,0,0,0.5); width:90%; max-width:350px; direction:rtl;`;
    document.body.appendChild(popup);
  }

  onValue(ref(db, 'challenges'), (snapshot) => {
    const all = snapshot.val() || {};
    let mine = null, myKey = null;
    for (const userKey in all) {
      if (userKey.toLowerCase() === CU) {
        const uc = all[userKey];
        for (const key in uc) {
          if (uc[key].status === 'pending' && uc[key].roomCode) {
            mine = uc[key]; myKey = key; break;
          }
        }
        if (mine) break;
      }
    }
    if (!mine) { popup.style.display = 'none'; return; }
    const EN = localStorage.getItem('lang') === 'en';
    const quizName = mine.quiz || '';
    popup.style.display = 'block';
    popup.innerHTML = `
      <h3 style="color:#ff0000; margin-bottom:10px;">${EN ? ' New Challenge!' : ' تحدي جديد!'}</h3>
      <p style="margin-bottom:15px; font-size:15px;">
        <b style="color:#ffd700;">${escapeHtml(mine.challenger)}</b> ${EN ? 'challenges you in:' : 'تحداك في:'}
        <br><b style="color:#00bcd4; font-size:17px;">${EN ? quizName.toUpperCase() : escapeHtml(quizName)}</b>
      </p>
      <div style="display:flex; gap:8px; justify-content:center;">
        <button onclick="window._acceptChallenge('${escapeHtml(mine.challenger)}','${escapeHtml(mine.quiz)}','${myKey}','${mine.roomCode}','${escapeHtml(mine.communityId || '')}')" style="background:#10b981; color:#fff; border:none; padding:10px 18px; border-radius:8px; cursor:pointer; font-family:'Cairo'; font-weight:bold; font-size:13px;">${EN ? 'Accept ' : 'اقبل '}</button>
        <button onclick="window._rejectChallenge('${myKey}','${mine.roomCode}')" style="background:#ef4444; color:#fff; border:none; padding:10px 18px; border-radius:8px; cursor:pointer; font-family:'Cairo'; font-weight:bold; font-size:13px;">${EN ? 'Reject ' : 'ارفض '}</button>
      </div>`;
  });
}

/* خريطة كل كويزات الموقع: quizKey → اسم الملف (بيستخدمها القبول عشان يعرف يوديك فين) */
const QUIZ_FILE_MAP = {
  ahmedwaahmed:'Ahmed Wa Ahmed Quiz', akhyfok:'Akhy Fok El Shagara Quiz', annabelle:'Annabelle Quiz',
  avatar:'Avatar Quiz', avengers:'Avengers Quiz', bahebak:'Bahebak Quiz', barshama:'Barshama Quiz',
  beitelruby:'Beit El Ruby Quiz', birdsofprey:'Birds of Prey Quiz', conjuring:'Conjuring Quiz',
  elaref:'El Aref Quiz', eleskandarany:'El Eskandarany Quiz', elharifa:'El Harifa Quiz',
  elmamar:'El Mamar Quiz', elmashroax:'El Mashroa X Quiz', elserb:'El Serb Quiz', elshater:'El Shater Quiz',
  fall:'Fall Quiz', fasel:'Fasel Quiz', fnaf:'FNAF Quiz', foolelseen:'Fol El Seen Quiz',
  knivesout:'Knives Out Quiz', mazerunner:'Maze Runner Quiz', meratywzegty:'Meraty W Zegty Quiz',
  meratyx:'Meraty X Quiz', misterx:'Mister X Quiz', nadielregal:'Nadi El Regal Quiz', rambo:'Rambo Quiz',
  restart:'Restart Quiz', rockyelghalaba:'Rocky El Ghalaba Quiz', scream:'Scream Quiz', shako:'Shako Quiz',
  shalaby:'Shalaby Quiz', sikosiko:'Siko Siko Quiz', spiderman:'Spider-Man Quiz', squidgame:'Squid Game Quiz',
  tag:'Tag Quiz', blueelephant:'The Blue Elephant Quiz', thenun:'The Nun Quiz', traintobusan:'Train to Busan Quiz',
  venom:'Venom Quiz', wednesday:'Wednesday Quiz', weshxwesh:'Wesh X Wesh Quiz'
};

window._acceptChallenge = async (challenger, quiz, key, roomCode, communityId) => {
  try {
    const roomSnap = await get(ref(db, 'rooms/' + roomCode));
    if (!roomSnap.exists()) {
      await remove(ref(db, 'challenges/' + CU + '/' + key));
      document.getElementById('challengePopup').style.display = 'none';
      const EN2 = localStorage.getItem('lang') === 'en';
      return showToast('', EN2 ? 'Room was closed' : 'الغرفة اتقفلت', 'error');
    }
    localStorage.setItem('activeRoomCode', roomCode);
    await update(ref(db, 'rooms/' + roomCode), { status: 'playing', player2_name: CU });
    await remove(ref(db, 'challenges/' + CU + '/' + key));
    document.getElementById('challengePopup').style.display = 'none';
    if (communityId) {
      /* the community quiz player is gone tonight: send the player to the room
         itself (the room code is already in activeRoomCode) instead of a 404 */
      window.location.href = 'rooms.html';
    } else {
      const file = QUIZ_FILE_MAP[(quiz || '').toLowerCase()] || QUIZ_FILE_MAP[quiz] || quiz;
      window.location.href = `${file}.html?room=${roomCode}&role=player2`;
    }
  } catch(e) { showToast('', 'Failed to accept challenge', 'error'); }
};

window._rejectChallenge = async (key, roomCode) => {
  try {
    await remove(ref(db, 'challenges/' + CU + '/' + key));
    if (roomCode) await remove(ref(db, 'rooms/' + roomCode));
    document.getElementById('challengePopup').style.display = 'none';
    showToast('', 'Challenge rejected', 'info');
  } catch(e) {}
};

/* ─── 7. BAN / KICK LISTENERS ─── */
function listenBanKick() {
  if (!CU) return;
  onValue(ref(db, 'banned_users/' + CU), (snap) => {
    if (snap.exists()) {
      showToast('', 'You have been banned — redirecting...', 'error', 1500);
      setTimeout(() => window.location.replace('banned.html'), 1200);
    }
  });
  onValue(ref(db, 'kick_signals/' + CU), (snap) => {
    if (snap.exists()) {
      set(ref(db, 'kick_signals/' + CU), null);
      showToast('', 'You were kicked from the site!', 'error', 1500);
      setTimeout(() => window.location.replace('banned.html'), 1200);
    }
  });
}

/* ─── 8. OLD MESSAGES / REQUESTS / WARNINGS ─── */
function listenOldNotifications() {
  if (!CU) return;

  let lastMsgCount = -1;
  onValue(ref(db, 'messages/' + CU), (snap) => {
    unreadSources.messages = snap.val() || {};
    const count = Object.keys(unreadSources.messages).length;
    if (lastMsgCount !== -1 && count > lastMsgCount) {
      showToast('', 'New message in your inbox', 'info');
    }
    lastMsgCount = count;
    refreshUnread();
  });

  let lastReqCount = -1;
  onValue(ref(db, 'friend_requests/' + CU), (snap) => {
    unreadSources.requests = snap.val() || {};
    const count = Object.keys(unreadSources.requests).length;
    if (lastReqCount !== -1 && count > lastReqCount) {
      showToast('', 'New friend request', 'warning');
    }
    lastReqCount = count;
    refreshUnread();
  });

  let lastWarnText = '';
  onValue(ref(db, 'warnings/' + CU), (snap) => {
    unreadSources.warning = snap.exists() ? snap.val() : null;
    if (snap.exists() && snap.val().text !== lastWarnText) {
      lastWarnText = snap.val().text;
      showToast('', lastWarnText, 'error');
    }
    refreshUnread();
  });
}

/* ─── 9. UTILS ─── */
function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

/* ─── 10. LEGACY COMPAT EXPORT ─── */
window.NFPush = {
  requestPermission: requestPushPermission,
  getPermissionStatus: getPushPermission,
  sendPushNotification: triggerNotification,
  renderPushPermissionBox: renderPushPermissionBox
};

/* ═══════════════════════════════════════════════════════════════════
   ─── 0. PRESENCE — أي حد فاتح الموقع يظهر online، أول ما يقفل يبقى offline
   الملف ده بيتحمّل في كل صفحات الموقع — فالـ presence شغال في كل حتة.
   ═══════════════════════════════════════════════════════════════════ */
function setupPresence() {
  if (!CU || CU === 'unknown' || CU === 'زائر') return;
  const myRef = ref(db, 'presence/' + CU);
  const goOnline = () => { try { set(myRef, { status: 'online', last_seen: Date.now() }); } catch (e) { } };
  const goOffline = () => { try { set(myRef, { status: 'offline', last_seen: Date.now() }); } catch (e) { } };

  goOnline();
  //  لو قفل التاب/المتصفح أو قعد الاتصال — السيرفر نفسه يكتب offline
  try {
    const disc = onDisconnect(myRef);
    disc.set({ status: 'offline', last_seen: Date.now() });
    window.addEventListener('load', () => { try { disc.cancel(); } catch (e) { } }); // رجعنا أونلاين — نلغي الـ offline المعلّق
  } catch (e) { console.warn('[presence] onDisconnect failed', e); }

  //  نبضة كل دقيقة عشان الـ last_seen يفضل محدّث (وبيصلح الستاتس لو الاتصال قعد ورجع)
  setInterval(() => { if (!document.hidden) goOnline(); }, 60000);

  //  لما التاب يرجع visible أو الصفحة تتركّز — online تاني
  document.addEventListener('visibilitychange', () => { if (!document.hidden) goOnline(); });
  window.addEventListener('focus', goOnline);

  //  احتياط: أول ما الصفحة تتركّز في الخلفية أو تتقفل — حاول تكتب offline فورًا
  window.addEventListener('pagehide', goOffline);
}

/* ─── 11. INIT ─── */
if (!window.__nfNotifSetup) {
  window.__nfNotifSetup = true;
  window.addEventListener('load', () => {
    setTimeout(() => {
      listenBanKick();
      if (CU && CU !== 'unknown' && CU !== 'زائر') {
        setupPresence();
        listenOldNotifications();
        listenUserNotifications();
        listenChallenges();
      }
    }, 800);
  });
}

console.log('[notifications]  Unified engine loaded v3');
