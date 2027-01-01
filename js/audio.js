// All sound is synthesised. The music is a minuet with two ends of its own: when you're losing,
// the same tune is played upside down (each bar mirrored around the third of its chord) in the minor.
let ctx, master, musicBus, sfxBus, noise, timer, bar = 0, nextBar = 0;
const on = { sound: true, music: true };
let low = false;

export function configure(o) {
  Object.assign(on, o);
  if (sfxBus) sfxBus.gain.value = on.sound ? 0.9 : 0;
  if (ctx) on.music ? startMusic() : stopMusic();
}
export function setMood(losing) { low = losing; }
export function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createDynamicsCompressor(); master.connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.16; musicBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = on.sound ? 0.9 : 0; sfxBus.connect(master);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
  if (on.music) startMusic();
}

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
function tone({ f, to, type = 'sine', at = 0, dur = 0.2, vol = 0.3, bus = sfxBus, attack = 0.004 }) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
function hiss({ at = 0, dur = 0.12, vol = 0.3, from = 2000, to = 600, q = 0.8, type = 'bandpass' }) {
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(from, t); b.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b); b.connect(g); g.connect(sfxBus); s.start(t, Math.random() * 0.5, dur + 0.02);
}
function pluck(midi, t, vol, dur = 0.7) { // a small harpsichord
  const g = ctx.createGain(), b = ctx.createBiquadFilter();
  b.type = 'lowpass'; b.frequency.setValueAtTime(5200, t); b.frequency.exponentialRampToValueAtTime(700, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  for (const [type, det, v] of [['sawtooth', -4, 0.5], ['square', 5, 0.25]]) {
    const o = ctx.createOscillator(), og = ctx.createGain(); og.gain.value = v;
    o.type = type; o.frequency.value = hz(midi); o.detune.value = det; o.connect(og); og.connect(b); o.start(t); o.stop(t + dur + 0.02);
  }
  b.connect(g); g.connect(musicBus);
}

const SFX = {
  tap: () => hiss({ dur: 0.04, vol: 0.18, from: 3200, to: 2200 }),
  deal: (i = 0) => hiss({ dur: 0.1, vol: 0.28, from: 1400 + i * 250, to: 4200 }),
  play: () => hiss({ dur: 0.09, vol: 0.22, from: 2600, to: 900 }),
  hit: (n = 3) => { tone({ f: 190 - Math.min(n, 12) * 6, to: 60, type: 'triangle', dur: 0.14, vol: 0.5 }); hiss({ dur: 0.07, vol: 0.35, from: 1800, to: 400 }); },
  // every further turn in the same row climbs a step
  turn: (n = 0) => { const r = [62, 66, 69, 74, 78, 81, 86][Math.min(n, 6)]; hiss({ dur: 0.22, vol: 0.2, from: 500, to: 4200 }); [0, 4, 7].forEach((x, i) => tone({ f: hz(r + x), type: 'triangle', at: 0.1 + i * 0.055, dur: 0.4, vol: 0.2 })); },
  betray: () => [69, 65, 62, 56].forEach((m, i) => tone({ f: hz(m), type: 'sawtooth', at: i * 0.06, dur: 0.22, vol: 0.1 })),
  hurt: (n = 3) => { tone({ f: 130, to: 38, type: 'sawtooth', dur: 0.2 + Math.min(n, 12) * 0.012, vol: 0.28 }); hiss({ dur: 0.16, vol: 0.5, from: 900, to: 120, type: 'lowpass' }); },
  guard: () => { tone({ f: 1180, type: 'square', dur: 0.06, vol: 0.06 }); tone({ f: 1770, type: 'triangle', dur: 0.22, vol: 0.13 }); },
  block: () => { tone({ f: 620, to: 520, type: 'square', dur: 0.08, vol: 0.09 }); tone({ f: 1480, type: 'triangle', dur: 0.14, vol: 0.12 }); },
  heal: () => [74, 78, 81].forEach((m, i) => tone({ f: hz(m), at: i * 0.07, dur: 0.35, vol: 0.14 })),
  gain: () => tone({ f: 330, to: 500, type: 'triangle', dur: 0.12, vol: 0.14 }),
  miss: () => hiss({ dur: 0.18, vol: 0.2, from: 900, to: 5000, q: 3 }),
  win: () => [62, 66, 69, 74, 78, 81].forEach((m, i) => tone({ f: hz(m), type: 'triangle', at: i * 0.08, dur: 0.55, vol: 0.18 })),
  lose: () => [62, 58, 55, 50, 46, 38].forEach((m, i) => tone({ f: hz(m), type: 'sawtooth', at: i * 0.15, dur: 0.5, vol: 0.09 })),
  law: () => { tone({ f: 90, to: 50, type: 'triangle', dur: 0.2, vol: 0.6 }); tone({ f: 90, to: 50, type: 'triangle', at: 0.22, dur: 0.25, vol: 0.6 }); },
};
export function sfx(name, arg) { if (ctx && on.sound) SFX[name](arg); }

// Chord roots as scale steps, and each bar's tune as steps away from its chord's third.
const ROOTS = [0, 5, 3, 4, 0, 3, 4, 0, 5, 1, 4, 0, 3, 1, 4, 0];
const TUNE = [
  [2, , 1, , 0, ,], [2, 1, 0, -1, -2, ,], [0, , 2, , 3, 2], [0, , -2, , , ,],
  [2, 3, 4, 3, 2, ,], [0, 1, 2, , 0, ,], [-2, , 0, , 2, 1], [-2, , , , , ,],
  [0, , 0, 1, 2, ,], [2, , 1, , 0, ,], [0, -1, -2, , 2, ,], [0, , 2, , , ,],
  [2, 1, 0, 1, 2, 4], [0, , -2, , 0, ,], [2, , 0, , -2, -1], [-2, , , , , ,],
];
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];
const note = (step, scale, base) => base + 12 * Math.floor(step / 7) + scale[((step % 7) + 7) % 7];
function startMusic() { if (timer || !ctx) return; nextBar = ctx.currentTime + 0.2; timer = setInterval(schedule, 200); }
function stopMusic() { clearInterval(timer); timer = null; }
function schedule() {
  if (ctx.state !== 'running') return;
  if (nextBar < ctx.currentTime) nextBar = ctx.currentTime + 0.05;
  while (nextBar < ctx.currentTime + 0.5) {
    const beat = low ? 0.56 : 0.48, i = bar % 16, scale = low ? MINOR : MAJOR, flip = low ? -1 : 1, root = ROOTS[i];
    // the third pass rests the tune, so it never wears out its welcome
    if (Math.floor(bar / 16) % 3 !== 2) TUNE[i].forEach((o, j) => { if (o !== undefined) pluck(note(root + 2 + o * flip, scale, 74 - (root > 3 ? 12 : 0)), nextBar + j * beat / 2, j === 0 ? 0.5 : 0.38); });
    [0, 4, 2].forEach((s, j) => pluck(note(root + s, scale, root > 3 ? 38 : 50), nextBar + j * beat, j ? 0.22 : 0.42, 0.9));
    nextBar += beat * 3; bar++;
  }
}
