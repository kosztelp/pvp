import { keepAwake } from './awake.js';
import { zoom, noZoom } from './zoom.js';
import { RENDER, beginFrame, setArt, avatar, text, blackout, forget } from './render.js';
import { COLORS, randomArt } from './art.js';
import { sfx, setMood, toggleSound, soundOn, setVolume } from './audio.js';
import { host, dial, pair, newCode, cleanCode, joinUrl, qrSvg } from './net.js';
import { Room } from './engine/room.js';
import { Match } from './engine/match.js';
import { byId } from './engine/games/index.js';
import { serve } from './engine/hub.js';
import { makeLocal } from './local.js';
import { makeEditor } from './editor.js';
import { gainText } from './gain.js';

const $ = (s) => document.querySelector(s), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
const phoneScreen = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
const amb = $('#amb').getContext('2d'); let ambN = 0;
const cv = $('#cv'), ctx = cv.getContext('2d'), stage = $('#stage');
let ws, st = null, games = [], ids = [], R = null, gameId = '', cur = null, at = 0, parts = [], shake = 0, scale = 1, shown = 0;
const gameNow = () => (gameId === 'lobby' ? demo?.id : gameId);
const G = { get demo() { return gameId === 'lobby'; }, who: (i) => (gameId === 'lobby' ? CAST[i] : st?.players.find((p) => p.id === ids[i])), col: (i) => COLORS[G.who(i)?.c ?? 0],
  /** Ezen az eszközön játszik-e: a „kész” gombjának neve, vagy null. */
  mine: (i) => { if (gameId === 'lobby') return ''; for (const p of local.all.values()) if (p.id === ids[i]) return { kb1: 'G', kb2: ',', touch: '' }[p.key] ?? 'B'; return null; } };

/** A színpad magassága kötött, a szélessége kitölti a képernyőt; a pálya középen marad. */
function resize() {
  const w = $('#view').clientWidth, h = $('#view').clientHeight; scale = Math.min(w / 1600, h / 980); const sw = Math.max(1600, w / scale), oy = (h - 980 * scale) / 2;
  stage.style.width = `${sw}px`; stage.style.setProperty('--cover', Math.max(980 / 900, sw / 1600)); stage.style.transform = `translate(0,${oy}px) scale(${scale})`; const d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(1600 * scale * d); cv.height = Math.round(900 * scale * d);
}
addEventListener('resize', resize); resize();

// --- kapcsolat: vagy itt fut a szoba, vagy egy másik képernyő szobáját mutatjuk ---
const want = cleanCode(new URLSearchParams(location.search).get('szoba')), guest = want.length === 4;
const note = (t) => { $('#net').hidden = !t; $('#net').textContent = t || ''; }, cmd = (c, id) => ws?.readyState === 1 && ws.send(JSON.stringify({ m: 'cmd', c, id }));
const SCAN = 'Olvasd be a telefonoddal, vagy írd be a kódot itt:';
let room = null, info = null;
const openLink = () => { if (guest) return dial(want); const [a, b] = pair(); serve(room, b, () => info); return a; };
async function boot() {
  if (guest) return watch();
  const kept = cleanCode(sessionStorage.getItem('fl-host')); let code = kept.length === 4 ? kept : newCode(), taken = 0;
  const fill = async () => { info = { url: joinUrl(code), qr: await qrSvg(joinUrl(code)) }; };
  room = new Room(code); await fill(); ws = openLink(); ws.onmessage = (d) => on(JSON.parse(d)); ws.send(JSON.stringify({ m: 'screen' }));
  const onstate = async (s) => {
    $('#join').classList.toggle('wait', s !== 'ok'); $('#jt').textContent = s === 'ok' ? SCAN : 'A telefonos csatlakozáshoz internet kell. Újrapróbálom…'; if (s !== 'taken') return;
    if (++taken < 5 && code === kept) return void setTimeout(go, 2000); // frissítés után a régi kód felszabadulására várunk
    code = newCode(); room.code = code; await fill(); showCode(code); go();
  };
  const go = () => { sessionStorage.setItem('fl-host', code); host(code, { onconn: (k) => serve(room, k, () => info), onstate }); };
  go(); let last = performance.now();
  setInterval(() => { const n = performance.now(), dt = (n - last) / 1000; last = n; try { room.tick(dt); } catch (e) { console.error(`Hiba a(z) ${room.match?.def?.id} játékban:`, e); room.toLobby(); } }, 8);
}
function watch() {
  $('#other span').textContent = 'Saját szoba'; $('#jt').textContent = SCAN; note(`Kapcsolódás a(z) ${want} szobához…`); const w = (ws = dial(want));
  w.onopen = () => { note(''); w.send(JSON.stringify({ m: 'screen' })); }; w.onmessage = (d) => on(JSON.parse(d));
  w.onclose = (y) => { note(y === 'nincs' ? `Nincs nyitva a(z) ${want} szoba. Újrapróbálom…` : 'Megszakadt a kapcsolat, újrapróbálom…'); setTimeout(watch, 2500); };
}
function showCode(code) { $('#qr').innerHTML = info.qr; $('#code').textContent = code; const u = new URL(info.url); $('#url').textContent = (u.host + u.pathname).replace(/\/play\.html$/, ''); }
function on(m) {
  if (m.m === 's') return snap(m);
  if (m.m === 'room') { games = m.games; if (guest) info = { url: m.url, qr: m.qr }; showCode(m.code); tiles(); if (st) slots(); }
  else if (m.m === 'art') { setArt(m.id, m.art); shown = 0; if (st) ui(); }
  else if (m.m === 'st') { const old = st?.phase; st = m; ui(old); }
  else if (m.m === 'scene') { gameId = m.game; ids = m.ids; cur = null; parts = []; demo = null; forget(); rep = null; tape = []; marks = []; first = m.init && structuredClone(m.init); if (gameId === 'lobby') { R = null; wantDemo(); return; } R = RENDER[gameId]; R.init?.(m.init, G); const mp = m.init?.map; if (mp?.name) { const t = $('#intro .map'); t.hidden = false; t.replaceChildren(el('b', '', `Pálya: ${mp.name}`), el('span', '', mp.hint)); } }
  else if (m.m === 'bye') note(m.why);
}
function snap(s) {
  if (gameId === 'lobby') { for (const p of s.p) $(`#squad [data-i="${p.i}"]`)?.classList.toggle('ping', !!p.wv); for (const e of s.ev) sfx(e[0]); return; }
  if (!R) return; push(s); if (st?.phase === 'play') record(s); for (const e of s.ev) fx(e); hud(s);
}
let buf = [], clock = 0;
function push(s) { R.snap?.(s, G); if (!cur) buf = []; cur = s; at = performance.now(); if (buf.length && buf.at(-1).k >= s.k) buf.pop(); buf.push(s); if (buf.length > 12) buf.shift(); }

