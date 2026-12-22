import { db, ref, get, onValue } from '../firebase-shared.js';

export function listenActiveSeason(callback) {
  return onValue(ref(db, 'seasonal_events'), snap => {
    const data = snap.val() || {};
    const now = Date.now();
    const active = Object.entries(data)
      .filter(([, e]) => e.active && now >= e.startAt && now <= e.endAt)
      .map(([id, e]) => ({ id, ...e }));
    callback(active);
  });
}

export function isQuizInSeason(quizKey, activeSeasons) {
  return activeSeasons.some(s => (s.quizzes || []).includes(quizKey));
}

export function getSeasonMultiplier(quizKey, activeSeasons) {
  const s = activeSeasons.find(s => (s.quizzes || []).includes(quizKey));
  return s ? (s.multiplier || 1) : 1;
}

export function renderSeasonalBanner(container, activeSeasons) {
  if (!container || activeSeasons.length === 0) {
    if (container) container.style.display = 'none';
    return;
  }
  const s = activeSeasons[0];
  const timeLeft = s.endAt - Date.now();
  const hours = Math.floor(timeLeft / 3600000);
  container.style.display = 'block';
  container.innerHTML = `
    <div style="background:linear-gradient(90deg,#ffd700,#ff8c00);padding:15px 25px;border-radius:12px;text-align:center;color:#000;font-weight:bold;box-shadow:0 0 25px rgba(255,215,0,0.5);animation:pulseSeason 2s infinite;">
      <div style="font-size:24px;">${s.icon || '<svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M3.2 20.8 8.4 7.2l8.4 8.4z"/><path d="M13.8 3.2c1.2 1.6 1.2 3.8 0 5.4"/><path d="M18.6 4.8c1.7 1.2 2.3 3.4 1.2 5.6"/><path d="M16.2 12.4c1.7-.6 3.9 0 5 1.7"/></svg>'} ${s.name}</div>
      <div style="font-size:13px;margin-top:5px;">×${s.multiplier || 2} كوينز و XP على: ${(s.quizzes || []).join(' - ')}</div>
      <div style="font-size:11px;margin-top:8px;"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.15em;flex:none"><path d="M6.8 3h10.4"/><path d="M6.8 21h10.4"/><path d="M7.6 3c0 4.2 4.4 5.6 4.4 9s-4.4 4.8-4.4 9"/><path d="M16.4 3c0 4.2-4.4 5.6-4.4 9s4.4 4.8 4.4 9"/></svg> باقي ${hours} ساعة</div>
    </div>
    <style>@keyframes pulseSeason{0%,100%{transform:scale(1)}50%{transform:scale(1.02)}}</style>
  `;
}

window.NFSeasonal = { listenActiveSeason, isQuizInSeason, getSeasonMultiplier, renderSeasonalBanner };