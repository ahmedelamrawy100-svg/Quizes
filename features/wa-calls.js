/* ═══════════════════════════════════════════════════════════════════
   WA-CALLS — مكالمات صوتية حية WebRTC + Firebase Signaling
   شات خاص 1:1 + مكالمات جماعية (Mesh) + تسجيل الصوت + سجل الأونر
   بيتحمل في أي صفحة الرنين والإشعار بيظهروا في أي مكان بالموقع
   ═══════════════════════════════════════════════════════════════════
   الاستخدام: window.WACalls.start(username) / WACalls.startGroup(gid)
   سجل الأونر: owner_call_logs + owner_call_recordings
   ═══════════════════════════════════════════════════════════════════ */

import { db, ref, get, set, update, remove, push, onValue } from './firebase-shared.js';

const me = (localStorage.getItem('loggedInUser') || '').trim();
const ME = me.toLowerCase();
const h = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const now = () => Date.now();
const EN = () => localStorage.getItem('lang') === 'en';
const t = (k) => ({
  ar: {
    calling: 'جاري الاتصال...', incoming: 'مكالمة واردة', connecting: 'جاري التوصيل...',
    declined: 'رُفضت', missed: 'فاتت', ended: 'انتهت', inCall: 'مكالمة جارية',
    mute: 'كتم', unmute: 'إلغاء الكتم', speaker: 'مكبر الصوت', end: 'إنهاء',
    accept: 'رد', decline: 'رفض', micDenied: 'مفيش صلاحية مايك — افتح الإعدادات واسمح بالمايكروفون',
    callBusy: 'في مكالمة شغالة دلوقتي', groupCall: 'مكالمة جماعية', joining: 'جاري الانضمام...',
    recOn: 'تسجيل', offline: 'العضو غير متصل — هيبان ليه الرنين لما يفتح',
    connFailed: 'فشل الاتصال — جرب تاني', participants: 'المشاركين'
  },
  en: {
    calling: 'Calling...', incoming: 'Incoming call', connecting: 'Connecting...',
    declined: 'Declined', missed: 'Missed', ended: 'Ended', inCall: 'In call',
    mute: 'Mute', unmute: 'Unmute', speaker: 'Speaker', end: 'End',
    accept: 'Accept', decline: 'Decline', micDenied: 'No microphone permission — allow mic in settings',
    callBusy: 'A call is already active', groupCall: 'Group call', joining: 'Joining...',
    recOn: 'Rec', offline: 'User is offline — they will see the ring when they open',
    connFailed: 'Connection failed — try again', participants: 'Participants'
  }
})[EN() ? 'en' : 'ar'][k] || k;

const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };
const MAX_REC_BYTES = 7 * 1024 * 1024;   // حد التسجيل للقاعدة
const MAX_VOICE_SEC = 60;                 // سقف المكالمة قبل التسجيل؟ لا — سقف طول التسجيل التقريبي

/* ─────────── الحالة ─────────── */
const state = {
  role: null,             // 'caller' | 'callee'
  peer: null, peerName: null,
  group: null,            // gid لو جماعية
  callId: null,
  status: 'idle',         // idle | ringing | active | ended
  startedAt: 0,
  pcs: {},                // group: userLower pc
  remoteAudios: {},       // user audio element
  localStream: null,
  recorder: null, chunks: [], mixedDest: null, audioCtx: null,
  ringInt: null, timeout: null, timer: null,
  offs: {},               // unsubscribe fns
  participants: {},
  recMime: 'audio/webm'   // إضافة القيمة الافتراضية
};

/* ─────────── أصوات ─────────── */
let actx = null;
function beep(freq = 660, dur = 0.09, vol = 0.05) {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime + dur);
  } catch (e) { }
}
function ringLoop() { beep(880, 0.25, 0.06); return setInterval(() => beep(880, 0.25, 0.05), 1200); }

function toast(msg, type = '') {
  let c = document.querySelector('.wa-toasts');
  if (!c) { c = document.createElement('div'); c.className = 'wa-toasts'; document.body.appendChild(c); }
  const el = document.createElement('div');
  el.className = 'wa-toast ' + type;
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = '0.3s'; setTimeout(() => el.remove(), 300); }, 3000);
}

/* ═══════════════════════════════════════════════════════════════════
   الواجهة (Overlay)
   ═══════════════════════════════════════════════════════════════════ */
