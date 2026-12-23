import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../docs/engine/match.js';
import wheel from '../docs/engine/games/wheel.js';

const circle = (r) => Array.from({ length: 21 }, (_, i) => [100 + Math.cos((i / 20) * Math.PI * 2) * r, 100 + Math.sin((i / 20) * Math.PI * 2) * r]).flat();
/** A fej (középpont 40-nel a tengely fölött) mennyire lóg bele a plafonba. */
const inside = (p, [a, b, y, t]) => { const h = p.y - 40, dx = p.x - Math.max(a, Math.min(b, p.x)), dy = h - Math.max(t, Math.min(y, h)); return 36 - Math.hypot(dx, dy); };

test('Terep: a fej sosem lóg a plafonba, a kis kerék átfér, a nagy elakad', () => {
  for (const [r, through] of [[40, true], [58, true], [98, false]]) {
    const g = new Match(wheel, [{ id: 'a' }]), p = g.P[0], c = g.game.init().ceil[0];
    p.x = c[0] - 160; p.y = c[2] + 40; g.message('a', { m: 'wheel', l: circle(r) }); let worst = -99;
    for (let i = 0; i < 60 * 12; i++) { g.step(1 / 60); worst = Math.max(worst, inside(p, c)); }
    assert.ok(worst < 1, `r=${r}: ${worst.toFixed(1)} px a plafonban`);
    assert.equal(p.x > c[1], through, `r=${r}: x=${p.x - c[0]}`);
    if (!through) { g.message('a', { m: 'wheel', l: circle(98) }); for (let i = 0; i < 60 * 12; i++) { g.step(1 / 60); worst = Math.max(worst, inside(p, c)); } assert.ok(p.x > c[1] && worst < 1, 'az új kerék sem jut át'); }
  }
});

test('Terep: célba érés után mindenki megáll a pályán', () => {
  for (let n = 0; n < 6; n++) {
    const g = new Match(wheel, [{ id: 'a', bot: true }, { id: 'b' }]), p = g.P[0], T = g.game.init(); let worst = -99;
    for (let i = 0; i < 60 * 149 && !p.place; i++) { g.step(1 / 60); worst = Math.max(worst, inside(p, T.ceil[0])); }
    assert.ok(p.place, 'a gép nem ért célba'); assert.ok(worst < 1, `fej a plafonban: ${worst}`);
    for (let i = 0; i < 60 * 4; i++) g.step(1 / 60);
    const x = p.x; for (let i = 0; i < 60 * 15; i++) g.step(1 / 60);
    assert.ok(Math.abs(p.x - x) < 5, `még gurul: ${p.x - x}`); assert.ok(x > T.end - 50 && x < T.end + 700, `megállt: ${x - T.end}`);
  }
});
test('Terep: síkon a kis kerék a gyorsabb, a legnagyobb kör nem visz mindent', () => {
  const g = new Match(wheel, [{ id: 'a' }, { id: 'b' }]), [a, b] = g.P; a.x = b.x = -1200; g.message('a', { m: 'wheel', l: circle(98) }); g.message('b', { m: 'wheel', l: circle(50) }); for (let i = 0; i < 60 * 3; i++) g.step(1 / 60); assert.ok(b.x - b.far <= 0 && b.x > a.x + 60, `${a.x} ${b.x}`);
});
