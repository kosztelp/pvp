// Közös modul: a motor (botok, ellenőrzés) és a megjelenítés is ezt használja.
export const COLORS = ['#ff4b3e', '#3f8cff', '#ffb91a', '#22d38c', '#a274ff', '#eef0ea', '#ff62a8', '#2ad4e8'];
/** Rajzszínek: a 0. a fehér fény, az 1. a test sötétje, tehát kivágásra való. */
export const INKS = ['#ffffff', '#0a0d13', '#ff4b3e', '#ffb91a', '#22d38c', '#3f8cff', '#ff62a8', '#8c96aa'];
export const INK_NAMES = ['Fehér', 'Kivágás', 'Piros', 'Sárga', 'Zöld', 'Kék', 'Rózsaszín', 'Acél'];
/** Az első öt alak mindenkié, a többit és a fénycsóvákat a fejlődés nyitja meg. */
export const SHAPE_NAMES = ['Hatszög', 'Nyolcszög', 'Trapéz', 'Pajzs', 'Gyémánt', 'Csillag', 'Korona', 'Kereszt', 'Fogaskerék', 'Démon'];
export const TRAIL_NAMES = ['Fény', 'Szaggatott', 'Szikrák', 'Ikercsík', 'Gyűrűk', 'Árnyék', 'Láng', 'Szivárvány'];
export const SHAPES = SHAPE_NAMES.length, TRAILS = TRAIL_NAMES.length;
const MAX_POINTS = 2500;

/** Matricák. Emoji: a készülék saját betűkészlete rajzolja; alakzat: tintaszínnel kitöltött útvonal -50..50 között. */
export const EMOJI = [...'😎😈💀👽🤖👻🤡🥶😂😡🤠🤓👀👑🎩🎧🔥⚡⭐💎💣🚀🏆🌈🐺🦊🦁🐸🦄🐙🍕⚽'];
export const FORMS = [
  ['Csillag', 'M0-48 14-16 48-15 21 6 31 40 0 20-31 40-21 6-48-15-14-16Z'], ['Szív', 'M0 42C-60 0-46-42-20-42-8-42 0-32 0-24 0-32 8-42 20-42 46-42 60 0 0 42Z'], ['Villám', 'M12-48-30 8-4 8-14 48 30-12 4-12Z'], ['Korona', 'M-46 30-46-26-22 0 0-38 22 0 46-26 46 30Z'],
  ['Szarvak', 'M-44 30C-56-10-48-36-30-48-34-22-26-4-10 12L-16 30ZM44 30C56-10 48-36 30-48 34-22 26-4 10 12L16 30Z'], ['Napszemüveg', 'M-50-14H50V-4H46C44 16 34 22 24 22 12 22 6 12 5-2H-5C-6 12-12 22-24 22-34 22-44 16-46-4H-50Z'], ['Bajusz', 'M0-6C10-20 26-16 32-4 38 4 46 2 50-6 48 16 32 24 18 20 8 18 2 10 0 4-2 10-8 18-18 20-32 24-48 16-50-6-46 2-38 4-32-4-26-16-10-20 0-6Z'], ['Agyarak', 'M-34-20H34L24 30 14-4H-14L-24 30Z'],
  ['Láng', 'M4-50C10-26 36-14 34 14 33 36 16 48 0 48-18 48-34 36-34 14-34 0-26-8-20-18-16-6-12-4-8-2-12-22-6-38 4-50Z'], ['Gyémánt', 'M-28-36H28L48-8 0 44-48-8Z'], ['Hold', 'M14-46A46 46 0 1 0 40 32A38 38 0 0 1 14-46Z'], ['Szem', 'M-48 0C-26-30 26-30 48 0 26 30-26 30-48 0ZM0-14A14 14 0 1 0 0 14A14 14 0 0 0 0-14Z'],
  ['Maszk', 'M-50-16C-26-30-10-18 0-10 10-18 26-30 50-16 48 14 30 26 14 18 6 14 4 10 0 10-4 10-6 14-14 18-30 26-48 14-50-16ZM-34-6C-24-12-14-6-12 2-20 8-32 4-34-6ZM34-6C24-12 14-6 12 2 20 8 32 4 34-6Z'], ['Taréj', 'M-40 40-44-4-26 10-22-30-6-4 0-48 6-4 22-30 26 10 44-4 40 40Z'], ['Koponya', 'M0-46C-28-46-44-28-44-4-44 12-36 20-26 26V44H26V26C36 20 44 12 44-4 44-28 28-46 0-46ZM-18-12A11 11 0 1 0-18 10A11 11 0 0 0-18-12ZM18-12A11 11 0 1 0 18 10A11 11 0 0 0 18-12Z'], ['Gyűrű', 'M0-46A46 46 0 1 0 0 46A46 46 0 0 0 0-46ZM0-28A28 28 0 1 1 0 28A28 28 0 0 1 0-28Z'],
];
export const MAX_STICKERS = 12;
// Rajz: { s: alapforma, l: [[tintaszín, vastagság, x, y, x, y, ...], ...], k: [[0 emoji / 1 alakzat, sorszám, x, y, méret, forgatás, tintaszín, hány vonal után], ...] }, 0..200-as négyzetben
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
  const l = cleanStrokes(a.l), num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.round(Math.min(hi, Math.max(lo, v)) * 100) / 100 : d), k = [];
  if (Array.isArray(a.k)) for (const q of a.k.slice(0, MAX_STICKERS)) if (Array.isArray(q) && (q[0] === 0 || q[0] === 1) && Number.isInteger(q[1]) && (q[0] ? FORMS : EMOJI)[q[1]]) k.push([q[0], q[1], num(q[2], 0, 200, 100), num(q[3], 0, 200, 100), num(q[4], 18, 150, 60), num(q[5], -7, 7, 0), INKS[q[6]] ? q[6] : 0, num(Math.trunc(q[7]), 0, l.length, l.length)]);
  return { s: Number.isInteger(a.s) && a.s >= 0 && a.s < SHAPES ? a.s : 0, l, ...(k.length ? { k } : {}), ...(Number.isInteger(a.t) && a.t > 0 && a.t < TRAILS ? { t: a.t } : {}) };
}

