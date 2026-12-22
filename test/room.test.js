import test from 'node:test';
import assert from 'node:assert/strict';
import { Room, cleanName } from '../docs/engine/room.js';
const sock = () => ({ readyState: 1, got: [], send(s) { this.got.push(JSON.parse(s)); }, close() {}, last(m) { return this.got.findLast((x) => x.m === m); } });
const run = (r, until, max = 60 * 60 * 15) => { let i = 0; while (!until() && i++ < max) r.tick(1 / 60); assert.ok(until(), 'nem jutott el idáig'); };

test('teljes kupa: öt futam, dobogó, vissza a váróba', () => {
  const r = new Room('TEST'), tv = sock(), ph = sock(); r.addScreen(tv, {}); r.join(ph, { name: 'Éva' }); r.addBot(); r.addBot();
  r.onPlayer(ph, { m: 'cmd', c: 'cup' }); assert.equal(r.phase, 'intro');
  run(r, () => { tv.got.length = 0; return r.phase === 'podium'; }); assert.ok(r.players.some((p) => p.cup >= 5));
  run(r, () => r.phase === 'lobby'); assert.equal(r.players.length >= 3, true);
});
test('újracsatlakozás tokennel ugyanazt a játékost adja', () => {
  const r = new Room('TEST'), a = sock(), b = sock(); r.join(a, { name: 'X' }); const y = a.last('you'); r.close(a); r.join(b, { token: y.token }); assert.equal(b.last('you').id, y.id); assert.equal(r.players.length, 1);
});
test('csak a játékvezető indíthat, és ha kilép, átszáll a szerep', () => {
  const r = new Room('TEST'), a = sock(), b = sock(); r.join(a, { name: 'A' }); r.join(b, { name: 'B' });
  r.onPlayer(b, { m: 'cmd', c: 'start', id: 'sumo' }); assert.equal(r.phase, 'lobby'); r.close(a); r.onPlayer(b, { m: 'cmd', c: 'start', id: 'sumo' }); assert.equal(r.phase, 'intro');
});
test('a kilencedik embernek a bot adja át a helyét, bot nélkül elutasítjuk', () => {
  const r = new Room('TEST'); for (let i = 0; i < 8; i++) r.addBot(); for (let i = 0; i < 8; i++) assert.ok(r.join(sock(), { name: `p${i}` }));
  const x = sock(); r.join(x, { name: 'késő' }); assert.ok(x.last('bye')); assert.equal(r.players.length, 8); assert.equal(new Set(r.players.map((p) => p.c)).size, 8);
});
test('menet közben érkező vár, hibás üzenetek nem döntik be', () => {
  const r = new Room('TEST'), tv = sock(), a = sock(), b = sock(); r.addScreen(tv, {}); r.join(a, { name: 'A' });
  for (const id of ['wheel', 'marble', 'memory']) {
    r.cmd({ c: 'start', id }); if (id === 'wheel') { r.join(b, { name: 'B' }); assert.equal(b.last('pad').pad.why, 'late'); } run(r, () => r.phase === 'play');
    for (const l of [null, 'x', [], [1], [NaN, 1, 2, 3], ['a', 'b', 'c', 'd'], Array(900).fill(100), [[0]]]) for (const m of ['wheel', 'line', 'draw']) r.onPlayer(a, { m, l });
    r.onPlayer(a, { m: 'in', x: 'q', y: 1e99, a: 1 }); for (let i = 0; i < 200; i++) r.tick(1 / 60); r.cmd({ c: 'quit' });
  }
  assert.equal(r.phase, 'lobby');
});
test('névtisztítás', () => { assert.equal(cleanName('  Őzike  '), 'Őzike'); assert.equal(cleanName(null), 'Névtelen'); assert.equal(cleanName('a'.repeat(50)).length, 12); });