function avHTML(u) {
  const d = (window.__waUsersData || {})[String(u || '').toLowerCase()];
  if (d && d.profilePic) return `<img src="${h(d.profilePic)}" alt="">`;
  return h(((u || '?')[0] || '?').toUpperCase());
}

function renderOverlay() {
  let ov = document.querySelector('.wa-call-ov');
  if (!state || state.status === 'idle') { if (ov) ov.remove(); return; }
  if (!ov) { ov = document.createElement('div'); ov.className = 'wa-call-ov'; document.body.appendChild(ov); }
  const isGroup = !!state.group;
  const name = isGroup ? `${t('groupCall')}` : (state.role === 'caller' ? state.peerName : state.peerName);
  const sub = state.status === 'ringing'
    ? (state.role === 'caller' ? t('calling') : t('incoming'))
    : state.status === 'connecting' ? t('connecting')
    : state.status === 'active' ? fmtDur((now() - state.startedAt) / 1000)
    : state.status === 'declined' ? t('declined') : t('ended');
  const rec = state.recorder ? `<div style="position:absolute;top:16px;inset-inline-start:18px;font-size:12px;color:#ea4335;font-weight:900">${t('recOn')}</div>` : '';
  const parts = isGroup && state.status === 'active'
    ? `<div style="position:absolute;bottom:120px;font-size:12.5px;color:#9fb3bb">${t('participants')}: ${Object.keys(state.participants).length + 1}</div>` : '';
  ov.innerHTML = `
    ${rec}${parts}
    <div class="wa-call-avatar ${isGroup ? '' : ''}">${isGroup ? '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><circle cx="9" cy="8" r="3.6"/><path d="M2.6 20.4v-1.6A5 5 0 0 1 7.6 13.8h2.8a5 5 0 0 1 5 5v1.6"/><path d="M16.4 4.9a3.4 3.4 0 0 1 0 6.4"/><path d="M17.4 14.2a5 5 0 0 1 4 4.9v1.3"/></svg>' : avHTML(name)}</div>
    <div class="wa-call-name">${h(name)}</div>
    <div class="wa-call-status" id="waCallStatus">${sub}</div>
    <div class="wa-call-actions" id="waCallActions"></div>`;
  ov.classList.add('show');
  const acts = document.getElementById('waCallActions');
  if (state.status === 'ringing' && state.role === 'callee') {
    ov.classList.add('ringing');
    acts.innerHTML = `<button class="wa-call-btn red" data-ca="decline" title="${t('decline')}"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
                      <button class="wa-call-btn green" data-ca="accept" title="${t('accept')}"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M20 6.5 9.2 17.3 4 12.1"/></svg></button>`;
    acts.querySelector('[data-ca="accept"]').onclick = acceptCall;
    acts.querySelector('[data-ca="decline"]').onclick = declineCall;
  } else if (state.status === 'active') {
    ov.classList.remove('ringing');
    acts.innerHTML = `
      <button class="wa-call-btn gray small" data-ca="mute" title="${t('mute')}"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M4 9.6h3.2L12.6 5v14L7.2 14.4H4z"/><path d="m16.6 9.4 4.8 5.2"/><path d="m21.4 9.4-4.8 5.2"/></svg></button>
      <button class="wa-call-btn red" data-ca="end" title="${t('end')}"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M10.6 6.2a2 2 0 0 1 3.2 0l1.4 1.6a2 2 0 0 0 1.6.7l2.2-.2a1.6 1.6 0 0 1 1.6 1.9l-.3 1.6a2 2 0 0 1-2.2 1.6"/><path d="M6.4 6.6a2 2 0 0 0-.6 2.6l1 1.6a2 2 0 0 1-.2 2.3l-1.4 1.5a1.6 1.6 0 0 0 .5 2.4l1.4.8a2 2 0 0 0 2.4-.6"/><path d="m3 3 18 18"/></svg></button>
      <button class="wa-call-btn gray small" data-ca="speaker" title="${t('speaker')}"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M4 9.6h3.2L12.6 5v14L7.2 14.4H4z"/><path d="M16.2 8.6a4.8 4.8 0 0 1 0 6.8"/><path d="M19 6a8.4 8.4 0 0 1 0 12"/></svg></button>`;
    acts.querySelector('[data-ca="mute"]').onclick = toggleMute;
    acts.querySelector('[data-ca="end"]').onclick = endCall;
    acts.querySelector('[data-ca="speaker"]').onclick = toggleSpeaker;
    if (!state.timer) state.timer = setInterval(updateTimer, 1000);
  } else {
    ov.classList.remove('ringing');
    acts.innerHTML = '';
  }
}