// --- visszajátszás: a győztes utolsó pontja, vagy közös játéknál a befejezés, lassítva ---
let tape = [], marks = [], first = null, rep = null, seen = '';
const PRE = 60, POST = 14, LANES = ['wheel', 'rope'];
/** Aki rajzol a pályára (csík, festék), annál az egész menet kell az újrarajzoláshoz; a többinél elég a vége. */
function record(s) {
  const old = tape.at(-1); if (old && s.k <= old.k) return; tape.push(s); if (tape.length > (R.snap ? 9000 : 80)) tape.shift(); for (const m of marks) if (m?.more > 0) { m.snaps.push(s); m.more--; }
  if (old) s.s.forEach((v, i) => { if (v !== old.s[i]) marks[i] = { snaps: tape.slice(-PRE), more: POST }; });
}
function startReplay() {
  const r = st.result, top = r.rank.filter((x) => x.place === 1), i = r.coop ? -1 : top.map((x) => ids.indexOf(x.id)).filter((q) => marks[q]).sort((a, b) => marks[b].snaps.at(-1).k - marks[a].snaps.at(-1).k)[0] ?? ids.indexOf(top[0].id), clip = (i >= 0 && marks[i]?.snaps) || tape.slice(-PRE - POST); if (!R || clip.length < 20) return false;
  try { if (R.snap && first) { R.init?.(structuredClone(first), G); for (const s of tape) { if (s.k >= clip[0].k) break; R.snap(s, G); } } } catch (e) { console.error(e); return false; }
  const loud = clip.flatMap((s) => s.ev).filter((e) => ['goal', 'boom', 'splash', 'splat'].includes(e[0]) && e[1] > -900).at(-1); forget(); parts = []; shake = kick = 0; rep = { clip, i, loud, j: 0, k: clip[0].k, z: 1, x: 800, y: 450 }; R.snap?.(clip[0], G); $('#rep span').textContent = i >= 0 && gameId !== 'soccer' ? G.who(i)?.name ?? '' : ''; return true;
}
function stopReplay() { if (!rep) return; const { clip, j } = rep, k = clip[j].k; rep = null; forget(); parts = []; try { if (R?.snap) for (const s of tape) if (s.k > k) R.snap(s, G); } catch (e) { console.error(e); } }
function replayFrame(dt) {
  const c = rep.clip, end = c.at(-1).k, part = (rep.k - c[0].k) / (end - c[0].k); rep.k = Math.min(end, rep.k + dt * 60 * (part < 0.6 ? 0.7 : 0.36));
  while (rep.j + 1 < c.length && c[rep.j + 1].k <= rep.k) { const s = c[++rep.j]; R.snap?.(s, G); for (const e of s.ev) fx(e); }
  const a = c[rep.j], b = c[rep.j + 1], s = b ? between(a, b, (rep.k - a.k) / (b.k - a.k)) : a, who = s.p[rep.i], ev = rep.loud, p = gameId === 'soccer' ? s.o[0] : who && ev ? { x: (who.x + ev[1]) / 2, y: (who.y + ev[2]) / 2 } : who, far2 = who && ev && p !== s.o?.[0] ? Math.hypot(who.x - ev[1], (who.y - ev[2]) * 1.8) : 0, zoomTo = Math.max(1, Math.min(1.5, 1250 / (far2 + 250))); // a győztes és a döntő esemény is látsszon
  if (p && !LANES.includes(gameId)) { const e = Math.min(1, dt * 2.6), q = (v, lo, hi) => Math.max(lo, Math.min(hi, v)); rep.z += (zoomTo - rep.z) * e; rep.x += (q(p.x, 0, 1600) - rep.x) * e * 1.6; rep.y += (q(p.y, 0, 900) - rep.y) * e * 1.6; const z = rep.z, e2 = Math.min(1, (z - 1) * 4); ctx.translate(q(800 - rep.x * z, 1600 - 1600 * z, 0), q(450 - rep.y * z, 900 - 900 * z - 70 * e2, 70 * e2)); ctx.scale(z, z); } return s;
}

