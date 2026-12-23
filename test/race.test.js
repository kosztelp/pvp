import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import { byId } from '../docs/engine/games/index.js';
const mk = (n) => new Match(byId.race, Array.from({ length: n }, (_, i) => ({ id: i, bot: true })));
test('Nagydíj: annyi sáv, ahány versenyző, 2 és 4 között', () => { for (const [n, l] of [[1, 2], [2, 2], [3, 3], [4, 4], [5, 4], [8, 4]]) { const d = mk(n).game.init(); assert.equal(d.lanes, l); assert.ok(Math.abs(d.hw * 2 - l * 72 * d.z) < 1e-6); } });
test('Nagydíj: a rajtnál mindenki az úton, külön helyen áll, és az út sehol sem ér össze vagy lóg ki', () => {
  for (const n of [3, 4, 8]) for (let r = 0; r < 12; r++) {
    const g = mk(n), { line: L, hw } = g.game.init(), N = L.length;
    for (const p of g.P) { assert.ok(Math.min(...L.map((q) => Math.hypot(q[0] - p.x, q[1] - p.y))) + p.r < hw); for (const q of g.P) if (q !== p) assert.ok(Math.hypot(q.x - p.x, q.y - p.y) > p.r + q.r); }
    for (let i = 0; i < N; i++) { assert.ok(L[i][0] > hw && L[i][0] < 1600 - hw && L[i][1] > hw && L[i][1] < 900 - hw); for (let j = i + 50; j < N && j < N - 50 + i; j += 3) assert.ok(Math.hypot(L[i][0] - L[j][0], L[i][1] - L[j][1]) > hw * 2 + 30); }
  }
});
