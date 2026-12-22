// Minden hang helyben, szintetizálva szól: nincs letöltendő hangfájl.
let ac = null, out, noise, timer = null, step = 0, nextAt = 0, mood = 'lobby';
export const soundOn = () => !!ac && ac.state === 'running';
export async function toggleSound() {
  if (!ac) { ac = new AudioContext(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = 0.55; out.connect(g).connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ac.state === 'running' && timer) { clearInterval(timer); timer = null; await ac.suspend(); return false; }
  await ac.resume(); nextAt = ac.currentTime + 0.1; timer = setInterval(music, 60); return true;
}
function tone(f0, f1, len, type = 'triangle', vol = 0.3, at = 0) { const t = Math.max(ac.currentTime, at), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); }
function hiss(len, f, vol = 0.3, at = 0, q = 1) { const t = Math.max(ac.currentTime, at), s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + len); }
const FX = {
  hit: () => { tone(240, 60, 0.14, 'square', 0.22); hiss(0.1, 900, 0.4); }, boom: () => { tone(150, 28, 0.55, 'sawtooth', 0.4); hiss(0.6, 300, 0.9); }, jump: () => tone(280, 620, 0.12, 'triangle', 0.18),
  dash: () => hiss(0.18, 2200, 0.25, 0, 2), shot: () => { tone(760, 210, 0.08, 'square', 0.08); }, tick: () => tone(900, 700, 0.04, 'square', 0.07), break: () => { hiss(0.16, 1500, 0.4); tone(320, 90, 0.12, 'square', 0.12); },
  pick: () => { tone(620, 640, 0.08, 'triangle', 0.25); tone(930, 940, 0.16, 'triangle', 0.25, ac.currentTime + 0.08); }, point: () => tone(880, 1320, 0.16, 'triangle', 0.22), pass: () => tone(500, 180, 0.2, 'square', 0.2),
  splash: () => { hiss(0.5, 700, 0.6); tone(400, 70, 0.4, 'sine', 0.35); }, splat: () => { hiss(0.22, 420, 0.8); tone(190, 60, 0.2, 'sine', 0.4); }, slip: () => tone(900, 260, 0.5, 'sine', 0.2), shield: () => tone(200, 210, 0.25, 'square', 0.12), kick: () => { tone(200, 70, 0.1, 'sine', 0.6); hiss(0.05, 1800, 0.3); },
  lap: () => FX.pick(), alarm: () => [0, 0.13, 0.26].forEach((d) => tone(700, 700, 0.09, 'square', 0.14, ac.currentTime + d)), goal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.24, 'triangle', 0.3, ac.currentTime + i * 0.09)), count: () => tone(440, 440, 0.12, 'square', 0.15), go: () => tone(880, 880, 0.35, 'square', 0.17),
};
const lastAt = {};
export function sfx(k) { if (!soundOn() || !FX[k]) return; const n = ac.currentTime; if (n - (lastAt[k] || -1) < 0.045) return; lastAt[k] = n; FX[k](); }
export const setMood = (m) => { mood = m; };
const ROOTS = [110, 110, 146.8, 130.8], SCALE = [1, 1.2, 1.335, 1.5, 1.8, 2, 2.4];
function music() {
  const spb = mood === 'play' ? 0.108 : 0.15; if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.02;
  while (nextAt < ac.currentTime + 0.15) {
    const s = step % 16, r = ROOTS[Math.floor(step / 16) % 4], t = nextAt;
    if (s % 8 === 0 || (mood === 'play' && s === 10)) tone(130, 42, 0.16, 'sine', 0.38, t); if (s % 8 === 4) hiss(0.1, 1700, 0.16, t, 0.7); if (s % 2) hiss(0.025, 7000, 0.07, t);
    if ([0, 3, 6, 10, 12].includes(s)) tone(r / 1, r / 1.01, 0.17, 'triangle', 0.2, t);
    const m = (step * 7 + Math.floor(step / 32) * 3) % 11; if (m < (mood === 'play' ? 6 : 4)) tone(r * 4 * SCALE[(m + s) % 7], r * 4 * SCALE[(m + s) % 7], 0.12, 'triangle', 0.055, t);
    nextAt += spb; step++;
  }
}
