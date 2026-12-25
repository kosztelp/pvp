import { stepPlat, angDiff, about, clamp, mapPicker, pick, nearest, R, luck } from '../lib.js';
/** Pályák. solid: torony, oldala fal; mv: mozgó platform [x-kitérés, y-kitérés, periódus mp, fázis, 1 = körpályán]. */
export const MAPS = [
  { id: 'ketto', name: 'Két torony', hint: 'Köztük kék fényű híd jár.', plats: [{ x: 230, y: 700, w: 430, solid: 1 }, { x: 940, y: 700, w: 430, solid: 1 }, { x: 700, y: 560, w: 200, mv: [190, 0, 7, 0] }, { x: 300, y: 500, w: 190 }, { x: 1110, y: 500, w: 190 }, { x: 690, y: 340, w: 220 }] },
  { id: 'egy', name: 'Nagy torony', hint: 'Egyetlen torony, két oldalt felvonó.', plats: [{ x: 510, y: 700, w: 580, solid: 1 }, { x: 230, y: 580, w: 200, mv: [0, 130, 6, 0] }, { x: 1170, y: 580, w: 200, mv: [0, 130, 6, 0.5] }, { x: 690, y: 500, w: 220 }, { x: 480, y: 330, w: 170 }, { x: 950, y: 330, w: 170 }] },
  { id: 'harom', name: 'Három torony', hint: 'Két szakadék is van, oda könnyű leverni valakit.', plats: [{ x: 220, y: 740, w: 310, solid: 1 }, { x: 645, y: 690, w: 310, solid: 1 }, { x: 1070, y: 740, w: 310, solid: 1 }, { x: 700, y: 350, w: 200, mv: [280, 0, 9, 0.25] }, { x: 430, y: 540, w: 180 }, { x: 990, y: 540, w: 180 }] },
  { id: 'lepcso', name: 'Lépcsők', hint: 'A tornyok egyre magasabbak. Fentről könnyebb lefelé ütni.', plats: [{ x: 120, y: 750, w: 380, solid: 1 }, { x: 610, y: 680, w: 380, solid: 1 }, { x: 1100, y: 610, w: 380, solid: 1 }, { x: 420, y: 520, w: 190 }, { x: 760, y: 380, w: 180, mv: [0, 80, 6, 0] }, { x: 960, y: 480, w: 170 }] },
  { id: 'szakadek', name: 'Szakadék', hint: 'Két messzi torony. Az átkelés a két liften megy.', plats: [{ x: 80, y: 700, w: 380, solid: 1 }, { x: 1140, y: 700, w: 380, solid: 1 }, { x: 530, y: 600, w: 190, mv: [0, 120, 6, 0] }, { x: 880, y: 600, w: 190, mv: [0, 120, 6, 0.5] }, { x: 690, y: 380, w: 220 }, { x: 180, y: 490, w: 170 }, { x: 1250, y: 490, w: 170 }] },
  { id: 'korhinta', name: 'Körhinta', hint: 'A torony körül négy gondola kering, ugorj fel rájuk.', plats: [{ x: 560, y: 720, w: 480, solid: 1 }, ...[0, 0.25, 0.5, 0.75].map((f) => ({ x: 710, y: 480, w: 180, mv: [440, 140, 14, f, 1] }))] },
  { id: 'tetok', name: 'Háztetők', hint: 'Négy keskeny tető, sok a rés. Itt gyors a vége.', plats: [{ x: 110, y: 740, w: 230, solid: 1 }, { x: 490, y: 670, w: 230, solid: 1 }, { x: 880, y: 670, w: 230, solid: 1 }, { x: 1260, y: 740, w: 230, solid: 1 }, { x: 700, y: 480, w: 200 }, { x: 290, y: 500, w: 170 }, { x: 1140, y: 500, w: 170 }] },
];
const nextMap = mapPicker(MAPS);
const MAX = 100, WALLS = 2;
/** Az ütés hatótávja és fél szöge; a megjelenítés is ezt rajzolja. */
export const REACH = 88, ARC = 0.75;
export default {
  id: 'brawl', name: 'Kiütés', cat: 'vs', kind: 'harc', bg: '#2a0f1c', time: 90,
  how: 'Minél sérültebb az ellenfél, annál messzebb repül az ütéstől. 100% a legtöbb. A falról el lehet rugaszkodni.',
  pad: { kind: 'stick', a: 'Ugrás', b: 'Ütés' },
  create(g) {
    const map = nextMap(g), plats = map.plats.map((q, i) => ({ ...q, i, x0: q.x, y0: q.y })), roofs = plats.filter((q) => q.solid), movers = plats.filter((q) => q.mv);
    const spawn = (p) => { const q = pick(roofs); p.used = p.wj = 0; p.ground = null; p.x = q.x + q.w * (0.2 + Math.random() * 0.6); p.y = 160; p.vx = p.vy = 0; p.dmg = 0; p.dead = 0; p.inv = 1.5; p.by = null; };
    g.P.forEach((p, i) => { const q = roofs[i % roofs.length], row = Math.floor(i / roofs.length), rows = Math.ceil(g.P.length / roofs.length); p.r = 38; p.x = q.x + (q.w * (row + 0.5)) / rows; p.y = q.y - 50; p.wj = p.wall = 0; p.dmg = 0; p.cd = p.inv = p.dead = p.atk = 0; p.face = p.x > 800 ? -1 : 1; });
    return {
      init: () => ({ map: about(map), plats: plats.map(({ x, y, w, solid, mv }) => ({ x, y, w, solid, mv: mv ? 1 : 0 })) }),
      step(dt) {
        for (const q of movers) { // a platform magával viszi, aki rajta áll
          const [ax, ay, T, f, c] = q.mv, u = (g.t / T + f) * Math.PI * 2, x = q.x0 + ax * Math.sin(u), y = q.y0 + ay * (c ? Math.cos(u) : Math.sin(u)); for (const p of g.P) if (p.ground === q) { p.x += x - q.x; p.y += y - q.y; } q.x = x; q.y = y;
        }
        for (const p of g.P) {
          p.cd = Math.max(0, p.cd - dt); p.inv = Math.max(0, p.inv - dt); p.atk = Math.max(0, p.atk - dt);
          if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) spawn(p); continue; }
          if (p.dive && p.ground) { p.dive = 0; }
          if (p.ground) p.wj = 0;
          if (p.wall && p.hit.a && !p.stun && p.wj < WALLS) { p.wj++; p.vy = -880; p.vx = p.wall * 380; p.hit.a = 0; p.ground = null; g.fx('jump', p.x - p.wall * p.r, p.y, p.i); } // elrugaszkodás a torony falától
          stepPlat(g, p, plats, dt); p.wall = 0;
          for (const q of roofs) if (p.y + p.r > q.y + 14 && p.x > q.x - p.r && p.x < q.x + q.w + p.r) { const s = p.x < q.x + q.w / 2 ? -1 : 1; p.x = s < 0 ? q.x - p.r : q.x + q.w + p.r; if (p.vx * s < 0) p.vx = 0; p.wall = s; if (p.in.x * s < -0.3 && p.vy > 260 && !p.stun) p.vy = 260; } // a falhoz simulva lassabban csúszik
          if (p.hit.b && !p.cd && !p.stun) {
            const up = p.in.y < -0.55, down = p.in.y > 0.55 && !p.ground;
            p.cd = 0.34; p.atk = 0.16; p.ad = up ? 1 : down ? 2 : 0; p.af = p.face;
            if (down) p.vy = 900; else if (!up) p.vx += p.face * 260;
            p.got = new Set(); g.fx('swing', p.x, p.y, p.i);
          }
          if (p.atk) {
            const up = p.ad === 1, down = p.ad === 2, dir = up ? -Math.PI / 2 : down ? Math.PI / 2 : p.af > 0 ? 0 : Math.PI;
            for (const e of g.P) {
              if (e === p || e.dead > 0 || e.inv || p.got.has(e)) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d > REACH + e.r) continue;
              const wide = Math.asin(Math.min(1, (e.r * 0.8) / Math.max(d, 1))); if (d > 24 && Math.abs(angDiff(dir, Math.atan2(e.y - p.y, e.x - p.x))) > ARC + wide) continue; p.got.add(e);
              e.dmg = Math.min(MAX, e.dmg + 9 + Math.floor(Math.random() * 5));
              const k = 330 + e.dmg * 9.5, sx = Math.sign(e.x - p.x) || p.face;
              e.vx = up ? sx * k * 0.3 : down ? sx * k * 0.55 : p.af * k; e.vy = up ? -k * 1.05 : down ? k * 0.4 : -k * 0.55; e.ground = null;
              e.stun = clamp(0.15 + e.dmg / 260, 0, 0.8); e.by = p; e.byT = g.t; g.fx('hit', e.x, e.y, p.i); g.buzz(e, 80);
            }
          }
          if (p.x < -90 || p.x > 1690 || p.y > 990 || p.y < -420) {
            p.dead = 1.3; g.fx('boom', clamp(p.x, 40, 1560), clamp(p.y, 40, 860), p.i); g.buzz(p, 300);
            if (p.by && g.t - p.byT < 6) p.by.score++; else p.score = Math.max(0, p.score - 1);
          }
        }
      },
      snap: () => ({ o: movers.map((q) => ({ i: q.i, x: +q.x.toFixed(1), y: +q.y.toFixed(1), w: q.w })) }),
      pl: (p) => ({ d: p.dead > 0 ? 1 : 0, v: p.inv ? 1 : 0, dm: R(p.dmg), af: p.af ?? 1, k: p.atk ? 1 + p.ad : 0, st: p.stun ? 1 : 0 }),
      bot(p) {
        const e = nearest(p, g.P.filter((q) => !(q.dead > 0))); p.in.x = p.in.y = 0;
        const over = (x) => plats.some((q) => x > q.x - 5 && x < q.x + q.w + 5 && q.y > p.y);
        if (!p.ground && !over(p.x + p.vx * 0.15)) { // a semmi fölött: vissza a legközelebbi szilárd pontra
          const far = (q) => Math.max(0, q.x + 30 - p.x, p.x - q.x - q.w + 30), q = [...plats].sort((a, b) => far(a) + Math.max(0, p.y - a.y - 150) * 2 - far(b) - Math.max(0, p.y - b.y - 150) * 2)[0];
          p.in.x = Math.sign(q.x + q.w / 2 - p.x); if ((p.vy > 100 || p.wall) && Math.random() < 0.3) p.in.a = 1; return;
        }
        if (!e) return;
        const dx = e.x - p.x, dy = e.y - p.y;
        if (Math.abs(dx) > 60) p.in.x = Math.sign(dx) * 0.8;
        else p.face = Math.sign(dx) || 1;
        if (dy < -90 && luck(p, 0.06)) p.in.a = 1;
        if (dy > 110 && p.ground && !p.ground.solid) p.in.y = 1;
        if (Math.hypot(dx, dy) < 125 && luck(p, 0.1)) { p.in.b = 1; if (dy < -50) p.in.y = -1; }
        const s = Math.sign(p.in.x), q = p.ground; if (q && s && (s > 0 ? q.x + q.w - p.x : p.x - q.x) < 70 && !over(p.x + s * 130)) { // a peremnél: átugrik, ha van hova, különben megáll
          if (plats.some((t) => t !== q && t.y > p.y - 170 && (s > 0 ? t.x - p.x > 0 && t.x - p.x < 380 : p.x - t.x - t.w > 0 && p.x - t.x - t.w < 380))) p.in.a = Math.random() < 0.4 ? 1 : 0; else p.in.x = 0;
        }
      },
    };
  },
};
