import { drawArt, strokeLines, randomArt, COLORS, INKS, SHAPES } from './art.js';
import { icon } from './icons.js';
const $ = (s) => document.querySelector(s), load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privát mód */ } };
const show = (id) => ['enter', 'edit', 'pad'].forEach((k) => ($(`#${k}`).hidden = k !== id));
const LIGHT = ['#8fd3ff', '#ffd23f', '#f3f6ff', '#ffb3d1', '#ff8a3d', '#ff6fb0'];
let ws, code = (new URLSearchParams(location.search).get('szoba') || '').toUpperCase(), color = 0, me = null, st = null, games = [], pad = null, stop = false, wantJoin = false;
let name = load('fl-name') || '', art = load('fl-art') || { s: 0, l: [] };
const token = () => load(`fl-t-${code}`), send = (m) => ws?.readyState === 1 && ws.send(JSON.stringify(m));

function connect() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => { $('#net').hidden = true; if (wantJoin || token()) join(); else if (code) send({ m: 'peek', room: code }); };
  ws.onmessage = (e) => on(JSON.parse(e.data)); ws.onclose = () => { if (stop) return; $('#net').hidden = false; $('#net').textContent = 'Megszakadt a kapcsolat, újrapróbálom…'; setTimeout(connect, 1200); };
}
const join = () => { wantJoin = true; send({ m: 'join', room: code, token: token(), name, art }); };
function on(m) {
  if (m.m === 'peek') { if (!m.ok) return enter('Nincs ilyen szoba. Nézd meg még egyszer a kódot!'); color = m.c; edit(); }
  else if (m.m === 'noroom') { wantJoin = false; try { localStorage.removeItem(`fl-t-${code}`); } catch { /* privát mód */ } enter('Ez a szoba már bezárt. Kérj új kódot!'); }
  else if (m.m === 'you') { me = m.id; color = m.c; games = m.games; name = m.name; art = m.art; save(`fl-t-${code}`, m.token); history.replaceState(null, '', `?szoba=${code}`); head(); show('pad'); }
  else if (m.m === 'st') { st = m; status(); } else if (m.m === 'pad') setPad(m.pad); else if (m.m === 'buzz') navigator.vibrate?.(m.ms);
  else if (m.m === 'bye') { stop = true; $('#net').hidden = false; $('#net').textContent = m.why; }
}
function enter(err = '') { show('enter'); $('#enter .err').textContent = err; }
$('#enter form').onsubmit = (e) => { e.preventDefault(); code = $('#code').value.trim().toUpperCase(); if (code.length !== 4) return enter('A kód négy betűből áll.'); if (token()) join(); else send({ m: 'peek', room: code }); };

