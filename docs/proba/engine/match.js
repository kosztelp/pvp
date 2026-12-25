import { W, H, R, R1, rand } from './lib.js';

/** Csavarok: egy-egy menetre érvényes meglepetésszabály. */
export const TWISTS = { turbo: ['Turbó', 'Minden másfélszeres tempóban megy.'], dark: ['Áramszünet', 'Csak a saját fényetek világít.'], mirror: ['Tükör', 'Fordítva működik az irányítás.'] };

/** Egy lejátszott menet. A játékmódok ezt kapják meg `g` néven. */
export class Match {
  constructor(def, roster, hooks = {}, twist = null) {
    this.twist = twist; this.map = def.map ?? null;
    this.def = def; this.W = W; this.H = H; this.hooks = hooks;
    this.t = 0; this.done = false; this.ev = []; this.win = null; this.note = '';
    this.P = roster.map((r, i) => ({
      id: r.id, bot: !!r.bot, lv: r.lv ?? 1, i, in: { x: 0, y: 0, a: 0, b: 0 }, hit: { a: 0, b: 0 }, was: { a: 0, b: 0 },
      score: 0, label: null, x: W / 2, y: H / 2, vx: 0, vy: 0, r: 36, face: 1, dir: 0,
    }));
    this.game = def.create(this);
  }
  fx(k, x, y, c = -1) { if (this.ev.length < 60) this.ev.push([k, R(x), R(y), c]); }
  buzz(p, ms = 60) { if (!p.bot) this.hooks.buzz?.(p.id, ms); }
  pad(p, msg) { if (!p.bot) this.hooks.pad?.(p.id, msg); }
  /** Kooperatív vége: nyertek-e, és egy mondat az eredményről. */
  finish(win = null, note = '') { if (this.done) return; this.done = true; this.win = win; this.note = note; }
  input(id, m) {
    const p = this.P.find((q) => q.id === id);
    if (!p || p.bot) return;
    const n = (v) => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);
    const flip = this.twist === 'mirror' ? -1 : 1; p.in.x = n(m.x) * flip; p.in.y = n(m.y) * flip;
    for (const k of ['a', 'b']) { const v = m[k] ? 1 : 0; if (v && !p.in[k]) p.hit[k] = 1; p.in[k] = v; }
  }
  /** A könnyű bot késve, pontatlanul és lassabban reagál, a nehéz teljes erővel megy. */
  human(p, dt) {
    const l = Math.hypot(p.in.x, p.in.y);
    if (p.lv === 2 && l > 0.6) { p.in.x /= l; p.in.y /= l; }
    if (p.lv !== 0) return; if ((p.lag = (p.lag ?? 0) - dt) <= 0) { p.lag = rand(0.16, 0.34); const e = rand(-0.4, 0.4), c = Math.cos(e) * 0.82, s = Math.sin(e) * 0.82; p.late = [p.in.x * c - p.in.y * s, p.in.x * s + p.in.y * c]; }
    [p.in.x, p.in.y] = p.late;
  }
  message(id, m) { const p = this.P.find((q) => q.id === id); if (p) this.game.msg?.(p, m); }
  step(dt) {
    if (this.done) return;
    if (this.twist === 'turbo') dt *= 1.4;
    this.t += dt;
    for (const p of this.P) if (p.bot) {
      p.in.a = p.in.b = 0;
      this.game.bot?.(p, dt); this.human(p, dt);
      for (const k of ['a', 'b']) { if (p.in[k] && !p.was[k]) p.hit[k] = 1; p.was[k] = p.in[k]; }
    }
    this.game.step(dt);
    for (const p of this.P) p.hit.a = p.hit.b = 0;
    if (!this.done && this.def.time && this.t >= this.def.time) { if (this.game.timeout) this.game.timeout(); this.finish(this.win, this.note); }
  }
  snap() {
    const s = {
      l: this.def.time ? Math.max(0, Math.ceil(this.def.time - this.t)) : null,
      p: this.P.map((p) => ({ i: p.i, x: R1(p.x), y: R1(p.y), f: p.face, ...this.game.pl?.(p) })),
      s: this.P.map((p) => p.label ?? p.score), ...this.game.snap?.(), ev: this.ev,
    };
    this.ev = [];
    return s;
  }
  /** Helyezések; azonos pont = azonos hely. */
  ranking() {
    const o = [...this.P].sort((a, b) => b.score - a.score);
    let place = 0;
    return o.map((p, i) => { if (!i || o[i - 1].score !== p.score) place = i + 1; return { id: p.id, place, label: String(p.label ?? p.score) }; });
  }
}
