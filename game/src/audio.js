// Sound — one clear job: tiny synthesised effects, no audio files.
// WebAudio only; every call is guarded so a missing AudioContext never
// breaks the game (headless screenshots run silent).
let ctx = null;
let muted = false;

export function setMuted(m) { muted = !!m; }
export function isMuted() { return muted; }

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    if (c.state === 'suspended') void c.resume();
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Sound never blocks play.
  }
}

// Named effects, one per game moment.
export const sfx = {
  plant() { tone(420, 0.09, 'triangle', 0.1); tone(640, 0.12, 'triangle', 0.08, 0.06); },
  water() { tone(900, 0.16, 'sine', 0.05, 0, 300); tone(700, 0.2, 'sine', 0.04, 0.08, 260); },
  harvest() { tone(523, 0.1, 'triangle', 0.12); tone(659, 0.1, 'triangle', 0.12, 0.07); tone(784, 0.16, 'triangle', 0.12, 0.14); },
  coin() { tone(988, 0.09, 'square', 0.05); tone(1319, 0.18, 'square', 0.05, 0.07); },
  till() { tone(180, 0.08, 'sawtooth', 0.05); },
  error() { tone(160, 0.15, 'sawtooth', 0.06, 0, 110); },
  day() { tone(392, 0.12, 'triangle', 0.1); tone(523, 0.12, 'triangle', 0.1, 0.1); tone(659, 0.2, 'triangle', 0.1, 0.2); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.12)); },
};
