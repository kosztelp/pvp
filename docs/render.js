import { drawArt, strokeLines, COLORS } from './art.js';
export const INK = '#1d1b4c', TAU = Math.PI * 2;
const W = 1600, H = 900;

// --- élő vonal: minden rajz három, kicsit eltérő változatban váltakozik ---
let frame = 0, now = 0;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hash = (a, b, c) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s) - 0.5; };
const jit = (x, y, k = 4) => [x + hash(x, y, frame + 1) * k, y + hash(y, x, frame + 7) * k];
export function beginFrame(t) { now = t; frame = still ? 0 : Math.floor(t / 170) % 3; }

export const cache = new Map(); // játékos-azonosító → { art, c, s: [vászon…] }
export function setArt(id, art) { cache.set(id, { art, c: cache.get(id)?.c ?? 0, s: null }); }
export function sprites(id, c) {
  let e = cache.get(id); if (!e) return null;
  if (e.c !== c || !e.s) {
    e.c = c; e.s = [0, 1, 2].map((f) => { const cv = document.createElement('canvas'); cv.width = cv.height = 360; const x = cv.getContext('2d'); x.scale(1.5, 1.5); x.translate(20, 20); let n = 0; drawArt(x, e.art, COLORS[c], () => (n++, hash(n, f * 3.1, 5) * 3.4)); return cv; });
  }
  return e.s;
}
export function avatar(id, c, size = 120) { const cv = document.createElement('canvas'); cv.width = cv.height = size; const s = sprites(id, c); if (s) cv.getContext('2d').drawImage(s[0], 0, 0, size, size); return cv; }

export function poly(ctx, pts, { fill, stroke = INK, w = 6, close = true, k = 4 } = {}) {
  ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](...jit(x, y, k))); if (close) ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke(); }
}
const box = (ctx, x, y, w, h, o) => poly(ctx, [[x, y], [x + w / 2, y], [x + w, y], [x + w, y + h], [x + w / 2, y + h], [x, y + h]], o);
function blob(ctx, x, y, r, o = {}) { const n = o.n || Math.max(14, Math.round(r / 5)), p = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = r * (1 + hash(i, o.seed || 1, 3) * (o.rough || 0.04)); p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } poly(ctx, p, o); }
export function text(ctx, s, x, y, size, { c = INK, o = '#fff', w = 0.22, a = 'center' } = {}) { ctx.font = `800 ${size}px Shantell, sans-serif`; ctx.textAlign = a; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; if (o) { ctx.strokeStyle = o; ctx.lineWidth = size * w * 1.6; ctx.strokeText(s, x, y); } ctx.fillStyle = c; ctx.fillText(s, x, y); }

