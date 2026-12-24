/* ==========================================================================
   Boss Rush — the site's sound (assets/ui/pt-sfx.js)
   ONE sound family for the whole site, generated in the browser with the Web
   Audio API. No audio files, no CDN, no download: every sound below is built
   from oscillators and filtered noise at the moment it plays, so the whole
   library costs zero bytes and sounds like one instrument instead of a pile of
   clips from different places.

   The palette is the site's own: a warm glass bell (FM), a soft sine tick, and
   a filtered noise brush, all tuned to A minor pentatonic (A C D E G) so any
   two sounds played together still belong to each other. Nothing here is
   sampled from a game or a film.

   Rules it keeps:
     - nothing plays before the visitor's first tap/key (browsers block audio
       until then, and a page that makes noise on load is a page people close)
     - the mute switch is the site's existing one (window.ptSound, the
       localStorage key 'pt_sound_muted'), not a second switch beside it
     - the volume is remembered ('pt_sound_volume') and reaches every cue
     - a page with no interaction stays silent

   window.ptSfx:
     play(name)            -> boolean; false when muted, before the first tap,
                              or when the same cue fired less than 45ms ago
     cues()                -> the catalogue: [{ id, ar, en, group }]
     has(name)             -> boolean
     getVolume()           -> 0..1
     setVolume(v)          -> 0..1 (saved)
     isMuted() / setMuted(on) / toggle()   -> the same switch as window.ptSound
     mountControl(host, { mode: 'mute'|'volume'|'both' })
                           -> a small speaker button (+ slider) wired to it
     unlock()              -> opens the audio device early (first tap does this)

   Pages that want a sound on a specific element only need an attribute:
     <button data-sfx="buy">      plays 'buy' instead of the default tap
     <button data-sfx="none">     plays nothing
   Every other click on a button, link, [role=button], summary, checkbox or
   anything carrying an onclick already gets the default tap from the one
   listener at the bottom of this file, so no page needs to wire it by hand.
   ========================================================================== */
