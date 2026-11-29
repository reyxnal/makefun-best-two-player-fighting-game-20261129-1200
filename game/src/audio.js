// audio.js — original WebAudio synth effects for Ember Clash.
// Every sound is generated; no audio files are loaded.

let audioCtx = null;

export function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioCtx = new Ctor();
  return audioCtx;
}

function tone(freqStart, freqEnd, seconds, type, gainPeak) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + seconds);
  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

function noiseBurst(seconds, gainPeak, filterFreq) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(now);
}

export function playSwing() {
  noiseBurst(0.09, 0.08, 2400);
}

export function playHit(heavy) {
  tone(heavy ? 150 : 220, 52, heavy ? 0.24 : 0.13, 'triangle', heavy ? 0.52 : 0.32);
  noiseBurst(heavy ? 0.18 : 0.09, heavy ? 0.3 : 0.18, 1200);
}

export function playBlock() {
  tone(620, 420, 0.09, 'square', 0.14);
  noiseBurst(0.05, 0.08, 3200);
}

export function playShoot() {
  tone(880, 240, 0.2, 'sawtooth', 0.16);
}

export function playDash() {
  noiseBurst(0.12, 0.06, 1800);
}

export function playKo() {
  tone(300, 40, 0.7, 'triangle', 0.55);
  noiseBurst(0.5, 0.35, 700);
}

export function playUiMove() {
  tone(520, 520, 0.05, 'square', 0.08);
}

export function playUiConfirm() {
  tone(660, 990, 0.12, 'square', 0.12);
}

export function playRoundBell() {
  tone(1180, 1180, 0.35, 'sine', 0.22);
  tone(1770, 1770, 0.25, 'sine', 0.1);
}
