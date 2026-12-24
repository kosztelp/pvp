import { about, mapPicker, moveTop, keepIn, bump, unit, rand, nearest, dist, steer, angDiff, clamp, TAU, R, R1, luck, pick } from '../lib.js';
const HP = 4, TIME = 240;
/** Minden óriásnak más a gyenge pontja. hp: életerő egy játékosra; több játékosnál arányosan nő. */
export const MAPS = [
  { id: 'or', name: 'Az Őr', hint: 'Ha rohanás közben falnak csapódik, elszédül. Olyankor dupla a sebzés.', hp: 235 },
  { id: 'ikrek', name: 'Az Ikrek', hint: 'Fénysugár köti össze őket. Nagyjából egyszerre végezzetek velük, mert az egyedül maradó megvadul.', hp: 205 },
  { id: 'eromu', name: 'Az Erőmű', hint: 'A pajzsát négy generátor adja. Azokat lőjétek ki először.', hp: 150 },
  { id: 'fereg', name: 'A Féreg', hint: 'A feje a gyenge pontja, a testén feleannyit sebeztek. Ne hagyjátok, hogy körbezárjon.', hp: 200 },
];
const nextMap = mapPicker(MAPS);
export default {
  id: 'boss', name: 'Óriásvadász', cat: 'coop', kind: 'óriás', bg: '#1a0f12', time: TIME,
  how: 'Győzzétek le együtt az óriást! A piros jelzés mutatja, hova csap. Vetődés közben semmi sem sebez, az elesett társad mellé állva pedig feléleszted.',
  pad: { kind: 'stick', a: 'Lövés', b: 'Vetődés' },
  create(g) {
    const n = g.P.length, map = nextMap(g), power = 0.15 + n * (n > 2 ? 1.15 : 0.95); let id = 1, es = [], bs = [], sh = [], zs = [], later = [], start = 2, lives = n === 1 ? 2 : 0, link = 0, open = 0, path = [];
    const mk = (k, x, y, r, hp) => { const e = { i: id++, k, x, y, vx: 0, vy: 0, r, hp: hp * power, max: hp * power, hit: 0, stun: 0, wait: rand(0.6, 1.4), a: 0, mode: '', t: 0, last: '' }; es.push(e); return e; };
    const total = map.hp * power; let lost = 0; // az életerőcsík: mennyit vesztettek eddig összesen
    if (map.id === 'or') mk('or', 800, 230, 88, map.hp);
    if (map.id === 'ikrek') { mk('iker', 420, 260, 62, map.hp / 2); mk('iker', 1180, 260, 62, map.hp / 2); }
    if (map.id === 'eromu') mk('mag', 800, 450, 96, map.hp);
    const gens = () => { for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4, e = mk('gen', 800 + Math.cos(a) * 520, 450 + Math.sin(a) * 290, 40, 9); e.home = i; } }; if (map.id === 'eromu') gens();
    if (map.id === 'fereg') { const h = mk('fej', 800, 160, 56, map.hp); for (let i = 0; i < 400; i++) path.push([800 - i * 5 * 0.9, 160 - i * 0.4]); for (let i = 0; i < 9; i++) mk('test', -100, 100, 42 - i * 1.6, 1).owner = h; }
    g.P.forEach((p, i) => Object.assign(p, { r: 36, x: 800 + (i - (n - 1) / 2) * 120, y: 780, dir: -Math.PI / 2, hp: HP, down: 0, rev: 0, cd: 0, dc: 0, inv: 0, dmg: 0, label: '0' }));
    const up = () => g.P.filter((p) => !p.down), big = () => es.filter((e) => e.k !== 'm' && e.k !== 'gen' && e.k !== 'test'), bosses = big;
    const phase = () => { const f = 1 - lost / total; return f > 0.66 ? 0 : f > 0.33 ? 1 : 2; }, closed = () => es.some((e) => e.k === 'gen');
    const after = (t, f) => later.push({ t, f }), shot = (x, y, a, v, r = 15) => { if (sh.length < 130) sh.push({ i: id++, x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r, life: 6 }); };
    const hurt = (p, x, y) => {
      if (p.inv || p.down) return; p.hp--; p.inv = 1.1; const [a, b] = unit(p.x - x, p.y - y); p.vx += a * 750; p.vy += b * 750; g.fx('hit', p.x, p.y, p.i); g.buzz(p, 150);
      if (p.hp <= 0) { p.down = 1; p.rev = 0; g.fx('boom', p.x, p.y, p.i); }
    };
    // --- támadások; mindegyiket látható jelzés előzi meg ---
    const circle = (x, y, r, t) => zs.push({ k: 'c', x: clamp(x, 60, 1540), y: clamp(y, 80, 840), r, t: 0, warn: t, on: 0 });
    const line = (o) => { zs.push({ k: 'l', t: 0, len: 2200, w: 70, a: 0, on: 0.5, ...o }); return zs.at(-1); };
    const ATT = {
      slam() { for (const p of up()) circle(p.x + p.vx * 0.25, p.y + p.vy * 0.25, 112, 1.0); if (phase()) after(0.45, () => up().forEach((p) => circle(p.x + p.vx * 0.3, p.y + p.vy * 0.3, 100, 0.95))); return 1.3; },
      ring(e) { const k = 12 + phase() * 4, hole = rand(TAU); e.glow = 0.6; after(0.6, () => { if (e.hp <= 0) return; for (let i = 0; i < k; i++) { const a = (i / k) * TAU; if (Math.abs(angDiff(a, hole)) > 0.42) shot(e.x + Math.cos(a) * e.r * 0.7, e.y + Math.sin(a) * e.r * 0.7, a, 285); } g.fx('shot', e.x, e.y); }); return 1.1; },
      fan(e) { e.glow = 0.55; const go = () => { const p = nearest(e, up()); if (!p || e.hp <= 0) return; const a = Math.atan2(p.y - e.y, p.x - e.x), k = 2 + phase(); for (let i = -k; i <= k; i++) shot(e.x + Math.cos(a) * e.r * 0.7, e.y + Math.sin(a) * e.r * 0.7, a + i * 0.2, 390); g.fx('shot', e.x, e.y); }; after(0.55, go); if (phase() === 2) after(1.05, go); return 1.4; },
      charge(e) { const p = pick(up()); if (!p) return 0.5; e.mode = 'aim'; e.t = 0.85; e.aim = p; e.a = Math.atan2(p.y - e.y, p.x - e.x); e.zone = line({ x: e.x, y: e.y, a: e.a, w: e.r * 1.9, warn: 0.85, on: 0, len: 2000 }); return 0; },
      beam(e) { const p = nearest(e, up()); if (!p) return 0.5; const a = Math.atan2(p.y - e.y, p.x - e.x), k = 1 + phase(); for (let i = 0; i < k; i++) line({ x: e.x, y: e.y, a: a + (i - (k - 1) / 2) * 0.55, warn: 0.95, on: 0.4 }); return 1.7; },
      adds(e) { const k = Math.min(6, 2 + Math.ceil(n / 2)); for (let i = 0; i < k; i++) after(i * 0.12, () => { const a = rand(TAU), m = mk('m', e.x + Math.cos(a) * (e.r + 30), e.y + Math.sin(a) * (e.r + 30), 24, 1); m.hp = m.max = 1; }); g.fx('alarm', e.x, e.y); return 1; },
      wheel(e) { const s = Math.random() < 0.5 ? -1 : 1, a = rand(TAU), k = 2 + (phase() === 2 ? 1 : 0); for (let i = 0; i < k; i++) line({ x: e.x, y: e.y, a: a + (i / k) * TAU, w: 44, warn: 1.1, on: 4.2, spin: s * (0.42 + phase() * 0.08) }); return 5.6; },
      spit(e) { const b = es.filter((q) => q.k === 'test'); b.forEach((q, i) => { q.glow = 0.6; after(0.6 + i * 0.05, () => { if (q.hp <= 0) return; for (const s of [-1, 1]) shot(q.x, q.y, q.a + (s * Math.PI) / 2, 260, 13); }); }); return 1.6; },
      dash(e) { const p = pick(up()); if (!p) return 0.5; e.mode = 'aim'; e.t = 0.8; e.a = Math.atan2(p.y - e.y, p.x - e.x); e.zone = line({ x: e.x, y: e.y, a: e.a, w: 120, warn: 0.8, on: 0, len: 1000 }); return 0; },
    };
    const PLAN = { or: [['charge', 'slam', 'fan'], ['charge', 'ring', 'slam', 'fan'], ['charge', 'ring', 'beam', 'slam', 'adds']], iker: [['fan', 'ring'], ['fan', 'ring', 'beam'], ['fan', 'ring', 'beam', 'slam']], mag: [['wheel', 'ring', 'slam'], ['wheel', 'ring', 'slam', 'adds'], ['wheel', 'ring', 'beam', 'slam', 'adds']], fej: [['dash', 'spit', 'slam'], ['dash', 'spit', 'ring', 'slam'], ['dash', 'dash', 'spit', 'ring', 'adds']] };
    const gap = () => [1.7, 1.25, 0.85][phase()] * Math.max(0.5, 1.09 - n * 0.09);
    const inZone = (z, x, y, m) => { if (z.k === 'c') return Math.hypot(x - z.x, y - z.y) < z.r + m; const c = Math.cos(z.a), s = Math.sin(z.a), dx = x - z.x, dy = y - z.y, f = dx * c + dy * s; return f > -m && f < z.len + m && Math.abs(-dx * s + dy * c) < z.w / 2 + m; };
    const damage = (e, b) => {
      let d = 1, t = e; if (e.k === 'test') { t = e.owner; d = 0.5; } if (e.k === 'mag' && closed()) { e.sd = 0.15; g.fx('tick', b.x, b.y); return; } if (t.stun > 0) d *= 2; d = Math.min(d, t.hp); t.hp -= d; e.hit = 0.08;
      if (e.k !== 'm' && e.k !== 'gen') { lost += d; b.o.dmg += d; b.o.score = Math.round(b.o.dmg); b.o.label = `${b.o.score}`; } g.fx('tick', b.x, b.y); if (t.hp > 1e-6) return; t.hp = 0;
      g.fx(e.k === 'm' || e.k === 'gen' ? 'break' : 'boom', t.x, t.y, b.o.i);
      if (t.k === 'gen' && es.filter((q) => q.k === 'gen' && q.hp > 0).length === 0) { open = 9; const m = es.find((q) => q.k === 'mag'); m.stun = 3; zs = zs.filter((z) => !z.spin); m.wait = 3.2; g.fx('boom', m.x, m.y); }
      if (t.k === 'iker') { link = 0; zs = zs.filter((z) => !z.link); const o = es.find((q) => q.k === 'iker' && q.hp > 0); if (o) { o.mad = 1; g.fx('alarm', o.x, o.y); } }
    };
    const act = (e, dt) => {
      const prey = nearest(e, up()); e.t = Math.max(0, e.t - dt); if (e.glow) e.glow = Math.max(0, e.glow - dt); if (e.sd) e.sd = Math.max(0, e.sd - dt);
      if (e.stun > 0) { e.stun -= dt; e.vx = e.vy = 0; return; }
      if (e.mode === 'aim') { e.vx = e.vy = 0; if (e.k === 'or' && e.t > 0.3 && e.aim && !e.aim.down) { e.a += clamp(angDiff(e.a, Math.atan2(e.aim.y - e.y, e.aim.x - e.x)), -2.5 * dt, 2.5 * dt); e.zone.a = e.a; } if (!e.t) { e.mode = 'run'; e.t = e.k === 'or' ? 3 : 0.95; g.fx('dash', e.x, e.y); } return; }
      if (e.mode === 'run') {
        const v = e.k === 'or' ? 1150 : 950; e.vx = Math.cos(e.a) * v; e.vy = Math.sin(e.a) * v; e.x += e.vx * dt; e.y += e.vy * dt; const wall = e.x < e.r || e.x > 1600 - e.r || e.y < e.r + 30 || e.y > 900 - e.r; e.x = clamp(e.x, e.r, 1600 - e.r); e.y = clamp(e.y, e.r + 30, 900 - e.r);
        if (e.k === 'or' && wall) { e.mode = ''; e.stun = 2.3; e.wait = 0.9; g.fx('boom', e.x, e.y); if (phase()) for (let i = 0; i < 10; i++) shot(e.x, e.y, (i / 10) * TAU, 240); } else if (!e.t || wall) { e.mode = ''; e.wait = gap(); } return;
      }
      if (e.k === 'or' && prey) { const [x, y] = unit(prey.x - e.x, prey.y - e.y), v = e.glow ? 0 : 75 + phase() * 20; e.a = Math.atan2(y, x); e.vx += (x * v - e.vx) * Math.min(1, 4 * dt); e.vy += (y * v - e.vy) * Math.min(1, 4 * dt); }
      if (e.k === 'iker') { const q = es.filter((o) => o.k === 'iker'), j = q.indexOf(e), a = g.t * (e.mad ? 0.75 : 0.36) + j * Math.PI, tx = 800 + Math.cos(a) * 520, ty = 440 + Math.sin(a) * 250; e.vx = (tx - e.x) * 1.6; e.vy = (ty - e.y) * 1.6; if (prey) e.a = Math.atan2(prey.y - e.y, prey.x - e.x); }
      if (e.k === 'mag') e.vx = e.vy = 0;
      if (e.k === 'fej') { const edge = e.x < 190 || e.x > 1410 || e.y < 190 || e.y > 730, w = edge ? Math.atan2(450 - e.y, 800 - e.x) : prey ? Math.atan2(prey.y - e.y, prey.x - e.x) + Math.sin(g.t * 1.3) * 1.1 : e.a, v = 205 + phase() * 35; e.a += clamp(angDiff(e.a, w), -1.9 * dt, 1.9 * dt); e.vx = Math.cos(e.a) * v; e.vy = Math.sin(e.a) * v; }
      e.x = clamp(e.x + e.vx * dt, e.r, 1600 - e.r); e.y = clamp(e.y + e.vy * dt, e.r + 30, 900 - e.r);
      if (start <= 0 && (e.wait -= dt) <= 0 && prey) { const l = PLAN[e.k][phase()].filter((k) => (k !== e.last || k === 'dash') && !(k === 'adds' && es.filter((q) => q.k === 'm').length > 3)); e.last = pick(l); e.wait = ATT[e.last](e) + gap() * (e.mad ? 0.45 : 1) * (e.k === 'iker' && !e.mad ? 1.5 : 1); }
    };
    return {
      init: () => ({ map: about(map) }),
      step(dt) {
        start -= dt; for (const q of later) q.t -= dt; const due = later.filter((q) => q.t <= 0); later = later.filter((q) => q.t > 0); due.forEach((q) => q.f());
        for (const p of g.P) {
          for (const k of ['cd', 'dc', 'inv']) p[k] = Math.max(0, p[k] - dt);
          if (p.down) { const h = up().some((q) => dist(p, q) < 105); p.rev = h ? p.rev + dt / 2 : lives ? p.rev + dt / 3 : Math.max(0, p.rev - dt / 4); if (p.rev >= 1) { if (n === 1) lives--; p.down = 0; p.hp = 3; p.inv = 2; g.fx('pick', p.x, p.y, p.i); } continue; }
          moveTop(p, dt, { acc: 2500, drag: 6.5 });
          if (p.hit.b && !p.dc) { const l = Math.hypot(p.in.x, p.in.y) > 0.2, [x, y] = l ? unit(p.in.x, p.in.y) : [Math.cos(p.dir), Math.sin(p.dir)]; p.vx += x * 950; p.vy += y * 950; p.dc = 1; p.inv = Math.max(p.inv, 0.42); g.fx('dash', p.x, p.y, p.i); }
          keepIn(p);
          if (p.in.a || p.hit.a) { // magától céloz: arra, ami közel van és nagyjából a menetirányba esik
            const live = es.filter((e) => e.hp > 0 && e.x > 0 && !(e.k === 'mag' && closed())), t = live.map((e) => [e, dist(p, e) - e.r + Math.abs(angDiff(p.dir, Math.atan2(e.y - p.y, e.x - p.x))) * 90 + (e.k === 'test' ? 260 : 0) - (e.stun > 0 ? 300 : 0) - (e.k === 'm' && dist(p, e) < 260 ? 200 : 0)]).sort((a, b) => a[1] - b[1])[0]?.[0];
            if (t) { const f = dist(p, t) / 1050; p.dir = Math.atan2(t.y + t.vy * f - p.y, t.x + t.vx * f - p.x); if (!p.cd) { bs.push({ i: id++, o: p, x: p.x + Math.cos(p.dir) * 40, y: p.y + Math.sin(p.dir) * 40, vx: Math.cos(p.dir) * 1050, vy: Math.sin(p.dir) * 1050, r: 11, life: 1.3 }); p.cd = 0.2; g.fx('shot', p.x, p.y, p.i); } }
          }
        }
        for (const e of es) {
          e.hit = Math.max(0, e.hit - dt);
          if (e.k === 'm') { const p = nearest(e, up()); if (p) { const [x, y] = unit(p.x - e.x, p.y - e.y); e.vx += (x * 170 - e.vx) * 4 * dt; e.vy += (y * 170 - e.vy) * 4 * dt; e.a = Math.atan2(y, x); } e.x += e.vx * dt; e.y += e.vy * dt; } else if (e.k === 'gen') e.a += dt; else if (e.k !== 'test') act(e, dt);
        }
        const head = es.find((e) => e.k === 'fej');
        if (head) { // a test a fej nyomvonalát követi, és az életerővel együtt fogy
          if (Math.hypot(head.x - path[0][0], head.y - path[0][1]) > 4) path.unshift([head.x, head.y]); let i = 0, run = 0, k = 1; const seg = es.filter((e) => e.k === 'test');
          for (const s of seg) { const goal = k++ * 60 + 14; while (i + 1 < path.length && run < goal) { run += Math.hypot(path[i][0] - path[i + 1][0], path[i][1] - path[i + 1][1]); i++; } const [x, y] = path[i]; s.vx = (x - s.x) / dt || 0; s.vy = (y - s.y) / dt || 0; if (Math.hypot(s.vx, s.vy) > 1500) s.vx = s.vy = 0; const q = path[Math.max(0, i - 3)]; s.a = Math.atan2(q[1] - y, q[0] - x); s.x = x; s.y = y; s.glow = Math.max(0, (s.glow ?? 0) - dt); s.stun = head.stun; }
          path.length = Math.min(path.length, i + 40); if (seg.length > 3 + Math.ceil((6 * head.hp) / head.max)) { const s = seg.at(-1); s.hp = 0; g.fx('break', s.x, s.y); }
        }
        if (map.id === 'ikrek') { const q = es.filter((e) => e.k === 'iker'); link += start <= 0 ? dt : 0; if (q.length === 2 && link > 6.2 - phase()) { link = -3.6; line({ link: q, w: 34, warn: 1.1, on: 2.4 }); } for (const z of zs) if (z.link) { const [a, b] = z.link; z.x = a.x; z.y = a.y; z.a = Math.atan2(b.y - a.y, b.x - a.x); z.len = dist(a, b); } }
        if (map.id === 'eromu' && open > 0 && (open -= dt) <= 0) { gens(); g.fx('alarm', 800, 450); const m = es.find((e) => e.k === 'mag'); m.stun = 0; }
        for (const z of zs) { z.t += dt; if (z.spin && z.t > z.warn) z.a += z.spin * dt; if (z.t < z.warn) continue; if (!z.hot) { z.hot = 1; if (z.k === 'c') g.fx('boom', z.x, z.y); else if (z.on) g.fx('shield', z.x, z.y); } if (z.k === 'c' || z.on) for (const p of up()) if (inZone(z, p.x, p.y, p.r * 0.55)) hurt(p, z.k === 'c' ? z.x : p.x - Math.sin(z.a) * -10, z.k === 'c' ? z.y : p.y - Math.cos(z.a) * 10); }
        zs = zs.filter((z) => z.t < z.warn + (z.k === 'c' ? 0.05 : z.on));
        for (const e of es) if (e.hp > 0 && !(e.stun > 0)) for (const p of up()) if (dist(p, e) < p.r * 0.85 + e.r * 0.88) { hurt(p, e.x, e.y); if (e.k === 'm') { e.hp = 0; g.fx('break', e.x, e.y); } }
        for (const e of es) if (e.k !== 'm' && e.hp > 0) for (const p of up()) bump(p, { x: e.x, y: e.y, vx: 0, vy: 0, r: e.r }, 0.1, 1, 1e6);
        const ms = es.filter((e) => e.k === 'm'); for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) bump(ms[i], ms[j], 0);
        for (const b of bs) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (b.x < -20 || b.x > 1620 || b.y < 0 || b.y > 920) b.life = 0; for (const e of es) if (b.life > 0 && e.hp > 0 && dist(b, e) < b.r + e.r) { b.life = 0; damage(e, b); } }
        for (const b of sh) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (b.x < -30 || b.x > 1630 || b.y < 0 || b.y > 930) b.life = 0; for (const p of up()) if (b.life > 0 && !p.inv && dist(b, p) < b.r * 0.7 + p.r * 0.8) { b.life = 0; hurt(p, b.x - b.vx, b.y - b.vy); } }
        const left = bosses().filter((e) => e.hp > 0); es = es.filter((e) => e.hp > 0); bs = bs.filter((b) => b.life > 0); sh = sh.filter((b) => b.life > 0);
        if (!left.length) { es = []; sh = []; zs = []; for (const p of g.P) if (p.down) { p.down = 0; p.hp = 1; } return g.finish(true, `Legyőztétek: ${map.name}. Idő: ${Math.floor(g.t / 60)}:${String(Math.floor(g.t % 60)).padStart(2, '0')}.`); }
        if (!up().length && !lives) g.finish(false, `${map.name} mindenkit leterített. ${Math.max(1, Math.ceil((1 - lost / total) * 100))}% életereje maradt.`);
      },
      timeout() { g.finish(false, `Lejárt az idő. ${map.name} ${Math.max(1, Math.ceil((1 - lost / total) * 100))}% életerővel megúszta.`); },
      pl: (p) => ({ a: +p.dir.toFixed(2), v: p.inv ? 1 : 0, hp: p.hp, dn: p.down ? 1 : 0, rv: +p.rev.toFixed(2) }),
      snap: () => ({ o: [...bs.map((b) => ({ i: b.i, x: R1(b.x), y: R1(b.y), r: b.r, c: b.o.i })), ...sh.map((b) => ({ i: b.i, x: R1(b.x), y: R1(b.y), r: b.r, c: -1 }))],
        e: es.map((e) => ({ i: e.i, k: e.k, x: R1(e.x), y: R1(e.y), r: R(e.r), a: +e.a.toFixed(2), h: e.hit ? 1 : 0, st: e.stun > 0 ? 1 : 0, g: e.glow > 0 ? 1 : 0, m: e.mad ? 1 : 0, sd: e.k === 'mag' && closed() ? (e.sd ? 2 : 1) : 0 })),
        z: zs.map((z) => [z.k, R(z.x), R(z.y), z.k === 'c' ? z.r : +z.a.toFixed(3), z.len ? R(z.len) : 0, z.w ?? 0, +Math.min(1, z.t / z.warn).toFixed(2), z.on ? 1 : 0]), bh: +(1 - lost / total).toFixed(3), ph: phase(), lv: lives }),
      bot(p) {
        let x = 0, y = 0, hot = 0; const add = (a, b, k) => { x += a * k; y += b * k; }, M = 62;
        for (const z of zs) { if (!inZone(z, p.x, p.y, M)) continue; if (z.k === 'c') { const [a, b] = unit(p.x - z.x, p.y - z.y, 0, 1); add(a, b, 2.2); } else { const s = Math.sin(z.a), c = Math.cos(z.a), d = -(p.x - z.x) * s + (p.y - z.y) * c, k = z.spin ? Math.sign(z.spin) : d < 0 ? -1 : 1; add(-s * k, c * k, 2.4); } if (z.t > z.warn - 0.25) hot = 1; }
        for (const b of sh) { const dx = p.x - b.x, dy = p.y - b.y, v = Math.hypot(b.vx, b.vy), f = (dx * b.vx + dy * b.vy) / v, d = (-dx * b.vy + dy * b.vx) / v; if (f < 0 || f > 230 || Math.abs(d) > 68) continue; const k = d < 0 ? -1 : 1; add((-b.vy / v) * k, (b.vx / v) * k, 1.6); if (f < 70 && Math.abs(d) < 40) hot = 1; }
        for (const e of es) { const d = dist(p, e) - e.r; if (d < 170 && !(e.stun > 0)) { const [a, b] = unit(p.x - e.x, p.y - e.y); add(a, b, 1.6 * (1 - d / 240)); } }
        const t = es.find((e) => e.k === 'gen') ?? nearest(p, bosses()), dn = nearest(p, g.P.filter((q) => q.down)), away = Math.hypot(x, y) > 0.5;
        if (!away) { if (dn) { if (dist(p, dn) > 70) steer(p, dn.x, dn.y); else p.in.x = p.in.y = 0; } else if (t) { const d = dist(p, t), want = t.stun > 0 ? 210 : 390, a = Math.atan2(p.y - t.y, p.x - t.x) + (p.i % 2 ? 0.35 : -0.35), tx = clamp(t.x + Math.cos(a) * want, 90, 1510), ty = clamp(t.y + Math.sin(a) * want, 110, 810); if (Math.abs(d - want) > 60 || p.i % 3 === 0) steer(p, tx, ty, 0.8); else p.in.x = p.in.y = 0; } }
        else { if (p.x < 110) x += 1; if (p.x > 1490) x -= 1; if (p.y < 130) y += 1; if (p.y > 790) y -= 1; steer(p, p.x + x * 100, p.y + y * 100); }
        if (hot && luck(p, 0.12)) p.in.b = 1; if (luck(p, 0.35) || p.in.a) p.in.a = 1;
      },
    };
  },
};
