// Sound hooks. Every key moment calls playSound(name). Only the timer-warning
// beep is actually implemented (via the Web Audio API) per requirements; the
// rest are placeholder hooks ready to be wired to real audio assets.

let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  // Mobile browsers suspend the context until a user gesture; try to resume.
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function beep(frequency = 880, duration = 0.14, volume = 0.18) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.value = frequency;
  gain.gain.value = volume;
  osc.connect(gain);
  gain.connect(ctx.destination);
  const now = ctx.currentTime;
  osc.start(now);
  // Quick fade-out to avoid clicks.
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.stop(now + duration);
}

/**
 * Central sound hook. The timer warning produces a real beep; other names are
 * placeholders that simply log in development.
 */
export function playSound(name) {
  switch (name) {
    case 'timer_warning':
      beep(880, 0.12, 0.2);
      break;
    case 'quiplash':
      // celebratory placeholder double-beep
      beep(660, 0.12, 0.18);
      setTimeout(() => beep(990, 0.18, 0.18), 130);
      break;
    case 'vote_cast':
    case 'round_end':
    case 'winner':
    case 'submit':
    default:
      if (import.meta && import.meta.env && import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.debug(`[playSound] ${name}`);
      }
      break;
  }
}

// Call once on first user gesture so mobile browsers allow audio later.
export function primeAudio() {
  getCtx();
}