// --- a menü mögött élőben futó bemutató, csak ezen a képernyőn ---
let demo = null, demoT = 0;
const CAST = [0, 1, 2, 3].map((i) => ({ id: `demo${i}`, name: '', c: i, bot: true }));
function startDemo(id) {
  try {
    CAST.forEach((p) => setArt(p.id, randomArt(Math.random, true))); const m = new Match(byId[id], CAST); for (let i = 0; i < 150 && !m.done; i++) m.step(1 / 60);
    forget(); parts = []; cur = null; demo = { id, m, acc: 0, n: 0, end: performance.now() + (id === st.sel ? 40000 : 9000) }; R = RENDER[id]; R.init?.(m.game.init?.() ?? {}, G); push({ ...m.snap(), k: 0 });
  } catch (e) { demo = null; R = null; console.error(e); }
}
const showcase = () => (games.some((g) => g.id === st.sel) ? st.sel : games[Math.floor(Math.random() * games.length)].id);
function wantDemo() { clearTimeout(demoT); if (st?.phase !== 'lobby' || gameId !== 'lobby' || !games.length || demo?.sel === st.sel) return; demoT = setTimeout(() => { if (st.phase !== 'lobby' || gameId !== 'lobby') return; startDemo(showcase()); if (demo) demo.sel = st.sel; }, demo ? 220 : 0); }
function runDemo(dt) {
  if (!demo) return; const { m } = demo; demo.acc += dt;
  try { while (demo.acc >= 1 / 60) { demo.acc -= 1 / 60; m.step(1 / 60); if (++demo.n % 2 === 0) { const s = { ...m.snap(), k: demo.n }; push(s); for (const e of s.ev) fx(e, true); } } } catch (e) { console.error(e); m.done = true; }
  if (m.done || performance.now() > demo.end) { const { sel } = demo; startDemo(showcase()); if (demo) demo.sel = sel; }
}

