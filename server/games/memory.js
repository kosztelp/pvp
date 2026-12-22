import { TAU, shuffle, rand, R } from '../lib.js';
import { cleanStrokes } from '../../public/art.js';
const circ = (cx, cy, r, ry = r, a0 = 0, a1 = TAU, n = 24) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; o.push(cx + Math.cos(a) * r, cy + Math.sin(a) * ry); } return o; };
const star = () => { const o = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 36 : 85; o.push(100 + Math.cos(a) * r, 105 + Math.sin(a) * r); } return o; };
const spiral = () => { const o = []; for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU * 2.6, r = 8 + i * 1.3; o.push(100 + Math.cos(a) * r, 100 + Math.sin(a) * r); } return o; };
const heart = () => { const o = []; for (let i = 0; i <= 36; i++) { const t = (i / 36) * TAU; o.push(100 + 5 * 16 * Math.sin(t) ** 3, 95 - 5 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))); } return o; };
const SHAPES = {
  csillag: [star()], ház: [[40, 90, 40, 175, 160, 175, 160, 90, 40, 90, 100, 25, 160, 90], [85, 175, 85, 125, 115, 125, 115, 175]],
  hal: [circ(85, 100, 60, 38), [142, 90, 180, 60, 180, 140, 142, 110], circ(55, 92, 5)], csiga: [spiral()], szív: [heart()],
  villám: [[115, 15, 55, 110, 95, 110, 80, 185, 145, 80, 105, 80, 115, 15]], korona: [[25, 160, 25, 60, 62, 110, 100, 35, 138, 110, 175, 60, 175, 160, 25, 160]],
  cica: [circ(100, 115, 65, 55), [48, 82, 45, 25, 82, 65], [118, 65, 155, 25, 152, 82], circ(78, 105, 6), circ(122, 105, 6), [90, 130, 100, 138, 110, 130]],
  kulcs: [circ(50, 100, 34), [84, 100, 180, 100, 180, 130], [150, 100, 150, 125]], hajó: [[20, 125, 50, 170, 150, 170, 180, 125, 20, 125], [100, 125, 100, 25, 160, 105, 100, 105]],
  gomba: [[25, 100, ...circ(100, 100, 75, 70, Math.PI, TAU, 14), 25, 100], [75, 100, 75, 175, 125, 175, 125, 100], circ(75, 65, 10), circ(120, 60, 13)],
  űrhajó: [[100, 15, 65, 70, 65, 145, 135, 145, 135, 70, 100, 15], [65, 105, 35, 160, 65, 145], [135, 105, 165, 160, 135, 145], circ(100, 80, 14), [85, 145, 100, 185, 115, 145]],
};
/** Vonalak → sűrű pontfelhő, közös méretre és középre hozva. */
export function cloud(lines) {
  const pts = [];
  for (const l of lines) for (let i = 0; i + 1 < l.length; i += 2) {
    if (i + 3 >= l.length) { if (l.length === 2) pts.push([l[0], l[1]]); break; }
    const d = Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]), n = Math.max(1, Math.round(d / 4)); for (let k = 0; k <= n; k++) pts.push([l[i] + ((l[i + 2] - l[i]) * k) / n, l[i + 1] + ((l[i + 3] - l[i + 1]) * k) / n]);
  }
  if (!pts.length) return pts;
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); }
  const s = 160 / Math.max(c - a, d - b, 20), st = Math.max(1, Math.ceil(pts.length / 400));
  return pts.filter((_, i) => i % st === 0).map(([x, y]) => [(x - (a + c) / 2) * s, (y - (b + d) / 2) * s]);
}
/** Két rajz hasonlósága 0..100. Mindkét irányban mér, így a teljes befirkálás sem nyerő. */
export function similarity(A, B) {
  const a = cloud(A), b = cloud(B); if (!a.length || !b.length) return 0;
  const m = (p, q) => { let s = 0; for (const [x, y] of p) { let e = 1e9; for (const [u, v] of q) { const d = (x - u) ** 2 + (y - v) ** 2; if (d < e) e = d; } s += Math.min(60, Math.sqrt(e)); } return s / p.length; };
  const d = Math.max(m(a, b), m(b, a)) * 0.65 + Math.min(m(a, b), m(b, a)) * 0.35;
  return Math.max(0, Math.min(100, R(118 * Math.exp(-d / 13) - 8)));
}
const T = { look: 4, draw: 16, show: 6 }, ROUNDS = 4;
export default {
  id: 'memory', name: 'Emlékrajz', cat: 'vs', kind: 'kreatív', bg: '#ffd23f', time: 0,
  how: 'Pár másodpercig látod az ábrát, aztán fejből kell lerajzolnod a telefonon.',
  pad: { kind: 'memo' },
  create(g) {
    const order = shuffle(Object.keys(SHAPES)).slice(0, ROUNDS); let ph = 'look', left = T.look, rd = 0; const dirty = new Set();
    const pads = () => g.P.forEach((p) => g.pad(p, { kind: 'memo', on: ph === 'draw', round: rd, text: ph === 'look' ? 'Nézd a képernyőt!' : ph === 'draw' ? 'Rajzold le fejből!' : `${p.last} pont` }));
    const clear = () => g.P.forEach((p) => { p.dr = []; p.last = 0; dirty.add(p.i); p.botAt = rand(5, 13); }); clear();
    const bot = (p) => { const e = rand(3, 14), k = rand(6), w = rand(0.02, 0.05); p.dr = SHAPES[order[rd]].map((l) => [0, 7, ...l.map((v, i) => R(v + Math.sin(i * w + k + (i % 2) * 2) * e))]); dirty.add(p.i); };
    pads();
    return {
      init: () => { g.P.forEach((p) => dirty.add(p.i)); return {}; },
      padFor: (p) => ({ kind: 'memo', on: ph === 'draw', round: rd, text: ph === 'draw' ? 'Rajzold le fejből!' : 'Nézd a képernyőt!' }),
      msg(p, m) { if (ph === 'draw' && m.m === 'draw') { p.dr = cleanStrokes(m.l, 60); dirty.add(p.i); } },
      step(dt) {
        left -= dt; if (ph === 'draw') g.P.forEach((p) => { if (p.bot && T.draw - left > p.botAt && !p.dr.length) bot(p); });
        if (left > 0) return;
        if (ph === 'look') { ph = 'draw'; left = T.draw; g.fx('alarm', 800, 450); }
        else if (ph === 'draw') { ph = 'show'; left = T.show; g.P.forEach((p) => { p.last = similarity(p.dr.map((l) => l.slice(2)), SHAPES[order[rd]]); p.score += p.last; }); g.fx('goal', 800, 200); }
        else if (++rd >= ROUNDS) { rd--; g.finish(); return; } else { ph = 'look'; left = T.look; clear(); }
        pads();
      },
      pl: (p) => ({ ls: ph === 'show' ? p.last : null }),
      snap() { const dr = [...dirty].map((i) => [i, g.P[i].dr]); dirty.clear(); return { ph, l: Math.ceil(left), rd: rd + 1, of: ROUNDS, nm: order[rd], sh: ph === 'draw' ? null : SHAPES[order[rd]].map((l) => l.map(R)), dr }; },
    };
  },
};
