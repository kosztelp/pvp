/** Menü: a játékvezető karja lépteti a listát, az A gombja indít; a többiek jelezhetnek. */
export default {
  id: 'lobby', name: 'Lobby', cat: 'lobby', bg: '', time: 0, pad: { kind: 'lobby', a: 'Indítás', b: 'Jelzés' },
  create(g) {
    const place = (p) => { p.wake = g.t + 0.5; };
    g.P.forEach(place);
    return {
      place,
      step(dt) {
        for (const p of g.P) {
          p.wave = Math.max(0, (p.wave || 0) - dt); if (p.bot || g.t < p.wake) continue; const boss = g.hooks.boss?.(p.id);
          if (p.hit.b || (p.hit.a && !boss)) { p.wave = 0.5; g.fx('shield', 0, 0, p.i); }
          if (!boss) continue; const d = Math.abs(p.in.y) > 0.5 ? Math.sign(p.in.y) : 0;
          if (!d) p.nd = 0; else if (d !== p.nd || g.t >= p.nt) { p.nt = g.t + (d === p.nd ? 0.13 : 0.38); p.nd = d; g.hooks.nav(d); g.fx('tick', 0, 0); }
          if (p.hit.a) { g.hooks.launch(); return; }
        }
      },
      pl: (p) => ({ wv: p.wave ? 1 : 0 }),
    };
  },
};
