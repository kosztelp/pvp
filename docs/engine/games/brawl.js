import { stepPlat, angDiff, clamp, pick, nearest, R } from '../lib.js';
const PLATS = [{ x: 300, y: 690, w: 1000, solid: 1 }, { x: 380, y: 520, w: 240 }, { x: 980, y: 520, w: 240 }, { x: 670, y: 370, w: 260 }];
/** Az ütés hatótávja és fél szöge; a megjelenítés is ezt rajzolja. */
export const REACH = 88, ARC = 0.75;
export default {
  id: 'brawl', name: 'Kiütés', cat: 'vs', kind: 'harc', bg: '#2a0f1c', time: 90,
  how: 'Minél sérültebb az ellenfél, annál messzebb repül az ütéstől. Üsd le a tetőről.',
  pad: { kind: 'stick', a: 'Ugrás', b: 'Ütés' },
  create(g) {
    const spawn = (p) => { const q = pick(PLATS); p.x = q.x + q.w * (0.2 + Math.random() * 0.6); p.y = 160; p.vx = p.vy = 0; p.dmg = 0; p.dead = 0; p.inv = 1.5; p.by = null; };
    g.P.forEach((p, i) => { p.r = 38; p.x = 360 + (880 * (i + 0.5)) / g.P.length; p.y = 640; p.dmg = 0; p.cd = p.inv = p.dead = p.atk = 0; p.face = p.x > 800 ? -1 : 1; });
    return {
      init: () => ({ plats: PLATS }),
      step(dt) {
        for (const p of g.P) {
          p.cd = Math.max(0, p.cd - dt); p.inv = Math.max(0, p.inv - dt); p.atk = Math.max(0, p.atk - dt);
          if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) spawn(p); continue; }
          if (p.dive && p.ground) { p.dive = 0; }
          stepPlat(g, p, PLATS, dt);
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
              e.dmg = Math.min(300, e.dmg + 9 + Math.floor(Math.random() * 5));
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
      pl: (p) => ({ d: p.dead > 0 ? 1 : 0, v: p.inv ? 1 : 0, dm: R(p.dmg), af: p.af ?? 1, k: p.atk ? 1 + p.ad : 0, st: p.stun ? 1 : 0 }),
      bot(p) {
        const e = nearest(p, g.P.filter((q) => !(q.dead > 0))); p.in.x = p.in.y = 0;
        if (p.x < 330 || p.x > 1270) { p.in.x = p.x < 800 ? 1 : -1; if (p.vy > 100) p.in.a = Math.random() < 0.3 ? 1 : 0; return; }
        if (!e) return;
        const dx = e.x - p.x, dy = e.y - p.y;
        if (Math.abs(dx) > 60) p.in.x = Math.sign(dx) * 0.8;
        else p.face = Math.sign(dx) || 1;
        if (dy < -90 && Math.random() < 0.06) p.in.a = 1;
        if (dy > 110 && p.ground && !p.ground.solid) p.in.y = 1;
        if (Math.hypot(dx, dy) < 125 && Math.random() < 0.1) { p.in.b = 1; if (dy < -50) p.in.y = -1; }
      },
    };
  },
};
