// Játékosok ezen az eszközön: két billentyűzetfél, kontrollerek, érintőképernyő.
import { randomArt, COLORS } from './art.js';
import { far } from './editor.js';
import { INK } from './render.js';
import { profile, level, award } from './profile.js';
const KB = { kb1: { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], a: ['KeyF', 'Space'], b: ['KeyG'], key: 'F', how: 'WASD + F G' }, kb2: { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], a: ['Period', 'Enter', 'NumpadEnter'], b: ['Comma', 'ShiftRight'], key: '.', how: 'nyilak + . ,' } };
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privát mód */ } };
export const DRAWS = ['memo', 'wheel', 'strip'];

export function makeLocal({ open, phase, changed, busy, next, onpad }) {
  const all = new Map(), down = new Set(), tapped = new Set(), hush = new Set(), padWas = new Map(), touch = { x: 0, y: 0, a: 0, b: 0 };
  function join(key) {
    if (all.has(key)) return; const kept = load(`fl-${key}`), p = { key, id: null, c: 0, name: kept?.name || '', art: kept?.art || randomArt(), pad: null, token: null, sent: '', at: 0, was: 0, wasB: 0, live: null, prof: profile(load(`fl-xp-${key}`)), lines: [], round: -1, cx: 0.5, cy: 0.5, mouse: false }; all.set(key, p); wire(p); changed();
  }
  function wire(p) {
    const w = (p.ws = open()), hi = () => w.send(JSON.stringify({ m: 'join', token: p.token, name: p.name, art: p.art, rank: level(p.prof.xp).lv }));
    w.onmessage = (d) => { const m = JSON.parse(d); if (m.m === 'you') Object.assign(p, { id: m.id, c: m.c, token: m.token, name: m.name }), changed(); else if (m.m === 'pad') setPad(p, m.pad); else if (m.m === 'buzz') rumble(p, m.ms); else if (m.m === 'bye') { all.delete(p.key); changed(m.why); } };
    w.onclose = () => { if (all.get(p.key) === p) setTimeout(() => all.get(p.key) === p && wire(p), 1500); }; if (w.readyState === 1) hi(); else w.onopen = hi;
  }
  function leave(key) { const p = all.get(key); if (!p) return; all.delete(key); p.ws.send(JSON.stringify({ m: 'leave' })); setTimeout(() => p.ws.close(), 200); changed(); }
  function look(key, name, art) { const p = all.get(key); if (!p) return; p.name = name; p.art = art; save(`fl-${key}`, { name, art }); p.ws.send(JSON.stringify({ m: 'look', name, art })); changed(); }
  /** Menet végén minden itt ülő játékos megkapja a jutalmát. Visszaadja: [név, mit kapott]. */
  function reward(st) { const out = []; for (const p of all.values()) { const a = p.id !== null && award(p.prof, st, p.id); if (!a) continue; save(`fl-xp-${p.key}`, p.prof); if (a.up) p.ws.send(JSON.stringify({ m: 'rank', rank: a.lv })); out.push([p.name, a]); } return out; }
  function setPad(p, d) { if (p.pad?.kind !== d.kind) { p.live = null; p.lines = []; p.round = -1; p.cx = p.cy = 0.5; } if (d.kind === 'memo') { if (d.round !== p.round) { p.round = d.round; p.lines = []; } if (!d.on) p.live = null; } p.pad = d; changed(); }
  const gpad = (k) => navigator.getGamepads?.()[+k.slice(2)], rumble = (p, ms) => { if (p.key.startsWith('gp')) gpad(p.key)?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: 0.7, weakMagnitude: 0.5 })?.catch?.(() => {}); else if (p.key === 'touch') navigator.vibrate?.(ms); };

  // --- bemenetek ---
  const typing = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) || busy();
  addEventListener('keydown', (e) => {
    if (typing() || e.ctrlKey || e.metaKey || e.altKey) return; const set = Object.keys(KB).find((k) => Object.values(KB[k]).some((v) => Array.isArray(v) && v.includes(e.code))); if (!set) return;
    if ((e.code === 'Space' || e.code === 'Enter') && document.activeElement?.matches?.('button:focus-visible')) return;
    if (e.code.endsWith('Enter') && next()) return e.preventDefault(); if (all.has(set) || KB[set].a.includes(e.code)) e.preventDefault(); if (e.repeat) return; down.add(e.code); tapped.add(e.code); if (!all.has(set) && KB[set].a.includes(e.code)) join(set);
  });
  addEventListener('keyup', (e) => { down.delete(e.code); if (e.code === 'Space' && all.has('kb1') && !document.activeElement?.matches?.('button:focus-visible') && !typing()) e.preventDefault(); }); addEventListener('blur', () => down.clear());
  const any = (l) => (l.some((c) => down.has(c) || tapped.has(c)) ? 1 : 0); // a képkockánál rövidebb érintés is számít
  function read(p) {
    if (p.key === 'touch') return touch; if (KB[p.key]) { const k = KB[p.key]; if (busy()) return { x: 0, y: 0, a: 0, b: 0 }; const x = any(k.r) - any(k.l), y = any(k.d) - any(k.u), l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l, a: any(k.a), b: any(k.b) }; }
    const g = gpad(p.key); if (busy()) hush.add(p.key); if (!g || busy()) return { x: 0, y: 0, a: 0, b: 0 }; const b = (i) => (!hush.has(p.key) && g.buttons[i]?.pressed ? 1 : 0); if (hush.has(p.key) && ![0, 1, 2, 7].some((i) => g.buttons[i]?.pressed)) hush.delete(p.key); // a menüben lenyomott gomb ne lőjön
    let x = g.axes[0] || 0, y = g.axes[1] || 0; const l = Math.hypot(x, y); if (l < 0.22) x = y = 0; else if (l > 1) { x /= l; y /= l; }
    if (b(12) || b(13) || b(14) || b(15)) { x = b(15) - b(14); y = b(13) - b(12); const q = Math.hypot(x, y) || 1; x /= q; y /= q; } return { x, y, a: b(0) | b(7), b: b(1) | b(2) };
  }
  let padCount = -1;
  function pads() {
    const gs = [...(navigator.getGamepads?.() || [])].filter((g) => g?.connected); if (gs.length !== padCount) { padCount = gs.length; changed(); }
    for (const g of gs) { const k = `gp${g.index}`, a = g.buttons[0]?.pressed, st = g.buttons[9]?.pressed, w = padWas.get(k) || {}; if (a && !w.a && !all.has(k) && !busy()) join(k); const on = (i) => g.buttons[i]?.pressed, b = on(1), dy = on(13) || g.axes[1] > 0.6 ? 1 : on(12) || g.axes[1] < -0.6 ? -1 : 0, dx = on(15) || g.axes[0] > 0.6 ? 1 : on(14) || g.axes[0] < -0.6 ? -1 : 0; onpad({ a: a && !w.a, b: b && !w.b, st: st && !w.st, dy: dy !== w.dy ? dy : 0, dx: dx !== w.dx ? dx : 0 }); padWas.set(k, { a, b, st, dy, dx }); }
  }

  // --- rajzolás kurzorral vagy egérrel ---
  const pt = (p, r) => { const strip = p.pad.kind === 'strip'; return [strip ? p.pad.x + p.cx * p.pad.w : p.cx * 200, p.cy * (strip ? p.pad.H : 200)].map((v) => Math.round(v * 10) / 10); };
  function begin(p) { if (p.pad.kind === 'memo' && !p.pad.on) return; p.live = p.pad.kind === 'memo' ? [0, 7, ...pt(p)] : pt(p); }
  function extend(p) { if (!p.live) return; const q = pt(p), strip = p.pad.kind === 'strip'; if (p.live.length < (strip ? 238 : 700) && far(p.live, ...q, strip ? 14 : 2.5)) p.live.push(...q); }
  function finish(p) { const l = p.live; p.live = null; if (!l) return; const say = (m) => p.ws.send(JSON.stringify(m)); if (p.pad.kind === 'memo') { p.lines.push(l); say({ m: 'draw', l: p.lines }); } else if (p.pad.kind === 'wheel') { if (l.length >= 6) say({ m: 'wheel', l }); } else if (l.length >= 4) say({ m: 'line', l }); }
  const ready = (p) => { if (p.pad.btn) { finish(p); p.ws.send(JSON.stringify({ m: 'ok' })); } };
  function undo(p) { if (p.live) { p.live = null; return; } if (p.pad.kind === 'strip') p.ws.send(JSON.stringify({ m: 'undo' })); else if (p.pad.kind === 'memo' && p.pad.on) { p.lines.pop(); p.ws.send(JSON.stringify({ m: 'draw', l: p.lines })); } }

  let last = performance.now();
  /** Képkockánként egyszer. */
  function update() {
    const n = performance.now(), dt = Math.min(0.05, (n - last) / 1000); last = n; pads();
    for (const p of all.values()) {
      if (!p.pad || p.id === null) continue; const i = read(p);
      if (DRAWS.includes(p.pad.kind)) { if (phase() !== 'play') { p.live = null; p.was = i.a; continue; } if (p.mouse) continue; const asp = p.pad.kind === 'strip' ? p.pad.H / p.pad.w : 1; p.cx = Math.max(0, Math.min(1, p.cx + i.x * dt * 0.6 * (p.pad.kind === 'strip' ? Math.min(3, asp) : 1))); p.cy = Math.max(0, Math.min(1, p.cy + i.y * dt * 0.6)); if (i.a && !p.was) begin(p); else if (i.a) extend(p); else if (p.was) finish(p); if (p.pad.kind === 'memo') { if (i.b && !p.wasB) p.hold = n; else if (i.b && p.hold && n - p.hold > 550) { p.hold = 0; ready(p); } else if (!i.b && p.wasB && p.hold) { p.hold = 0; undo(p); } } else if (i.b && !p.wasB) undo(p); p.was = i.a; p.wasB = i.b; continue; }
      p.was = i.a; p.wasB = i.b; const s = JSON.stringify({ m: 'in', x: Math.round(i.x * 50) / 50, y: Math.round(i.y * 50) / 50, a: i.a, b: i.b }); if (s !== p.sent || ((i.x || i.y || i.a || i.b) && n - p.at > 180)) { p.sent = s; p.at = n; p.ws.send(s); }
    }
    tapped.clear();
  }
  /** A rajzfelület és a kurzor a pályán. `area(p)` a játékos területét adja vissza. */
  function draw(ctx, area) {
    for (const p of all.values()) {
      if (!p.pad || !DRAWS.includes(p.pad.kind)) continue; if (p.pad.kind === 'memo' && !p.pad.on) continue; const r = area(p); if (!r) continue; const [uw, uh, ux] = p.pad.kind === 'strip' ? [p.pad.w, p.pad.H, p.pad.x] : [200, 200, 0], X = (v) => r.x + ((v - ux) / uw) * r.w, Y = (v) => r.y + (v / uh) * r.h;
      if (p.pad.kind === 'wheel') { ctx.fillStyle = 'rgba(7,9,13,.86)'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = COLORS[p.c]; ctx.lineWidth = 3; ctx.strokeRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2; for (const q of [0.17, 0.33, 0.48]) { ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h / 2, r.w * q, 0, 7); ctx.stroke(); } ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 5, 0, 7); ctx.fill(); }
      if (p.live) { const l = p.live, o = p.pad.kind === 'memo' ? 2 : 0; ctx.lineCap = ctx.lineJoin = 'round'; for (const [c, w] of p.pad.kind === 'strip' ? [[INK, 17], [COLORS[p.c], 9]] : [['#ffffff', 8]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (let i = o; i < l.length; i += 2) ctx[i > o ? 'lineTo' : 'moveTo'](X(l[i]), Y(l[i + 1])); ctx.stroke(); } }
      if (!p.mouse) { const x = r.x + p.cx * r.w, y = r.y + p.cy * r.h; ctx.beginPath(); ctx.arc(x, y, p.live ? 9 : 15, 0, 7); ctx.fillStyle = `${COLORS[p.c]}${p.live ? '' : '88'}`; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke(); }
    }
  }
  /** Egér vagy ujj a pályán: annak a helyi játékosnak rajzol, akinek a területére esik. */
  function pointer(cv, toArena, area) {
    const held = new Map(); const put = (p, r, [x, y]) => { p.cx = Math.max(0, Math.min(1, (x - r.x) / r.w)); p.cy = Math.max(0, Math.min(1, (y - r.y) / r.h)); };
    cv.addEventListener('pointerdown', (e) => { const q = toArena(e); for (const p of all.values()) { if (!p.pad || !DRAWS.includes(p.pad.kind) || p.mouse || phase() !== 'play') continue; const r = area(p); if (r && p.pad.kind === 'memo' && q[0] >= r.x && q[0] <= r.x + r.w && q[1] > r.y + r.h + 4 && q[1] < r.y + r.h + 46) { ready(p); e.preventDefault(); return; } if (!r || q[0] < r.x || q[0] > r.x + r.w || q[1] < r.y || q[1] > r.y + r.h) continue; p.live = null; put(p, r, q); begin(p); if (!p.live) return; p.mouse = true; held.set(e.pointerId, p); cv.setPointerCapture(e.pointerId); e.preventDefault(); return; } });
    cv.addEventListener('pointermove', (e) => { const p = held.get(e.pointerId); if (!p) return; for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const r = area(p); if (!r) break; put(p, r, toArena(c)); extend(p); } });
    const up = (e) => { const p = held.get(e.pointerId); if (!p) return; held.delete(e.pointerId); p.mouse = false; p.was = 0; if (p.pad && DRAWS.includes(p.pad.kind)) finish(p); else p.live = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  const slots = () => [...(matchMedia('(pointer: coarse)').matches ? [] : Object.entries(KB)).map(([k, v]) => [k, v.key, v.how]), ...[...(navigator.getGamepads?.() || [])].filter((g) => g?.connected).map((g) => [`gp${g.index}`, 'A', `${g.index + 1}. kontroller`]), ...(matchMedia('(any-pointer: coarse)').matches ? [['touch', '+', 'érintőképernyő']] : [])];
  return { all, reward, next, join, leave, look, update, draw, pointer, slots, touch };
}
