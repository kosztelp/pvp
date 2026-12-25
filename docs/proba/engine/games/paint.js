import { moveTop, keepIn, about, circleRect, crosses, mapPicker, route, bump, unit, TAU, nearest, dist, steer, rand, R, luck } from '../lib.js';
const Q = 20, GW = 80, GH = 45;
export const MAPS = [ // walls: [x, y, szélesség, magasság], 20-as rácson
  { id: 'nyilt', name: 'Nyílt padló', hint: 'Semmi sincs útban, a tempó dönt.', walls: [] },
  { id: 'kereszt', name: 'Kereszt', hint: 'Négy negyed, a közepén nem lehet átmenni.', walls: [[780, 200, 40, 500], [480, 430, 640, 40]] },
  { id: 'szobak', name: 'Szobák', hint: 'Három terem ajtókkal. Zárd el az utat, és fesd be nyugodtan.', walls: [[520, 0, 40, 180], [520, 320, 40, 260], [520, 720, 40, 180], [1040, 0, 40, 180], [1040, 320, 40, 260], [1040, 720, 40, 180]] },
  { id: 'oszlopok', name: 'Oszlopcsarnok', hint: 'A tömbök közt szűk utcák vannak.', walls: [[500, 180, 100, 100], [1000, 180, 100, 100], [500, 620, 100, 100], [1000, 620, 100, 100], [750, 400, 100, 100], [220, 260, 100, 100], [220, 540, 100, 100], [1280, 260, 100, 100], [1280, 540, 100, 100]] },
  { id: 'udvar', name: 'Belső udvar', hint: 'A fal mögött van egy udvar, a sarkainál lehet bejutni.', walls: [[480, 260, 640, 40], [480, 600, 640, 40], [280, 340, 40, 220], [1280, 340, 40, 220]] },
];
const nextMap = mapPicker(MAPS);
export default {
  id: 'paint', name: 'Terület', cat: 'vs', kind: 'ügyesség', bg: '#c9ccc6', time: 70,
  how: 'Foglald el a padlót a saját színeddel. A végén a legnagyobb terület nyer.',
  pad: { kind: 'stick', a: 'Robbanás', b: 'Vetődés' },
  create(g) {
    const n = g.P.length, grid = new Int8Array(GW * GH).fill(-1), cnt = new Array(n).fill(0), map = nextMap(g), WL = map.walls.map(([x, y, w, h]) => ({ x, y, w, h })); let sp = [], open = GW * GH;
    for (const [x, y, w, h] of map.walls) for (let cy = y / Q; cy < (y + h) / Q; cy++) for (let cx = x / Q; cx < (x + w) / Q; cx++) { grid[cy * GW + cx] = -2; open--; } // -2: fal, nem festhető
    g.P.forEach((p, i) => { p.r = 38; p.x = 800 + Math.cos((i / n) * TAU) * 600; p.y = 450 + Math.sin((i / n) * TAU) * 330; p.cd = 1; p.dc = p.stun = 0; p.lx = -99; p.ly = 0; for (const w of WL) circleRect(Object.assign(p, { vx: 0, vy: 0 }), w); });
    const splat = (p, x, y, r) => {
      for (let cy = Math.max(0, Math.floor((y - r) / Q)); cy <= Math.min(GH - 1, (y + r) / Q); cy++) for (let cx = Math.max(0, Math.floor((x - r) / Q)); cx <= Math.min(GW - 1, (x + r) / Q); cx++) {
        if (Math.hypot(cx * Q + 10 - x, cy * Q + 10 - y) > r) continue; const c = cy * GW + cx, o = grid[c]; if (o === p.i || o === -2) continue; if (o >= 0) cnt[o]--; grid[c] = p.i; cnt[p.i]++;
      }
      sp.push([p.i, R(x), R(y), R(r)]);
    };
    return {
      init: () => ({ map: about(map), walls: map.walls, grid: Array.from(grid) }),
      step(dt) {
        for (const p of g.P) {
          p.cd = Math.max(0, p.cd - dt); p.dc = Math.max(0, p.dc - dt); p.stun = Math.max(0, p.stun - dt);
          const c = Math.floor(p.y / Q) * GW + Math.floor(p.x / Q), own = grid[c] === p.i;
          moveTop(p, dt, { acc: own ? 2900 : 2350, drag: 6, on: !p.stun });
          if (p.hit.b && !p.dc) { const [x, y] = unit(p.in.x, p.in.y, Math.cos(p.dir), Math.sin(p.dir)); p.vx += x * 1100; p.vy += y * 1100; p.dc = 1.5; g.fx('dash', p.x, p.y, p.i); }
          keepIn(p); for (const w of WL) circleRect(p, w); if (Math.hypot(p.x - p.lx, p.y - p.ly) > 12) { splat(p, p.x, p.y, 42); p.lx = p.x; p.ly = p.y; }
          if (p.hit.a && !p.cd) { p.cd = 5; splat(p, p.x, p.y, 150); g.fx('splat', p.x, p.y, p.i); for (const q of g.P) if (q !== p && dist(p, q) < 175) { const [x, y] = unit(q.x - p.x, q.y - p.y); q.vx += x * 1000; q.vy += y * 1000; q.stun = 0.5; g.buzz(q, 150); } }
          p.score = cnt[p.i]; p.label = `${R((cnt[p.i] / open) * 100)}%`;
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (bump(g.P[i], g.P[j], 1) > 300) g.fx('hit', g.P[i].x, g.P[i].y, i);
      },
      pl: (p) => ({ c: p.cd ? 0 : 1, st: p.stun ? 1 : 0 }), snap() { const s = { sp }; sp = []; return s; },
      bot(p) {
        if (!p.goal || dist(p, p.goal) < 60 || Math.random() < 0.008) { let b = null, bs = -1; for (let k = 0; k < [5, 14, 40][p.lv]; k++) { const x = rand(40, 1560), y = rand(40, 860), o = grid[Math.floor(y / Q) * GW + Math.floor(x / Q)], s = (o === p.i ? 0 : o >= 0 ? 2 : 1.6) - Math.hypot(x - p.x, y - p.y) / 1100 + rand(0.3) - (o === -2 ? 9 : 0) - (map.walls.some((w) => crosses(p.x, p.y, x, y, w, 30)) ? 0.5 : 0); if (s > bs) { bs = s; b = { x, y }; } } p.goal = b; }
        steer(p, ...route(p, p.goal.x, p.goal.y, map.walls), 0.85); const e = nearest(p, g.P); if (!p.cd && luck(p, e && dist(p, e) < 170 ? 0.05 : 0.006)) p.in.a = 1;
      },
    };
  },
};
