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
test('Fénycsík: a kar remegése nem töri meg a vonalat', () => {
  const g = new Match(byId.curve, [{ id: 1 }, { id: 2 }]); for (let i = 0; i < 40; i++) { g.step(1 / 60); g.snap(); } const [p] = g.P; Object.assign(p, { x: 300, y: 450, dir: 0, lx: null }); const hs = [];
  for (let i = 0; i < 90; i++) { const e = i % 2 ? 0.12 : -0.12; g.input(1, { x: Math.cos(e), y: Math.sin(e) }); g.step(1 / 60); for (const [k, a, b, x, y] of g.snap().n) if (k === 0) hs.push(Math.atan2(y - b, x - a)); }
  assert.ok(hs.length > 20); assert.ok(hs.every((h) => Math.abs(h) < 0.05), `${Math.max(...hs.map(Math.abs))}`);
});
