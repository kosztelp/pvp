import { stepPlat, clamp, rand, R } from '../lib.js';
const LEN = 250, TOP = -5200;
export default {
  id: 'rope', name: 'Kötélparti', cat: 'coop', kind: 'közös mászás', bg: '#8fd3ff', time: 0,
  how: 'Össze vagytok kötve! Másszatok fel a zászlóig, mielőtt elér a tinta. A kapaszkodó megtartja a többieket.',
  pad: { kind: 'stick', a: 'Ugrás', b: 'Kapaszkodj' },
  create(g) {
    const n = g.P.length, plats = [{ i: 0, x: 200, y: 780, w: 1200, solid: 1 }]; let ink = 1150, cam = 0, lives = 4 + n * 2;
    let x = 800, i = 1; for (let y = 640; y > TOP + 150; y -= 135) { const hard = (640 - y) / 5700, w = rand(230, 330) - hard * 90; x = clamp(x + rand(170, 330) * (Math.random() < 0.5 ? -1 : 1), 180, 1420); if (x <= 180 || x >= 1420) x = 800 + rand(-250, 250); plats.push({ i: i++, x: R(x - w / 2), y, w: R(w), br: hard > 0.25 && Math.random() < 0.25 ? 1 : 0 }); if (Math.random() < 0.35) { const x2 = x > 800 ? x - 520 : x + 520; plats.push({ i: i++, x: R(x2 - 90), y: y - 50, w: 180 }); } }
    plats.push({ i: i++, x: 450, y: TOP, w: 700, solid: 1 });
    g.P.forEach((p, k) => { p.r = 34; p.x = 800 + (k - (n - 1) / 2) * 130; p.y = 740; p.inv = 0; });
    return {
      init: () => ({ plats, top: TOP, len: LEN }),
      step(dt) {
        for (const p of g.P) {
          p.inv = Math.max(0, p.inv - dt); p.hold = p.in.b && p.ground ? 1 : 0;
          if (p.hold) { p.vx = 0; p.hit.a = 0; const sx = p.in.x; p.in.x = 0; stepPlat(g, p, plats, dt); p.in.x = sx; } else stepPlat(g, p, plats, dt, { speed: 400, jump: 930 });
          p.x = clamp(p.x, 34, 1566);
          if (p.ground?.br && !p.ground.at) { p.ground.at = g.t + 1.4; g.fx('tick', p.x, p.y + 30); }
        }
        for (const q of plats) if (q.at) { if (!q.gone && g.t > q.at) { q.gone = 1; g.fx('break', q.x + q.w / 2, q.y); } else if (q.gone && g.t > q.at + 2.5) { q.gone = 0; q.at = 0; } }
        for (let it = 0; it < 3; it++) for (let k = 0; k + 1 < n; k++) {
          const a = g.P[k], b = g.P[k + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d <= LEN) continue;
          const nx = dx / d, ny = dy / d, ma = a.hold ? 0 : a.ground ? 0.35 : 1, mb = b.hold ? 0 : b.ground ? 0.35 : 1, m = ma + mb || 1, s = (d - LEN) * 0.5; a.x += (nx * s * ma) / m; a.y += (ny * s * ma) / m; b.x -= (nx * s * mb) / m; b.y -= (ny * s * mb) / m;
          const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v > 0) { a.vx += (nx * v * ma) / m; a.vy += (ny * v * ma) / m; b.vx -= (nx * v * mb) / m; b.vy -= (ny * v * mb) / m; }
        }
        const hi = Math.min(...g.P.map((p) => p.y)), avg = g.P.reduce((s, p) => s + p.y, 0) / n;
        cam += (Math.min(0, (hi + avg) / 2 - 520) - cam) * Math.min(1, 3 * dt);
        if (g.t > 4) ink -= ((44 + g.t * 0.15) / (0.92 + n * 0.08)) * dt; ink = Math.min(ink, cam + 1500);
        for (const p of g.P) if (p.y > ink || p.y > cam + 1150) {
          g.fx('splash', p.x, clamp(p.y, cam, cam + 880), p.i); g.buzz(p, 300); if (--lives < 0) return g.finish(false, `${R(-avg / 10 + 78)} méter magasan nyelt el titeket a tinta.`);
          const ok = g.P.filter((q) => q !== p && q.y < ink - 150).sort((a, b) => a.y - b.y)[0], low = plats.filter((q) => !q.gone && q.y < Math.min(ink - 260, cam + 700)).sort((a, b) => b.y - a.y)[0];
          if (ok) { p.x = ok.x; p.y = ok.y - 70; } else { p.x = low.x + low.w / 2; p.y = low.y - 60; } p.vx = 0; p.vy = -300; p.stun = 0; p.inv = 1.5; ink += 220;
        }
        g.P.forEach((p) => { p.score = Math.max(p.score, R((780 - p.y) / 10)); p.label = `${p.score} m`; });
        const done = g.P.filter((p) => p.ground && p.ground.y === TOP).length; if (done === n || (done && n > 1 && done >= n - 1 && avg < TOP + 200)) { g.fx('goal', 800, cam + 200); g.finish(true, `Feljutottatok ${R(g.t)} másodperc alatt, ${lives} élettel.`); }
      },
      pl: (p) => ({ v: p.inv ? 1 : 0, h: p.hold }), snap: () => ({ cam: R(cam), ink: R(ink), gone: plats.filter((q) => q.gone).map((q) => q.i), hud: `${Math.max(0, lives)} élet` }),
      bot(p) {
        const low = Math.max(...g.P.map((q) => q.y)); p.in.x = p.in.y = 0;
        if (p.ground) {
          if (p.y < low - 190 && p.y < ink - 350) { p.in.b = 1; return; }
          const t = plats.filter((q) => !q.gone && q.y < p.ground.y - 20 && q.y > p.ground.y - 200).sort((a, b) => Math.abs(a.x + a.w / 2 - p.x) - Math.abs(b.x + b.w / 2 - p.x))[0]; if (!t) return; p.tg = t;
          if (Math.random() < 0.12) p.in.a = 1; const c = t.x + t.w / 2; if (Math.abs(c - p.x) > 30) p.in.x = Math.sign(c - p.x) * (p.x > p.ground.x + 20 && p.x < p.ground.x + p.ground.w - 20 ? 0.7 : 0); if (!p.in.x && Math.abs(c - p.x) > 30) p.in.a = 1;
        } else if (p.tg) { const c = p.tg.x + p.tg.w / 2; if (Math.abs(c - p.x) > 20) p.in.x = Math.sign(c - p.x); if (p.vy > -50 && p.y + 34 > p.tg.y - 10 && p.used < 2) p.in.a = 1; }
      },
    };
  },
};
