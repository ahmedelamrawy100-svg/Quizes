/* ==========================================================================
   Boss Rush — quiz sound switch (assets/ui/pt-sound.js)
   The one place the site asks "is sound on?" and "how loud?", so the mute
   button on the play screen silences everything the site plays: the sound
   engine (assets/ui/pt-sfx.js), any audio element added later, and the spoken
   hint. The mute is remembered in localStorage 'pt_sound_muted' and the volume
   in 'pt_sound_volume', so both survive a reload and both are the same setting
   on every page.

   Load it before the script that creates the sounds:
     <script src="assets/ui/pt-sound.js"></script>      (quiz.html)
     import './assets/ui/pt-sound.js';                  (quiz-core.js)

   window.ptSound:
     isMuted()  -> boolean
     setMuted(on) -> the new state
     toggle()   -> the new state
     track(el)  -> register an audio element made outside `new Audio`
     getVolume()  -> 0..1
     setVolume(v) -> the new volume, saved
   ========================================================================== */
(function () {
  'use strict';

  if (window.ptSound) { return; }

  var KEY = 'pt_sound_muted';
  var VOL_KEY = 'pt_sound_volume';
  var DEFAULT_VOLUME = 0.65;
  var NativeAudio = window.Audio;
  var tracked = [];

  function stored() {
    try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }

  function storedVolume() {
    try {
      var raw = localStorage.getItem(VOL_KEY);
      if (raw == null) { return DEFAULT_VOLUME; }
      var v = parseFloat(raw);
      return isNaN(v) ? DEFAULT_VOLUME : Math.max(0, Math.min(1, v));
    } catch (e) { return DEFAULT_VOLUME; }
  }

  var muted = stored();
  var volume = storedVolume();

  function apply(a) {
    if (!a) { return; }
    try { a.muted = muted; } catch (e) {}
  }

  function quiet(a) {
    if (!a) { return; }
    try { a.pause(); a.currentTime = 0; } catch (e) {}
  }

  function track(a) {
    if (a && tracked.indexOf(a) === -1) { tracked.push(a); apply(a); }
    return a;
  }

  /* every `new Audio(...)` on the page is registered, so muting can reach the
     sound that is already playing and the ones built later */
  function TrackedAudio(src) {
    var a = new NativeAudio(src);
    track(a);
    return a;
  }
  TrackedAudio.prototype = NativeAudio.prototype;
  try { window.Audio = TrackedAudio; } catch (e) {}

  /* and every play() is gated, which covers audio elements made with
     document.createElement('audio') or sitting in the markup */
  try {
    var nativePlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (muted) {
        try { this.muted = true; this.pause(); } catch (e) {}
        return Promise.resolve();
      }
      return nativePlay.apply(this, arguments);
    };
  } catch (e) {}

  var api = {
    isMuted: function () { return muted; },
    track: track,
    setMuted: function (on) {
      muted = !!on;
      try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) {}
      tracked.forEach(function (a) { apply(a); if (muted) { quiet(a); } });
      if (muted) {
        try {
          Array.prototype.forEach.call(document.querySelectorAll('audio'), function (a) {
            apply(a);
            quiet(a);
          });
        } catch (e) {}
        try { if ('speechSynthesis' in window) { window.speechSynthesis.cancel(); } } catch (e) {}
      }
      try {
        document.dispatchEvent(new CustomEvent('pt-sound-change', { detail: { muted: muted } }));
      } catch (e) {}
      return muted;
    },
    toggle: function () { return api.setMuted(!muted); },
    /* the volume lives beside the mute: one setting, saved, read by the sound
       engine (assets/ui/pt-sfx.js) and by anything else that plays sound */
    getVolume: function () { return volume; },
    setVolume: function (v) {
      var n = parseFloat(v);
      volume = isNaN(n) ? DEFAULT_VOLUME : Math.max(0, Math.min(1, n));
      try { localStorage.setItem(VOL_KEY, String(volume)); } catch (e) {}
      try {
        document.dispatchEvent(new CustomEvent('pt-sound-volume', { detail: { volume: volume } }));
      } catch (e) {}
      return volume;
    }
  };

  window.ptSound = api;

  /* markup audio that already exists */
  try {
    Array.prototype.forEach.call(document.querySelectorAll('audio'), track);
    document.addEventListener('DOMContentLoaded', function () {
      Array.prototype.forEach.call(document.querySelectorAll('audio'), track);
    });
  } catch (e) {}
})();
