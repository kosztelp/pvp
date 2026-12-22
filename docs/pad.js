import { drawArt, strokeLines, COLORS } from './art.js';
import { makeEditor, sketch, far } from './editor.js';
import { dial, cleanCode } from './net.js';
const $ = (s) => document.querySelector(s), load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privát mód */ } };
const show = (id) => ['enter', 'edit', 'pad'].forEach((k) => ($(`#${k}`).hidden = k !== id));
let ws, code = cleanCode(new URLSearchParams(location.search).get('szoba')), color = 0, me = null, st = null, games = [], pad = null, stop = false, wantJoin = false;
let name = load('fl-name') || '', art = load('fl-art') || { s: 0, l: [] };
const token = () => load(`fl-t-${code}`), send = (m) => ws?.readyState === 1 && ws.send(JSON.stringify(m));

let tries = 0;
const WHY = { lassú: 'Nem sikerült kapcsolódni. Legyetek egy wifin, és kapcsold ki a VPN-t!', jelzo: 'Nincs internet, vagy nem érhető el a közvetítő. Újrapróbálom…', böngésző: 'Ez a böngésző nem tud így csatlakozni. Próbáld Chrome-mal vagy Safarival!' };
const net = (t) => { $('#net').hidden = !t; $('#net').textContent = t || ''; };
function connect() {
  if (code.length !== 4) return enter(); net('Kapcsolódás…'); const w = (ws = dial(code));
  w.onopen = () => { tries = 0; net(''); if (wantJoin || token()) join(); else send({ m: 'peek' }); };
  w.onmessage = (d) => { if (ws === w) on(JSON.parse(d)); };
  w.onclose = (why) => { if (stop || ws !== w) return; tries++; if (why === 'nincs' && (!me || tries > 15)) { net(''); me = null; wantJoin = false; return enter(token() ? 'Ez a szoba most nincs nyitva. Fut a játék a nagy képernyőn?' : 'Nincs ilyen szoba. Nézd meg még egyszer a kódot!'); } net(WHY[why] || 'Megszakadt a kapcsolat, újrapróbálom…'); setTimeout(() => ws === w && connect(), 1500); };
}
const join = () => { wantJoin = true; send({ m: 'join', token: token(), name, art }); };
function on(m) {
  if (m.m === 'peek') { color = m.c; edit(); }
  else if (m.m === 'you') { me = m.id; color = m.c; games = m.games; name = m.name; art = m.art; save(`fl-t-${code}`, m.token); history.replaceState(null, '', `?szoba=${code}`); head(); show('pad'); }
  else if (m.m === 'st') { st = m; status(); } else if (m.m === 'pad') setPad(m.pad); else if (m.m === 'buzz') navigator.vibrate?.(m.ms);
  else if (m.m === 'bye') { stop = true; $('#net').hidden = false; $('#net').textContent = m.why; }
}
function enter(err = '') { show('enter'); $('#enter .err').textContent = err; }
$('#enter form').onsubmit = (e) => { e.preventDefault(); code = cleanCode($('#code').value); if (code.length !== 4) return enter('A kód négy betűből áll.'); $('#enter .err').textContent = ''; tries = 0; connect(); };

// --- karakterrajzoló ---
const ed = makeEditor((n, a) => { name = n; art = a; save('fl-name', name); save('fl-art', art); if (me) { send({ m: 'look', name, art }); head(); show('pad'); } else join(); });
function edit() { show('edit'); ed.open(name, art, COLORS[color], me ? 'Kész' : 'Beszállok'); }
function head() { $('#nm').textContent = name; $('#pad').style.setProperty('--c', COLORS[color]); const c = $('#me').getContext('2d'); c.setTransform(0.6, 0, 0, 0.6, 0, 0); c.clearRect(0, 0, 200, 200); drawArt(c, art, COLORS[color]); }
$('#redraw').onclick = () => { release(); edit(); };

