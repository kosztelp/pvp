import { TAU, shuffle, rand, R } from '../lib.js';
import { cleanStrokes } from '../../art.js';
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
  hóember: [circ(100, 140, 45), circ(100, 65, 32), circ(90, 58, 4), circ(110, 58, 4), [72, 38, 128, 38], [82, 38, 82, 10, 118, 10, 118, 38]],
  autó: [[15, 135, 15, 100, 55, 95, 75, 60, 130, 60, 150, 95, 185, 105, 185, 135, 15, 135], circ(55, 138, 18), circ(145, 138, 18), [102, 60, 102, 95, 55, 95]],
  fa: [[88, 180, 88, 125, 112, 125, 112, 180, 88, 180], [100, 15, 60, 65, 80, 65, 45, 125, 155, 125, 120, 65, 140, 65, 100, 15]],
  esernyő: [[20, 100, ...circ(100, 100, 80, 75, Math.PI, TAU, 16), 20, 100], [100, 25, 100, 165, 100, 165, 92, 180, 76, 178, 72, 164]],
  virág: [circ(100, 70, 16), circ(100, 38, 16), circ(130, 62, 16), circ(118, 98, 16), circ(82, 98, 16), circ(70, 62, 16), [100, 114, 100, 185], [100, 160, 135, 140, 100, 165]],
  pillangó: [[100, 60, 100, 150], [100, 80, 60, 30, 25, 50, 35, 95, 100, 100], [100, 80, 140, 30, 175, 50, 165, 95, 100, 100], [100, 105, 50, 110, 50, 160, 100, 135], [100, 105, 150, 110, 150, 160, 100, 135]],
  fagylalt: [[62, 95, 100, 185, 138, 95, 62, 95], circ(100, 65, 40, 38, Math.PI * 0.8, Math.PI * 2.2), circ(100, 18, 9)],
  bögre: [[45, 50, 50, 165, 125, 165, 130, 50, 45, 50], circ(130, 105, 32, 32, -Math.PI / 2.4, Math.PI / 2.2, 14), [70, 35, 75, 25, 68, 15], [100, 35, 105, 25, 98, 15]],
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
/** look: nézd meg; draw: rajzolj; rev: leleplezés egyenként; show: közös galéria, amíg mindenki továbbenged. */
const T = { look: 4, draw: 25, show: 20 }, ROUNDS = 4, REPLAY = 1.3;
export default {
  id: 'memory', name: 'Memória', cat: 'vs', kind: 'kreatív', bg: '#08222b', time: 0,
  replay: false,
  how: 'Pár másodpercig látod az ábrát, aztán fejből kell lerajzolnod. A rajzok csak a végén derülnek ki.',
  pad: { kind: 'memo' },
  create(g) {
    const order = shuffle(Object.keys(SHAPES)).slice(0, ROUNDS); let ph = 'look', left = T.look, rd = 0, queue = [], per = 3.6, at = 0; const dirty = new Set(), men = () => g.P.filter((p) => !p.bot);
    const padFor = (p) => ({ kind: 'memo', round: rd, on: ph === 'draw' && !p.ok, btn: ph === 'draw' ? (p.ok ? 'Mégis rajzolok' : 'Kész') : ph === 'show' && !p.ok ? 'Mehet tovább' : '', text: ph === 'draw' ? (p.ok ? 'Várjuk a többieket' : 'Rajzold le fejből') : ph === 'show' ? `${p.last} pont` : 'Nézd a képernyőt' });
    const pads = () => g.P.forEach((p) => g.pad(p, padFor(p)));
    const clear = () => g.P.forEach((p) => { p.dr = []; p.last = 0; p.ok = p.open = p.got = false; dirty.add(p.i); p.botAt = rand(5, 13); }); clear();
    const bot = (p) => { const [lo, hi] = [[12, 24], [3, 14], [1, 5]][p.lv], e = rand(lo, hi), k = rand(6), w = rand(0.02, 0.05); p.dr = SHAPES[order[rd]].map((l) => [0, 7, ...l.map((v, i) => R(v + Math.sin(i * w + k + (i % 2) * 2) * e))]); p.ok = true; dirty.add(p.i); };
    const give = (p) => { if (!p.got) { p.got = true; p.score += p.last; } };
    const gallery = () => { ph = 'show'; left = T.show; g.P.forEach((p) => { p.open = true; give(p); p.ok = p.bot; }); g.fx('goal', -999, 0); };
    const turn = () => { at = 0; if (!queue.length) return gallery(); left = per; queue[0].open = true; g.fx('drop', -999, 0); };
    pads();
    return {
      init: () => { g.P.forEach((p) => dirty.add(p.i)); return {}; }, padFor,
      msg(p, m) {
        if (ph === 'draw' && m.m === 'draw' && !p.ok) { p.dr = cleanStrokes(m.l, 60); dirty.add(p.i); }
        else if (m.m === 'ok' && (ph === 'draw' ? p.dr.length : ph === 'show' && !p.ok)) { p.ok = !p.ok; g.fx('tick', -999, 0); g.pad(p, padFor(p)); }
      },
      step(dt) {
        left -= dt; at += dt; if (ph === 'draw') g.P.forEach((p) => { if (p.bot && T.draw - left > p.botAt && !p.dr.length) bot(p); });
        if (ph === 'rev' && at > REPLAY + 0.3 && !queue[0].got) { give(queue[0]); g.fx(queue[0].last >= 75 ? 'goal' : 'pick', -999, 0); }
        if ((ph === 'draw' && g.P.every((p) => p.ok)) || (ph === 'show' && men().length && men().every((p) => p.ok))) left = Math.min(left, 0.6); // mindenki kész
        if (left > 0) return;
        if (ph === 'look') { ph = 'draw'; left = T.draw; g.fx('alarm', 800, 450); }
        else if (ph === 'draw') { g.P.forEach((p) => { p.last = similarity(p.dr.map((l) => l.slice(2)), SHAPES[order[rd]]); }); queue = men().sort((a, b) => a.last - b.last); per = queue.length > 4 ? 2.8 : 3.6; ph = 'rev'; turn(); }
        else if (ph === 'rev') { queue.shift(); turn(); if (ph === 'rev') return; }
        else if (++rd >= ROUNDS) { rd--; g.finish(); return; } else { ph = 'look'; left = T.look; clear(); }
        pads();
      },
      pl: (p) => ({ ls: p.got ? p.last : null, ok: p.ok ? 1 : 0, op: p.open ? 1 : 0 }),
      snap() { const dr = [...dirty].map((i) => [i, g.P[i].dr]); dirty.clear(); return { ph, l: ph === 'look' || ph === 'draw' ? Math.ceil(Math.max(0, left)) : null, rd: rd + 1, of: ROUNDS, nm: order[rd], sh: ph === 'draw' ? null : SHAPES[order[rd]].map((l) => l.map(R)), rv: ph === 'rev' ? [queue[0].i, +Math.min(1, at / REPLAY).toFixed(3)] : null, dr }; },
    };
  },
};