// --- menü ---
const EXTRA = { cup: { name: 'Kupa', how: 'Öt sorsolt menet egymás ellen. Minden helyezés pontot ér, a végén egy bajnok marad.' }, random: { name: 'Véletlen', how: 'Bízd a sorsra, melyik módot kapjátok.' } };
const KIND = { harc: 'Harc', verseny: 'Verseny', ügyesség: 'Ügyesség', csapat: 'Két csapat', kreatív: 'Rajzolás', túlélés: 'Közös túlélés', mászás: 'Közös mászás', építés: 'Közös építés', óriás: 'Közös csata' };
const item = (id) => EXTRA[id] ?? games.find((g) => g.id === id), order = () => ['cup', ...games.map((g) => g.id), 'random'];
const launch = () => { if (!st.players.length) return hint('Előbb szállj be billentyűvel, kontrollerrel vagy telefonnal.'); const s = st.sel; cmd(EXTRA[s] ? s : 'start', s); };
const nav = (d) => { const o = order(); cmd('sel', o[(o.indexOf(st.sel) + d + o.length) % o.length]); sfx('tick'); };
function tiles() { $('#modes').replaceChildren(...order().map((id) => { const b = el('button', '', item(id).name); b.dataset.id = id; b.onclick = () => (st.sel === id ? launch() : (cmd('sel', id), sfx('tick'))); return b; })); if (st) menu(); }
function menu() {
  if (!games.length) return; const o = order(), n = o.length, at0 = o.indexOf(st.sel);
  [...$('#modes').children].forEach((b, i) => { let d = (((i - at0) % n) + n) % n; if (d > n / 2) d -= n; const a = Math.abs(d), y = Math.sign(d) * (a ? 98 + (a - 1) * 56 : 0); b.style.transform = `translateY(${y}px) scale(${a ? 0.4 : 1})`; b.style.opacity = a > 3 ? 0 : [1, 0.75, 0.5, 0.28][a]; b.style.visibility = a > 3 ? 'hidden' : ''; b.toggleAttribute('aria-current', !a); });
  const g = item(st.sel); $('#kind').textContent = KIND[g.kind] ?? (st.sel === 'cup' ? 'Bajnokság' : 'Bármi jöhet'); $('#how').textContent = g.how; $('#tw').setAttribute('aria-checked', st.twists); const bots = st.players.filter((p) => p.bot).length; $('#bn').textContent = bots; $('[data-c="bot-"]').disabled = !bots; $('[data-c="bot+"]').disabled = st.players.length >= 8; wantDemo();
}
let hintT; const hint = (s) => { clearTimeout(hintT); $('#hint').textContent = s; hintT = setTimeout(() => ($('#hint').textContent = ''), 4000); };
let lastN = -1, introAt = 0, shownKey = '';
function ui(old) {
  const ph = st.phase; document.body.dataset.phase = ph; $('#lobby').hidden = ph !== 'lobby'; $('#hud').hidden = ph === 'lobby'; $('#intro').hidden = ph !== 'intro'; if (ph === 'result' && st.replay && seen !== st.result.key) { seen = st.result.key; startReplay(); } if (!st.replay) stopReplay(); $('#rep').hidden = !rep; $('#result').hidden = (ph !== 'result' && ph !== 'podium') || !!rep; setMood(ph === 'play' ? 'play' : 'lobby');
  const g = games.find((q) => q.id === st.game); if (ph === 'lobby') { menu(); slots(); }
  if (ph === 'intro' && old !== 'intro') {
    const b = $('#intro'); b.classList.remove('out'); b.querySelector('h2').textContent = g.name; b.querySelector('.how').textContent = g.how; const c = b.querySelector('.ctl'); c.replaceChildren();
    if (g.pad.kind === 'stick') { for (const [k, v] of [['A', g.pad.a], ['B', g.pad.b]]) if (v) { const s = el('span'); s.append(el('b', '', k), v); c.append(s); } } else c.append(el('span', '', 'Rajzolj telefonon ujjal, gépen egérrel, vagy a kurzorral az A gombot nyomva tartva.'));
    b.querySelector('.map').hidden = true; const t = b.querySelector('.twist'); t.hidden = !st.twist; if (st.twist) t.replaceChildren(el('b', '', `Csavar: ${st.twist[1]}`), el('span', '', st.twist[2])); introAt = performance.now() - (6 - st.left) * 1000; lastN = -1; if (old) sfx('drop');
  }
  touchUi(); syncMenu(); if (ph !== 'lobby') { chips(); if (cur && gameId === st.game) hud(cur); } if (ph === 'result' && !rep && shownKey !== st.result.key) { shownKey = st.result.key; sfx('goal'); result(g); } if (ph === 'podium' && old !== 'podium') podium(); if (ph === 'play' && old === 'intro') { sfx('go'); kick = 0.05; }
}
function chips() {
  const mk = (p, i) => { const c = el('div', `chip${p?.on ? '' : ' off'}`); c.style.setProperty('--c', COLORS[p?.c ?? 0]); c.dataset.i = i; const d = el('div'); d.append(el('b', '', '0'), el('small', '', p?.name ?? '–')); c.append(avatar(p?.id, p?.c ?? 0, 128), d); return c; };
  const all = ids.map((_, i) => mk(G.who(i), i)), team = gameId === 'soccer', half = Math.ceil(all.length / 2); $('#chipsL').replaceChildren(...(team ? all.filter((_, i) => i % 2 === 0) : all.slice(0, half))); $('#chipsR').replaceChildren(...(team ? all.filter((_, i) => i % 2) : all.slice(half)));
}
function hud(s) {
  if (gameId === 'lobby') return; if ($('#chipsL').childElementCount + $('#chipsR').childElementCount !== ids.length) chips();
  document.querySelectorAll('.chip').forEach((c) => { const b = c.querySelector('b'), v = String(s.s[c.dataset.i]); if (b.textContent !== v) { b.textContent = v; if (b.animate) b.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], 220); } });
  const t = s.hud ? `${s.hud}${s.l !== null ? `, ${s.l}` : ''}` : s.l === null ? (st.cup ? `${st.cup.n}/${st.cup.of}. futam` : '') : `${s.l}`, c = $('#clock'); if (c.textContent !== t) c.textContent = t; c.classList.toggle('word', t.length > 4); c.classList.toggle('low', s.l !== null && s.l <= 10);
}
const row = (p, a, b, c) => { const li = el('li'); li.style.setProperty('--c', COLORS[p?.c ?? 0]); li.append(el('span', 'pl', a), avatar(p?.id, p?.c ?? 0, 160), el('span', 'nm', p?.name ?? '–'), el('span', 'sc', b), el('span', 'pt', c)); return li; };
function sheet(title, note, rows, foot, star) {
  const b = $('#result'), ol = el('ol'), f = el('div', 'foot'), n = el('button', 'cta', 'Tovább'); ol.append(...rows); ol.style.setProperty('--h', `${rows.length > 6 ? 58 : rows.length > 4 ? 68 : 80}px`); n.onclick = () => cmd('next'); f.append(n, el('span', '', foot)); const got = local.reward(st); for (const [who, a] of got.slice(0, 2)) f.append(el('em', '', `${got.length > 1 ? `${who}: ` : ''}${gainText(a).slice(0, got.length > 1 ? 1 : 3).join('. ').replaceAll('!.', '!')}`));
  b.replaceChildren(el('h2', title.length > 22 ? 'long' : '', title)); if (note) b.append(el('p', 'note', note)); b.append(ol, f); if (star) { const h = el('div', 'hero'); h.style.setProperty('--c', COLORS[star.c]); h.append(avatar(star.id, star.c, 1000)); b.append(h); }
}
function result(g) {
  const r = st.result, who = (id) => st.players.find((p) => p.id === id), top = r.rank.filter((x) => x.place === 1).map((x) => who(x.id)), win = top.map((p) => p?.name ?? '–');
  sheet(r.coop ? (r.win ? 'Megcsináltátok' : 'Elbuktatok') : win.length === r.rank.length ? 'Döntetlen' : win.length > 1 ? `${win.slice(0, -1).join(', ')} és ${win.at(-1)} nyert` : `${win[0]} nyert`, r.note, r.rank.map((x) => row(who(x.id), r.coop ? '' : x.place, x.label, x.pts ? `+${x.pts}` : '')), st.cup ? `${g.name}, ${st.cup.n}/${st.cup.of}. futam` : g.name, r.coop || win.length > 1 ? null : top[0]);
}
function podium() { const l = [...st.players].sort((a, c) => c.cup - a.cup), top = l.filter((p) => p.cup === l[0].cup).map((p) => p.name); sheet(top.length > 3 ? 'Holtverseny az élen' : top.length > 1 ? `${top.slice(0, -1).join(', ')} és ${top.at(-1)} a bajnok` : `${top[0]} a bajnok`, '', l.map((p) => row(p, l.findIndex((q) => q.cup === p.cup) + 1, '', `${p.cup} pont`)), 'Kupa, végeredmény', top.length > 1 ? null : l[0]); sfx('goal'); }