// --- karakterrajzoló ---
let ink = 0, wide = 1; const WID = [[5, 'Vékony'], [9, 'Közepes'], [18, 'Vastag']], ac = $('#art').getContext('2d');
const paint = () => { ac.setTransform(3, 0, 0, 3, 0, 0); ac.clearRect(0, 0, 200, 200); drawArt(ac, art, COLORS[color], undefined, false); $('#tip').hidden = art.l.length > 0; };
function edit() { show('edit'); $('#name').value = name; $('#ready').textContent = me ? 'Kész' : 'Beszállok'; paint(); }
INKS.forEach((c, i) => { const b = document.createElement('button'); b.style.setProperty('--c', c); b.setAttribute('aria-label', ['Tinta', 'Fehér', 'Piros', 'Sárga', 'Zöld', 'Kék', 'Rózsaszín', 'Barna'][i]); b.setAttribute('aria-pressed', i === 0); b.onclick = () => { ink = i; [...$('#inks').children].forEach((q, k) => q.setAttribute('aria-pressed', k === i)); }; $('#inks').append(b); });
/** Ujjal rajzolás egy vásznon; a pontokat a megadott egységekben adja vissza. */
function sketch(cv, { start, move, end, w, h }) {
  let id = null; const pt = (e) => { const r = cv.getBoundingClientRect(), b = cv.clientLeft; return [((e.clientX - r.left - b) / cv.clientWidth) * w(), ((e.clientY - r.top - b) / cv.clientHeight) * h()].map((v) => Math.round(v * 10) / 10); };
  cv.addEventListener('pointerdown', (e) => { if (id !== null) return; if (start(...pt(e)) === false) return; id = e.pointerId; cv.setPointerCapture(id); e.preventDefault(); });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId === id) for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) move(...pt(q)); });
  const up = (e) => { if (e.pointerId === id) { id = null; end(); } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
const far = (l, x, y, d) => Math.hypot(l.at(-2) - x, l.at(-1) - y) >= d;
sketch($('#art'), { w: () => 200, h: () => 200, start: (x, y) => { art.l.push([ink, WID[wide][0], x, y]); paint(); }, move: (x, y) => { const l = art.l.at(-1); if (far(l, x, y, 2.5)) { l.push(x, y); paint(); } }, end: () => save('fl-art', art) });
$('#size').textContent = WID[wide][1]; $('#size').onclick = () => { wide = (wide + 1) % 3; $('#size').textContent = WID[wide][1]; };
$('#shape').onclick = () => { art.s = (art.s + 1) % SHAPES; paint(); }; $('#undo').onclick = () => { art.l.pop(); paint(); }; $('#rnd').onclick = () => { art = randomArt(); paint(); };
$('#ready').onclick = () => { name = $('#name').value.trim(); if (!name) { $('#name').focus(); $('#name').placeholder = 'Írd be a neved!'; return; } if (!art.l.length) art = { ...randomArt(), s: art.s }; save('fl-name', name); save('fl-art', art); if (me) { send({ m: 'look', name, art }); head(); show('pad'); } else join(); };
function head() { $('#nm').textContent = name; $('#pad').style.setProperty('--c', COLORS[color]); const c = $('#me').getContext('2d'); c.setTransform(0.6, 0, 0, 0.6, 0, 0); c.clearRect(0, 0, 200, 200); drawArt(c, art, COLORS[color]); }
$('#redraw').onclick = () => { release(); edit(); };

// --- állapot, menü ---
let armed = 0;
function status() {
  const cap = st.cap === me, lob = st.phase === 'lobby', m = $('#menu'); m.hidden = !cap || st.phase === 'podium' || st.phase === 'result'; m.textContent = lob ? 'Játékok' : 'Kilépés'; armed = 0; $('#redraw').hidden = !lob; $('#next').hidden = !(cap && (st.phase === 'result' || st.phase === 'podium')); if (!lob) $('#pick').close(); if (!lob && !$('#edit').hidden && me) { $('#ready').click(); show('pad'); } waitText();
}
$('#menu').onclick = () => { if (st.phase === 'lobby') { release(); menu(); $('#pick').showModal(); } else if (armed) send({ m: 'cmd', c: 'quit' }); else { armed = 1; $('#menu').textContent = 'Biztos?'; setTimeout(() => { if (armed) { armed = 0; status(); } }, 2500); } };
$('#shut').onclick = () => $('#pick').close(); $('#next').onclick = () => send({ m: 'cmd', c: 'next' });
function menu() {
  const L = $('#list'); L.replaceChildren(); const sec = (t, items) => { const h = document.createElement('h3'), g = document.createElement('div'); h.textContent = t; g.className = 'g'; for (const [id, n, bg, go, keep] of items) { const b = document.createElement('button'); if (bg) b.style.cssText = `--bg:${bg};--fg:${LIGHT.includes(bg) || bg === '#ffc21a' ? '#1d1b4c' : '#fff'}`; if (id) b.innerHTML = icon(id); b.append(n); b.onclick = () => { send({ m: 'cmd', ...go }); if (!keep) $('#pick').close(); }; g.append(b); } L.append(h, g); };
  const of = (c) => games.filter((g) => g.cat === c).map((g) => [g.id, g.name, g.bg, { c: 'start', id: g.id }]);
  sec('Egész estés', [['cup', 'Kupa, 5 futam', '#ffc21a', { c: 'cup' }], ['random', 'Mindegy, mi', '', { c: 'random' }]]); sec('Egymás ellen', of('vs')); sec('Együtt', of('coop')); sec('Botok', [['', 'Új bot', '', { c: 'bot+' }, 1], ['', 'Bot el', '', { c: 'bot-' }, 1]]);
}
function waitText() {
  if (pad?.kind !== 'wait' || !st) return; const [h, p] = [$('#wait h2'), $('#wait p')]; if (pad.why === 'late') { h.textContent = 'Mindjárt te jössz!'; p.textContent = 'Megy egy menet, a következőben már játszol.'; return; }
  if (st.phase === 'podium') { const l = [...st.players].sort((a, b) => b.cup - a.cup), y = st.players.find((q) => q.id === me); h.textContent = `${l.findIndex((q) => q.cup === y?.cup) + 1}. hely a kupán`; p.textContent = `${y?.cup ?? 0} pontot gyűjtöttél.`; return; }
  const r = st.result, x = r?.rank.find((q) => q.id === me); if (!r) return; h.textContent = r.coop ? (r.win ? 'Sikerült!' : 'Majd legközelebb!') : !x ? 'Vége a menetnek' : x.place === 1 ? 'Nyertél!' : `${x.place}. hely`; p.textContent = r.coop ? r.note : x ? `Eredmény: ${x.label}${x.pts ? `, +${x.pts} pont` : ''}` : '';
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
const keys = new Set(), typing = () => $('#stick').hidden || $('#pad').hidden || $('#pick').open;
function kb(e, d) { if (typing()) return; const c = e.code; if (!/^(Key[WASDX]|Arrow|Space|Shift)/.test(c)) return; e.preventDefault(); if (e.repeat) return; d ? keys.add(c) : keys.delete(c); const h = (...a) => (a.some((q) => keys.has(q)) ? 1 : 0); let x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'), y = h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp'); const l = Math.hypot(x, y) || 1; inp.x = x / l; inp.y = y / l; inp.a = h('Space'); inp.b = h('KeyX', 'ShiftLeft', 'ShiftRight'); $('#A').classList.toggle('on', !!inp.a); $('#B').classList.toggle('on', !!inp.b); setKnob(); push(); }
addEventListener('keydown', (e) => kb(e, 1)); addEventListener('keyup', (e) => kb(e, 0)); addEventListener('blur', () => release());

// --- rajzos irányítók (emlékrajz, kerék, golyópálya) ---
const dc = $('#dc'), dx = dc.getContext('2d'); let lines = [], live = null, round = -1, dim = [200, 200];
function setPad(p) {
  const same = pad?.kind === p.kind; pad = p; if (!same) { release(); lines = []; live = null; round = -1; } const drawKind = ['memo', 'wheel', 'strip'].includes(p.kind); $('#stick').hidden = !(p.kind === 'stick' || p.kind === 'lobby'); $('#draw').hidden = !drawKind; $('#wait').hidden = p.kind !== 'wait'; $('#A').textContent = p.a || ''; $('#B').textContent = p.b || '';
  if (p.kind === 'memo') { if (p.round !== round) { round = p.round; lines = []; live = null; } if (!p.on) live = null; $('#dt').textContent = p.text; } if (p.kind === 'strip') { lines = p.lines; $('#dt').textContent = 'Vezesd a golyókat a dobozhoz!'; } if (p.kind === 'wheel') $('#dt').textContent = 'Rajzolj egy kereket, egy vonallal!';
  $('#draw').classList.toggle('lock', p.kind === 'memo' && !p.on); $('#draw .row').hidden = p.kind === 'wheel'; waitText(); if (drawKind) fit();
}
function fit() { if ($('#draw').hidden) return; dim = pad.kind === 'strip' ? [pad.w, pad.H] : [200, 200]; const s = $('#draw'), aw = s.clientWidth - 12, ah = s.clientHeight - $('#dt').offsetHeight - ($('#draw .row').hidden ? 0 : 54) - 38, k = Math.min(aw / dim[0], ah / dim[1]), w = Math.max(60, dim[0] * k), h = Math.max(60, dim[1] * k); dc.style.width = `${w + 10}px`; dc.style.height = `${h + 10}px`; const d = Math.min(3, devicePixelRatio || 1); dc.width = Math.round(w * d); dc.height = Math.round(h * d); redraw(); }
addEventListener('resize', fit);
function redraw() {
  const [w, h] = dim, c = dx; c.setTransform(dc.width / w, 0, 0, dc.height / h, 0, 0); c.clearRect(0, 0, w, h); const t = w / dc.clientWidth;
  if (pad.kind === 'wheel') { c.strokeStyle = '#c6d7f8'; c.lineWidth = 2; for (const r of [33, 66, 98]) { c.beginPath(); c.arc(100, 100, r, 0, 7); c.stroke(); } const l = live || lines.at(-1); if (l) strokeLines(c, [[0, 9, ...l]]); c.fillStyle = '#ff4040'; c.beginPath(); c.arc(100, 100, 6, 0, 7); c.fill(); }
  else if (pad.kind === 'memo') strokeLines(c, live ? [...lines, live] : lines);
  else { c.save(); c.translate(-pad.x, 0); c.fillStyle = '#7b3fb5'; for (const q of pad.walls) c.fillRect(...q); c.fillStyle = '#ffc21a'; c.fillRect(pad.goal[0], pad.goal[1], pad.goal[2], 100); c.fillStyle = '#ff4040'; c.fillRect(pad.from[0] - 40, 0, 80, 46); c.fillStyle = '#1d1b4c'; c.font = `800 ${16 * t}px Shantell`; c.textAlign = 'center'; c.fillText('Cél', pad.goal[0] + 90, 860); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = COLORS[color]; c.lineWidth = Math.max(12, 5 * t); for (const l of live ? [...lines, live] : lines) { c.beginPath(); for (let i = 0; i < l.length; i += 2) c[i ? 'lineTo' : 'moveTo'](l[i], l[i + 1]); c.stroke(); } c.restore(); }
}
const X = () => (pad.kind === 'strip' ? pad.x : 0);
sketch(dc, { w: () => dim[0], h: () => dim[1],
  start(x, y) { if (pad.kind === 'memo') { if (!pad.on) return false; live = [0, 7, x, y]; } else live = [x + X(), y]; redraw(); },
  move(x, y) { if (!live) return; x = Math.max(0, Math.min(dim[0], x)); y = Math.max(0, Math.min(dim[1], y)); if (live.length < (pad.kind === 'strip' ? 238 : 700) && far(live, x + X(), y, pad.kind === 'strip' ? 14 : 2.5)) { live.push(x + X(), y); redraw(); } },
  end() { if (!live) return; const l = live; live = null; if (pad.kind === 'wheel') { if (l.length >= 6) { lines = [l]; send({ m: 'wheel', l }); } } else if (pad.kind === 'memo') { lines.push(l); send({ m: 'draw', l: lines }); } else if (l.length >= 4) { lines = [...lines, l]; send({ m: 'line', l }); } redraw(); } });
$('#du').onclick = () => { if (pad.kind === 'strip') return send({ m: 'undo' }); if (!pad.on) return; lines.pop(); send({ m: 'draw', l: lines }); redraw(); };
$('#dx').onclick = () => { if (pad.kind === 'strip') return send({ m: 'clear' }); if (!pad.on) return; lines = []; send({ m: 'draw', l: [] }); redraw(); };
document.addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('gesturestart', (e) => e.preventDefault());
if (!code) enter(); connect();
