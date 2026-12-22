// Közös modul: a szerver (botok, ellenőrzés) és a böngésző (rajzolás) is ezt használja.
export const COLORS = ['#ff4040', '#2f7bff', '#ffc21a', '#12b76a', '#a04bff', '#ff7f1f', '#ff6ab8', '#10bccb'];
export const COLOR_NAMES = ['piros', 'kék', 'sárga', 'zöld', 'lila', 'narancs', 'rózsaszín', 'türkiz'];
export const INKS = ['#1d1b4c', '#ffffff', '#ff4040', '#ffc21a', '#12b76a', '#2f7bff', '#ff6ab8', '#8a5a3c'];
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

const arc = (cx, cy, rx, ry, a0, a1, n = 10) => {
  const p = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    p.push(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry));
  }
  return p;
};
const TAU = Math.PI * 2;
export function randomArt(rnd = Math.random) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const eyes = pick([
    [[1, 24, 78, 92, 79, 92], [1, 24, 122, 92, 123, 92], [0, 10, 82, 94, 83, 94], [0, 10, 118, 94, 119, 94]],
    [[1, 30, 100, 88, 101, 88], [0, 13, 104, 90, 105, 90]],
    [[0, 6, 68, 84, 88, 94, 68, 102], [0, 6, 132, 84, 112, 94, 132, 102]],
    [[1, 20, 76, 94, 77, 94], [1, 30, 122, 90, 123, 90], [0, 8, 78, 95, 79, 95], [0, 13, 124, 92, 125, 92]],
    [[0, 13, 78, 92, 79, 92], [0, 13, 122, 92, 123, 92], [0, 6, 64, 72, 88, 80], [0, 6, 136, 72, 112, 80]],
  ]);
  const mouth = pick([
    [[0, 6, ...arc(100, 116, 22, 14, 0, Math.PI)]],
    [[0, 6, 78, 126, 122, 126], [1, 7, 88, 130, 88, 136], [1, 7, 110, 130, 110, 136]],
    [[0, 18, 96, 126, 104, 126], [2, 9, 98, 130, 103, 130]],
    [[0, 6, 78, 128, 86, 120, 94, 128, 102, 120, 110, 128, 120, 120]],
    [[0, 6, ...arc(100, 134, 18, 10, Math.PI, TAU)]],
  ]);
  const extra = pick([
    [[0, 8, 74, 48, 60, 20], [0, 8, 126, 48, 140, 20], [3, 15, 60, 18, 61, 18], [3, 15, 140, 18, 141, 18]],
    [[3, 13, 66, 48, 66, 18, 84, 36, 100, 12, 116, 36, 134, 18, 134, 48, 66, 48]],
    [[0, 7, 80, 44, 70, 16], [0, 7, 92, 42, 90, 10], [0, 7, 106, 42, 110, 10], [0, 7, 118, 44, 130, 16]],
    [[0, 22, 74, 38, 126, 38], [0, 22, 78, 20, 122, 20], [2, 6, 72, 46, 128, 46]],
    [[1, 13, 62, 58, 50, 24, 78, 46], [1, 13, 138, 58, 150, 24, 122, 46]],
    [[4, 9, 100, 44, 100, 20], [4, 13, 100, 24, 78, 12], [4, 13, 100, 24, 122, 12]],
  ]);
  return { s: Math.floor(rnd() * SHAPES), l: [...extra, ...eyes, ...mouth] };
}

// --- csak böngésző ---
export function bodyPath(ctx, s, j = () => 0) {
  ctx.beginPath();
  if (s === 1) {
    ctx.moveTo(44 + j(), 52 + j()); ctx.lineTo(156 + j(), 46 + j()); ctx.lineTo(160 + j(), 160 + j()); ctx.lineTo(40 + j(), 164 + j());
  } else if (s === 2) {
    ctx.moveTo(100 + j(), 30 + j()); ctx.quadraticCurveTo(112, 34, 172 + j(), 150 + j());
    ctx.quadraticCurveTo(176, 166, 160, 168); ctx.lineTo(40 + j(), 168 + j()); ctx.quadraticCurveTo(22, 164, 30 + j(), 148 + j());
  } else if (s === 3) {
    ctx.moveTo(42 + j(), 168 + j()); ctx.lineTo(42 + j(), 100); ctx.bezierCurveTo(42, 18 + j(), 158, 18 + j(), 158, 100);
    ctx.lineTo(158 + j(), 168 + j()); ctx.lineTo(138, 152 + j()); ctx.lineTo(119, 168 + j()); ctx.lineTo(100, 152 + j()); ctx.lineTo(81, 168 + j()); ctx.lineTo(62, 152 + j());
  } else if (s === 4) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU, r = i % 2 ? 58 : 76;
      ctx[i ? 'lineTo' : 'moveTo'](100 + Math.cos(a) * r + j(), 104 + Math.sin(a) * r + j());
    }
  } else {
    ctx.moveTo(100 + j(), 40 + j()); ctx.bezierCurveTo(150 + j(), 38, 170, 80 + j(), 164, 116 + j());
    ctx.bezierCurveTo(160, 160 + j(), 130 + j(), 170, 98, 168 + j()); ctx.bezierCurveTo(56, 168, 34 + j(), 146, 36, 108 + j());
    ctx.bezierCurveTo(36, 72 + j(), 60, 42 + j(), 100, 40);
  }
  ctx.closePath();
}
export function strokeLines(ctx, lines, j = () => 0, override) {
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const s of lines) {
    ctx.strokeStyle = override ? override.color : INKS[s[0]];
    ctx.lineWidth = s[1] + (override ? override.grow : 0);
    ctx.beginPath();
    ctx.moveTo(s[2] + j(), s[3] + j());
    if (s.length < 6) ctx.lineTo(s[2] + 0.1, s[3]);
    for (let i = 4; i + 1 < s.length; i += 2) ctx.lineTo(s[i] + j(), s[i + 1] + j());
    ctx.stroke();
  }
}
export function drawArt(ctx, art, color, j = () => 0, sticker = true) {
  ctx.lineJoin = 'round';
  if (sticker) {
    bodyPath(ctx, art.s); ctx.strokeStyle = '#fff'; ctx.lineWidth = 22; ctx.stroke();
    strokeLines(ctx, art.l, undefined, { color: '#fff', grow: 14 });
  }
  bodyPath(ctx, art.s, j);
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = INKS[0]; ctx.lineWidth = 6; ctx.stroke();
  strokeLines(ctx, art.l, j);
}
