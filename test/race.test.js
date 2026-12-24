import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import { byId } from '../docs/engine/games/index.js';
import { TRACKS, WIDE } from '../docs/engine/games/race.js';
const mk = (n, map) => new Match({ ...byId.race, map }, Array.from({ length: n }, (_, i) => ({ id: i, bot: true })));
test('Nagydíj: annyi sáv, ahány versenyző, 2 és 4 között', () => { for (const [n, l] of [[1, 2], [2, 2], [3, 3], [4, 4], [5, 4], [8, 4]]) { const d = mk(n).game.init(); assert.equal(d.lanes, l); assert.ok(Math.abs(d.hw * 2 - l * 72 * d.z) < 1e-6); } });
test('Nagydíj: a rajtnál mindenki az úton, külön helyen áll, és az út sehol sem ér össze vagy lóg ki', () => {
  for (const n of [2, 3, 4, 8]) for (const m of n > 2 ? WIDE : TRACKS) {
    const g = mk(n, m.id), { line: L, hw } = g.game.init(), N = L.length;
    for (const p of g.P) { assert.ok(Math.min(...L.map((q) => Math.hypot(q[0] - p.x, q[1] - p.y))) + p.r < hw); for (const q of g.P) if (q !== p) assert.ok(Math.hypot(q.x - p.x, q.y - p.y) > p.r + q.r); }
    for (let i = 0; i < N; i++) { assert.ok(L[i][0] > hw && L[i][0] < 1600 - hw && L[i][1] > hw && L[i][1] < 900 - hw); for (let j = i + 45; j < N && j < N - 45 + i; j += 3) assert.ok(Math.hypot(L[i][0] - L[j][0], L[i][1] - L[j][1]) > hw * 2 + (n > 2 ? 24 : 8), `${m.name} ${i}/${j}`); }
  }
});
test('Nagydíj: a szomszédos szakaszra átvágó autó visszakerül a saját helyére', () => {
  const g = mk(4), { line: L, hw } = g.game.init(), N = L.length, p = g.P[0]; for (let i = 0; i < 30; i++) g.step(1 / 60); const prog = p.prog; let far = 0, bd = 1e9; for (let j = 60; j < N - 60; j++) { const k = (p.idx + j) % N, d = Math.hypot(L[k][0] - p.x, L[k][1] - p.y); if (d < bd) { bd = d; far = k; } }
  p.x = L[far][0]; p.y = L[far][1]; g.step(1 / 60); const q = L[p.idx]; assert.ok(Math.hypot(q[0] - p.x, q[1] - p.y) < hw); assert.ok(Math.abs(p.prog - prog) < 40);
});
