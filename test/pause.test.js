import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../docs/engine/room.js';
const sock = () => ({ readyState: 1, got: [], send(s) { this.got.push(JSON.parse(s)); }, close() {}, last(m) { return this.got.findLast((x) => x.m === m); } });
const run = (r, s) => { for (let i = 0; i < s * 60; i++) r.tick(1 / 60); };
const start = () => { const r = new Room('TEST'), tv = sock(), a = sock(), b = sock(); r.addScreen(tv, {}); r.join(a, { name: 'A' }); r.join(b, { name: 'B' }); r.twists = false; r.cmd({ c: 'start', id: 'sumo' }); return { r, tv, a, b }; };

test('szünet: minden megáll, a folytatás ugyanonnan megy tovább', () => {
  const { r, tv, a, b } = start(); run(r, 2); r.cmd({ c: 'pause' }); const left = r.left; run(r, 20); assert.equal(r.phase, 'intro'); assert.equal(r.left, left);
  r.cmd({ c: 'resume' }); run(r, 5); assert.equal(r.phase, 'play'); r.onPlayer(b, { m: 'cmd', c: 'pause' }); assert.equal(r.paused, false, 'csak a választó játékos állíthatja meg');
  r.onPlayer(a, { m: 'in', x: 1, y: 0, a: 0 }); r.onPlayer(a, { m: 'cmd', c: 'pause' }); assert.equal(tv.last('st').paused, true); assert.equal(b.last('st').paused, true);
  const t = r.match.t; r.onPlayer(a, { m: 'in', x: 0, y: 0, a: 1 }); r.onPlayer(a, { m: 'in', x: 0, y: 0, a: 0 }); run(r, 30); assert.equal(r.match.t, t);
  const p = r.match.P[0]; assert.equal(p.in.x, 0, 'az elengedett kar nem ragad be'); assert.equal(p.hit.a, 0, 'a szünetben nyomott gomb nem számít'); r.cmd({ c: 'resume' }); run(r, 1); assert.ok(r.match.t > t);
});
test('szünetből újrakezdés és kilépés', () => {
  const { r } = start(); run(r, 9); r.cmd({ c: 'pause' }); r.cmd({ c: 'restart' }); assert.equal(r.phase, 'intro'); assert.equal(r.paused, false); assert.equal(r.match.def.id, 'sumo'); assert.equal(r.match.t, 0);
  r.cmd({ c: 'pause' }); r.cmd({ c: 'quit' }); assert.equal(r.phase, 'lobby'); assert.equal(r.paused, false); r.cmd({ c: 'pause' }); assert.equal(r.paused, false, 'a váróban nincs mit megállítani');
  r.cmd({ c: 'cup' }); run(r, 7); const n = r.cup.n; r.cmd({ c: 'restart' }); assert.equal(r.cup.n, n);
});
