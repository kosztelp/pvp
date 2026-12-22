import { angDiff, clamp, rand, TAU, R, luck } from '../lib.js';
const Q = 4, GW = 400, GH = 225, B = 14, NOSE = 12, JUMP = 3;
export default {
  id: 'curve', name: 'Fénycsík', cat: 'vs', kind: 'ügyesség', bg: '#090e20', time: 110,
  how: 'Megszakítás nélkül fényt húzol magad után. Ne menj neki semminek, szorult helyzetben ugord át.',
  pad: { kind: 'stick', a: 'Átugrás', b: '' },
  create(g) {
    const n = g.P.length; let grid, all, delta = [], wait, clear = 0, round = 0;
    const start = () => {
      grid = new Int32Array(GW * GH); all = []; delta = []; clear = 1; wait = round++ ? 0.8 : 0.3;
      const o = rand(TAU);
      g.P.forEach((p, i) => { const a = o + (i / n) * TAU; Object.assign(p, { r: 24, x: 800 + Math.cos(a) * 480, y: 450 + Math.sin(a) * 270, dir: a + Math.PI / 2 + rand(-0.4, 0.4), out: 0, jump: 0, jc: 0 }); });
    };
    start();
    const cell = (x, y) => { const cx = Math.floor(x / Q), cy = Math.floor(y / Q); return cx < 0 || cy < 0 || cx >= GW || cy >= GH ? -1 : cy * GW + cx; };
    const mark = (p, x, y, tick) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = cell(x + a * Q, y + b * Q); if (c >= 0) grid[c] = (p.i + 1) * 100000 + tick; } };
    // A saját friss nyom nem számít ütközésnek (tick különbség alapján).
    const blocked = (p, x, y, tick) => { const c = cell(x, y); if (c < 0) return true; const v = grid[c]; return v > 0 && !(Math.floor(v / 100000) === p.i + 1 && tick - (v % 100000) < 14); };
    let tick = 0;
    return {
      init: () => ({ all: [...all] }),
      step(dt) {
        if (wait > 0) { wait -= dt; return; }
        tick++; const sp = 175 + Math.min(70, g.t * 0.7);
        for (const p of g.P) {
          if (p.out) continue;
          p.jc = Math.max(0, p.jc - dt); p.jump = Math.max(0, p.jump - dt);
          if (Math.hypot(p.in.x, p.in.y) > 0.3) p.dir += clamp(angDiff(p.dir, Math.atan2(p.in.y, p.in.x)), -3.5 * dt, 3.5 * dt);
          if (p.hit.a && !p.jc) { p.jump = 0.45; p.jc = JUMP; g.fx('jump', p.x, p.y, p.i); }
          const ox = p.x, oy = p.y; p.x += Math.cos(p.dir) * sp * dt; p.y += Math.sin(p.dir) * sp * dt;
          const wall = p.x < B || p.y < B || p.x > 1600 - B || p.y > 900 - B, hit = [-0.7, 0, 0.7].some((o) => blocked(p, p.x + Math.cos(p.dir + o) * NOSE, p.y + Math.sin(p.dir + o) * NOSE, tick)); // a fej orra és két válla
          if (wall || (!p.jump && hit)) {
            p.out = 1; g.fx('boom', p.x, p.y, p.i); g.buzz(p, 300); for (const q of g.P) if (!q.out) q.score++; continue;
          }
          mark(p, p.x, p.y, tick); const s = [p.i, R(ox), R(oy), R(p.x), R(p.y)]; delta.push(s); all.push(s); // a csík sosem szakad meg, ugrás közben sem
        }
        if (g.P.filter((p) => !p.out).length <= (n > 1 ? 1 : 0)) { if (g.t > g.def.time - 12) g.finish(); else start(); }
      },
      pl: (p) => ({ d: p.out, a: +p.dir.toFixed(2), j: p.jump ? 1 : 0, jr: p.jc ? 0 : 1 }),
      snap() { const s = { n: delta, cl: clear }; delta = []; clear = 0; return s; },
      bot(p) {
        const far = [110, 260, 480][p.lv], look = (a) => { for (let d = 14; d < far; d += 7) { const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, u = -Math.sin(a) * 9, v = Math.cos(a) * 9; if (blocked(p, x, y, tick) || blocked(p, x + u, y + v, tick) || blocked(p, x - u, y - v, tick)) return d; } return far; };
        let best = -1, ba = p.dir; for (const o of p.lv === 2 ? [0, 0.2, -0.2, 0.45, -0.45, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7] : [0, 0.35, -0.35, 0.8, -0.8, 1.3, -1.3]) { const d = look(p.dir + o) - Math.abs(o) * 14 + rand(8); if (d > best) { best = d; ba = p.dir + o; } }
        p.in.x = Math.cos(ba); p.in.y = Math.sin(ba); if (best < 45 && luck(p, 0.2)) p.in.a = 1;
      },
    };
  },
};