// --- állapot, menü ---
function status() {
  const cap = st.cap === me, lob = st.phase === 'lobby', m = $('#menu'); m.hidden = !cap || st.phase === 'podium' || st.phase === 'result'; m.textContent = lob ? 'Játékok' : 'Szünet'; labels(); pause(cap); $('#redraw').hidden = !lob; $('#next').hidden = !(cap && (st.phase === 'result' || st.phase === 'podium')); if (!lob) $('#pick').close(); if (!lob && !$('#edit').hidden && me) { $('#ready').click(); show('pad'); } waitText();
}
$('#menu').onclick = () => { if (st.phase === 'lobby') { release(); menu(); $('#pick').showModal(); } else { release(); send({ m: 'cmd', c: 'pause' }); } };
/** Szünetben mindenki látja, hogy áll a játék; folytatni a választó játékos tud. */
function pause(cap) { const d = $('#pause'); if (!st.paused || !me) { if (d.open) { d.close(); document.activeElement?.blur(); } return; } $('#pb').hidden = !cap; $('#pb [data-c=restart]').hidden = st.phase !== 'intro' && st.phase !== 'play'; $('#pause p').textContent = cap ? 'A játék mindenkinél áll.' : `${st.players.find((p) => p.id === st.cap)?.name ?? 'A nagy képernyő'} tudja folytatni.`; if (!d.open) { release(); d.showModal(); } }
$('#pause').addEventListener('cancel', (e) => { e.preventDefault(); if (st.cap === me) send({ m: 'cmd', c: 'resume' }); }); document.querySelectorAll('#pb button').forEach((b) => (b.onclick = () => send({ m: 'cmd', c: b.dataset.c })));
$('#shut').onclick = () => $('#pick').close(); $('#next').onclick = () => send({ m: 'cmd', c: 'next' });
function menu() {
  const L = $('#list'); L.replaceChildren(); const sec = (t, items) => { const h = document.createElement('h3'), g = document.createElement('div'); h.textContent = t; g.className = 'g'; for (const [id, n, go, keep] of items) { const b = document.createElement('button'); b.textContent = n; b.toggleAttribute('aria-current', !!id && id === st.sel); b.onclick = () => { send({ m: 'cmd', ...go }); if (!keep) $('#pick').close(); }; g.append(b); } L.append(h, g); };
  const of = (c) => games.filter((g) => g.cat === c).map((g) => [g.id, g.name, { c: 'start', id: g.id }]);
  sec('Egész estés', [['cup', 'Kupa', { c: 'cup' }], ['random', 'Véletlen', { c: 'random' }]]); sec('Egymás ellen', of('vs')); sec('Együtt', of('coop')); sec('Botok', [['', 'Új bot', { c: 'bot+' }, 1], ['', 'Bot el', { c: 'bot-' }, 1]]);
}
function waitText() {
  if (pad?.kind !== 'wait' || !st) return; const [h, p] = [$('#wait h2'), $('#wait p')]; if (pad.why === 'late') { h.textContent = 'Te jössz a következőben'; p.textContent = 'Most megy egy menet.'; return; }
  if (st.phase === 'podium') { const l = [...st.players].sort((a, b) => b.cup - a.cup), y = st.players.find((q) => q.id === me); h.textContent = `${l.findIndex((q) => q.cup === y?.cup) + 1}. hely a kupán`; p.textContent = `${y?.cup ?? 0} pontot gyűjtöttél.`; return; }
  const r = st.result, x = r?.rank.find((q) => q.id === me); if (!r) return; h.textContent = r.coop ? (r.win ? 'Megcsináltátok' : 'Elbuktatok') : !x ? 'Vége a menetnek' : x.place === 1 ? 'Nyertél' : `${x.place}. hely`; p.textContent = r.coop ? r.note : x ? `Eredmény: ${x.label}${x.pts ? `, +${x.pts} pont` : ''}` : '';
}

/** A menüben csak a választó játékos léptet és indít, a többiek jelezni tudnak. */
function labels() {
  const lob = pad?.kind === 'lobby', cap = st?.cap === me; $('#A').textContent = lob && !cap ? 'Jelzés' : pad?.a || ''; $('#B').textContent = lob && !cap ? '' : pad?.b || '';
  $('#sel').hidden = !lob; if (lob && st) $('#sel').textContent = cap ? { cup: 'Kupa', random: 'Véletlen' }[st.sel] ?? games.find((g) => g.id === st.sel)?.name ?? '' : `${st.players.find((p) => p.id === st.cap)?.name ?? 'Valaki'} választ`;
}

