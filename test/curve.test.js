import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import { byId } from '../docs/engine/games/index.js';
test('Fénycsík: a vonal csak ugráskor szakad meg', () => {
  const g = new Match({ ...byId.curve, map: 'ures' }, [{ id: 1 }, { id: 2, bot: true }, { id: 3, bot: true }]), last = {}, gaps = [0, 0, 0], jumps = [0, 0, 0], was = [0, 0, 0]; let all = 0;
  for (let i = 0; i < 60 * 60 && !g.done; i++) {
    g.input(1, { x: Math.cos(i / 40), y: Math.sin(i / 40), a: i % 200 < 5 ? 1 : 0 }); g.step(1 / 60); const s = g.snap(); if (s.cl) { for (const k in last) delete last[k]; gaps.fill(0); jumps.fill(0); was.fill(0); }
    s.p.forEach((p, k) => { if (p.j && !was[k]) { jumps[k]++; all++; } was[k] = p.j; });
    for (const [k, a, b, x, y] of s.n) { if (last[k] && (last[k][0] !== a || last[k][1] !== b)) { gaps[k]++; assert.ok(gaps[k] <= jumps[k], 'ugrás nélkül szakadt meg'); assert.ok(Math.hypot(a - last[k][0], b - last[k][1]) > 40, 'át lehet férni rajta'); } last[k] = [x, y]; }
  }
  assert.ok(all > 0);
});
test('Fénycsík: a kar remegése nem töri meg a vonalat', () => {
  const g = new Match({ ...byId.curve, map: 'ures' }, [{ id: 1 }, { id: 2 }]); for (let i = 0; i < 40; i++) { g.step(1 / 60); g.snap(); } const [p] = g.P; Object.assign(p, { x: 300, y: 450, dir: 0, lx: null, ghost: 9 }); Object.assign(g.P[1], { x: 300, y: 800, dir: 0, lx: null }); g.input(2, { x: 1 }); const hs = [];
  for (let i = 0; i < 90; i++) { const e = i % 2 ? 0.12 : -0.12; g.input(1, { x: Math.cos(e), y: Math.sin(e) }); g.step(1 / 60); for (const [k, a, b, x, y] of g.snap().n) if (k === 0) hs.push(Math.atan2(y - b, x - a)); }
  assert.ok(hs.length > 20); assert.ok(hs.every((h) => Math.abs(h) < 0.05), `${Math.max(...hs.map(Math.abs))}`);
});
const solo = () => { const g = new Match({ ...byId.curve, map: 'ures' }, [{ id: 1 }, { id: 2 }, { id: 3 }]); for (let i = 0; i < 25; i++) { g.step(1 / 60); g.snap(); } g.P.forEach((p, i) => Object.assign(p, { x: 300, y: 200 + i * 250, dir: 0, lx: null })); return g; };
const give = (g, k) => { const [p] = g.P; for (let i = 0; i < 60 * 4 && !g.snap().it.length; i++) { g.P.forEach((q, j) => Object.assign(q, { x: 300 + (i % 60), y: 200 + j * 250, dir: 0, lx: null, ghost: 1, over: 0 })); g.step(1 / 60); } return p; };
test('Fénycsík: megjelennek a jelek, és felvehetők', () => {
  const seen = new Set(); for (let r = 0; r < 60 && seen.size < 6; r++) { const g = solo(), p = give(g), it = g.snap().it[0]; assert.ok(it); Object.assign(p, { x: it[0], y: it[1], lx: null, ghost: 1 }); g.step(1 / 60); const s = g.snap(); assert.equal(s.got[0][1], it[2]); seen.add(it[2]); const u = s.p.map((q) => q.u);
    if (it[2] === 'shield') assert.ok(u[0] & 1); if (it[2] === 'fat') assert.ok(u[0] & 4); if (it[2] === 'slow') assert.ok(!(u[0] & 8) && u[1] & 8 && u[2] & 8); if (it[2] === 'dizzy') assert.ok(!(u[0] & 16) && u[1] & 16); if (it[2] === 'erase') assert.ok(s.cl); }
  assert.equal(seen.size, 6);
});
test('Fénycsík: a pajzs egyszer megvéd a faltól, másodszor már nem', () => {
  const g = solo(), [p] = g.P; Object.assign(p, { x: 40, y: 450, dir: Math.PI, shield: 1, lx: null }); for (let i = 0; i < 20; i++) g.step(1 / 60); assert.equal(p.out, 0); assert.ok(Math.cos(p.dir) > 0.9); assert.equal(p.shield, 0); Object.assign(p, { x: 40, dir: Math.PI }); let out = 0; for (let i = 0; i < 20; i++) { g.step(1 / 60); if (g.ev.some((e) => JSON.stringify(e).includes('boom'))) out = 1; } assert.equal(out, 1); // a kör közben újraindulhat, ezért az eseményt nézzük
});
