import { moveTop, circleRect, bump, unit, clamp, dist, steer, R1 } from '../lib.js';
const X0 = 110, X1 = 1490, Y0 = 90, Y1 = 850, GY0 = 340, GY1 = 600, POST = 8;
export default {
  id: 'soccer', name: 'Aréna', cat: 'vs', kind: 'csapat', bg: '#0b2419', time: 100, even: true, teams: true,
  how: 'Két csapat, két kapu. Az utolsó fél percben bejön a második labda.',
  pad: { kind: 'stick', a: 'Lövés', b: 'Becsúszás' },
  create(g) {
    const goals = [0, 0]; let balls = [], pause = 0, two = false;
    const ball = (x = 800, y = 470) => ({ i: balls.length, x, y, vx: 0, vy: 0, r: 26 });
    const reset = () => { balls = two ? [ball(800, 300), { ...ball(800, 640), i: 1 }] : [ball()]; const c = [0, 0]; g.P.forEach((p) => { const k = c[p.team]++, m = g.P.filter((q) => q.team === p.team).length; p.x = p.team ? 1150 + (k % 2) * 130 : 450 - (k % 2) * 130; p.y = 470 + (k - (m - 1) / 2) * 150; p.vx = p.vy = 0; p.face = p.team ? -1 : 1; p.dir = p.team ? Math.PI : 0; }); };
    g.P.forEach((p, i) => { p.r = 38; p.team = i % 2; p.kc = p.sc = 0; }); reset();
    const inGoal = (b) => b.y > GY0 && b.y < GY1;
    return {
      init: () => ({ f: [X0, X1, Y0, Y1, GY0, GY1] }),
      step(dt) {
        if (!two && g.t > g.def.time - 30) { two = true; balls.push({ ...ball(800, Y0 + 60), i: 1 }); g.fx('alarm', 800, 150); }
        if (pause > 0) { pause -= dt; if (pause <= 0) reset(); }
        for (const p of g.P) {
          p.kc = Math.max(0, p.kc - dt); p.sc = Math.max(0, p.sc - dt); moveTop(p, dt, { acc: 2500, drag: 5.8 });
          if (p.hit.b && !p.sc) { const [x, y] = unit(p.in.x, p.in.y, Math.cos(p.dir), Math.sin(p.dir)); p.vx += x * 900; p.vy += y * 900; p.sc = 1.5; g.fx('dash', p.x, p.y, p.i); }
          p.x = clamp(p.x, 40, 1560); p.y = clamp(p.y, Y0 - 25, Y1 + 15);
          if (p.hit.a && !p.kc) {
            p.kc = 0.35;
            for (const b of balls) if (dist(p, b) < p.r + b.r + 48) { const [bx, by] = unit(b.x - p.x, b.y - p.y), m = Math.hypot(p.in.x, p.in.y), [x, y] = m > 0.3 ? unit(bx * 0.4 + p.in.x, by * 0.4 + p.in.y) : [bx, by]; b.vx = x * 1150; b.vy = y * 1150; g.fx('kick', b.x, b.y, p.i); g.buzz(p, 40); }
          }
        }
        for (let i = 0; i < g.P.length; i++) for (let j = i + 1; j < g.P.length; j++) if (bump(g.P[i], g.P[j], 0.9) > 420) g.fx('hit', g.P[i].x, g.P[i].y, i);
        for (const b of balls) {
          const f = Math.exp(-0.75 * dt); b.vx *= f; b.vy *= f; b.x += b.vx * dt; b.y += b.vy * dt;
          for (const p of g.P) bump(p, b, 0.7, 4, 1);
          const s = Math.hypot(b.vx, b.vy); if (s > 1300) { b.vx *= 1300 / s; b.vy *= 1300 / s; }
          if (b.y < Y0 + b.r) { b.y = Y0 + b.r; b.vy = Math.abs(b.vy) * 0.8; } if (b.y > Y1 - b.r) { b.y = Y1 - b.r; b.vy = -Math.abs(b.vy) * 0.8; }
          for (const x of [X0, X1]) for (const y of [GY0, GY1]) { const v = bump(b, { x, y, vx: 0, vy: 0, r: POST }, 0.8, 1, 1e6); if (v > 200) g.fx('tick', x, y); }
          if (b.x < X0 || b.x > X1) { const lo = GY0 + b.r, hi = GY1 - b.r; if (b.y > GY0 - POST && b.y < lo) { b.y = lo; b.vy = Math.abs(b.vy) * 0.4; } if (b.y < GY1 + POST && b.y > hi) { b.y = hi; b.vy = -Math.abs(b.vy) * 0.4; } }
          if (!inGoal(b)) { if (b.x < X0 + b.r) { b.x = X0 + b.r; b.vx = Math.abs(b.vx) * 0.8; } if (b.x > X1 - b.r) { b.x = X1 - b.r; b.vx = -Math.abs(b.vx) * 0.8; } }
          else if (pause <= 0 && (b.x < X0 - b.r || b.x > X1 + b.r)) { const t = b.x < 800 ? 1 : 0; goals[t]++; pause = 1.5; g.fx('goal', b.x, b.y, g.P.find((p) => p.team === t)?.i ?? -1); g.P.forEach((p) => { p.score = goals[p.team]; g.buzz(p, 200); }); }
          b.x = clamp(b.x, 45, 1555);
        }
        if (balls.length > 1) bump(balls[0], balls[1], 0.9);
      },
      pl: (p) => ({ tm: p.team }), snap: () => ({ o: balls.map((b) => ({ i: b.i, x: R1(b.x), y: R1(b.y), r: b.r })), g: goals }),
      bot(p) {
        const b = [...balls].sort((x, y) => dist(p, x) - dist(p, y))[0], gx = p.team ? X0 : X1, own = p.team ? X1 : X0, mates = g.P.filter((q) => q.team === p.team);
        const first = mates.reduce((a, q) => (dist(q, b) < dist(a, b) ? q : a), p) === p;
        if (!first) { steer(p, (b.x + own) / 2, (b.y + 470) / 2 + (p.i % 3 - 1) * 90, 0.7); return; }
        p.aim = p.aim === undefined || Math.random() < 0.01 ? (Math.random() - 0.5) * 420 : p.aim; const [ax, ay] = unit(gx - b.x, 470 + p.aim * Math.min(1, Math.abs(gx - b.x) / 500) - b.y); steer(p, b.x - ax * 55, b.y - ay * 55, 0.9);
        const [dx, dy] = unit(b.x - p.x, b.y - p.y); if (dist(p, b) < 95 && dx * ax + dy * ay > 0.6) { p.in.x = ax; p.in.y = ay; if (Math.random() < 0.15) p.in.a = 1; } else if (dist(p, b) < 95 && Math.random() < 0.03) { p.in.y = Math.random() < 0.5 ? -1 : 1; p.in.a = 1; }
      },
    };
  },
};
