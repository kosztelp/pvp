import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import { byId } from '../docs/engine/games/index.js';
test('Gombfoci: a labda pontosan a nyíl irányába megy, bárhol is van a gomb körül', () => {
  for (let k = 0; k < 8; k++) for (let j = 0; j < 8; j++) {
    const g = new Match(byId.soccer, [{ id: 1 }, { id: 2 }]), [p, q] = g.P, at = (k / 8) * Math.PI * 2, to = (j / 8) * Math.PI * 2; Object.assign(q, { x: 200, y: 200 }); Object.assign(p, { x: 800 - Math.cos(at) * 80, y: 470 - Math.sin(at) * 80 });
    g.input(1, { x: Math.cos(to) * 0.3, y: Math.sin(to) * 0.3 }); g.step(1 / 60); const s = g.snap(); assert.equal(s.p[0].k, 0, 'lőhető'); g.input(1, { x: Math.cos(to) * 0.3, y: Math.sin(to) * 0.3, a: 1 }); g.step(1 / 60); const a = g.snap().o[0];
    for (let i = 0; i < 10; i++) g.step(1 / 60); const b = g.snap().o[0], d = Math.atan2(b.y - a.y, b.x - a.x) - s.p[0].a; assert.ok(Math.hypot(b.x - a.x, b.y - a.y) > 120); assert.ok(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 0.02, `${k}/${j}: ${d}`);
  }
});
