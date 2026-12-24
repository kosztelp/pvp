import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import { byId } from '../docs/engine/games/index.js';
import { route, crosses } from '../docs/engine/lib.js';
const IDS = ['sumo', 'brawl', 'shooter', 'bomb', 'curve', 'paint', 'soccer', 'horde', 'wheel', 'rope', 'boss'];
const MAPS = Object.fromEntries(await Promise.all(IDS.map(async (id) => [id, (await import(`../docs/engine/games/${id === 'rope' ? 'rope-maps' : id}.js`)).MAPS])));
const mk = (id, map, n, bot = false) => new Match({ ...byId[id], map }, Array.from({ length: n }, (_, i) => ({ id: i, bot }))), rect = (p, [x, y, w, h]) => Math.hypot(p.x - Math.max(x, Math.min(x + w, p.x)), p.y - Math.max(y, Math.min(y + h, p.y)));
for (const id of IDS) test(`${id}: minden pálya sorra kerül, ismétlés nélkül, névvel és leírással`, () => {
  const L = MAPS[id], pull = () => mk(id, undefined, 2).game.init().map; assert.ok(L.length >= 4); assert.equal(new Set(L.map((m) => m.id)).size, L.length); for (const m of L) assert.ok(m.name && m.hint);
  const seq = Array.from({ length: L.length * 3 }, () => pull().id); assert.equal(new Set(seq).size, L.length); for (let i = 1; i < seq.length; i++) assert.notEqual(seq[i], seq[i - 1]);
});
test('A rajtnál senki sem áll falban vagy a táblán kívül', () => {
  for (const n of [2, 3, 5, 8]) {
    for (const id of ['bomb', 'paint', 'curve']) for (const m of MAPS[id]) for (let k = 0; k < (id === 'curve' ? 10 : 1); k++) { const g = mk(id, m.id, n); for (const p of g.P) for (const w of m.walls ?? m.box) assert.ok(rect(p, w) > (id === 'curve' ? 40 : p.r - 9), `${m.name}, ${n} fő`); }
    for (const m of MAPS.sumo) { const g = mk('sumo', m.id, n); for (const p of g.P) { assert.ok(m.out(p.x - 800, p.y - 470, 380) < -40, m.name); for (const [x, y, r] of m.posts ?? []) assert.ok(Math.hypot(p.x - 800 - x, p.y - 470 - y) > r + p.r, m.name); } }
    for (const m of MAPS.soccer) { const g = mk('soccer', m.id, n % 2 ? n + 1 : n), s = g.snap(); for (const o of [...g.P, ...s.o]) for (const [x, y, r] of s.pg) assert.ok(Math.hypot(o.x - x, o.y - y) > r + o.r - 4, m.name); }
  }
});
test('Perem: a lék közepén elsüllyed, a tábla szélén belül nem', () => {
  const at = (map, x, y) => { const g = mk('sumo', map, 2), [p] = g.P; Object.assign(p, { x: 800 + x, y: 470 + y, vx: 0, vy: 0 }); g.step(1 / 60); return p.dead > 0; };
  assert.ok(at('fank', 0, 0)); assert.ok(!at('korong', 0, 0)); assert.ok(!at('fank', 230, 0)); assert.ok(!at('negyzet', 300, 300)); assert.ok(at('korong', 300, 300)); assert.ok(at('nyolcas', 0, 230)); assert.ok(!at('nyolcas', 380, 0));
});
test('Fénycsík: a falat átugrani és szellemként átvinni sem lehet, a pajzs visszafordít', () => {
  const run = (o) => { const g = mk('curve', 'mag', 3); for (let i = 0; i < 25; i++) g.step(1 / 60); const [p] = g.P; g.P.forEach((q, i) => Object.assign(q, { x: 300, y: 100 + i * 325, dir: 0, lx: null })); Object.assign(p, { x: 640, y: 450, dir: 0, lx: null, ...o }); let boom = 0; for (let i = 0; i < 20; i++) { g.step(1 / 60); boom ||= g.ev.some((e) => e[0] === 'boom'); } return { boom, p }; };
  assert.ok(run({}).boom); assert.ok(run({ ghost: 3 }).boom); assert.ok(run({ jump: 0.45, air: 1 }).boom); const s = run({ shield: 1 }); assert.ok(!s.boom && Math.cos(s.p.dir) < -0.9);
});
test('Terület: a fal nem festhető, és nem számít bele a területbe', () => {
  const g = mk('paint', 'kereszt', 2, true); while (!g.done) { g.step(1 / 60); g.ev.length = 0; } const d = g.game.init(); for (const [x, y, w, h] of d.walls) assert.equal(d.grid[Math.floor((y + h / 2) / 20) * 80 + Math.floor((x + w / 2) / 20)], -2); assert.ok(g.P.reduce((s, p) => s + parseInt(p.label), 0) <= 101);
});
test('Ostrom: az oszlop megfogja a lövést, a támadók megkerülik', () => {
  for (const m of MAPS.horde) { const g = mk('horde', m.id, 1); let min = 15; for (let i = 0; i < 60 * 60 && !g.done; i++) { g.step(1 / 60); g.ev.length = 0; min = Math.min(min, g.snap().hh); } assert.ok(min < 15, `${m.name}: senki sem ért a maghoz`); }
  const g = mk('horde', 'oszlopok', 1), [p] = g.P; Object.assign(p, { x: 330, y: 240, dir: 0 }); g.input(0, { a: 1 }); let max = 0; for (let i = 0; i < 40; i++) { g.step(1 / 60); for (const o of g.snap().o) max = Math.max(max, o.x); } assert.ok(max > 380 && max < 480, `${max}`);
});
test('Botok: a falat megkerülik', () => {
  const w = [[400, 200, 60, 500]], p = { x: 200, y: 450, r: 40 }; for (let i = 0; i < 400; i++) { const [x, y] = route(p, 700, 450, w), d = Math.hypot(x - p.x, y - p.y); if (d < 5) break; const ox = p.x, oy = p.y; p.x += ((x - p.x) / d) * 5; p.y += ((y - p.y) / d) * 5; assert.ok(!crosses(ox, oy, p.x, p.y, w[0], 38)); } assert.ok(Math.hypot(p.x - 700, p.y - 450) < 10);
});
test('Memória: minden rajz a lapon belül van', () => { const g = new Match(byId.memory, [{ id: 0 }, { id: 1 }]); for (let r = 0; r < 60; r++) { const s = new Match(byId.memory, [{ id: 0 }, { id: 1 }]).snap(); for (const l of s.sh) { assert.equal(l.length % 2, 0); for (const v of l) assert.ok(v >= 0 && v <= 200, s.nm); } } assert.ok(g); });
