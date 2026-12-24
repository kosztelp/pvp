import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import { byId } from '../docs/engine/games/index.js';
import { MAPS, nextMap } from '../docs/engine/games/rope-maps.js';
const mk = (n) => { const g = new Match(byId.rope, Array.from({ length: n }, (_, i) => ({ id: i }))); return [g, g.game.init(), ...g.P]; }, run = (g, k) => { for (let i = 0; i < k; i++) g.step(1 / 60); };
/** A második játékos az első pihenő jobb széléről lelóg, az első a peremen áll. */
const dangle = (g, d, a, b) => { const q = d.plats[0]; Object.assign(a, { x: q.x + q.w - 25, y: q.y - 34, vx: 0, vy: 0 }); Object.assign(b, { x: q.x + q.w + 60, y: q.y + 60, vx: 0, vy: 0, ground: null }); return q; };
test('Lánc: a fogó játékos megtartja és felhúzza a lelógót', () => {
  const [g, d, a, b] = mk(2), q = dangle(g, d, a, b); g.input(0, { b: 1, y: 1 }); run(g, 90); assert.ok(a.ground, 'a fogó állva marad'); assert.ok(b.y > q.y + 60 && Math.hypot(a.x - b.x, a.y - b.y) < 262, 'a társ a láncon lóg');
  g.input(0, { b: 1, y: -1 }); let up = 0; for (let i = 0; i < 150; i++) { g.step(1 / 60); if (b.y < q.y - 30) up = 1; } assert.ok(up, 'a húzás felhozza');
});
test('Lánc: a levegőben megfogható a perem, és onnan fel lehet ugrani', () => {
  const [g, d, p] = mk(1), q = d.plats[1]; Object.assign(p, { x: q.x + 60, y: q.y + 30, vx: 0, vy: 50, ground: null }); g.input(0, { b: 1 }); run(g, 20); assert.ok(p.grab); g.input(0, { b: 1, a: 1 }); run(g, 2); g.input(0, {}); run(g, 80); assert.equal(p.ground?.i, 1);
  Object.assign(p, { x: q.x + 60, y: q.y + 30, vx: 0, vy: 50, ground: null }); g.input(0, { b: 1 }); run(g, 60 * 5 + 30); assert.ok(!p.grab || p.grip < 5, 'a fogás elfárad');
});
test('Lánc: mindkét irányban minden szakasz megmászható', () => { for (const n of [1, 3, 8]) { let ok = 0; for (let k = 0; k < 6; k++) { const g = new Match(byId.rope, Array.from({ length: n }, (_, i) => ({ id: i, bot: true }))); while (!g.done && g.t < 400) { g.step(1 / 60); g.ev.length = 0; } ok += g.win ? 1 : 0; } assert.ok(ok >= 4, `${n} fő: ${ok}/6`); } });
test('Lánc: a kart felfelé tolva, Fogás nélkül is lassan felhúzható a lelógó és a lejjebb álló társ', () => {
  let [g, d, a, b] = mk(2), q = dangle(g, d, a, b); g.input(0, { b: 1 }); run(g, 60); const len = () => g.snap().ln[0]; assert.equal(len(), 250, 'a Fogás csak tart'); g.input(0, { y: -1 }); run(g, 30); assert.ok(a.ground && len() < 225 && len() > 170, `fél mp után ${len()}`); let t = 0; while (b.y > q.y - 30 && t++ < 400) g.step(1 / 60); assert.ok(t > 20 && t < 240, `${t / 60} mp`);
  [g, d, a, b] = mk(2); const hi = d.plats[2], lo = d.plats[1], s = lo.x < hi.x ? -1 : 1; Object.assign(a, { x: hi.x + hi.w / 2 + s * 95, y: hi.y - 34, vx: 0, vy: 0 }); Object.assign(b, { x: lo.x + lo.w / 2 - s * 95, y: lo.y - 34, vx: 0, vy: 0 }); run(g, 20); assert.ok(b.ground); g.input(0, { y: -1 }); let up = 0; for (let i = 0; i < 200; i++) { g.step(1 / 60); if (b.y < hi.y - 30) up = 1; } assert.ok(up, 'a lejjebb állót is felhúzza');
});
const on = (id, n = 2, bot = false) => new Match({ ...byId.rope, create(g) { g.map = id; return byId.rope.create(g); } }, Array.from({ length: n }, (_, i) => ({ id: i, bot })));
test('Lánc: minden pálya végigjátszható, és mindegyik sorra kerül ismétlés nélkül', () => {
  for (const m of MAPS) { let ok = 0; for (const n of [2, 5, 8]) { const g = on(m.id, n, true); while (!g.done && g.t < 300) { g.step(1 / 60); g.ev.length = 0; } ok += g.win ? 1 : 0; } assert.ok(ok >= 2, `${m.name}: ${ok}/3`); }
  let prev = null; for (let r = 0; r < 4; r++) { const seen = new Set(); if (!r) while (nextMap.left()) prev = nextMap(true); for (let i = 0; i < MAPS.length; i++) { const q = nextMap(true); assert.notEqual(q, prev); prev = q; seen.add(q.id); } assert.equal(seen.size, MAPS.length); }
});
test('Lánc: jégen továbbcsúszik, de a Fogás megállítja', () => {
  const slide = (b) => { const g = on('jeg', 1), p = g.P[0], q = g.game.init().plats[1]; Object.assign(p, { x: q.x + 60, y: q.y - 34, vx: 0, vy: 0 }); p.x = q.x + 40; run(g, 2); assert.ok(p.ground?.ic); p.vx = 300; const x = p.x; g.input(0, b ? { b: 1 } : {}); run(g, 60); return p.x - x; };
  assert.ok(slide(0) > 70, 'csúszik'); assert.ok(slide(1) < 40, 'megáll');
});
test('Lánc: a szél elsodor, a Fogás megtart; az ütemre tűnő gerenda eltűnik és visszajön', () => {
  const drift = (b) => { const g = on('vihar', 1), p = g.P[0], x = p.x; g.input(0, b ? { b: 1 } : {}); run(g, 60 * 11); return Math.abs(p.x - x); }; assert.ok(drift(0) > 60); assert.ok(drift(1) < 5);
  const g = on('ritmus', 1), q = g.game.init().plats.find((v) => v.bl); let a = 0, b = 0, last = false; for (let i = 0; i < 60 * 12; i++) { g.step(1 / 60); const v = g.snap().gone.includes(q.i); if (v !== last) v ? a++ : b++; last = v; } assert.ok(a >= 2 && b >= 1);
});