// --- effektek: szikrák, lökéshullám, kamerarúgás ---
let kick = 0;
function fx([k, x, y, c], mute) {
  if (!mute) sfx(k); const col = c >= 0 ? G.col(c) : '#ffd9a0', n = { boom: 34, hit: 12, break: 14, splash: 20, splat: 10, goal: 40, pick: 8, dash: 6, jump: 4, point: 8, pass: 12 }[k] || 0; if (gameNow() === 'rope' && cur) y -= cur.cam;
  if (!mute) { shake = Math.max(shake, { boom: 15, goal: 10, splat: 5, hit: 4 }[k] || 0); kick = Math.max(kick, { boom: 0.03, goal: 0.045 }[k] || 0); } if (x === -999) return;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (k === 'boom' || k === 'goal' ? 900 : 480) * (0.25 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.5 + Math.random() * 3, c: i % 3 ? col : '#ffffff', l: 0.3 + Math.random() * 0.4 }); }
  if (['boom', 'goal', 'pass', 'splash'].includes(k)) parts.push({ x, y, vx: 0, vy: 0, r: k === 'boom' ? 240 : 170, c: col, l: 0.45, ring: 1 });
  const g = gameNow(), w = mute ? '' : { goal: g === 'soccer' ? 'Gól' : g === 'race' ? 'Cél' : '', point: '+1' }[k]; if (w) parts.push({ x: Math.max(w === '+1' ? 60 : 170, Math.min(w === '+1' ? 1540 : 1430, x)), y: Math.max(90, y - 40), vx: 0, vy: -50, r: w === '+1' ? 44 : 110, c: '#ffffff', l: 1, t: w }); if (parts.length > 400) parts.splice(0, parts.length - 400);
}
function drawParts(dt) {
  ctx.lineCap = 'round'; for (const p of parts) {
    if ((p.l -= dt) <= 0) continue; const f = p.t ? 1 : Math.exp(-dt * 3.2); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = Math.min(1, p.l * 3);
    if (p.t) text(ctx, p.t, p.x, p.y, p.r, { c: p.c }); else { ctx.strokeStyle = p.c; ctx.beginPath(); if (p.ring) { const t = 1 - p.l / 0.45; ctx.lineWidth = 14 * (1 - t) + 1; ctx.arc(p.x, p.y, p.r * Math.sqrt(t), 0, 6.29); } else { ctx.lineWidth = p.r; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); } ctx.stroke(); }
  } ctx.globalAlpha = 1; parts = parts.filter((p) => p.l > 0);
}

