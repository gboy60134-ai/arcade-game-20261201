/* EMBERFALL audio — synthesized WebAudio SFX. No audio files, no network.
   Catch blips rise in pitch with the combo; shards crash; dash whooshes. */
'use strict';

/* The one audio engine. Lazily creates its AudioContext on the first user
   gesture (browsers block audio before interaction), and stays silent when
   muted or when no context exists yet. */
const EmberAudio = (function () {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensureContext();
    if (!c || muted) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    const c = ensureContext();
    if (!c || muted) return;
    const t0 = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    /* Call from any user gesture so the context is allowed to start. */
    unlock() { ensureContext(); },

    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },

    /* Pitch climbs with the combo: the hotter the run, the brighter the blip. */
    catchEmber(combo) {
      const step = Math.min(combo, 20);
      tone(520 + step * 22, 0.12, 'sine', 0.35, 780 + step * 22);
    },
    catchNova() {
      tone(660, 0.1, 'triangle', 0.3);
      setTimeout(() => tone(880, 0.1, 'triangle', 0.3), 70);
      setTimeout(() => tone(1320, 0.16, 'triangle', 0.3), 140);
    },
    shardBreak() {
      noise(0.18, 0.4, 3200);
      tone(220, 0.14, 'square', 0.18, 90);
    },
    /* The sound of losing a flame: a low saw falling away under noise. */
    shardHit() {
      noise(0.35, 0.5, 900);
      tone(180, 0.4, 'sawtooth', 0.3, 55);
    },
    dash() {
      noise(0.16, 0.25, 5200);
      tone(300, 0.16, 'sine', 0.15, 900);
    },
    waveClear() {
      tone(523, 0.12, 'triangle', 0.3);
      setTimeout(() => tone(784, 0.2, 'triangle', 0.3), 110);
    },
    waveStart() {
      tone(392, 0.1, 'triangle', 0.25);
      setTimeout(() => tone(523, 0.14, 'triangle', 0.25), 90);
    },
    gameOver() {
      const notes = [392, 330, 262, 196];
      notes.forEach((n, i) => setTimeout(() => tone(n, 0.34, 'triangle', 0.28), i * 170));
    },
    click() { tone(700, 0.06, 'sine', 0.2); },
  };
})();
