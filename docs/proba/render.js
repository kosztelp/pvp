// Arénák és figurák rajzolása. Alapelv: sötét terek, egyetlen fényforrás, a legfényesebb dolog mindig a játékos.
import { drawArt, strokeLines, COLORS, mixHex } from './art.js';
import { REACH, ARC } from './engine/games/brawl.js';
export const INK = '#0a0d13', TAU = Math.PI * 2, BONE = '#eef0ea';
const W = 1600, H = 900;
let now = 0;
export function beginFrame(t) { now = t; }
const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s) - 0.5; };
const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;

// --- gyorsítótárak ---
const cache = new Map(); // azonosító → { art, c, s }
export function setArt(id, art) { cache.set(id, { art, c: -1, s: null }); }
function sprite(id, c) {
  const e = cache.get(id); if (!e) return null;
  if (e.c !== c || !e.s) { e.c = c; e.s = document.createElement('canvas'); e.s.width = e.s.height = 360; const x = e.s.getContext('2d'); x.scale(1.5, 1.5); x.translate(20, 20); drawArt(x, e.art, COLORS[c]); }
  return e.s;
}
export function avatar(id, c, size = 120) { const cv = document.createElement('canvas'); cv.width = cv.height = size; const s = sprite(id, c); if (s) { const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, size, size); } return cv; }
const glows = new Map();
/** Fényudvar. */
export function glow(ctx, x, y, r, c, a = 0.5) {
  let g = glows.get(c); if (!g) { g = document.createElement('canvas'); g.width = g.height = 128; const q = g.getContext('2d'), d = q.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, rgba(c, 1)); d.addColorStop(0.35, rgba(c, 0.35)); d.addColorStop(1, rgba(c, 0)); q.fillStyle = d; q.fillRect(0, 0, 128, 128); glows.set(c, g); }
  const o = ctx.globalCompositeOperation, k = ctx.globalAlpha; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k * a; ctx.drawImage(g, x - r, y - r, r * 2, r * 2); ctx.globalCompositeOperation = o; ctx.globalAlpha = k;
}
const layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); };
const floors = new Map();
/** Háttér: fénytócsa a közepén és szintvonalak, mint egy domborzati térképen. */
function floor(ctx, edge, mid, line = '#ffffff', a = 0.06, seed = 1) {
  const k = edge + mid + seed; let f = floors.get(k);
  if (!f) {
    const c = layer(), g = c.createRadialGradient(800, 430, 80, 800, 450, 980); g.addColorStop(0, mid); g.addColorStop(1, edge); c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = rgba(line, a); c.lineWidth = 2;
    for (const [ox, oy, n, s] of [[330 + hash(seed) * 300, 240, 13, seed], [1270 + hash(seed, 2) * 300, 690, 13, seed + 4]]) for (let i = 1; i < n; i++) { c.beginPath(); for (let j = 0; j <= 90; j++) { const t = (j / 90) * TAU, r = i * 44 * (1 + 0.17 * Math.sin(3 * t + s) + 0.09 * Math.sin(5 * t - s * 2 + i * 0.14)); c[j ? 'lineTo' : 'moveTo'](ox + Math.cos(t) * r * 1.25, oy + Math.sin(t) * r); } c.stroke(); }
    if (floors.size > 5) floors.delete(floors.keys().next().value); floors.set(k, (f = c.canvas));
  }
  ctx.drawImage(f, 0, 0);
}

// --- alapformák ---
export function poly(ctx, pts, { fill, stroke, w = 3, close = true } = {}) { ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); if (close) ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke(); } }
const disc = (ctx, x, y, r, { fill, stroke, w = 3 } = {}) => { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); } };
const ngon = (x, y, r, n, a = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(a + (i / n) * TAU) * r, y + Math.sin(a + (i / n) * TAU) * r]);
/** Kiemelkedő tömb: fedlap, oldallap, megvilágított felső él. */
function slab(ctx, x, y, w, h, d, top, side, edge) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + 8, y + 12, w, h + d); ctx.fillStyle = side; ctx.fillRect(x, y + h, w, d); ctx.fillStyle = top; ctx.fillRect(x, y, w, h); if (edge) { ctx.fillStyle = edge; ctx.fillRect(x, y, w, 3); } }
export function text(ctx, s, x, y, size, { c = '#fff', o = 'rgba(8,10,15,.75)', w = 0.2, a = 'center', f = 'condensed' } = {}) { ctx.font = `700 ${f} ${size}px Saira, sans-serif`; ctx.textAlign = a; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; if (o) { ctx.strokeStyle = o; ctx.lineWidth = size * w * 1.5; ctx.strokeText(s, x, y); } ctx.fillStyle = c; ctx.fillText(s, x, y); }

/** Fénycsóvák: a mozgás nyoma, játékosonként választható. `q` a pontok, `f` a tempó szerinti erősség. */
function trail(ctx, kind, q, r, col, f, s) {
  const n = q.length, seg = (i, w, c, a, ox = 0, oy = 0) => { ctx.globalAlpha = a * f; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(q[i - 1][0] + ox, q[i - 1][1] + oy); ctx.lineTo(q[i][0] + ox, q[i][1] + oy); ctx.stroke(); }; ctx.lineCap = 'butt';
  for (let i = 1; i < n; i++) {
    const k = i / n, [x, y] = q[i], dx = x - q[i - 1][0], dy = y - q[i - 1][1], l = Math.hypot(dx, dy) || 1, id = q[i][2];
    if (kind === 1) { if (id % 4 < 2) seg(i, r * 1.1, col, k * 0.6); }
    else if (kind === 2) { ctx.globalAlpha = k * f; ctx.fillStyle = id % 3 ? col : '#ffffff'; for (let j = 0; j < 2; j++) { const z = (1 - k) * r * 1.5 + 6; ctx.fillRect(x + hash(id, j) * z * 2, y + hash(id, j + 5) * z * 2, 3 + k * 5, 3 + k * 5); } }
    else if (kind === 3) for (const d of [-1, 1]) seg(i, r * 0.26, col, k * 0.75, (-dy / l) * r * 0.62 * d, (dx / l) * r * 0.62 * d);
    else if (kind === 4) { if (id % 5 === 0) { ctx.globalAlpha = k * 0.8 * f; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r * (1.35 - k * 0.7), 0, TAU); ctx.stroke(); } }
    else if (kind === 5) { if (id % 5 === 0 && s) { ctx.globalAlpha = k * 0.45 * f; const z = (240 * r) / 66; ctx.drawImage(s, x - z / 2, y - z * 0.517, z, z); } }
    else if (kind === 6) { const z = hash(id, 2) * r * (1 - k) * 1.6; ctx.globalAlpha = k * 0.5 * f; ctx.fillStyle = k > 0.75 ? '#fff0b0' : k > 0.45 ? '#ffb02e' : '#ff4a1e'; ctx.beginPath(); ctx.arc(x + z, y + z * 0.6 - (1 - k) * 22, r * (0.2 + k * 0.6), 0, TAU); ctx.fill(); }
    else if (kind === 7) { const w = r * 0.25; ['#ff4b3e', '#ff9a2e', '#ffe14d', '#38d67a', '#3f8cff', '#a274ff'].forEach((c, j) => seg(i, w + 0.6, c, k * 0.7, (-dy / l) * w * (j - 2.5), (dx / l) * w * (j - 2.5))); }
    else seg(i, r * 1.5 * k, col, k * 0.32);
  } ctx.globalAlpha = 1;
}
const mem = new Map(); // mozgáskövetés a dőléshez és a fénycsóvához
export const forget = () => mem.clear();
/** Egy játékos: talajfény, mozgáscsóva, test, név. */
export function char(ctx, G, p, r, o = {}) {
  const w = G.who(p.i); if (!w) return; const s = sprite(w.id, w.c), col = COLORS[w.c]; if (!s) return; const tk = cache.get(w.id).art?.t ?? 0;
  let m = mem.get(w.id); if (!m) mem.set(w.id, (m = { x: p.x, y: p.y, t: now, vx: 0, vy: 0, tr: [] }));
  if (now !== m.t) { const dt = Math.max(1, now - m.t) / 1000, k = Math.min(1, dt * 12); let vx = (p.x - m.x) / dt, vy = (p.y - m.y) / dt; if (Math.hypot(vx, vy) > 2800) { vx = vy = 0; m.tr = []; } m.vx += (vx - m.vx) * k; m.vy += (vy - m.vy) * k; m.x = p.x; m.y = p.y; m.t = now; m.tr.push([p.x, p.y, (m.n = (m.n ?? 0) + 1)]); if (m.tr.length > (tk ? 24 : 13)) m.tr.shift(); }
  const k = r / 66, sp = Math.hypot(m.vx, m.vy);
  if (!o.still && sp > 130 && m.tr.length > 2) trail(ctx, tk, m.tr, r, col, Math.min(1, sp / (tk ? 450 : 700)), s);
  if (!o.still) { if (o.side) glow(ctx, p.x, p.y + r * 0.95, r * 0.95, col, 0.45); else { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(p.x + 5, p.y + r * 0.85, r * 0.95, r * 0.42, 0, 0, TAU); ctx.fill(); } if (!o.day) glow(ctx, p.x, p.y, r * 2.4, col, 0.3); }
  const lift = o.side || o.still ? 0 : Math.sin(now / 420 + p.i * 2) * 1.5 - 2;
  ctx.save(); ctx.translate(p.x, p.y + lift); if (p.v && Math.floor(now / 80) % 2) ctx.globalAlpha *= 0.35; ctx.rotate((o.rot || 0) + (o.still ? 0 : Math.max(-0.3, Math.min(0.3, m.vx / 2200)))); const z = 240 * k; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(s, -120 * k, -124 * k, z, z); ctx.restore();
  if (!o.noName && !G.demo) text(ctx, w.name, p.x, Math.max(13, p.y - r * 1.25 - 15), 21);
}
const aim = (ctx, p, r, c) => { ctx.save(); ctx.translate(p.x, p.y - 4); ctx.rotate(p.a); poly(ctx, [[r + 12, -10], [r + 30, 0], [r + 12, 10]], { fill: c }); ctx.restore(); };
const pips = (ctx, p, n, of, r, c) => { const w = 15; for (let i = 0; i < of; i++) { ctx.fillStyle = i < n ? c : 'rgba(255,255,255,.2)'; ctx.fillRect(p.x + (i - of / 2) * (w + 3) + 1, p.y + r * 1.2, w, 5); } };
const byY = (a) => [...a].sort((p, q) => p.y - q.y);
function shots(ctx, G, o) { for (const b of o) { glow(ctx, b.x, b.y, b.r * 4, G.col(b.c), 0.8); disc(ctx, b.x, b.y, b.r, { fill: '#fff' }); } }
const shieldRing = (ctx, p, r, c) => { for (let i = 0; i < 3; i++) poly(ctx, ngon(p.x, p.y - 4, r + i * 9, 6, now / 500 + i * 0.12), { stroke: rgba(c, 0.95 - i * 0.3), w: 4 - i }); };

