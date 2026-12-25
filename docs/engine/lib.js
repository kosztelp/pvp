export const W = 1600, H = 900, TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const nearest = (p, list) => { let b = null, bd = Infinity; for (const o of list) { if (o === p) continue; const d = dist(p, o); if (d < bd) { bd = d; b = o; } } return b; };
export const R = Math.round, R1 = (v) => Math.round(v * 10) / 10;

/** Egységvektor; nulla hossznál az alapértelmezett irány. */
export const unit = (x, y, dx = 1, dy = 0) => { const l = Math.hypot(x, y); return l < 1e-6 ? [dx, dy] : [x / l, y / l]; };

/** Bot: mozogj a cél felé (vagy tőle el). */
/** Egy bot esélye valamire ebben a képkockában: a szintje szorozza (könnyű, közepes, nehéz). */
export const luck = (p, c) => Math.random() < c * [0.4, 1, 2.4][p.lv ?? 1];
export const steer = (p, x, y, k = 1) => { const [a, b] = unit(x - p.x, y - p.y, 0, 0); p.in.x = a * k; p.in.y = b * k; };

/** Célzás lövés közben: az az ellenfél, aki közel van, és nagyjából arra, amerre a kart húzzák. `cone`: ennél jobban nem tér el a húzás irányától; `extra`: módonkénti módosító (kisebb = fontosabb). */
export function lockOn(p, list, { cone = Infinity, pull = 90, extra } = {}) {
  const from = Math.hypot(p.in.x, p.in.y) > 0.25 ? Math.atan2(p.in.y, p.in.x) : p.dir; let best = null, bs = Infinity;
  for (const e of list) { const off = Math.abs(angDiff(from, Math.atan2(e.y - p.y, e.x - p.x))); if (off > cone) continue; const s = dist(p, e) - e.r + off * pull + (extra?.(e) ?? 0); if (s < bs) { bs = s; best = e; } } return best;
}
/** A cél iránya, a mozgását is beleszámítva `v` sebességű lövedéknél. */
export const leadAt = (p, t, v) => { const f = dist(p, t) / v; return Math.atan2(t.y + t.vy * f - p.y, t.x + t.vx * f - p.x); };

