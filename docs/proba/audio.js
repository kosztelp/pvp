// Minden hang helyben, szintetizálva szól: nincs letöltendő hangfájl.
let ac = null, master, vol = 1, out, noise, timer = null, step = 0, nextAt = 0, mood = 'lobby';
export const soundOn = () => !!ac && ac.state === 'running';
/** Hangerő 0 és 1 között; a fül szerint egyenletes. */
export function setVolume(v) { vol = v * v; master?.gain.setTargetAtTime(0.55 * vol, ac.currentTime, 0.02); }
export async function toggleSound() {
  if (!ac) { ac = new AudioContext(); out = ac.createDynamicsCompressor(); const g = (master = ac.createGain()); g.gain.value = 0.55 * vol; out.connect(g).connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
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
  swing: () => hiss(0.1, 1300, 0.18, 0, 1.5), drop: () => { tone(90, 30, 0.9, 'sine', 0.6); hiss(0.7, 500, 0.25); },
  lap: () => FX.pick(), alarm: () => [0, 0.13, 0.26].forEach((d) => tone(700, 700, 0.09, 'square', 0.14, ac.currentTime + d)), goal: () => { tone(110, 40, 0.7, 'sine', 0.5); [220, 330, 440, 523].forEach((f) => tone(f, f, 0.8, 'sawtooth', 0.07)); }, count: () => tone(440, 440, 0.12, 'square', 0.15), go: () => tone(880, 880, 0.35, 'square', 0.17),
};
const lastAt = {};
export function sfx(k) { if (!soundOn() || !FX[k]) return; const n = ac.currentTime; if (n - (lastAt[k] || -1) < 0.045) return; lastAt[k] = n; FX[k](); }
export const setMood = (m) => { mood = m; };
// Sötét, lüktető alap: mély szinti szűrőn át, dob, ritkás dallam.
const ROOTS = [55, 55, 65.4, 49], SCALE = [1, 1.2, 1.5, 1.8, 2];
function synth(f, len, cut, vol, at, type = 'sawtooth') { const o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(); o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.Q.value = 7; l.frequency.setValueAtTime(cut, at); l.frequency.exponentialRampToValueAtTime(90, at + len); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len); o.connect(l).connect(g).connect(out); o.start(at); o.stop(at + len); }
function music() {
  const play = mood === 'play', spb = play ? 0.112 : 0.152; if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.02;
  while (nextAt < ac.currentTime + 0.15) {
    const s = step % 16, bar = Math.floor(step / 16), r = ROOTS[Math.floor(bar / 2) % 4], t = nextAt;
    if (play ? s % 4 === 0 : s === 0 || s === 10) tone(118, 36, 0.2, 'sine', 0.5, t); if (s === 4 || s === 12) hiss(0.13, 1400, play ? 0.2 : 0.09, t, 0.6); if (play ? s % 2 : s % 4 === 2) hiss(0.03, 8500, 0.055, t);
    if ([0, 3, 6, 8, 11, 14].includes(s)) synth(r * (s === 14 ? 1.5 : 1), 0.2, play ? 620 + 380 * Math.sin(step / 40) : 330, 0.26, t); if (s === 0 && bar % 2 === 0) for (const k of [2, 2.4, 3]) synth(r * k, spb * 30, 520, 0.035, t);
    if (bar % 4 > 1 && [2, 5, 9, 13].includes(s)) { const f = r * 4 * SCALE[(s + bar * 3) % 5]; synth(f, 0.3, 1900, 0.05, t, 'square'); synth(f, 0.3, 1100, 0.02, t + spb * 3, 'square'); }
    nextAt += spb; step++;
  }
}
