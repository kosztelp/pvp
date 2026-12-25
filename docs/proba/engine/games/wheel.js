import { about, mapPicker, clamp, rand, shuffle, R, TAU } from '../lib.js';
const MAXR = 62, G = 1300, SUB = 4, TH = 6, NARROW = 36;
/** A fej a tengely fölött: középpontja ennyivel feljebb, és ekkora a sugara (a rajzzal egyezik). */
const HEAD = 40, HR = 36;
/** Áttétel: a nagy kerék lassabban forog, így átjut az akadályokon, de síkon és dombon a kicsi a gyorsabb. */
const spin = (r) => 12 * (38 / Math.max(20, r)) ** 1.5;
/** Tájak: a színük és az, hogy melyik szakaszok jönnek elő biztosan rajtuk; a többi szakasz sorsolt. */
export const MAPS = [
  { id: 'alkony', name: 'Alkony', hint: 'Vegyes terep, mindenből egy kicsi.', must: ['stairs', 'climb'] },
  { id: 'dunak', name: 'Dűnék', hint: 'Hosszú hullámok és buckák: itt a tempó számít.', must: ['waves', 'hills', 'valley'] },
  { id: 'jegmezo', name: 'Jégmező', hint: 'Szakadékok és éles peremek. Nagy kerék kell hozzájuk.', must: ['drop', 'saw', 'pits'] },
  { id: 'gyartelep', name: 'Gyártelep', hint: 'Tömbök, lépcsők, recés padló.', must: ['blocks', 'stairs', 'ribs'] },
];
const nextMap = mapPicker(MAPS), COUNT = 7;
function track(must) {
  const pts = [[-1400, 500], [-1400, 700], [0, 700]], ceil = [], marks = []; let x = 0, y = 700;
  const to = (dx, dy = 0) => { x += dx; y += dy; pts.push([x, y]); }, flat = (l) => to(l);
  const S = {
    hills() { for (let i = 0; i < 40; i++) to(32, Math.cos((i / 40) * TAU * 2.5) * 13); },
    stairs() { for (let i = 0; i < 7; i++) { to(2, -30 - i * 3); to(120); } flat(80); for (let i = 0; i < 4; i++) { to(3, 50); to(130); } },
    tunnel() { flat(60); ceil.push([x, x + 850, y - 124, y - 420]); for (let i = 0; i < 17; i++) to(50, 0); flat(120); },
    bumps() { for (let i = 0; i < 16; i++) { to(28, -20); to(28, 20); to(20); } },
    pits() { for (let i = 0; i < 4; i++) { flat(120); to(10, 46); to(74); to(10, -46); } flat(80); },
    climb() { for (let i = 0; i < 12; i++) to(60, -33); flat(130); to(420, 330); },
    waves() { for (let i = 0; i < 44; i++) to(32, Math.sin((i / 44) * TAU * 2) * 17); },
    valley() { to(330, 170); flat(90); to(330, -170); },
    drop() { flat(60); to(4, 110); flat(240); to(4, 90); flat(200); to(420, -200); },
    blocks() { for (let i = 0; i < 5; i++) { to(3, -34); to(70); to(3, 34); to(110); } },
    saw() { for (let i = 0; i < 6; i++) { to(3, -36); to(120, 36); } },
    ribs() { for (let i = 0; i < 24; i++) { to(16, -9); to(16, 9); to(12); } },
    teeth() { for (let i = 0; i < 6; i++) { to(70, -46); to(3, 46); to(90); } },
  };
  flat(420);
  const rest = shuffle(Object.keys(S).filter((k) => k !== 'tunnel' && !must.includes(k))); for (const k of shuffle(['tunnel', ...must, ...rest].slice(0, COUNT))) { marks.push([x, k]); S[k](); flat(170); }
  const end = x; flat(2800); return { pts, ceil, marks, end };
}
/** Egy vonalból kerék: egyenletesen mintázott pontok a tengely (100,100) körül. */
export function makeWheel(l) {
  const raw = []; for (let i = 0; i + 1 < l.length; i += 2) raw.push([((l[i] - 100) / 100) * MAXR, ((l[i + 1] - 100) / 100) * MAXR]);
  let len = 0; for (let i = 1; i < raw.length; i++) len += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
  if (raw.length < 2 || len < 25) return null;
  const st = Math.max(9, len / 34), out = [raw[0]]; let acc = 0;
  for (let i = 1; i < raw.length; i++) { let [ax, ay] = raw[i - 1]; const [bx, by] = raw[i]; let d = Math.hypot(bx - ax, by - ay); while (acc + d >= st) { const t = (st - acc) / d; ax += (bx - ax) * t; ay += (by - ay) * t; out.push([ax, ay]); d = Math.hypot(bx - ax, by - ay); acc = 0; } acc += d; }
  out.push(raw[raw.length - 1]);
  for (const v of out) { const m = Math.hypot(...v); if (m > MAXR) { v[0] *= MAXR / m; v[1] *= MAXR / m; } }
  const max = Math.max(...out.map((v) => Math.hypot(...v)));
  if (max < 14) for (const v of out) { v[0] *= 14 / max; v[1] *= 14 / max; }
  return out;
}
const circle = (r) => { const o = []; for (let i = 0; i <= 20; i++) o.push(100 + Math.cos((i / 20) * TAU) * r, 100 + Math.sin((i / 20) * TAU) * r); return o; };
const hook = (r) => { const o = []; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; o.push(100, 100, 100 + Math.cos(a) * r, 100 + Math.sin(a) * r, 100 + Math.cos(a + 0.5) * r, 100 + Math.sin(a + 0.5) * r, 100, 100); } return o; };
/** A botok kereke szakaszonként. */
const BEST = { hills: circle(45), stairs: circle(90), tunnel: circle(45), bumps: hook(95), pits: circle(70), climb: circle(50), teeth: circle(80), waves: circle(45), valley: circle(45), drop: circle(45), blocks: circle(88), saw: circle(88), ribs: circle(60) };
export default {
  id: 'wheel', name: 'Terep', cat: 'vs', kind: 'verseny', bg: '#2b1230', time: 150,
  how: 'A kis kerék gyorsabb, a nagy átjut az akadályokon. Rajzolj újat menet közben, ahogy változik a terep.',
  pad: { kind: 'wheel' },
  create(g) {
    const map = nextMap(g), T = track(map.must), P = T.pts; let fin = 0, endAt = Infinity; const ch = new Set();
    const seg = (x) => { let a = 0, b = P.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (P[m][0] <= x) a = m; else b = m - 1; } return a; };
    const ground = (x) => { const i = seg(x), [ax, ay] = P[i], [bx, by] = P[i + 1]; return ay + (by - ay) * clamp((x - ax) / (bx - ax || 1), 0, 1); };
    const setWheel = (p, l) => {
      const v = makeWheel(l); if (!v) return false;
      let r = Math.max(...v.map((q) => Math.hypot(...q)));
      const c = T.ceil.find((c) => p.x > c[0] - r && p.x < c[1] + r); if (c && r > NARROW) { for (const q of v) { q[0] *= NARROW / r; q[1] *= NARROW / r; } r = NARROW; }
      p.wh = v; p.rad = r; p.inert = 0.5 * Math.max(22, r) ** 2; let top = Infinity; for (let d = -r; d <= r; d += 6) top = Math.min(top, ground(p.x + d));
      p.y = Math.min(p.y, top - r - TH - 2); p.vy = Math.min(0, p.vy); p.stuck = 0; ch.add(p.i); g.fx('pick', -999, 0, p.i); return true;
    };
    g.P.forEach((p) => { p.x = 100; p.y = 600; p.ang = 0; p.w = 0; p.rad = 0; p.wh = null; p.stuck = 0; p.far = 0; p.place = 0; p.botIn = rand(0.8, 2.5); });
    const contact = (p, v, nx, ny, pen, dt) => {
      const rx = v[0], ry = v[1], rvx = p.vx - p.w * ry, rvy = p.vy + p.w * rx, vn = rvx * nx + rvy * ny;
      p.px = Math.abs(nx * pen) > Math.abs(p.px) ? nx * pen : p.px; p.py = Math.abs(ny * pen) > Math.abs(p.py) ? ny * pen : p.py;
      if (vn >= 0) return;
      const rn = rx * ny - ry * nx, jn = (-1.12 * vn) / (1 + (rn * rn) / p.inert); p.vx += jn * nx; p.vy += jn * ny; p.w += (rn * jn) / p.inert;
      const tx = -ny, ty = nx, vt = (p.vx - p.w * ry) * tx + (p.vy + p.w * rx) * ty, rt = rx * ty - ry * tx, jt = clamp(-vt / (1 + (rt * rt) / p.inert), -1.5 * jn - 6, 1.5 * jn + 6);
      p.vx += jt * tx; p.vy += jt * ty; p.w += (rt * jt) / p.inert;
    };
    const sim = (p, dt) => {
      if (!p.wh || p.rest > 0.4) return; const q = p.place ? 9 : 70; p.w += clamp((p.place ? 0 : spin(p.rad)) - p.w, -q * dt, q * dt); if (p.place) { p.vx *= Math.exp(-0.8 * dt); p.rest = Math.abs(p.vx) < 25 && Math.abs(p.vy) < 40 ? (p.rest || 0) + dt : 0; } p.vy += G * dt; p.vx *= Math.exp(-0.12 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.ang += p.w * dt; p.px = p.py = 0;
      const c = Math.cos(p.ang), s = Math.sin(p.ang);
      for (const q of p.wh) {
        const v = [q[0] * c - q[1] * s, q[0] * s + q[1] * c], x = p.x + v[0], y = p.y + v[1];
        const gy = ground(x); if (y + TH * 2.5 > gy) {
          let bd = 1e9, bx = 0, by = -1; const i0 = seg(x);
          for (let i = Math.max(0, i0 - 3); i <= Math.min(P.length - 2, i0 + 3); i++) { const [ax, ay] = P[i], ex = P[i + 1][0] - ax, ey = P[i + 1][1] - ay, t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1), dx = ax + ex * t - x, dy = ay + ey * t - y, d = Math.hypot(dx, dy); if (d < bd) { bd = d; bx = dx; by = dy; } }
          const under = y > gy, k = under ? 1 : -1; if (bd > 1e-6 && (under || bd < TH)) contact(p, v, (k * bx) / bd, (k * by) / bd, under ? bd + TH : TH - bd, dt);
        }
        for (const k of T.ceil) if (x > k[0] && x < k[1] && y - TH < k[2] && y > k[3]) { const a = x - k[0], b = k[2] - y + TH; if (a < b && a < 40) contact(p, v, -1, 0, a, dt); else contact(p, v, 0, 1, b, dt); }
      }
      p.x += p.px * 0.4; p.y += p.py * 0.4;
      for (const k of T.ceil) {
        const hy = p.y - HEAD, cx = clamp(p.x, k[0], k[1]), cy = clamp(hy, k[3], k[2]); let nx = p.x - cx, ny = hy - cy, d = Math.hypot(nx, ny), pen = HR - d;
        if (d < 1e-6) { const a = p.x - k[0], b = k[2] - hy; if (a < b) { nx = -1; ny = 0; pen = HR + a; } else { nx = 0; ny = 1; pen = HR + b; } } else { nx /= d; ny /= d; }
        if (pen <= 0) continue; p.x += nx * pen; p.y += ny * pen; const vn = p.vx * nx + p.vy * ny; if (vn < 0) { p.vx -= vn * nx; p.vy -= vn * ny; }
      }
      const sp = Math.hypot(p.vx, p.vy); if (sp > 900) { p.vx *= 900 / sp; p.vy *= 900 / sp; }
      p.w = clamp(p.w, -25, 25); if (p.x < -540) { p.x = -540; p.vx = 0; } if (p.x > T.end + 1000) { p.x = T.end + 1000; p.vx = Math.min(0, p.vx); }
    };
    return {
      init: () => ({ ...T, map: about(map), wh: g.P.map((p) => p.wh && p.wh.map((q) => q.map(R))) }),
      msg(p, m) { if (m.m === 'wheel' && Array.isArray(m.l) && !p.place) { const l = m.l.slice(0, 800).map(Number); if (l.every((v) => v >= -50 && v <= 250) && setWheel(p, l)) g.buzz(p, 30); } },
      step(dt) {
        for (const p of g.P) {
          for (let k = 0; k < SUB; k++) sim(p, dt / SUB);
          if (p.x > p.far + 12) { p.far = p.x; p.stuck = 0; } else if (p.wh && !p.place) p.stuck += dt;
          if (p.y > ground(p.x) + 60) { p.y = ground(p.x) - p.rad - 4; p.vy = 0; }
          if (!p.place && p.x >= T.end) { p.place = ++fin; p.stuck = 0; g.fx('goal', -999, 0, p.i); g.buzz(p, 300); if (fin === 1) endAt = g.t + 25; }
          p.score = p.place ? 1e6 - p.place : R(p.far); p.label = p.place ? `${p.place}. hely` : `${clamp(R((p.far / T.end) * 100), 0, 99)}%`;
        }
        if (fin === g.P.length || g.t > endAt) g.finish();
      },
      pl: (p) => ({ a: +p.ang.toFixed(2), sk: p.stuck > 2 && !p.place ? 1 : 0, pc: p.place }),
      snap() { const w = [...ch].map((i) => [i, g.P[i].wh.map((q) => q.map(R))]); ch.clear(); return { w }; },
      bot(p, dt) {
        const at = T.marks.findLast((m) => p.x > m[0] - 60); if (at && at !== p.at) { p.at = at; if (!p.place && Math.random() < [0, 0.4, 1][p.lv]) { p.k = -1; setWheel(p, BEST[at[1]]); p.botIn = 1.5; return; } } // új szakasz: hozzá való kereket rajzol
        p.botIn -= dt; if (p.place || (p.wh && p.stuck < [3, 1.6, 0.7][p.lv]) || p.botIn > 0) return; p.k = (p.k ?? Math.floor(rand(3))) + 1; const inT = T.ceil.some((c) => p.x > c[0] - 90 && p.x < c[1]); setWheel(p, inT ? circle(rand(38, 52)) : [circle(80), hook(95), circle(60), hook(75)][p.k % 4]); p.botIn = [2.4, 1.2, 0.5][p.lv];
      },
    };
  },
};