/** Felülnézetes mozgás csúszással; a nézési irányt is frissíti. */
export function moveTop(p, dt, { acc = 2600, drag = 6, on = true } = {}) {
  if (on) {
    p.vx += p.in.x * acc * dt; p.vy += p.in.y * acc * dt;
    if (Math.hypot(p.in.x, p.in.y) > 0.25) { p.dir = Math.atan2(p.in.y, p.in.x); if (Math.abs(p.in.x) > 0.15) p.face = Math.sign(p.in.x); }
  }
  const f = Math.exp(-drag * dt); p.vx *= f; p.vy *= f;
  p.x += p.vx * dt; p.y += p.vy * dt;
}
export function keepIn(p, x0 = 0, y0 = 30, x1 = W, y1 = H, e = 0.3) {
  const r = p.r;
  if (p.x < x0 + r) { p.x = x0 + r; p.vx = Math.abs(p.vx) * e; }
  if (p.x > x1 - r) { p.x = x1 - r; p.vx = -Math.abs(p.vx) * e; }
  if (p.y < y0 + r) { p.y = y0 + r; p.vy = Math.abs(p.vy) * e; }
  if (p.y > y1 - r) { p.y = y1 - r; p.vy = -Math.abs(p.vy) * e; }
}
/** Két kör rugalmas ütközése. Visszaadja a becsapódás erejét, vagy 0-t. */
export function bump(a, b, e = 0.8, ma = 1, mb = 1) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
  if (d >= min) return 0;
  const [nx, ny] = unit(dx, dy), pen = min - d, m = ma + mb;
  a.x -= (nx * pen * mb) / m; a.y -= (ny * pen * mb) / m; b.x += (nx * pen * ma) / m; b.y += (ny * pen * ma) / m;
  const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (v <= 0) return 1;
  const j = ((1 + e) * v) / (1 / ma + 1 / mb);
  a.vx -= (j / ma) * nx; a.vy -= (j / ma) * ny; b.vx += (j / mb) * nx; b.vy += (j / mb) * ny;
  return v;
}
/** Kör kitolása téglalapból. Igaz, ha hozzáért. */
export function circleRect(p, q, e = 0) {
  const cx = clamp(p.x, q.x, q.x + q.w), cy = clamp(p.y, q.y, q.y + q.h);
  let dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
  if (d >= p.r) return false;
  if (d < 1e-6) {
    const o = [[p.x - q.x, -1, 0], [q.x + q.w - p.x, 1, 0], [p.y - q.y, 0, -1], [q.y + q.h - p.y, 0, 1]].sort((a, b) => a[0] - b[0])[0];
    dx = o[1]; dy = o[2]; p.x += dx * (o[0] + p.r); p.y += dy * (o[0] + p.r);
  } else { dx /= d; dy /= d; p.x += dx * (p.r - d); p.y += dy * (p.r - d); }
  const v = p.vx * dx + p.vy * dy;
  if (v < 0) { p.vx -= (1 + e) * v * dx; p.vy -= (1 + e) * v * dy; }
  return true;
}
/** Oldalnézetes ugrálás egyirányú platformokon: [{x,y,w}], y a felső él. */
export function stepPlat(g, p, plats, dt, { speed = 430, jump = 900, grav = 2300, jumps = 2 } = {}) {
  p.stun = Math.max(0, (p.stun || 0) - dt);
  const ctl = p.stun > 0 ? 0 : p.in.x, k = p.stun > 0 ? 0.8 : p.ground ? 14 : 7;
  p.vx += (ctl * speed - p.vx) * Math.min(1, k * dt);
  if (Math.abs(p.in.x) > 0.2 && !p.stun) p.face = Math.sign(p.in.x);
  p.air = p.ground ? 0 : (p.air || 0) + dt;
  if (p.ground) p.used = 0;
  if (p.hit.a && !p.stun) {
    if (p.air < 0.1 && !p.used) { p.vy = -jump; p.used = 1; p.ground = null; g.fx('jump', p.x, p.y + p.r, p.i); }
    else if ((p.used || 1) < jumps) { p.vy = -jump * 0.92; p.used = (p.used || 1) + 1; g.fx('jump', p.x, p.y + p.r, p.i); }
  }
  p.vy = Math.min(p.vy + grav * dt, 1300);
  const feet = p.y + p.r;
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.ground = null;
  if (p.vy >= 0) for (const q of plats) {
    if (q.gone || p.x < q.x - 12 || p.x > q.x + q.w + 12) continue;
    if (feet <= q.y + 3 && p.y + p.r >= q.y && !(p.in.y > 0.75 && !q.solid)) { p.y = q.y - p.r; p.vy = 0; p.ground = q; break; }
  }
}
/** Két szakasz legközelebbi pontjai: [ax, ay, bx, by]. */
function closest(a, b) {
  const on = (x, y, s) => { const ex = s[2] - s[0], ey = s[3] - s[1], t = clamp(((x - s[0]) * ex + (y - s[1]) * ey) / (ex * ex + ey * ey || 1), 0, 1); return [s[0] + ex * t, s[1] + ey * t]; };
  const ux = a[2] - a[0], uy = a[3] - a[1], vx = b[2] - b[0], vy = b[3] - b[1], den = ux * vy - uy * vx;
  if (Math.abs(den) > 1e-6) { const wx = b[0] - a[0], wy = b[1] - a[1], t = (wx * vy - wy * vx) / den, u = (wx * uy - wy * ux) / den; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) { const x = a[0] + ux * t, y = a[1] + uy * t; return [x, y, x, y]; } }
  let best = null, bd = Infinity; const tryIt = (ax, ay, bx, by) => { const d = Math.hypot(ax - bx, ay - by); if (d < bd - 1e-9) { bd = d; best = [ax, ay, bx, by]; } };
  for (const k of [0, 2]) { tryIt(a[k], a[k + 1], ...on(a[k], a[k + 1], b)); tryIt(...on(b[k], b[k + 1], a), b[k], b[k + 1]); }
  return best;
}
/** Hosszúkás test (kapszula) tengelye: `h` irányban `len` fél hosszal. */
export const spine = (p) => { const x = Math.cos(p.h) * p.len, y = Math.sin(p.h) * p.len; return [p.x - x, p.y - y, p.x + x, p.y + y]; };
/** Pont távolsága egy szakasztól. */
export const segDist = (x, y, s) => { const q = closest([x, y, x, y], s); return Math.hypot(q[0] - q[2], q[1] - q[3]); };
/** Két kapszula ütközése. Visszaadja a becsapódás erejét és helyét, vagy null-t. */
export function bumpCaps(a, b, e = 0.6) {
  const [ax, ay, bx, by] = closest(spine(a), spine(b)), d = Math.hypot(bx - ax, by - ay), min = a.r + b.r; if (d >= min) return null;
  const [nx, ny] = d < 1e-6 ? unit(b.x - a.x, b.y - a.y) : [(bx - ax) / d, (by - ay) / d], pen = (min - d) / 2;
  a.x -= nx * pen; a.y -= ny * pen; b.x += nx * pen; b.y += ny * pen; const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, at = { v: Math.max(0, v), x: (ax + bx) / 2, y: (ay + by) / 2, nx, ny };
  if (v > 0) { const j = ((1 + e) * v) / 2; a.vx -= j * nx; a.vy -= j * ny; b.vx += j * nx; b.vy += j * ny; } return at;
}
/** Pályaválasztó: amíg mind sorra nem került, egyik sem ismétlődik. A főmenü bemutatója (csak botok) nem fogyaszt a sorból; `g.map` kért pálya (tesztekhez). */
export function mapPicker(list) {
  let bag = [], last = null;
  const next = (g) => { const q = list.find((m) => m.id === g.map); if (q) return q; if (g.P.every((p) => p.bot)) return pick(list); if (!bag.length) { bag = shuffle(list); if (bag.at(-1) === last) bag.reverse(); } return (last = bag.pop()); };
  next.left = () => bag.length; return next;
}
/** Amit a képernyő kiír a pályáról. */
export const about = ({ id, name, hint }) => ({ id, name, hint });
/** Átmegy-e az a-b szakasz a téglalapon ([x, y, szél., mag.]), `m` ráhagyással? */
export function crosses(ax, ay, bx, by, [x, y, w, h], m = 0) {
  let t0 = 0, t1 = 1; for (const [p, d, lo, hi] of [[ax, bx - ax, x - m, x + w + m], [ay, by - ay, y - m, y + h + m]]) { if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return false; continue; } const a = (lo - p) / d, b = (hi - p) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); if (t0 >= t1) return false; } return true;
}
/** Merre induljon a bot a célja felé a falak közt: a cél maga, ha oda lát, különben a legjobb falsarok. */
export function route(p, tx, ty, walls, m = p.r) {
  const open = (ax, ay, bx, by) => !walls.some((q) => crosses(ax, ay, bx, by, q, m)); if (!walls.length || open(p.x, p.y, tx, ty)) return [tx, ty];
  let best = null, bd = Infinity; const k = m + 6;
  for (const [x, y, w, h] of walls) for (const [u, v] of [[x - k, y - k], [x + w + k, y - k], [x - k, y + h + k], [x + w + k, y + h + k]]) { if (u < m || v < m || u > W - m || v > H - m || Math.hypot(u - p.x, v - p.y) < 8) continue; let d = Math.hypot(u - p.x, v - p.y) + Math.hypot(tx - u, ty - v); if (d >= bd || !open(p.x, p.y, u, v)) continue; if (!open(u, v, tx, ty)) d += 350; if (d < bd) { bd = d; best = [u, v]; } }
  return best ?? [tx, ty];
}
