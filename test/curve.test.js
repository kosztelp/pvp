import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import { byId } from '../docs/engine/games/index.js';
test('Fénycsík: a vonal megszakítás nélküli, ugrás közben is', () => {
  const g = new Match(byId.curve, [{ id: 1 }, { id: 2, bot: true }, { id: 3, bot: true }]), last = {}; let jumps = 0;
  for (let i = 0; i < 60 * 60 && !g.done; i++) {
    g.input(1, { x: Math.cos(i / 40), y: Math.sin(i / 40), a: i % 200 < 5 ? 1 : 0 }); g.step(1 / 60); const s = g.snap(); jumps += s.p[0].j; if (s.cl) for (const k in last) delete last[k];
    for (const [k, a, b, x, y] of s.n) { if (last[k]) assert.deepEqual([a, b], last[k]); last[k] = [x, y]; }
  }
  assert.ok(jumps > 0);
});