function updateTimer() {
  const st = document.getElementById('waCallStatus');
  if (st && state.status === 'active') st.textContent = fmtDur((now() - state.startedAt) / 1000);
}
function fmtDur(sec) { sec = Math.max(0, Math.round(sec)); const m = Math.floor(sec / 60), s = sec % 60; return `${m}:${String(s).padStart(2, '0')}`; }

function toggleMute() {
  if (!state.localStream) return;
  const track = state.localStream.getAudioTracks()[0];
  if (track) track.enabled = !track.enabled;
  const b = document.querySelector('[data-ca="mute"]');
  if (b) b.innerHTML = track.enabled ? '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M4 9.6h3.2L12.6 5v14L7.2 14.4H4z"/><path d="m16.6 9.4 4.8 5.2"/><path d="m21.4 9.4-4.8 5.2"/></svg>' : '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M4 9.6h3.2L12.6 5v14L7.2 14.4H4z"/><path d="M16.2 8.6a4.8 4.8 0 0 1 0 6.8"/><path d="M19 6a8.4 8.4 0 0 1 0 12"/></svg>';
}
function toggleSpeaker() {
  const b = document.querySelector('[data-ca="speaker"]');
  if (!b) return;
  const boost = b.dataset.boost !== '1';
  Object.values(state.remoteAudios).forEach(a => a.volume = boost ? 1 : 0.6);
  b.dataset.boost = boost ? '1' : '0';
  b.innerHTML = boost ? '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M4 9.6h3.2L12.6 5v14L7.2 14.4H4z"/><path d="M16.2 8.6a4.8 4.8 0 0 1 0 6.8"/><path d="M19 6a8.4 8.4 0 0 1 0 12"/></svg>' : '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M4 9.6h3.2L12.6 5v14L7.2 14.4H4z"/><path d="M16.2 8.6a4.8 4.8 0 0 1 0 6.8"/></svg>';
}

/* ═══════════════════════════════════════════════════════════════════
   WebRTC الأساس
   ═══════════════════════════════════════════════════════════════════ */
async function getMic() {
  try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch (e) { toast(t('micDenied'), 'error'); return null; }
}

function newPC(peerUser) {
  const pc = new RTCPeerConnection(ICE);
  state.localStream.getAudioTracks().forEach(tr => pc.addTrack(tr, state.localStream));
  pc.ontrack = (ev) => attachRemote(peerUser, ev.streams[0]);
  pc.onconnectionstatechange = () => {
    if (['failed', 'disconnected', 'closed'].includes(pc.connectionState) && state.status === 'active' && !state.group) {
      // الاتصال وقع
      endCall(true);
    }
  };
  return pc;
}

// تم دمج attachRemoteMix هنا مباشرة بدون الحاجة لـ patch
function attachRemote(peerUser, stream) {
  let a = state.remoteAudios[peerUser];
  if (!a) {
    a = document.createElement('audio');
    a.autoplay = true; a.volume = 0.6;
    document.body.appendChild(a);
    state.remoteAudios[peerUser] = a;
  }
  a.srcObject = stream;
  attachRemoteMix(stream); // نضم الصوت الجديد للتسجيل فوراً
}

/* ── التسجيل (Mix محلي + عن بعد) ── */
function startRecording() {
  try {
    state.audioCtx = state.audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    state.mixedDest = state.audioCtx.createMediaStreamDestination();
    // مايك
    const micSrc = state.audioCtx.createMediaStreamSource(state.localStream);
    micSrc.connect(state.mixedDest);
    // الطرف التاني (كل الريموت في الجماعي)
    Object.entries(state.remoteAudios).forEach(([, a]) => {
      if (a.srcObject) { try { state.audioCtx.createMediaStreamSource(a.srcObject).connect(state.mixedDest); } catch (e) { } }
    });
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';
    state.chunks = [];
    state.recorder = new MediaRecorder(state.mixedDest.stream, { mimeType: mime, audioBitsPerSecond: 48000 });
    state.recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size) state.chunks.push(ev.data); };
    state.recorder.start(1500);
    state.recMime = mime;
    renderOverlay();
  } catch (e) { console.warn('rec', e); state.recorder = null; }
}

