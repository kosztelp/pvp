import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import { byId } from '../docs/engine/games/index.js';
const mk = (n, pads = {}) => new Match(byId.memory, Array.from({ length: n }, (_, i) => ({ id: i + 1 })), { pad: (id, p) => (pads[id] = p) });
const until = (g, f, max = 120) => { let s; for (let i = 0; i < max * 60; i++) { g.step(1 / 60); s = g.snap(); if (f(s)) return { s, t: i / 60 }; } assert.fail('nem jutott el idáig'); };
const line = [[0, 7, 20, 20, 180, 180]];

test('Memória: ha mindenki kész, azonnal jön a leleplezés, egyenként, aztán a galéria', () => {
  const pads = {}, g = mk(3, pads); until(g, (s) => s.ph === 'draw'); assert.equal(pads[1].btn, 'Kész');
  g.message(1, { m: 'ok' }); assert.equal(g.P[0].ok, false, 'üres lappal nem lehet kész'); for (const id of [1, 2, 3]) g.message(id, { m: 'draw', l: line });
  g.message(1, { m: 'ok' }); assert.equal(pads[1].on, false); g.message(1, { m: 'draw', l: [] }); assert.equal(g.P[0].dr.length, 1, 'kész után nem változik a rajz');
  g.message(1, { m: 'ok' }); assert.equal(pads[1].on, true, 'vissza lehet vonni'); for (const id of [1, 2, 3]) g.message(id, { m: 'ok' });
  const a = until(g, (s) => s.ph === 'rev'); assert.ok(a.t < 2); assert.equal(a.s.p.filter((p) => p.op).length, 1); assert.ok(a.s.p.every((p) => p.ls === null), 'a pont csak a rajz után derül ki');
  const b = until(g, (s) => s.ph === 'show'); assert.ok(b.t > 8 && b.t < 12); assert.ok(b.s.p.every((p) => p.op && p.ls !== null)); assert.equal(pads[2].btn, 'Mehet tovább');
  g.message(1, { m: 'ok' }); g.message(2, { m: 'ok' }); for (let i = 0; i < 300; i++) g.step(1 / 60); assert.equal(g.snap().ph, 'show', 'a harmadikra is vár'); g.message(3, { m: 'ok' }); assert.ok(until(g, (s) => s.ph === 'look').t < 1);
  assert.equal(g.P[0].score, b.s.p[0].ls);
});
test('Memória: ha valaki nem nyom semmit, az idő akkor is továbbviszi', () => { const g = mk(2); let i = 0; for (; i < 60 * 400 && !g.done; i++) { g.step(1 / 60); g.snap(); } assert.ok(g.done); });
