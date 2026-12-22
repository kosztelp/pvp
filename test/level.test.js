import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../docs/engine/room.js';
import { Match } from '../docs/engine/match.js';
import { byId } from '../docs/engine/games/index.js';
test('bot erőssége: a kattintás lépteti, az új bot örökli, a menetbe is átmegy', () => {
  const r = new Room('TEST'); r.join({ readyState: 1, send() {}, close() {} }, { name: 'A' }); const a = r.addBot(); assert.equal(a.lv, 1);
  r.cmd({ c: 'level', id: a.id }); assert.equal(a.lv, 2); assert.equal(r.addBot().lv, 2); r.cmd({ c: 'level', id: a.id }); assert.equal(a.lv, 0); r.cmd({ c: 'level', id: r.players[0].id }); assert.equal(r.players[0].lv, 1, 'emberre nem hat');
  r.cmd({ c: 'start', id: 'sumo' }); assert.equal(r.match.P.find((p) => p.id === a.id).lv, 0);
});
test('a nehéz bot jobb a könnyűnél', () => {
  for (const id of ['sumo', 'brawl', 'race', 'curve']) { let good = 0; for (let k = 0; k < 7; k++) { const g = new Match(byId[id], [{ id: 0, bot: true, lv: k % 2 ? 0 : 2 }, { id: 1, bot: true, lv: k % 2 ? 2 : 0 }]); let i = 0; while (!g.done && i++ < 60 * 300) { g.step(1 / 60); g.ev.length = 0; } if (g.ranking()[0].id === (k % 2 ? 1 : 0)) good++; } assert.ok(good >= 5, `${id}: ${good}/7`); }
});
