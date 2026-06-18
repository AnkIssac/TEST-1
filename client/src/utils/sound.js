// Synthesized sound effects via the Web Audio API — no audio files needed.
// Every key moment calls playSound(name). Sounds are generated on the fly
// (oscillators + noise + filters + envelopes) so they work offline and add zero
// asset weight. Mobile browsers suspend audio until a gesture, so primeAudio()
// is called on the first tap (join / create room).

let audioCtx = null;
let master = null;
let enabled = (() => {
  try {
    return localStorage.getItem('ql_muted') !== '1';
  } catch (e) {
    return true;
  }
})();

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
    master = audioCtx.createGain();
    master.gain.value = 0.5;
    master.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function noiseBuffer(ctx, dur) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

// A single enveloped oscillator tone.
function tone(ctx, { type = 'sine', from, to, t0, dur, vol = 0.3, dest }) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to && to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(dest || master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// ---- Individual effects ----

function whipCrack(ctx) {
  const t = ctx.currentTime;
  // bandpass noise sweeping up fast then down — the "crack"
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, 0.3);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 1.6;
  bp.frequency.setValueAtTime(500, t);
  bp.frequency.exponentialRampToValueAtTime(7000, t + 0.07);
  bp.frequency.exponentialRampToValueAtTime(900, t + 0.2);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.7, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  src.connect(bp);
  bp.connect(g);
  g.connect(master);
  src.start(t);
  src.stop(t + 0.3);
  // tonal whoosh underneath
  tone(ctx, { type: 'sawtooth', from: 1400, to: 180, t0: t, dur: 0.13, vol: 0.25 });
}

function sparkle(ctx, t0) {
  // quick ascending arpeggio of bright blips
  const notes = [880, 1175, 1568, 2093];
  notes.forEach((f, i) => tone(ctx, { type: 'triangle', from: f, to: f, t0: t0 + i * 0.06, dur: 0.12, vol: 0.18 }));
}

function pop(ctx, base = 480) {
  const t = ctx.currentTime;
  tone(ctx, { type: 'sine', from: base, to: base * 2.2, t0: t, dur: 0.1, vol: 0.32 });
}

function boop(ctx) {
  const t = ctx.currentTime;
  tone(ctx, { type: 'triangle', from: 520, to: 780, t0: t, dur: 0.12, vol: 0.3 });
}

function whoosh(ctx) {
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, 0.5);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(300, t);
  lp.frequency.exponentialRampToValueAtTime(3500, t + 0.25);
  lp.frequency.exponentialRampToValueAtTime(500, t + 0.5);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.4, t + 0.18);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  src.connect(lp);
  lp.connect(g);
  g.connect(master);
  src.start(t);
  src.stop(t + 0.5);
}

function fanfare(ctx, big = false) {
  const t = ctx.currentTime;
  const seq = big ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
  seq.forEach((f, i) => {
    tone(ctx, { type: 'square', from: f, to: f, t0: t + i * 0.11, dur: 0.18, vol: 0.16 });
    tone(ctx, { type: 'triangle', from: f / 2, to: f / 2, t0: t + i * 0.11, dur: 0.2, vol: 0.12 });
  });
  if (big) {
    // final shimmer
    sparkle(ctx, t + seq.length * 0.11);
  }
}

function tick(ctx) {
  const t = ctx.currentTime;
  tone(ctx, { type: 'square', from: 1200, to: 1200, t0: t, dur: 0.05, vol: 0.18 });
}

/**
 * Central sound hook.
 */
export function playSound(name) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    switch (name) {
      case 'quiplash':
        whipCrack(ctx);
        sparkle(ctx, ctx.currentTime + 0.15);
        break;
      case 'whoosh':
      case 'image_reveal':
        whoosh(ctx);
        break;
      case 'vote_cast':
        pop(ctx, 560);
        break;
      case 'submit':
        boop(ctx);
        break;
      case 'join':
        pop(ctx, 420);
        break;
      case 'timer_warning':
        tick(ctx);
        break;
      case 'round_end':
        fanfare(ctx, false);
        break;
      case 'winner':
        fanfare(ctx, true);
        break;
      case 'reveal':
        pop(ctx, 360);
        break;
      default:
        break;
    }
  } catch (e) {
    /* never let audio crash the UI */
  }
}

export function setSoundEnabled(v) {
  enabled = !!v;
  try {
    localStorage.setItem('ql_muted', enabled ? '0' : '1');
  } catch (e) {
    /* ignore */
  }
  if (!enabled) stopMusic();
}

export function getSoundEnabled() {
  return enabled;
}

// ---- Background music: a slow, soft looping chord pad ----
let musicTimer = null;
let musicGain = null;
let chordIdx = 0;
const CHORDS = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0], // Am7
  [174.61, 220.0, 261.63, 349.23], // Fmaj7
  [196.0, 246.94, 293.66, 392.0], // G
];

function playChord(ctx) {
  const t = ctx.currentTime;
  CHORDS[chordIdx].forEach((f) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.9);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.7);
    osc.connect(g);
    g.connect(musicGain);
    osc.start(t);
    osc.stop(t + 3.9);
  });
  chordIdx = (chordIdx + 1) % CHORDS.length;
}

export function startMusic() {
  const ctx = getCtx();
  if (!ctx || musicTimer) return;
  if (!musicGain) {
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.6;
    musicGain.connect(master);
  }
  chordIdx = 0;
  playChord(ctx);
  musicTimer = setInterval(() => playChord(ctx), 3700);
}

export function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

export function isMusicOn() {
  return !!musicTimer;
}

// Call once on the first user gesture so mobile browsers allow audio later.
export function primeAudio() {
  getCtx();
}
