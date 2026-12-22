import { moveTop, keepIn, circleRect, bump, unit, rand, pick, nearest, dist, steer, TAU, R } from '../lib.js';
const BOX = [{ x: 380, y: 230, w: 130, h: 130 }, { x: 1090, y: 230, w: 130, h: 130 }, { x: 380, y: 560, w: 130, h: 130 }, { x: 1090, y: 560, w: 130, h: 130 }, { x: 720, y: 400, w: 160, h: 110 }];
export default {
  id: 'bomb', name: 'Forró krumpli', cat: 'vs', kind: 'harc', bg: '#e23b4e', time: 85,
  how: 'Ketyeg a bomba! Érj hozzá valakihez, és add tovább, mielőtt robban.',
  pad: { kind: 'stick', a: 'Vetődés', b: '' },
  create(g) {
    const n = g.P.length; let bombs = [], pause = 1;
    g.P.forEach((p, i) => { p.r = 40; p.x = 800 + Math.cos((i / n) * TAU) * 560; p.y = 450 + Math.sin((i / n) * TAU) * 340; p.cd = p.dead = p.imm = 0; });
    const has = (p) => bombs.some((b) => b.p === p);
    return {
      init: () => ({ box: BOX }),
      step(dt) {
        if (!bombs.length && (pause -= dt) <= 0) {
          const k = n >= 5 ? 2 : 1, c = g.P.filter((p) => !(p.dead > 0));
          for (let i = 0; i < k && c.length; i++) { const p = c.splice(Math.floor(Math.random() * c.length), 1)[0]; bombs.push({ p, t: rand(8, 14), T: 0 }); g.buzz(p, 200); }
          g.fx('alarm', 800, 450);
        }
        for (const p of g.P) {
          p.cd = Math.max(0, p.cd - dt); p.imm = Math.max(0, p.imm - dt);
          if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { p.x = 800; p.y = 100; p.vx = p.vy = 0; } continue; }
          moveTop(p, dt, { acc: has(p) ? 3100 : 2550, drag: 6 });
          if (p.hit.a && !p.cd) { const [x, y] = unit(p.in.x, p.in.y, Math.cos(p.dir), Math.sin(p.dir)); p.vx += x * 900; p.vy += y * 900; p.cd = 1.6; g.fx('dash', p.x, p.y, p.i); }
          keepIn(p); for (const q of BOX) circleRect(p, q);
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const a = g.P[i], b = g.P[j]; if (a.dead > 0 || b.dead > 0 || !bump(a, b, 0.9)) continue;
          for (const [f, t] of [[a, b], [b, a]]) { const m = bombs.find((q) => q.p === f); if (m && !t.imm && !has(t)) { m.p = t; f.imm = 0.7; g.fx('pass', t.x, t.y, t.i); g.buzz(t, 200); break; } }
        }
        for (const b of bombs) {
          b.t -= dt; b.T += dt;
          if (b.t <= 0) {
            g.fx('boom', b.p.x, b.p.y, b.p.i); g.buzz(b.p, 500);
            for (const q of g.P) if (q !== b.p) { q.score++; if (dist(q, b.p) < 260) { const [x, y] = unit(q.x - b.p.x, q.y - b.p.y); q.vx += x * 1100; q.vy += y * 1100; } }
            b.p.dead = 2; b.gone = 1; pause = 1.6;
          }
        }
        bombs = bombs.filter((b) => !b.gone);
      },
      pl: (p) => ({ d: p.dead > 0 ? 1 : 0 }),
      snap: () => ({ bm: bombs.map((b) => [b.p.i, b.t < 3 ? 2 : b.t < 6 ? 1 : 0]) }),
      bot(p) {
        const free = g.P.filter((q) => !(q.dead > 0));
        if (has(p)) { const e = nearest(p, free.filter((q) => !has(q) && !q.imm)); if (e) { steer(p, e.x + e.vx * 0.2, e.y + e.vy * 0.2, 0.92); if (dist(p, e) < 220 && Math.random() < 0.05) p.in.a = 1; } return; }
        const h = nearest(p, bombs.map((b) => b.p));
        if (h && dist(p, h) < 480) { const [x, y] = unit(p.x - h.x, p.y - h.y), c = [(800 - p.x) / 800, (450 - p.y) / 450]; const k = Math.hypot(c[0], c[1]) > 0.7 ? 1.3 : 0.3; const [a, b] = unit(x + c[0] * k + c[1] * 0.4, y + c[1] * k - c[0] * 0.4); p.in.x = a * 0.9; p.in.y = b * 0.9; if (dist(p, h) < 150 && Math.random() < 0.05) p.in.a = 1; }
        else { p.in.x *= 0.9; p.in.y *= 0.9; }
      },
    };
  },
};
