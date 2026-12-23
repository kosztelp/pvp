import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import marble, { LEVELS } from '../docs/engine/games/marble.js';
const mk = (n, bot) => new Match(marble, Array.from({ length: n }, (_, i) => ({ id: i, bot })));
test('Mérnökök: minden pálya teljesíthető, tükrözve is', () => { for (let k = 0; k < LEVELS.length; k++) for (const n of [1, 3, 8]) for (const f of [false, true]) { const g = mk(n, true); g.game.play(k, f); while (!g.done && g.t < 90) { g.step(1 / 60); g.ev.length = 0; } assert.ok(g.win, `${LEVELS[k].nm}, ${n} fő, tükrözve: ${f}`); } });
test('Mérnökök: sín nélkül egyik pálya sem megy magától', () => { for (let k = 0; k < LEVELS.length; k++) { const g = mk(1); g.game.play(k, false); while (!g.done && g.t < 90) { g.step(1 / 60); g.ev.length = 0; } assert.equal(g.win, false, LEVELS[k].nm); } });
test('Mérnökök: a tiltott részben nem marad sín', () => { const k = LEVELS.findIndex((l) => l.nm === 'Huzat'), g = mk(1); g.game.play(k, false); g.game.msg(g.P[0], { m: 'line', l: [100, 300, 1500, 400] }); const ln = g.P[0].ln; assert.equal(ln.length, 2); for (const l of ln) for (let i = 0; i < l.length; i += 2) assert.ok(l[i] <= 640 || l[i] >= 960); });
