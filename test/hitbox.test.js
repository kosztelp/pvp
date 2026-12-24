import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import { byId } from '../docs/engine/games/index.js';
import { bumpCaps } from '../docs/engine/lib.js';
const car = (x, y, h = 0, vx = 0) => ({ x, y, h, r: 18, len: 24, vx, vy: 0 });
const duel = (id, map) => { const g = new Match({ ...byId[id], map }, [{ id: 1 }, { id: 2 }]); for (const p of g.P) p.inv = 0; return g; };
test('Nagydíj: az autó alakja ütközik, nem egy kör', () => {
  assert.equal(bumpCaps(car(0, 0), car(0, 38)), null); // egymás mellett elférnek
  assert.ok(bumpCaps(car(0, 0), car(0, 34))); assert.ok(bumpCaps(car(0, 0), car(80, 0))); assert.equal(bumpCaps(car(0, 0), car(86, 0)), null);
  assert.ok(bumpCaps(car(0, 0), car(0, 55, Math.PI / 2))); // T alakban
  assert.ok(bumpCaps(car(0, 0), car(5, 5, Math.PI / 2))); const a = car(0, 0, 0, 300), b = car(80, 0); assert.equal(Math.round(bumpCaps(a, b).v), 300); assert.ok(b.vx > a.vx);
});
test('Kiütés: csak az ív talál el, hátrafelé nem', () => {
  const swing = (dx) => { const g = duel('brawl', 'egy'), [p, e] = g.P; Object.assign(p, { x: 800, y: 652, face: 1 }); Object.assign(e, { x: 800 + dx, y: 652 }); g.input(p.id, { b: 1 }); g.step(1 / 60); return e.dmg > 0; };
  assert.ok(swing(110)); assert.ok(!swing(145)); assert.ok(!swing(-60)); assert.ok(swing(10));
});
test('Gombfoci: a kapufáról lepattan, a gólhoz át kell érnie a vonalon', () => {
  const shoot = (ty) => { // rúgás a középpontból a jobb kapu (1490, ty) pontja felé
    const g = duel('soccer', 'klasszikus'), [p, q] = g.P, a = Math.atan2(ty - 470, 1490 - 800), c = Math.cos(a), s = Math.sin(a); Object.assign(p, { x: 800 - c * 70, y: 470 + -s * 70 }); Object.assign(q, { x: 200, y: 800 });
    g.input(p.id, { x: c, y: s, a: 1 }); let max = 0, before = 0; for (let i = 0; i < 90; i++) { g.step(1 / 60); g.input(p.id, {}); const n = g.snap(); if (n.g[0] || n.g[1]) return { goal: n.g, x: n.o[0].x, before }; before = n.o[0].x; max = Math.max(max, before); } return { goal: null, max };
  };
  const hit = shoot(470); assert.deepEqual(hit.goal, [1, 0]); assert.ok(hit.x >= 1516); const post = shoot(340); assert.equal(post.goal, null); assert.ok(post.max < 1490);
});
test('Perem: a legdurvább összecsapás sem lő ki senkit', () => {
  const crash = (va, vb, arm) => { const g = duel('sumo', 'korong'), [p, q] = g.P; Object.assign(p, { x: 765, y: 470, vx: va, vy: 0, dash: 0.3 }); Object.assign(q, { x: 845, y: 470, vx: vb, vy: 0, arm }); g.step(1 / 600); return q.vx - vb; };
  assert.ok(crash(1500, -1500, 0) <= 1010); assert.ok(crash(1500, 0, 0) <= 1010); assert.ok(crash(300, 0, 0) > 300); // a kisebb lökés ereje megmarad
});
test('Tűzpárbaj: a pálya hosszában oldalra lépve ki lehet térni a lövedék elől', () => {
  const shot = (dodge) => { const g = duel('shooter', 'kapuk'), [p, q] = g.P; Object.assign(p, { x: 140, y: 60, dir: 0, inv: 0 }); Object.assign(q, { x: 500, y: 60, inv: 0 }); g.input(p.id, { a: 1 }); g.step(1 / 60); g.input(p.id, {}); for (let i = 0; i < 90; i++) { if (dodge && i > 15) g.input(q.id, { y: 1 }); g.step(1 / 60); } return q.hp; }; // negyed másodperc reakcióidővel
  assert.equal(shot(false), 2); assert.equal(shot(true), 3);
});
test('Gombfoci: a gombok a kereten belül maradnak, a labda nem ragad a sarokba', () => {
  const g = new Match(byId.soccer, [1, 2, 3, 4, 5, 6, 7, 8].map((id) => ({ id, bot: true }))), [X0, X1, Y0, Y1, , , CR] = g.game.init().f;
  const out = (o, r) => { const dx = Math.max(X0 + CR - o.x, 0, o.x - X1 + CR), dy = Math.max(Y0 + CR - o.y, 0, o.y - Y1 + CR); return Math.max(X0 + r - o.x, o.x + r - X1, Y0 + r - o.y, o.y + r - Y1, dx && dy ? Math.hypot(dx, dy) + r - CR : -9); };
  let worst = -99, ref = null, still = 0, longest = 0; for (let i = 0; i < 6000 && !g.done; i++) { g.step(1 / 60); for (const p of g.P) worst = Math.max(worst, out(p, p.r)); const b = g.game.snap().o[0]; if (!ref || Math.hypot(b.x - ref.x, b.y - ref.y) > 40) { ref = b; still = 0; } else longest = Math.max(longest, ++still); }
  assert.ok(worst < 1, `kilóg ${worst.toFixed(1)} képpontot`); assert.ok(longest < 60 * 6, `${longest / 60} mp-ig állt`);
});