const mem = new Map(); // mozgáskövetés a lábakhoz és a dőléshez
/** Egy karakter kirajzolása: lábak, test, név. */
export function char(ctx, G, p, r, o = {}) {
  const w = G.who(p.i); if (!w) return; const s = sprites(w.id, w.c); if (!s) return;
  let m = mem.get(w.id); if (!m) mem.set(w.id, (m = { x: p.x, y: p.y, t: now, vx: 0, vy: 0, walk: 0 }));
  const dt = Math.max(1, now - m.t) / 1000; if (now !== m.t) { const k = Math.min(1, dt * 12); let vx = (p.x - m.x) / dt, vy = (p.y - m.y) / dt; if (Math.hypot(vx, vy) > 2500) vx = vy = 0; m.vx += (vx - m.vx) * k; m.vy += (vy - m.vy) * k; m.walk += Math.hypot(m.vx, o.side ? 0 : m.vy) * dt * 0.05; m.x = p.x; m.y = p.y; m.t = now; }
  const k = r / 64, sp = Math.hypot(m.vx, m.vy), sq = o.side ? Math.max(-0.16, Math.min(0.22, Math.abs(m.vy) / 4200)) : Math.min(0.1, sp / 6000);
  ctx.save(); ctx.translate(p.x, p.y); if (p.v && Math.floor(now / 90) % 2) ctx.globalAlpha *= 0.45;
  if (!o.noLegs) {
    if (!o.side) { ctx.fillStyle = '#1d1b4c2e'; ctx.beginPath(); ctx.ellipse(0, r * 1.05, r * 0.85, r * 0.26, 0, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(4, 8 * k); ctx.lineCap = 'round'; const mv = sp > 40;
    for (const e of [-1, 1]) { const q = mv ? Math.sin(m.walk + (e > 0 ? Math.PI : 0)) : 0, up = o.side && Math.abs(m.vy) > 60; ctx.beginPath(); ctx.moveTo(e * r * 0.32, r * 0.5); const fx = e * r * 0.36 + (up ? e * r * 0.12 : q * r * 0.28), fy = up ? r * 1.02 : r * 1.08 - (mv ? Math.max(0, Math.cos(m.walk + (e > 0 ? Math.PI : 0))) * r * 0.2 : 0); ctx.lineTo(fx, fy); ctx.lineTo(fx + r * 0.15 * (p.f || 1), fy); ctx.stroke(); }
  }
  ctx.rotate((o.rot || 0) + Math.max(-0.28, Math.min(0.28, m.vx / 2400)) * (o.noLean ? 0 : 1)); ctx.translate(0, o.noLegs ? 0 : -r * 0.3); ctx.scale((p.f || 1) * (1 - sq * 0.6), 1 + sq); const z = 240 * k; ctx.drawImage(s[(frame + w.c) % 3], -120 * k, -124 * k, z, z); ctx.restore();
  if (!o.noName) text(ctx, w.name, p.x, Math.max(14, p.y - r * 1.55 - 10), 21, { o: '#fff' });
}
const pointer = (ctx, p, r, c) => { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); poly(ctx, [[r + 10, -13], [r + 32, 0], [r + 10, 13]], { fill: c, w: 5, k: 2 }); ctx.restore(); };
const pips = (ctx, p, n, of, r, c = '#ff4040') => { for (let i = 0; i < of; i++) { ctx.beginPath(); ctx.arc(p.x + (i - (of - 1) / 2) * 17, p.y + r * 1.42, 6.5, 0, TAU); ctx.fillStyle = i < n ? c : '#fff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); } };
const byY = (a) => [...a].sort((p, q) => p.y - q.y);
const layer = (fill) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); if (fill) { x.fillStyle = fill; x.fillRect(0, 0, W, H); } x.lineCap = 'round'; return x; };
/** Halvány kockarács a színes lapon: mindegyik pálya ugyanabból a füzetből való. */
function sheet(ctx, bg, line = '#ffffff30') { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = line; ctx.lineWidth = 2; ctx.beginPath(); for (let x = 50; x < W; x += 50) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = 50; y < H; y += 50) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke(); }

