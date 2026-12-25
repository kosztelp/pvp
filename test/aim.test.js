import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import { byId } from '../docs/engine/games/index.js';
import { lockOn } from '../docs/engine/lib.js';
const P = (o) => ({ x: 800, y: 450, r: 34, dir: 0, in: { x: 0, y: 0 }, ...o }), E = (x, y) => ({ x, y, r: 30, vx: 0, vy: 0 });
test('célzás: a húzás iránya dönt két egyforma távoli ellenfél közt, közel lévő viszont előrébb jön', () => {
  const l = E(500, 450), r = E(1100, 450); assert.equal(lockOn(P({ in: { x: -1, y: 0 } }), [l, r]), l); assert.equal(lockOn(P({ in: { x: 1, y: 0 } }), [l, r]), r); assert.equal(lockOn(P(), [l, r]), r, 'elengedett karral a nézési irány számít');
  const near = E(700, 450); assert.equal(lockOn(P({ in: { x: 1, y: 0 } }), [near, E(1500, 450)]), near); assert.equal(lockOn(P({ in: { x: 1, y: 0 } }), [near], { cone: 1 }), null); assert.equal(lockOn(P(), []), null);
});
const shoot = (at, stick, foe) => { const g = new Match({ ...byId.shooter, map: 'kapuk' }, [{ id: 0 }, { id: 1 }]), [p, q] = g.P; Object.assign(p, { ...at, inv: 0, vx: 0, vy: 0 }); Object.assign(q, { ...foe, inv: 0, vx: 0, vy: 0 }); g.input(0, { ...stick, a: 1 }); g.step(1 / 60); const b = g.snap().o[0]; g.step(1 / 60); const c = g.snap().o[0]; return Math.atan2(c.y - b.y, c.x - b.x); };
test('Tűzpárbaj: 60 fokon belül az ellenfélre céloz, azon kívül és fal mögé nem', () => {
  const at = { x: 800, y: 300, dir: 0 }, foe = { x: 1100, y: 150 }, to = Math.atan2(-150, 300); assert.ok(Math.abs(shoot(at, { x: 1, y: 0 }, foe) - to) < 0.06); assert.ok(Math.abs(Math.abs(shoot({ ...at, dir: Math.PI }, { x: -1, y: 0 }, foe)) - Math.PI) < 0.06, 'háttal nem fordul meg');
  assert.ok(Math.abs(shoot({ x: 340, y: 450, dir: 0.3 }, { x: Math.cos(0.3), y: Math.sin(0.3) }, { x: 620, y: 450 }) - 0.3) < 0.3 && Math.abs(shoot({ x: 340, y: 450, dir: 0.3 }, { x: Math.cos(0.3), y: Math.sin(0.3) }, { x: 620, y: 450 })) > 0.15, 'a fal takar');
});
test('Ostrom: menekülés közben is a támadót lövi', () => {
  const g = new Match({ ...byId.horde, map: 'nyilt' }, [{ id: 0 }]), [p] = g.P; let hit = 0; for (let i = 0; i < 60 * 25 && !hit; i++) { p.hp = 4; Object.assign(p, { x: 800, y: 300 }); g.input(0, { x: Math.sin(i / 40), y: Math.cos(i / 40), a: 1 }); g.step(1 / 60); g.ev.length = 0; hit = p.score; } assert.ok(hit > 0);
});
