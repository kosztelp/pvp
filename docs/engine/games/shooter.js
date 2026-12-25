import { moveTop, keepIn, circleRect, segDist, bump, unit, rand, about, mapPicker, pick, nearest, dist, angDiff, lockOn, crosses, steer, clamp, R, R1, luck } from '../lib.js';
const C = 100, SPEED = 470, LIFE = 2.7, TURN = 15; // a lövedék elől ki lehet térni
const STEEL = 9, CONE = 1.05; // ennyire térhet el a célzás a húzás irányától (60 fok)
/** #: három találattól széttörik, @: acél, mindig megmarad. */
export const MAPS = [
  { id: 'kapuk', name: 'Kapuk', hint: 'A középső fedezékből két oldalra lehet lőni.', rows: ['................', '..@#........#@..', '..#..........#..', '......@..@......', '....#..##..#....', '......@..@......', '..#..........#..', '..@#........#@..', '................'] },
  { id: 'bastya', name: 'Bástyák', hint: 'Acélsarkok közt törékeny falak.', rows: ['................', '...@...##...@...', '...#........#...', '.....@#..#@.....', '..#..........#..', '.....@#..#@.....', '...#........#...', '...@...##...@...', '................'] },
  { id: 'udvarok', name: 'Udvarok', hint: 'Sok kis zug, a közepe acél.', rows: ['................', '..#...@##@...#..', '..@..........@..', '.....#....#.....', '...@...@@...@...', '.....#....#.....', '..@..........@..', '..#...@##@...#..', '................'] },
  { id: 'erod', name: 'Erőd', hint: 'Középen fedett erőd, két bejárattal.', rows: ['................', '...##......##...', '...@........@...', '......@##@......', '.....#....#.....', '......@##@......', '...@........@...', '...##......##...', '................'] },
  { id: 'folyosok', name: 'Folyosók', hint: 'Hosszú, egyenes lőterek. Ne állj meg bennük.', rows: ['................', '..#@@#....#@@#..', '................', '....#..@@..#....', '..@..........@..', '....#..@@..#....', '................', '..#@@#....#@@#..', '................'] },
  { id: 'kereszttuz', name: 'Kereszttűz', hint: 'Középen acélkereszt, körülötte alig van fedezék.', rows: ['................', '...#........#...', '..@..#....#..@..', '.......@@.......', '...@..#@@#..@...', '.......@@.......', '..@..#....#..@..', '...#........#...', '................'] },
  { id: 'racs', name: 'Rács', hint: 'Szellős oszloperdő, a lövedék könnyen lepattan.', rows: ['................', '..@..#....#..@..', '................', '....@..##..@....', '................', '....@..##..@....', '................', '..@..#....#..@..', '................'] },
  { id: 'arenak', name: 'Két aréna', hint: 'Két oldalt nyitott tér, középen vastag fal.', rows: ['................', '.....@....@.....', '..##........##..', '..#...#@@#...#..', '.......@@.......', '..#...#@@#...#..', '..##........##..', '.....@....@.....', '................'] },
];
const nextMap = mapPicker(MAPS);
export default {
  id: 'shooter', name: 'Tűzpárbaj', cat: 'vs', kind: 'harc', bg: '#1b2028', time: 90,
  how: 'Három találat, és vége. A világos fedezékek széttörnek, az acél megmarad, a lövedék egyszer lepattan. Lövéskor magától céloz arra, amerre húzod.',
  pad: { kind: 'stick', a: 'Lövés', b: 'Vetődés' },
  create(g) {
    const map = nextMap(g), walls = []; let bullets = [], items = [], id = 1, nextItem = 5;
    map.rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') walls.push({ i: walls.length, x: x * C, y: y * C, w: C, h: C, hp: c === '@' ? STEEL : 3 }); }));
    const SP = [[60, 60], [1540, 840], [1540, 60], [60, 840], [800, 60], [800, 840], [60, 450], [1540, 450]];
    const spawn = (p, first) => {
      const s = first ? SP[p.i] : [...SP].sort((a, b) => Math.min(...g.P.filter((q) => q !== p && !(q.dead > 0)).map((q) => Math.hypot(q.x - b[0], q.y - b[1])), 9e9) - Math.min(...g.P.filter((q) => q !== p && !(q.dead > 0)).map((q) => Math.hypot(q.x - a[0], q.y - a[1])), 9e9))[0];
      Object.assign(p, { x: s[0], y: s[1], vx: 0, vy: 0, hp: 3, dead: 0, inv: 1.4, cd: 0, dcd: 0, tri: 0, big: 0, dir: Math.atan2(450 - s[1], 800 - s[0]) });
    };
    g.P.forEach((p) => { p.r = 34; spawn(p, true); });
    return {
      init: () => ({ map: about(map), walls: walls.map((w) => [w.x, w.y, w.hp]) }),
      step(dt) {
        const live = walls.filter((w) => w.hp > 0);
        for (const p of g.P) {
          for (const k of ['inv', 'cd', 'dcd', 'tri', 'big']) p[k] = Math.max(0, p[k] - dt);
          if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) spawn(p); continue; }
          const from = p.dir; moveTop(p, dt, { acc: 2350, drag: 5.4 }); const aim = p.in.a || p.hit.a ? lockOn(p, g.P.filter((q) => q !== p && !(q.dead > 0) && !live.some((w) => crosses(p.x, p.y, q.x, q.y, [w.x, w.y, w.w, w.h], 9))), { cone: CONE, pull: 260 }) : null; if (aim) p.dir = Math.atan2(aim.y - p.y, aim.x - p.x); p.dir = from + clamp(angDiff(from, p.dir), -TURN * dt, TURN * dt); // puhább indulás, fékezés és fordulás
          if (p.hit.b && !p.dcd) { const [x, y] = unit(p.in.x, p.in.y, Math.cos(p.dir), Math.sin(p.dir)); p.vx += x * 950; p.vy += y * 950; p.dcd = 1.4; p.inv = Math.max(p.inv, 0.22); g.fx('dash', p.x, p.y, p.i); }
          keepIn(p); for (const w of live) circleRect(p, w);
          if ((p.in.a || p.hit.a) && !p.cd) {
            const a = (aim ? Math.atan2(aim.y - p.y, aim.x - p.x) : p.dir) + (p.bot ? rand(-1, 1) * [0.34, 0.16, 0.05][p.lv] : 0); // oda céloz, ahol az ellenfél most van: aki mozog, kitérhet
            for (const o of p.tri ? [-0.22, 0, 0.22] : [0]) bullets.push({ i: id++, o: p, x: p.x + Math.cos(a + o) * 40, y: p.y + Math.sin(a + o) * 40, vx: Math.cos(a + o) * SPEED, vy: Math.sin(a + o) * SPEED, r: p.big ? 20 : 9, n: 1, life: LIFE });
            p.cd = 0.42; g.fx('shot', p.x, p.y, p.i);
          }
          for (const it of items) if (dist(p, it) < p.r + 30) { it.gone = 1; p[it.k] = 7; g.fx('pick', it.x, it.y, p.i); }
        }
        for (let i = 0; i < g.P.length; i++) for (let j = i + 1; j < g.P.length; j++) if (!(g.P[i].dead > 0) && !(g.P[j].dead > 0)) bump(g.P[i], g.P[j], 0.2);
        for (const b of bullets) {
          b.life -= dt; const px = b.x, py = b.y; b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.x < b.r || b.x > 1600 - b.r) { b.vx *= -1; b.n--; } if (b.y < b.r || b.y > 900 - b.r) { b.vy *= -1; b.n--; }
          for (const w of live) if (w.hp > 0 && circleRect(b, w, 1)) { if (w.hp < STEEL) { w.hp -= b.r > 15 ? 3 : 1; w.ch = 1; } b.n--; g.fx(w.hp > 0 ? 'tick' : 'break', w.x + 50, w.y + 50); break; }
          for (const p of g.P) {
            if (p === b.o || p.dead > 0 || p.inv || segDist(p.x, p.y, [px, py, b.x, b.y]) > p.r + b.r) continue;
            b.life = 0; p.hp -= b.r > 15 ? 2 : 1; p.vx += b.vx * 0.85; p.vy += b.vy * 0.85; g.buzz(p, 80);
            if (p.hp <= 0) { p.dead = 1.6; b.o.score++; g.fx('boom', p.x, p.y, p.i); } else g.fx('hit', p.x, p.y, b.o.i);
            break;
          }
        }
        bullets = bullets.filter((b) => b.life > 0 && b.n >= 0); items = items.filter((i) => !i.gone);
        if (g.t > nextItem && items.length < 2) { nextItem = g.t + 7; const c = { i: id++, x: rand(200, 1400), y: rand(100, 800), r: 40, vx: 0, vy: 0, k: pick(['tri', 'big']) }; if (!live.some((w) => circleRect({ ...c }, w))) items.push(c); }
      },
      pl: (p) => ({ d: p.dead > 0 ? 1 : 0, v: p.inv ? 1 : 0, a: +p.dir.toFixed(2), hp: p.hp }),
      snap() { const w = walls.filter((q) => q.ch).map((q) => { q.ch = 0; return [q.i, q.hp]; }); return { o: bullets.map((b) => ({ i: b.i, x: R1(b.x), y: R1(b.y), r: b.r, c: b.o.i })), it: items.map((i) => [R(i.x), R(i.y), i.k]), w }; },
      bot(p, dt) {
        const e = nearest(p, g.P.filter((q) => !(q.dead > 0))); if (!e) return;
        p.wob = (p.wob ?? rand(6)) + dt; const d = dist(p, e), lead = p.lv === 2 ? Math.min(0.5, d / SPEED) * 0.5 : 0, to = Math.atan2(e.y + e.vy * lead - p.y, e.x + e.vx * lead - p.x), a = to + (d < 330 ? 1.5 : 0.5) * Math.sin(p.wob * 1.7);
        p.in.x = Math.cos(a) * 0.8; p.in.y = Math.sin(a) * 0.8;
        if (Math.abs(angDiff(p.dir, to)) < [0.8, 0.5, 0.3][p.lv] && luck(p, 0.12)) p.in.a = 1;
        if (p.lv === 2) for (const b of bullets) { // kitér a felé tartó lövedék elől
          const rx = p.x - b.x, ry = p.y - b.y, v = Math.hypot(b.vx, b.vy), al = (rx * b.vx + ry * b.vy) / v, off = (rx * -b.vy + ry * b.vx) / v; if (b.o === p || al < 0 || al > 300 || Math.abs(off) > p.r + b.r + 14) continue;
          const s = off < 0 ? -1 : 1; p.in.x = (-b.vy / v) * s; p.in.y = (b.vx / v) * s; if (al < 90) p.in.b = 1; break;
        }
        if (Math.random() < 0.006) p.in.b = 1;
      },
    };
  },
};
