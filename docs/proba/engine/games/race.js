import { about, mapPicker, angDiff, clamp, bumpCaps, segDist, spine, R } from '../lib.js';
export const TRACKS = [
  { id: 'folyo', name: 'Folyópart', hint: 'Lendületes kanyarok, kevés fék.', pts: [[180, 450], [240, 180], [560, 130], [760, 300], [980, 330], [1120, 150], [1400, 170], [1450, 450], [1380, 740], [1080, 760], [940, 600], [680, 580], [540, 750], [260, 740]] },
  { id: 'hegyi', name: 'Hegyi út', hint: 'Sok váltott ívű kanyar.', pts: [[800, 130], [1330, 120], [1470, 290], [1270, 450], [1460, 620], [1330, 780], [900, 770], [770, 560], [600, 480], [440, 640], [260, 760], [120, 610], [190, 400], [130, 220], [330, 110]] },
  { id: 'sziv', name: 'Szív', hint: 'Két nagy ív, középen mély bevágás.', pts: [[800, 780], [400, 790], [170, 640], [170, 330], [330, 140], [560, 170], [680, 370], [920, 370], [1040, 170], [1270, 140], [1430, 330], [1430, 640], [1200, 790]] },
  { id: 'hullam', name: 'Hullámvasút', hint: 'Fel és le, egymás után három forduló.', pts: [[800, 770], [300, 770], [140, 600], [140, 300], [300, 130], [470, 260], [480, 450], [640, 570], [800, 450], [810, 260], [970, 130], [1130, 250], [1200, 430], [1390, 450], [1470, 610], [1330, 770]] },
  { id: 'varos', name: 'Belváros', hint: 'Derékszögű sarkok, a végén hosszú egyenes a turbónak.', pts: [[1258, 790], [1111, 790], [1029, 708], [1029, 644], [946, 563], [882, 563], [800, 481], [800, 417], [717, 335], [653, 335], [570, 417], [570, 563], [570, 708], [488, 790], [341, 790], [195, 790], [112, 708], [112, 644], [195, 563], [259, 563], [341, 481], [341, 417], [259, 335], [195, 335], [112, 253], [112, 190], [195, 108], [341, 108], [570, 108], [800, 108], [1029, 108], [1258, 108], [1405, 108], [1487, 190], [1487, 335], [1487, 563], [1487, 708], [1405, 790]] },
  { id: 'homok', name: 'Homokóra', hint: 'Középen két szűkület, oldalt száguldás.', pts: [[1258, 790], [1111, 790], [1029, 708], [1029, 644], [946, 563], [882, 563], [800, 644], [800, 708], [717, 790], [570, 790], [341, 790], [195, 790], [112, 708], [112, 563], [112, 335], [112, 190], [195, 108], [341, 108], [570, 108], [717, 108], [800, 190], [800, 253], [882, 335], [946, 335], [1029, 253], [1029, 190], [1111, 108], [1258, 108], [1405, 108], [1487, 190], [1487, 253], [1405, 335], [1341, 335], [1258, 417], [1258, 481], [1341, 563], [1405, 563], [1487, 644], [1487, 708], [1405, 790]] },
];
/** Csavaros pályák 3-4 sávhoz, visszafordítókkal: a szomszédos szakaszok közt a szélesebb út mellett is marad hely. */
export const WIDE = [
  { id: 'szerpentin', name: 'Szerpentin', hint: 'Hosszú egyenesek, visszafordítókkal.', pts: [[900, 788], [560, 788], [250, 788], [115, 675], [240, 560], [560, 558], [860, 562], [985, 448], [860, 335], [560, 335], [240, 332], [115, 218], [250, 108], [600, 108], [1000, 108], [1340, 112], [1480, 240], [1310, 400], [1330, 540], [1485, 670], [1350, 788], [1120, 788]] },
  { id: 'fesu', name: 'Fésű', hint: 'Fel-le kanyargó, sűrű fordulók.', pts: [[600, 790], [240, 790], [112, 690], [112, 560], [112, 250], [230, 110], [350, 230], [350, 440], [470, 555], [590, 440], [590, 230], [710, 110], [830, 230], [830, 440], [950, 555], [1070, 440], [1070, 235], [1200, 110], [1370, 112], [1487, 250], [1360, 430], [1487, 640], [1370, 790], [1000, 790]] },
  { id: 'tolcser', name: 'Tölcsér', hint: 'Felül egyenes, alul technikás szakasz.', pts: [[700, 110], [1060, 110], [1360, 110], [1485, 230], [1370, 345], [1130, 345], [1005, 455], [1130, 565], [1370, 568], [1487, 685], [1350, 790], [1000, 790], [800, 710], [755, 530], [640, 385], [450, 355], [365, 480], [465, 630], [400, 775], [225, 770], [112, 620], [112, 350], [180, 160], [400, 110]] },
  { id: 'labirintus', name: 'Labirintus', hint: 'Balra cikcakk, jobbra hajtűk.', pts: [[1258, 790], [1029, 790], [800, 790], [653, 790], [570, 708], [570, 644], [488, 563], [424, 563], [341, 644], [341, 708], [259, 790], [195, 790], [112, 708], [112, 563], [112, 335], [112, 190], [195, 108], [259, 108], [341, 190], [341, 253], [424, 335], [488, 335], [570, 253], [570, 190], [653, 108], [800, 108], [1029, 108], [1258, 108], [1405, 108], [1487, 190], [1487, 253], [1405, 335], [1258, 335], [1029, 335], [882, 335], [800, 417], [800, 481], [882, 563], [1029, 563], [1258, 563], [1405, 563], [1487, 644], [1487, 708], [1405, 790]] },
  { id: 'kigyo', name: 'Kígyó', hint: 'Hullámzó felső rész, hosszú célegyenes.', pts: [[1258, 790], [1029, 790], [800, 790], [570, 790], [341, 790], [195, 790], [112, 708], [112, 563], [112, 335], [112, 190], [195, 108], [259, 108], [341, 190], [341, 335], [341, 481], [424, 563], [488, 563], [570, 481], [570, 335], [570, 190], [653, 108], [717, 108], [800, 190], [800, 335], [800, 481], [882, 563], [1029, 563], [1175, 563], [1258, 481], [1258, 417], [1175, 335], [1111, 335], [1029, 253], [1029, 190], [1111, 108], [1258, 108], [1405, 108], [1487, 190], [1487, 335], [1487, 563], [1487, 708], [1405, 790]] },
  { id: 'meander', name: 'Hajtűk', hint: 'Négy hosszú egyenes: itt a turbó dönt.', pts: [[1258, 790], [1029, 790], [800, 790], [570, 790], [341, 790], [195, 790], [112, 708], [112, 644], [195, 563], [341, 563], [570, 563], [800, 563], [1029, 563], [1175, 563], [1258, 481], [1258, 417], [1175, 335], [1029, 335], [800, 335], [570, 335], [341, 335], [195, 335], [112, 253], [112, 190], [195, 108], [341, 108], [570, 108], [800, 108], [1029, 108], [1258, 108], [1405, 108], [1487, 190], [1487, 335], [1487, 563], [1487, 708], [1405, 790]] },
  { id: 'csillag', name: 'Csillagtúra', hint: 'Oldalt cikcakkok, középen magas hurok.', pts: [[1258, 790], [1029, 790], [882, 790], [800, 708], [800, 563], [800, 417], [717, 335], [653, 335], [570, 417], [570, 563], [570, 708], [488, 790], [424, 790], [341, 708], [341, 644], [259, 563], [195, 563], [112, 481], [112, 417], [195, 335], [259, 335], [341, 253], [341, 190], [424, 108], [570, 108], [800, 108], [1029, 108], [1258, 108], [1405, 108], [1487, 190], [1487, 253], [1405, 335], [1341, 335], [1258, 417], [1258, 481], [1341, 563], [1405, 563], [1487, 644], [1487, 708], [1405, 790]] },
  { id: 'kikoto', name: 'Kikötő', hint: 'Alul sűrű kanyarok, fent száguldás.', pts: [[1258, 790], [1111, 790], [1029, 708], [1029, 644], [946, 563], [882, 563], [800, 644], [800, 708], [717, 790], [653, 790], [570, 708], [570, 563], [570, 417], [488, 335], [424, 335], [341, 417], [341, 563], [341, 708], [259, 790], [195, 790], [112, 708], [112, 563], [112, 335], [112, 190], [195, 108], [341, 108], [570, 108], [800, 108], [1029, 108], [1258, 108], [1405, 108], [1487, 190], [1487, 335], [1487, 563], [1487, 708], [1405, 790]] },
];
const nextTrack = mapPicker(TRACKS), nextWide = mapPicker(WIDE);
const LANE = 72;
/** Annyi sáv, ahány versenyző: legalább 2, legfeljebb 4. Több sávnál kicsit kisebbek az autók (`z`), hogy elférjen. */
const lanesFor = (n) => Math.min(4, Math.max(2, n)), ZOOM = { 2: 1, 3: 0.76, 4: 0.62 };
function curve(pts, step = 10) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const n = pts.length, [a, b, c, d] = [-1, 0, 1, 2].map((k) => pts[(i + k + n) % n]);
    const m = Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step);
    for (let k = 0; k < m; k++) { const t = k / m, q = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push([q(0), q(1)]); }
  }
  return out;
}
export default {
  id: 'race', name: 'Nagydíj', cat: 'vs', kind: 'verseny', bg: '#0d1f1b', time: 110,
  how: 'Pár kör, az első nyer. Arra mész, amerre a kart húzod. A turbó visszatölt, az olaj megpörget.',
  pad: { kind: 'stick', a: 'Turbó', b: 'Olajfolt' },
  create(g) {
    const n = g.P.length, map = (g.P.length > 2 ? nextWide : nextTrack)(g), lanes = lanesFor(n), z = ZOOM[lanes], pace = Math.sqrt(z), HW = (lanes * LANE * z) / 2, LAPS = lanes > 2 ? 3 : 4, line = curve(map.pts), N = line.length; let blots = [], fin = 0, endAt = Infinity;
    const at = (i) => line[((i % N) + N) % N];
    g.P.forEach((p, i) => {
      const k = -8 - 7 * Math.floor(i / lanes), a = at(k), b = at(k + 1), h = Math.atan2(b[1] - a[1], b[0] - a[0]), s = lanes > 2 ? ((i % lanes) - (lanes - 1) / 2) * LANE * z : i % 2 ? 30 : -30;
      Object.assign(p, { r: 18 * z, len: 24 * z, side: s, x: a[0] - Math.sin(h) * s, y: a[1] + Math.cos(h) * s, h, idx: ((k % N) + N) % N, prog: k, sp: 0, nit: 1, bc: 0, slip: 0, place: 0 });
    });
    return {
      init: () => ({ map: about(map), line: line.map((q) => q.map(R)), hw: HW, lanes, z }),
      step(dt) {
        if (g.t < 0.2) return;
        for (const p of g.P) {
          p.bc = Math.max(0, p.bc - dt); p.slip = Math.max(0, p.slip - dt); p.nit = Math.min(1, p.nit + dt * 0.14);
          let best = 1e9, bi = p.idx; for (let k = -15; k <= 25; k++) { const q = at(p.idx + k), d = Math.hypot(q[0] - p.x, q[1] - p.y); if (d < best) { best = d; bi = p.idx + k; } }
          p.prog += bi - p.idx; p.idx = ((bi % N) + N) % N;
          const mag = Math.min(1, Math.hypot(p.in.x, p.in.y)), off = best > HW + 8; p.boost = 0;
          if (mag > 0.2 && !p.slip) p.h += clamp(angDiff(p.h, Math.atan2(p.in.y, p.in.x)), -4.6 * dt, 4.6 * dt);
          let max = p.place ? 160 : 350 * pace - (p.i === leader() ? 12 : 0);
          if ((p.in.a || p.hit.a) && p.nit > 0.05 && mag > 0.2 && !p.place) { p.nit = Math.max(0, p.nit - dt * 0.75); max *= 1.5; p.boost = 1; }
          if (off) max *= 0.42; if (p.slip) p.h += dt * 9;
          p.sp += (mag * max - p.sp) * Math.min(1, dt * (mag * max < p.sp ? (off ? 6 : 2.2) : 2));
          const g2 = p.slip ? 1 : 7; p.vx += (Math.cos(p.h) * p.sp - p.vx) * Math.min(1, g2 * dt); p.vy += (Math.sin(p.h) * p.sp - p.vy) * Math.min(1, g2 * dt);
          p.x = clamp(p.x + p.vx * dt, 42, 1558); p.y = clamp(p.y + p.vy * dt, 42, 858);
          if (Math.hypot(at(p.idx)[0] - p.x, at(p.idx)[1] - p.y) > HW + (lanes > 2 ? 60 : 158)) { const q = at(p.idx), q2 = at(p.idx + 2); p.x = q[0]; p.y = q[1]; p.sp = 0; p.vx = p.vy = 0; p.h = Math.atan2(q2[1] - q[1], q2[0] - q[0]); }
          if (p.hit.b && !p.bc && !p.place) { p.bc = 5; blots.push({ x: p.x - Math.cos(p.h) * 80 * z, y: p.y - Math.sin(p.h) * 80 * z, t: 12, c: p.i }); g.fx('splat', p.x, p.y, p.i); }
          for (const b of blots) if (!p.slip && segDist(b.x, b.y, spine(p)) < 28 * z + p.r * 0.5 && b.t < 11.8) { p.slip = 0.8; b.t = 0; g.fx('slip', p.x, p.y, p.i); g.buzz(p, 200); }
          const lap = Math.floor(p.prog / N); if (lap > (p.lap ?? 0) && !p.place) { p.lap = lap; if (lap < LAPS) g.fx('lap', p.x, p.y, p.i); }
          if (!p.place && p.prog >= LAPS * N) { p.place = ++fin; g.fx('goal', p.x, p.y, p.i); if (fin === 1) endAt = g.t + 18; }
          p.score = p.place ? 1e6 - p.place : R(p.prog); p.label = p.place ? `${p.place}. hely` : `${clamp((p.lap ?? 0) + 1, 1, LAPS)}/${LAPS}. kör`;
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = g.P[i], b = g.P[j], c = bumpCaps(a, b); if (!c) continue; for (const [p, k] of [[a, -1], [b, 1]]) { const turn = ((c.x - p.x) * c.ny - (c.y - p.y) * c.nx) * k * c.v * 0.00001; p.h += clamp(turn, -0.12, 0.12); p.sp = Math.min(p.sp, Math.max(0, p.vx * Math.cos(p.h) + p.vy * Math.sin(p.h)) + 60); } if (c.v > 90) { g.fx('hit', c.x, c.y, i); g.buzz(a, 40); g.buzz(b, 40); } }
        for (const b of blots) b.t -= dt; blots = blots.filter((b) => b.t > 0);
        const hum = g.P.filter((p) => !p.bot);
        if (fin === n || g.t > endAt || (hum.length && hum.every((p) => p.place) && fin >= Math.min(3, n))) g.finish();
      },
      pl: (p) => ({ a: +p.h.toFixed(2), n: +p.nit.toFixed(2), bo: p.boost ? 1 : 0 }),
      snap: () => ({ bl: blots.map((b) => [R(b.x), R(b.y), b.c]) }),
      bot(p) {
        p.skill ??= [0.86, 0.86, 0.98][p.lv] + Math.random() * [0.1, 0.14, 0.02][p.lv]; if (lanes > 2 && Math.random() < 0.012) p.side = (Math.floor(Math.random() * lanes) - (lanes - 1) / 2) * LANE * z; // néha sávot vált
        const m = at(p.idx + 13), w = at(p.idx + 15), l = lanes > 2 ? p.side * 0.85 : 0, t = Math.atan2(w[1] - m[1], w[0] - m[0]), q = [m[0] - Math.sin(t) * l, m[1] + Math.cos(t) * l], k = at(p.idx + 30), a = Math.atan2(q[1] - p.y, q[0] - p.x);
        p.in.x = Math.cos(a) * p.skill; p.in.y = Math.sin(a) * p.skill;
        if (p.nit > 0.4 && Math.abs(angDiff(p.h, Math.atan2(k[1] - p.y, k[0] - p.x))) < 0.25) p.in.a = 1; if (Math.random() < 0.004) p.in.b = 1;
      },
    };
    function leader() { let b = 0; g.P.forEach((p, i) => { if (p.prog > g.P[b].prog) b = i; }); return b; }
  },
};
