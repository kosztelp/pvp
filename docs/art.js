// Közös modul: a motor (botok, ellenőrzés) és a megjelenítés is ezt használja.
export const COLORS = ['#ff4b3e', '#3f8cff', '#ffb91a', '#22d38c', '#a274ff', '#eef0ea', '#ff62a8', '#2ad4e8'];
/** Rajzszínek: a 0. a fehér fény, az 1. a test sötétje, tehát kivágásra való. */
export const INKS = ['#ffffff', '#0a0d13', '#ff4b3e', '#ffb91a', '#22d38c', '#3f8cff', '#ff62a8', '#8c96aa'];
export const INK_NAMES = ['Fehér', 'Kivágás', 'Piros', 'Sárga', 'Zöld', 'Kék', 'Rózsaszín', 'Acél'];
export const SHAPES = 5;
const MAX_POINTS = 2500;

// Rajz: { s: alapforma, l: [[tintaszín, vastagság, x, y, x, y, ...], ...] }, 0..200-as négyzetben
export function cleanStrokes(raw, maxStrokes = 80) {
  const out = [];
  let total = 0;
  if (!Array.isArray(raw)) return out;
  for (const s of raw.slice(0, maxStrokes)) {
    if (!Array.isArray(s) || s.length < 4) continue;
    const c = Number.isInteger(s[0]) && INKS[s[0]] ? s[0] : 0;
    const w = Math.min(30, Math.max(2, Number(s[1]) || 6));
    const pts = [];
    for (let i = 2; i + 1 < s.length && total < MAX_POINTS; i += 2, total++) {
      const x = Number(s[i]), y = Number(s[i + 1]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      pts.push(Math.round(Math.min(200, Math.max(0, x))), Math.round(Math.min(200, Math.max(0, y))));
    }
    if (pts.length >= 2) out.push([c, w, ...pts]);
  }
  return out;
}
export function cleanArt(a) {
  if (!a || typeof a !== 'object') return null;
  return { s: Number.isInteger(a.s) && a.s >= 0 && a.s < SHAPES ? a.s : 0, l: cleanStrokes(a.l) };
}

/** Véletlen jel: középre tükrözött, éles vonalú maszk. */
export function randomArt(rnd = Math.random) {
  const pick = (a) => a[Math.floor(rnd() * a.length)], both = (l) => l.flatMap((s) => [s, [s[0], s[1], ...s.slice(2).map((v, i) => (i % 2 ? v : 200 - v))]]);
  const eyes = pick([[[0, 9, 60, 90, 88, 104]], [[0, 7, 62, 88, 88, 104, 64, 104, 62, 88]], [[0, 12, 74, 92, 74, 106]], [[0, 8, 64, 98, 86, 98], [0, 5, 64, 84, 86, 84]]]);
  const crest = pick([[[0, 7, 100, 48, 82, 70]], [[0, 6, 70, 60, 92, 78]], [[0, 7, 96, 46, 96, 76]], []]);
  const low = pick([[[0, 7, 100, 122, 84, 138]], [[0, 6, 78, 130, 94, 130]], [[0, 6, 86, 120, 86, 142]], [[0, 5, 80, 122, 100, 130, 80, 138]], []]);
  return { s: Math.floor(rnd() * SHAPES), l: [...both(crest), ...both(eyes), ...both(low)] };
}

// --- csak böngésző ---
const HULL = [
  [[100, 34], [161, 69], [161, 139], [100, 174], [39, 139], [39, 69]],
  [[58, 42], [142, 42], [162, 62], [162, 146], [142, 166], [58, 166], [38, 146], [38, 62]],
  [[76, 38], [124, 38], [170, 134], [154, 168], [46, 168], [30, 134]],
  [[40, 44], [100, 34], [160, 44], [160, 112], [142, 146], [100, 176], [58, 146], [40, 112]],
  [[100, 32], [138, 66], [172, 104], [138, 142], [100, 172], [62, 142], [28, 104], [62, 66]],
];
export function bodyPath(ctx, s, k = 1) { ctx.beginPath(); (HULL[s] || HULL[0]).forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](100 + (x - 100) * k, 104 + (y - 104) * k)); ctx.closePath(); }
export function strokeLines(ctx, lines, override) {
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const s of lines) {
    ctx.strokeStyle = override || INKS[s[0]]; ctx.lineWidth = s[1]; ctx.beginPath(); ctx.moveTo(s[2], s[3]); if (s.length < 6) ctx.lineTo(s[2] + 0.1, s[3]);
    for (let i = 4; i + 1 < s.length; i += 2) ctx.lineTo(s[i], s[i + 1]); ctx.stroke();
  }
}
/** Két szín keverése; t = 1 a második. */
export function mixHex(a, b, t) { const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('')}`; }
export function drawArt(ctx, art, color) {
  ctx.lineJoin = 'miter'; ctx.save(); bodyPath(ctx, art.s); const g = ctx.createLinearGradient(0, 30, 0, 180); g.addColorStop(0, mixHex(color, '#0a0d13', 0.62)); g.addColorStop(1, mixHex(color, '#0a0d13', 0.92)); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2.5; for (const [k, a] of [[0.8, 0.35], [0.62, 0.16]]) { bodyPath(ctx, art.s, k); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.stroke(); } ctx.globalAlpha = 1;
  bodyPath(ctx, art.s); ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.stroke(); ctx.restore(); strokeLines(ctx, art.l);
}
