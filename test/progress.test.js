import test from 'node:test';
import assert from 'node:assert/strict';
import { profile, award, level, need, isOpen, UNLOCKS, GOALS } from '../docs/profile.js';
import { gainText } from '../docs/gain.js';
import { SHAPES, TRAILS, cleanArt, randomArt } from '../docs/art.js';
import { BASE_SHAPES } from '../docs/profile.js';
import { Room } from '../docs/engine/room.js';
import { Match } from '../docs/engine/match.js';
import { byId, GAMES } from '../docs/engine/games/index.js';
const sock = () => ({ readyState: 1, got: [], send(s) { this.got.push(JSON.parse(s)); }, close() {}, last(m) { return this.got.findLast((x) => x.m === m); } });
let n = 0; const res = (o = {}, st = {}) => ({ phase: 'result', game: 'sumo', twist: null, players: [{ id: 1, bot: false }, { id: 2, bot: true, lv: 2 }, { id: 3, bot: true, lv: 2 }], result: { key: `k${++n}`, coop: false, win: null, rank: [{ id: 1, place: 1 }, { id: 2, place: 2 }, { id: 3, place: 3 }], ...o }, ...st });
test('szintek: a küszöb pontosan léptet, hibás mentésből is használható profil lesz', () => {
  assert.equal(level(0).lv, 1); assert.equal(level(need(1) - 1).lv, 1); assert.equal(level(need(1)).lv, 2); assert.equal(level(1e9).lv, 99);
  for (const raw of [null, 'x', [], { xp: NaN, by: 5, done: 'a' }, { xp: -4, done: ['nincs'] }]) { const p = profile(raw); assert.equal(p.xp, 0); assert.deepEqual(p.done, []); } const p = profile(); award(p, res(), 1); assert.deepEqual(profile(JSON.parse(JSON.stringify(p))), p);
});
test('jutalom: győzelem, kihívás, és ugyanazért a menetért csak egyszer', () => {
  const p = profile(), s = res(), a = award(p, s, 1); assert.equal(p.wins, 1); assert.deepEqual(a.goals, ['Első vér', 'Gépromboló']); assert.ok(a.up); assert.ok(gainText(a).length >= 3); assert.equal(award(p, s, 1), null);
  assert.equal(award(p, res(), 99), null); const xp = p.xp; award(p, res({ rank: [{ id: 2, place: 1 }, { id: 1, place: 2 }] }), 1); assert.equal(p.xp, xp + 22); assert.equal(p.streak, 0);
  award(p, res({ rank: [{ id: 1, place: 1 }, { id: 2, place: 1 }] }), 1); assert.equal(p.wins, 1, 'a teljes döntetlen nem győzelem');
});
test('jutalom: minden kihívás teljesíthető a játék valódi módjaival', () => {
  const p = profile(), pl = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, bot: i > 0, lv: 2, cup: 8 - i })), rank = pl.map((q, i) => ({ id: q.id, place: i + 1 }));
  for (const g of GAMES) for (let i = 0; i < 4; i++) award(p, res({ coop: g.cat === 'coop', win: g.cat === 'coop', rank, map: ['or', 'ikrek', 'eromu', 'fereg'][i] }, { game: g.id, players: pl, twist: ['turbo'] }), 1);
  const s = res({ rank }, { players: pl }); award(p, s, 1); assert.ok(award(p, { ...s, phase: 'podium' }, 1).goals.includes('Bajnok')); assert.equal(award(p, { ...s, phase: 'podium' }, 1), null); assert.deepEqual([...p.done].sort(), GOALS.map((g) => g[0]).sort());
});
test('feloldások: minden alak és csóva pontosan egyszer nyílik meg', () => {
  assert.deepEqual(UNLOCKS.filter((u) => u[1] === 's').map((u) => u[2]).sort(), Array.from({ length: SHAPES - BASE_SHAPES }, (_, i) => i + BASE_SHAPES)); assert.deepEqual(UNLOCKS.filter((u) => u[1] === 't').map((u) => u[2]).sort(), Array.from({ length: TRAILS - 1 }, (_, i) => i + 1));
  const p = profile(); for (let i = 0; i < BASE_SHAPES; i++) assert.ok(isOpen(p, 's', i)); assert.ok(isOpen(p, 't', 0)); assert.ok(!isOpen(p, 't', 1)); assert.deepEqual(cleanArt({ s: 9, l: [], t: 7 }), { s: 9, l: [], t: 7 }); assert.deepEqual(cleanArt({ s: 10, l: [], t: 8 }), { s: 0, l: [] }); for (let i = 0; i < 50; i++) { const a = randomArt(Math.random, true); assert.deepEqual(cleanArt(a), a); assert.ok(randomArt().s < BASE_SHAPES); }
});
test('szoba: visszajátszás után jön az eredmény, a Tovább előbb azt ugorja át, a szint látszik', () => {
  const r = new Room('TEST'), tv = sock(), a = sock(); r.addScreen(tv, {}); r.join(a, { name: 'A', rank: 7 }); r.addBot(); assert.equal(tv.last('st').players[0].rank, 7); r.onPlayer(a, { m: 'rank', rank: 'x' }); assert.equal(tv.last('st').players[0].rank, 1); r.onPlayer(a, { m: 'rank', rank: 8 }); assert.equal(tv.last('st').players[0].rank, 8);
  const end = (id) => { r.cmd({ c: 'start', id }); while (r.phase === 'intro') r.tick(1 / 60); r.match.finish(); while (r.phase === 'play') r.tick(1 / 60); };
  end('sumo'); const k = tv.last('st').result.key; assert.ok(tv.last('st').replay); assert.ok(tv.last('st').result.map); r.cmd({ c: 'next' }); assert.equal(r.phase, 'result'); assert.ok(!tv.last('st').replay); r.cmd({ c: 'next' }); assert.equal(r.phase, 'lobby');
  end('sumo'); assert.notEqual(tv.last('st').result.key, k); for (let i = 0; i < 60 * 5 + 2; i++) r.tick(1 / 60); assert.equal(r.phase, 'result'); assert.ok(!tv.last('st').replay); r.cmd({ c: 'next' }); end('memory'); assert.ok(!tv.last('st').replay);
});
// --- Óriásvadász ---
const mk = (map, k = 2, o = {}) => new Match({ ...byId.boss, map }, Array.from({ length: k }, (_, i) => ({ id: i, bot: !!o.bot, lv: o.lv ?? 1 })));
const E = (g, k) => g.snap().e.filter((e) => e.k === k);
test('Óriásvadász: mind a négy óriás legyőzhető, és tétlenül mind nyer', () => {
  for (const m of ['or', 'ikrek', 'eromu', 'fereg']) { let w = 0; for (let i = 0; i < 4; i++) { const g = mk(m, 4, { bot: 1 }); while (!g.done) { g.step(1 / 60); g.ev.length = 0; } w += g.win; } assert.ok(w >= 2, `${m}: ${w}/4`); const g = mk(m, 2); while (!g.done) { g.step(1 / 60); g.ev.length = 0; } assert.equal(g.win, false, m); }
});
test('Óriásvadász: az Őr falnak rohanva elszédül', () => { const g = mk('or', 2); let st = 0; for (let i = 0; i < 60 * 40 && !st; i++) { for (const p of g.P) { p.hp = 4; p.down = 0; } g.step(1 / 60); g.ev.length = 0; st = E(g, 'or')[0].st; } assert.ok(st); });
test('Óriásvadász: generátorok nélkül megy le az Erőmű pajzsa, aztán visszajön', () => {
  const g = mk('eromu', 1), [p] = g.P; let open = 0, back = 0, first = null; for (let i = 0; i < 60 * 200 && !back && !g.done; i++) { p.hp = 4; const t = E(g, 'gen')[0]; if (t) { p.x = t.x; p.y = t.y > 450 ? t.y - 90 : t.y + 90; } g.input(0, { a: t ? 1 : 0 }); g.step(1 / 60); g.ev.length = 0; const s = g.snap(); if (first === null) first = s.bh; if (!open) { if (!s.e.find((e) => e.k === 'mag').sd) { open = 1; assert.equal(s.bh, 1, 'pajzs alatt nem sebződik'); } } else if (E(g, 'gen').length === 4) back = 1; } assert.ok(open && back);
});
test('Óriásvadász: vetődés közben nem sebződsz, és az óriásba nem lehet beleállni', () => {
  const g = mk('or', 1), [p] = g.P; g.input(0, { x: 0, y: -1, b: 1 }); g.step(1 / 60); assert.ok(p.inv > 0.3); for (let i = 0; i < 600 && !g.done; i++) { g.input(0, { x: 0, y: -1 }); g.step(1 / 60); g.ev.length = 0; const e = E(g, 'or')[0]; if (!p.down) assert.ok(Math.hypot(p.x - e.x, p.y - e.y) > 88, 'benne áll'); }
});
