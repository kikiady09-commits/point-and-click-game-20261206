// Tiny synthesized sounds, made with the Web Audio API: no sound files, no network.
// The context is created on the first user gesture; screenshot staging stays silent.

let context = null;

export function ensureAudio() {
  if (context) return context;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    context = new Ctor();
  } catch {
    context = null;
  }
  return context;
}

function tone(freq, at, dur, type, gain) {
  if (!context) return;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0, context.currentTime + at);
  amp.gain.linearRampToValueAtTime(gain, context.currentTime + at + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + at + dur);
  osc.connect(amp);
  amp.connect(context.destination);
  osc.start(context.currentTime + at);
  osc.stop(context.currentTime + at + dur + 0.05);
}

export function playClick() {
  ensureAudio();
  tone(620, 0, 0.07, 'sine', 0.08);
}

export function playPickup() {
  ensureAudio();
  tone(523, 0, 0.12, 'triangle', 0.12);
  tone(784, 0.07, 0.16, 'triangle', 0.12);
}

export function playUnlock() {
  ensureAudio();
  tone(180, 0, 0.1, 'square', 0.07);
  tone(140, 0.09, 0.14, 'square', 0.07);
  tone(880, 0.2, 0.18, 'triangle', 0.1);
}

export function playWin() {
  ensureAudio();
  [523, 659, 784, 1047].forEach((freq, i) => tone(freq, i * 0.12, 0.3, 'triangle', 0.12));
}

export function playTalk() {
  ensureAudio();
  tone(440, 0, 0.06, 'sine', 0.05);
  tone(554, 0.05, 0.06, 'sine', 0.05);
}
