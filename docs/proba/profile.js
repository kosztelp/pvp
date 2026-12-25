// Fejlődés: tapasztalat, szintek, feloldható alakok és fénycsóvák, kihívások. Minden játékosé a saját eszközén marad.
export const BASE_SHAPES = 5;
/** [szint, 's' alak / 't' fénycsóva, sorszám] */
export const UNLOCKS = [[2, 't', 1], [3, 's', 5], [4, 't', 2], [5, 't', 3], [6, 's', 6], [8, 't', 4], [9, 's', 7], [11, 't', 5], [13, 's', 8], [15, 't', 6], [17, 's', 9], [20, 't', 7]];
/** Ennyi tapasztalat kell az adott szintről a következőre. */
export const need = (lv) => 35 + lv * 15;
export function level(xp) { let lv = 1; while (lv < 99 && xp >= need(lv)) xp -= need(lv++); return { lv, into: xp, of: need(lv) }; }
/** Melyik szinten nyílik meg; az alapkészlet az elsőn. */
export const opensAt = (kind, i) => UNLOCKS.find((u) => u[1] === kind && u[2] === i)?.[0] ?? 1;
export const isOpen = (p, kind, i) => level(p.xp).lv >= opensAt(kind, i);
const keys = (o) => Object.keys(o).length;
/** [azonosító, név, mit kell tenni, hol tart, cél, jutalom] */
export const GOALS = [
  ['elso', 'Első vér', 'Nyerj meg egy menetet.', (p) => p.wins, 1, 30], ['tiz', 'Rutinos', 'Nyerj meg 10 menetet.', (p) => p.wins, 10, 80], ['otven', 'Veterán', 'Játssz 50 menetet.', (p) => p.games, 50, 150],
  ['sorozat', 'Megállíthatatlan', 'Nyerj 3 menetet egymás után.', (p) => p.best, 3, 80], ['sokoldalu', 'Sokoldalú', 'Nyerj 5 különböző versenymódban.', (p) => keys(p.by), 5, 90], ['mester', 'Mindenek ura', 'Nyerj mind a 10 versenymódban.', (p) => keys(p.by), 10, 250],
  ['csapat', 'Összeszokva', 'Teljesíts 5 közös játékot.', (p) => p.coop, 5, 80], ['vadasz', 'Óriásölő', 'Győzd le mind a 4 óriást.', (p) => keys(p.boss), 4, 200], ['bajnok', 'Bajnok', 'Nyerj meg egy kupát.', (p) => p.cups, 1, 120],
  ['csavar', 'Rögtönző', 'Nyerj 3 csavaros menetet.', (p) => p.twist, 3, 70], ['kemeny', 'Gépromboló', 'Nyerj úgy, hogy legalább két nehéz bot is játszik.', (p) => p.hard, 1, 90], ['telt', 'Telt ház', 'Nyerj meg egy 8 fős menetet.', (p) => p.full, 1, 90],
];
const NUMS = ['xp', 'games', 'wins', 'streak', 'best', 'coop', 'cups', 'twist', 'hard', 'full'];
/** Mentett adat ellenőrzése; hiányos vagy hibás tárolóból is használható profilt ad. */
export function profile(raw) {
  const p = { done: [], last: '', by: {}, boss: {} }; for (const k of NUMS) p[k] = Number.isFinite(raw?.[k]) && raw[k] > 0 ? Math.floor(raw[k]) : 0;
  for (const k of ['by', 'boss']) if (raw?.[k] && typeof raw[k] === 'object') for (const q of Object.keys(raw[k]).slice(0, 40)) p[k][q] = 1;
  if (Array.isArray(raw?.done)) p.done = GOALS.map((g) => g[0]).filter((q) => raw.done.includes(q)); if (typeof raw?.last === 'string') p.last = raw.last; return p;
}
/** Egy lezárt menet vagy kupa jutalma. Ugyanazért kétszer nem jár. Visszaadja, mi történt, vagy null. */
export function award(p, st, me) {
  const r = st.result, cup = st.phase === 'podium', key = r?.key && (cup ? `${r.key}-kupa` : r.key), mine = r?.rank.find((x) => x.id === me); if (!key || p.last === key || (!mine && !cup)) return null;
  const before = level(p.xp).lv; let xp = 0; p.last = key;
  if (cup) { const y = st.players.find((q) => q.id === me); if (!y) return null; const won = y.cup > 0 && y.cup === Math.max(...st.players.map((q) => q.cup)); if (won) p.cups++; xp = won ? 60 : 15; }
  else {
    const vs = !r.coop, won = vs ? mine.place === 1 && r.rank.some((x) => x.place > 1) : !!r.win; p.games++; xp = 10 + (won ? 25 : vs ? { 1: 10, 2: 12, 3: 6 }[mine.place] ?? 0 : 0);
    if (won && !vs) { p.coop++; if (st.game === 'boss' && r.map) p.boss[r.map] = 1; }
    if (vs) { p.streak = won ? p.streak + 1 : 0; p.best = Math.max(p.best, p.streak); if (won) { p.wins++; p.by[st.game] = 1; if (st.twist) p.twist++; const list = r.rank.map((x) => st.players.find((q) => q.id === x.id)); if (list.filter((q) => q?.bot && q.lv === 2).length >= 2) p.hard++; if (list.length >= 8) p.full++; } }
  }
  const goals = GOALS.filter((g) => !p.done.includes(g[0]) && g[3](p) >= g[4]); for (const g of goals) { p.done.push(g[0]); xp += g[5]; }
  p.xp += xp; const lv = level(p.xp).lv; return { xp, lv, up: lv > before, goals: goals.map((g) => g[1]), open: UNLOCKS.filter((u) => u[0] > before && u[0] <= lv) };
}