(function () {
  'use strict';

  if (window.ptSfx) { return; }

  /* ---------------------------------------------------------------- settings -- */
  var VOL_KEY = 'pt_sound_volume';
  var MUTE_KEY = 'pt_sound_muted';
  var DEFAULT_VOLUME = 0.65;

  function readVol() {
    try {
      var raw = localStorage.getItem(VOL_KEY);
      if (raw == null) { return DEFAULT_VOLUME; }
      var v = parseFloat(raw);
      return isNaN(v) ? DEFAULT_VOLUME : Math.max(0, Math.min(1, v));
    } catch (e) { return DEFAULT_VOLUME; }
  }
  function writeVol(v) {
    try { localStorage.setItem(VOL_KEY, String(v)); } catch (e) {}
  }
  function readMuted() {
    try { return localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { return false; }
  }
  function writeMuted(on) {
    try { localStorage.setItem(MUTE_KEY, on ? '1' : '0'); } catch (e) {}
  }

  var volume = readVol();
  var localMuted = readMuted();

  function isMuted() {
    if (window.ptSound && typeof window.ptSound.isMuted === 'function') {
      try { return !!window.ptSound.isMuted(); } catch (e) {}
    }
    localMuted = readMuted();
    return localMuted;
  }

  function setMuted(on) {
    if (window.ptSound && typeof window.ptSound.setMuted === 'function') {
      try { window.ptSound.setMuted(!!on); return isMuted(); } catch (e) {}
    }
    localMuted = !!on;
    writeMuted(localMuted);
    try { document.dispatchEvent(new CustomEvent('pt-sound-change', { detail: { muted: localMuted } })); } catch (e) {}
    return localMuted;
  }

  /* ------------------------------------------------------------- audio device -- */
  var ctx = null, master = null, noiseBuf = null;
  var interacted = false;
  var voices = 0;
  var MAX_VOICES = 14;
  var lastCue = '';
  var lastCueAt = 0;

  function gainCurve(v) {
    /* a straight line on a slider sounds wrong at the quiet end; squaring it
       puts the useful range in the middle of the travel */
    return Math.max(0, Math.min(1, v)) * Math.max(0, Math.min(1, v));
  }

  function ensure() {
    if (ctx) { return ctx; }
    if (!interacted) { return null; }
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) { return null; }
    try {
      ctx = new C();
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.18;
      master = ctx.createGain();
      master.gain.value = gainCurve(volume);
      master.connect(comp);
      comp.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }

  function resume() {
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
  }

  function noiseBuffer() {
    if (noiseBuf || !ctx) { return noiseBuf; }
    try {
      var len = Math.floor(ctx.sampleRate * 0.6);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) { d[i] = Math.random() * 2 - 1; }
    } catch (e) { noiseBuf = null; }
    return noiseBuf;
  }

  /* ---------------------------------------------------------------- primitives -- */

  /* a single oscillator with an envelope. Everything the site plays is built
     out of this, a noise brush, and the bell below. */
  function tone(o) {
    var c = ctx;
    if (!c) { return; }
    var t0 = c.currentTime + (o.t || 0);
    var dur = o.dur || 0.18;
    var peak = o.gain == null ? 0.18 : o.gain;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(1, o.f || 440), t0);
    if (o.to) {
      try { osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t0 + (o.slide || dur)); } catch (e) {}
    }
    if (o.detune) { osc.detune.setValueAtTime(o.detune, t0); }

    var node = g;
    if (o.filter) {
      var f = c.createBiquadFilter();
      f.type = o.filter.type || 'lowpass';
      f.frequency.setValueAtTime(o.filter.f || 1200, t0);
      if (o.filter.to) { try { f.frequency.exponentialRampToValueAtTime(o.filter.to, t0 + dur); } catch (e) {} }
      if (o.filter.q) { f.Q.value = o.filter.q; }
      g.connect(f);
      node = f;
    }

    var a = o.attack == null ? 0.004 : o.attack;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(dur, a + 0.01));

    osc.connect(g);
    node.connect(o.dest || master);
    osc.start(t0);
    osc.stop(t0 + Math.max(dur, a + 0.01) + 0.02);
    osc.onended = function () { voices = Math.max(0, voices - 1); };
  }

  /* filtered noise: clicks, brushes, whooshes, impact bodies */
  function noise(o) {
    var c = ctx;
    var buf = noiseBuffer();
    if (!c || !buf) { return; }
    var t0 = c.currentTime + (o.t || 0);
    var dur = o.dur || 0.08;
    var src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    var f = c.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.f || 1600, t0);
    if (o.to) { try { f.frequency.exponentialRampToValueAtTime(Math.max(60, o.to), t0 + dur); } catch (e) {} }
    f.Q.value = o.q == null ? 1 : o.q;
    var g = c.createGain();
    var peak = o.gain == null ? 0.08 : o.gain;
    var a = o.attack == null ? 0.003 : o.attack;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(dur, a + 0.01));
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + Math.max(dur, a + 0.01) + 0.02);
    src.onended = function () { voices = Math.max(0, voices - 1); };
  }

  /* the site's signature voice: a struck glass bell (two-op FM, short index) */
  function bell(f, o) {
    var c = ctx;
    if (!c) { return; }
    o = o || {};
    var t0 = c.currentTime + (o.t || 0);
    var dur = o.dur || 0.7;
    var peak = o.gain == null ? 0.14 : o.gain;
    var carrier = c.createOscillator();
    var mod = c.createOscillator();
    var modGain = c.createGain();
    var g = c.createGain();
    carrier.type = 'sine';
    mod.type = 'sine';
    carrier.frequency.setValueAtTime(f, t0);
    mod.frequency.setValueAtTime(f * (o.ratio || 2.01), t0);
    modGain.gain.setValueAtTime(f * (o.index == null ? 1.4 : o.index), t0);
    modGain.gain.exponentialRampToValueAtTime(Math.max(0.001, f * 0.02), t0 + dur * 0.6);
    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    carrier.connect(g);
    g.connect(master);
    carrier.start(t0);
    mod.start(t0);
    carrier.stop(t0 + dur + 0.02);
    mod.stop(t0 + dur + 0.02);
    carrier.onended = function () { voices = Math.max(0, voices - 1); };
  }

  function seq(freqs, step, o) {
    o = o || {};
    for (var i = 0; i < freqs.length; i++) {
      var one = { f: freqs[i], t: (o.t || 0) + i * step, dur: o.dur || 0.22, gain: o.gain == null ? 0.16 : o.gain, type: o.type || 'sine', attack: o.attack };
      if (o.bell) { bell(freqs[i], { t: one.t, dur: (o.dur || 0.22) * 2.6, gain: one.gain * 0.9 }); }
      else { tone(one); }
    }
  }

  /* the pentatonic ladder every cue is tuned to */
  var A2 = 110.00, C3 = 130.81, D3 = 146.83, E3 = 164.81, G3 = 196.00,
      A3 = 220.00, C4 = 261.63, D4 = 293.66, E4 = 329.63, G4 = 392.00,
      A4 = 440.00, F4 = 349.23, C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99,
      A5 = 880.00, C6 = 1046.50, D6 = 1174.66, E6 = 1318.51;

  /* ------------------------------------------------------------------- cues -- */
  /* every cue: a function that schedules its own notes. Keep them short (no cue
     over ~1.2s) and quiet (peak well under 0.2), so a fast player never gets a
     wall of sound. */
  var CUES = {

    /* ---- the basics: one family for every tap in the site ---- */
    'tap': function () {
      noise({ dur: 0.028, f: 2600, q: 0.8, gain: 0.05 });
      tone({ f: A5, dur: 0.05, gain: 0.075, type: 'sine', to: G5, slide: 0.05 });
    },
    'tap-soft': function () {
      tone({ f: E5, dur: 0.045, gain: 0.045, type: 'sine' });
    },
    'toggle-on': function () {
      tone({ f: C5, dur: 0.06, gain: 0.08 });
      tone({ f: G5, dur: 0.09, gain: 0.09, t: 0.05 });
    },
    'toggle-off': function () {
      tone({ f: G5, dur: 0.06, gain: 0.07 });
      tone({ f: C5, dur: 0.1, gain: 0.08, t: 0.05 });
    },
    'open': function () {
      noise({ dur: 0.16, f: 420, to: 1900, q: 1.2, gain: 0.05, attack: 0.02 });
      tone({ f: G4, dur: 0.14, gain: 0.07, to: C5, slide: 0.12 });
    },
    'close': function () {
      noise({ dur: 0.14, f: 1900, to: 380, q: 1.2, gain: 0.045, attack: 0.01 });
      tone({ f: C5, dur: 0.12, gain: 0.06, to: G4, slide: 0.1 });
    },
    'nav': function () {
      noise({ dur: 0.2, f: 900, to: 2400, q: 0.7, gain: 0.045, attack: 0.03 });
      tone({ f: D5, dur: 0.12, gain: 0.05, to: A5, slide: 0.1 });
    },
    'success': function () {
      seq([C5, G5], 0.085, { dur: 0.2, gain: 0.12 });
    },
    'error': function () {
      tone({ f: G3, dur: 0.12, gain: 0.1, type: 'triangle', to: E3, slide: 0.1 });
      tone({ f: E3, dur: 0.16, gain: 0.09, type: 'triangle', t: 0.11 });
    },
    'copy': function () {
      tone({ f: C6, dur: 0.05, gain: 0.07 });
      tone({ f: E6, dur: 0.08, gain: 0.06, t: 0.05 });
    },
    'notify': function () {
      bell(A5, { dur: 0.5, gain: 0.11 });
      bell(E6, { dur: 0.4, gain: 0.05, t: 0.06 });
    },

    /* ---- the quiz itself ---- */
    'question-in': function () {
      tone({ f: D5, dur: 0.16, gain: 0.07, to: A5, slide: 0.14, attack: 0.01 });
      noise({ dur: 0.12, f: 2200, q: 0.6, gain: 0.03, attack: 0.02 });
    },
    'answer-pick': function () {
      noise({ dur: 0.03, f: 3000, q: 1.2, gain: 0.05 });
      tone({ f: D5, dur: 0.07, gain: 0.08 });
    },
    'correct': function () {
      bell(E5, { dur: 0.5, gain: 0.14 });
      bell(A5, { dur: 0.6, gain: 0.11, t: 0.075 });
    },
    'wrong': function () {
      /* a soft closed thud and a minor second, not a scream: the site plays
         this on every wrong answer and it has to stay bearable */
      tone({ f: 155, dur: 0.24, gain: 0.16, type: 'sine', to: 96, slide: 0.2 });
      tone({ f: 233, dur: 0.18, gain: 0.05, type: 'triangle' });
      noise({ dur: 0.1, f: 320, q: 0.7, gain: 0.05 });
    },
    'tick': function () {
      tone({ f: A5, dur: 0.03, gain: 0.045, type: 'sine' });
    },
    'tick-urgent': function () {
      tone({ f: E6, dur: 0.035, gain: 0.07, type: 'sine' });
      noise({ dur: 0.02, f: 3400, q: 1.4, gain: 0.03 });
    },
    'timeup': function () {
      seq([D5, C5, A4], 0.1, { dur: 0.26, gain: 0.1, type: 'triangle' });
    },
    'streak': function () {
      seq([A5, C6, E6], 0.055, { dur: 0.16, gain: 0.085 });
    },
    'streak-break': function () {
      seq([G4, D4], 0.08, { dur: 0.2, gain: 0.075, type: 'triangle' });
    },

    /* ---- coins, xp, levels, packs ---- */
    'coin': function () {
      bell(E6, { dur: 0.22, gain: 0.1, ratio: 3.02 });
      tone({ f: C6, dur: 0.06, gain: 0.05 });
    },
    'coin-stack': function () {
      bell(C6, { dur: 0.18, gain: 0.08, ratio: 3.02 });
      bell(E6, { dur: 0.18, gain: 0.08, ratio: 3.02, t: 0.06 });
      bell(A5, { dur: 0.3, gain: 0.09, ratio: 3.02, t: 0.12 });
    },
    'xp': function () {
      tone({ f: D4, dur: 0.28, gain: 0.07, to: A5, slide: 0.26, attack: 0.03 });
    },
    'level-up': function () {
      seq([A4, C5, E5, A5], 0.085, { dur: 0.32, gain: 0.13, bell: true });
      noise({ dur: 0.5, f: 3000, to: 6000, q: 0.5, gain: 0.035, attack: 0.08 });
      tone({ f: A2, dur: 0.6, gain: 0.07, attack: 0.02 });
    },
    'pack-open': function () {
      noise({ dur: 0.34, f: 500, to: 4200, q: 1.1, gain: 0.06, attack: 0.05 });
      seq([D5, A5, D6], 0.07, { dur: 0.2, gain: 0.07, t: 0.1 });
    },
    'reveal-common': function () {
      seq([D5, G5], 0.07, { dur: 0.26, gain: 0.1 });
    },
    'reveal-rare': function () {
      seq([D5, G5, D6], 0.07, { dur: 0.3, gain: 0.11, bell: true });
      noise({ dur: 0.3, f: 4000, q: 0.6, gain: 0.025, attack: 0.05 });
    },
    'reveal-legendary': function () {
      seq([A4, C5, E5, A5, C6], 0.075, { dur: 0.4, gain: 0.12, bell: true });
      noise({ dur: 0.7, f: 3500, to: 7000, q: 0.5, gain: 0.04, attack: 0.1 });
      tone({ f: A2, dur: 0.7, gain: 0.06 });
    },
    'unlock': function () {
      bell(C5, { dur: 0.4, gain: 0.11 });
      bell(G5, { dur: 0.5, gain: 0.1, t: 0.09 });
    },
    'achievement': function () {
      bell(E5, { dur: 0.45, gain: 0.11 });
      bell(A5, { dur: 0.45, gain: 0.1, t: 0.09 });
      bell(D6, { dur: 0.6, gain: 0.09, t: 0.18 });
    },

    /* ---- the end of a round ---- */
    'win': function () {
      seq([A4, 554.37, E5, A5], 0.1, { dur: 0.42, gain: 0.13, bell: true });
      noise({ dur: 0.6, f: 3200, to: 6800, q: 0.5, gain: 0.035, attack: 0.09 });
      tone({ f: A2, dur: 0.75, gain: 0.07, attack: 0.02 });
    },
    'lose': function () {
      seq([A4, F4, D4], 0.12, { dur: 0.42, gain: 0.09, type: 'triangle' });
      tone({ f: A2, dur: 0.8, gain: 0.06, attack: 0.05 });
    },
    'draw': function () {
      seq([D5, A4], 0.1, { dur: 0.3, gain: 0.09 });
    },

    /* ---- shop and economy ---- */
    'buy': function () {
      bell(E6, { dur: 0.2, gain: 0.09, ratio: 3.02 });
      tone({ f: C5, dur: 0.14, gain: 0.08, t: 0.05 });
    },
    'equip': function () {
      noise({ dur: 0.045, f: 2200, q: 1.1, gain: 0.05 });
      tone({ f: G5, dur: 0.1, gain: 0.07, t: 0.02 });
    },
    'no-coins': function () {
      tone({ f: E3, dur: 0.13, gain: 0.11, type: 'triangle', to: C3, slide: 0.1 });
      tone({ f: C3, dur: 0.18, gain: 0.09, type: 'triangle', t: 0.12 });
    },

    /* ---- battle (card battle, bomb, boss) ---- */
    'hit': function () {
      noise({ dur: 0.09, f: 900, to: 220, q: 0.8, gain: 0.12 });
      tone({ f: 220, dur: 0.12, gain: 0.12, to: 90, slide: 0.1, type: 'triangle' });
    },
    'crit': function () {
      noise({ dur: 0.12, f: 1400, to: 200, q: 0.7, gain: 0.14 });
      tone({ f: 300, dur: 0.18, gain: 0.13, to: 70, slide: 0.15, type: 'triangle' });
      seq([A5, C6], 0.05, { dur: 0.14, gain: 0.06, t: 0.04 });
    },
    'hurt': function () {
      tone({ f: 130, dur: 0.22, gain: 0.13, to: 80, slide: 0.18, type: 'sine' });
      noise({ dur: 0.1, f: 500, q: 0.6, gain: 0.05 });
    },
    'shield': function () {
      bell(660, { dur: 0.3, gain: 0.1, ratio: 1.41, index: 2.2 });
      tone({ f: 660, dur: 0.16, gain: 0.06, to: 990, slide: 0.14 });
    },
    'heal': function () {
      tone({ f: A4, dur: 0.5, gain: 0.06, attack: 0.06 });
      tone({ f: 554.37, dur: 0.5, gain: 0.05, attack: 0.08 });
      tone({ f: E5, dur: 0.4, gain: 0.04, t: 0.08, attack: 0.08 });
    },
    'boom': function () {
      tone({ f: 120, dur: 0.5, gain: 0.16, to: 40, slide: 0.45, type: 'sine' });
      noise({ dur: 0.35, f: 1200, to: 120, q: 0.5, gain: 0.12 });
    },

    /* ---- people ---- */
    'msg-send': function () {
      tone({ f: A5, dur: 0.07, gain: 0.08, to: E6, slide: 0.06 });
    },
    'msg-receive': function () {
      tone({ f: E5, dur: 0.07, gain: 0.08 });
      tone({ f: A5, dur: 0.09, gain: 0.07, t: 0.06 });
    },
    'friend': function () {
      seq([C5, E5, G5], 0.07, { dur: 0.3, gain: 0.09, bell: true });
    },

    /* ---- the season ---- */
    'bell': function () {
      bell(A5, { dur: 1.1, gain: 0.12, ratio: 2.4, index: 1.1 });
      bell(E6, { dur: 0.7, gain: 0.05, t: 0.02 });
    },
    'gift': function () {
      noise({ dur: 0.28, f: 2800, to: 5200, q: 0.6, gain: 0.035, attack: 0.04 });
      bell(C6, { dur: 0.5, gain: 0.1 });
      bell(G5, { dur: 0.6, gain: 0.08, t: 0.08 });
    },
    'snow': function () {
      noise({ dur: 0.4, f: 5200, q: 0.9, gain: 0.025, attack: 0.1 });
    },

    /* ---- the tester lab's plot twists ---- */
    'twist': function () {
      tone({ f: A2, dur: 0.5, gain: 0.1, attack: 0.02 });
      tone({ f: A3, dur: 0.42, gain: 0.07, to: A5, slide: 0.4, type: 'triangle', attack: 0.05 });
      noise({ dur: 0.3, f: 600, to: 3000, q: 0.8, gain: 0.04, attack: 0.05 });
    },
    'glitch': function () {
      seq([A5, E5, C5, G4], 0.035, { dur: 0.06, gain: 0.08, type: 'square' });
      noise({ dur: 0.22, f: 2000, to: 600, q: 0.4, gain: 0.05 });
    }
  };

  /* ------------------------------------------------------------------- catalogue -- */
  var CATALOG = [
    { id: 'tap', ar: 'تكّة', en: 'Tap', group: 'أساسيات', groupEn: 'Basics' },
    { id: 'tap-soft', ar: 'تكّة خفيفة', en: 'Soft tap', group: 'أساسيات', groupEn: 'Basics' },
    { id: 'toggle-on', ar: 'تشغيل', en: 'Switch on', group: 'أساسيات', groupEn: 'Basics' },
    { id: 'toggle-off', ar: 'إطفاء', en: 'Switch off', group: 'أساسيات', groupEn: 'Basics' },
    { id: 'open', ar: 'فتح', en: 'Open', group: 'أساسيات', groupEn: 'Basics' },
    { id: 'close', ar: 'قفل', en: 'Close', group: 'أساسيات', groupEn: 'Basics' },
    { id: 'nav', ar: 'تنقّل', en: 'Navigate', group: 'أساسيات', groupEn: 'Basics' },
    { id: 'success', ar: 'تم', en: 'Done', group: 'أساسيات', groupEn: 'Basics' },
    { id: 'error', ar: 'مش متاح', en: 'Blocked', group: 'أساسيات', groupEn: 'Basics' },
    { id: 'copy', ar: 'نسخ', en: 'Copy', group: 'أساسيات', groupEn: 'Basics' },
    { id: 'notify', ar: 'تنبيه', en: 'Notice', group: 'أساسيات', groupEn: 'Basics' },

    { id: 'question-in', ar: 'سؤال جديد', en: 'New question', group: 'الكويز', groupEn: 'Quiz' },
    { id: 'answer-pick', ar: 'اختيار إجابة', en: 'Answer picked', group: 'الكويز', groupEn: 'Quiz' },
    { id: 'correct', ar: 'صح', en: 'Correct', group: 'الكويز', groupEn: 'Quiz' },
    { id: 'wrong', ar: 'غلط', en: 'Wrong', group: 'الكويز', groupEn: 'Quiz' },
    { id: 'tick', ar: 'تكة العدّاد', en: 'Countdown tick', group: 'الكويز', groupEn: 'Quiz' },
    { id: 'tick-urgent', ar: 'آخر ٥ ثواني', en: 'Last 5 seconds', group: 'الكويز', groupEn: 'Quiz' },
    { id: 'timeup', ar: 'الوقت خلص', en: 'Time up', group: 'الكويز', groupEn: 'Quiz' },
    { id: 'streak', ar: 'سلسلة صح', en: 'Streak', group: 'الكويز', groupEn: 'Quiz' },
    { id: 'streak-break', ar: 'السلسلة اتقطعت', en: 'Streak broken', group: 'الكويز', groupEn: 'Quiz' },

    { id: 'coin', ar: 'كوين', en: 'Coin', group: 'مكافآت', groupEn: 'Rewards' },
    { id: 'coin-stack', ar: 'كوينز كتير', en: 'Coin stack', group: 'مكافآت', groupEn: 'Rewards' },
    { id: 'xp', ar: 'خبرة', en: 'XP', group: 'مكافآت', groupEn: 'Rewards' },
    { id: 'level-up', ar: 'مستوى جديد', en: 'Level up', group: 'مكافآت', groupEn: 'Rewards' },
    { id: 'pack-open', ar: 'فتح بوكس', en: 'Pack open', group: 'مكافآت', groupEn: 'Rewards' },
    { id: 'reveal-common', ar: 'ريفيل عادي', en: 'Reveal', group: 'مكافآت', groupEn: 'Rewards' },
    { id: 'reveal-rare', ar: 'ريفيل نادر', en: 'Rare reveal', group: 'مكافآت', groupEn: 'Rewards' },
    { id: 'reveal-legendary', ar: 'ريفيل أسطوري', en: 'Legendary reveal', group: 'مكافآت', groupEn: 'Rewards' },
    { id: 'unlock', ar: 'فتح حاجة جديدة', en: 'Unlock', group: 'مكافآت', groupEn: 'Rewards' },
    { id: 'achievement', ar: 'إنجاز', en: 'Achievement', group: 'مكافآت', groupEn: 'Rewards' },

    { id: 'win', ar: 'كسبت', en: 'Win', group: 'نهاية الجولة', groupEn: 'Round end' },
    { id: 'lose', ar: 'خسرت', en: 'Lose', group: 'نهاية الجولة', groupEn: 'Round end' },
    { id: 'draw', ar: 'تعادل', en: 'Draw', group: 'نهاية الجولة', groupEn: 'Round end' },

    { id: 'buy', ar: 'شراء', en: 'Buy', group: 'المتجر', groupEn: 'Shop' },
    { id: 'equip', ar: 'تجهيز', en: 'Equip', group: 'المتجر', groupEn: 'Shop' },
    { id: 'no-coins', ar: 'كوينز مش كفاية', en: 'Not enough coins', group: 'المتجر', groupEn: 'Shop' },

    { id: 'hit', ar: 'ضربة', en: 'Hit', group: 'معارك', groupEn: 'Battle' },
    { id: 'crit', ar: 'ضربة قوية', en: 'Critical hit', group: 'معارك', groupEn: 'Battle' },
    { id: 'hurt', ar: 'أتأذيت', en: 'Hurt', group: 'معارك', groupEn: 'Battle' },
    { id: 'shield', ar: 'درع', en: 'Shield', group: 'معارك', groupEn: 'Battle' },
    { id: 'heal', ar: 'علاج', en: 'Heal', group: 'معارك', groupEn: 'Battle' },
    { id: 'boom', ar: 'انفجار', en: 'Boom', group: 'معارك', groupEn: 'Battle' },

    { id: 'msg-send', ar: 'رسالة اتبعتت', en: 'Message sent', group: 'ناس', groupEn: 'People' },
    { id: 'msg-receive', ar: 'رسالة وصلت', en: 'Message received', group: 'ناس', groupEn: 'People' },
    { id: 'friend', ar: 'صاحب جديد', en: 'New friend', group: 'ناس', groupEn: 'People' },

    { id: 'bell', ar: 'جرس', en: 'Bell', group: 'الموسم', groupEn: 'Season' },
    { id: 'gift', ar: 'هدية', en: 'Gift', group: 'الموسم', groupEn: 'Season' },
    { id: 'snow', ar: 'تلج', en: 'Snow', group: 'الموسم', groupEn: 'Season' },

    { id: 'twist', ar: 'بلوت تويست', en: 'Plot twist', group: 'تستنج', groupEn: 'Testing' },
    { id: 'glitch', ar: 'جليتش', en: 'Glitch', group: 'تستنج', groupEn: 'Testing' }
  ];

  /* --------------------------------------------------------------------- play -- */
  function play(name) {
    if (!name || !CUES[name]) { return false; }
    if (isMuted()) { return false; }
    var t = Date.now();
    /* the same cue twice in one frame is always a double-bound handler */
    if (name === lastCue && t - lastCueAt < 45) { return false; }
    if (!ensure()) { return false; }
    resume();
    if (voices > MAX_VOICES) { return false; }
    lastCue = name;
    lastCueAt = t;
    try { CUES[name](); } catch (e) { return false; }
    return true;
  }

  /* ------------------------------------------------------- first interaction -- */
  function unlock() {
    interacted = true;
    if (ensure()) { resume(); }
    detach();
  }

  var FIRST = ['pointerdown', 'keydown', 'touchstart', 'mousedown'];
  function attach() {
    for (var i = 0; i < FIRST.length; i++) {
      document.addEventListener(FIRST[i], unlock, { capture: true, passive: true });
    }
  }
  function detach() {
    for (var i = 0; i < FIRST.length; i++) {
      document.removeEventListener(FIRST[i], unlock, { capture: true });
    }
  }

  /* ----------------------------------------------------------- the click layer -- */
  /* one listener covers every button, link, role=button, summary, checkbox and
     anything with an inline onclick, on every page. A cue that already played
     for this click (a correct answer, a coin) wins and the generic tap stays
     quiet, so nothing is heard twice. */
  function targetOf(node) {
    while (node && node !== document) {
      if (node.nodeType === 1) {
        if (node.hasAttribute && node.hasAttribute('data-sfx')) { return node; }
        var tag = node.tagName;
        if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY' || tag === 'LABEL') { return node; }
        if (tag === 'INPUT') {
          var ty = (node.type || '').toLowerCase();
          if (ty === 'submit' || ty === 'button' || ty === 'checkbox' || ty === 'radio') { return node; }
        }
        if (node.getAttribute) {
          var role = node.getAttribute('role');
          if (role === 'button' || role === 'tab' || role === 'option' || role === 'menuitem') { return node; }
          if (node.hasAttribute('onclick')) { return node; }
        }
      }
      node = node.parentNode;
    }
    return null;
  }

  function onClick(ev) {
    var el = targetOf(ev.target);
    if (!el) { return; }
    /* a cue already played for this same click (a correct answer, a coin):
       the generic tap stays quiet so nothing is heard twice */
    if (Date.now() - lastCueAt < 90) { return; }
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') { return; }
    var cue = el.getAttribute ? el.getAttribute('data-sfx') : null;
    if (cue === 'none') { return; }
    if (!cue) {
      var ty = (el.tagName === 'INPUT' && (el.type || '').toLowerCase()) || '';
      cue = (ty === 'checkbox' || ty === 'radio') ? 'tap-soft' : 'tap';
    }
    play(cue);
  }

  /* -------------------------------------------------------------------- volume -- */
  function getVolume() {
    if (window.ptSound && typeof window.ptSound.getVolume === 'function') {
      try { return window.ptSound.getVolume(); } catch (e) {}
    }
    return volume;
  }

  function setVolume(v) {
    v = Math.max(0, Math.min(1, isNaN(parseFloat(v)) ? DEFAULT_VOLUME : parseFloat(v)));
    volume = v;
    if (window.ptSound && typeof window.ptSound.setVolume === 'function') {
      try { window.ptSound.setVolume(v); } catch (e) {}
    }
    writeVol(v);
    if (master && ctx) {
      try { master.gain.setTargetAtTime(gainCurve(v), ctx.currentTime, 0.02); }
      catch (e) { master.gain.value = gainCurve(v); }
    }
    try { document.dispatchEvent(new CustomEvent('pt-sfx-volume', { detail: { volume: v } })); } catch (e) {}
    return v;
  }

  /* ------------------------------------------------------------------ controls -- */
  var STYLE_ID = 'pt-sfx-style';
  function styles() {
    if (document.getElementById(STYLE_ID)) { return; }
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = [
      '.pt-sfx-ctl{display:inline-flex;align-items:center;gap:6px;position:relative;font-family:Cairo,system-ui,sans-serif;direction:ltr}',
      '.pt-sfx-btn{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;padding:0;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#EDEAF7;cursor:pointer;line-height:0;transition:background .15s,border-color .15s,transform .12s}',
      '.pt-sfx-btn:hover{background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.3)}',
      '.pt-sfx-btn:active{transform:scale(.94)}',
      '.pt-sfx-btn.is-muted{color:#FF6B84;border-color:rgba(255,61,94,.45)}',
      '.pt-sfx-btn svg{width:20px;height:20px;display:block}',
      '.pt-sfx-pop{position:absolute;bottom:calc(100% + 8px);right:0;z-index:99999;display:flex;align-items:center;gap:8px;padding:9px 11px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:#151726;box-shadow:0 14px 34px rgba(0,0,0,.5)}',
      '.pt-sfx-pop[hidden]{display:none}',
      '.pt-sfx-pop.is-inline{position:static;bottom:auto;right:auto;box-shadow:none;border:0;background:transparent;padding:0;flex:1}',
      '.pt-sfx-pop.is-inline input[type=range]{flex:1;width:auto}',
      '.pt-sfx-ctl.is-inline{width:100%;gap:10px}',
      '.pt-sfx-pop input[type=range]{width:112px;accent-color:#7C3AED;cursor:pointer}',
      '.pt-sfx-pct{font-size:12px;font-weight:800;color:#A9A3C2;min-width:34px;text-align:right}',
      '.pt-sfx-btn.pt-sfx-round{width:44px;height:44px;border-radius:50%}',
      /* inside the quiz play cluster the control keeps the cluster's own size */
      '.pt-sfx-btn.pt-play-round{width:38px;height:38px;border-radius:50%;background:#14121F;border:1px solid rgba(255,255,255,.18)}',
      '.pt-sfx-btn.pt-play-round svg{width:20px;height:20px}',
      '@media (max-width:640px){.pt-sfx-btn.pt-play-round{width:32px;height:32px}.pt-sfx-btn.pt-play-round svg{width:17px;height:17px}}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(s);
  }

  var ICON_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.4h3.2L12 5.6v12.8L7.2 14.6H4z"/><path d="M15.6 8.8a4.6 4.6 0 0 1 0 6.4"/><path d="M18.2 6.2a8.2 8.2 0 0 1 0 11.6"/></svg>';
  var ICON_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.4h3.2L12 5.6v12.8L7.2 14.6H4z"/><path d="m16 9.6 5 5"/><path d="m21 9.6-5 5"/></svg>';
  var ICON_SLIDER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h9"/><path d="M17 7h3"/><circle cx="15" cy="7" r="2"/><path d="M4 17h3"/><path d="M11 17h9"/><circle cx="9" cy="17" r="2"/></svg>';

  function lang() {
    try { return localStorage.getItem('lang') === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; }
  }

  /* a small speaker button; mode 'both' adds a slider beside it */
  function mountControl(host, opts) {
    if (!host) { return null; }
    opts = opts || {};
    styles();
    var mode = opts.mode || 'both';
    var wrap = document.createElement('div');
    wrap.className = 'pt-sfx-ctl';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pt-sfx-btn' + (opts.round ? ' pt-sfx-round' : '');
    if (opts.buttonClass) { btn.className += ' ' + opts.buttonClass; }
    if (mode === 'volume') { btn.innerHTML = ICON_SLIDER; }
    wrap.appendChild(btn);

    var pop = null;
    if (mode !== 'mute') {
      pop = document.createElement('div');
      pop.className = 'pt-sfx-pop';
      pop.hidden = true;
      if (opts.inline) { pop.hidden = false; pop.classList.add('is-inline'); wrap.classList.add('is-inline'); }
      var range = document.createElement('input');
      range.type = 'range';
      range.min = '0';
      range.max = '100';
      range.step = '5';
      range.setAttribute('aria-label', lang() === 'en' ? 'Sound volume' : 'مستوى الصوت');
      var pct = document.createElement('span');
      pct.className = 'pt-sfx-pct';
      pop.appendChild(range);
      pop.appendChild(pct);
      wrap.appendChild(pop);

      var paintRange = function () {
        var v = Math.round(getVolume() * 100);
        range.value = String(v);
        pct.textContent = v + '%';
      };
      paintRange();
      range.addEventListener('input', function () { setVolume(parseFloat(range.value) / 100); paintRange(); });
      range.addEventListener('change', function () {
        /* a short confirmation at the new level, so the slider is audible */
        play('tap-soft');
        paintRange();
      });
      document.addEventListener('pt-sfx-volume', paintRange);
    }

    var paintBtn = function () {
      var muted = isMuted();
      var label = muted
        ? (lang() === 'en' ? 'Unmute' : 'إلغاء كتم الصوت')
        : (lang() === 'en' ? 'Mute' : 'كتم الصوت');
      if (mode !== 'volume') { btn.innerHTML = muted ? ICON_OFF : ICON_ON; }
      btn.classList.toggle('is-muted', muted);
      btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      btn.setAttribute('aria-label', mode === 'volume'
        ? (lang() === 'en' ? 'Sound volume' : 'مستوى الصوت')
        : label);
      btn.title = mode === 'volume'
        ? (lang() === 'en' ? 'Sound volume' : 'مستوى الصوت')
        : label;
    };
    paintBtn();

    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (mode === 'volume' || (opts.inline && pop)) {
        if (pop && !opts.inline) { pop.hidden = !pop.hidden; }
        return;
      }
      setMuted(!isMuted());
      paintBtn();
      if (!isMuted()) { play('toggle-on'); }
    });

    document.addEventListener('pt-sound-change', function () { paintBtn(); });

    /* a click anywhere else closes the slider */
    if (pop) {
      document.addEventListener('click', function (ev) {
        if (pop.hidden) { return; }
        if (wrap.contains(ev.target)) { return; }
        pop.hidden = true;
      });
    }

    host.appendChild(wrap);
    return { el: wrap, button: btn, refresh: paintBtn };
  }

  /* --------------------------------------------------------------------- start -- */
  attach();
  document.addEventListener('click', onClick);

  window.ptSfx = {
    play: play,
    has: function (name) { return !!CUES[name]; },
    cues: function () { return CATALOG.slice(); },
    getVolume: getVolume,
    setVolume: setVolume,
    isMuted: isMuted,
    setMuted: setMuted,
    toggle: function () { return setMuted(!isMuted()); },
    mountControl: mountControl,
    unlock: unlock,
    /* the device is open and the visitor has interacted: used by tests */
    ready: function () { return !!ctx && !isMuted(); }
  };
})();
