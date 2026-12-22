import { moveTop, keepIn, bump, unit, rand, nearest, dist, steer, angDiff, TAU, R } from '../lib.js';
const K = { s: { hp: 2, r: 28, v: 95 }, f: { hp: 1, r: 22, v: 185 }, t: { hp: 9, r: 50, v: 60 }, b: { hp: 55, r: 95, v: 37 } };
const WAVES = 5;
export default {
  id: 'horde', name: 'Radírinvázió', cat: 'coop', kind: 'közös túlélés', bg: '#0f8f8a', time: 0,
  how: `Védjétek meg a szívet ${WAVES} hullámon át! Az elesett társ mellé állva fel lehet éleszteni.`,
  pad: { kind: 'stick', a: 'Lövés', b: 'Vetődés' },
  create(g) {
    const n = g.P.length, heart = { x: 800, y: 450, r: 60, hp: 15 }; let wave = 0, queue = [], es = [], bs = [], id = 1, wait = 1.5, sp = 0, kills = 0;
    g.P.forEach((p, i) => { Object.assign(p, { r: 36, x: 800 + Math.cos((i / n) * TAU) * 190, y: 450 + Math.sin((i / n) * TAU) * 190, hp: 4, down: 0, rev: 0, cd: 0, dc: 0, inv: 0 }); });
    const next = () => { wave++; const k = Math.round((5 + wave * 3.5) * (0.55 + 0.4 * n)); queue = Array.from({ length: k }, () => { const r = Math.random(); return wave > 2 && r < 0.12 ? 't' : wave > 1 && r < 0.42 ? 'f' : 's'; }); if (wave === WAVES) queue.splice(Math.floor(k / 3), 0, 'b'); g.fx('alarm', 800, 450); };
    const spawn = (k) => { const s = Math.floor(rand(4)), d = K[k]; es.push({ i: id++, k, r: d.r, hp: k === 'b' ? d.hp * (0.5 + 0.5 * n) : d.hp, x: s === 0 ? -60 : s === 1 ? 1660 : rand(1600), y: s === 2 ? -60 : s === 3 ? 960 : rand(900), vx: 0, vy: 0, hit: 0 }); };
    const up = () => g.P.filter((p) => !p.down);
    return {
      step(dt) {
        if (!queue.length && !es.length) { if (wave >= WAVES) return g.finish(true, `Megvédtétek a szívet, ${kills} radírt győztetek le.`); if ((wait -= dt) <= 0) { next(); wait = 3; g.P.forEach((p) => { p.hp = Math.min(4, p.hp + 2); if (p.down) { p.down = 0; p.inv = 2; } }); } }
        if (queue.length && (sp -= dt) <= 0) { spawn(queue.pop()); sp = Math.max(0.18, 0.95 - wave * 0.08 - n * 0.07); }
        for (const p of g.P) {
          for (const k of ['cd', 'dc', 'inv']) p[k] = Math.max(0, p[k] - dt);
          if (p.down) { const h = up().some((q) => dist(p, q) < 105); p.rev = h ? p.rev + dt / 2 : n === 1 ? p.rev + dt / 5 : Math.max(0, p.rev - dt / 4); if (p.rev >= 1) { p.down = 0; p.hp = 3; p.inv = 2; g.fx('pick', p.x, p.y, p.i); } continue; }
          moveTop(p, dt, { acc: 2500, drag: 6.5 });
          if (p.hit.b && !p.dc) { const [x, y] = unit(p.in.x, p.in.y, Math.cos(p.dir), Math.sin(p.dir)); p.vx += x * 950; p.vy += y * 950; p.dc = 1.2; p.inv = Math.max(p.inv, 0.3); g.fx('dash', p.x, p.y, p.i); }
          keepIn(p); bump(p, heart, 0.1, 1, 1e6); heart.x = 800; heart.y = 450; heart.vx = heart.vy = 0;
          if ((p.in.a || p.hit.a) && !p.cd) { let a = p.dir; const c = es.map((e) => [angDiff(a, Math.atan2(e.y - p.y, e.x - p.x)), dist(p, e)]).filter((q) => Math.abs(q[0]) < 0.45 && q[1] < 800).sort((x, y) => x[1] - y[1])[0]; if (c) a += c[0]; bs.push({ i: id++, o: p, x: p.x + Math.cos(a) * 40, y: p.y + Math.sin(a) * 40, vx: Math.cos(a) * 1000, vy: Math.sin(a) * 1000, r: 12, life: 1.1 }); p.cd = 0.2; g.fx('shot', p.x, p.y, p.i); }
        }
        for (const e of es) {
          const d = K[e.k], prey = nearest(e, up()), t = prey && (e.k === 'f' || dist(e, prey) < 230) ? prey : heart, [x, y] = unit(t.x - e.x, t.y - e.y);
          e.vx += (x * d.v - e.vx) * Math.min(1, 5 * dt); e.vy += (y * d.v - e.vy) * Math.min(1, 5 * dt); e.x += e.vx * dt; e.y += e.vy * dt; e.hit = Math.max(0, e.hit - dt);
          if (e.k === 'b' && Math.random() < dt * 0.4) { es.push({ ...e, i: id++, k: 'f', r: 22, hp: 1, x: e.x + 40, hit: 0 }); }
          if (dist(e, heart) < e.r + heart.r) { if (e.k === 'b') { heart.hp -= dt * 0.7; } else { e.hp = 0; heart.hp--; g.fx('boom', e.x, e.y); } if (heart.hp <= 0) return g.finish(false, `A ${wave}. hullámban kiradírozták a szívet.`); }
          for (const p of up()) if (!p.inv && dist(p, e) < p.r + e.r) { p.hp--; p.inv = 0.9; const [a, b] = unit(p.x - e.x, p.y - e.y); p.vx += a * 800; p.vy += b * 800; g.fx('hit', p.x, p.y, p.i); g.buzz(p, 150); if (p.hp <= 0) { p.down = 1; p.rev = 0; g.fx('boom', p.x, p.y, p.i); } }
        }
        for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) bump(es[i], es[j], 0, es[i].r, es[j].r);
        for (const b of bs) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; for (const e of es) if (e.hp > 0 && dist(b, e) < b.r + e.r) { b.life = 0; e.hp--; e.hit = 0.1; if (e.k !== 'b') { e.vx += b.vx * 0.22; e.vy += b.vy * 0.22; } if (e.hp <= 0) { b.o.score++; kills++; g.fx('break', e.x, e.y, b.o.i); } else g.fx('tick', e.x, e.y); break; } }
        bs = bs.filter((b) => b.life > 0); es = es.filter((e) => e.hp > 0);
        if (!up().length && n > 1) g.finish(false, `A ${wave}. hullámban mindenki elesett.`);
      },
      pl: (p) => ({ a: +p.dir.toFixed(2), v: p.inv ? 1 : 0, hp: p.hp, dn: p.down ? 1 : 0, rv: +p.rev.toFixed(2) }),
      snap: () => ({ o: bs.map((b) => ({ i: b.i, x: R(b.x), y: R(b.y), r: b.r, c: b.o.i })), e: es.map((e) => ({ i: e.i, x: R(e.x), y: R(e.y), r: e.r, k: e.k, h: e.hit ? 1 : 0 })), hh: Math.ceil(heart.hp), hud: wave ? `${wave}/${WAVES}. hullám` : 'Készüljetek!' }),
      bot(p) {
        const dn = nearest(p, g.P.filter((q) => q.down)); const e = [...es].sort((a, b) => dist(a, heart) + dist(a, p) - dist(b, heart) - dist(b, p))[0];
        if (dn && dist(p, dn) > 70 && !(e && dist(p, e) < 160)) { steer(p, dn.x, dn.y, 0.9); return; }
        if (dn && dist(p, dn) <= 90) { if (e) steer(p, e.x, e.y, 0.3); else p.in.x = p.in.y = 0; p.in.a = e ? 1 : 0; return; }
        if (!e) { if (dist(p, heart) > 220) steer(p, 800, 450, 0.7); else p.in.x = p.in.y = 0; return; }
        const d = dist(p, e); if (d < 170) steer(p, 2 * p.x - e.x, 2 * p.y - e.y); else steer(p, e.x, e.y, d > 420 ? 0.9 : 0.3); if (d < 170 && Math.random() < 0.3) p.dir = Math.atan2(e.y - p.y, e.x - p.x);
        if (Math.random() < 0.35) p.in.a = 1;
      },
    };
  },
};
