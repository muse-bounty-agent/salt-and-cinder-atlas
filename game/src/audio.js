// audio.js — every sound is synthesised live with WebAudio: sword swishes,
// scorpion clicks, the chime of a Sun Core, wind over the salt, and a slow
// plucked-string loop that follows the time of day. No audio files, so the
// game stays a handful of static files and plays fully offline.

let ctx = null, master = null, muted = false, musicTimer = 0, noteStep = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    startWind();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol, filterFreq, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

function startWind() {
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 6; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.16;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain); lfoGain.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(master); src.start(); lfo.start();
}

export const sfx = {
  swing() { noise(0.16, 0.25, 1800); },
  hit() { tone(180, 0.12, 'square', 0.12, 90); noise(0.08, 0.15, 900); },
  hurt() { tone(320, 0.2, 'sawtooth', 0.14, 140); },
  pickup() { tone(880, 0.12, 'sine', 0.16); tone(1320, 0.18, 'sine', 0.14, null, 0.07); },
  fruit() { tone(660, 0.14, 'triangle', 0.2, 990); },
  core() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'sine', 0.2, null, i * 0.12)); },
  talk() { tone(520, 0.07, 'triangle', 0.1, 620); },
  board() { noise(0.3, 0.2, 600); tone(240, 0.25, 'triangle', 0.12, 360); },
  slam() { tone(70, 0.35, 'sine', 0.4, 40); noise(0.25, 0.3, 240); },
  spit() { tone(900, 0.16, 'sine', 0.1, 300); },
  die() { tone(200, 0.5, 'sawtooth', 0.16, 60); },
  win() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.7, 'triangle', 0.2, null, i * 0.16)); },
  upgrade() { tone(440, 0.15, 'square', 0.1); tone(660, 0.2, 'square', 0.1, null, 0.1); tone(880, 0.3, 'square', 0.1, null, 0.2); },
};

// A sparse desert scale, plucked. Called from the game loop with dt.
const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3];
const MELODY = [0, 2, 4, 3, 2, 1, 2, 0, 4, 5, 4, 2, 3, 2, 1, -1];
export function updateMusic(dt, playing) {
  if (!ctx || muted || !playing) return;
  musicTimer -= dt;
  if (musicTimer <= 0) {
    musicTimer = 0.62;
    const n = MELODY[noteStep++ % MELODY.length];
    if (n >= 0) tone(SCALE[n], 0.55, 'triangle', 0.055);
    if (noteStep % 8 === 0) tone(110, 1.6, 'sine', 0.07);
  }
}