// --- képkocka ---
const mix = (a, b, t) => { if (!a) return b; const o = { ...b }; if (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) < 260) { o.x = a.x + (b.x - a.x) * t; o.y = a.y + (b.y - a.y) * t; } if (a.a !== undefined && b.a !== undefined) { let d = (b.a - a.a) % 6.28319; if (d > 3.1416) d -= 6.28319; if (d < -3.1416) d += 6.28319; o.a = a.a + d * t; } return o; };
/** Egyenletesen járó óra a pillanatképek mögött: a rajz akkor is sima, ha azok szabálytalanul érkeznek. A `k` hatvanad másodpercben számol. */
function blend(dt) {
  const now = cur.k + Math.min(4, (performance.now() - at) * 0.06), off = now - (guest && gameId !== 'lobby' ? 5 : 2.8) - clock; clock += Math.abs(off) > 12 ? off : dt * 60 + (off - dt * 60) * Math.min(1, dt * 5);
  let i = buf.length - 1; while (i > 0 && buf[i - 1].k > clock) i--; const b = buf[i], a = buf[i - 1]; if (!a) return b;
  return between(a, b, Math.max(0, Math.min(1, (clock - a.k) / (b.k - a.k))));
}
function between(a, b, t) {
  const s = { ...b }; s.p = b.p.map((p, j) => mix(a.p[j], p, t)); for (const q of ['o', 'e']) if (b[q]) { const m = new Map(a[q]?.map((v) => [v.i, v])); s[q] = b[q].map((v) => mix(m.get(v.i), v, t)); } for (const q of ['cam', 'ink', 'R']) if (b[q] !== undefined && a[q] !== undefined) s[q] = a[q] + (b[q] - a[q]) * t; return s;
}
let last = performance.now();
function loop(t) {
  requestAnimationFrame(loop); if (st?.paused) introAt += t - last; const dt = Math.max(0, Math.min(0.05, (t - last) / 1000)); last = t; const z = cv.width / 1600; ctx.setTransform(z, 0, 0, z, 0, 0); ctx.fillStyle = '#07090d'; ctx.fillRect(0, 0, 1600, 900); if (st) local.update(); if (gameId === 'lobby') runDemo(dt); if (!cur || !R || !st) return; beginFrame(t);
  if (shake > 0.5) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= Math.exp(-dt * 9); } if (kick > 0.001) { const k = 1 + kick; ctx.translate(800, 450); ctx.scale(k, k); ctx.translate(-800, -450); kick *= Math.exp(-dt * 6); }
  ctx.save(); let cam = null; try { const s = rep ? replayFrame(st.paused ? 0 : dt) : blend(dt); if (rep) cam = ctx.getTransform(); R.draw(ctx, G, s); if (st.phase === 'play' && st.twist?.[0] === 'dark') blackout(ctx, s); if (st.phase === 'play') local.draw(ctx, area); } catch (e) { if (!shown++) console.error(e); } ctx.restore(); if (cam) { ctx.save(); ctx.setTransform(cam); drawParts(dt * 0.6); ctx.restore(); } else drawParts(dt); if (++ambN % 6 === 0 && root.clientWidth / root.clientHeight > 1.64) amb.drawImage(cv, 0, 0, 16, 9); // a pálya színe kitölti a széleket
  if (st.phase === 'intro') { const n = Math.max(1, Math.ceil(6 - (performance.now() - introAt) / 1000)); if (n !== lastN) { lastN = n; $('#intro .n').textContent = n; $('#intro').classList.toggle('out', n <= 1); if (n <= 3) sfx('count'); } }
}