function attachRemoteMix(stream) {
  try { if (state.mixedDest && state.audioCtx) state.audioCtx.createMediaStreamSource(stream).connect(state.mixedDest); } catch (e) { }
}

async function stopRecordingAndSave(logData) {
  const rec = state.recorder;
  state.recorder = null;
  renderOverlay();
  if (!rec || rec.state === 'inactive') { writeCallLog(logData, null); return; }
  await new Promise(res => { rec.onstop = res; try { rec.stop(); } catch (e) { res(); } });
  try {
    const blob = new Blob(state.chunks, { type: logData.mime || 'audio/webm' });
    if (!blob.size || blob.size > MAX_REC_BYTES) return writeCallLog(logData, null);
    const recId = push(ref(db, 'owner_call_recordings')).key;
    const dataUrl = await new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result); fr.onerror = rej;
      fr.readAsDataURL(blob);
    });
    await set(ref(db, 'owner_call_recordings/' + recId), { audio: dataUrl, mime: logData.mime || 'audio/webm', size: blob.size, ts: logData.started });
    writeCallLog(logData, recId);
  } catch (e) { writeCallLog(logData, null); }
}

async function writeCallLog(d, recId) {
  if (!d) return;
  try {
    await push(ref(db, 'owner_call_logs'), {
      caller: d.caller, callee: d.callee,
      started: d.started, ended: d.ended, dur: d.dur || 0,
      status: d.status, recId: recId || null, ts: now()
    });
  } catch (e) { console.warn('log', e); }
}

/* ═══════════════════════════════════════════════════════════════════
   مكالمة 1:1 — صادر
   ═══════════════════════════════════════════════════════════════════ */
async function start(other) {
  const otherL = String(other || '').toLowerCase();
  if (!otherL || otherL === ME) return;
  if (state.status !== 'idle') return toast(t('callBusy'), 'error');
  state.role = 'caller'; state.peer = otherL; state.peerName = other;
  state.group = null; state.callId = push(ref(db, 'wa_rtc')).key;
  state.status = 'ringing'; state.startedAt = 0; state.pcs = {}; state.remoteAudios = {}; state.participants = {};
  renderOverlay();
  state.ringInt = ringLoop();
  const mic = await getMic();
  if (!mic) return cleanup();
  state.localStream = mic;

  const pc = newPC(otherL);
  state.pcs[otherL] = pc;
  const offer = await pc.createOffer({ offerToReceiveAudio: true });
  await pc.setLocalDescription(offer);
  await set(ref(db, 'wa_rtc/' + state.callId), { offer: pc.localDescription.sdp, type: pc.localDescription.type, caller: ME, callee: otherL, ts: now() });
  await set(ref(db, 'wa_live_calls/' + otherL), { kind: 'call', callId: state.callId, from: ME, fromName: me, ts: now() });
  pc.onicecandidate = (ev) => { if (ev.candidate) push(ref(db, 'wa_rtc/' + state.callId + '/candCaller'), ev.candidate.toJSON()).catch(() => { }); };

  // الإجابة
  const ansOff = onValue(ref(db, 'wa_rtc/' + state.callId + '/answer'), async (snap) => {
    const ans = snap.val();
    if (!ans || state.status !== 'ringing') return;
    clearInterval(state.ringInt);
    try {
      await pc.setRemoteDescription({ type: 'answer', sdp: ans });
      state.status = 'connecting'; renderOverlay();
      state.status = 'active'; state.startedAt = now();
      startRecording();
      renderOverlay();
    } catch (e) { toast(t('connFailed'), 'error'); endCall(); }
  });
  state.offs['ans'] = () => ansOff();

  const candOff = onValue(ref(db, 'wa_rtc/' + state.callId + '/candCallee'), (snap) => {
    const v = snap.val() || {};
    Object.values(v).forEach(async (c) => {
      if (c && !c._used) { c._used = true; try { await pc.addIceCandidate(c); } catch (e) { } }
    });
  });
  state.offs['cand'] = () => candOff();

  // مهلة 35 ثانية فايتة
  state.timeout = setTimeout(async () => {
    if (state.status === 'ringing') {
      await set(ref(db, 'wa_live_calls/' + otherL), null).catch(() => { });
      finishCall({ status: 'missed', dur: 0 });
    }
  }, 35000);
}

