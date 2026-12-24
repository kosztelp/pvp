import { about, mapPicker, moveTop, circleRect, bump, unit, clamp, dist, steer, R1, luck } from '../lib.js';
export const MAPS = [ // pegs: [x, y, sugár]; spin: ennyi rad/mp-cel keringenek a pálya közepe körül
  { id: 'klasszikus', name: 'Klasszikus', hint: 'Üres posztó, tiszta foci.', pegs: [] },
  { id: 'bojak', name: 'Bóják', hint: 'A felezővonalon két gumibója áll, a labda lepattan róluk.', pegs: [[800, 215, 30], [800, 725, 30]] },
  { id: 'negyes', name: 'Négy bója', hint: 'Négy gumibója a középkörnél: lőj közöttük, vagy pattintsd le róluk.', pegs: [[620, 290, 26], [980, 290, 26], [620, 650, 26], [980, 650, 26]] },
  { id: 'kapusok', name: 'Kapusok', hint: 'Mindkét kapu előtt áll egy bója. Oldalról kell belőni.', pegs: [[222, 470, 28], [1378, 470, 28]] },
  { id: 'korforgo', name: 'Körforgó', hint: 'Három bója kering a középkör körül. Várd ki a rést.', pegs: [[0, 240, 26], [2.094, 240, 26], [4.189, 240, 26]], spin: 0.7 },
];
const nextMap = mapPicker(MAPS);
const X0 = 110, X1 = 1490, Y0 = 90, Y1 = 850, GY0 = 340, GY1 = 600, POST = 8, CR = 96, BTN = 44, BALL = 19, REACH = 48;
/** A fakeret lekerekített sarka: ami belelógna, azt visszatolja és visszapattintja. */
function corner(o, e) {
  const cx = o.x < X0 + CR ? X0 + CR : o.x > X1 - CR ? X1 - CR : null, cy = o.y < Y0 + CR ? Y0 + CR : o.y > Y1 - CR ? Y1 - CR : null; if (cx === null || cy === null) return;
  const dx = o.x - cx, dy = o.y - cy, d = Math.hypot(dx, dy), max = CR - o.r; if (d <= max) return; const nx = dx / d, ny = dy / d, v = o.vx * nx + o.vy * ny; o.x = cx + nx * max; o.y = cy + ny * max; if (v > 0) { o.vx -= (1 + e) * v * nx; o.vy -= (1 + e) * v * ny; }
}
export default {
  id: 'soccer', name: 'Gombfoci', cat: 'vs', kind: 'csapat', bg: '#0b2419', time: 100, even: true, teams: true,
  how: 'Told a gombod, és lődd kapura a labdát: arra megy, amerre a nyíl mutat. Az utolsó fél percben bejön a második labda.',
  pad: { kind: 'stick', a: 'Lövés', b: 'Pöccintés' },
  create(g) {
    const goals = [0, 0], map = nextMap(g), pegs = () => (map.spin ? map.pegs.map(([a, d, r]) => [800 + Math.cos(a + g.t * map.spin) * d, 470 + Math.sin(a + g.t * map.spin) * d, r]) : map.pegs); let balls = [], pause = 0, two = false;
    const ball = (x = 800, y = 470) => ({ i: balls.length, x, y, vx: 0, vy: 0, r: BALL, sx: x, sy: y, st: 0, free: 0 });
    const reset = () => { balls = two ? [ball(800, 300), { ...ball(800, 640), i: 1 }] : [ball()]; const c = [0, 0]; g.P.forEach((p) => { const k = c[p.team]++, m = g.P.filter((q) => q.team === p.team).length; p.x = p.team ? 1150 + (k % 2) * 130 : 450 - (k % 2) * 130; p.y = 470 + (k - (m - 1) / 2) * 150; p.vx = p.vy = 0; p.face = p.team ? -1 : 1; p.dir = p.team ? Math.PI : 0; }); };
    g.P.forEach((p, i) => { p.r = BTN; p.team = i % 2; p.kc = p.sc = 0; }); reset();
    /** A lőtávolságban lévő legközelebbi labda. A lövés pontosan `p.dir` felé megy: ezt mutatja a nyíl is. */
    const target = (p) => (p.kc ? null : balls.filter((b) => !b.free && dist(p, b) < p.r + b.r + REACH).sort((a, b) => dist(p, a) - dist(p, b))[0]);
    const inGoal = (b) => b.y > GY0 && b.y < GY1;
    return {
      init: () => ({ map: about(map), f: [X0, X1, Y0, Y1, GY0, GY1, CR] }),
      step(dt) {
        if (!two && g.t > g.def.time - 30) { two = true; balls.push({ ...ball(800, Y0 + 60), i: 1 }); g.fx('alarm', 800, 150); }
        if (pause > 0) { pause -= dt; if (pause <= 0) reset(); }
        for (const p of g.P) {
          p.kc = Math.max(0, p.kc - dt); p.sc = Math.max(0, p.sc - dt); moveTop(p, dt, { acc: 1800, drag: 4.1 });
          if (p.hit.b && !p.sc) { const [x, y] = unit(p.in.x, p.in.y, Math.cos(p.dir), Math.sin(p.dir)); p.vx += x * 900; p.vy += y * 900; p.sc = 1.5; g.fx('dash', p.x, p.y, p.i); }
          if (p.hit.a && !p.kc) {
            const b = target(p); p.kc = 0.35;
            if (b) { b.vx = Math.cos(p.dir) * 1150; b.vy = Math.sin(p.dir) * 1150; b.by = p; b.pass = 0.2; // a lövő gombján átmegy, hogy ne pattanjon el a nyíl irányából
              g.fx('kick', b.x, b.y, p.i); g.buzz(p, 40); }
          }
        }
        for (let i = 0; i < g.P.length; i++) for (let j = i + 1; j < g.P.length; j++) if (bump(g.P[i], g.P[j], 0.9) > 420) g.fx('hit', g.P[i].x, g.P[i].y, i);
        const PG = pegs(); for (const p of g.P) for (const [x, y, r] of PG) bump(p, { x, y, vx: 0, vy: 0, r }, 0.35, 1, 1e6);
        for (const b of balls) {
          const f = Math.exp(-0.75 * dt); b.vx *= f; b.vy *= f; b.x += b.vx * dt; b.y += b.vy * dt;
          if (!b.free) for (const p of g.P) if (b.by !== p || !(b.pass > 0)) bump(p, b, 0.7, 4, 1);
          b.pass = Math.max(0, (b.pass || 0) - dt);
          const s = Math.hypot(b.vx, b.vy); if (s > 1300) { b.vx *= 1300 / s; b.vy *= 1300 / s; }
          if (b.y < Y0 + b.r) { b.y = Y0 + b.r; b.vy = Math.abs(b.vy) * 0.8; } if (b.y > Y1 - b.r) { b.y = Y1 - b.r; b.vy = -Math.abs(b.vy) * 0.8; }
          for (const x of [X0, X1]) for (const y of [GY0, GY1]) { const v = bump(b, { x, y, vx: 0, vy: 0, r: POST }, 0.8, 1, 1e6); if (v > 200) g.fx('tick', x, y); }
          for (const [x, y, r] of PG) if (bump(b, { x, y, vx: 0, vy: 0, r }, 0.95, 1, 1e6) > 160) g.fx('tick', x, y);
          corner(b, 0.8);
          if (b.x < X0 || b.x > X1) { const lo = GY0 + b.r, hi = GY1 - b.r; if (b.y > GY0 - POST && b.y < lo) { b.y = lo; b.vy = Math.abs(b.vy) * 0.4; } if (b.y < GY1 + POST && b.y > hi) { b.y = hi; b.vy = -Math.abs(b.vy) * 0.4; } }
          if (!inGoal(b)) { if (b.x < X0 + b.r) { b.x = X0 + b.r; b.vx = Math.abs(b.vx) * 0.8; } if (b.x > X1 - b.r) { b.x = X1 - b.r; b.vx = -Math.abs(b.vx) * 0.8; } }
          else if (pause <= 0 && (b.x < X0 - b.r || b.x > X1 + b.r)) { const t = b.x < 800 ? 1 : 0; goals[t]++; pause = 1.5; g.fx('goal', b.x, b.y, g.P.find((p) => p.team === t)?.i ?? -1); g.P.forEach((p) => { p.score = goals[p.team]; g.buzz(p, 200); }); }
          b.x = clamp(b.x, 45, 1555);
          if (Math.hypot(b.x - b.sx, b.y - b.sy) > 40) { b.sx = b.x; b.sy = b.y; b.st = 0; } // beszorult labda: másfél másodperc után kiugrik a tömegből
          else if (pause <= 0 && (b.st += dt) > 1.5 && g.P.some((p) => dist(p, b) < p.r + b.r + 6)) { const [x, y] = unit(800 - b.x + (Math.random() - 0.5) * 500, 470 - b.y + (Math.random() - 0.5) * 500); b.vx = x * 900; b.vy = y * 900; b.free = 0.35; b.st = 0; g.fx('jump', b.x, b.y); }
          b.free = Math.max(0, b.free - dt);
        }
        if (balls.length > 1) bump(balls[0], balls[1], 0.9);
        for (const p of g.P) { const x = clamp(p.x, X0 + BTN, X1 - BTN), y = clamp(p.y, Y0 + BTN, Y1 - BTN); if (x !== p.x) { p.x = x; p.vx *= -0.35; } if (y !== p.y) { p.y = y; p.vy *= -0.35; } corner(p, 0.35); } // a gomb a kereten belül marad
      },
      pl: (p) => ({ tm: p.team, r: BTN, a: +p.dir.toFixed(2) }), snap: () => ({ o: balls.map((b) => ({ i: b.i, x: R1(b.x), y: R1(b.y), r: b.r })), g: goals, pg: pegs().map((q) => q.map(R1)) }),
      bot(p) {
        const b = [...balls].sort((x, y) => dist(p, x) - dist(p, y))[0], gx = p.team ? X0 : X1, own = p.team ? X1 : X0, mates = g.P.filter((q) => q.team === p.team);
        const first = mates.reduce((a, q) => (dist(q, b) < dist(a, b) ? q : a), p) === p;
        if (!first) { steer(p, (b.x + own) / 2, (b.y + 470) / 2 + (p.i % 3 - 1) * 90, 0.7); return; }
        p.aim = p.aim === undefined || Math.random() < 0.01 ? (Math.random() - 0.5) * [640, 420, 240][p.lv] : p.aim; const [ax, ay] = unit(gx - b.x, 470 + p.aim * Math.min(1, Math.abs(gx - b.x) / 500) - b.y); steer(p, b.x - ax * 55, b.y - ay * 55, 0.9);
        const [dx, dy] = unit(b.x - p.x, b.y - p.y); if (dist(p, b) < 95 && dx * ax + dy * ay > 0.6) { p.in.x = ax; p.in.y = ay; if (luck(p, 0.15)) p.in.a = 1; } else if (dist(p, b) < 95 && Math.random() < 0.03) { p.in.y = Math.random() < 0.5 ? -1 : 1; p.in.a = 1; }
      },
    };
  },
};
