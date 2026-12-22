import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import { GAMES } from '../docs/engine/games/index.js';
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
