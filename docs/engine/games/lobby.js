import { stepPlat, clamp, rand } from '../lib.js';
/** Várakozó: a karakterek a füzet alján ugrálnak. */
export default {
  id: 'lobby', name: 'Lobby', cat: 'lobby', bg: '', time: 0, pad: { kind: 'lobby', a: 'Ugrás', b: 'Integetés' },
  create(g) {
    const plats = [{ x: -200, y: 868, w: 2000, solid: 1 }];
    const place = (p) => { p.r = 44; p.x = 130 + p.i * 130; p.y = 700; };
    g.P.forEach(place);
    return {
      place,
      step(dt) { for (const p of g.P) { p.wave = Math.max(0, (p.wave || 0) - dt); if (p.hit.b) { p.wave = 1; g.fx('jump', p.x, p.y, p.i); } stepPlat(g, p, plats, dt, { jump: 640 }); p.x = clamp(p.x, 45, 1090); } },
      pl: (p) => ({ wv: p.wave ? 1 : 0 }),
      bot(p, dt) { p.nt = (p.nt ?? rand(2)) - dt; if (p.nt < 0) { p.nt = rand(1, 4); p.go = Math.random() < 0.5 ? 0 : rand(-0.6, 0.6); if (Math.random() < 0.4) p.in.a = 1; } p.in.x = p.go || 0; },
    };
  },
};
