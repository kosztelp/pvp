import { Match, TWISTS } from './match.js';
import { GAMES, byId, catalog } from './games/index.js';
import { cleanArt, randomArt } from '../art.js';
import { shuffle } from './lib.js';

const NONAME = 'Névtelen';
export const MAX_PLAYERS = 8, CUP_ROUNDS = 5;
const DT = 1 / 60, INTRO = 6, RESULT = 14, REPLAY = 5, GONE_MS = 45_000;
const CUP_POINTS = [5, 3, 2, 1];
const BOTS = ['Vektor', 'Nova', 'Orion', 'Kobalt', 'Ónix', 'Delta', 'Viper', 'Rubin', 'Titán', 'Echo'];
const send = (ws, m) => { if (ws.readyState === 1) ws.send(typeof m === 'string' ? m : JSON.stringify(m)); };

/** A menü sorrendje. */
export const MENU = ['cup', ...GAMES.map((g) => g.id), 'random'];

export class Room {
  constructor(code) {
    this.code = code; this.players = []; this.screens = new Set(); this.phase = 'lobby'; this.left = 0; this.acc = 0; this.n = 0;
    this.cup = null; this.result = null; this.lastUsed = Date.now(); this.seq = 1; this.sel = 'sumo'; this.twists = true; this.twist = null; this.paused = false; this.botLv = 1; this.runs = 0; this.mkLobby();
  }
  get cap() { return this.players.find((p) => !p.bot && p.ws)?.id ?? null; }
  hooks() { const f = (k) => (id, v) => { const p = this.players.find((q) => q.id === id); if (p?.ws) send(p.ws, k(v)); }; return { boss: (id) => id === this.cap, nav: (d) => { this.sel = MENU[(MENU.indexOf(this.sel) + d + MENU.length) % MENU.length]; this.sync(); }, launch: () => this.launch(), buzz: f((ms) => ({ m: 'buzz', ms })), pad: f((pad) => ({ m: 'pad', pad })) }; }
  mkLobby() { this.match = new Match(byId.lobby, this.players, this.hooks()); this.matchIds = this.players.map((p) => p.id); }