/* ═══════════════════════════════════════════════════════════════════
   مكالمة 1:1 — وارد
   ═══════════════════════════════════════════════════════════════════ */
let invite = null;
function watchInvites() {
  onValue(ref(db, 'wa_live_calls/' + ME), async (snap) => {
    const v = snap.val();
    if (!v) { if (state.status === 'ringing' && state.role === 'callee' && !state.pcs[state.peer]) cleanup(); return; }
    if (v.kind === 'call') {
      if (state.status !== 'idle') return; // مشغول
      if (v.from === ME) return;
      if (state.blockedCheck && state.blockedCheck(v.from)) { await set(ref(db, 'wa_live_calls/' + ME), null); return; }
      invite = v;
      state.role = 'callee'; state.peer = v.from; state.peerName = v.fromName || v.from;
      state.group = v.group || null; state.callId = v.callId;
      state.status = 'ringing'; state.startedAt = 0; state.pcs = {}; state.remoteAudios = {}; state.participants = {};
      renderOverlay();
      state.ringInt = ringLoop();
      state.timeout = setTimeout(async () => {
        if (state.status === 'ringing' && state.role === 'callee') {
          await set(ref(db, 'wa_live_calls/' + ME), null).catch(() => { });
          cleanup(); invite = null;
        }
      }, 35000);
    }
    if (v.kind === 'end' && state.role === 'callee' && state.status !== 'idle') {
      const wasActive = state.status === 'active';
      const dur = wasActive ? Math.round((now() - state.startedAt) / 1000) : 0;
      await saveMySideLog(state.peerName || state.peer, 'in', wasActive ? 'completed' : 'missed', dur, !wasActive);
      if (state.recorder) { stopRecordingAndSave({ caller: state.peer, callee: me, started: state.startedAt, ended: now(), dur, status: wasActive ? 'completed' : 'missed', mime: state.recMime }); }
      cleanup();
    }
  });
}

async function acceptCall() {
  const v = invite; if (!v || state.status !== 'ringing') return;
  
  // لو المكالمة جماعية، نروح لدالة القبول الجماعي مباشرة
  if (v.group) return acceptGroupCall();

  clearInterval(state.ringInt); clearTimeout(state.timeout);
  await set(ref(db, 'wa_live_calls/' + ME), null); // شيل الرنين عندي
  state.status = 'connecting'; renderOverlay();
  const mic = await getMic();
  if (!mic) { await set(ref(db, 'wa_live_calls/' + state.peer + '_ack'), { kind: 'decline', from: ME, ts: now() }); cleanup(); return; }
  state.localStream = mic;
  const pc = newPC(state.peer);
  state.pcs[state.peer] = pc;
  pc.onicecandidate = (ev) => { if (ev.candidate) push(ref(db, 'wa_rtc/' + state.callId + '/candCallee'), ev.candidate.toJSON()).catch(() => { }); };
  try {
    const osnap = await get(ref(db, 'wa_rtc/' + state.callId + '/offer'));
    const offer = osnap.val();
    if (!offer) throw new Error('no offer');
    await pc.setRemoteDescription({ type: 'offer', sdp: offer });
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await set(ref(db, 'wa_rtc/' + state.callId + '/answer'), answer.sdp);
    // ICE بتاع المتصل
    const csnap = await get(ref(db, 'wa_rtc/' + state.callId + '/candCaller'));
    const cands = csnap.val() || {};
    Object.values(cands).forEach(async (c) => { try { await pc.addIceCandidate(c); } catch (e) { } });
    await set(ref(db, 'wa_live_calls/' + state.peer + '_ack'), { kind: 'answer', from: ME, ts: now() });
    state.status = 'active'; state.startedAt = now();
    startRecording();
    renderOverlay();
  } catch (e) {
    toast(t('connFailed'), 'error');
    await set(ref(db, 'wa_live_calls/' + state.peer + '_ack'), { kind: 'decline', from: ME, ts: now() });
    cleanup();
  }
}

