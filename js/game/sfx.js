/**
 * sfx.js — zero-dependency Web Audio sound effects.
 *
 * All game sounds are synthesized at runtime with the browser's
 * AudioContext (no audio files, no network). The context is created
 * lazily and unlocked on the first user pointerdown, as required by
 * mobile autoplay policies. A small mute toggle is exposed for the
 * mission topbar.
 */

let ctx = null;
let muted = false;
let unlockBound = false;

/** Create/resume the AudioContext on first use. */
function ensureCtx() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Unlock audio on the first user gesture (autoplay policy). */
function unlock() {
  ensureCtx();
}

function bindUnlockOnce() {
  if (unlockBound) return;
  unlockBound = true;
  window.addEventListener('pointerdown', unlock, { once: true, capture: true });
}

/**
 * Play a single synthesized tone.
 * @param {number} freq Hz
 * @param {number} startAt seconds offset from now
 * @param {number} duration seconds
 * @param {Object} [opts]
 * @param {OscillatorType} [opts.type]
 * @param {number} [opts.gain] peak volume 0..1
 */
function tone(freq, startAt, duration, { type = 'sine', gain = 0.18 } = {}) {
  const c = ensureCtx();
  if (!c) return;
  bindUnlockOnce();

  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;

  const t0 = c.currentTime + startAt;
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(amp).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

/** A quick upward "whoosh" sweep (used inside transitions). */
function sweep(fromFreq, toFreq, startAt, duration, { gain = 0.1, type = 'sine' } = {}) {
  const c = ensureCtx();
  if (!c) return;

  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  const t0 = c.currentTime + startAt;
  osc.frequency.setValueAtTime(fromFreq, t0);
  osc.frequency.exponentialRampToValueAtTime(toFreq, t0 + duration);

  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.04);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(amp).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export const SFX = {
  /** Soft tactile pop — tapping items, toggling, clicking buttons. */
  playPop() {
    tone(520, 0, 0.09, { type: 'triangle', gain: 0.16 });
    tone(340, 0.03, 0.07, { type: 'sine', gain: 0.1 });
  },

  /** Bright ascending two-note chime — correct sorts/answers/feeds. */
  playSuccess() {
    tone(660, 0, 0.14, { type: 'triangle', gain: 0.16 });
    tone(880, 0.11, 0.2, { type: 'triangle', gain: 0.16 });
  },

  /** Magical rising shimmer + whoosh — trail scene transitions. */
  playSparkleTransition() {
    sweep(300, 1400, 0, 0.5, { gain: 0.08, type: 'sine' });
    // rising shimmer of quick high pings
    [784, 988, 1175, 1319, 1568].forEach((f, i) => {
      tone(f, 0.06 * i, 0.16, { type: 'sine', gain: 0.09 });
    });
  },

  /** Gentle low double-thud — wrong choices. */
  playError() {
    tone(196, 0, 0.13, { type: 'sine', gain: 0.16 });
    tone(147, 0.14, 0.18, { type: 'sine', gain: 0.16 });
  },

  /** Celebratory 4-note triad — mission completion. */
  playFanfare() {
    const notes = [523, 659, 784, 1047]; // C5 E5 G5 C6
    notes.forEach((f, i) => {
      tone(f, 0.12 * i, 0.22, { type: 'triangle', gain: 0.16 });
    });
    tone(1319, 0.5, 0.4, { type: 'triangle', gain: 0.12 });
  },

  /** Rushing-waterfall swell (filtered white noise) + shimmering bell chord. */
  playWaterfall() {
    const c = ensureCtx();
    if (!c) return;

    // filtered white-noise water rush
    const duration = 2.4;
    const bufferSize = Math.floor(c.sampleRate * duration);
    const noiseBuffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = c.createBufferSource();
    noise.buffer = noiseBuffer;

    // low-pass filter keeps it sounding like rushing water, not static
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, c.currentTime);
    filter.frequency.linearRampToValueAtTime(1400, c.currentTime + 0.7);
    filter.frequency.linearRampToValueAtTime(900, c.currentTime + duration);

    const amp = c.createGain();
    amp.gain.setValueAtTime(0, c.currentTime);
    amp.gain.linearRampToValueAtTime(0.06, c.currentTime + 0.5);
    amp.gain.linearRampToValueAtTime(0.04, c.currentTime + 1.4);
    amp.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration);

    noise.connect(filter).connect(amp).connect(c.destination);
    noise.start();
    noise.stop(c.currentTime + duration);

    // gentle shimmering bell chord on top
    const bells = [880, 1175, 1319]; // A5 D5(+oct) E6
    bells.forEach((f, i) => {
      tone(f, 0.25 + 0.18 * i, 0.9, { type: 'sine', gain: 0.07 });
    });
  },

  /** Camera shutter click — photo hunt snapshots. */
  playCamera() {
    // quick mechanical double-click: high blip + low snap
    tone(1400, 0, 0.03, { type: 'square', gain: 0.1 });
    tone(700, 0.04, 0.05, { type: 'square', gain: 0.12 });
    tone(300, 0.08, 0.06, { type: 'triangle', gain: 0.1 });
  },

  /** True when sounds are muted. */
  isMuted() {
    return muted;
  },

  /** Toggle mute; returns the new muted state. */
  toggleMute() {
    muted = !muted;
    return muted;
  },
};

// kick off the unlock listener as soon as the module loads
bindUnlockOnce();
