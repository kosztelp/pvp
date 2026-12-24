import { about, mapPicker, TAU, rand, dist, moveTop, bump, nearest, steer, unit, R1, lerp, luck } from '../lib.js';
/** out(x, y, r): mennyivel van a tábla szélén kívül a középponthoz mért pont (belül negatív); deep: a legmélyebb pontja a sugárhoz mérve; safe: biztonságos hely a közelben. */
const lobe = (x) => (x < 0 ? -0.62 : 0.62);
export const MAPS = [
  { id: 'korong', name: 'Jégkorong', hint: 'Sima, kerek tábla.', deep: 1, out: (x, y, r) => Math.hypot(x, y) - r },
  { id: 'fank', name: 'Lék', hint: 'A tábla közepén lék van, oda is be lehet esni.', deep: 0.38, out: (x, y, r) => { const d = Math.hypot(x, y); return Math.max(d - r, r * 0.24 - d); }, safe: (x, y, r) => { const d = Math.hypot(x, y) || 1; return [(x / d) * r * 0.62, (y / d) * r * 0.62]; } },
  { id: 'negyzet', name: 'Négyzet', hint: 'Négy sarok, ahová könnyű beszorítani valakit.', deep: 0.88, out: (x, y, r) => Math.max(Math.abs(x), Math.abs(y)) - r * 0.88 },
  { id: 'nyolcas', name: 'Két tó', hint: 'Két tábla összefagyva. A keskeny nyakon veszélyes átmenni.', deep: 0.72, out: (x, y, r) => Math.hypot(x - lobe(x) * r, y) - r * 0.72, safe: (x, y, r) => [lobe(x) * r, 0] },
  { id: 'gumik', name: 'Gumioszlopok', hint: 'Három oszlop visszapattint, ha nekilöknek.', deep: 1, out: (x, y, r) => Math.hypot(x, y) - r, posts: [0, 1, 2].map((k) => [Math.round(Math.cos((k / 3) * TAU - TAU / 4) * 120), Math.round(Math.sin((k / 3) * TAU - TAU / 4) * 120), 28]) },
  { id: 'vandor', name: 'Vándorló tábla', hint: 'A tábla oldalra úszik, és nem visz magával. Tarts vele!', deep: 1, out: (x, y, r) => Math.hypot(x, y) - r, drift: [230, 13] },
];
const nextMap = mapPicker(MAPS);
const CY = 470, FREE = 650, EXTRA = 350;
/** FREE erősségig a lökés változatlan, fölötte lágyan telítődik: FREE + EXTRA a plafon. */
const soften = (p, vx, vy) => { const dx = p.vx - vx, dy = p.vy - vy, d = Math.hypot(dx, dy); if (d <= FREE) return; const k = (FREE + EXTRA * Math.tanh((d - FREE) / EXTRA)) / d; p.vx = vx + dx * k; p.vy = vy + dy * k; };
export default {
  id: 'sumo', name: 'Perem', cat: 'vs', kind: 'harc', bg: '#0a2029', time: 75,
  how: 'Lökd le a többieket a jégről. A tábla közben egyre kisebb.',
  pad: { kind: 'stick', a: 'Lendület', b: 'Páncél' },
  create(g) {
    const n = g.P.length, map = nextMap(g), out = (x, y) => map.out(x - CX, y - CY, rad), safe = (p) => { const [x, y] = map.safe?.(p.x - CX, p.y - CY, rad) ?? [0, 0]; return [CX + x, CY + y]; }, posts = map.posts ?? []; let rad = 380, CX = 800;
    const spawn = (p) => { for (let k = 0; k < 60; k++) { p.x = CX + rand(-1, 1) * rad * 1.3; p.y = CY + rand(-1, 1) * rad; if (out(p.x, p.y) < -Math.min(95, rad * map.deep * 0.6) && posts.every(([x, y, r]) => Math.hypot(p.x - CX - x, p.y - CY - y) > r + p.r)) break; [p.x, p.y] = safe(p); } p.vx = p.vy = 0; p.dead = 0; p.inv = 1.2; p.by = null; };
    g.P.forEach((p, i) => { p.r = 42; p.x = CX + Math.cos((i / n) * TAU) * 230; p.y = CY + Math.sin((i / n) * TAU) * 230; if (map.id === 'nyolcas') { const m = Math.ceil(n / 2), k = i >> 1, a = (k / m) * TAU + 0.6; p.x = CX + (i % 2 ? 1 : -1) * 0.62 * rad + Math.cos(a) * 110; p.y = CY + Math.sin(a) * 110; } p.cd = p.arm = p.acd = p.dash = p.dead = p.inv = 0; });
    return {
      init: () => ({ map: about(map), posts }),
      step(dt) {
        if (map.drift) CX = 800 + Math.sin((Math.max(0, g.t - 2) / map.drift[1]) * TAU) * map.drift[0];
        rad = lerp(380, 215, Math.min(1, g.t / 65));
        for (const p of g.P) {
          for (const k of ['cd', 'arm', 'acd', 'dash', 'inv']) p[k] = Math.max(0, p[k] - dt);
          if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) spawn(p); continue; }
          moveTop(p, dt, { acc: p.arm ? 700 : 1500, drag: p.arm ? 5 : 1.7 });
          if (p.hit.a && !p.cd) { const [x, y] = unit(p.in.x, p.in.y, Math.cos(p.dir), Math.sin(p.dir)); p.vx += x * 640; p.vy += y * 640; p.cd = 0.9; p.dash = 0.35; g.fx('dash', p.x, p.y, p.i); }
          if (p.hit.b && !p.acd) { p.arm = 0.8; p.acd = 3; g.fx('shield', p.x, p.y, p.i); }
          if (out(p.x, p.y) > 14) {
            p.dead = 1.5; g.fx('splash', p.x, p.y, p.i); g.buzz(p, 250);
            if (p.by && g.t - p.byT < 4) { p.by.score++; g.fx('point', p.x, p.y, p.by.i); }
          }
        }
        const was = g.P.map((p) => [p.vx, p.vy]);
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const a = g.P[i], b = g.P[j]; if (a.dead > 0 || b.dead > 0 || a.inv || b.inv) continue;
          const v = bump(a, b, a.dash || b.dash ? 1.7 : 1.05, a.arm ? 5 : 1, b.arm ? 5 : 1);
          if (v) { a.by = b; b.by = a; a.byT = b.byT = g.t; if (v > 160) { g.fx('hit', (a.x + b.x) / 2, (a.y + b.y) / 2, a.i); g.buzz(a); g.buzz(b); } }
        }
        for (const p of g.P) if (!(p.dead > 0)) for (const [x, y, r] of posts) if (bump(p, { x: CX + x, y: CY + y, vx: 0, vy: 0, r }, 1.25, 1, 1e6) > 160) g.fx('hit', p.x, p.y, p.i);
        g.P.forEach((p, i) => soften(p, ...was[i])); // egyszerre több ütközés sem adódhat össze
      },
      pl: (p) => ({ d: p.dead > 0 ? 1 : 0, v: p.inv > 0 ? 1 : 0, sh: p.arm > 0 ? 1 : 0 }),
      snap: () => ({ R: R1(rad), cx: R1(CX) }),
      bot(p) {
        const e = nearest(p, g.P.filter((q) => !(q.dead > 0))), edge = rad * (1 + out(p.x, p.y) / (map.deep * rad)), home = safe(p);
        if (edge > rad * 0.72 || !e) { steer(p, ...home); p.in.b = edge > rad * 0.85 ? 1 : 0; return; }
        if (p.lv === 2) { // a nehéz bot a közép felől támad, és csak akkor lendül, ha kifelé löki a másikat
          const [ox, oy] = unit(e.x - home[0], e.y - home[1]), [tx, ty] = unit(e.x - p.x, e.y - p.y), good = ox * tx + oy * ty, d = dist(p, e); if (edge > rad * 0.6 && good < 0.2) { p.in.b = d < 130 ? 1 : 0; steer(p, ...home); return; }
          steer(p, e.x + e.vx * 0.12 - ox * (good < 0.5 ? 80 : 0), e.y + e.vy * 0.12 - oy * (good < 0.5 ? 80 : 0)); if (d < 190 && good > 0.4 && edge < rad * 0.6 && Math.random() < 0.15) p.in.a = 1; return;
        }
        steer(p, e.x, e.y, 0.85); if (dist(p, e) < 190 && luck(p, 0.035)) p.in.a = 1;
      },
    };
  },
};