// --- gombfoci: posztó, fakeret, esztergált gombok ---
const TEAM = ['#e8402f', '#2f7bf0']; let table = null; const bodies = [];
function pitch([x0, x1, y0, y1, a, b, cr]) {
  const c = layer(), wood = c.createLinearGradient(0, 0, 0, H), field = (o = 0) => { c.beginPath(); c.roundRect(x0 - o, y0 - o, x1 - x0 + o * 2, y1 - y0 + o * 2, cr + o); };
  wood.addColorStop(0, '#5a3820'); wood.addColorStop(0.5, '#472a17'); wood.addColorStop(1, '#301b0e'); c.fillStyle = wood; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 190; i++) { const y = (i / 190) * H, q = hash(i, 5); c.strokeStyle = q > 0 ? `rgba(255,205,140,${q * 0.16})` : `rgba(0,0,0,${-q * 0.4})`; c.lineWidth = 1 + Math.abs(q) * 4; c.beginPath(); for (let x = 0; x <= W; x += 80) c[x ? 'lineTo' : 'moveTo'](x, y + Math.sin(x / 260 + i * 0.13) * 5 + Math.sin(x / 90 + i) * 1.2); c.stroke(); }
  for (const x of [x0 - 88, x1]) { c.fillStyle = '#0d2417'; c.fillRect(x, a, 88, b - a); c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = 1.5; for (let i = 0; i <= 88; i += 11) { c.beginPath(); c.moveTo(x + i, a); c.lineTo(x + i, b); c.stroke(); } for (let y = a; y <= b; y += 13) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 88, y); c.stroke(); } }
  c.save(); c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 16; field(9); c.fillStyle = '#d6a869'; c.fill(); c.restore(); field(5); c.fillStyle = '#7d5230'; c.fill();
  for (const x of [x0 - 12, x1 - 1]) { c.fillStyle = '#17492e'; c.fillRect(x, a, 13, b - a); }
  c.save(); field(); c.clip(); const f = c.createRadialGradient(800, 400, 80, 800, 470, 900); f.addColorStop(0, '#2f8a56'); f.addColorStop(0.6, '#1f6a40'); f.addColorStop(1, '#124529'); c.fillStyle = f; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.lineWidth = 1; for (let i = 0; i < 9000; i++) { const x = x0 + (hash(i, 1) + 0.5) * (x1 - x0), y = y0 + (hash(i, 2) + 0.5) * (y1 - y0), t = hash(i, 3) * 7; c.strokeStyle = i % 2 ? 'rgba(210,255,220,.075)' : 'rgba(0,20,8,.13)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(t) * 8, y + Math.sin(t) * 8); c.stroke(); }
  const L = 'rgba(244,247,238,.82)', m = (y0 + y1) / 2; c.strokeStyle = L; c.lineWidth = 4; field(-13); c.stroke(); poly(c, [[800, y0 + 13], [800, y1 - 13]], { close: false, stroke: L, w: 4 }); disc(c, 800, m, 112, { stroke: L, w: 4 }); disc(c, 800, m, 7, { fill: L });
  for (const [x, k] of [[x0 + 13, 1], [x1 - 13, -1]]) { c.strokeStyle = L; c.lineWidth = 4; c.strokeRect(k > 0 ? x : x - 205, m - 215, 205, 430); c.strokeRect(k > 0 ? x : x - 88, m - 130, 88, 260); disc(c, x + k * 145, m, 6, { fill: L }); c.beginPath(); const q = Math.acos(60 / 112); c.arc(x + k * 145, m, 112, k > 0 ? -q : Math.PI - q, k > 0 ? q : Math.PI + q); c.strokeStyle = L; c.stroke(); }
  c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 22; c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.55)'; field(4); c.stroke(); c.restore();
  for (const [x, k, t] of [[x0, -1, 0], [x1, 1, 1]]) { poly(c, [[x, a], [x + k * 88, a], [x + k * 88, b], [x, b]], { close: false, stroke: TEAM[t], w: 9 }); poly(c, [[x, a], [x + k * 88, a], [x + k * 88, b], [x, b]], { close: false, stroke: 'rgba(255,255,255,.45)', w: 2 }); for (const y of [a, b]) { disc(c, x + 3, y + 4, 9, { fill: 'rgba(0,0,0,.5)' }); disc(c, x, y, 8, { fill: '#ffffff' }); } }
  return c.canvas;
}
/** Esztergált műanyag gomb felülről: perem, vájat, csapatszín, középen a játékos jele. */
function body(t) {
  if (bodies[t]) return bodies[t]; const v = document.createElement('canvas'); v.width = v.height = 300; const c = v.getContext('2d'), col = TEAM[t]; c.translate(150, 150); c.scale(1.5, 1.5);
  const g = c.createLinearGradient(-60, -80, 60, 80); g.addColorStop(0, mixHex(col, '#ffffff', 0.5)); g.addColorStop(0.45, col); g.addColorStop(1, mixHex(col, '#0a0d13', 0.6)); disc(c, 0, 0, 100, { fill: g });
  const h = c.createLinearGradient(-60, -80, 60, 80); h.addColorStop(0, mixHex(col, '#0a0d13', 0.55)); h.addColorStop(1, mixHex(col, '#ffffff', 0.3)); disc(c, 0, 0, 84, { fill: h }); disc(c, 0, 0, 79, { fill: mixHex(col, '#0a0d13', 0.12) }); disc(c, 0, 0, 71, { stroke: '#f3ecdb', w: 6 }); disc(c, 0, 0, 62, { fill: '#10141c', stroke: 'rgba(0,0,0,.5)', w: 3 });
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 92, -2.6, -1.5); c.stroke(); return (bodies[t] = v);
}
function button(ctx, G, p) {
  const w = G.who(p.i), r = p.r, s = w && sprite(w.id, w.c); ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.beginPath(); ctx.arc(p.x + 7, p.y + 10, r, 0, TAU); ctx.fill(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(body(p.tm), p.x - r, p.y - r, r * 2, r * 2); if (s) { const z = r * 1.5; ctx.drawImage(s, p.x - z / 2, p.y - z / 2 - 1, z, z); }
}

/** Fénycsík jelei: [szín, név]. Kék: neked segít, sárga: a pályát éri, piros: a többieket sújtja. */
const POWER = { shield: ['#7fe9ff', 'Pajzs'], ghost: ['#7fe9ff', 'Szellem'], erase: ['#ffd45a', 'Radír'], fat: ['#ffd45a', 'Vastag csík'], slow: ['#ff7a66', 'Lassítás'], dizzy: ['#ff7a66', 'Szédülés'] };
function powerIcon(ctx, x, y, k) {
  const c = POWER[k][0], line = (pts, w = 4) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](x + q[0], y + q[1])); ctx.stroke(); }, b = 1 + Math.sin(now / 260 + x) * 0.05;
  glow(ctx, x, y, 74, c, 0.55); poly(ctx, ngon(x, y, 29 * b, 6, Math.PI / 6), { fill: '#0a0f1c', stroke: c, w: 3 });
  if (k === 'shield') line([[0, -14], [12, -9], [10, 6], [0, 15], [-10, 6], [-12, -9], [0, -14]]);
  else if (k === 'ghost') { line([[-10, 13], [-10, -4], [-6, -12], [0, -14], [6, -12], [10, -4], [10, 13], [5, 8], [0, 13], [-5, 8], [-10, 13]], 3.5); disc(ctx, x - 4, y - 3, 2, { fill: c }); disc(ctx, x + 4, y - 3, 2, { fill: c }); }
  else if (k === 'erase') { line([[-13, 5], [2, -10], [12, 0], [-1, 13], [-7, 13], [-13, 5]], 3.5); line([[-5, -3], [5, 7]], 3); }
  else if (k === 'fat') line([[-10, 6], [10, -6]], 13);
  else if (k === 'slow') { line([[-9, -13], [9, -13], [-9, 13], [9, 13], [-9, -13]], 3.5); }
  else { ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i <= 30; i++) { const a = i * 0.42 + now / 300, r = 1 + i * 0.44; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.stroke(); }
}
/** Gombfoci: a gomb szélén kis fehér nyíl mutatja, merre lő a játékos. */
function shotArrow(ctx, p) {
  const c = Math.cos(p.a), s = Math.sin(p.a), k = p.r + 32, h = 24, w = 10, x = p.x + c * (k - h), y = p.y + s * (k - h);
  poly(ctx, [[p.x + c * k, p.y + s * k], [x - s * w, y + c * w], [x + s * w, y - c * w]], { fill: '#ffffff', stroke: INK, w: 4 });
}
/** A Lánc pályáinak színei: háttér, az emelkedő mélység, és ami a háttérben áll. */
const h01 = (a) => hash(a) + 0.5;
const box = (ctx, c, ...r) => { ctx.fillStyle = c; for (const q of r) ctx.fillRect(...q); }, tri = (ctx, x, y, w, h) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w / 2, y + h); ctx.fill(); };
const ROPE = {
  koho: { floor: ['#14090c', '#4a2126', '#ffb39a'], sea: ['#ffdf8a', '#ff7a2a', '#7a1408'], back(ctx, i, y) { box(ctx, 'rgba(0,0,0,.28)', [0, y, 120, 230], [1480, y + 90, 120, 230], [520 + hash(i) * 500, y + 40, 26, 300]); } },
  jeg: { floor: ['#07131f', '#1d4a66', '#bfeaff'], sea: ['#e4faff', '#3fa9d8', '#0a2c4a'], back(ctx, i, y) { ctx.fillStyle = 'rgba(160,225,255,.09)'; for (let k = 0; k < 7; k++) tri(ctx, h01(i * 7 + k) * 1500, y + h01(i + k * 3) * 120, 40 + h01(k + i) * 70, 120 + h01(k * 5 + i) * 170); } },
  ora: { floor: ['#140e06', '#4a3614', '#ffdf9a'], sea: ['#fff0b0', '#d0901c', '#3a2406'], back(ctx, i, y) { for (let k = 0; k < 2; k++) { const r = 90 + h01(i * 3 + k) * 80, x = k ? 1200 + h01(i) * 300 : 80 + h01(i + 5) * 420, a = (now / 4000) * (k ? -1 : 1), n = 12; ctx.strokeStyle = 'rgba(255,214,130,.09)'; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(x, y + 150, r, 0, TAU); ctx.stroke(); ctx.beginPath(); for (let t = 0; t < n; t++) { const u = a + (t / n) * TAU; ctx.moveTo(x + Math.cos(u) * (r + 8), y + 150 + Math.sin(u) * (r + 8)); ctx.lineTo(x + Math.cos(u) * (r + 28), y + 150 + Math.sin(u) * (r + 28)); } ctx.stroke(); } } },
  vihar: { floor: ['#0a0f16', '#2e3d50', '#cfe0f5'], sea: ['#dbe9f5', '#5a7f9c', '#101d2a'], back(ctx, i, y) { ctx.fillStyle = 'rgba(205,224,245,.06)'; const x = ((h01(i) * 1800 + now / 60) % 2100) - 350; ctx.beginPath(); for (const [a, b, r] of [[0, 0, 70], [80, -30, 90], [170, 0, 75]]) { ctx.moveTo(x + a + r, y + 120 + b); ctx.arc(x + a, y + 120 + b, r, 0, TAU); } ctx.fill(); } },
  hold: { floor: ['#06060d', '#262244', '#cfc6ff'], sea: ['#e8dcff', '#8a5cff', '#1c0d44'], back(ctx, i, y) { ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 16; k++) { const r = 1.5 + h01(i * 5 + k) * 3; ctx.fillRect(h01(i * 16 + k) * 1600, y + h01(i * 9 + k * 2) * 300, r, r); } if (((i % 6) + 6) % 6 === 0) { const x = 250 + h01(i) * 1100; disc(ctx, x, y + 150, 110, { fill: '#1d1a35' }); disc(ctx, x - 30, y + 125, 24, { fill: '#15132a' }); disc(ctx, x + 40, y + 180, 34, { fill: '#15132a' }); } } },
  dzsungel: { floor: ['#07130a', '#1f4a26', '#b9f59a'], sea: ['#eaffb0', '#7fb52a', '#17300a'], back(ctx, i, y) { ctx.strokeStyle = 'rgba(170,240,140,.1)'; for (let k = 0; k < 6; k++) { const x = h01(i * 6 + k) * 1600, l = 160 + h01(k + i * 3) * 160; ctx.lineWidth = 6 + h01(k * 3 + i) * 8; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.sin(now / 1500 + k) * 30, y + l / 2, x + Math.sin(now / 1500 + k) * 50, y + l); ctx.stroke(); } ctx.fillStyle = 'rgba(120,220,110,.08)'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(h01(i * 5 + k * 2) * 1600, y + h01(k + i) * 280, 90, 30, h01(k) * 3, 0, TAU); ctx.fill(); } } },
  gyar: { floor: ['#0e1012', '#363d42', '#ffd45a'], sea: ['#fff2a8', '#c9a21a', '#33270a'], back(ctx, i, y) { box(ctx, 'rgba(0,0,0,.25)', [0, y + 60, 1600, 26], [180 + h01(i) * 1200, y, 60, 300]); ctx.fillStyle = 'rgba(255,212,90,.07)'; for (let k = 0; k < 20; k++) { const x = k * 90 + ((now / 30) % 90) - 90; ctx.beginPath(); ctx.moveTo(x, y + 62); ctx.lineTo(x + 40, y + 62); ctx.lineTo(x + 25, y + 84); ctx.lineTo(x - 15, y + 84); ctx.fill(); } } },
  ritmus: { floor: ['#10061a', '#45175c', '#ff9af0'], sea: ['#ffd6f6', '#ff3fb4', '#3d0a4a'], back(ctx, i, y) { ctx.fillStyle = 'rgba(255,120,230,.1)'; for (let k = 0; k < 20; k++) { const h = 40 + Math.abs(Math.sin(now / 380 + k * 0.9 + i)) * 190; ctx.fillRect(k * 82, y + 290 - h, 58, h); } } },
};
/** Pályánként más színvilág: [szél, közép, szintvonal]. Ami nincs itt, az a játék alapszínét kapja. */
const TONE = {
  shooter: { bastya: ['#17120c', '#4a3d2c'], udvarok: ['#0e1712', '#2f4538'], erod: ['#160f18', '#443348'], folyosok: ['#0c141c', '#2a4358'], kereszttuz: ['#1a0f0f', '#4c3030'], racs: ['#0d1618', '#2d484c'], arenak: ['#141410', '#424232'] },
  bomb: { kapuk: ['#160a1c', '#4a1f52', '#ff9af0'], kereszt: ['#1c0f05', '#5c3414', '#ffc78a'], sziget: ['#0a1220', '#24365e', '#9ab8ff'], utveszto: ['#0c1609', '#2f4a1e', '#c4f59a'], oszlopok: ['#101015', '#3b3b4a', '#d5d5ee'] },
  curve: { mag: ['#0c0614', '#2e1846', '#c79aff'], kereszt: ['#04120f', '#0f3d36', '#7fffd9'], sarkok: ['#140808', '#44201c', '#ff9f8a'], kapuk: ['#0b0d05', '#333a14', '#e4f08a'], oszlopok: ['#040f16', '#0f3a50', '#8adfff'] },
  horde: { oszlopok: ['#0a1410', '#214234', '#9fffcf'], korgyuru: ['#150d08', '#4a2f1a', '#ffcf9a'], szoros: ['#170a0c', '#4c2026', '#ff9f9f'], hatorszag: ['#080f18', '#1e3a56', '#9fd0ff'] },
  race: { hegyi: ['#10130a', '#36421f', '#d8f08f'], sziv: ['#190a12', '#4c1f35', '#ff9fc4'], hullam: ['#07121c', '#1a3f5e', '#8fd0ff'], varos: ['#101114', '#33363f', '#d0d6e6'], homok: ['#171006', '#523a18', '#ffd99a'], fesu: ['#0b0f1c', '#27345e', '#a8bcff'], tolcser: ['#130b1a', '#3f2656', '#d2a8ff'], labirintus: ['#0c140a', '#2b4722', '#b4f09a'], kigyo: ['#061416', '#17474d', '#8ff0f5'], meander: ['#171006', '#523a18', '#ffd99a'], csillag: ['#0a0a18', '#29295a', '#b4b4ff'], kikoto: ['#07121c', '#1a3f5e', '#8fd0ff'] },
};
const tone = (g, d, a, b, c) => { const t = TONE[g][d?.map?.id]; return t ? [t[0], t[1], t[2] ?? c] : [a, b, c]; };
/** Kiütés: az ég [fent, közép, lent, horizont], a két háztömbsor és az ablakfény. */
const SKY = {
  egy: ['#0b1026', '#23306a', '#6a5cc0', '#c79aff', '#2b2f6a', '#151a3e', '180,170,255'], harom: ['#0c1a1c', '#1f5a58', '#e0a03a', '#ffd98a', '#2a5a55', '#12302f', '255,214,140'], lepcso: ['#170a24', '#5a1f63', '#e0487a', '#ff9a8a', '#6a2a62', '#331238', '255,170,190'],
  szakadek: ['#0a0f14', '#26394a', '#6f8fa6', '#cfdfe8', '#33495a', '#17242f', '200,225,240'], korhinta: ['#140a2a', '#3f1f7a', '#ff5aa0', '#ffc27a', '#47267a', '#221244', '255,190,120'], tetok: ['#080b1c', '#141c44', '#28407a', '#5a7fc0', '#1b2754', '#0d1430', '255,226,150'],
};
/** Terep: [ég fent, középen, lent, nap, távoli dombok, közeli dombok, talaj, talaj széle] */
const LAND = {
  alkony: ['#22102c', '#7c2f4e', '#f08a55', '#ffdc9e', '#6a2946', '#3b1735', '#120812', '#ffcf96'], dunak: ['#4a2a12', '#c07a34', '#ffd98f', '#fff3cf', '#a86a30', '#6e4020', '#2c180a', '#ffe0a0'],
  jegmezo: ['#0a1c34', '#2f6a96', '#bfe8f7', '#ffffff', '#3f7da3', '#1f4f72', '#0a1e2e', '#d8f6ff'], gyartelep: ['#101418', '#3c4a45', '#a8a66a', '#f2e9a0', '#38443f', '#1e2725', '#0a0d0c', '#d9e08a'],
};
const wallSlab = (ctx, [x, y, w, h], top, side, edge) => slab(ctx, x, y, w, Math.max(6, h - 12), 12, top, side, edge);
/** Perem: a tábla körvonala `o`-val lejjebb tolva. */
function ice(ctx, id, x, y, r) {
  ctx.beginPath(); if (id === 'negyzet') { const k = r * 0.88; ctx.rect(x - k, y - k, k * 2, k * 2); } else if (id === 'nyolcas') { const c = r * 0.62, q = r * 0.72, a = Math.acos(0.62 / 0.72); ctx.arc(x - c, y, q, a, TAU - a); ctx.arc(x + c, y, q, Math.PI + a, Math.PI * 3 - a); ctx.closePath(); } else ctx.arc(x, y, r, 0, TAU);
}
export const RENDER = {
  lobby: { draw() {} },
  sumo: { init(d) { this.d = d; }, draw(ctx, G, s) {
    floor(ctx, '#071920', '#14404c', '#8fe3f2', 0.08, 3); const id = this.d.map.id, X = s.cx, body = (o, f) => { ice(ctx, id, X, 470 + o, s.R); ctx.fillStyle = f; ctx.fill(); }, r = s.R, g = ctx.createRadialGradient(X - 100, 330, 40, X, 470, r * 1.35); g.addColorStop(0, '#e2f1f3'); g.addColorStop(0.7, '#a5c6cd'); g.addColorStop(1, '#7ea6b0');
    glow(ctx, X, 500, r * 1.7, '#3fb6cc', 0.4); body(46, '#0c2a33'); body(26, '#1f5361'); body(0, g); ctx.strokeStyle = '#f4feff'; ctx.lineWidth = 4; ctx.stroke(); ctx.save(); ice(ctx, id, X, 470, s.R); ctx.clip();
    for (let i = 1; i < 7; i++) disc(ctx, X, 470, i * 62, { stroke: 'rgba(20,70,84,.16)', w: 2 }); ice(ctx, id, X, 470, 215); ctx.strokeStyle = 'rgba(196,40,30,.5)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = 'rgba(30,90,105,.28)'; ctx.lineWidth = 2; for (let i = 0; i < 9; i++) { const a = i * 0.72 + 0.3, q = r * 0.98; ctx.beginPath(); ctx.moveTo(X + Math.cos(a) * q, 470 + Math.sin(a) * q); ctx.lineTo(X + Math.cos(a + hash(i) * 0.3) * q * 0.72, 470 + Math.sin(a + hash(i) * 0.3) * q * 0.72); ctx.lineTo(X + Math.cos(a + hash(i, 4) * 0.5) * q * 0.55, 470 + Math.sin(a + hash(i, 4) * 0.5) * q * 0.55); ctx.stroke(); }
    if (id === 'fank') { const q = r * 0.24; disc(ctx, X, 470, q, { fill: '#1f5361' }); ctx.save(); ctx.beginPath(); ctx.arc(X, 470, q, 0, TAU); ctx.clip(); disc(ctx, X, 470 + 24, q, { fill: '#061c24' }); ctx.restore(); disc(ctx, X, 470, q, { stroke: '#f4feff', w: 4 }); } ctx.restore();
    for (const [x, y, q] of this.d.posts) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(X + x + 6, 470 + y + 12, q, q * 0.8, 0, 0, TAU); ctx.fill(); disc(ctx, X + x, 470 + y, q, { fill: '#7a1f2c', stroke: '#ff8a7a', w: 5 }); disc(ctx, X + x, 470 + y - 4, q * 0.5, { fill: '#ff8a7a' }); }
    for (const p of byY(s.p)) if (!p.d) { if (p.sh) shieldRing(ctx, p, 54, G.col(p.i)); char(ctx, G, p, 42, { day: 1 }); }
  } },
  brawl: {
    init(d) {
      this.d = d; const c = (this.c = layer()), K = SKY[d.map.id] ?? ['#1c0c1f', '#6b2230', '#e0683a', '#ffb45e', '#8a2f35', '#4b1a2a', '255,196,120'], g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, K[0]); g.addColorStop(0.55, K[1]); g.addColorStop(0.85, K[2]); g.addColorStop(1, K[3]); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const u = c.createRadialGradient(1180, 640, 20, 1180, 640, 420); u.addColorStop(0, 'rgba(255,240,210,.95)'); u.addColorStop(0.18, rgba(K[3], 0.6)); u.addColorStop(1, rgba(K[2], 0)); c.fillStyle = u; c.fillRect(0, 0, W, H);
      for (const [n, base, v, col] of [[26, 520, 230, K[4]], [19, 610, 260, K[5]]]) for (let i = 0; i < n; i++) { const w = W / n, h = base + hash(i, n) * v; c.fillStyle = col; c.fillRect(i * w - 2, h, w + 4, H); if (n === 19) for (let k = 0; k < 14; k++) if (hash(i, k, 9) > 0.22) { c.fillStyle = `rgba(${K[6]},.5)`; c.fillRect(i * w + 12 + (k % 4) * 17, h + 22 + Math.floor(k / 4) * 30, 7, 11); } }
      for (const q of d.plats) if (!q.mv) { if (q.solid) { c.fillStyle = '#12070d'; c.fillRect(q.x, q.y, q.w, 260); for (let k = 0, m = Math.round(q.w / 105); k < m; k++) { c.fillStyle = 'rgba(255,170,100,.07)'; c.fillRect(q.x + (q.w / m) * (k + 0.5) - 27, q.y + 60, 55, 150); } } else { c.strokeStyle = '#12070d'; c.lineWidth = 3; c.beginPath(); c.moveTo(q.x + 20, q.y); c.lineTo(q.x + 20, -10); c.moveTo(q.x + q.w - 20, q.y); c.lineTo(q.x + q.w - 20, -10); c.stroke(); } c.fillStyle = '#1d0c14'; c.fillRect(q.x - 8, q.y, q.w + 16, q.solid ? 26 : 18); c.fillStyle = '#ffd08a'; c.fillRect(q.x - 8, q.y, q.w + 16, 4); }
    }, draw(ctx, G, s) {
      ctx.drawImage(this.c.canvas, 0, 0);
      for (const q of s.o) { for (const x of [q.x + 24, q.x + q.w - 24]) glow(ctx, x, q.y + 24, 46, '#7fe9ff', 0.75); ctx.fillStyle = '#16232c'; ctx.fillRect(q.x - 8, q.y, q.w + 16, 20); ctx.fillStyle = '#7fe9ff'; ctx.fillRect(q.x - 8, q.y, q.w + 16, 5); } // mozgó platform: kék fény
      for (const p of s.p) if (!p.d) { if (p.k) { const [dx, dy] = [[p.af, 0], [0, -1], [0, 1]][p.k - 1], a = Math.atan2(dy, dx); ctx.strokeStyle = '#fff'; ctx.lineWidth = 12; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(p.x, p.y, REACH - 6, a - ARC, a + ARC); ctx.stroke(); glow(ctx, p.x + dx * 70, p.y + dy * 70, 80, G.col(p.i), 0.9); } char(ctx, G, p, 38, { side: 1, rot: p.st ? now / 80 : 0 }); if (!G.demo) text(ctx, `${p.dm}%`, p.x, p.y + 58, 25, { c: p.dm < 50 ? '#fff' : p.dm < 100 ? '#ffc766' : '#ff7a66' }); }
    },
  },
  shooter: { init(d) { this.d = d; this.w = d.walls; }, snap(s) { for (const [i, hp] of s.w) this.w[i][2] = hp; }, draw(ctx, G, s) {
    floor(ctx, ...tone('shooter', this.d, '#11151b', '#39414d', '#ffffff'), 0.05, 7); ctx.strokeStyle = 'rgba(255,185,26,.35)'; ctx.lineWidth = 3; ctx.strokeRect(14, 14, 1572, 872); disc(ctx, 800, 450, 120, { stroke: 'rgba(255,185,26,.22)', w: 3 });
    for (const [x, y, hp] of this.w) if (hp > 3) { slab(ctx, x + 1, y + 1, 98, 82, 16, '#2b3442', '#0d1118', '#7fe9ff'); poly(ctx, [[x + 14, y + 14], [x + 86, y + 70]], { close: false, stroke: 'rgba(127,233,255,.28)', w: 5 }); poly(ctx, [[x + 86, y + 14], [x + 14, y + 70]], { close: false, stroke: 'rgba(127,233,255,.28)', w: 5 }); for (const [a, b] of [[14, 14], [86, 14], [14, 70], [86, 70]]) disc(ctx, x + a, y + b, 5, { fill: '#7fe9ff' }); } else if (hp > 0) { slab(ctx, x + 1, y + 1, 98, 82, 16, ['', '#6a4a44', '#666a70', '#7d8792'][hp], '#23282f', 'rgba(255,255,255,.45)'); ctx.strokeStyle = 'rgba(10,13,19,.35)'; ctx.lineWidth = 3; ctx.strokeRect(x + 14, y + 14, 72, 58); if (hp < 3) poly(ctx, [[x + 20, y + 8], [x + 46, y + 40], [x + 36, y + 54], [x + 58, y + 82]], { close: false, stroke: INK, w: 4 }); if (hp < 2) poly(ctx, [[x + 92, y + 22], [x + 46, y + 40], [x + 8, y + 64]], { close: false, stroke: INK, w: 4 }); }
    for (const [x, y, k] of s.it) { glow(ctx, x, y, 80, '#ffb91a', 0.5 + Math.sin(now / 200) * 0.15); poly(ctx, ngon(x, y, 32, 4, now / 900), { fill: INK, stroke: '#ffb91a', w: 4 }); text(ctx, k === 'tri' ? '×3' : 'XL', x, y + 1, 25, { o: null, c: '#ffb91a' }); }
    for (const p of byY(s.p)) if (!p.d) { aim(ctx, p, 38, G.col(p.i)); char(ctx, G, p, 35); pips(ctx, p, p.hp, 3, 40, G.col(p.i)); } shots(ctx, G, s.o);
  } },
  bomb: { init(d) { this.d = d; }, draw(ctx, G, s) {
    const hot = Math.max(0, ...s.bm.map((b) => b[1])), beat = Math.max(0, Math.sin(now / [420, 190, 75][hot])); const T = tone('bomb', this.d, '#1a060b', '#5a1520', '#ff8a7a'); floor(ctx, ...T, 0.08, 5); if (s.bm.length) glow(ctx, 800, 450, 1000, '#ff2a1f', 0.1 + beat * 0.1 * (hot + 1));
    for (const q of this.d.box) slab(ctx, q.x, q.y, q.w, q.h - 20, 20, mixHex(T[1], '#ffffff', 0.2), T[0], T[2]);
    for (const p of byY(s.p)) if (!p.d) { const b = s.bm.find((q) => q[0] === p.i); if (b) { const k = Math.max(0, Math.sin(now / [220, 110, 45][b[1]])); glow(ctx, p.x, p.y, 150 + k * 60, '#ff2a1f', 0.95); for (let i = 0; i < 3; i++) disc(ctx, p.x, p.y - 4, 56 + i * 14 + k * 8, { stroke: `rgba(255,${150 - i * 40},120,${0.95 - i * 0.3})`, w: 4 - i }); } char(ctx, G, p, 40); if (b) { const x = p.x, y = p.y - 84; poly(ctx, [[x - 13, y - 14], [x + 13, y - 14], [x, y + 9]], { fill: '#fff' }); } }
  } },
  race: { init(d) {
    this.d = d; const c = (this.c = layer()), L = d.line, path = () => { c.beginPath(); L.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); c.closePath(); }; floor(c, ...tone('race', d, '#081613', '#1b4038', '#8ff0cf'), 0.07, 9); c.lineJoin = 'round';
    path(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = d.hw * 2 + 44; c.stroke(); c.strokeStyle = '#d8dcd8'; c.lineWidth = d.hw * 2 + 14; c.stroke(); c.setLineDash([34, 34]); c.strokeStyle = '#d83a2c'; c.stroke(); c.setLineDash([]); c.strokeStyle = '#23282e'; c.lineWidth = d.hw * 2; c.stroke(); c.strokeStyle = '#2d333a'; c.lineWidth = d.hw * 1.1; c.stroke(); c.setLineDash([22, 40]); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 4;
    for (let k = 1; k < d.lanes; k++) { // sávelválasztók
      const o = (k / d.lanes) * 2 * d.hw - d.hw; c.beginPath(); L.forEach((q, i) => { const a = L[(i + L.length - 2) % L.length], b = L[(i + 2) % L.length], h = Math.atan2(b[1] - a[1], b[0] - a[0]); c[i ? 'lineTo' : 'moveTo'](q[0] - Math.sin(h) * o, q[1] + Math.cos(h) * o); }); c.closePath(); c.stroke();
    } c.setLineDash([]);
    for (let i = 0; i < L.length; i += 34) { const a = L[i], b = L[(i + 2) % L.length], h = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, x = a[0] + Math.cos(h) * (d.hw + 24), y = a[1] + Math.sin(h) * (d.hw + 24); glow(c, x, y, 130, '#ffd9a0', 0.32); disc(c, x, y, 5, { fill: '#fff3dc' }); }
    const [a, b] = [L[0], L[2]]; c.save(); c.translate(...a); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); for (let i = 0; i < 2; i++) for (let k = 0, m = Math.round(d.hw / 8), h = (d.hw * 2) / m; k < m; k++) { c.fillStyle = (i + k) % 2 ? '#eef0ea' : INK; c.fillRect(i * 16, -d.hw + k * h, 16, h); } c.restore();
  }, draw(ctx, G, s) {
    const z = this.d.z; ctx.drawImage(this.c.canvas, 0, 0); for (const [x, y, c] of s.bl) { ctx.fillStyle = '#05070a'; ctx.beginPath(); ctx.ellipse(x, y, 34 * z, 26 * z, x, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(G.col(c), 0.7); ctx.lineWidth = 3; ctx.stroke(); }
    for (const p of s.p) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(z, z); const g = ctx.createLinearGradient(30, 0, 210, 0); g.addColorStop(0, 'rgba(255,246,214,.38)'); g.addColorStop(1, 'rgba(255,246,214,0)'); poly(ctx, [[30, -12], [210, -58], [210, 58], [30, 12]], { fill: g }); ctx.restore(); }
    for (const p of byY(s.p)) { const col = G.col(p.i); if (p.bo) glow(ctx, p.x - Math.cos(p.a) * 40 * z, p.y - Math.sin(p.a) * 40 * z, 80 * z, '#7fd8ff', 1); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(z, z); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(-32, -15, 70, 38); ctx.fillStyle = '#07090c'; for (const [x, y] of [[-24, -22], [12, -20], [-24, 13], [12, 12]]) ctx.fillRect(x, y, 17, 9); poly(ctx, [[-36, -15], [8, -15], [42, -5], [42, 5], [8, 15], [-36, 15]], { fill: col, stroke: INK, w: 2 }); poly(ctx, [[-14, -10], [10, -8], [10, 8], [-14, 10]], { fill: INK }); ctx.fillStyle = mixHex(col, '#ffffff', 0.55); ctx.fillRect(-40, -18, 7, 36); ctx.fillStyle = '#ff2a1f'; ctx.fillRect(-42, -13, 4, 7); ctx.fillRect(-42, 6, 4, 7); if (p.bo) poly(ctx, [[-42, -7], [-74 - Math.random() * 26, 0], [-42, 7]], { fill: '#d9f4ff' }); ctx.restore(); if (!G.demo) { const v = p.y < 60 ? 1 : -1, y = p.y + v * 27; text(ctx, G.who(p.i)?.name ?? '', p.x, p.y + v * 42, 21); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(p.x - 24, y - 2, 48, 4); ctx.fillStyle = '#7fd8ff'; ctx.fillRect(p.x - 24, y - 2, 48 * p.n, 4); } }
  } },
  wheel: {
    area(s, i) { const n = s.p.length, cols = n > 3 ? 2 : 1, h = H / Math.ceil(n / cols), w = W / cols, z = Math.min(h * 0.55, 320); return { x: ((i % cols) + 1) * w - z - 14, y: Math.floor(i / cols) * h + 14, w: z, h: z }; },
    init(d) { this.d = d; this.wh = d.wh; this.cy = {}; this.K = LAND[d.map.id] ?? LAND.alkony; }, snap(s) { for (const [i, v] of s.w) this.wh[i] = v; }, draw(ctx, G, s) {
      const n = s.p.length, cols = n > 3 ? 2 : 1, rows = Math.ceil(n / cols), w = W / cols, h = H / rows, z = Math.min(1, h / 330), pts = this.d.pts, K = this.K;
      for (const p of s.p) {
        const ox = (p.i % cols) * w, oy = Math.floor(p.i / cols) * h, cx = p.x - (w / z) * 0.32, col = G.col(p.i); let gi = pts.findIndex((q) => q[0] > p.x); if (gi < 1) gi = 1; const gy = Math.min(pts[gi][1], pts[gi - 1][1], p.y + 60); this.cy[p.i] = this.cy[p.i] === undefined ? gy : this.cy[p.i] + (gy - this.cy[p.i]) * 0.07; const cy = this.cy[p.i] - (h / z) * 0.68;
        ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, w, h); ctx.clip(); ctx.translate(ox, oy); const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, K[0]); g.addColorStop(0.5, K[1]); g.addColorStop(0.8, K[2]); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); disc(ctx, w * 0.62, h * 0.55, h * 0.17, { fill: K[3] }); glow(ctx, w * 0.62, h * 0.55, h * 0.6, K[2], 0.6);
        for (const [q, y0, a, c] of [[0.1, 0.52, 0.16, K[4]], [0.25, 0.66, 0.12, K[5]]]) { const m = []; for (let x = 0; x <= w + 40; x += 40) { const u = Math.floor((x + p.x * q * z) / 40) , f = (p.x * q * z) % 40; m.push([x - f, h * (y0 + hash(u, q * 40) * a + Math.sin(u / 4) * 0.05)]); } poly(ctx, [...m, [w + 40, h], [-40, h]], { fill: c }); }
        ctx.scale(z, z); ctx.translate(-cx, -cy); const x1 = cx + w / z + 100, bot = cy + h / z + 80, vis = []; for (let i = 0; i < pts.length; i++) if ((pts[i + 1]?.[0] ?? 1e9) > cx - 100 && (pts[i - 1]?.[0] ?? -1e9) < x1) vis.push(pts[i]);
        if (vis.length) { poly(ctx, [...vis, [vis.at(-1)[0], bot], [vis[0][0], bot]], { fill: K[6] }); poly(ctx, vis, { close: false, stroke: K[7], w: 4 }); }
        for (const [a, b, y, t] of this.d.ceil) if (b > cx && a < x1) { ctx.fillStyle = K[6]; ctx.fillRect(a, t, b - a, y - t); ctx.strokeStyle = K[7]; ctx.lineWidth = 4; ctx.strokeRect(a, t, b - a, y - t); }
        const e = this.d.end; if (e < x1) { const y = pts.find((q) => q[0] >= e)[1]; for (let i = 0; i < 2; i++) for (let k = 0; k < 11; k++) { ctx.fillStyle = (i + k) % 2 ? BONE : INK; ctx.fillRect(e + i * 20, y - 220 + k * 20, 20, 20); } }
        const v = this.wh[p.i]; if (v) { glow(ctx, p.x, p.y, 110, col, 0.45); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.lineCap = ctx.lineJoin = 'round'; for (const [c, lw] of [[INK, 16], [col, 10], ['#ffffff', 3]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); v.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](...q)); ctx.stroke(); } ctx.restore(); }
        char(ctx, G, { ...p, y: p.y - 40 }, 32, { still: 1, noName: 1 }); disc(ctx, p.x, p.y, 7, { fill: INK, stroke: '#fff', w: 3 }); ctx.restore();
        if (!G.demo) text(ctx, G.who(p.i)?.name ?? '', ox + 22, oy + 28, 30, { a: 'left' }); if (!v) text(ctx, 'Rajzolj kereket', ox + w * 0.4, oy + h * 0.3, Math.min(54, w / 15)); else if (p.pc) text(ctx, `${p.pc}. hely`, ox + w * 0.5, oy + h * 0.25, Math.min(64, w / 13), { c: '#ffc766' }); else if (p.sk) text(ctx, 'Elakadt. Rajzolj másikat', ox + w * 0.4, oy + h * 0.25, Math.min(46, w / 18), { c: '#ffc766' }); ctx.fillStyle = INK; if (cols > 1) ctx.fillRect(W / 2 - 3, 0, 6, H); if (oy) ctx.fillRect(ox, oy - 3, w, 6);
      }
    },
  },
  curve: { init(d, G) { this.d = d; this.pop = []; this.c = layer(); this.g = layer(); this.e = {}; for (const s of d.all) this.ln(s, G); },
    /** A pontokon át lágy görbe megy: felezőponttól felezőpontig, a törés a kontrollpont. `e` a megrajzolt vég: [felező, utolsó pont]. */
    ln([i, a, b, c, d, f], G) { const o = this.e[i], cut = o && (o[2] !== a || o[3] !== b), m = (a + c) / 2, n = (b + d) / 2, [x0, y0] = o && !cut ? o : [a, b]; for (const [x, w] of f ? [[this.g, 58], [this.c, 27]] : [[this.g, 34], [this.c, 9]]) { x.lineCap = 'round'; x.strokeStyle = G.col(i); x.lineWidth = w; x.beginPath(); if (cut) { x.moveTo(o[0], o[1]); x.lineTo(o[2], o[3]); } x.moveTo(x0, y0); x.quadraticCurveTo(a, b, m, n); x.stroke(); } this.e[i] = [m, n, c, d]; },
    snap(s, G) { if (s.cl) { this.c.clearRect(0, 0, W, H); this.g.clearRect(0, 0, W, H); this.e = {}; } for (const l of s.n) this.ln(l, G); for (const q of s.got) this.pop.push([...q, now]); }, draw(ctx, G, s) {
    const T = tone('curve', this.d, '#060914', '#16203f', '#8fa8ff'); floor(ctx, ...T, 0.09, 11); for (const q of this.d.walls) wallSlab(ctx, q, mixHex(T[1], '#ffffff', 0.16), T[0], T[2]); ctx.globalAlpha = 0.17; ctx.drawImage(this.g.canvas, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(this.c.canvas, 0, 0); for (const p of s.p) { const e = this.e[p.i]; if (!e) continue; ctx.lineCap = 'round'; ctx.strokeStyle = G.col(p.i); ctx.lineWidth = p.u & 4 ? 27 : 9; ctx.beginPath(); ctx.moveTo(e[0], e[1]); const end = p.d || p.j; ctx.lineTo(end ? e[2] : p.x, end ? e[3] : p.y); ctx.stroke(); } ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4; ctx.strokeRect(10, 10, 1580, 880); for (const [x, y, k] of s.it) powerIcon(ctx, x, y, k);
    for (const p of s.p) if (!p.d) { { glow(ctx, p.x, p.y, 60, G.col(p.i), 0.8); if (p.u & 2) ctx.globalAlpha = 0.45 + Math.sin(now / 60) * 0.15; char(ctx, G, p, p.j ? 24 : 14, { still: 1 }); ctx.globalAlpha = 1; if (p.u & 1) disc(ctx, p.x, p.y, 31, { stroke: '#7fe9ff', w: 5 }); if (p.u & 24) for (let k = 0; k < 3; k++) { const a = now / (p.u & 16 ? 130 : 500) + k * 2.1; disc(ctx, p.x + Math.cos(a) * 34, p.y + Math.sin(a) * 34, 5, { fill: p.u & 16 ? '#ffd45a' : '#9fc4ff' }); } } if (p.jr && !p.d) disc(ctx, p.x, p.y, 24, { stroke: rgba(G.col(p.i), 0.6), w: 2 }); }
    this.pop = this.pop.filter((q) => now - q[4] < 1300); for (const [i, k, x, y, t] of this.pop) { const a = (now - t) / 1300; ctx.globalAlpha = Math.min(1, 2.5 - a * 2.5); text(ctx, POWER[k][1], Math.max(140, Math.min(1460, x)), Math.max(60, y - 44 - a * 34), 38, { c: G.col(i) }); ctx.globalAlpha = 1; }
  } },
  paint: { init(d, G) { this.d = d; const c = (this.c = layer()); floor(c, '#b9bdb8', '#dcdfd9', '#0a0d13', 0.09, 2); d.grid.forEach((v, i) => { if (v >= 0) { c.fillStyle = G.col(v); c.fillRect((i % 80) * 20, Math.floor(i / 80) * 20, 21, 21); } }); },
    snap(s, G) { const c = this.c; for (const [i, x, y, r] of s.sp) { c.fillStyle = mixHex(G.col(i), '#0a0d13', 0.08); c.beginPath(); if (r < 100) c.arc(x, y, r, 0, TAU); else for (let k = 0; k < 60; k++) { const a = (k / 60) * TAU, q = r * (k % 3 ? 0.95 : 1 + Math.abs(hash(k, x, y)) * 0.5); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); } }, draw(ctx, G, s) { ctx.drawImage(this.c.canvas, 0, 0); for (const q of this.d.walls) wallSlab(ctx, q, '#39414d', '#0d1118', '#aeb8c6'); for (const p of byY(s.p)) { if (p.c) disc(ctx, p.x, p.y - 4, 55, { stroke: 'rgba(10,13,19,.65)', w: 3 }); char(ctx, G, p, 38, { day: 1, rot: p.st ? now / 90 : 0 }); } } },
  soccer: { init(d) { this.f = d.f; table ??= pitch(d.f); }, draw(ctx, G, s) {
    ctx.drawImage(table, 0, 0); for (const [i, x] of [[0, 752], [1, 848]]) { text(ctx, s.g[i], x, 48, 62, { o: null, c: 'rgba(0,0,0,.6)' }); text(ctx, s.g[i], x, 46, 62, { o: null, c: TEAM[i] }); } text(ctx, ':', 800, 42, 50, { o: null, c: '#d9b98c' });
    for (const [x, y, r] of s.pg) { ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.beginPath(); ctx.arc(x + 6, y + 9, r, 0, TAU); ctx.fill(); disc(ctx, x, y, r, { fill: '#c98a12' }); disc(ctx, x, y, r - 5, { fill: '#ffb91a' }); disc(ctx, x, y, r * 0.5, { fill: '#f7f2e4', stroke: '#8a5c08', w: 3 }); }
    for (const q of s.o) { ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.beginPath(); ctx.ellipse(q.x + 6, q.y + 9, q.r, q.r * 0.9, 0, 0, TAU); ctx.fill(); }
    for (const p of byY(s.p)) button(ctx, G, p); for (const p of s.p) shotArrow(ctx, p);
    for (const q of s.o) { const g = ctx.createRadialGradient(q.x - 6, q.y - 7, 1, q.x, q.y, q.r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#f1ead9'); g.addColorStop(1, '#b3a78d'); disc(ctx, q.x, q.y, q.r, { fill: g }); disc(ctx, q.x, q.y, q.r * 0.52, { stroke: 'rgba(90,75,50,.4)', w: 2 }); }
    if (!G.demo) for (const p of s.p) text(ctx, G.who(p.i)?.name ?? '', p.x, p.y - p.r - 15, 21);
  } },
  memory: {
    grid(n) { const cols = n > 4 ? 4 : 2, rows = Math.ceil(n / cols), c = Math.min(1000 / cols, 780 / rows) - 24; return { cols, c, sx: 560 + (1000 - cols * (c + 24)) / 2, sy: 90 + (780 - rows * (c + 48)) / 2 }; },
    area(s, i) { if (s.ph !== 'draw' && s.ph !== 'show') return null; const { cols, c, sx, sy } = this.grid(s.p.length); return { x: sx + (i % cols) * (c + 24), y: sy + Math.floor(i / cols) * (c + 52), w: c, h: c }; },
    init() { this.dr = {}; }, snap(s) { for (const [i, l] of s.dr) this.dr[i] = l; },
    /** A rajz első `t` hányada, abban a sorrendben, ahogy készült. */
    part(l, t) { if (t >= 1) return l; let n = Math.ceil(l.reduce((a, q) => a + q.length - 2, 0) * t / 2) * 2; const o = []; for (const q of l) { if (n < 2) break; o.push(q.slice(0, 2 + n)); n -= q.length - 2; } return o; },
    draw(ctx, G, s) {
      floor(ctx, '#04141a', '#0f4a5a', '#7fe9ff', 0.09, 8); const frame = (a, b, q, c) => { ctx.fillStyle = 'rgba(3,12,16,.72)'; ctx.fillRect(a, b, q, q); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.strokeRect(a, b, q, q); };
      const art = (l, x, y, z) => { ctx.save(); ctx.translate(x, y); ctx.scale(z / 200, z / 200); strokeLines(ctx, l); ctx.restore(); }, shape = (x, y, z) => { ctx.save(); ctx.translate(x + z * 0.08, y + z * 0.08); ctx.scale((z * 0.84) / 200, (z * 0.84) / 200); const l = s.sh.map((q) => [0, 16, ...q]); ctx.globalAlpha = 0.22; strokeLines(ctx, l, '#7fe9ff'); ctx.globalAlpha = 1; strokeLines(ctx, s.sh.map((q) => [0, 5, ...q])); ctx.restore(); }, L = 'rgba(127,233,255,.6)', name = (i) => (G.demo ? '' : G.who(i)?.name ?? '');
      if (s.ph === 'look') { frame(520, 120, 560, L); text(ctx, `${s.rd}/${s.of}`, 528, 90, 44, { a: 'left' }); shape(520, 120, 560); ctx.fillStyle = '#7fe9ff'; ctx.fillRect(520, 692, 560 * Math.min(1, s.l / 4), 8); text(ctx, 'Jegyezd meg', 800, 742, 62); return; }
      if (s.rv) { // leleplezés: balra az eredeti, jobbra újrarajzolódik, amit a játékos csinált
        const [i, t] = s.rv, p = s.p[i], col = G.col(i); text(ctx, 'Ez volt', 180, 84, 46, { a: 'left', c: '#bfefff' }); frame(180, 120, 580, L); shape(180, 120, 580); glow(ctx, 1130, 410, 520, col, 0.22); text(ctx, name(i), 840, 80, 62, { a: 'left', c: col }); frame(840, 120, 580, col); art(this.part(this.dr[i] || [], t), 840, 120, 580);
        if (!(this.dr[i] || []).length) text(ctx, 'Üres lap', 1130, 410, 60, { c: '#c3cad5' }); if (p.ls !== null) text(ctx, `${p.ls} pont`, 1130, 790, 120, { c: p.ls >= 75 ? '#ffd45a' : '#ffffff' }); return;
      }
      frame(60, 210, 440, L); text(ctx, `${s.rd}/${s.of}`, 68, 180, 44, { a: 'left' }); if (s.sh) shape(60, 210, 440); else text(ctx, `${s.l}`, 280, 440, 250, { o: null, c: s.l < 5 ? '#ff4b3e' : '#ffffff' });
      const { cols, c, sx, sy } = this.grid(s.p.length), draw = s.ph === 'draw', best = Math.max(...s.p.map((p) => p.ls ?? -1));
      for (const p of s.p) {
        const px = sx + (p.i % cols) * (c + 24), py = sy + Math.floor(p.i / cols) * (c + 52), col = G.col(p.i), key = G.mine?.(p.i) ?? null, see = !draw || key !== null; frame(px, py, c, rgba(col, p.ok || !draw ? 1 : 0.55)); if (see) art(this.dr[p.i] || [], px, py, c);
        else if (p.ok) { ctx.fillStyle = rgba(col, 0.16); ctx.fillRect(px, py, c, c); text(ctx, 'Kész', px + c / 2, py + c / 2, c * 0.24, { c: col }); }
        else { ctx.save(); ctx.translate(px + c / 2, py + c / 2 - 10); ctx.scale(c / 300, c / 300); ctx.save(); ctx.translate(Math.sin(now / 170 + p.i) * 16, Math.cos(now / 110 + p.i * 2) * 5); ctx.rotate(0.62); poly(ctx, [[-13, -86], [13, -86], [13, 26], [0, 56], [-13, 26]], { fill: col, stroke: INK, w: 4 }); poly(ctx, [[-13, 26], [13, 26], [0, 56]], { fill: BONE, stroke: INK, w: 3 }); ctx.restore(); ctx.restore(); text(ctx, 'Rajzol', px + c / 2, py + c * 0.84, c * 0.11, { c: '#d5dae2' }); }
        const btn = key !== null && (draw || !p.ok); if (btn) { const h = 36, y = py + c + 7; ctx.fillStyle = p.ok ? 'rgba(255,255,255,.16)' : BONE; ctx.fillRect(px, y, c, h); text(ctx, `${draw ? (p.ok ? 'Mégis rajzolok' : 'Kész') : 'Mehet tovább'}${key ? ` (tartsd: ${key})` : ''}`, px + c / 2, y + h / 2 + 1, 22, { o: null, c: p.ok ? '#ffffff' : INK }); text(ctx, name(p.i), px + 12, py + 20, 22, { a: 'left' }); }
        else { ctx.fillStyle = col; ctx.fillRect(px, py + c, c, 5); text(ctx, name(p.i), px, py + c + 25, 25, { a: 'left' }); if (!draw && p.ok && !G.demo && !G.who(p.i)?.bot) text(ctx, 'mehet', px + c, py + c + 25, 21, { a: 'right', c: '#c3cad5' }); }
        if (p.ls !== null) text(ctx, `${p.ls}`, px + c - 14, py + 40, 66, { a: 'right', c: p.ls === best ? '#ffd45a' : col });
      }
    },
  },
  horde: { init(d) { this.d = d; }, draw(ctx, G, s) {
    const T = tone('horde', this.d, '#0e0915', '#35244d', '#c9a8ff'); floor(ctx, ...T, 0.08, 4); for (const [x, y, r] of this.d.posts) { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(x + 8, y + 16, r, r * 0.9, 0, 0, TAU); ctx.fill(); disc(ctx, x, y + 9, r, { fill: T[0] }); disc(ctx, x, y - 5, r, { fill: mixHex(T[1], '#ffffff', 0.14), stroke: T[2], w: 4 }); disc(ctx, x, y - 5, r * 0.6, { stroke: rgba(T[2], 0.35), w: 3 }); } const t = now / 1000, dmg = 1 - s.hh / 15; glow(ctx, 800, 450, 360 + Math.sin(t * 3) * 25, '#ffb060', 0.7); for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(255,208,140,${0.8 - i * 0.22})`; ctx.lineWidth = 5 - i; ctx.beginPath(); ctx.arc(800, 450, 64 + i * 15, t * (i % 2 ? -1 : 1) + i, t * (i % 2 ? -1 : 1) + i + 4.4); ctx.stroke(); } poly(ctx, ngon(800, 450, 46, 6, t / 2), { fill: mixHex('#ffe2ae', '#ff3a22', dmg), stroke: '#fff', w: 3 }); text(ctx, s.hh, 800, 452, 44, { c: INK, o: null });
    for (const p of byY(s.p)) { if (p.dn) { ctx.save(); ctx.globalAlpha = 0.4; char(ctx, G, p, 32, { rot: 0.6, still: 1 }); ctx.restore(); ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(p.x, p.y, 52, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 52, -Math.PI / 2, -Math.PI / 2 + TAU * p.rv); ctx.stroke(); } else { aim(ctx, p, 39, G.col(p.i)); char(ctx, G, p, 36); pips(ctx, p, p.hp, 4, 42, G.col(p.i)); } }
    for (const e of s.e) { const n = { s: 3, f: 3, t: 6, b: 8 }[e.k], a = Math.atan2(450 - e.y, 800 - e.x), r = e.r * (e.k === 'f' ? 1.3 : 1.15); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(e.x + 5, e.y + e.r * 0.8, e.r, e.r * 0.4, 0, 0, TAU); ctx.fill(); poly(ctx, ngon(e.x, e.y, r, n, a + Math.sin(now / 200 + e.i) * 0.12), { fill: e.h ? '#ffffff' : '#07060a', stroke: '#f0e4d4', w: e.k === 'b' ? 6 : 3.5 }); if (e.k !== 's' && e.k !== 'f') poly(ctx, ngon(e.x, e.y, r * 0.68, n, -now / 900), { stroke: 'rgba(240,228,212,.4)', w: 2 }); ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a); ctx.fillStyle = '#ff2a1f'; ctx.fillRect(r * 0.12, -r * 0.24, r * 0.13, r * 0.48); ctx.restore(); glow(ctx, e.x + Math.cos(a) * r * 0.2, e.y + Math.sin(a) * r * 0.2, r * 0.8, '#ff2a1f', 0.6); }
    shots(ctx, G, s.o);
  } },
  boss: { init(d) { this.d = d; this.T = { or: ['#14090a', '#4a1e1c', '#ff9f8a'], ikrek: ['#0a0a18', '#2b2856', '#b9b0ff'], eromu: ['#07140f', '#1d4a38', '#8fffcf'], fereg: ['#141006', '#4a3a17', '#ffdf8a'] }[d.map.id]; }, draw(ctx, G, s) {
    const T = this.T, R0 = '#ff3a2a', t = now / 1000; floor(ctx, ...T, 0.08, 6); const core = s.e.find((e) => e.k === 'mag');
    for (const [k, x, y, a, len, w, f, on] of s.z) {
      if (k === 'c') { disc(ctx, x, y, a, { fill: rgba(R0, 0.14), stroke: rgba(R0, 0.9), w: 4 }); disc(ctx, x, y, a * f, { fill: rgba(R0, 0.3) }); continue; }
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); if (f >= 1 && on) { for (const [m, c] of [[1.7, rgba(R0, 0.25)], [1, rgba('#ff6a4a', 0.85)], [0.45, '#ffffff']]) { const z = w * m * (0.94 + Math.sin(now / 40) * 0.06); ctx.fillStyle = c; ctx.fillRect(0, -z / 2, len, z); } } else { ctx.fillStyle = rgba(R0, 0.13 + (f > 0.75 && Math.floor(now / 60) % 2 ? 0.22 : 0)); ctx.fillRect(0, -w / 2, len, w); ctx.fillStyle = rgba(R0, 0.28); ctx.fillRect(0, (-w * f) / 2, len, w * f); ctx.fillStyle = rgba(R0, 0.9); ctx.fillRect(0, -w / 2, len, 3); ctx.fillRect(0, w / 2 - 3, len, 3); } ctx.restore();
    }
    for (const e of s.e) if (e.k === 'gen' && core) { ctx.strokeStyle = rgba(T[2], 0.35 + Math.sin(now / 90 + e.i) * 0.15); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(core.x, core.y); ctx.stroke(); }
    for (const p of byY(s.p)) { if (p.dn) { ctx.save(); ctx.globalAlpha = 0.4; char(ctx, G, p, 32, { rot: 0.6, still: 1 }); ctx.restore(); ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(p.x, p.y, 52, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 52, -Math.PI / 2, -Math.PI / 2 + TAU * p.rv); ctx.stroke(); } else { aim(ctx, p, 39, G.col(p.i)); char(ctx, G, p, 36); pips(ctx, p, p.hp, 4, 42, G.col(p.i)); } }
    const eye = (e, r, c = '#ff2a1f', q = 0.34) => { const x = e.x + Math.cos(e.a) * r * q, y = e.y + Math.sin(e.a) * r * q; if (e.st) { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 6); ctx.strokeStyle = '#ffd45a'; ctx.lineWidth = r * 0.09; ctx.beginPath(); for (let i = 0; i < 26; i++) ctx.lineTo(Math.cos(i * 0.55) * i * r * 0.012, Math.sin(i * 0.55) * i * r * 0.012); ctx.stroke(); ctx.restore(); return; } glow(ctx, x, y, r * (e.g ? 1.7 : 1), c, e.g ? 1 : 0.7); disc(ctx, x, y, r * (e.g ? 0.3 : 0.2), { fill: e.g ? '#ffffff' : c }); disc(ctx, x, y, r * 0.09, { fill: INK }); };
    const body = (e, pts, o = {}) => { ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.beginPath(); ctx.ellipse(e.x + 8, e.y + e.r * 0.85, e.r, e.r * 0.42, 0, 0, TAU); ctx.fill(); poly(ctx, pts, { fill: e.h ? mixHex(T[1], '#ffffff', 0.12) : '#0b0709', stroke: e.st ? '#ffd45a' : o.stroke ?? '#f0e4d4', w: o.w ?? 6 }); };
    for (const e of [...s.e].reverse()) {
      const r = e.r, j = e.g ? Math.sin(now / 16) * 3 : 0, q = { ...e, x: e.x + j };
      if (e.k === 'or') { body(q, ngon(q.x, q.y, r * 1.08, 8, e.a)); poly(ctx, ngon(q.x, q.y, r * 0.78, 8, -t * 0.7), { stroke: rgba(T[2], 0.45), w: 4 }); for (const d of [-0.55, 0.55]) poly(ctx, [[r * 1.0, -12], [r * 1.42, 0], [r * 1.0, 12]].map(([x, y]) => [q.x + Math.cos(e.a + d) * x - Math.sin(e.a + d) * y, q.y + Math.sin(e.a + d) * x + Math.cos(e.a + d) * y]), { fill: '#f0e4d4' }); eye(q, r); }
      else if (e.k === 'iker') { const c = e.i % 2 ? '#8a7bff' : '#ff6ad0'; body(q, ngon(q.x, q.y, r * 1.12, 5, t * (e.m ? 3 : 0.8) * (e.i % 2 ? 1 : -1)), { stroke: e.m ? '#ff3a2a' : c }); disc(ctx, q.x, q.y, r * 0.62, { stroke: rgba(c, 0.5), w: 4 }); eye(q, r, e.m ? '#ff2a1f' : c, 0.2); }
      else if (e.k === 'mag') { body(q, ngon(q.x, q.y, r, 12, t * 0.2), { stroke: T[2] }); for (let i = 0; i < 3; i++) { ctx.strokeStyle = rgba(T[2], 0.6 - i * 0.15); ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(q.x, q.y, r * (0.78 - i * 0.16), t * (i % 2 ? -1.2 : 1.2) + i, t * (i % 2 ? -1.2 : 1.2) + i + 3.6); ctx.stroke(); } glow(ctx, q.x, q.y, r * (e.sd ? 0.8 : 1.6), e.sd ? T[2] : '#ff2a1f', 0.8); disc(ctx, q.x, q.y, r * 0.24, { fill: e.st ? '#ffd45a' : e.sd ? T[2] : '#ff4a3a' }); if (e.sd) { disc(ctx, q.x, q.y, r + 26, { fill: rgba(T[2], e.sd > 1 ? 0.3 : 0.08), stroke: rgba(T[2], 0.9), w: e.sd > 1 ? 7 : 4 }); } }
      else if (e.k === 'gen') { body(q, ngon(q.x, q.y, r * 1.15, 4, e.a), { stroke: T[2], w: 5 }); glow(ctx, q.x, q.y, r * 1.5, T[2], 0.8); disc(ctx, q.x, q.y, r * 0.34, { fill: '#ffffff' }); }
      else if (e.k === 'fej') { const c = Math.cos(e.a), n = Math.sin(e.a), P = (x, y) => [q.x + (c * x - n * y) * r, q.y + (n * x + c * y) * r], o = 0.16 + Math.abs(Math.sin(now / 170)) * 0.16; body(q, [P(1.25, -o), P(0.95, -0.75), P(0, -1), P(-0.8, -0.6), P(-0.8, 0.6), P(0, 1), P(0.95, 0.75), P(1.25, o), P(0.55, 0)], { stroke: T[2] }); for (const y of [-0.45, 0.45]) { const [x0, y0] = P(0.25, y); glow(ctx, x0, y0, r * 0.7, '#ff2a1f', 0.8); disc(ctx, x0, y0, r * 0.13, { fill: e.st ? '#ffd45a' : '#ff2a1f' }); } }
      else if (e.k === 'test') { body(q, ngon(q.x, q.y, r, 6, e.a), { stroke: e.g ? '#ffffff' : rgba(T[2], 0.75), w: 4 }); poly(ctx, ngon(q.x, q.y, r * 0.55, 6, e.a), { fill: e.g ? '#ff6a4a' : rgba(T[2], 0.18) }); }
      else { poly(ctx, ngon(e.x, e.y, r * 1.25, 3, e.a), { fill: e.h ? '#fff' : '#07060a', stroke: '#f0e4d4', w: 3.5 }); disc(ctx, e.x, e.y, 5, { fill: '#ff2a1f' }); }
    }
    for (const b of s.o) if (b.c < 0) { glow(ctx, b.x, b.y, b.r * 3.2, '#ff4a2a', 0.8); disc(ctx, b.x, b.y, b.r, { fill: '#ff6a4a', stroke: '#ffe2d0', w: 3 }); } shots(ctx, G, s.o.filter((b) => b.c >= 0));
    const w = 820, x = 390; ctx.fillStyle = 'rgba(7,9,13,.8)'; ctx.fillRect(x - 6, 24, w + 12, 28); ctx.fillStyle = mixHex('#ff3a2a', '#ffb060', s.bh); ctx.fillRect(x, 30, w * s.bh, 16); ctx.fillStyle = '#07090d'; for (const k of [0.33, 0.66]) ctx.fillRect(x + w * k - 2, 30, 4, 16); if (!G.demo) text(ctx, this.d.map.name, x - 22, 39, 34, { a: 'right' });
  } },
  rope: { init(d) { this.d = d; this.th = ROPE[d.map.id] ?? ROPE.koho; this.cps = d.plats.filter((q) => q.cp).map((q) => q.i); }, draw(ctx, G, s) {
    const th = this.th; floor(ctx, ...th.floor, 0.07, 12); ctx.save(); ctx.translate(0, -s.cam); for (let i = Math.floor((s.cam * 0.5) / 300) - 1; i < s.cam * 0.5 / 300 + 4; i++) th.back(ctx, i, i * 300 + s.cam * 0.5);
    if (s.wi) { const W0 = Math.abs(s.wi), d = Math.sign(s.wi); ctx.strokeStyle = `rgba(214,232,255,${0.5 * W0})`; ctx.lineWidth = 3; ctx.beginPath(); for (let k = 0; k < 34; k++) { const v = 1.1 + h01(k + 9), q = (now * v + h01(k) * 1900) % 1900 - 150, x = d > 0 ? q : 1600 - q, y = s.cam + ((k * 137) % 900); ctx.moveTo(x, y); ctx.lineTo(x - d * 130 * W0, y - 7); } ctx.stroke(); }
    const mv = {}; for (const q of s.mv) mv[q.i] = q;
    this.d.pend.forEach(([x, y, l], k) => { if (y > s.cam + 1000 || y + l < s.cam - 80) return; const a = s.pa[k], bx = x + Math.sin(a) * l, by = y + Math.cos(a) * l; disc(ctx, x, y, 9, { fill: '#8c96aa' }); poly(ctx, [[x, y], [bx, by]], { close: false, stroke: '#0d0608', w: 13 }); poly(ctx, [[x, y], [bx, by]], { close: false, stroke: '#8c96aa', w: 6 }); disc(ctx, bx, by, 42, { fill: '#1c1013', stroke: '#ff5a45', w: 5 }); disc(ctx, bx, by, 24, { stroke: 'rgba(255,90,69,.45)', w: 4 }); });
    for (const q0 of this.d.plats) { const q = mv[q0.i] ? { ...q0, ...mv[q0.i] } : q0; if (q.y < s.cam - 60 || q.y > s.cam + 960 || (s.gone.includes(q.i) && !q.bl)) continue; if (s.gone.includes(q.i)) { ctx.strokeStyle = 'rgba(255,98,220,.4)'; ctx.lineWidth = 3; ctx.setLineDash([12, 12]); ctx.strokeRect(q.x + 2, q.y + 2, q.w - 4, 20); ctx.setLineDash([]); continue; } const sh = s.shake.includes(q.i), jx = sh && !q.bl ? Math.sin(now / 18) * 4 : 0, x = q.x + jx, h = q.cp ? 46 : 24; ctx.fillStyle = '#0d0608'; ctx.fillRect(x, q.y, q.w, h); ctx.fillStyle = q.bl ? (sh && now % 220 < 110 ? '#ffffff' : '#ff62dc') : q.br ? '#ff8a5c' : q.mv ? '#7fe9ff' : q.cp ? '#ffb91a' : BONE;
      if (q.bo) { ctx.fillStyle = '#22d38c'; ctx.fillRect(x, q.y, q.w, 9); for (let k = 0; k < 3; k++) { const c = x + q.w * (0.25 + k * 0.25), t = q.y + 38 - ((now / 14 + k * 5) % 18); poly(ctx, [[c - 9, t], [c, t - 9], [c + 9, t]], { close: false, stroke: '#22d38c', w: 4 }); } } else if (q.br) for (let k = 0; k < q.w; k += 26) ctx.fillRect(x + k, q.y, 15, 5); else ctx.fillRect(x, q.y, q.w, q.bl ? 9 : 5);
      if (q.ic) { ctx.fillStyle = 'rgba(150,226,255,.85)'; ctx.fillRect(x, q.y + (q.br ? 5 : 0), q.w, 8); ctx.beginPath(); for (let k = 10; k < q.w - 16; k += 27) { const l = 8 + h01(q.i * 31 + k) * 16; ctx.moveTo(x + k, q.y + 22); ctx.lineTo(x + k + 7, q.y + 24 + l); ctx.lineTo(x + k + 14, q.y + 22); } ctx.fill(); }
      if (q.cv) { ctx.save(); ctx.beginPath(); ctx.rect(x, q.y + 5, q.w, 19); ctx.clip(); const d = Math.sign(q.cv); for (let k = -1; k < q.w / 34 + 1; k++) { const c = x + k * 34 + ((((now / 1000) * q.cv) % 34) + 34) % 34; poly(ctx, [[c - 5 * d, q.y + 8], [c + 4 * d, q.y + 14], [c - 5 * d, q.y + 20]], { close: false, stroke: '#ffd45a', w: 3.5 }); } ctx.restore(); }
      if (q.cp && q.i && q.y !== this.d.top) { const on = s.cp && this.cps.indexOf(q.i) <= s.cp, fx = q.x + q.w - 40; poly(ctx, [[fx, q.y], [fx, q.y - 92]], { close: false, stroke: '#8c96aa', w: 5 }); poly(ctx, [[fx + 2, q.y - 90], [fx - 46, q.y - 74], [fx + 2, q.y - 58]], { fill: on ? '#ffb91a' : '#4a3436' }); if (on) glow(ctx, fx - 14, q.y - 74, 70, '#ffb91a', 0.5); } }
    for (const q of this.d.rings) if (q.y > s.cam - 60 && q.y < s.cam + 960) { poly(ctx, [[q.x, q.y - 60], [q.x, q.y - 17]], { close: false, stroke: '#8c96aa', w: 5 }); disc(ctx, q.x, q.y, 18, { stroke: '#0d0608', w: 13 }); disc(ctx, q.x, q.y, 18, { stroke: '#ffb91a', w: 7 }); }
    this.d.drops.forEach(([x, y0], k) => { const [d, m] = s.dr?.[k] ?? [0, 0]; if (m === 3 || y0 + d < s.cam - 80 || y0 + d > s.cam + 960) return; const j = m === 1 ? Math.sin(now / 16) * 4 : 0, y = y0 + d; poly(ctx, [[x - 17 + j, y], [x + 17 + j, y], [x + j * 1.5, y + 62]], { fill: m ? '#ffffff' : '#9fe6ff', stroke: '#06202e', w: 5 }); if (m) glow(ctx, x, y + 30, 70, '#9fe6ff', 0.6); });
    const t = this.d.top; glow(ctx, 800, t - 60, 420, '#ffffff', 0.5); poly(ctx, [[800, t], [800, t - 170]], { close: false, stroke: BONE, w: 6 }); poly(ctx, [[803, t - 168], [910, t - 134], [803, t - 100]], { fill: '#ffb91a' });
    for (let i = 0; i + 1 < s.p.length; i++) { // láncszemek: felváltva szemből és élükről látszanak
      const a = s.p[i], b = s.p[i + 1], len = s.ln[i] ?? this.d.len, d = Math.hypot(a.x - b.x, a.y - b.y), sag = Math.max(0, len - d) * 0.55, tight = d > len * 0.95, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2 + sag, N = Math.max(4, Math.round((d + sag * 0.8) / 15)), c = tight ? '#ffd45a' : '#c3c9d2';
      for (let k = 0; k < N; k++) { const u = (k + 0.5) / N, v = 1 - u, x = v * v * a.x + 2 * u * v * cx + u * u * b.x, y = v * v * a.y + 2 * u * v * cy + u * u * b.y, r = Math.atan2(v * (cy - a.y) + u * (b.y - cy), v * (cx - a.x) + u * (b.x - cx)); ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); ctx.ellipse(0, 0, 11, k % 2 ? 2 : 6.5, 0, 0, TAU); ctx.strokeStyle = '#0d0608'; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
    }
    for (const p of s.p) { char(ctx, G, p, 34, { side: 1 }); if (p.h === 1) poly(ctx, [[p.x - 28, p.y + 38], [p.x + 28, p.y + 38]], { close: false, stroke: '#ffb91a', w: 8 }); if (p.u) for (let k = 0; k < 2; k++) { const y = p.y - 98 - k * 15 - ((now / 45) % 15), a = 1 - Math.abs(((now / 45) % 15) / 15 - 0.5); ctx.globalAlpha = a; poly(ctx, [[p.x - 13, y + 9], [p.x, y], [p.x + 13, y + 9]], { close: false, stroke: '#ffb91a', w: 5 }); ctx.globalAlpha = 1; } if (p.h === 2) for (const o of [-16, 16]) poly(ctx, [[p.x + o, p.y - 24], [p.x + o * 0.7, p.y - 40]], { close: false, stroke: '#ffb91a', w: 8 }); if (p.e < 98) { ctx.beginPath(); ctx.arc(p.x, p.y, 45, -Math.PI / 2, -Math.PI / 2 + (TAU * p.e) / 100); ctx.strokeStyle = p.e < 35 ? '#ff5a45' : '#ffb91a'; ctx.lineWidth = 5; ctx.stroke(); } }
    if (s.ink < s.cam + 1100) { const g = ctx.createLinearGradient(0, s.ink - 260, 0, s.ink); g.addColorStop(0, rgba(th.sea[1], 0)); g.addColorStop(1, rgba(th.sea[1], 0.45)); ctx.fillStyle = g; ctx.fillRect(0, s.ink - 260, W, 260); const p = []; for (let x = -20; x <= 1620; x += 30) p.push([x, s.ink + Math.sin(x / 80 + now / 400) * 9 + Math.sin(x / 31 - now / 300) * 4]); const m = ctx.createLinearGradient(0, s.ink, 0, s.ink + 240); m.addColorStop(0, th.sea[0]); m.addColorStop(0.12, th.sea[1]); m.addColorStop(1, th.sea[2]); poly(ctx, [...p, [1620, s.cam + 1200], [-20, s.cam + 1200]], { fill: m }); } ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(1572, 60, 4, 780); for (const p of s.p) disc(ctx, 1574, 60 + 780 * Math.max(0, Math.min(1, (p.y - t) / (740 - t))), 8, { fill: G.col(p.i) });
  } },
  marble: { area(s, i) { const w = W / s.p.length; return { x: i * w, y: 0, w, h: H }; }, init() { this.ln = {}; this.nm = null; }, snap(s) { for (const [i, l] of s.ln) this.ln[i] = l; }, draw(ctx, G, s) {
    floor(ctx, '#0a1322', '#24406b', '#a8c8ff', 0.07, 10); const n = s.p.length, w = W / n; for (const p of s.p) { const g = ctx.createLinearGradient(0, H, 0, 300); g.addColorStop(0, rgba(G.col(p.i), 0.16)); g.addColorStop(1, rgba(G.col(p.i), 0)); ctx.fillStyle = g; ctx.fillRect(p.i * w, 0, w, H); if (p.i) { ctx.setLineDash([4, 14]); poly(ctx, [[p.i * w, 0], [p.i * w, H]], { close: false, stroke: 'rgba(255,255,255,.35)', w: 3 }); ctx.setLineDash([]); } }
    for (const [x, y, a, b] of s.W) { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x + 9, y + 9, a, b); ctx.fillStyle = '#070b13'; ctx.fillRect(x, y, a, b); ctx.strokeStyle = '#8fa3c4'; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, a - 3, b - 3); }
    for (const [x, y, a, b] of s.no) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, a, b); ctx.clip(); ctx.fillStyle = 'rgba(255,90,69,.1)'; ctx.fillRect(x, y, a, b); ctx.strokeStyle = 'rgba(255,90,69,.28)'; ctx.lineWidth = 5; for (let k = -b; k < a; k += 34) { ctx.beginPath(); ctx.moveTo(x + k, y + b); ctx.lineTo(x + k + b, y); ctx.stroke(); } ctx.restore(); }
    for (const [x, y, a, b, ax, ay] of s.fan) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, a, b); ctx.clip(); ctx.fillStyle = 'rgba(127,233,255,.1)'; ctx.fillRect(x, y, a, b); ctx.strokeStyle = 'rgba(127,233,255,.6)'; ctx.lineWidth = 4; const h = Math.hypot(ax, ay), ux = ax / h, uy = ay / h, L = Math.abs(ux) > 0.5 ? a : b; for (let k = 0; k < 14; k++) { const q = (now / 1.6 + k * 137) % (L + 80) - 40, v = ((k * 0.618) % 1), px = Math.abs(ux) > 0.5 ? (ux > 0 ? x + q : x + a - q) : x + a * v, py = Math.abs(ux) > 0.5 ? y + b * v : uy > 0 ? y + q : y + b - q; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + ux * 34, py + uy * 34); ctx.stroke(); } ctx.restore(); }
    for (const [x, y, r] of s.mag) { glow(ctx, x, y, r, '#a274ff', 0.5); for (let k = 0; k < 3; k++) disc(ctx, x, y, r * (1 - ((now / 1500 + k / 3) % 1)), { stroke: 'rgba(162,116,255,.45)', w: 3 }); disc(ctx, x, y, 30, { fill: '#120b22', stroke: '#a274ff', w: 6 }); }
    s.por.forEach(([x, y, u, v]) => { for (const [a, b, c] of [[x, y, '#3f8cff'], [u, v, '#ff8a3c']]) { glow(ctx, a, b, 110, c, 0.7); disc(ctx, a, b, 42, { fill: '#05070c', stroke: c, w: 7 }); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(a, b, 12 + k * 10, now / 300 + k * 2, now / 300 + k * 2 + 2.2); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.stroke(); } } });
    for (const [x, y, r] of s.bump) { glow(ctx, x, y, r * 2, '#ff62a8', 0.4); disc(ctx, x, y, r, { fill: '#2a0f20', stroke: '#ff62a8', w: 6 }); disc(ctx, x, y, r * 0.45, { fill: '#ff62a8' }); }
    for (const [x, y, vx, vy] of s.can) { const a = Math.atan2(vy, vx); glow(ctx, x, y, 90, '#22d38c', 0.6); ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#0b2219'; ctx.strokeStyle = '#22d38c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.rect(-10, -24, 78, 48); ctx.fill(); ctx.stroke(); ctx.restore(); disc(ctx, x, y, 38, { fill: '#0b2219', stroke: '#22d38c', w: 6 }); poly(ctx, [[x + Math.cos(a + 2.4) * 16, y + Math.sin(a + 2.4) * 16], [x + Math.cos(a) * 20, y + Math.sin(a) * 20], [x + Math.cos(a - 2.4) * 16, y + Math.sin(a - 2.4) * 16]], { fill: '#22d38c' }); }
    for (const p of s.p) for (const l of this.ln[p.i] || []) { ctx.lineCap = ctx.lineJoin = 'round'; for (const [c, lw] of [[rgba(G.col(p.i), 0.22), 26], [G.col(p.i), 10], ['rgba(255,255,255,.7)', 2.5]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); for (let i = 0; i < l.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](l[i], l[i + 1]); ctx.stroke(); } }
    const [gx, gy, gw] = s.G; glow(ctx, gx + gw / 2, gy + 40, 240, '#ffb91a', 0.5); ctx.fillStyle = 'rgba(7,11,19,.85)'; ctx.fillRect(gx, gy, gw, 100); if (!G.demo && now - (this.t0 ??= now) < 2600) text(ctx, s.nm, 800, 250, 76); if (this.nm !== s.nm) { this.nm = s.nm; this.t0 = now; }
    poly(ctx, [[gx, gy], [gx, 898], [gx + gw, 898], [gx + gw, gy]], { close: false, stroke: '#ffb91a', w: 5 }); if (!G.demo) text(ctx, `${s.got}/${s.need}`, gx + gw / 2, gy + 52, 58, { o: null }); for (const F of s.F) { ctx.fillStyle = '#070b13'; ctx.fillRect(F[0] - 36, 0, 72, 34); ctx.fillStyle = BONE; ctx.fillRect(F[0] - 36, 32, 72, 4); }
    for (const b of s.o) { const g = ctx.createRadialGradient(b.x - 5, b.y - 6, 1, b.x, b.y, 16); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#b7c3d2'); g.addColorStop(1, '#4a5668'); disc(ctx, b.x, b.y, 15, { fill: g }); }
    for (const [x, y, x2, y2] of s.spin) { for (const [c, w] of [['#070b13', 24], ['#ffd45a', 14]]) { ctx.lineCap = 'round'; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke(); } disc(ctx, (x + x2) / 2, (y + y2) / 2, 13, { fill: '#070b13', stroke: '#ffd45a', w: 4 }); }
    for (const p of s.p) char(ctx, G, { ...p, y: Math.abs(p.x - gx - gw / 2) < gw / 2 + 40 ? 740 : p.y }, 24, { still: 1 });
  } },
};
let veil = null;
/** Áramszünet: sötét fátyol, csak a játékosok és a fénylő tárgyak körül látni. */
export function blackout(ctx, s) {
  if (!veil) { veil = document.createElement('canvas'); veil.width = 800; veil.height = 450; } const x = veil.getContext('2d'); x.setTransform(0.5, 0, 0, 0.5, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(3,4,8,.96)'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-out';
  const hole = (a, b, r) => { const g = x.createRadialGradient(a, b, r * 0.25, a, b, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }; for (const p of s.p) if (!p.d) hole(p.x, p.y, 235); for (const o of s.o || []) hole(o.x, o.y, 130); ctx.drawImage(veil, 0, 0, W, H);
}