/** Véletlen jel: középre tükrözött, éles vonalú maszk. `all`: a feloldható alakokból és csóvákból is választ (botok). */
export function randomArt(rnd = Math.random, all = false) {
  const pick = (a) => a[Math.floor(rnd() * a.length)], both = (l) => l.flatMap((s) => [s, [s[0], s[1], ...s.slice(2).map((v, i) => (i % 2 ? v : 200 - v))]]);
  const eyes = pick([[[0, 9, 60, 90, 88, 104]], [[0, 7, 62, 88, 88, 104, 64, 104, 62, 88]], [[0, 12, 74, 92, 74, 106]], [[0, 8, 64, 98, 86, 98], [0, 5, 64, 84, 86, 84]]]);
  const crest = pick([[[0, 7, 100, 48, 82, 70]], [[0, 6, 70, 60, 92, 78]], [[0, 7, 96, 46, 96, 76]], []]);
  const low = pick([[[0, 7, 100, 122, 84, 138]], [[0, 6, 78, 130, 94, 130]], [[0, 6, 86, 120, 86, 142]], [[0, 5, 80, 122, 100, 130, 80, 138]], []]);
  const t = all && rnd() < 0.6 ? 1 + Math.floor(rnd() * (TRAILS - 1)) : 0; return { s: Math.floor(rnd() * (all ? SHAPES : 5)), l: [...both(crest), ...both(eyes), ...both(low)], ...(t ? { t } : {}) };
}

// --- csak böngésző ---
const HULL = [
  [[100, 34], [161, 69], [161, 139], [100, 174], [39, 139], [39, 69]],
  [[58, 42], [142, 42], [162, 62], [162, 146], [142, 166], [58, 166], [38, 146], [38, 62]],
  [[76, 38], [124, 38], [170, 134], [154, 168], [46, 168], [30, 134]],
  [[40, 44], [100, 34], [160, 44], [160, 112], [142, 146], [100, 176], [58, 146], [40, 112]],
  [[100, 32], [138, 66], [172, 104], [138, 142], [100, 172], [62, 142], [28, 104], [62, 66]],
  Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 56 : 76; return [100 + Math.cos(a) * r, 104 + Math.sin(a) * r]; }),
  [[34, 44], [62, 66], [82, 34], [100, 60], [118, 34], [138, 66], [166, 44], [160, 150], [138, 170], [62, 170], [40, 150]],
  [[68, 32], [132, 32], [132, 62], [172, 62], [172, 132], [138, 132], [138, 174], [62, 174], [62, 132], [28, 132], [28, 62], [68, 62]],
  Array.from({ length: 32 }, (_, i) => { const a = ((i + 0.5) / 32) * Math.PI * 2, r = i % 4 < 2 ? 74 : 59; return [100 + Math.cos(a) * r, 104 + Math.sin(a) * r]; }),
  [[24, 24], [58, 48], [100, 40], [142, 48], [176, 24], [166, 84], [156, 128], [126, 152], [100, 178], [74, 152], [44, 128], [34, 84]],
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
  bodyPath(ctx, art.s); ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.stroke(); ctx.restore();
  let from = 0; for (const q of art.k || []) { strokeLines(ctx, art.l.slice(from, q[7])); from = Math.max(from, q[7]); sticker(ctx, q); } strokeLines(ctx, art.l.slice(from));
}
const paths = [];
export function sticker(ctx, [t, i, x, y, size, rot, ink]) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (t) { ctx.scale(size / 100, size / 100); ctx.fillStyle = INKS[ink]; const p = (paths[i] ??= new Path2D(FORMS[i][1])); ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = ink === 1 ? 'rgba(255,255,255,.3)' : 'rgba(10,13,19,.75)'; ctx.stroke(p); ctx.fill(p, 'evenodd'); }
  else { ctx.fillStyle = '#fff'; ctx.font = `${size * 0.86}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(EMOJI[i], 0, size * 0.05); }
  ctx.restore();
}