async function declineCall() {
  const v = invite; if (!v) return;

  // لو المكالمة جماعية
  if (v.group) {
    clearInterval(state.ringInt); clearTimeout(state.timeout);
    await set(ref(db, 'wa_live_calls/' + ME), null);
    cleanup();
    return;
  }

  clearInterval(state.ringInt); clearTimeout(state.timeout);
  await set(ref(db, 'wa_live_calls/' + ME), null);
  await set(ref(db, 'wa_live_calls/' + state.peer + '_ack'), { kind: 'decline', from: ME, ts: now() });
  await saveMySideLog(state.peerName || state.peer, 'in', 'declined', 0, true);
  cleanup();
}

/* ═══════════════════════════════════════════════════════════════════
   إنهاء + تنظيف + السجلات
   ═══════════════════════════════════════════════════════════════════ */
async function endCall(connectionDropped = false) {
  const s = state; if (s.status === 'idle') return;
  const wasActive = s.status === 'active';
  const dur = wasActive ? Math.round((now() - s.startedAt) / 1000) : 0;
  const status = wasActive ? 'completed' : (s.status === 'ringing' ? 'missed' : 'declined');
  clearInterval(s.ringInt); clearTimeout(s.timeout); clearInterval(s.timer);

  if (s.role === 'caller') {
    // سجل الكل (المتصل هو اللي بيكتب سجل الأونر)
    const logData = { caller: me, callee: s.peerName || s.peer, started: s.startedAt || now(), ended: now(), dur, status: wasActive ? 'completed' : status, mime: s.recMime };
    await stopRecordingAndSave(logData);
    if (!wasActive) writeCallLog(logData, null);
    // بلّغ الطرف التاني
    if (s.group) await set(ref(db, 'wa_gcalls/' + s.callId + '/ended'), true).catch(() => { });
    else await set(ref(db, 'wa_live_calls/' + s.peer), { kind: 'end', ts: now() }).catch(() => { });
    await saveMySideLog(s.peerName || s.peer, 'out', wasActive ? 'completed' : status, dur, true);
  } else {
    const logData = { caller: s.peerName || s.peer, callee: me, started: s.startedAt || now(), ended: now(), dur, status: wasActive ? 'completed' : status, mime: s.recMime };
    await stopRecordingAndSave(logData);
    await set(ref(db, 'wa_live_calls/' + s.peer + '_ack'), { kind: 'end', ts: now() }).catch(() => { });
    await saveMySideLog(s.peerName || s.peer, 'in', wasActive ? 'completed' : status, dur, true);
  }
  if (connectionDropped) toast(t('ended'));
  cleanup();
}

function finishCall(data) { // من الطرف المؤقت (missed)
  writeCallLog({ caller: me, callee: state.peerName || state.peer, started: now(), ended: now(), dur: 0, status: 'missed' }, null);
  saveMySideLog(state.peerName || state.peer, 'out', 'missed', 0, true);
  cleanup();
}

async function saveMySideLog(withUser, dir, status, dur, notify) {
  try { await push(ref(db, 'wa_calls/' + ME), { with: withUser, dir, status, dur: dur || 0, ts: now() }); } catch (e) { }
  if (notify && window.triggerNotification) {
    try { window.triggerNotification(withUser, (dir === 'out' ? 'Call' : 'Call'), (status === 'completed' ? 'Dur: ' + fmtDur(dur) : status), 'info'); } catch (e) { }
  }
}

function cleanup() {
  clearInterval(state.ringInt); clearTimeout(state.timeout); clearInterval(state.timer);
  state.offs && Object.values(state.offs).forEach(fn => { try { fn(); } catch (e) { } });
  state.offs = {};
  Object.values(state.pcs).forEach(pc => { try { pc.close(); } catch (e) { } });
  Object.values(state.remoteAudios).forEach(a => { try { a.srcObject = null; a.remove(); } catch (e) { } });
  if (state.localStream) state.localStream.getTracks().forEach(tr => { try { tr.stop(); } catch (e) { } });
  if (state.callId) remove(ref(db, 'wa_rtc/' + state.callId)).catch(() => { });
  if (state.group && state.callId) remove(ref(db, 'wa_gcalls/' + state.callId + '/peers/' + ME)).catch(() => { });
  state.role = null; state.peer = null; state.group = null; state.callId = null;
  state.status = 'idle'; state.startedAt = 0; state.pcs = {}; state.remoteAudios = {}; state.participants = {};
  state.localStream = null; state.recorder = null; state.chunks = []; state.mixedDest = null;
  const ov = document.querySelector('.wa-call-ov');
  if (ov) ov.remove();
}

