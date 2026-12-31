// All sound is synthesised with WebAudio — no audio files, no network.
// Granite clack, ice rumble while a stone runs, brush swish, scoring chime.
let ctx = null, master = null, muted = false;
let slideNodes = null, sweepNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function noiseBuffer(seconds = 1) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}
function loopNoise(filterType, freq, gainValue) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(2); src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType; filter.frequency.value = freq;
  const gain = ctx.createGain(); gain.gain.value = 0;
  src.connect(filter).connect(gain).connect(master);
  src.start();
  gain.gain.linearRampToValueAtTime(gainValue, ctx.currentTime + 0.15);
  return { src, gain, filter };
}
function stopLoop(nodes) {
  if (!nodes || !ctx) return;
  nodes.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.18);
  const src = nodes.src;
  setTimeout(() => { try { src.stop(); } catch { /* already stopped */ } }, 260);
}
/** Ice rumble under a running stone; call with speed each frame, 0 to stop. */
export function slideSound(speed) {
  if (!ctx) return;
  if (speed > 8) {
    if (!slideNodes) slideNodes = loopNoise('lowpass', 420, 0.05);
    slideNodes.gain.gain.value = Math.min(0.11, speed / 3200);
    slideNodes.filter.frequency.value = 260 + speed * 1.4;
  } else if (slideNodes) { stopLoop(slideNodes); slideNodes = null; }
}
export function sweepSound(on) {
  if (!ctx) return;
  if (on && !sweepNodes) sweepNodes = loopNoise('bandpass', 2600, 0.055);
  if (!on && sweepNodes) { stopLoop(sweepNodes); sweepNodes = null; }
}
/** The granite crack of a takeout, scaled by impact strength. */
export function clack(strength = 0.5) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(0.12);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = 2100; filter.Q.value = 2.2;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.12 + strength * 0.5, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
  const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = 1180;
  const og = ctx.createGain();
  og.gain.setValueAtTime(strength * 0.08, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  osc.connect(og).connect(master); osc.start(t); osc.stop(t + 0.1);
}
function tone(freq, at, dur, gainValue = 0.12, type = 'triangle') {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator(); osc.type = type; osc.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(gainValue, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(master); osc.start(t); osc.stop(t + dur + 0.05);
}
export function releaseSound() { if (ctx) tone(196, 0, 0.25, 0.07, 'sine'); }
export function scoreChime(points) {
  if (!ctx) return;
  [523.25, 659.25, 783.99, 1046.5].slice(0, 2 + Math.min(2, points))
    .forEach((f, i) => tone(f, i * 0.11, 0.5, 0.1));
}
export function fanfare(win) {
  if (!ctx) return;
  const notes = win ? [392, 523.25, 659.25, 783.99, 1046.5] : [392, 329.63, 261.63];
  notes.forEach((f, i) => tone(f, i * 0.16, 0.7, 0.11));
}