// --- gombok ---
document.querySelectorAll('#tools [data-c]').forEach((b) => (b.onclick = () => cmd(b.dataset.c)));
$('#start').onclick = launch; let wheelAt = 0; $('#lobby').addEventListener('wheel', (e) => { const n = performance.now(); if (Math.abs(e.deltaY) < 8 || n - wheelAt < 130) return; wheelAt = n; nav(Math.sign(e.deltaY)); }, { passive: true });
const setSound = (on) => { const live = on && +$('#vol').value > 0; for (const u of [$('#snd use'), $('#mute use')]) u.setAttribute('href', live ? '#i-on' : '#i-off'); const t = live ? 'Hang kikapcsolása' : 'Hang bekapcsolása'; $('#snd').title = `${t} (M)`; for (const b of [$('#snd'), $('#mute')]) b.setAttribute('aria-label', t); $('#mute').title = `${t} (M)`; $('#vol').classList.toggle('off', !live); };
const store = (k, v) => { try { localStorage.setItem(k, v); } catch { /* privát mód */ } }, vol = $('#vol'); vol.value = (() => { try { return localStorage.getItem('fl-vol') ?? 80; } catch { return 80; } })(); setVolume(vol.value / 80); setSound(false);
const setVol = (v) => { vol.value = v; vol.style.setProperty('--v', `${vol.value}%`); setVolume(vol.value / 80); }; setVol(vol.value);
vol.oninput = async () => { setVol(vol.value); store('fl-vol', vol.value); if (!soundOn() && +vol.value) { await toggleSound(); store('fl-snd', '1'); } setSound(soundOn()); sfx('tick'); };
$('#snd').onclick = async () => { if (soundOn() && !+vol.value) { setVol(80); store('fl-vol', 80); return setSound(true); } const on = await toggleSound(); setSound(on); try { localStorage.setItem('fl-snd', on ? '1' : '0'); } catch { /* privát mód */ } };
$('#mute').onclick = () => $('#snd').click();
const wake = async (e) => { removeEventListener('keydown', wake); removeEventListener('pointerup', wake); let off = false; try { off = localStorage.getItem('fl-snd') === '0'; } catch { /* privát mód */ } if (!off && !e.target.closest?.('#snd, #mute, #vol') && e.code !== 'KeyM' && !soundOn()) setSound(await toggleSound()); }; addEventListener('keydown', wake); addEventListener('pointerup', wake);
const fsOn = () => document.fullscreenElement || document.webkitFullscreenElement, root = document.documentElement;
let locked = false; // Chrome-ban teljes képernyőn is a miénk az Esc; hosszan nyomva kilép
async function setFull(on = !fsOn()) { try { if (on) await (root.requestFullscreen?.({ navigationUI: 'hide' }) ?? root.webkitRequestFullscreen?.()); else await (document.exitFullscreen?.() ?? document.webkitExitFullscreen?.()); if (on) locked = !!(await navigator.keyboard?.lock?.(['Escape']).then(() => true, () => false)); if (on && phoneScreen) await screen.orientation?.lock?.('landscape'); } catch { /* a böngésző nem engedi */ } }
$('#full').hidden = $('#pfull').hidden = !(document.fullscreenEnabled || document.webkitFullscreenEnabled); $('#full').onclick = $('#pfull').onclick = () => setFull();
function fullUi() { const f = !!fsOn(), t = f ? 'Kilépés a teljes képernyőből' : 'Teljes képernyő'; for (const b of [$('#full'), $('#pfull')]) b.querySelector('use').setAttribute('href', f ? '#i-unfull' : '#i-full'); $('#pfull span').textContent = t; $('#full').title = `${t} (T)`; $('#full').setAttribute('aria-label', t); } fullUi();
for (const v of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(v, () => { fullUi(); resize(); });
let idleT; const awake = () => { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => document.body.classList.toggle('idle', !!fsOn()), 2500); }; addEventListener('pointermove', awake); addEventListener('pointerdown', awake);
$('#other').onclick = () => { pm.close(); if (guest) { location.href = location.pathname; return; } $('#rc').value = ''; $('#dlg').showModal(); };
$('#dlg').addEventListener('close', () => { const c = cleanCode($('#rc').value); if ($('#dlg').returnValue === 'ok' && c.length === 4) location.href = `?szoba=${c}`; });
// --- menü és szünet: a váróban csak beállítások, menet közben az egész játék megáll ---
const pm = $('#pause'); let pmGame = false;
function showMenu() {
  const lob = st.phase === 'lobby', g = games.find((q) => q.id === st.game); pmGame = !lob; $('#ph').textContent = lob ? 'Menü' : 'Szünet'; $('#pg').textContent = lob || !g ? '' : `${g.name}${st.cup ? `, ${st.cup.n}/${st.cup.of}. futam` : ''}. ${g.how}`;
  $('#pgo span').textContent = lob ? 'Vissza' : 'Folytatás'; $('#pre').hidden = st.phase !== 'intro' && st.phase !== 'play'; $('#other').hidden = !lob; $('#quit').hidden = lob; pm.showModal(); $('#pgo').focus();
}
const openMenu = () => { if (!st || document.querySelector('dialog[open]')) return; if (st.phase === 'lobby') showMenu(); else cmd('pause'); };
function syncMenu() { const lob = st.phase === 'lobby', t = lob ? 'Menü' : 'Szünet'; $('#mnu use').setAttribute('href', lob ? '#i-menu' : '#i-pause'); $('#mnu').title = `${t} (Esc)`; $('#mnu').setAttribute('aria-label', t); if (st.paused) { if (!pm.open) showMenu(); } else if (pm.open && (!lob || pmGame)) pm.close(); }
pm.addEventListener('close', () => { document.activeElement?.blur(); if (st.paused) cmd('resume'); }); $('#mnu').onclick = openMenu; $('#pgo').onclick = () => pm.close(); $('#pre').onclick = () => cmd('restart'); $('#quit').onclick = () => cmd('quit');
const step = (d) => { const l = [...pm.querySelectorAll('button, input')].filter((b) => b.offsetParent), i = l.indexOf(document.activeElement); l[(i + d + l.length) % l.length].focus(); };
const slide = (d) => { if (document.activeElement === vol) { vol.value = +vol.value + d * 10; vol.oninput(); } };
pm.addEventListener('keydown', (e) => { const d = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[e.code], x = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code]; if (d) step(d); else if (x) slide(x); else return; e.preventDefault(); });
/** Kontroller: Start a szünet, a menüben a kar léptet, A választ, B visszalép. */
function onpad(p) { if (!pm.open) { if (p.st && !local.next()) openMenu(); return; } if (p.st || p.b) pm.close(); else if (p.a) document.activeElement?.click(); else if (p.dy) step(p.dy); else if (p.dx) slide(p.dx); }
addEventListener('click', (e) => { if (e.detail) document.activeElement?.closest?.('#stage button')?.blur(); });
addEventListener('keydown', (e) => { if (st?.phase === 'lobby' && !e.repeat && !document.querySelector('dialog[open]') && !/INPUT/.test(e.target.tagName)) { const d = { ArrowUp: ['kb2', -1], ArrowDown: ['kb2', 1], KeyW: ['kb1', -1], KeyS: ['kb1', 1] }[e.code]; if (d && !local.all.has(d[0])) nav(d[1]); } if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (/INPUT/.test(e.target.tagName) && e.target !== vol)) return; if (e.code === 'KeyT') setFull(); else if (e.code === 'KeyM') $('#snd').click(); else if (e.code === 'KeyP' && pm.open) pm.close(); else if ((e.code === 'KeyP' || (e.key === 'Escape' && (!fsOn() || locked))) && !document.querySelector('dialog[open]')) { e.preventDefault(); openMenu(); } });

