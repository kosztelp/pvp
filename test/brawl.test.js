import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import { byId } from '../docs/engine/games/index.js';
import { MAPS } from '../docs/engine/games/brawl.js';
const mk = (n, bot, map) => new Match({ ...byId.brawl, map }, Array.from({ length: n }, (_, i) => ({ id: i, bot }))), map = (k) => mk(2, false, [0, 'egy', 'ketto'][k]);
test('Kiütés: a sérülés 100%-nál megáll', () => { const g = map(1), [p, e] = g.P; for (let i = 0; i < 20; i++) { Object.assign(p, { x: 780, y: 662, vx: 0, vy: 0, cd: 0, face: 1, inv: 0 }); Object.assign(e, { x: 840, y: 662, vx: 0, vy: 0, inv: 0, dead: 0, stun: 0 }); g.input(0, { b: 0 }); g.step(1 / 60); g.input(0, { b: 1 }); g.step(1 / 60); } assert.equal(e.dmg, 100); });
test('Kiütés: mindenki tetőn kezd, és minden pályán állva is megmarad', () => { for (const m of MAPS) for (const n of [2, 3, 8]) { const g = mk(n, false, m.id); for (let i = 0; i < 120; i++) g.step(1 / 60); for (const p of g.P) assert.ok(p.ground?.solid); } });
test('Kiütés: a mozgó platform viszi, aki rajta áll, a falról el lehet rugaszkodni', () => {
  let g = map(2), [p] = g.P; const q = g.snap().o[0]; Object.assign(p, { x: q.x + 100, y: q.y - 40, vx: 0, vy: 0 }); for (let i = 0; i < 20; i++) g.step(1 / 60); assert.ok(p.ground?.mv); const at = p.x - g.snap().o[0].x; for (let i = 0; i < 60; i++) g.step(1 / 60); const o = g.snap().o[0]; assert.ok(Math.abs(o.x - q.x) > 40); assert.ok(Math.abs(p.x - o.x - at) < 1);
  g = map(2); [p] = g.P; const t = g.game.init().plats[0]; Object.assign(p, { x: t.x + t.w + 40, y: t.y + 120, vx: 0, vy: 0, ground: null, used: 2, air: 1 }); g.input(0, { x: -1 }); for (let i = 0; i < 3; i++) g.step(1 / 60); assert.equal(p.wall, 1); g.input(0, { x: -1, a: 1 }); g.step(1 / 60); assert.ok(p.vy < -700);
});