/* ═══════════════════════════════════════════════════════════════════
   المكالمات الجماعية (Mesh)
   ═══════════════════════════════════════════════════════════════════ */
async function startGroup(gid) {
  if (state.status !== 'idle') return toast(t('callBusy'), 'error');
  const gsnap = await get(ref(db, 'wa_groups/' + gid));
  const g = gsnap.val();
  if (!g || !g.members) return toast('group', 'error');
  const members = Object.keys(g.members).filter(u => u !== ME);
  if (!members.length) return toast(EN() ? 'No members to call' : 'مفيش أعضاء للمكالمة', 'error');
  state.role = 'caller'; state.group = gid; state.callId = push(ref(db, 'wa_gcalls')).key;
  state.status = 'ringing'; state.startedAt = 0; state.pcs = {}; state.remoteAudios = {}; state.participants = {}; state.peerName = g.name || 'Group';
  renderOverlay();
  state.ringInt = ringLoop();
  const mic = await getMic();
  if (!mic) return cleanup();
  state.localStream = mic;
  // انضمامي أول واحد
  await set(ref(db, 'wa_gcalls/' + state.callId), { gid, from: ME, name: g.name || 'Group', ts: now() });
  await set(ref(db, 'wa_gcalls/' + state.callId + '/peers/' + ME), { joined: now() });
  // رن لكل الأعضاء
  for (const m of members) {
    await set(ref(db, 'wa_live_calls/' + m), { kind: 'call', callId: state.callId, from: ME, fromName: me, group: gid, ts: now() });
  }
  // مهلة: لو محدش رد خلال 35 ثانية نلغي
  state.timeout = setTimeout(async () => {
    if (state.status === 'ringing' && Object.keys(state.remoteAudios).length === 0) {
      await set(ref(db, 'wa_gcalls/' + state.callId + '/ended'), true).catch(() => { });
      members.forEach(m => set(ref(db, 'wa_live_calls/' + m), null).catch(() => { }));
      writeCallLog({ caller: me, callee: (g.name || 'Group') + ' (group)', started: now(), ended: now(), dur: 0, status: 'missed' }, null);
      cleanup();
    }
  }, 35000);
  watchGroupPeers();
}

function watchGroupPeers() {
  if (!state.group) return;
  const off = onValue(ref(db, 'wa_gcalls/' + state.callId + '/peers'), async (snap) => {
    const peers = snap.val() || {};
    Object.keys(peers).forEach(u => { state.participants[u] = true; });
    Object.keys(peers).forEach(u => { if (u !== ME && !state.pcs[u] && state.status !== 'idle') connectToPeer(u, peers); });
    updateTimer();
    if (state.status === 'active' || Object.keys(state.remoteAudios).length) renderOverlay();
  });
  const offEnd = onValue(ref(db, 'wa_gcalls/' + state.callId + '/ended'), (snap) => {
    if (snap.val() && state.status !== 'idle') {
      saveMySideLog(state.peerName || 'Group', 'out', state.status === 'active' ? 'completed' : 'missed', state.status === 'active' ? Math.round((now() - state.startedAt) / 1000) : 0, true);
      cleanup();
    }
  });
  state.offs['peers'] = () => { off(); offEnd(); };
}