// --- játékosok ezen az eszközön ---
const area = (p) => { const i = ids.indexOf(p.id); return i < 0 || !cur ? null : R?.area?.(cur, i) ?? null; };
const local = makeLocal({
  open: openLink, phase: () => st?.phase, changed: (why) => { if (why) hint(why); slots(); touchUi(); }, busy: () => !!document.querySelector('dialog[open]') || !$('#phone').hidden || !st, onpad,
  next: () => { if (st?.phase !== 'result' && st?.phase !== 'podium') return false; cmd('next'); return true; },
});
local.pointer(cv, (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 1600, ((e.clientY - r.top) / r.height) * 900]; }, area);
let editing = null; const ed = makeEditor((n, a) => { local.look(editing, n, a); $('#edit').close(); });
const LEVELS = ['Könnyű', 'Közepes', 'Nehéz'];
function slots() {
  if (!games.length || !st) return; const mine = new Map([...local.all.values()].filter((p) => p.id !== null).map((p) => [p.id, p.key]));
  const team = st.players.map((p) => {
    const k = mine.get(p.id), d = el('div', `man${p.on ? '' : ' off'}`), e = el(k || p.bot ? 'button' : 'div', 'face'); d.dataset.i = st.ids.indexOf(p.id); d.style.setProperty('--c', COLORS[p.c]); e.append(avatar(p.id, p.c, 200), el('b', '', p.name), el('small', '', p.id === st.cap ? 'választ' : p.bot ? '' : p.on ? `${p.rank}. szint` : 'kilépett')); d.append(e);
    if (p.bot) { const t = LEVELS[p.lv], s = e.querySelector('small'); s.className = 'lv'; s.dataset.lv = p.lv; s.append(el('i'), el('i'), el('i'), t); e.title = 'Kattints az erősséghez'; e.setAttribute('aria-label', `${p.name}, bot, erősség: ${t}. Kattintásra változik.`); e.onclick = () => { cmd('level', p.id); sfx('tick'); }; }
    if (k) { e.title = 'Átrajzolás és fejlődés'; const lp = local.all.get(k); e.onclick = () => { editing = k; ed.open(lp.name, lp.art, COLORS[lp.c], 'Kész', lp.prof); $('#edit').showModal(); }; const x = el('button', 'x', '×'); x.setAttribute('aria-label', `${p.name} kiszáll`); x.onclick = () => local.leave(k); d.append(x); } return d;
  });
  const list = local.slots(), free = list.filter(([k]) => !local.all.has(k)).map(([k, key, how]) => { const b = el('button', 'join'); b.append(el('b', '', key), el('span', '', 'Beszállás'), el('small', '', how)); b.onclick = () => local.join(k); return b; });
  $('#squad').replaceChildren(...team, ...(st.players.filter((p) => !p.bot).length < 8 ? free.slice(0, Math.max(0, 9 - team.length)) : []));
}
// érintőképernyős irányító a pálya fölött
function touchUi() {
  const p = local.all.get('touch'), on = p?.pad?.kind === 'stick' && (st?.phase === 'play' || st?.phase === 'intro'); $('#touch').hidden = !on;
  if (on) { $('#ta').textContent = p.pad.a; $('#tb').textContent = p.pad.b; } else Object.assign(local.touch, { x: 0, y: 0, a: 0, b: 0 });
}
{
  const z = $('#tz'), b = $('#tbase'), k = $('#tknob'), t = local.touch; let id = null, ox, oy;
  const set = (x, y) => { t.x = x; t.y = y; k.style.transform = `translate(${x * 42}px,${y * 42}px)`; };
  z.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; z.setPointerCapture(id); ox = e.clientX; oy = e.clientY; const q = z.offsetParent.getBoundingClientRect(); b.style.left = `${(ox - q.left) / zoom.k}px`; b.style.top = `${(oy - q.top) / zoom.k}px`; e.preventDefault(); });
  z.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; let x = (e.clientX - ox) / 48 / zoom.k, y = (e.clientY - oy) / 48 / zoom.k; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } set(l < 0.15 ? 0 : x, l < 0.15 ? 0 : y); });
  const up = (e) => { if (e.pointerId !== id) return; id = null; set(0, 0); b.style.left = b.style.top = ''; }; for (const v of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(v, up);
  for (const [q, n] of [['#ta', 'a'], ['#tb', 'b']]) { const e = $(q); e.addEventListener('pointerdown', (v) => { e.setPointerCapture(v.pointerId); t[n] = 1; e.classList.add('on'); v.preventDefault(); }); for (const v of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(v, () => { t[n] = 0; e.classList.remove('on'); }); }
}
addEventListener('contextmenu', (e) => { if (e.target.closest?.('#touch, #cv')) e.preventDefault(); });
$('#phone button').onclick = () => { if (matchMedia('(orientation: portrait)').matches && !document.fullscreenEnabled) return void (location.href = './turn.html#index.html?itt=1'); // iPhone: elforgatva több hely marad a képnek
  $('#phone').hidden = true; setFull(true); boot(); };
if (phoneScreen && !guest && !new URLSearchParams(location.search).has('itt')) $('#phone').hidden = false; else boot();
if (matchMedia('(pointer: coarse)').matches) noZoom();
keepAwake(); // telefonról játszva a gép tétlennek hiszi magát, ne sötétüljön el
requestAnimationFrame(loop);
