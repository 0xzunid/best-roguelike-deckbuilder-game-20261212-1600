// audio.js — WebAudio synth only: card swishes, hits, chimes and a low
// flooded-archive drone. No audio files, nothing loads over the network.

let ctx = null;
let muted = false;
let droneNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  if (ctx) startDrone();
  return ctx;
}
export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function noise(dur, gain = 0.08, freq = 1200, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const amp = ctx.createGain(); amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}
function startDrone() {
  if (!ctx || droneNodes) return;
  const amp = ctx.createGain(); amp.gain.value = 0.018;
  const a = ctx.createOscillator(); a.type = 'sine'; a.frequency.value = 55;
  const b = ctx.createOscillator(); b.type = 'triangle'; b.frequency.value = 82.4;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoAmp = ctx.createGain(); lfoAmp.gain.value = 0.008;
  lfo.connect(lfoAmp).connect(amp.gain);
  a.connect(amp); b.connect(amp); amp.connect(ctx.destination);
  a.start(); b.start(); lfo.start();
  droneNodes = { a, b, lfo, amp };
}

export const sfx = {
  play() { noise(0.14, 0.07, 1800); tone(520, 0.1, 'triangle', 0.05, 760); },
  hit() { noise(0.12, 0.14, 700); tone(160, 0.16, 'square', 0.06, 70); },
  block() { tone(300, 0.12, 'triangle', 0.09, 210); noise(0.06, 0.05, 2400); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.08, 110); },
  heal() { tone(523, 0.18, 'sine', 0.08); tone(784, 0.24, 'sine', 0.08, null, 0.09); },
  coin() { tone(988, 0.09, 'square', 0.05); tone(1319, 0.16, 'square', 0.05, null, 0.07); },
  turn() { tone(392, 0.12, 'triangle', 0.07); tone(587, 0.14, 'triangle', 0.06, null, 0.08); },
  kill() { noise(0.3, 0.12, 500); tone(320, 0.35, 'triangle', 0.09, 60); },
  select() { tone(660, 0.06, 'sine', 0.04); },
  denied() { tone(140, 0.14, 'square', 0.06, 110); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, null, i * 0.12)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.09, null, i * 0.16)); },
};