// القاعدة: اللي انضم بدري بيعرض (answer)، واللي جاي بعدين بيعمل offer
async function connectToPeer(u, peers) {
  const myJoined = (peers[ME] || {}).joined || now();
  const theirJoined = (peers[u] || {}).joined || 0;
  const iAmNewer = myJoined >= theirJoined && ME !== u;
  const pair = [ME, u].sort().join('__');
  const path = 'wa_rtc/g' + state.callId + '/' + pair;
  const pc = newPC(u);
  state.pcs[u] = pc;
  pc.onicecandidate = (ev) => { if (ev.candidate) push(ref(db, path + (iAmNewer ? '/candA' : '/candB')), { ...ev.candidate.toJSON(), _u: ME }).catch(() => { }); };
  if (iAmNewer) {
    // أنا الأحدث أعمل offer
    try {
      const offer = await pc.createOffer({ offerToReceiveAudio: true });
      await pc.setLocalDescription(offer);
      await update(ref(db, path), { offer: offer.sdp, a: ME, b: u });
      const ansOff = onValue(ref(db, path + '/answer'), async (snap) => {
        const ans = snap.val();
        if (ans && pc.connectionState !== 'connected' && pc.signalingState !== 'stable') {
          try { await pc.setRemoteDescription({ type: 'answer', sdp: ans }); } catch (e) { }
        }
      });
      state.offs['ans_' + u] = () => ansOff();
      const cOff = onValue(ref(db, path + '/candB'), (snap) => {
        Object.values(snap.val() || {}).forEach(async (c) => { if (c && !c._used) { c._used = true; try { await pc.addIceCandidate(c); } catch (e) { } } });
      });
      state.offs['cand_' + u] = () => cOff();
    } catch (e) { console.warn('goffer', e); }
  } else {
    // أنا الأقدم استني offer وأعمل answer
    const offO = onValue(ref(db, path + '/offer'), async (snap) => {
      const offer = snap.val();
      if (!offer) return;
      try {
        if (pc.signalingState === 'stable') {
          await pc.setRemoteDescription({ type: 'offer', sdp: offer });
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await set(ref(db, path + '/answer'), answer.sdp);
        }
      } catch (e) { console.warn('gans', e); }
    });
    state.offs['off_' + u] = () => offO();
    const cOff = onValue(ref(db, path + '/candA'), (snap) => {
      Object.values(snap.val() || {}).forEach(async (c) => { if (c && !c._used) { c._used = true; try { await pc.addIceCandidate(c); } catch (e) { } } });
    });
    state.offs['gcand_' + u] = () => cOff();
  }
}

async function acceptGroupCall() {
  const v = invite; if (!v || !v.group) return;
  clearInterval(state.ringInt); clearTimeout(state.timeout);
  await set(ref(db, 'wa_live_calls/' + ME), null);
  state.status = 'connecting'; renderOverlay();
  const mic = await getMic();
  if (!mic) return cleanup();
  state.localStream = mic;
  await set(ref(db, 'wa_gcalls/' + v.callId + '/peers/' + ME), { joined: now() });
  state.callId = v.callId;
  watchGroupPeers();
  state.status = 'active'; state.startedAt = now();
  startRecording();
  renderOverlay();
}

/* ── ack listener (المكالمات 1:1) ── */
function watchAcks() {
  onValue(ref(db, 'wa_live_calls/' + ME + '_ack'), async (snap) => {
    const v = snap.val();
    if (!v || state.status === 'idle' || state.role !== 'caller') return;
    if (v.kind === 'answer' && state.status === 'ringing') {
      clearInterval(state.ringInt); clearTimeout(state.timeout);
      await set(ref(db, 'wa_live_calls/' + ME + '_ack'), null);
      state.status = 'active'; state.startedAt = now();
      startRecording();
      renderOverlay();
    }
    if (v.kind === 'decline') {
      clearInterval(state.ringInt); clearTimeout(state.timeout);
      await set(ref(db, 'wa_live_calls/' + ME + '_ack'), null);
      await set(ref(db, 'wa_live_calls/' + state.peer), null).catch(() => { });
      writeCallLog({ caller: me, callee: state.peerName || state.peer, started: now(), ended: now(), dur: 0, status: 'declined' }, null);
      saveMySideLog(state.peerName || state.peer, 'out', 'declined', 0, false);
      cleanup();
    }
    if (v.kind === 'end' && state.status !== 'idle') {
      const wasActive = state.status === 'active';
      const dur = wasActive ? Math.round((now() - state.startedAt) / 1000) : 0;
      const logData = { caller: me, callee: state.peerName || state.peer, started: state.startedAt || now(), ended: now(), dur, status: wasActive ? 'completed' : 'declined', mime: state.recMime };
      await stopRecordingAndSave(logData);
      if (!wasActive) writeCallLog(logData, null);
      await set(ref(db, 'wa_live_calls/' + ME + '_ack'), null);
      cleanup();
    }
  });
}

/* ═══════════════════════════════════════════════════════════════════
   إشعار "أونلاين/بلوك" اختياري من الشات
   ═══════════════════════════════════════════════════════════════════ */
const WACallsAPI = {
  start, startGroup,
  get isBusy() { return state.status !== 'idle'; },
  setPresenceChecker(fn) { state.blockedCheck = fn; },
  get status() { return state.status; }
};
window.WACalls = WACallsAPI;

export { WACallsAPI as WACalls };

/* ─────────── البوت ─────────── */
if (me && ME && ME !== 'زائر') {
  watchInvites();
  watchAcks();
}