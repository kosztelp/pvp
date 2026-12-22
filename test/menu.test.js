import test from 'node:test';
import assert from 'node:assert/strict';
import { Room, MENU } from '../docs/engine/room.js';
import { Match, TWISTS } from '../docs/engine/match.js';
import { byId, GAMES } from '../docs/engine/games/index.js';
const ws = () => ({ readyState: 1, send() {}, close() {} });
const run = (r, s) => { for (let i = 0; i < s * 60; i++) r.tick(1 / 60); };
test('a menüben csak a választó játékos léptet és indít', () => {
  const r = new Room('ABCD'); r.addScreen(ws(), {}); const a = ws(), b = ws(); r.join(a, { name: 'A' }); r.join(b, { name: 'B' }); run(r, 1);
  const from = MENU.indexOf(r.sel); r.onPlayer(b, { m: 'in', x: 0, y: 1 }); run(r, 0.2); assert.equal(MENU.indexOf(r.sel), from);
  r.onPlayer(a, { m: 'in', x: 0, y: 1 }); run(r, 0.1); r.onPlayer(a, { m: 'in', x: 0, y: 0 }); run(r, 0.1); assert.equal(MENU.indexOf(r.sel), from + 1);
  r.onPlayer(b, { m: 'in', a: 1 }); run(r, 0.1); assert.equal(r.phase, 'lobby');
  r.onPlayer(a, { m: 'in', a: 1 }); run(r, 0.1); assert.equal(r.phase, 'intro'); assert.equal(r.match.def.id, MENU[from + 1]);
});
test('minden csavarral végigmennek a karos versenymódok', () => {
  for (const def of GAMES.filter((g) => g.cat === 'vs' && g.pad.kind === 'stick')) for (const tw of Object.keys(TWISTS)) {
    const m = new Match(def, [1, 2, 3, 4].map((id) => ({ id, bot: true })), {}, tw); for (let i = 0; i < 60 * 400 && !m.done; i++) { m.step(1 / 60); if (i % 2) m.snap(); } assert.ok(m.done, `${def.id} ${tw}`);
  }
  const m = new Match(byId.sumo, [{ id: 1 }, { id: 2, bot: true }], {}, 'mirror'); m.input(1, { x: 1, y: 0 }); assert.equal(m.P[0].in.x, -1);
});