export const RENDER = {
  lobby: { draw(ctx, G, s) { poly(ctx, Array.from({ length: 33 }, (_, i) => [i * 50, 872]), { close: false, w: 7 }); for (const p of s.p) { char(ctx, G, p, 48, { side: 1, rot: p.wv ? Math.sin(now / 60) * 0.25 : 0 }); if (!G.who(p.i)?.on) text(ctx, 'zzz', p.x + 40, p.y - 60, 24); } } },
  sumo: { draw(ctx, G, s) {
    sheet(ctx, '#2a6fdb'); for (let i = 0; i < 9; i++) { const x = ((i * 233 + now / 40) % 1800) - 100, y = 60 + ((i * 337) % 800); poly(ctx, [[x, y], [x + 25, y - 10], [x + 50, y], [x + 75, y - 10]], { close: false, stroke: '#ffffff70', w: 5 }); }
    blob(ctx, 800, 488, s.R, { fill: '#8cc4f5', n: 60, rough: 0.025 }); blob(ctx, 800, 470, s.R, { fill: '#f4fbff', n: 60, rough: 0.025, w: 8 }); ctx.setLineDash([22, 20]); blob(ctx, 800, 470, 215, { stroke: '#a9d3f7', w: 5, n: 48 }); ctx.setLineDash([]);
    for (const p of byY(s.p)) if (!p.d) { if (p.sh) blob(ctx, p.x, p.y, 62, { fill: '#ffe14d', n: 10, rough: 0.2, w: 5 }); char(ctx, G, p, 42); }
  } },
  brawl: { init(d) { this.d = d; }, draw(ctx, G, s) {
    sheet(ctx, '#ff8a3d'); blob(ctx, 1280, 190, 95, { fill: '#ffd76b', stroke: null, rough: 0.12 });
    const m = this.d.plats[0]; poly(ctx, [[m.x - 14, m.y], [m.x + m.w + 14, m.y], [m.x + m.w - 90, m.y + 120], [m.x + m.w - 190, 960], [m.x + 190, 960], [m.x + 90, m.y + 120]], { fill: '#7b3fb5', w: 8 }); box(ctx, m.x - 14, m.y, m.w + 28, 34, { fill: '#ffe14d', w: 7 });
    for (const q of this.d.plats.slice(1)) box(ctx, q.x, q.y, q.w, 24, { fill: '#fff', w: 6 });
    for (const p of s.p) if (!p.d) {
      char(ctx, G, p, 38, { side: 1, rot: p.st ? now / 70 : 0 }); const c = p.dm < 50 ? INK : p.dm < 110 ? '#c23a00' : '#e00020'; text(ctx, `${p.dm}%`, p.x, p.y + 64, 22, { c });
      if (p.k) { const [dx, dy] = [[p.f, 0], [0, -1], [0, 1]][p.k - 1]; blob(ctx, p.x + dx * 66, p.y + dy * 66, 25, { fill: G.col(p.i), n: 9, rough: 0.2 }); }
    }
  } },
  shooter: { init(d) { this.w = d.walls; }, snap(s) { for (const [i, hp] of s.w) this.w[i][2] = hp; }, draw(ctx, G, s) {
    sheet(ctx, '#7a4be0'); for (const [x, y, hp] of this.w) if (hp > 0) { box(ctx, x + 4, y + 4, 92, 92, { fill: ['', '#ffb199', '#ffd9a8', '#fff3d6'][hp], w: 6 }); if (hp < 3) poly(ctx, [[x + 20, y + 10], [x + 45, y + 45], [x + 35, y + 62], [x + 60, y + 88]], { close: false, w: 4 }); if (hp < 2) poly(ctx, [[x + 90, y + 25], [x + 45, y + 45], [x + 12, y + 70]], { close: false, w: 4 }); }
    for (const [x, y, k] of s.it) { blob(ctx, x, y + Math.sin(now / 250) * 5, 34, { fill: '#ffe14d', n: 12, rough: 0.12 }); text(ctx, k === 'tri' ? '×3' : 'XL', x, y + Math.sin(now / 250) * 5, 25, { o: null }); }
    for (const p of byY(s.p)) if (!p.d) { pointer(ctx, p, 40, G.col(p.i)); char(ctx, G, p, 35); pips(ctx, p, p.hp, 3, 40); } shots(ctx, G, s.o);
  } },
  bomb: { init(d) { this.d = d; }, draw(ctx, G, s) {
    sheet(ctx, '#e23b4e'); for (const q of this.d.box) { box(ctx, q.x, q.y + 12, q.w, q.h, { fill: '#8d1a2c' }); box(ctx, q.x, q.y, q.w, q.h - 6, { fill: '#ffd9c2', w: 7 }); }
    for (const p of byY(s.p)) if (!p.d) { const b = s.bm.find((q) => q[0] === p.i); if (b) blob(ctx, p.x, p.y, 62 + Math.sin(now / [140, 80, 40][b[1]]) * 7, { fill: '#ffe14d', n: 14, rough: 0.25, w: 5 }); char(ctx, G, p, 40); if (b) bombIcon(ctx, p.x + 34, p.y - 44, 26 + Math.abs(Math.sin(now / [180, 100, 50][b[1]])) * 7, b[1]); }
  } },
  race: { init(d) { this.d = d; const c = layer(), L = d.line, path = () => { c.beginPath(); L.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); c.closePath(); }; c.lineJoin = 'round'; sheet(c, '#1fa35b'); for (let i = 0; i < 70; i++) { const x = Math.abs(hash(i, 1, 2) * 2) * W, y = Math.abs(hash(i, 5, 9) * 2) * H; c.strokeStyle = '#0f7a40'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6, y - 16); c.lineTo(x + 12, y); c.stroke(); }
      path(); c.strokeStyle = INK; c.lineWidth = d.hw * 2 + 22; c.stroke(); c.strokeStyle = '#ff4040'; c.lineWidth = d.hw * 2 + 10; c.stroke(); c.setLineDash([30, 30]); c.lineCap = 'butt'; c.strokeStyle = '#fff'; c.stroke(); c.setLineDash([]); c.strokeStyle = '#4b4a78'; c.lineWidth = d.hw * 2 - 8; c.stroke(); c.setLineDash([26, 34]); c.strokeStyle = '#ffffff66'; c.lineWidth = 6; c.stroke(); c.setLineDash([]);
      const [a, b] = [L[0], L[2]], h = Math.atan2(b[1] - a[1], b[0] - a[0]); c.save(); c.translate(...a); c.rotate(h); for (let i = 0; i < 2; i++) for (let k = 0; k < 8; k++) { c.fillStyle = (i + k) % 2 ? '#fff' : INK; c.fillRect(i * 17, -68 + k * 17, 17, 17); } c.restore(); this.c = c.canvas; }, draw(ctx, G, s) {
    ctx.drawImage(this.c, 0, 0); for (const [x, y, c] of s.bl) blob(ctx, x, y, 30, { fill: G.col(c), n: 11, rough: 0.4, seed: x, w: 4 });
    for (const p of byY(s.p)) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = INK; for (const [x, y] of [[-20, -24], [16, -24], [-20, 15], [16, 15]]) ctx.fillRect(x - 8, y, 18, 9); if (p.bo) poly(ctx, [[-34, -9], [-62 - Math.random() * 22, 0], [-34, 9]], { fill: '#ffe14d', w: 4 }); poly(ctx, [[-33, -17], [20, -17], [38, -8], [38, 8], [20, 17], [-33, 17]], { fill: G.col(p.i), w: 5, k: 2 }); ctx.restore(); char(ctx, G, { ...p, y: p.y - 14, f: Math.cos(p.a) < 0 ? -1 : 1 }, 25, { noLegs: 1, noLean: 1 }); ctx.fillStyle = '#fff'; ctx.fillRect(p.x - 25, p.y + 27, 50, 8); ctx.fillStyle = '#ffc21a'; ctx.fillRect(p.x - 25, p.y + 27, 50 * p.n, 8); }
  } },
  wheel: {
    area(s, i) { const n = s.p.length, cols = n > 3 ? 2 : 1, h = H / Math.ceil(n / cols), w = W / cols, z = Math.min(h * 0.55, 320); return { x: ((i % cols) + 1) * w - z - 14, y: Math.floor(i / cols) * h + 14, w: z, h: z }; },
    init(d) { this.d = d; this.wh = d.wh; this.cy = {}; }, snap(s) { for (const [i, v] of s.w) this.wh[i] = v; }, draw(ctx, G, s) {
    const n = s.p.length, cols = n > 3 ? 2 : 1, rows = Math.ceil(n / cols), w = W / cols, h = H / rows, z = Math.min(1, h / 330), pts = this.d.pts;
    for (const p of s.p) {
      const ox = (p.i % cols) * w, oy = Math.floor(p.i / cols) * h, cx = p.x - (w / z) * 0.32; let gi = pts.findIndex((q) => q[0] > p.x); if (gi < 1) gi = 1; const gy = Math.min(pts[gi][1], pts[gi - 1][1], p.y + 60); this.cy[p.i] = this.cy[p.i] === undefined ? gy : this.cy[p.i] + (gy - this.cy[p.i]) * 0.07; const cy = this.cy[p.i] - (h / z) * 0.68;
      ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, w, h); ctx.clip(); ctx.fillStyle = p.i % 2 ? '#ff85bd' : '#ff6fb0'; ctx.fillRect(ox, oy, w, h); ctx.translate(ox, oy); ctx.scale(z, z); ctx.translate(-cx, -cy); const x1 = cx + w / z + 100;
      ctx.strokeStyle = '#ffffff38'; ctx.lineWidth = 2; ctx.beginPath(); for (let x = Math.floor(cx / 50) * 50; x < x1; x += 50) { ctx.moveTo(x, cy); ctx.lineTo(x, cy + h / z); } ctx.stroke();
      const vis = []; for (let i = 0; i < pts.length; i++) if ((pts[i + 1]?.[0] ?? 1e9) > cx - 100 && (pts[i - 1]?.[0] ?? -1e9) < x1) vis.push(pts[i]);
      if (vis.length) poly(ctx, [...vis, [vis.at(-1)[0], cy + h / z + 80], [vis[0][0], cy + h / z + 80]], { fill: '#fff3d6', w: 8, k: 3 });
      for (const [a, b, y, t] of this.d.ceil) if (b > cx && a < x1) box(ctx, a, t, b - a, y - t, { fill: '#7b3fb5', w: 8 });
      const e = this.d.end; if (e < x1) { const y = pts.find((q) => q[0] >= e)[1]; for (let i = 0; i < 2; i++) for (let k = 0; k < 10; k++) { ctx.fillStyle = (i + k) % 2 ? '#fff' : INK; ctx.fillRect(e + i * 22, y - 220 + k * 22, 22, 22); } }
      const v = this.wh[p.i]; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); if (v) { ctx.lineCap = ctx.lineJoin = 'round'; for (const [c, lw] of [[INK, 17], [G.col(p.i), 8]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); v.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](...q)); ctx.stroke(); } } ctx.restore(); blob(ctx, p.x, p.y, 8, { fill: '#fff', w: 5, n: 8 });
      char(ctx, G, { ...p, y: p.y - 34, f: 1 }, 36, { noLegs: 1, noName: 1 }); ctx.restore();
      const nm = G.who(p.i); text(ctx, nm?.name ?? '', ox + 22, oy + 28, 26, { a: 'left' }); if (!v) text(ctx, 'Rajzolj kereket!', ox + w * 0.4, oy + h * 0.3, Math.min(38, w / 21)); else if (p.sk) text(ctx, 'Elakadt! Rajzolj másikat!', ox + w / 2, oy + h * 0.25, Math.min(36, w / 21), { c: '#d4002a' });
      ctx.fillStyle = INK; if (cols > 1) ctx.fillRect(W / 2 - 3, 0, 6, H); if (oy) ctx.fillRect(ox, oy - 3, w, 6);
    }
  } },
  curve: { init(d, G) { this.c = layer(); for (const s of d.all) this.ln(s, G); }, ln([i, a, b, c, d], G) { const x = this.c; x.strokeStyle = G.col(i); x.lineWidth = 11; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }, snap(s, G) { if (s.cl) this.c.clearRect(0, 0, W, H); for (const l of s.n) this.ln(l, G); }, draw(ctx, G, s) {
    sheet(ctx, '#1d1b4c', '#ffffff14'); poly(ctx, [[8, 8], [800, 8], [1592, 8], [1592, 892], [800, 892], [8, 892]], { stroke: '#fff', w: 8 }); ctx.drawImage(this.c.canvas, 0, 0); for (const p of s.p) if (!p.d) char(ctx, G, { ...p, f: Math.cos(p.a) < 0 ? -1 : 1 }, p.j ? 38 : 25, { noLegs: 1, noLean: 1 });
  } },
  paint: { init(d, G) { this.c = layer('#f3f6ff'); const c = this.c; c.strokeStyle = '#c6d7f8'; c.lineWidth = 2; c.beginPath(); for (let x = 40; x < W; x += 40) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = 40; y < H; y += 40) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); d.grid.forEach((v, i) => { if (v >= 0) { c.fillStyle = G.col(v); c.fillRect((i % 80) * 20, Math.floor(i / 80) * 20, 21, 21); } }); },
    snap(s, G) { const c = this.c; for (const [i, x, y, r] of s.sp) { c.fillStyle = G.col(i); c.beginPath(); if (r < 100) c.arc(x, y, r, 0, TAU); else for (let k = 0; k < 44; k++) { const a = (k / 44) * TAU, q = r * (0.93 + Math.abs(hash(k, x, y)) * 0.36); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); } }, draw(ctx, G, s) { ctx.drawImage(this.c.canvas, 0, 0); for (const p of byY(s.p)) { if (p.c) { ctx.setLineDash([9, 10]); blob(ctx, p.x, p.y, 56, { stroke: INK, w: 4 }); ctx.setLineDash([]); } char(ctx, G, p, 38, { rot: p.st ? Math.sin(now / 50) * 0.4 : 0 }); } } },
  soccer: { init(d) { this.f = d.f; }, draw(ctx, G, s) {
    const [x0, x1, y0, y1, a, b] = this.f; sheet(ctx, '#17914f'); const o = { stroke: '#fff', w: 7 }; box(ctx, x0, y0, x1 - x0, y1 - y0, o); poly(ctx, [[800, y0], [800, y1]], { ...o, close: false }); blob(ctx, 800, 470, 110, o); box(ctx, x0 - 80, a, 80, b - a, { fill: '#ff9b9b', w: 7 }); box(ctx, x1, a, 80, b - a, { fill: '#9cc3ff', w: 7 });
    ctx.globalAlpha = 0.35; text(ctx, s.g[0], 500, 470, 260, { c: '#fff', o: null }); text(ctx, s.g[1], 1100, 470, 260, { c: '#fff', o: null }); ctx.globalAlpha = 1;
    for (const p of byY(s.p)) { blob(ctx, p.x, p.y + 36, 40, { fill: p.tm ? '#9cc3ff' : '#ff9b9b', w: 4 }); char(ctx, G, p, 38); }
    for (const q of s.o) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.x / 40); blob(ctx, 0, 0, q.r, { fill: '#fff', w: 6 }); blob(ctx, 0, 0, 9, { fill: INK, n: 5 }); for (let i = 0; i < 5; i++) { const t = (i / 5) * TAU; poly(ctx, [[Math.cos(t) * 11, Math.sin(t) * 11], [Math.cos(t) * 23, Math.sin(t) * 23]], { close: false, w: 4, k: 1 }); } ctx.restore(); }
  } },
  memory: {
    grid(n) { const cols = n > 4 ? 4 : 2, rows = Math.ceil(n / cols), c = Math.min(1000 / cols, 780 / rows) - 24; return { cols, c, sx: 560 + (1000 - cols * (c + 24)) / 2, sy: 90 + (780 - rows * (c + 48)) / 2 }; },
    area(s, i) { if (s.ph !== 'draw') return null; const { cols, c, sx, sy } = this.grid(s.p.length); return { x: sx + (i % cols) * (c + 24), y: sy + Math.floor(i / cols) * (c + 52), w: c, h: c }; },
    init() { this.dr = {}; }, snap(s) { for (const [i, l] of s.dr) this.dr[i] = l; }, draw(ctx, G, s) {
    sheet(ctx, '#ffd23f', '#ffffff60'); text(ctx, `${s.rd}/${s.of}. ábra`, 800, 46, 34); const big = s.ph === 'look', x = big ? 530 : 60, y = big ? 150 : 200, z = big ? 540 : 440; box(ctx, x, y, z, z, { fill: '#fff', w: 8 });
    if (s.sh) { ctx.save(); ctx.translate(x + z * 0.08, y + z * 0.08); ctx.scale((z * 0.84) / 200, (z * 0.84) / 200); strokeLines(ctx, s.sh.map((l) => [0, 7, ...l]), () => hash(Math.random(), 1, 1) * 1.2); ctx.restore(); text(ctx, s.nm, x + z / 2, y + z + 42, 40); } else { text(ctx, '?', x + z / 2, y + z / 2, 260, { o: null }); text(ctx, `${s.l}`, x + z / 2, y + z + 52, 70, { c: s.l < 5 ? '#d4002a' : INK }); }
    if (big) { text(ctx, `Jegyezd meg! ${s.l}`, 800, 800, 54); return; }
    const { cols, c, sx, sy } = this.grid(s.p.length), h = c + 44;
    for (const p of s.p) { const px = sx + (p.i % cols) * (c + 24), py = sy + Math.floor(p.i / cols) * (h + 8); box(ctx, px, py, c, c, { fill: '#fff', stroke: INK, w: 6 }); ctx.save(); ctx.translate(px, py); ctx.scale(c / 200, c / 200); strokeLines(ctx, this.dr[p.i] || []); ctx.restore(); ctx.fillStyle = G.col(p.i); ctx.fillRect(px, py + c + 4, c, 32); text(ctx, G.who(p.i)?.name ?? '', px + c / 2, py + c + 21, 23); if (p.ls !== null) text(ctx, `${p.ls}`, px + c - 42, py + 36, 50, { c: '#d4002a' }); }
  } },
  horde: { draw(ctx, G, s) {
    sheet(ctx, '#0f8f8a'); const k = 1 + Math.sin(now / 260) * 0.05, hs = (z, o) => poly(ctx, Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * TAU; return [800 + z * 16 * Math.sin(t) ** 3, 448 - z * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }), o); hs(4.9 * k, { fill: '#fff', stroke: null }); hs(4.1 * k, { fill: '#ff4040', w: 7 }); text(ctx, s.hh, 800, 446, 42, { c: '#fff', o: null });
    for (const p of byY(s.p)) { if (p.dn) { ctx.save(); ctx.globalAlpha = 0.6; char(ctx, G, p, 32, { rot: Math.PI / 2, noLegs: 1, noLean: 1 }); ctx.restore(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(p.x, p.y, 52, -Math.PI / 2, -Math.PI / 2 + TAU * p.rv); ctx.stroke(); text(ctx, 'Segíts!', p.x, p.y + 62, 22, { c: '#d4002a' }); } else { pointer(ctx, p, 42, G.col(p.i)); char(ctx, G, p, 36); pips(ctx, p, p.hp, 4, 42); } }
    for (const e of s.e) eraser(ctx, e); shots(ctx, G, s.o);
  } },
  rope: { init(d) { this.d = d; }, draw(ctx, G, s) {
    sheet(ctx, '#8fd3ff', '#ffffff66'); ctx.save(); ctx.translate(0, -s.cam); for (let i = 0; i < 8; i++) { const y = s.cam * 0.6 - ((i * 260 - s.cam * 0) % 2000) + 700; const x = (i * 431) % 1500; blob(ctx, x, y, 46, { fill: '#fff', stroke: null, rough: 0.3 }); blob(ctx, x + 55, y + 8, 34, { fill: '#fff', stroke: null }); }
    for (const q of this.d.plats) if (q.y > s.cam - 40 && q.y < s.cam + 940 && !s.gone.includes(q.i)) { box(ctx, q.x, q.y, q.w, q.solid ? 50 : 24, { fill: q.solid ? '#12b76a' : q.br ? '#ffb199' : '#ffe14d', w: 6 }); if (q.br) poly(ctx, [[q.x + q.w * 0.4, q.y], [q.x + q.w * 0.46, q.y + 12], [q.x + q.w * 0.42, q.y + 24]], { close: false, w: 4 }); }
    const t = this.d.top; poly(ctx, [[800, t], [800, t - 150]], { close: false, w: 10 }); poly(ctx, [[805, t - 150], [905, t - 118], [805, t - 85]], { fill: '#ff4040' });
    for (let i = 0; i + 1 < s.p.length; i++) { const a = s.p[i], b = s.p[i + 1], d = Math.hypot(a.x - b.x, a.y - b.y), sag = Math.max(0, this.d.len - d) * 0.5; for (const [c, w] of [[INK, 12], ['#ffb066', 6]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y + 12); ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + sag + 12, b.x, b.y + 12); ctx.stroke(); } }
    for (const p of s.p) { char(ctx, G, p, 34, { side: 1 }); if (p.h) text(ctx, 'tartom!', p.x, p.y + 58, 20); }
    if (s.ink < s.cam + 960) { const p = []; for (let x = -20; x <= 1620; x += 40) p.push([x, s.ink + Math.sin(x / 70 + now / 300) * 11]); poly(ctx, [...p, [1620, s.cam + 1000], [-20, s.cam + 1000]], { fill: '#2b2870', w: 8 }); } ctx.restore();
    ctx.fillStyle = '#fff'; ctx.fillRect(1560, 60, 16, 780); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(1560, 60, 16, 780); for (const p of s.p) { ctx.beginPath(); ctx.arc(1568, 60 + 780 * Math.max(0, Math.min(1, (p.y - t) / (740 - t))), 11, 0, TAU); ctx.fillStyle = G.col(p.i); ctx.fill(); ctx.stroke(); }
  } },
  marble: {
    area(s, i) { const w = W / s.p.length; return { x: i * w, y: 0, w, h: H }; },
    init() { this.ln = {}; }, snap(s) { for (const [i, l] of s.ln) this.ln[i] = l; }, draw(ctx, G, s) {
    sheet(ctx, '#ffd3e4', '#ffffff90'); const n = s.p.length, w = W / n; for (const p of s.p) { ctx.globalAlpha = 0.13; ctx.fillStyle = G.col(p.i); ctx.fillRect(p.i * w, 0, w, H); ctx.globalAlpha = 1; if (p.i) { ctx.setLineDash([14, 14]); poly(ctx, [[p.i * w, 0], [p.i * w, H]], { close: false, w: 4, k: 0 }); ctx.setLineDash([]); } }
    for (const [x, y, a, b] of s.W) box(ctx, x, y - 8, a, b + 16, { fill: '#7b3fb5' });
    for (const p of s.p) for (const l of this.ln[p.i] || []) { ctx.lineCap = ctx.lineJoin = 'round'; for (const [c, lw] of [[INK, 17], [G.col(p.i), 9]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); for (let i = 0; i < l.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](l[i], l[i + 1]); ctx.stroke(); } }
    const [gx, gy, gw] = s.G; box(ctx, gx, gy, gw, 92, { fill: '#ffe14d', w: 8 }); text(ctx, `${s.got}/${s.need}`, gx + gw / 2, gy + 48, 46, { o: null }); poly(ctx, [[s.F[0] - 44, 0], [s.F[0] + 44, 0], [s.F[0] + 24, 42], [s.F[0] - 24, 42]], { fill: '#ff4040' });
    for (const b of s.o) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); blob(ctx, 0, 0, 15, { fill: '#2f7bff', w: 5, n: 12 }); poly(ctx, [[-6, -5], [3, 4]], { close: false, stroke: '#fff', w: 4, k: 0 }); ctx.restore(); }
    for (const p of s.p) char(ctx, G, { ...p, y: Math.abs(p.x - gx - gw / 2) < gw / 2 + 40 ? 740 : p.y }, 26, { noLegs: 1 });
  } },
};
function shots(ctx, G, o) { for (const b of o) blob(ctx, b.x, b.y, b.r, { fill: G.col(b.c), w: 4, n: 8 }); }
function bombIcon(ctx, x, y, r, hot) { blob(ctx, x, y, r, { fill: hot === 2 ? '#ff4040' : '#3a3870', w: 5 }); poly(ctx, [[x + r * 0.6, y - r * 0.7], [x + r, y - r * 1.2], [x + r * 1.4, y - r * 1.1]], { close: false, w: 5 }); blob(ctx, x + r * 1.45, y - r * 1.1, 9, { fill: '#ffe14d', n: 7, rough: 0.8, w: 3 }); }
function eraser(ctx, e) {
  const r = e.r, c = { s: '#ff9ecb', f: '#ffc21a', t: '#9db4ff', b: '#ff4040' }[e.k]; ctx.save(); ctx.translate(e.x, e.y + Math.abs(Math.sin(now / 110 + e.i)) * -7); ctx.rotate(Math.sin(now / 150 + e.i) * 0.09);
  box(ctx, -r, -r * 0.8, r * 2, r * 1.65, { fill: e.h ? '#fff' : c, w: 5, k: 3 }); box(ctx, -r, r * 0.25, r * 2, r * 0.6, { fill: '#fff', w: 4, k: 2 }); ctx.fillStyle = INK; for (const q of [-1, 1]) { ctx.beginPath(); ctx.arc(q * r * 0.38, -r * 0.22, r * 0.13, 0, TAU); ctx.fill(); poly(ctx, [[q * r * 0.62, -r * 0.62], [q * r * 0.18, -r * 0.42]], { close: false, w: Math.max(4, r * 0.09), k: 1 }); } ctx.restore();
}