// --- irányítók ---
const inp = { x: 0, y: 0, a: 0, b: 0 }; let sent = '', sentAt = 0;
function push(force) { const s = JSON.stringify({ m: 'in', x: Math.round(inp.x * 50) / 50, y: Math.round(inp.y * 50) / 50, a: inp.a, b: inp.b }), n = performance.now(); if (s === sent && !force) return; sent = s; sentAt = n; if (ws?.readyState === 1) ws.send(s); }
setInterval(() => { if ($('#stick').hidden) return; if (performance.now() - sentAt > 180 && (inp.x || inp.y || inp.a || inp.b)) push(true); else push(); }, 33);
const zone = $('#zone'), base = $('#base'), knob = $('#knob'); let sid = null, ox = 0, oy = 0;
const setKnob = () => (knob.style.transform = `translate(${inp.x * 55}px,${inp.y * 55}px)`), home = () => { base.style.left = '50%'; base.style.top = '56%'; };
zone.addEventListener('pointerdown', (e) => { if (sid !== null) return; sid = e.pointerId; zone.setPointerCapture(sid); const r = zone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; base.style.left = `${ox - r.left}px`; base.style.top = `${oy - r.top}px`; e.preventDefault(); });
zone.addEventListener('pointermove', (e) => { if (e.pointerId !== sid) return; let x = (e.clientX - ox) / 58, y = (e.clientY - oy) / 58; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (l < 0.14) x = y = 0; inp.x = x; inp.y = y; setKnob(); });
const lift = (e) => { if (e.pointerId !== sid) return; sid = null; inp.x = inp.y = 0; setKnob(); home(); push(); }; zone.addEventListener('pointerup', lift); zone.addEventListener('pointercancel', lift);
for (const k of ['a', 'b']) { const b = $(`#${k.toUpperCase()}`), set = (v) => { inp[k] = v; b.classList.toggle('on', !!v); push(); }; b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); set(1); e.preventDefault(); }); for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => set(0)); }
function release() { sid = null; Object.assign(inp, { x: 0, y: 0, a: 0, b: 0 }); keys.clear(); setKnob(); home(); $('#A').classList.remove('on'); $('#B').classList.remove('on'); push(); }
// Számítógépről is játszható: WASD vagy nyilak, szóköz = A, X vagy Shift = B.
const keys = new Set(), typing = () => $('#stick').hidden || $('#pad').hidden || $('#pick').open || $('#pause').open;
function kb(e, d) { if (typing()) return; const c = e.code; if (!/^(Key[WASDX]|Arrow|Space|Shift)/.test(c)) return; e.preventDefault(); if (e.repeat) return; d ? keys.add(c) : keys.delete(c); const h = (...a) => (a.some((q) => keys.has(q)) ? 1 : 0); let x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'), y = h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp'); const l = Math.hypot(x, y) || 1; inp.x = x / l; inp.y = y / l; inp.a = h('Space'); inp.b = h('KeyX', 'ShiftLeft', 'ShiftRight'); $('#A').classList.toggle('on', !!inp.a); $('#B').classList.toggle('on', !!inp.b); setKnob(); push(); }
addEventListener('keydown', (e) => kb(e, 1)); addEventListener('keyup', (e) => kb(e, 0)); addEventListener('blur', () => release());

