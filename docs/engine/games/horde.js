import { about, mapPicker, pick, moveTop, keepIn, bump, unit, rand, nearest, dist, steer, lockOn, leadAt, segDist, TAU, R, R1, luck } from '../lib.js';
const K = { s: { hp: 2, r: 28, v: 112 }, f: { hp: 1, r: 22, v: 205 }, t: { hp: 11, r: 50, v: 70 }, b: { hp: 85, r: 95, v: 42 } };
const WAVES = 5;
/** posts: oszlop [x, y, sugár], a lövést is megfogja; side: honnan jönnek (0 bal, 1 jobb, 2 fent, 3 lent). */
export const MAPS = [
  { id: 'nyilt', name: 'Nyílt tér', hint: 'Minden oldalról jönnek, semmi sem takar.', posts: [] },
  { id: 'oszlopok', name: 'Négy oszlop', hint: 'Az oszlopok a lövést is megfogják. Állj ki mögülük.', posts: [[470, 240, 58], [1130, 240, 58], [470, 660, 58], [1130, 660, 58]] },
  { id: 'korgyuru', name: 'Kőgyűrű', hint: 'A magot kőgyűrű veszi körül, csak a réseken férnek be.', posts: Array.from({ length: 6 }, (_, i) => [Math.round(800 + Math.cos((i / 6) * TAU) * 320), Math.round(450 + Math.sin((i / 6) * TAU) * 320), 44]) },
  { id: 'szoros', name: 'Szoros', hint: 'Csak balról és jobbról jönnek, de onnan sokan. Osszátok el magatokat.', posts: [[560, 150, 50], [800, 130, 50], [1040, 150, 50], [560, 750, 50], [800, 770, 50], [1040, 750, 50]], side: [0, 1] },
  { id: 'hatorszag', name: 'Hátország', hint: 'Fentről és lentről jönnek. Oldalt lehet lélegzethez jutni.', posts: [[380, 330, 50], [380, 570, 50], [1220, 330, 50], [1220, 570, 50]], side: [2, 3] },
];
const nextMap = mapPicker(MAPS);
export default {
  id: 'horde', name: 'Ostrom', cat: 'coop', kind: 'túlélés', bg: '#1b1326', time: 0,
  how: `Védjétek meg a magot ${WAVES} hullámon át! Állj az elesett társad mellé, és feléled. Lövéskor magától céloz arra, amerre húzod.`,
  pad: { kind: 'stick', a: 'Lövés', b: 'Vetődés' },
  create(g) {
    const n = g.P.length, map = nextMap(g), posts = map.posts, side = map.side ?? [0, 1, 2, 3], heart = { x: 800, y: 450, r: 60, hp: 15 }; let wave = 0, queue = [], es = [], bs = [], id = 1, wait = 1.5, sp = 0, kills = 0;
    g.P.forEach((p, i) => { Object.assign(p, { r: 36, x: 800 + Math.cos((i / n) * TAU) * 190, y: 450 + Math.sin((i / n) * TAU) * 190, hp: 4, down: 0, rev: 0, cd: 0, dc: 0, inv: 0 }); });
    const next = () => { wave++; const k = Math.round((5 + wave * 3.5) * (0.6 + 0.72 * n)); queue = Array.from({ length: k }, () => { const r = Math.random(); return wave > 2 && r < 0.12 ? 't' : wave > 1 && r < 0.42 ? 'f' : 's'; }); if (wave === WAVES) queue.splice(Math.floor(k / 3), 0, 'b'); g.fx('alarm', 800, 450); };
    const spawn = (k) => { const s = pick(side), d = K[k]; es.push({ i: id++, k, r: d.r, hp: k === 'b' ? d.hp * (0.5 + 0.5 * n) : d.hp, x: s === 0 ? -60 : s === 1 ? 1660 : rand(1600), y: s === 2 ? -60 : s === 3 ? 960 : rand(900), vx: 0, vy: 0, hit: 0 }); };
    const up = () => g.P.filter((p) => !p.down);
    const block = (o, e) => { for (const [x, y, r] of posts) bump(o, { x, y, vx: 0, vy: 0, r }, e, 1, 1e6); };
    return {
      init: () => ({ map: about(map), posts }),
      step(dt) {
        if (!queue.length && !es.length) { if (wave >= WAVES) return g.finish(true, `Megvédtétek a magot, ${kills} támadó esett el.`); if ((wait -= dt) <= 0) { next(); wait = 3; g.P.forEach((p) => { p.hp = Math.min(4, p.hp + 2); if (p.down) { p.down = 0; p.inv = 2; } }); } }
        if (queue.length && (sp -= dt) <= 0) { spawn(queue.pop()); sp = Math.max(0.09, (0.95 - wave * 0.08) / (0.75 + 0.42 * n)); }
        for (const p of g.P) {
          for (const k of ['cd', 'dc', 'inv']) p[k] = Math.max(0, p[k] - dt);
          if (p.down) { const h = up().some((q) => dist(p, q) < 105); p.rev = h ? p.rev + dt / 2 : n === 1 ? p.rev + dt / 5 : Math.max(0, p.rev - dt / 4); if (p.rev >= 1) { p.down = 0; p.hp = 3; p.inv = 2; g.fx('pick', p.x, p.y, p.i); } continue; }
          moveTop(p, dt, { acc: 2500, drag: 6.5 });
          if (p.hit.b && !p.dc) { const [x, y] = unit(p.in.x, p.in.y, Math.cos(p.dir), Math.sin(p.dir)); p.vx += x * 950; p.vy += y * 950; p.dc = 1.2; p.inv = Math.max(p.inv, 0.3); g.fx('dash', p.x, p.y, p.i); }
          keepIn(p); block(p, 0.1); bump(p, heart, 0.1, 1, 1e6); heart.x = 800; heart.y = 450; heart.vx = heart.vy = 0;
          if (p.in.a || p.hit.a) { const t = lockOn(p, es.filter((e) => e.x > -20 && e.x < 1620 && e.y > -20 && e.y < 920 && !posts.some(([x, y, r]) => segDist(x, y, [p.x, p.y, e.x, e.y]) < r + 8)), { extra: (e) => (dist(e, heart) < 260 ? -150 : 0) }); if (t) p.dir = leadAt(p, t, 1000); } // magától céloz: aki közel van, és amerre húzzák
          if ((p.in.a || p.hit.a) && !p.cd) { const a = p.dir; bs.push({ i: id++, o: p, x: p.x + Math.cos(a) * 40, y: p.y + Math.sin(a) * 40, vx: Math.cos(a) * 1000, vy: Math.sin(a) * 1000, r: 12, life: 1.1 }); p.cd = 0.2; g.fx('shot', p.x, p.y, p.i); }
        }
        for (const e of es) {
          const d = K[e.k], prey = nearest(e, up()), t = prey && (e.k === 'f' || dist(e, prey) < 230) ? prey : heart, [u, v] = unit(t.x - e.x, t.y - e.y); let x = u, y = v;
          for (const [a, b, r] of posts) { const dx = a - e.x, dy = b - e.y, l = Math.hypot(dx, dy); if (l > e.r + r + 70 || (dx * u + dy * v) / l < 0.35 || l > dist(e, t)) continue; const nx = dx / l, ny = dy / l, s = -ny * u + nx * v < 0 ? -1 : 1; x = u * 0.35 - ny * s; y = v * 0.35 + nx * s; [x, y] = unit(x, y); break; } // az oszlopot megkerüli
          e.vx += (x * d.v - e.vx) * Math.min(1, 5 * dt); e.vy += (y * d.v - e.vy) * Math.min(1, 5 * dt); e.x += e.vx * dt; e.y += e.vy * dt; e.hit = Math.max(0, e.hit - dt);
          if (e.k === 'b' && Math.random() < dt * 0.4) { es.push({ ...e, i: id++, k: 'f', r: 22, hp: 1, x: e.x + 40, hit: 0 }); }
          if (dist(e, heart) < e.r + heart.r) { if (e.k === 'b') { heart.hp -= dt * 0.7; } else { e.hp = 0; heart.hp--; g.fx('boom', e.x, e.y); } if (heart.hp <= 0) return g.finish(false, `A ${wave}. hullámban kioltották a magot.`); }
          for (const p of up()) if (!p.inv && dist(p, e) < p.r * 0.9 + e.r * 0.85) { p.hp--; p.inv = 0.9; const [a, b] = unit(p.x - e.x, p.y - e.y); p.vx += a * 800; p.vy += b * 800; g.fx('hit', p.x, p.y, p.i); g.buzz(p, 150); if (p.hp <= 0) { p.down = 1; p.rev = 0; g.fx('boom', p.x, p.y, p.i); } }
        }
        for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) bump(es[i], es[j], 0, es[i].r, es[j].r);
        for (const e of es) block(e, 0);
        for (const b of bs) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (posts.some(([x, y, r]) => Math.hypot(b.x - x, b.y - y) < r + b.r * 0.6)) { b.life = 0; g.fx('tick', b.x, b.y); continue; } for (const e of es) if (e.hp > 0 && dist(b, e) < b.r + e.r) { b.life = 0; e.hp--; e.hit = 0.1; if (e.k !== 'b') { e.vx += b.vx * 0.22; e.vy += b.vy * 0.22; } if (e.hp <= 0) { b.o.score++; kills++; g.fx('break', e.x, e.y, b.o.i); } else g.fx('tick', e.x, e.y); break; } }
        bs = bs.filter((b) => b.life > 0); es = es.filter((e) => e.hp > 0);
        if (!up().length && n > 1) g.finish(false, `A ${wave}. hullámban mindenki elesett.`);
      },
      pl: (p) => ({ a: +p.dir.toFixed(2), v: p.inv ? 1 : 0, hp: p.hp, dn: p.down ? 1 : 0, rv: +p.rev.toFixed(2) }),
      snap: () => ({ o: bs.map((b) => ({ i: b.i, x: R1(b.x), y: R1(b.y), r: b.r, c: b.o.i })), e: es.map((e) => ({ i: e.i, x: R1(e.x), y: R1(e.y), r: e.r, k: e.k, h: e.hit ? 1 : 0 })), hh: Math.ceil(heart.hp), hud: wave ? `${wave}/${WAVES}. hullám` : 'Készüljetek' }),
      bot(p) {
        const dn = nearest(p, g.P.filter((q) => q.down)); const e = [...es].sort((a, b) => dist(a, heart) + dist(a, p) - dist(b, heart) - dist(b, p))[0];
        if (dn && dist(p, dn) > 70 && !(e && dist(p, e) < 160)) { steer(p, dn.x, dn.y, 0.9); return; }
        if (dn && dist(p, dn) <= 90) { if (e) steer(p, e.x, e.y, 0.3); else p.in.x = p.in.y = 0; p.in.a = e ? 1 : 0; return; }
        if (!e) { if (dist(p, heart) > 220) steer(p, 800, 450, 0.7); else p.in.x = p.in.y = 0; return; }
        const d = dist(p, e); if (d < 170) steer(p, 2 * p.x - e.x, 2 * p.y - e.y); else steer(p, e.x, e.y, d > 420 ? 0.9 : 0.3); if (d < 170 && Math.random() < 0.3) p.dir = Math.atan2(e.y - p.y, e.x - p.x);
        if (luck(p, 0.35)) p.in.a = 1;
      },
    };
  },
};