  // --- kapcsolatok ---
  addScreen(ws, info) {
    this.screens.add(ws); this.lastUsed = Date.now(); send(ws, { m: 'room', code: this.code, games: catalog, ...info });
    for (const p of this.players) send(ws, { m: 'art', id: p.id, art: p.art });
    send(ws, this.state()); send(ws, this.scene());
  }
  join(ws, { token, name, art, rank }) {
    this.lastUsed = Date.now();
    let p = typeof token === 'string' && token ? this.players.find((q) => q.token === token) : null;
    if (p) { if (p.ws && p.ws !== ws) { send(p.ws, { m: 'bye', why: 'Ezt a játékost egy másik ablakban nyitottad meg.' }); p.ws.player = null; p.ws.close(); } p.ws = ws; }
    else {
      if (this.players.length >= MAX_PLAYERS) { const b = this.players.findLast((q) => q.bot); if (!b || this.phase !== 'lobby') return send(ws, { m: 'bye', why: 'Tele van a szoba (8 játékos fér bele).' }); this.drop(b); }
      p = this.make({ bot: false, name: cleanName(name), art: cleanArt(art) || randomArt() }); p.ws = ws; p.token = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    ws.player = p; p.lost = 0; p.rank = cleanRank(rank);
    send(ws, { m: 'you', id: p.id, c: p.c, token: p.token, name: p.name, art: p.art, code: this.code, games: catalog }); this.sync(); this.sendPad(p); return p;
  }
  make({ bot, name, art }) {
    let c = 0; while (this.players.some((q) => q.c === c)) c++;
    const p = { id: this.seq++, bot, lv: this.botLv, name: name === NONAME ? `${c + 1}. játékos` : name, art, c, pts: 0, cup: 0 }; this.players.push(p); this.toScreens({ m: 'art', id: p.id, art: p.art });
    if (this.phase === 'lobby') { const m = new Match(byId.lobby, [p]).P[0]; m.i = this.match.P.length; this.match.game.place(m); this.match.P.push(m); this.matchIds.push(p.id); }
    return p;
  }
  drop(p) {
    this.players = this.players.filter((q) => q !== p);
    if (this.phase === 'lobby') { this.match.P.splice(this.match.P.findIndex((q) => q.id === p.id), 1); this.match.P.forEach((q, i) => (q.i = i)); this.matchIds = this.match.P.map((q) => q.id); }
  }
  addBot() {
    if (this.players.length >= MAX_PLAYERS) return null;
    const free = BOTS.filter((n) => !this.players.some((p) => p.name === n)); return this.make({ bot: true, name: shuffle(free)[0], art: randomArt(Math.random, true) });
  }
  close(ws) { this.screens.delete(ws); this.lastUsed = Date.now(); const p = ws.player; if (p && p.ws === ws) { p.ws = null; p.lost = Date.now(); const m = this.match.P.find((q) => q.id === p.id); if (m) m.in = { x: 0, y: 0, a: 0, b: 0 }; this.sync(); } }

  // --- üzenetek ---
  onPlayer(ws, m) {
    const p = ws.player; if (!p) return;
    if (m.m === 'in') { if (this.phase !== 'intro') this.match.input(p.id, m); if (this.paused) for (const q of this.match.P) q.hit.a = q.hit.b = 0; return; } // szünetben a gombnyomás nem gyűlik, de az elengedés számít
    if (m.m === 'rank') { p.rank = cleanRank(m.rank); return this.sync(); }
    if (m.m === 'look') { p.name = cleanName(m.name); const a = cleanArt(m.art); if (a) { p.art = a; this.toScreens({ m: 'art', id: p.id, art: a }); } return this.sync(); }
    if (m.m === 'leave') { p.ws = null; ws.player = null; if (this.phase === 'lobby') this.drop(p); else p.lost = 1; return this.sync(); }
    if (m.m === 'cmd') { if (p.id === this.cap) this.cmd(m); return; }
    if (this.phase === 'play' && !this.paused) this.match.message(p.id, m);
  }
  launch() { const s = this.sel; this.cmd(s === 'cup' || s === 'random' ? { c: s } : { c: 'start', id: s }); }
  cmd(m) {
    if (this.phase === 'lobby') {
      if (m.c === 'start' && byId[m.id] && m.id !== 'lobby') { this.sel = m.id; this.start(byId[m.id]); }
      else if (m.c === 'random') { this.sel = 'random'; this.start(shuffle(GAMES)[0]); }
      else if (m.c === 'sel' && MENU.includes(m.id)) { this.sel = m.id; this.sync(); }
      else if (m.c === 'twists') { this.twists = !this.twists; this.sync(); }
      else if (m.c === 'cup') { this.sel = 'cup'; this.players.forEach((p) => (p.cup = 0)); this.cup = { n: 0, list: shuffle(GAMES.filter((g) => g.cat === 'vs')).slice(0, CUP_ROUNDS) }; this.start(this.cup.list[0]); }
      else if (m.c === 'bot+') { this.addBot(); this.sync(); }
      else if (m.c === 'level') { const b = this.players.find((p) => p.bot && p.id === m.id); if (b) { this.botLv = b.lv = (b.lv + 1) % 3; this.sync(); } } // a következő új bot is ilyen lesz
      else if (m.c === 'bot-') { const b = this.players.findLast((p) => p.bot); if (b) { this.drop(b); this.sync(); } }
    } else if (m.c === 'quit') this.toLobby();
    else if (m.c === 'pause' || m.c === 'resume') { const v = m.c === 'pause'; if (v !== this.paused) { this.paused = v; this.sync(); } }
    else if (m.c === 'restart') { if (this.phase === 'intro' || this.phase === 'play') this.start(this.match.def); }
    else if (m.c === 'next' && this.phase === 'result') { if (this.left > RESULT) { this.left = RESULT; this.sync(); } else this.next(); } // előbb a visszajátszást ugorja át
    else if (m.c === 'next' && this.phase === 'podium') this.toLobby();
  }

  // --- menetek ---
  start(def) {
    this.sweep(true); if (!this.players.length) return this.sync();
    if (def.cat === 'vs' && this.players.length < 2) this.addBot();
    if (def.even && this.players.length % 2) this.addBot();
    this.phase = 'intro'; this.paused = false; this.left = INTRO; this.result = null; const list = def.teams ? shuffle(this.players) : this.players;
    const can = this.twists && def.cat === 'vs' && def.pad.kind === 'stick'; this.twist = can && Math.random() < (this.cup ? 0.6 : 0.35) ? shuffle(Object.keys(TWISTS))[0] : null;
    this.match = new Match(def, list, this.hooks(), this.twist); this.matchIds = list.map((p) => p.id); this.sync(); this.toScreens(this.scene()); this.players.forEach((p) => this.sendPad(p));
  }
  end() {
    const { match } = this, coop = match.def.cat === 'coop'; this.phase = 'result'; this.left = RESULT + (match.def.replay === false ? 0 : REPLAY);
    const rank = match.ranking().map((r) => { const pts = coop ? (match.win ? 3 : 0) : CUP_POINTS[r.place - 1] ?? 0; const p = this.players.find((q) => q.id === r.id); if (p) { p.pts += pts; if (this.cup) p.cup += pts; } return { ...r, pts }; });
    this.result = { key: `${this.code}-${Date.now().toString(36)}-${++this.runs}`, map: match.game.init?.()?.map?.id ?? null, coop, win: match.win, note: match.note, rank }; this.sync(); this.players.forEach((p) => this.sendPad(p));
  }
  next() {
    if (!this.cup) return this.toLobby();
    if (++this.cup.n < this.cup.list.length) return this.start(this.cup.list[this.cup.n]);
    this.phase = 'podium'; this.paused = false; this.left = 25; this.sync(); this.players.forEach((p) => this.sendPad(p));
  }
  toLobby() { this.phase = 'lobby'; this.paused = false; this.cup = null; this.result = null; this.twist = null; this.sweep(); this.mkLobby(); this.sync(); this.toScreens(this.scene()); this.players.forEach((p) => this.sendPad(p)); }
  /** Rég lecsatlakozottak eltávolítása (menet közben nem nyúlunk a névsorhoz). */
  sweep(now) { const t = Date.now(); for (const p of this.players.filter((q) => !q.bot && !q.ws && q.lost && (now || t - q.lost > GONE_MS))) this.drop(p); }

  // --- kimenő adatok ---
  sendPad(p) {
    if (!p.ws) return; const q = this.match.P.find((x) => x.id === p.id); let pad;
    if (this.phase === 'result' || this.phase === 'podium') pad = { kind: 'wait', why: this.phase };
    else if (!q) pad = { kind: 'wait', why: 'late' }; else pad = this.match.game.padFor?.(q) ?? this.match.def.pad;
    send(p.ws, { m: 'pad', pad });
  }
  state() {
    return { m: 'st', phase: this.phase, paused: this.paused, cap: this.cap, game: this.match.def.id, left: Math.ceil(this.left), sel: this.sel, twists: this.twists, twist: this.twist && [this.twist, ...TWISTS[this.twist]], ids: this.matchIds, result: this.result, replay: this.phase === 'result' && this.left > RESULT,
      cup: this.cup && { n: this.cup.n + 1, of: this.cup.list.length }, players: this.players.map((p) => ({ id: p.id, name: p.name, c: p.c, bot: p.bot, lv: p.lv, rank: p.rank ?? 1, on: p.bot || !!p.ws, pts: p.pts, cup: p.cup })) };
  }
  scene() { return { m: 'scene', game: this.match.def.id, ids: this.matchIds, init: this.match.game.init?.() ?? {} }; }
  toScreens(m) { const s = JSON.stringify(m); for (const w of this.screens) send(w, s); }
  sync() { const s = JSON.stringify(this.state()); for (const w of this.screens) send(w, s); for (const p of this.players) if (p.ws) send(p.ws, s); }

  tick(dt) {
    if (!this.screens.size) return; // képernyő nélkül áll az idő
    if (this.paused) { this.acc = 0; return; }
    this.acc = Math.min(this.acc + dt, 0.1);
    while (this.acc >= DT) {
      this.acc -= DT; this.n++;
      if (this.phase === 'lobby' || this.phase === 'play') this.match.step(DT);
      else { const rep = this.phase === 'result' && this.left > RESULT; this.left -= DT; if (rep && this.left <= RESULT) { this.left = RESULT; this.sync(); } if (this.left <= 0) { if (this.phase === 'intro') { this.phase = 'play'; this.sync(); } else if (this.phase === 'result') this.next(); else this.toLobby(); } }
      if (this.n % 2 === 0 && this.phase !== 'result' && this.phase !== 'podium') this.toScreens({ m: 's', k: this.n, ...this.match.snap() });
      if (this.phase === 'play' && this.match.done) { this.toScreens({ m: 's', k: this.n, ...this.match.snap() }); this.end(); }
      if (this.n % 300 === 0 && this.phase === 'lobby') { const k = this.players.length; this.sweep(); if (k !== this.players.length) this.sync(); }
    }
  }
}
const cleanRank = (v) => (Number.isInteger(v) && v > 0 && v < 100 ? v : 1);
export const cleanName = (s) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 12) : '') || NONAME;
