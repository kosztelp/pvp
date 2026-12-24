import { clamp, dist, pick, R, R1, shuffle, TAU } from '../lib.js';
import { MAPS, nextMap } from './rope-maps.js';
const SPEED = 400, JUMP = 930, GRIP = 5, SHORT = 95, HAUL = 110, BALL = 42, DROP = 3.8;
export default {
  id: 'rope', name: 'Lánc', cat: 'coop', kind: 'mászás', bg: '#241014', time: 0,
  how: 'Egy láncon lógtok. Told a kart felfelé, és lassan felhúzod a lejjebb lévő társad. A Fogás a talajon megtart, a levegőben megmarkolja a peremet vagy a gyűrűt.',
  pad: { kind: 'stick', a: 'Ugrás', b: 'Fogás' },
  create(g) {
    const map = MAPS.find((q) => q.id === g.map) ?? nextMap(g.P.some((p) => !p.bot)), GRAV = map.grav ?? 2300, JK = map.jump ?? 1; // g.map: kért pálya (tesztekhez)
    const n = g.P.length, LEN = R(clamp(760 / Math.max(1, n - 1), 190, 250) * (n > 5 ? map.long ?? 1 : map.len ?? 1)), plats = [], rings = [], pend = [], drops = [], cps = []; let y0 = 780;
    const add = (x, y, w, o = {}) => { const q = { i: plats.length, x: 800 + x - w / 2, y, w, ...o }; q.x0 = q.x; q.y0 = y; plats.push(q); return q; };
    cps.push(add(0, y0, 1100, { cp: 1 }));
    const rest = shuffle(map.parts.slice(1));
    for (const s of [map.parts[0], ...rest]) { const m = pick([1, -1]); for (const [x, u, w, o] of s.p) add(x * m, y0 - u, w, { ...o, ...(o?.cv && { cv: o.cv * m }), ...(o?.mv && { mv: [o.mv[0] * m, ...o.mv.slice(1)] }) }); for (const [x, u] of s.rings || []) rings.push({ x: 800 + x * m, y: y0 - u }); for (const [x, u, l, f] of s.pend || []) pend.push({ x: 800 + x * m, y: y0 - u, l, f, a: 0 }); for (const [x, u, l, f] of s.drop || []) drops.push({ x: 800 + x * m, y: y0 - u, l, f, d: 0, k: 0 }); y0 -= s.h; cps.push(add(0, y0, s === rest.at(-1) ? 760 : 620, { cp: 1 })); }
    const TOP = y0, movers = plats.filter((q) => q.mv), blinks = plats.filter((q) => q.bl), link = Array(n - 1).fill(LEN); let ink = 1200, cam = 0, wind = 0, lives = 3 + n, cp = 0;
    const put = (p, k, q) => { Object.assign(p, { x: q.x + q.w / 2 + (k - (n - 1) / 2) * Math.min(110, (q.w - 80) / n), y: q.y - 34, vx: 0, vy: 0, ground: q, on: q.i, grab: null, grip: GRIP, stun: 0, air: 0, jb: 0, gc: 0 }); };
    g.P.forEach((p, k) => { p.r = 34; p.inv = 0; put(p, k, cps[0]); });
    const firm = (p) => p.hold || p.grab || p.brace, lifts = (p, o) => !o.grab && !o.hold && o.y > p.y + (o.ground ? 50 : 10), // kit lehet felhúzni
      mates = (p) => [[p.i - 1, g.P[p.i - 1]], [p.i, g.P[p.i + 1]]].filter((q) => q[1]); // [láncszem, szomszéd]
    const jump = (p, v) => { p.vy = -v * JK; p.ground = p.grab = null; p.jb = 0; p.air = 1; g.fx('jump', p.x, p.y + p.r, p.i); };
    /** Mit ér el a kéz: gyűrű vagy a gerenda alja, széle. */
    const reach = (p) => rings.find((q) => dist(p, q) < 66) || plats.find((q) => !q.gone && !q.bo && p.x > q.x - 46 && p.x < q.x + q.w + 46 && p.y > q.y - 12 && p.y < q.y + 66);
    function move(p, dt) {
      p.stun = Math.max(0, p.stun - dt); p.inv = Math.max(0, p.inv - dt); p.gc = Math.max(0, p.gc - dt); p.kick = Math.max(0, (p.kick || 0) - dt); p.jb = p.hit.a ? 0.12 : Math.max(0, p.jb - dt); // a kicsit korai ugrás is számít
      if (Math.abs(p.in.x) > 0.2 && !p.stun) p.face = Math.sign(p.in.x);
      if (p.grab) {
        const q = p.grab; p.grip -= dt * (1 + mates(p).filter(([, m]) => !m.ground && !m.grab).length * 0.4); p.air = 0;
        if (!p.in.b || p.grip <= 0 || q.gone || p.stun) { if (p.grip <= 0) { p.gc = 0.6; g.buzz(p, 120); } p.grab = null; }
        else if (p.jb) { jump(p, 880); p.gc = 0.3; p.vx = p.in.x * SPEED * 0.8; if (q.w && (p.x < q.x + 30 || p.x > q.x + q.w - 30)) p.vx = (p.x < q.x + q.w / 2 ? 1 : -1) * 260; }
        else { if (q.w) { p.x = clamp(p.x + p.in.x * 150 * dt + (q.x - (q.px ?? q.x)), q.x - 20, q.x + q.w + 20); p.y = q.y + 40; } else { p.x = q.x; p.y = q.y + 38; } p.vx = p.vy = 0; p.hold = p.brace = 0; return; }
      }
      if (p.ground) p.grip = Math.min(GRIP, p.grip + dt * 4);
      p.hold = p.in.b && p.ground && !p.stun ? 1 : 0;
      p.brace = p.ground && !p.stun && p.in.y < -0.5 && Math.abs(p.in.x) < 0.6 && mates(p).some(([, m]) => lifts(p, m)) ? 1 : 0; // húzás közben megveti a lábát
      const ctl = p.stun || p.hold || p.brace ? 0 : p.in.x;
      if (p.ground || !p.taut) p.vx += (ctl * SPEED + (p.hold || p.brace ? 0 : wind * (p.ground ? 90 : 170)) - p.vx) * Math.min(1, (p.stun ? 1 : p.ground ? (p.ground.ic && !p.hold && !p.brace ? 3 : 14) : 7) * dt); else p.vx = (p.vx + (ctl * 1100 + wind * 260) * dt) * Math.exp(-0.35 * dt); // a láncon lógva hintázik
      if (p.ground?.cv && !p.hold && !p.brace) p.x += p.ground.cv * dt;
      p.air = p.ground ? 0 : p.air + dt;
      if (p.jb && !p.stun && !p.hold) { if (p.air < 0.1) jump(p, JUMP); else if (p.taut && !p.kick && mates(p).some(([, m]) => m.y < p.y - 40 && (firm(m) || m.ground))) { p.kick = 0.9; jump(p, 700); } } // lógva is el tud rúgni magát
      p.vy = Math.min(p.vy + GRAV * dt, 1200); const feet = p.y + p.r; p.x += p.vx * dt; p.y += p.vy * dt; p.ground = null;
      if (p.vy >= 0) for (const q of plats) { if (q.gone || p.x < q.x - 14 || p.x > q.x + q.w + 14 || feet > q.y + 4 || p.y + p.r < q.y || (p.in.y > 0.75 && !q.cp)) continue; p.y = q.y - p.r; if (q.bo) { p.on = q.i; jump(p, 1290); g.buzz(p, 60); } else { p.vy = 0; p.ground = q; p.on = q.i; } break; }
      if (!p.ground && p.in.b && !p.gc && p.grip > 0.4 && p.vy > -350 && !p.stun) { const q = reach(p); if (q) { p.grab = q; if (q.w) p.on = Math.max(0, q.i - 1); p.vx = p.vy = 0; g.fx('tick', p.x, p.y - 20); g.buzz(p, 25); } }
      if (p.x < 34) { p.x = 34; p.vx = 0; } if (p.x > 1566) { p.x = 1566; p.vx = 0; }
    }
    const weight = (p) => (firm(p) ? 0 : p.ground ? 0.3 : 1);
    function chain(dt) {
      for (const p of g.P) p.pull = 0;
      for (let k = 0; k < n - 1; k++) { // húzás: aki áll vagy fog, és felfelé tolja a kart, lassan felhúzza a lejjebb lévő szomszédját; mászás: aki lóg, és felfelé tolja
        const a = g.P[k], b = g.P[k + 1], pull = (p, o) => (p.in.y < -0.5 && firm(p) && lifts(p, o) ? HAUL : 0), climb = (p, o) => p.in.y < -0.5 && p.taut && !p.ground && !p.grab && o.y < p.y - 30 && (firm(o) || o.ground);
        const lo = a.y > b.y ? a : b, hi = lo === a ? b : a, d = dist(a, b), h = pull(hi, lo), v = h + (climb(lo, hi) ? HAUL : 0); if (h) hi.pull = 1;
        if (v) { link[k] = Math.max(SHORT, Math.min(link[k], d) - v * dt); if (link[k] <= SHORT + 2 && d < SHORT + 14) { jump(lo, 760); link[k] = LEN; lo.kick = 0.4; } } else if (!firm(hi) || lo.ground || lo.grab) link[k] = Math.min(LEN, link[k] + 300 * dt); // amit behúzott, azt meg is tartja, amíg fog
      }
      for (const p of g.P) p.taut = 0;
      for (let it = 0; it < 6; it++) for (let k = 0; k < n - 1; k++) {
        const a = g.P[k], b = g.P[k + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d > link[k] * 0.97) a.taut = b.taut = 1; if (d <= link[k]) continue;
        const nx = dx / d, ny = dy / d, ma = weight(a), mb = weight(b), m = ma + mb; if (!m) continue; const s = (d - link[k]) * 0.7; a.x += (nx * s * ma) / m; a.y += (ny * s * ma) / m; b.x -= (nx * s * mb) / m; b.y -= (ny * s * mb) / m;
        const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v > 0) { a.vx += (nx * v * ma) / m; a.vy += (ny * v * ma) / m; b.vx -= (nx * v * mb) / m; b.vy -= (ny * v * mb) / m; }
      }
      for (const p of g.P) if (p.ground && p.y + p.r > p.ground.y && p.y + p.r < p.ground.y + 12) p.y = p.ground.y - p.r; // a lánc nem húzza bele a talajba
    }
    return {
      init: () => ({ map: { id: map.id, name: map.name, hint: map.hint }, drops: drops.map(({ x, y }) => [x, y]), plats: plats.map(({ i, x, y, w, br, mv, cv, bo, ic, bl, cp: c }) => ({ i, x, y, w, br, mv: mv ? 1 : 0, cv, bo, ic, bl: bl ? 1 : 0, cp: c })), rings, pend: pend.map(({ x, y, l }) => [x, y, l]), top: TOP, len: LEN }),
      step(dt) {
        for (const q of movers) { const [ax, ay, T, f, c] = q.mv, u = (g.t / T + f) * TAU, x = q.x0 + ax * Math.sin(u), y = q.y0 + ay * (c ? Math.cos(u) : Math.sin(u)); q.px = q.x; for (const p of g.P) if (p.ground === q) { p.x += x - q.x; p.y += y - q.y; } q.x = x; q.y = y; }
        for (const q of blinks) { const c = (g.t / q.bl[0] + q.bl[1]) % 1, gone = c > 0.68; q.sh = !gone && (0.68 - c) * q.bl[0] < 0.9; if (gone && !q.gone) for (const p of g.P) if (p.ground === q) p.ground = null; q.gone = gone; }
        if (map.wind) { const c = g.t % 6, on = g.t < 4 ? 0 : clamp(Math.min(c - 1.5, 5 - c) * 2.5, 0, 1); wind = on * (Math.floor(g.t / 6) % 2 ? 1 : -1); } // 3,5 mp lökés, 2,5 mp szünet, váltakozó irány
        for (const p of g.P) { move(p, dt); if (p.ground?.br && !p.ground.at) { p.ground.at = g.t + 1.5; g.fx('tick', p.x, p.y + 30); } }
        for (const q of plats) if (q.at) { if (!q.gone && g.t > q.at) { q.gone = 1; for (const p of g.P) if (p.ground === q) p.ground = null; g.fx('break', q.x + q.w / 2, q.y); } else if (q.gone && g.t > q.at + 2.5) { q.gone = 0; q.at = 0; } }
        for (const w of pend) { w.a = Math.sin((g.t / 3.4 + w.f) * TAU) * 1.15; const b = { x: w.x + Math.sin(w.a) * w.l, y: w.y + Math.cos(w.a) * w.l }; for (const p of g.P) if (!p.inv && !p.hold && dist(p, b) < BALL + p.r - 4) { p.inv = 0.8; p.stun = 0.35; p.grab = p.ground = null; p.vx = (Math.sign(Math.cos((g.t / 3.4 + w.f) * TAU)) || 1) * 620; p.vy = -380; g.fx('hit', p.x, p.y, p.i); g.buzz(p, 150); } } // aki a talajon fog, azt nem löki el
        for (const q of drops) { const c = (((g.t / DROP + q.f) % 1) + 1) % 1 * DROP, was = q.d; q.k = c < 1.6 ? 0 : c < 2.6 ? 1 : 2; q.d = q.k === 2 ? 900 * (c - 2.6) ** 2 : 0; if (q.d > q.l) { if (was && was <= q.l && q.y > cam - 50 && q.y < cam + 900) g.fx('break', q.x, q.y + q.l); q.k = 3; } if (q.k === 2) for (const p of g.P) if (!p.inv && Math.abs(p.x - q.x) < p.r + 8 && Math.abs(p.y - (q.y + q.d + 30)) < p.r + 26) { p.inv = 1; p.stun = 0.5; p.grab = null; p.vx = (Math.sign(p.x - q.x) || 1) * 260; p.vy = Math.min(p.vy, 0); g.fx('hit', p.x, p.y, p.i); g.buzz(p, 150); } }
        chain(dt);
        for (const p of g.P) if (p.ground?.cp) { const k = cps.indexOf(p.ground); if (k > cp) { cp = k; if (k < cps.length - 1) g.fx('point', p.x, p.y - 40, p.i); ink = Math.max(ink, cps[k].y + 700); } }
        const hi = Math.min(...g.P.map((p) => p.y)), avg = g.P.reduce((s, p) => s + p.y, 0) / n;
        cam += (Math.min(0, (hi + avg) / 2 - 500) - cam) * Math.min(1, 3 * dt);
        if (g.t > 5) ink -= (30 + Math.min(16, g.t * 0.1)) * dt; ink = Math.min(ink, cam + 1500);
        const lost = (p) => p.y > ink || p.y > cam + 1150;
        for (const p of g.P) if (lost(p)) {
          g.fx('splash', p.x, clamp(p.y, cam, cam + 880), p.i); g.buzz(p, 300); if (--lives < 0) return g.finish(false, `${R((780 - avg) / 10)} méter magasan ért utol titeket a mélység.`);
          const ok = g.P.filter((q) => q !== p && !lost(q) && (q.ground || q.grab) && q.y < ink - 120).sort((a, b) => Math.abs(a.i - p.i) - Math.abs(b.i - p.i))[0];
          if (ok) { p.x = ok.x; p.y = ok.y - 60; p.vx = 0; p.vy = -300; p.ground = p.grab = null; p.stun = 0; p.grip = GRIP; p.inv = 1.5; ink += 60; }
          else { ink = Math.max(ink, cps[cp].y + 700); g.P.forEach((q, k) => { put(q, k, cps[cp]); q.inv = 1.5; }); link.fill(LEN); break; } // mindenki lezuhant: vissza az utolsó pihenőre
        }
        g.P.forEach((p) => { p.score = Math.max(p.score, R((780 - p.y) / 10)); p.label = `${p.score} m`; });
        const done = g.P.filter((p) => p.ground && p.ground.y === TOP).length; if (done === n || (done && n > 2 && done >= n - 1)) { g.fx('goal', 800, TOP - 200); g.finish(true, `Feljutottatok ${R(g.t)} másodperc alatt, ${lives} élettel. Pálya: ${map.name}.`); }
      },
      pl: (p) => ({ v: p.inv ? 1 : 0, h: p.hold ? 1 : p.grab ? 2 : 0, u: p.pull ? 1 : 0, e: R(p.grip * 20) }),
      snap: () => ({ cam: R1(cam), ink: R1(ink), gone: plats.filter((q) => q.gone).map((q) => q.i), shake: plats.filter((q) => (q.at || q.sh) && !q.gone).map((q) => q.i), mv: movers.map((q) => ({ i: q.i, x: R1(q.x), y: R1(q.y) })), pa: pend.map((w) => +w.a.toFixed(3)), ln: link.map(R), wi: map.wind ? +wind.toFixed(2) : undefined, dr: drops.length ? drops.map((q) => [R(q.d), q.k]) : undefined, cp, hud: `${Math.max(0, lives)} élet` }),
      bot(p) {
        p.in.x = p.in.y = 0; const near = mates(p).map((q) => q[1]), hang = near.find((m) => !m.ground && !m.grab && m.y > p.y + 60 && m.taut), lag = near.some((m) => m.on < p.on - 1 || (m.on < p.on && dist(m, p) > LEN * 0.9));
        const up = p.ground || p.grab ? 0 : Math.max(0, ...near.filter((m) => m.ground && m.y < p.y + 140).map((m) => m.on)); // akit már magasabbra rántott a lánc, az a társához megy, nem vissza
        const t = plats[Math.min(plats.length - 1, Math.max(p.on + 1, up))], tx = clamp(p.x, t.x + 30, t.x + t.w - 30), dx = tx - p.x, q = p.ground;
        if (p.grab) { p.in.b = 1; if (hang && p.grip > 1.5) { p.in.y = -1; return; } p.in.x = Math.sign(dx); if (Math.random() < 0.25) p.in.a = 1; return; }
        if (q) {
          const w = pend.find((v) => Math.abs(v.x - p.x) < 250 && q.y > v.y && q.y < v.y + 330); if (w && Math.abs(w.x + Math.sin(w.a) * w.l - p.x) < 150 && Math.random() < 0.9) { p.in.b = 1; return; }
          if (hang) { p.in.b = 1; p.in.y = -1; return; }
          if (lag && !(q.br && q.at)) { const c = clamp(p.x, q.x + 30, q.x + q.w - 30); if (Math.abs(c - p.x) > 8) p.in.x = Math.sign(c - p.x); else p.in.b = near.some((m) => !m.ground) || q.cv ? 1 : 0; return; }
          if (t === q || t.gone) return; const s = Math.sign(dx), edge = s > 0 ? q.x + q.w - p.x : p.x - q.x, gap = Math.abs(dx) - Math.max(0, edge);
          if ((t.mv || q.mv) && (q.y - t.y > (165 * 2300 * JK * JK) / GRAV || gap > 190)) { if (edge > 40) p.in.x = s * 0.6; else if (q.cv) p.in.x = -s * 0.3; return; }
          if (dx) p.in.x = s; if (edge < 34 || !dx || Math.abs(dx) < 120) p.in.a = Math.random() < 0.6 ? 1 : 0; return;
        }
        if (p.taut && near.some((m) => m.y < p.y - 60 && (firm(m) || m.ground))) { p.in.y = -1; if (Math.random() < 0.1) p.in.a = 1; } // lóg: mászik felfelé
        if (Math.abs(dx) > 6) p.in.x = Math.sign(dx);
        if (p.vy > 0 && p.y > t.y - 20 && p.y < t.y + 90) p.in.b = 1; else if (p.vy > 100 && reach(p)) p.in.b = 1;
      },
    };
  },
};