// --- rajzos irányítók (emlékrajz, kerék, golyópálya) ---
const dc = $('#dc'), dx = dc.getContext('2d'); let lines = [], live = null, round = -1, dim = [200, 200];
function setPad(p) {
  const same = pad?.kind === p.kind; pad = p; if (!same) { release(); lines = []; live = null; round = -1; } const drawKind = ['memo', 'wheel', 'strip'].includes(p.kind); $('#stick').hidden = !(p.kind === 'stick' || p.kind === 'lobby'); $('#draw').hidden = !drawKind; $('#wait').hidden = p.kind !== 'wait'; labels();
  if (p.kind === 'memo') { if (p.round !== round) { round = p.round; lines = []; live = null; } if (!p.on) live = null; $('#dt').textContent = p.text; } if (p.kind === 'strip') { lines = p.lines; $('#dt').textContent = 'Vezesd a golyókat célba'; } if (p.kind === 'wheel') $('#dt').textContent = 'Rajzolj egy kereket, egy vonallal';
  $('#draw').classList.toggle('lock', p.kind === 'memo' && !p.on); $('#draw .row').hidden = p.kind === 'wheel'; waitText(); if (drawKind) fit();
}
function fit() { if ($('#draw').hidden) return; dim = pad.kind === 'strip' ? [pad.w, pad.H] : [200, 200]; const s = $('#draw'), aw = s.clientWidth - 12, ah = s.clientHeight - $('#dt').offsetHeight - ($('#draw .row').hidden ? 0 : 54) - 38, k = Math.min(aw / dim[0], ah / dim[1]), w = Math.max(60, dim[0] * k), h = Math.max(60, dim[1] * k); dc.style.width = `${w + 10}px`; dc.style.height = `${h + 10}px`; const d = Math.min(3, devicePixelRatio || 1); dc.width = Math.round(w * d); dc.height = Math.round(h * d); redraw(); }
addEventListener('resize', fit);
function redraw() {
  const [w, h] = dim, c = dx; c.setTransform(dc.width / w, 0, 0, dc.height / h, 0, 0); c.clearRect(0, 0, w, h); const t = w / dc.clientWidth;
  if (pad.kind === 'wheel') { c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; for (const r of [33, 66, 98]) { c.beginPath(); c.arc(100, 100, r, 0, 7); c.stroke(); } const l = live || lines.at(-1); if (l) strokeLines(c, [[0, 9, ...l]]); c.fillStyle = COLORS[color]; c.beginPath(); c.arc(100, 100, 6, 0, 7); c.fill(); }
  else if (pad.kind === 'memo') strokeLines(c, live ? [...lines, live] : lines);
  else { c.save(); c.translate(-pad.x, 0); c.fillStyle = '#5b6b86'; for (const q of pad.walls) c.fillRect(...q); c.fillStyle = '#ffb91a'; c.fillRect(pad.goal[0], pad.goal[1], pad.goal[2], 100); c.fillStyle = '#eef0ea'; c.fillRect(pad.from[0] - 40, 0, 80, 46); c.fillStyle = '#0a0d13'; c.font = `700 ${16 * t}px Saira`; c.textAlign = 'center'; c.fillText('Cél', pad.goal[0] + 90, 860); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = COLORS[color]; c.lineWidth = Math.max(12, 5 * t); for (const l of live ? [...lines, live] : lines) { c.beginPath(); for (let i = 0; i < l.length; i += 2) c[i ? 'lineTo' : 'moveTo'](l[i], l[i + 1]); c.stroke(); } c.restore(); }
}
const X = () => (pad.kind === 'strip' ? pad.x : 0);
sketch(dc, { w: () => dim[0], h: () => dim[1],
  start(x, y) { if (pad.kind === 'memo') { if (!pad.on) return false; live = [0, 7, x, y]; } else live = [x + X(), y]; redraw(); },
  move(x, y) { if (!live) return; x = Math.max(0, Math.min(dim[0], x)); y = Math.max(0, Math.min(dim[1], y)); if (live.length < (pad.kind === 'strip' ? 238 : 700) && far(live, x + X(), y, pad.kind === 'strip' ? 14 : 2.5)) { live.push(x + X(), y); redraw(); } },
  end() { if (!live) return; const l = live; live = null; if (pad.kind === 'wheel') { if (l.length >= 6) { lines = [l]; send({ m: 'wheel', l }); } } else if (pad.kind === 'memo') { lines.push(l); send({ m: 'draw', l: lines }); } else if (l.length >= 4) { lines = [...lines, l]; send({ m: 'line', l }); } redraw(); } });
$('#du').onclick = () => { if (pad.kind === 'strip') return send({ m: 'undo' }); if (!pad.on) return; lines.pop(); send({ m: 'draw', l: lines }); redraw(); };
$('#dx').onclick = () => { if (pad.kind === 'strip') return send({ m: 'clear' }); if (!pad.on) return; lines = []; send({ m: 'draw', l: [] }); redraw(); };
document.addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('gesturestart', (e) => e.preventDefault());
if (code) connect(); else enter();
const awake = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').catch(() => {}); }; addEventListener('pointerdown', awake, { once: true }); document.addEventListener('visibilitychange', awake);
$('#full').hidden = !document.fullscreenEnabled; $('#full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).catch(() => {});
