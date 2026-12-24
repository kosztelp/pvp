import { about, angDiff, mapPicker, clamp, dist, pick, rand, TAU, R, R1, luck } from '../lib.js';
export const MAPS = [ // walls: [x, y, szélesség, magasság]; tömör, átugrani sem lehet
  { id: 'ures', name: 'Nyílt mező', hint: 'Csak a keret és a csíkok.', walls: [] },
  { id: 'mag', name: 'Magtömb', hint: 'Középen tömör fal áll, azt átugrani sem lehet.', walls: [[680, 380, 240, 140]] },
  { id: 'kereszt', name: 'Kereszt', hint: 'A kereszt négy zugában könnyű beszorulni. A falat nem lehet átugrani.', walls: [[780, 300, 40, 300], [600, 430, 400, 40]] },
  { id: 'sarkok', name: 'Sarokbástyák', hint: 'A négy sarokban búvóhely van, de zsákutca is lehet belőle.', walls: [[110, 110, 170, 36], [110, 110, 36, 170], [1320, 110, 170, 36], [1454, 110, 36, 170], [110, 754, 170, 36], [110, 620, 36, 170], [1320, 754, 170, 36], [1454, 620, 36, 170]] },
  { id: 'kapuk', name: 'Kapuk', hint: 'Két fal közt szűk folyosó: jó csapda, ha te zárod be.', walls: [[640, 330, 40, 240], [920, 330, 40, 240], [10, 430, 170, 40], [1420, 430, 170, 40]] },
  { id: 'oszlopok', name: 'Oszlopok', hint: 'Kis tömbök mindenfelé. Nézz előre.', walls: [[560, 330, 50, 50], [990, 330, 50, 50], [560, 520, 50, 50], [990, 520, 50, 50], [775, 425, 50, 50], [140, 130, 50, 50], [1410, 130, 50, 50], [140, 720, 50, 50], [1410, 720, 50, 50]] },
];
const nextMap = mapPicker(MAPS), STONE = 99e5;
const Q = 4, GW = 400, GH = 225, B = 14, NOSE = 12, JUMP = 3;
/** Felszedhető jelek. shield: egy ütközést kivéd; ghost: átmegy a csíkokon; erase: letörli a pályát; fat: vastag csík; slow, dizzy: a többieket sújtja. */
const KINDS = ['shield', 'ghost', 'erase', 'fat', 'slow', 'dizzy'], LONG = { ghost: 3, fat: 5, slow: 4, dizzy: 3 }, GRAB = 38;
export default {
  id: 'curve', name: 'Fénycsík', cat: 'vs', kind: 'ügyesség', bg: '#090e20', time: 110,
  how: 'Fényt húzol magad után, ami csak ugráskor szakad meg. Ne menj neki semminek, és szedd össze a jeleket.',
  pad: { kind: 'stick', a: 'Átugrás', b: '' },
  create(g) {
    const n = g.P.length, map = nextMap(g), solid = (x, y, m = 0) => map.walls.some(([a, b, w, h]) => x > a - m && x < a + w + m && y > b - m && y < b + h + m); let grid, all, delta = [], wait, clear = 0, round = 0, items = [], next = 0, id = 1, got = [];
    const stamp = () => { for (const [x, y, w, h] of map.walls) for (let b = Math.floor(y / Q); b < (y + h) / Q; b++) for (let a = Math.floor(x / Q); a < (x + w) / Q; a++) grid[b * GW + a] = STONE; };
    const start = () => {
      grid = new Int32Array(GW * GH); stamp(); all = []; delta = []; clear = 1; items = []; next = 2.5; wait = round++ ? 0.8 : 0.3;
      const o = rand(TAU);
      g.P.forEach((p, i) => { const a = o + (i / n) * TAU; Object.assign(p, { r: 24, x: 800 + Math.cos(a) * 480, y: 450 + Math.sin(a) * 270, dir: a + Math.PI / 2 + rand(-0.4, 0.4), out: 0, jump: 0, jc: 0, lx: null, air: 0, shield: 0, ghost: 0, fat: 0, slow: 0, dizzy: 0, over: 0 }); });
    };
    start();
    const cell = (x, y) => { const cx = Math.floor(x / Q), cy = Math.floor(y / Q); return cx < 0 || cy < 0 || cx >= GW || cy >= GH ? -1 : cy * GW + cx; };
    const mark = (p, x, y, tick) => { const w = p.fat ? 3 : 1; for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) { if (a * a + b * b > w * w + 1) continue; const c = cell(x + a * Q, y + b * Q); if (c >= 0 && grid[c] !== STONE) grid[c] = (p.i + 1) * 100000 + tick; } };
    // A saját friss nyom nem számít ütközésnek (tick különbség alapján).
    const blocked = (p, x, y, tick) => { const c = cell(x, y); if (c < 0) return true; const v = grid[c]; return v > 0 && !(Math.floor(v / 100000) === p.i + 1 && tick - (v % 100000) < 14); };
    /** A csík következő darabja: pár képkockánként egy, tizedes pontossággal, hogy ne legyen recés. */
    const lay = (p) => { const s = [p.i, p.lx, p.ly, R1(p.x), R1(p.y)]; if (p.fat) s.push(1); p.lx = s[3]; p.ly = s[4]; delta.push(s); all.push(s); };
    let tick = 0; const pace = (p) => (175 + Math.min(70, g.t * 0.7)) * (p.slow ? 0.55 : 1);
    const free = (x, y, r) => { for (let a = -r; a <= r; a += Q) for (let b = -r; b <= r; b += Q) { const c = cell(x + a, y + b); if (c < 0 || grid[c]) return false; } return true; };
    const drop = () => { for (let k = 0; k < 20; k++) { const x = rand(120, 1480), y = rand(110, 790); if (g.P.every((p) => p.out || dist(p, { x, y }) > 170) && items.every((i) => dist(i, { x, y }) > 250) && free(x, y, 30)) return items.push({ i: id++, x, y, k: pick(KINDS) }); } };
    const take = (p, it) => {
      it.gone = 1; got.push([p.i, it.k, R(it.x), R(it.y)]); g.fx('pick', it.x, it.y, p.i); g.buzz(p, 50); const rest = g.P.filter((q) => q !== p && !q.out);
      if (it.k === 'shield') p.shield = 1; else if (it.k === 'ghost' || it.k === 'fat') p[it.k] = LONG[it.k]; else if (it.k === 'slow' || it.k === 'dizzy') for (const q of rest) { q[it.k] = LONG[it.k]; g.buzz(q, 120); }
      else { grid.fill(0); stamp(); all = []; delta = []; clear = 1; for (const q of g.P) q.lx = null; g.fx('drop', 800, 450); }
    };
    return {
      init: () => ({ map: about(map), walls: map.walls, all: [...all] }),
      step(dt) {
        if (wait > 0) { wait -= dt; return; }
        tick++; if ((next -= dt) <= 0) { next = 3.5; if (items.length < 3) drop(); }
        for (const p of g.P) {
          if (p.out) continue;
          p.jc = Math.max(0, p.jc - dt); p.jump = Math.max(0, p.jump - dt);
          for (const k in LONG) p[k] = Math.max(0, p[k] - dt); const sp = pace(p);
          if (p.dizzy) p.dir += Math.sin(g.t * 7 + p.i) * 2.6 * dt; // szédülés: kacsázik
          if (Math.hypot(p.in.x, p.in.y) > 0.3) p.dir += clamp(angDiff(p.dir, Math.atan2(p.in.y, p.in.x)) * 12 * dt, -3.5 * dt, 3.5 * dt); // kis eltérésre lágyan fordul: a kar remegése nem látszik a vonalon
          if (p.hit.a && !p.jc) { if (p.lx !== null) lay(p); p.jump = p.slow ? 0.8 : 0.45; p.jc = JUMP; p.air = 1; g.fx('jump', p.x, p.y, p.i); }
          if (p.lx === null) { p.lx = R1(p.x); p.ly = R1(p.y); } p.x += Math.cos(p.dir) * sp * dt; p.y += Math.sin(p.dir) * sp * dt;
          const rock = [-0.7, 0, 0.7].some((o) => solid(p.x + Math.cos(p.dir + o) * NOSE, p.y + Math.sin(p.dir + o) * NOSE)), wall = rock || p.x < B || p.y < B || p.x > 1600 - B || p.y > 900 - B, hit = [-0.7, 0, 0.7].some((o) => blocked(p, p.x + Math.cos(p.dir + o) * NOSE, p.y + Math.sin(p.dir + o) * NOSE, tick)); // a fej orra és két válla
          if (hit && p.ghost && p.over < 1) { p.over += dt; p.ghost = Math.max(p.ghost, 0.05); } else if (!hit) p.over = 0; // csíkon belül nem jár le a szellem, de legfeljebb egy másodpercig
          if (p.shield && (wall || (!p.jump && !p.ghost && hit))) { // a pajzs a falról visszapattan, a csíkon átvisz
            p.shield = 0; p.ghost = 0.5; g.fx('break', p.x, p.y, p.i); g.buzz(p, 150); if (rock) { p.x -= Math.cos(p.dir) * 8; p.y -= Math.sin(p.dir) * 8; p.dir += Math.PI; } else if (wall) { if (p.x < B || p.x > 1600 - B) p.dir = Math.PI - p.dir; if (p.y < B || p.y > 900 - B) p.dir = -p.dir; p.x = clamp(p.x, B + 1, 1599 - B); p.y = clamp(p.y, B + 1, 899 - B); }
          } else if (wall || (!p.jump && !p.ghost && hit)) {
            p.out = 1; if (!p.air) lay(p); g.fx('boom', p.x, p.y, p.i); g.buzz(p, 300); for (const q of g.P) if (!q.out) q.score++; continue;
          }
          for (const it of items) if (!it.gone && dist(p, it) < GRAB) take(p, it); if (p.lx === null && !p.air) { p.lx = R1(p.x); p.ly = R1(p.y); }
          if (p.jump) continue; // csak ugrás közben szakad meg a csík
          if (p.air) { p.air = 0; p.lx = R1(p.x); p.ly = R1(p.y); lay(p); } // földet ért: itt kezdődik az új darab
          mark(p, p.x, p.y, tick); if (tick % 3 === 0) lay(p);
        }
        items = items.filter((i) => !i.gone);
        if (g.P.filter((p) => !p.out).length <= (n > 1 ? 1 : 0)) { if (g.t > g.def.time - 12) g.finish(); else start(); }
      },
      pl: (p) => ({ d: p.out, a: +p.dir.toFixed(2), j: p.jump ? 1 : 0, jr: p.jc ? 0 : 1, u: (p.shield ? 1 : 0) + (p.ghost ? 2 : 0) + (p.fat ? 4 : 0) + (p.slow ? 8 : 0) + (p.dizzy ? 16 : 0) }),
      snap() { const s = { n: delta, cl: clear, it: items.map((i) => [R(i.x), R(i.y), i.k]), got }; delta = []; got = []; clear = 0; return s; },
      bot(p) {
        const far = p.lv ? 260 : 110, near = (x, y, a, w) => { const u = -Math.sin(a) * w, v = Math.cos(a) * w; return blocked(p, x, y, tick) || blocked(p, x + u, y + v, tick) || blocked(p, x - u, y - v, tick); };
        const go = (a) => { p.in.x = Math.cos(a); p.in.y = Math.sin(a); };
        const it = p.lv && items.reduce((b, i) => (dist(p, i) < Math.min(520, b ? dist(p, b) : 1e9) ? i : b), null); // a szabadon elérhető jelért elmegy
        if (it) { const a = Math.atan2(it.y - p.y, it.x - p.x), d = dist(p, it); let ok = Math.abs(angDiff(p.dir, a)) < 1.1 && d > 20; for (let q = 14; ok && q < d + 60; q += 8) if (near(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q, a, 12)) ok = false; if (ok) return go(a); }
        if (p.lv === 2) { // végigszámolja, meddig jut, ha `turn` radiánt kanyarodik a valódi fordulási sebességével, aztán egyenesen megy
          const run = (turn) => { let x = p.x, y = p.y, a = p.dir, left = Math.abs(turn), d = 0; const s = Math.sign(turn), per = 3.5 / pace(p); for (; d < 420; d += 6) { const t = Math.min(left, per * 6); left -= t; a += t * s; x += Math.cos(a) * 6; y += Math.sin(a) * 6; if (d > 6 && near(x + Math.cos(a) * 8, y + Math.sin(a) * 8, a, 11)) break; } return d; };
          const ahead = run(0); let best = ahead + (ahead > 200 ? 1e3 : 15), to = 0; for (const t of [0.4, -0.4, 0.9, -0.9, 1.6, -1.6, 2.5, -2.5]) { const d = run(t) - Math.abs(t) * 6; if (d > best) { best = d; to = t; } }
          go(p.dir + clamp(to * 4, -1.5, 1.5)); if (best < 60 && luck(p, 0.2)) p.in.a = 1; return;
        }
        const look = (a) => { for (let d = 14; d < far; d += 7) if (near(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, a, 9)) return d; return far; };
        const ahead = look(p.dir); let best = ahead + (ahead < far ? 10 : 1e3), ba = p.dir; for (const o of [0.35, -0.35, 0.8, -0.8, 1.3, -1.3]) { const d = look(p.dir + o) - Math.abs(o) * 14 + rand(8); if (d > best) { best = d; ba = p.dir + o; } }
        if (ahead < 170) ba = p.dir + clamp((ba - p.dir) * 4, -1.5, 1.5); // közeli veszélynél teljes erővel fordul
        go(ba); if (best < 55 && luck(p, 0.2)) p.in.a = 1;
      },
    };
  },
};
