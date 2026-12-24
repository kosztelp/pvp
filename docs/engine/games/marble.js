import { clamp, circleRect, segDist, R, R1, TAU } from '../lib.js';
/** Pályák nehézség szerint (t). no: ide nem lehet sínt húzni; fan: szél [x, y, szél., mag., gyorsulás x, y]; por: átjáró [be x, y, ki x, y]; gate: mozgó fal [x, y, szél., mag., x-kitérés, y-kitérés, mp];
    bump: ütköző [x, y, sugár]; can: ágyú [x, y, sebesség x, y]; spin: propeller [x, y, félhossz, rad/mp]; mag: mágnes [x, y, sugár, erő]. path: egy jó megoldás (a botok ezt építik). */
export const LEVELS = [
  { t: 0, nm: 'Lejtő', need: 10, from: [[110, 40]], goal: [1360, 800, 180], path: [[[60, 180], [1370, 690]]] },
  { t: 0, nm: 'Két forrás', need: 14, from: [[110, 40], [1490, 40]], goal: [710, 800, 180], walls: [[430, 0, 40, 330], [1130, 0, 40, 330]], path: [[[60, 180], [730, 700]], [[1540, 180], [870, 700]]] },
  { t: 0, nm: 'Kapuk', need: 11, from: [[110, 40]], goal: [1360, 800, 180], gate: [[500, 260, 40, 260, 0, 170, 3.6], [1000, 360, 40, 260, 0, -170, 3.6]], path: [[[60, 180], [1370, 700]], [[1592, 520], [1530, 795]]] },
  { t: 1, nm: 'Falak közt', need: 12, from: [[110, 40]], goal: [1360, 800, 180], walls: [[560, 0, 40, 330], [1000, 490, 40, 410]], path: [[[60, 200], [580, 385], [1020, 452], [1100, 510], [1370, 700]], [[1592, 520], [1530, 795]]] },
  { t: 1, nm: 'Átjáró', need: 12, from: [[110, 40]], goal: [1360, 800, 180], walls: [[780, 0, 40, 900]], por: [[660, 720, 920, 130]], path: [[[60, 180], [650, 700]], [[850, 260], [1370, 690]]] },
  { t: 1, nm: 'Huzat', need: 12, from: [[110, 40]], goal: [1360, 800, 180], no: [[640, 0, 320, 900]], fan: [[640, 150, 320, 750, 0, -1250]], path: [[[60, 180], [640, 480]], [[965, 540], [1370, 700]]] },
  { t: 1, nm: 'Ütközők', need: 12, from: [[110, 40]], goal: [1360, 800, 180], bump: [[450, 250, 46], [760, 520, 46], [1010, 360, 46], [1240, 720, 46]], path: [[[60, 180], [440, 375], [760, 430], [1010, 500], [1240, 610], [1370, 710]]] },
  { t: 2, nm: 'Szűk hágó', need: 13, from: [[1490, 40]], goal: [60, 800, 180], walls: [[1100, 300, 40, 600], [700, 0, 40, 440], [360, 620, 40, 280]], path: [[[1540, 130], [1120, 255], [720, 505], [380, 585], [235, 700]]] },
  { t: 2, nm: 'Ágyú', need: 12, from: [[110, 40]], goal: [1360, 800, 180], walls: [[760, 0, 40, 210], [760, 500, 40, 400]], no: [[560, 0, 440, 900]], can: [[480, 720, 620, -960]], path: [[[60, 180], [450, 690]], [[1005, 520], [1370, 700]]] },
  { t: 2, nm: 'Kígyó', need: 11, from: [[110, 40]], goal: [1360, 800, 180], walls: [[0, 330, 1250, 30], [350, 580, 1250, 30]], path: [[[60, 150], [1290, 265]], [[1560, 350], [1440, 420], [300, 520]], [[40, 540], [160, 650], [1370, 760]]] },
  { t: 2, nm: 'Malom', need: 12, from: [[110, 40]], goal: [1360, 800, 180], no: [[680, 0, 240, 900]], spin: [[800, 500, 100, 3.2]], path: [[[60, 180], [680, 400]], [[925, 560], [1370, 700]]] },
  { t: 2, nm: 'Mágnes', need: 12, from: [[110, 40]], goal: [1360, 800, 180], no: [[620, 0, 360, 900]], mag: [[800, 260, 330, 1500]], path: [[[60, 180], [620, 400]], [[985, 600], [1370, 720]]] },
  { t: 0, nm: 'Elágazás', need: 12, from: [[800, 40]], goal: [60, 800, 180], walls: [[420, 240, 40, 170]], path: [[[850, 120], [235, 690]]] },
  { t: 1, nm: 'Két átjáró', need: 11, from: [[110, 40]], goal: [1360, 800, 180], walls: [[530, 0, 40, 900], [1030, 0, 40, 900]], por: [[420, 700, 660, 120], [930, 700, 1160, 120]], path: [[[60, 180], [410, 680]], [[600, 240], [920, 680]], [[1100, 240], [1370, 690]]] },
  { t: 1, nm: 'Szembeszél', need: 11, from: [[110, 40]], goal: [1360, 800, 180], fan: [[520, 100, 560, 700, -170, 0]], walls: [[780, 0, 40, 250]], path: [[[60, 150], [1370, 720]]] },
  { t: 1, nm: 'Kereszteződés', need: 13, from: [[110, 40], [1240, 40]], goal: [1360, 800, 180], walls: [[700, 0, 40, 300], [1320, 0, 40, 480]], bump: [[1240, 330, 46]], path: [[[60, 180], [1370, 700]]] },
  { t: 2, nm: 'Két malom', need: 9, from: [[110, 40]], goal: [1360, 800, 180], no: [[480, 0, 170, 900], [960, 0, 170, 900]], spin: [[565, 425, 66, 3], [1045, 635, 66, 3]], path: [[[60, 160], [480, 320]], [[655, 450], [960, 555]], [[1135, 650], [1370, 740]]] },
  { t: 2, nm: 'Kürtő', need: 11, from: [[110, 40]], goal: [1360, 800, 180], walls: [[900, 330, 40, 570]], no: [[560, 0, 340, 900]], fan: [[560, 150, 340, 750, 0, -1450]], path: [[[60, 180], [560, 470]], [[945, 420], [1370, 690]]] },
  { t: 2, nm: 'Zsilipek', need: 10, from: [[110, 40]], goal: [1360, 800, 180], walls: [[0, 330, 1250, 30], [350, 580, 1250, 30]], gate: [[700, 60, 36, 190, 0, 75, 3.4], [820, 660, 36, 170, 0, 75, 3.8]], path: [[[60, 150], [1290, 265]], [[1560, 350], [1440, 420], [300, 520]], [[40, 540], [160, 650], [1370, 760]]] },
];
const KEYS = ['walls', 'no', 'fan', 'por', 'gate', 'bump', 'can', 'spin', 'mag'];
/** Tükrözött példány, hogy ugyanaz a pálya se legyen mindig ugyanaz. */
export function level(k, flip) {
  const L = structuredClone(LEVELS[k]); for (const q of KEYS) L[q] ??= []; if (!flip) return L; const M = (x, w = 0) => 1600 - x - w;
  for (const q of ['walls', 'no', 'fan', 'gate']) for (const a of L[q]) { a[0] = M(a[0], a[2]); if (q !== 'walls' && q !== 'no') a[4] *= -1; } for (const q of ['bump', 'can', 'spin', 'mag']) for (const a of L[q]) a[0] = M(a[0]); for (const a of L.can) a[2] *= -1; for (const a of L.spin) a[3] *= -1; for (const a of L.por) { a[0] = M(a[0]); a[2] = M(a[2]); } for (const f of L.from) f[0] = M(f[0]); L.goal[0] = M(L.goal[0], L.goal[2]); for (const l of L.path) for (const q of l) q[0] = M(q[0]); return L;
}
const TL = 70, TIERS = [0, 1, 1, 2, 2]; // egy játék öt pálya, egyre nehezebbek
export default {
  id: 'marble', name: 'Mérnökök', cat: 'coop', kind: 'építés', bg: '#0f1b2e', time: 0,
  replay: false,
  how: 'Mindenki a képernyő egy sávját kapja. Rajzoljatok síneket, és vezessétek célba a golyókat. Játszmánként öt pálya, mindig mások.',
  pad: { kind: 'strip' },
  create(g) {
    const n = g.P.length, sw = 1600 / n, INK = n === 1 ? 4600 : n === 2 ? 2900 : 2200, used = new Set(), run = TIERS.map((t) => { const c = LEVELS.map((_, i) => i).filter((i) => LEVELS[i].t === t && !used.has(i)), k = c[Math.floor(Math.random() * c.length)]; used.add(k); return level(k, Math.random() < 0.5); }); let L = run[0], lv = 0, src = 0, left = TL, got = 0, balls = [], id = 1, drop = 5, pause = 0; const dirty = new Set();
    const pads = () => g.P.forEach((p) => g.pad(p, padFor(p)));
    const padFor = (p) => ({ kind: 'strip', lv, x: p.i * sw, w: sw, H: 900, walls: L.walls, from: L.from, goal: L.goal, ob: { no: L.no, fan: L.fan, por: L.por, gate: L.gate, bump: L.bump, can: L.can, spin: L.spin, mag: L.mag }, ink: INK, lines: p.ln });
    const start = () => { L = run[lv]; src = 0; left = TL; got = 0; balls = []; drop = 5; g.P.forEach((p) => { p.ln = []; p.at = 1 + Math.random() * 2.5; dirty.add(p.i); }); };
    start(); g.P.forEach((p) => { p.x = (p.i + 0.5) * sw; p.y = 850; }); pads();
    const trim = (p) => { const len = (l) => { let s = 0; for (let i = 2; i < l.length; i += 2) s += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); return s; }; while (p.ln.length > 1 && p.ln.reduce((s, l) => s + len(l), 0) > INK) p.ln.shift(); };
    const barred = (x, y) => L.no.some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h);
    /** A tiltott részbe eső darabokat kivágja a vonalból. */
    const cut = (l) => {
      const out = []; let c = [], last = null; const push = ([x, y]) => { if (c.at(-2) !== R(x) || c.at(-1) !== R(y)) c.push(R(x), R(y)); }, end = () => { if (last) push(last); if (c.length >= 4) out.push(c); c = []; last = null; };
      for (let i = 0; i < l.length; i += 2) { const a = i ? [l[i - 2], l[i - 1]] : [l[0], l[1]], k = i ? Math.max(1, Math.ceil(Math.hypot(l[i] - a[0], l[i + 1] - a[1]) / 12)) : 1; for (let j = 1; j <= k; j++) { const q = [a[0] + ((l[i] - a[0]) * j) / k, a[1] + ((l[i + 1] - a[1]) * j) / k]; if (barred(...q)) end(); else { if (!last) push(q); last = q; if (j === k) push(q); } } }
      end(); return out;
    };
    const gates = () => L.gate.map(([x, y, w, h, dx, dy, T]) => { const s = Math.sin((g.t / T) * TAU); return [x + dx * s, y + dy * s, w, h]; }), arms = () => L.spin.map(([x, y, l, w]) => { const a = g.t * w; return [x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l]; });
    return {
      play(k, flip) { run[lv = 0] = level(k, flip); run.length = 1; start(); pads(); }, // egyetlen kiválasztott pálya (a tesztekhez)
      padFor, init: () => { g.P.forEach((p) => dirty.add(p.i)); return {}; },
      msg(p, m) {
        if (m.m === 'line' && Array.isArray(m.l) && m.l.length >= 4 && m.l.length <= 240) { const l = m.l.map(Number); if (!l.every(Number.isFinite)) return; p.ln.push(...cut(l.map((v, i) => R(i % 2 ? clamp(v, 0, 900) : clamp(v, p.i * sw, (p.i + 1) * sw))))); trim(p); dirty.add(p.i); }
        if (m.m === 'undo') { p.ln.pop(); dirty.add(p.i); } if (m.m === 'clear') { p.ln = []; dirty.add(p.i); } g.pad(p, { ...padFor(p), upd: 1 });
      },
      step(dt) {
        if (pause > 0) { if ((pause -= dt) <= 0) { if (++lv >= run.length) { lv = run.length - 1; return g.finish(true, 'Minden pályát megépítettetek.'); } start(); pads(); } return; }
        left -= dt; if ((drop -= dt) <= 0 && balls.length < 30) { drop = 0.85; const F = L.from[src++ % L.from.length]; balls.push({ i: id++, x: F[0] + Math.random() * 16 - 8, y: F[1], vx: 0, vy: 0, r: 15, rot: 0 }); }
        g.P.forEach((p) => { if (p.bot && p.at > 0 && (p.at -= dt) <= 0) { const a = p.i * sw, b = a + sw; p.ln = []; for (const l of L.path) { let o = []; const end = () => { if (o.length >= 4) p.ln.push(o); o = []; }; for (let k = 1; k < l.length; k++) { const [x, y] = l[k - 1], [u, v] = l[k], at = (q) => clamp((q - x) / (u - x), 0, 1), [t0, t1] = u > x ? [at(a), at(b)] : [at(b), at(a)]; if (t1 <= t0) { end(); continue; } if (!o.length) o.push(R1(x + (u - x) * t0), R1(y + (v - y) * t0)); o.push(R1(x + (u - x) * t1), R1(y + (v - y) * t1)); } end(); } dirty.add(p.i); } });
        const lines = g.P.flatMap((p) => p.ln.map((l) => l));
        const G = [...L.walls, ...gates()], A = arms();
        for (let s = 0; s < 4; s++) for (const b of balls) {
          const h = dt / 4; b.vy += 1000 * h; for (const [x, y, w, H, ax, ay] of L.fan) if (b.x > x && b.x < x + w && b.y > y && b.y < y + H) { b.vx += ax * h; b.vy += ay * h; }
          for (const [x, y, r, f] of L.mag) { const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); if (d < r && d > 20) { b.vx += (dx / d) * f * (1 - d / r) * h; b.vy += (dy / d) * f * (1 - d / r) * h; } }
          b.x += b.vx * h; b.y += b.vy * h; b.rot += (b.vx / b.r) * h;
          for (const l of lines) for (let i = 0; i + 3 < l.length; i += 2) {
            const ax = l[i], ay = l[i + 1], ex = l[i + 2] - ax, ey = l[i + 3] - ay, t = clamp(((b.x - ax) * ex + (b.y - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1), dx = b.x - ax - ex * t, dy = b.y - ay - ey * t, d = Math.hypot(dx, dy), m = b.r + 5;
            if (d >= m || d < 1e-6) continue; const nx = dx / d, ny = dy / d, v = b.vx * nx + b.vy * ny; b.x += nx * (m - d); b.y += ny * (m - d); if (v < 0) { b.vx -= 1.25 * v * nx; b.vy -= 1.25 * v * ny; }
          }
          for (const [x, y, w, H] of G) circleRect(b, { x, y, w, h: H }, 0.35);
          for (const [x, y, r] of L.bump) { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) || 1; if (d < r + b.r) { b.x = x + (dx / d) * (r + b.r); b.y = y + (dy / d) * (r + b.r); b.vx = (dx / d) * 520; b.vy = (dy / d) * 520; g.fx('hit', b.x, b.y); } }
          L.spin.forEach(([x, y, , w], k) => { const a = A[k]; if (segDist(b.x, b.y, a) < b.r + 7) { const u = a[2] - a[0], v = a[3] - a[1], l = Math.hypot(u, v); let nx = -v / l, ny = u / l; const sd = (b.x - x) * nx + (b.y - y) * ny; if (sd < 0) { nx = -nx; ny = -ny; } const push = b.r + 7 - Math.abs(sd); if (push > 0) { b.x += nx * push; b.y += ny * push; } const sx = -(b.y - y) * w, sy = (b.x - x) * w, rv = (b.vx - sx) * nx + (b.vy - sy) * ny; if (rv < 0) { b.vx -= 1.3 * rv * nx; b.vy -= 1.3 * rv * ny; } } });
          for (const [x, y, u, v] of L.por) if (Math.hypot(b.x - x, b.y - y) < 44) { g.fx('dash', x, y); b.x = u; b.y = v; const q = Math.min(1, 300 / (Math.hypot(b.vx, b.vy) || 1)); b.vx *= q; b.vy *= q; }
          for (const [x, y, u, v] of L.can) if (Math.hypot(b.x - x, b.y - y) < 46 && !(b.cd > g.t)) { b.cd = g.t + 0.5; b.x = x; b.y = y; b.vx = u; b.vy = v; g.fx('dash', x, y); }
          if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.4; } if (b.x > 1600 - b.r) { b.x = 1600 - b.r; b.vx = -Math.abs(b.vx) * 0.4; }
        }
        for (const b of balls) { const [x, y, w] = L.goal; if (b.y > y && b.x > x && b.x < x + w) { b.gone = 1; got++; g.fx('pick', b.x, b.y); } else if (b.y > 940) b.gone = 1; else if (Math.hypot(b.vx, b.vy) < 9) { b.sl = (b.sl || 0) + dt; if (b.sl > 3) b.gone = 1; } else b.sl = 0; }
        balls = balls.filter((b) => !b.gone); g.P.forEach((p) => { p.score = lv * 100 + got; p.label = ''; });
        if (got >= L.need) { pause = 1.8; g.fx('goal', L.goal[0] + 90, 780); g.P.forEach((p) => g.buzz(p, 200)); } else if (left <= 0) g.finish(false, `A ${lv + 1}. pályán ${got} golyó ért célba a ${L.need}-ből.`);
      },
      pl: () => ({}), snap() { const ln = [...dirty].map((i) => [i, g.P[i].ln]); dirty.clear(); return { l: Math.max(0, Math.ceil(left)), lv, nm: L.nm, W: [...L.walls, ...gates().map((q) => q.map(R1))], F: L.from, G: L.goal, no: L.no, fan: L.fan, por: L.por, bump: L.bump, can: L.can, mag: L.mag, spin: arms().map((q) => q.map(R1)), o: balls.map((b) => ({ i: b.i, x: R1(b.x), y: R1(b.y), a: +b.rot.toFixed(1) })), ln, got, need: L.need, hud: `${lv + 1}/${run.length}. pálya` }; },
    };
  },
};
