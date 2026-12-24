import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import { GAMES } from '../docs/engine/games/index.js';
import { MAPS as SHOOT } from '../docs/engine/games/shooter.js';
import { similarity } from '../docs/engine/games/memory.js';
import { cleanArt, randomArt } from '../docs/art.js';

const finite = (v, path = '') => {
  if (typeof v === 'number') assert.ok(Number.isFinite(v), `nem véges szám: ${path}`);
  else if (v && typeof v === 'object') for (const k in v) finite(v[k], `${path}.${k}`);
};
for (const def of GAMES) for (const n of def.cat === 'coop' ? [1, 3, 8] : [2, 4, 8]) test(`${def.id} végigmegy ${n} bottal`, () => {
  const g = new Match(def, Array.from({ length: n }, (_, i) => ({ id: i + 10, bot: true })));
  finite(g.game.init?.()); let i = 0, max = 0;
  while (!g.done && i < 60 * 900) { g.step(1 / 60); if (++i % 2 === 0) { const s = g.snap(); if (i % 60 === 0) { finite(s); max = Math.max(max, JSON.stringify(s).length); } } }
  assert.ok(g.done, 'nem ért véget'); finite(g.snap());
  const r = g.ranking(); assert.equal(r.length, n); assert.equal(r[0].place, 1);
  if (process.env.V) console.log(def.id, n, `${Math.round(g.t)}s`, g.win, g.note, r.map((x) => x.label).join(' | '), `${max}B`);
  if (def.cat === 'vs') assert.ok(g.P.some((p) => p.score > 0), 'senki nem szerzett pontot'); else assert.equal(typeof g.win, 'boolean');
});
test('hasonlóság: azonos rajz jó, firka rossz', () => {
  const sq = [[0, 0, 100, 0, 100, 100, 0, 100, 0, 0]], z = []; for (let i = 0; i < 40; i++) z.push(i % 2 ? 100 : 0, i * 2.5);
  assert.ok(similarity(sq, sq) > 95); assert.ok(similarity([z], sq) < 45); assert.ok(similarity([[50, 50, 60, 60]], sq) < 45); assert.equal(similarity([], sq), 0);
});
test('rajz tisztítása', () => {
  assert.equal(cleanArt(null), null); assert.deepEqual(cleanArt({ s: 99, l: [[77, 900, -5, 1e9], 'x', [0, 5, NaN, 2]] }), { s: 0, l: [[0, 30, 0, 200]] });
  const a = randomArt(); assert.deepEqual(cleanArt(a), a);
});
test('matricák tisztítása', () => {
  const k = [[0, 3, 100, 90, 60, 0.5, 0, 0], [1, 2, 50, 60, 40, 0, 3, 1]]; assert.deepEqual(cleanArt({ s: 1, l: [[0, 5, 1, 2]], k }).k, k);
  assert.deepEqual(cleanArt({ s: 0, l: [], k: [[0, 999, 1, 1, 1, 1, 1, 1], [2, 0], 'x', null, [1, 0, 1e9, NaN, 1e9, 'a', 77, 50]] }).k, [[1, 0, 200, 100, 150, 0, 0, 0]]); assert.equal(cleanArt({ s: 0, l: [], k: Array(50).fill(k[0]) }).k.length, 12);
});
test('Tűzpárbaj: az acél fedezék sosem törik szét', () => {
  for (const m of SHOOT) { const g = new Match({ ...GAMES.find((q) => q.id === 'shooter'), map: m.id }, Array.from({ length: 8 }, (_, i) => ({ id: i, bot: true }))), w = g.game.init().walls, steel = w.map((q, i) => (q[2] > 3 ? i : -1)).filter((i) => i >= 0); assert.ok(steel.length >= 8); while (!g.done && g.t < 200) { g.step(1 / 60); g.ev.length = 0; } const e = g.game.init().walls; for (const i of steel) assert.equal(e[i][2], w[i][2]); }
});
