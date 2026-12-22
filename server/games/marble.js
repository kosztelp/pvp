import { clamp, circleRect, R } from '../lib.js';
const LV = [
  { need: 10, from: [110, 40], goal: [1360, 800, 180], walls: [], path: [[60, 180], [1370, 690]] },
  { need: 12, from: [110, 40], goal: [1360, 800, 180], walls: [[560, 0, 40, 330], [1000, 490, 40, 410]], path: [[60, 200], [580, 385], [1020, 452], [1100, 510], [1370, 700]] },
  { need: 14, from: [1490, 40], goal: [60, 800, 180], walls: [[1100, 300, 40, 600], [700, 0, 40, 440], [360, 620, 40, 280]], path: [[1540, 130], [1120, 255], [720, 505], [380, 585], [235, 700]] },
];
const INK = 2200, TL = 60;
export default {
  id: 'marble', name: 'Golyópálya', cat: 'coop', kind: 'közös alkotás', bg: '#ffb3d1', time: 0,
  how: 'Mindenki a képernyő egy sávját kapja. Rajzoljatok vonalakat, és vezessétek a golyókat a dobozba!',
  pad: { kind: 'strip' },
  create(g) {
    const n = g.P.length, sw = 1600 / n; let lv = 0, left = TL, got = 0, balls = [], id = 1, drop = 5, pause = 0; const dirty = new Set();
    const pads = () => g.P.forEach((p) => g.pad(p, padFor(p)));
    const padFor = (p) => ({ kind: 'strip', lv, x: p.i * sw, w: sw, H: 900, walls: LV[lv].walls, from: LV[lv].from, goal: LV[lv].goal, ink: INK, lines: p.ln });
    const start = () => { left = TL; got = 0; balls = []; drop = 5; g.P.forEach((p) => { p.ln = []; p.at = 1 + Math.random() * 2.5; dirty.add(p.i); }); };
    start(); g.P.forEach((p) => { p.x = (p.i + 0.5) * sw; p.y = 850; }); pads();
    const trim = (p) => { const len = (l) => { let s = 0; for (let i = 2; i < l.length; i += 2) s += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); return s; }; while (p.ln.length > 1 && p.ln.reduce((s, l) => s + len(l), 0) > INK) p.ln.shift(); };
    return {
      padFor, init: () => { g.P.forEach((p) => dirty.add(p.i)); return {}; },
      msg(p, m) {
        if (m.m === 'line' && Array.isArray(m.l) && m.l.length >= 4 && m.l.length <= 240) { const l = m.l.map(Number); if (!l.every(Number.isFinite)) return; p.ln.push(l.map((v, i) => R(i % 2 ? clamp(v, 0, 900) : clamp(v, p.i * sw, (p.i + 1) * sw)))); trim(p); dirty.add(p.i); }
        if (m.m === 'undo') { p.ln.pop(); dirty.add(p.i); } if (m.m === 'clear') { p.ln = []; dirty.add(p.i); } g.pad(p, { ...padFor(p), upd: 1 });
      },
      step(dt) {
        if (pause > 0) { if ((pause -= dt) <= 0) { if (++lv >= LV.length) { lv = LV.length - 1; return g.finish(true, 'Mindhárom pályát megépítettétek.'); } start(); pads(); } return; }
        const L = LV[lv]; left -= dt; if ((drop -= dt) <= 0 && balls.length < 30) { drop = 0.85; balls.push({ i: id++, x: L.from[0] + Math.random() * 16 - 8, y: L.from[1], vx: 0, vy: 0, r: 15, rot: 0 }); }
        g.P.forEach((p) => { if (p.bot && p.at > 0 && (p.at -= dt) <= 0) { const a = p.i * sw, b = a + sw, pts = [...L.path].sort((u, v) => u[0] - v[0]), y = (x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [q, w] = [pts[i - 1], pts[i]]; return q[1] + ((w[1] - q[1]) * (x - q[0])) / (w[0] - q[0]); } return pts.at(-1)[1]; }, o = []; for (let k = 0; k <= 24; k++) { const x = a + (sw * k) / 24; if (x >= pts[0][0] && x <= pts.at(-1)[0]) o.push(R(x), R(y(x))); } if (o.length >= 4) { p.ln = [o]; dirty.add(p.i); } } });
        const lines = g.P.flatMap((p) => p.ln.map((l) => l));
        for (let s = 0; s < 4; s++) for (const b of balls) {
          const h = dt / 4; b.vy += 1000 * h; b.x += b.vx * h; b.y += b.vy * h; b.rot += (b.vx / b.r) * h;
          for (const l of lines) for (let i = 0; i + 3 < l.length; i += 2) {
            const ax = l[i], ay = l[i + 1], ex = l[i + 2] - ax, ey = l[i + 3] - ay, t = clamp(((b.x - ax) * ex + (b.y - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1), dx = b.x - ax - ex * t, dy = b.y - ay - ey * t, d = Math.hypot(dx, dy), m = b.r + 5;
            if (d >= m || d < 1e-6) continue; const nx = dx / d, ny = dy / d, v = b.vx * nx + b.vy * ny; b.x += nx * (m - d); b.y += ny * (m - d); if (v < 0) { b.vx -= 1.25 * v * nx; b.vy -= 1.25 * v * ny; }
          }
          for (const [x, y, w, H] of L.walls) circleRect(b, { x, y, w, h: H }, 0.35); if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.4; } if (b.x > 1600 - b.r) { b.x = 1600 - b.r; b.vx = -Math.abs(b.vx) * 0.4; }
        }
        for (const b of balls) { const [x, y, w] = L.goal; if (b.y > y && b.x > x && b.x < x + w) { b.gone = 1; got++; g.fx('pick', b.x, b.y); } else if (b.y > 940) b.gone = 1; else if (Math.hypot(b.vx, b.vy) < 9) { b.sl = (b.sl || 0) + dt; if (b.sl > 3) b.gone = 1; } else b.sl = 0; }
        balls = balls.filter((b) => !b.gone); g.P.forEach((p) => { p.score = lv * 100 + got; p.label = ''; });
        if (got >= L.need) { pause = 1.8; g.fx('goal', L.goal[0] + 90, 780); g.P.forEach((p) => g.buzz(p, 200)); } else if (left <= 0) g.finish(false, `A ${lv + 1}. pályán ${got} golyó ért célba a ${L.need}-ből.`);
      },
      pl: () => ({}), snap() { const ln = [...dirty].map((i) => [i, g.P[i].ln]); dirty.clear(); return { l: Math.max(0, Math.ceil(left)), lv, W: LV[lv].walls, F: LV[lv].from, G: LV[lv].goal, o: balls.map((b) => ({ i: b.i, x: R(b.x), y: R(b.y), a: +b.rot.toFixed(1) })), ln, got, need: LV[lv].need, hud: `${lv + 1}/${LV.length}. pálya` }; },
    };
  },
};
