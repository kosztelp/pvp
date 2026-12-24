import { drawArt, strokeLines, COLORS } from './art.js';
import { makeEditor, sketch, far } from './editor.js';
import { dial, cleanCode } from './net.js';
import { profile, level, award } from './profile.js';
import { gainText } from './gain.js';
import { keepAwake } from './awake.js';
import { zoom, noZoom } from './zoom.js';
const $ = (s) => document.querySelector(s), load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privát mód */ } };
const show = (id) => ['link', 'enter', 'edit', 'pad'].forEach((k) => ($(`#${k}`).hidden = k !== id));
let ws, code = cleanCode(new URLSearchParams(location.search).get('szoba')), color = 0, me = null, st = null, games = [], pad = null, stop = false, wantJoin = false;
let prof = profile(load('fl-xp')), gain = null, name = load('fl-name') || '', art = load('fl-art') || { s: 0, l: [] };
const token = () => load(`fl-t-${code}`), send = (m) => ws?.readyState === 1 && ws.send(JSON.stringify(m));

let tries = 0, since = 0, last = null;
const WHY = { lassú: 'Nem sikerült kapcsolódni. Legyetek egy wifin, és kapcsold ki a VPN-t!', jelzo: 'Nincs internet, vagy nem érhető el a közvetítő. Újrapróbálom…', böngésző: 'Ez a böngésző nem tud így csatlakozni. Próbáld Chrome-mal vagy Safarival!' };
/** A telefonok alkalmazásonként engedik a helyi hálózat elérését. iPhone-on a Safari ezt nem kéri, a többi böngésző igen; tiltva a kapcsolat szó nélkül elakad. */
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA), APP = /CriOS/.test(UA) ? 'Chrome' : /FxiOS/.test(UA) ? 'Firefox' : /EdgiOS/.test(UA) ? 'Edge' : /Android/.test(UA) ? (/SamsungBrowser/.test(UA) ? 'Samsung Internet' : /Firefox/.test(UA) ? 'Firefox' : /EdgA/.test(UA) ? 'Edge' : 'Chrome') : '';
const PERM = !APP ? [] : IOS ? [`Engedd a ${APP}-ot a helyi hálózatra: Beállítások, Adatvédelem és biztonság, Helyi hálózat, ${APP} be. Utána zárd be és nyisd meg újra.`, 'Gyorsabb megoldás: nyisd meg ezt a linket Safariban.'] : [`Nézd meg a telefon beállításaiban: Alkalmazások, ${APP}, Engedélyek. Ha van ott „Közeli eszközök”, engedélyezd.`, 'Ha a böngésző a helyi hálózat eléréséről kérdez, engedd meg.'];
const net = (t) => { $('#net').hidden = !t; $('#net').textContent = t || ''; };
/** Belépés előtti várakozás: mindig látszik, hol tart, és ha elakadt, mit lehet tenni. */
function linkInfo() {
  if ($('#link').hidden || stop) return; const sec = (Date.now() - since) / 1000, bad = sec > 7 || tries > 0, w = ws?.readyState === 0 ? ws : last, tv = w?.step === 'kepernyo';
  $('#lt').textContent = bad ? (tv ? 'Nem találom az utat a nagy képernyőhöz' : 'Nem érem el az internetet') : 'Kapcsolódás'; $('#ls').textContent = `${code} szoba. ${bad ? 'Közben tovább próbálkozom.' : 'Pár másodperc.'}`;
  $('#lh').hidden = !bad; $('#lh').replaceChildren(...(tv ? [...PERM, 'Csatlakozz ugyanarra a wifire, amin a nagy képernyő van.', 'Kapcsold ki a VPN-t és az adatforgalom-csökkentőt.', 'Vendégwifi nem jó: ott az eszközök nem látják egymást.', 'Ha így sem megy, oszd meg az egyik telefon netjét, és mindenki arra csatlakozzon, a nagy képernyő is.'].filter((_, i) => !(IOS && APP && (i === 3 || i === 4))) : ['Nézd meg, van-e internet a telefonon.', 'Kapcsold ki a VPN-t és a reklámszűrőt.', 'Próbáld a másik hálózaton: wifi helyett mobilnet, vagy fordítva.']).map((t) => { const l = document.createElement('li'); l.textContent = t; return l; }));
  $('#lb').hidden = !bad; $('#lc').hidden = !(bad && tv && IOS && APP); const f = (k) => (w?.paths.has(k) ? 'van' : 'nincs'); $('#ld').textContent = bad && tv ? `Helyi út: ${f('host')}, internetes: ${f('srflx')}${w?.paths.has('relay') ? ', tartalék: van' : ''}` : '';
}
setInterval(linkInfo, 500);
function connect() {
  if (code.length !== 4) return enter(); if (me) net('Kapcsolódás…'); else { if ($('#link').hidden) { since = Date.now(); last = null; } net(''); show('link'); } const w = (ws = dial(code)); linkInfo();
  w.onopen = () => { tries = 0; net(''); if (wantJoin || token()) join(); else send({ m: 'peek' }); };
  w.onmessage = (d) => { if (ws === w) on(JSON.parse(d)); };
  w.onclose = (why) => { if (stop || ws !== w) return; tries++; last = w; if (why === 'nincs' && (!me || tries > 15)) { net(''); me = null; wantJoin = false; return enter(token() ? 'Ez a szoba most nincs nyitva. Fut a játék a nagy képernyőn?' : 'Nincs ilyen szoba. Nézd meg még egyszer a kódot!'); } if (me) net(WHY[why] || 'Megszakadt a kapcsolat, újrapróbálom…'); else { show('link'); if (why === 'böngésző') net(WHY[why]); } setTimeout(() => ws === w && connect(), 1500); };
}
const join = () => { wantJoin = true; send({ m: 'join', token: token(), name, art, rank: level(prof.xp).lv }); };
function on(m) {
  if (m.m === 'peek') { color = m.c; edit(); }
  else if (m.m === 'you') { me = m.id; color = m.c; games = m.games; name = m.name; art = m.art; save(`fl-t-${code}`, m.token); history.replaceState(null, '', `?szoba=${code}`); head(); show('pad'); }
  else if (m.m === 'st') { st = m; reward(); status(); } else if (m.m === 'pad') setPad(m.pad); else if (m.m === 'buzz') navigator.vibrate?.(m.ms);
  else if (m.m === 'bye') { stop = true; if (me) net(m.why); else { show('link'); $('#lt').textContent = m.why; $('#ls').textContent = ''; $('#lh').hidden = true; $('#link').classList.add('done'); } }
}
$('#lb').onclick = () => { tries = 0; $('#link').hidden = true; const w = ws; ws = null; w?.close(); connect(); };
$('#lc').onclick = async () => { const u = new URL(`play.html?szoba=${code}`, location.href).href; try { await navigator.clipboard.writeText(u); $('#lc').textContent = 'Kimásolva, illeszd be Safariba'; } catch { prompt('Másold ki ezt a linket:', u); } };
function enter(err = '') { show('enter'); $('#enter .err').textContent = err; }
$('#enter form').onsubmit = (e) => { e.preventDefault(); code = cleanCode($('#code').value); if (code.length !== 4) return enter('A kód négy betűből áll.'); $('#enter .err').textContent = ''; tries = 0; connect(); };

// --- karakterrajzoló ---
const ed = makeEditor((n, a) => { name = n; art = a; save('fl-name', name); save('fl-art', art); if (me) { send({ m: 'look', name, art }); head(); show('pad'); } else join(); });
function edit(at) { show('edit'); ed.open(name, art, COLORS[color], me ? 'Kész' : 'Beszállok', prof, at); }
function head() { { const i = document.createElement('i'); i.textContent = `${level(prof.xp).lv}. szint`; $('#nm').replaceChildren(name, i); } $('#pad').style.setProperty('--c', COLORS[color]); const c = $('#me').getContext('2d'); c.setTransform(0.6, 0, 0, 0.6, 0, 0); c.clearRect(0, 0, 200, 200); drawArt(c, art, COLORS[color]); }
$('#redraw').onclick = () => { release(); edit(); }; for (const q of ['#me', '#nm']) $(q).onclick = () => { if (st?.phase === 'lobby') { release(); edit('style'); } };
/** Menet és kupa végén a jutalom; a telefonon marad elmentve. */
function reward() { if (st.phase !== 'result' && st.phase !== 'podium') { gain = null; return; } const a = award(prof, st, me); if (!a) return; gain = a; save('fl-xp', prof); head(); if (a.up) send({ m: 'rank', rank: a.lv }); }

// --- állapot, menü ---
function status() {
  const cap = st.cap === me, lob = st.phase === 'lobby', m = $('#menu'); m.hidden = !cap || st.phase === 'podium' || st.phase === 'result'; m.textContent = lob ? 'Játékok' : 'Szünet'; labels(); pause(cap); $('#redraw').hidden = !lob; $('#next').hidden = !(cap && (st.phase === 'result' || st.phase === 'podium')); if (!lob) $('#pick').close(); else if ($('#pick').open) menu(); if (!lob && !$('#edit').hidden && me) { $('#ready').click(); show('pad'); } waitText();
}
$('#menu').onclick = () => { if (st.phase === 'lobby') { release(); menu(); $('#pick').showModal(); } else { release(); send({ m: 'cmd', c: 'pause' }); } };
/** Szünetben mindenki látja, hogy áll a játék; folytatni a választó játékos tud. */
function pause(cap) { const d = $('#pause'); if (!st.paused || !me) { if (d.open) { d.close(); document.activeElement?.blur(); } return; } $('#pb').hidden = !cap; $('#pb [data-c=restart]').hidden = st.phase !== 'intro' && st.phase !== 'play'; $('#pause p').textContent = cap ? 'A játék mindenkinél áll.' : `${st.players.find((p) => p.id === st.cap)?.name ?? 'A nagy képernyő'} tudja folytatni.`; if (!d.open) { release(); d.showModal(); } }
$('#pause').addEventListener('cancel', (e) => { e.preventDefault(); if (st.cap === me) send({ m: 'cmd', c: 'resume' }); }); document.querySelectorAll('#pb button').forEach((b) => (b.onclick = () => send({ m: 'cmd', c: b.dataset.c })));
$('#shut').onclick = () => $('#pick').close(); $('#next').onclick = () => send({ m: 'cmd', c: 'next' });
function menu() {
  const L = $('#list'); L.replaceChildren(); const sec = (t, items) => { const h = document.createElement('h3'), g = document.createElement('div'); h.textContent = t; g.className = 'g'; for (const [id, n, go, keep] of items) { const b = document.createElement('button'); b.textContent = n; b.toggleAttribute('aria-current', !!id && id === st.sel); b.onclick = () => { send({ m: 'cmd', ...go }); if (!keep) $('#pick').close(); }; g.append(b); } L.append(h, g); };
  const of = (c) => games.filter((g) => g.cat === c).map((g) => [g.id, g.name, { c: 'start', id: g.id }]);
  sec('Egész estés', [['cup', 'Kupa', { c: 'cup' }], ['random', 'Véletlen', { c: 'random' }]]); sec('Egymás ellen', of('vs')); sec('Együtt', of('coop')); sec('Botok', [['', 'Új bot', { c: 'bot+' }, 1], ['', 'Bot el', { c: 'bot-' }, 1], ...st.players.filter((p) => p.bot).map((p) => ['', `${p.name}: ${['könnyű', 'közepes', 'nehéz'][p.lv]}`, { c: 'level', id: p.id }, 1])]);
}
function waitText() {
  if (pad?.kind !== 'wait' || !st) return; const [h, p] = [$('#wait h2'), $('#wait p')]; if (pad.why === 'late') { h.textContent = 'Te jössz a következőben'; p.textContent = 'Most megy egy menet.'; $('#gain').replaceChildren(); return; } if (st.replay) { h.textContent = 'Visszajátszás'; p.textContent = 'Nézd a nagy képernyőt!'; $('#gain').replaceChildren(); return; } $('#gain').replaceChildren(...(gain ? gainText(gain) : []).map((t, i) => { const e = document.createElement(i ? 'span' : 'b'); e.textContent = t; return e; }));
  if (st.phase === 'podium') { const l = [...st.players].sort((a, b) => b.cup - a.cup), y = st.players.find((q) => q.id === me); h.textContent = `${l.findIndex((q) => q.cup === y?.cup) + 1}. hely a kupán`; p.textContent = `${y?.cup ?? 0} pontot gyűjtöttél.`; return; }
  const r = st.result, x = r?.rank.find((q) => q.id === me); if (!r) return; h.textContent = r.coop ? (r.win ? 'Megcsináltátok' : 'Elbuktatok') : !x ? 'Vége a menetnek' : r.rank.length > 1 && r.rank.every((q) => q.place === 1) ? 'Döntetlen' : x.place === 1 ? 'Nyertél' : `${x.place}. hely`; p.textContent = r.coop ? r.note : x ? `Eredmény: ${x.label}${x.pts ? `, +${x.pts} pont` : ''}` : '';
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
zone.addEventListener('pointerdown', (e) => { if (sid !== null) return; sid = e.pointerId; zone.setPointerCapture(sid); const r = zone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; base.style.left = `${(ox - r.left) / zoom.k}px`; base.style.top = `${(oy - r.top) / zoom.k}px`; e.preventDefault(); });
zone.addEventListener('pointermove', (e) => { if (e.pointerId !== sid) return; let x = (e.clientX - ox) / 58 / zoom.k, y = (e.clientY - oy) / 58 / zoom.k; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (l < 0.14) x = y = 0; inp.x = x; inp.y = y; setKnob(); });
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
  if (p.kind === 'memo') { if (p.round !== round) { round = p.round; lines = []; live = null; } if (!p.on) live = null; $('#dt').textContent = p.text; $('#dk').textContent = p.btn; } if (p.kind === 'strip') { lines = p.lines; $('#dt').textContent = 'Vezesd a golyókat célba'; } if (p.kind === 'wheel') $('#dt').textContent = 'Rajzolj egy kereket, egy vonallal';
  $('#draw').classList.toggle('lock', p.kind === 'memo' && !p.on); const memo = p.kind === 'memo'; $('#dk').hidden = !memo || !p.btn; $('#du').hidden = $('#dx').hidden = memo && !p.on; $('#draw .row').hidden = p.kind === 'wheel' || (memo && !p.on && !p.btn); $('#pad').dataset.kind = p.kind; waitText(); if (drawKind) fit();
}
/** Négyzetes rajznál (kerék, emlékrajz) a 200x200-as egység középen van, a lap maradéka is rajzfelület. */
let off = [0, 0];
const strip = () => pad.kind === 'strip';
/** Ami kilóg a négyzetből, azt arányosan beleigazítja: a játék csak az ábra formáját nézi. */
function square(ls) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const l of ls) for (let i = 2; i < l.length; i += 2) { a = Math.min(a, l[i]); c = Math.max(c, l[i]); b = Math.min(b, l[i + 1]); d = Math.max(d, l[i + 1]); }
  const k = Math.min(1, 188 / Math.max(c - a, d - b, 1)), mv = (lo, hi) => { const h = ((hi - lo) * k) / 2, m = (lo + hi) / 2; return Math.max(6 + h, Math.min(194 - h, m)) - m * k; }, x = mv(a, c), y = mv(b, d);
  return ls.map((l) => l.map((v, i) => (i < 2 ? v : Math.round((v * k + (i % 2 ? y : x)) * 10) / 10)));
}
function fit() {
  if ($('#draw').hidden || !pad) return; const s = $('#sheet'), aw = s.clientWidth - 6, ah = s.clientHeight - 6; if (aw < 20 || ah < 20) return; let w = aw, h = ah;
  if (strip()) { dim = [pad.w, pad.H]; off = [-pad.x, 0]; const k = Math.min(aw / dim[0], ah / dim[1]) * 2.2; w = Math.min(aw, dim[0] * k); h = Math.min(ah, dim[1] * k); } // a sáv nyúlhat, hogy kitöltse a helyet
  else { const k = Math.min(aw, ah) / 200; dim = [aw / k, ah / k]; off = [(dim[0] - 200) / 2, (dim[1] - 200) / 2]; if (pad.kind === 'memo' && lines.some((l) => l.some((v, i) => i > 1 && (v < -off[i % 2] || v > 200 + off[i % 2])))) lines = square(lines); }
  dc.style.width = `${w + 6}px`; dc.style.height = `${h + 6}px`; const d = Math.min(3, devicePixelRatio || 1); dc.width = Math.round(w * d); dc.height = Math.round(h * d); redraw();
}
new ResizeObserver(fit).observe($('#sheet'));
/** A pálya elemei a telefonon, ugyanazokkal a színekkel, mint a nagy képernyőn. */
function obstacles(c, o) {
  const ring = (x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#0a0d13'; c.fill(); c.strokeStyle = col; c.lineWidth = 12; c.stroke(); }, arrow = (x, y, a, col, l = 60) => { c.strokeStyle = col; c.lineWidth = 11; c.lineCap = c.lineJoin = 'round'; const p = (d, r) => [x + Math.cos(a + d) * r, y + Math.sin(a + d) * r]; c.beginPath(); c.moveTo(...p(Math.PI, l)); c.lineTo(...p(0, l)); c.moveTo(...p(0.6, l * 0.4)); c.lineTo(...p(0, l)); c.lineTo(...p(-0.6, l * 0.4)); c.stroke(); };
  for (const [x, y, w, h] of o.no) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#ff5a4526'; c.fillRect(x, y, w, h); c.strokeStyle = '#ff5a4570'; c.lineWidth = 7; for (let k = -h; k < w; k += 48) { c.beginPath(); c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); c.stroke(); } c.restore(); }
  for (const [x, y, w, h, ax, ay] of o.fan) for (let k = 0; k < 3; k++) arrow(x + w / 2, y + (h * (k + 0.5)) / 3, Math.atan2(ay, ax), '#7fe9ff');
  for (const [x, y, w, h, dx, dy] of o.gate) { c.strokeStyle = '#8fa3c4'; c.lineWidth = 5; c.setLineDash([14, 12]); c.strokeRect(x - Math.abs(dx), y - Math.abs(dy), w + 2 * Math.abs(dx), h + 2 * Math.abs(dy)); c.setLineDash([]); c.fillStyle = '#5b6b8699'; c.fillRect(x, y, w, h); }
  for (const [x, y, u, v] of o.por) { ring(x, y, 42, '#3f8cff'); ring(u, v, 42, '#ff8a3c'); } for (const [x, y, r] of o.bump) ring(x, y, r, '#ff62a8'); for (const [x, y] of o.mag) ring(x, y, 32, '#a274ff'); for (const [x, y, l] of o.spin) { c.beginPath(); c.arc(x, y, l, 0, 7); c.setLineDash([14, 12]); c.strokeStyle = '#ffd45a'; c.lineWidth = 6; c.stroke(); c.setLineDash([]); ring(x, y, 16, '#ffd45a'); } for (const [x, y, u, v] of o.can) { ring(x, y, 40, '#22d38c'); arrow(x, y, Math.atan2(v, u), '#22d38c', 70); }
}
function redraw() {
  const c = dx, d = dc.width / dc.clientWidth, sx = dc.width / dim[0], sy = dc.height / dim[1], px = () => c.setTransform(d, 0, 0, d, 0, 0), units = () => c.setTransform(sx, 0, 0, sy, off[0] * sx, off[1] * sy); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, dc.width, dc.height); units();
  if (pad.kind === 'wheel') { c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1.5; for (const r of [33, 66, 98]) { c.beginPath(); c.arc(100, 100, r, 0, 7); c.stroke(); } const l = live || lines.at(-1); if (l) strokeLines(c, [[0, 9, ...l]]); c.fillStyle = COLORS[color]; c.beginPath(); c.arc(100, 100, 6, 0, 7); c.fill(); }
  else if (pad.kind === 'memo') strokeLines(c, live ? [...lines, live] : lines);
  else {
    c.fillStyle = '#5b6b86'; for (const q of pad.walls) c.fillRect(...q); obstacles(c, pad.ob); c.fillStyle = '#ffb91a'; c.fillRect(pad.goal[0], pad.goal[1], pad.goal[2], 100); c.fillStyle = '#eef0ea'; for (const f of pad.from) c.fillRect(f[0] - 40, 0, 80, 46);
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = COLORS[color]; c.lineWidth = 5; for (const l of live ? [...lines, live] : lines) { units(); c.beginPath(); for (let i = 0; i < l.length; i += 2) c[i ? 'lineTo' : 'moveTo'](l[i], l[i + 1]); px(); c.stroke(); }
    px(); c.fillStyle = '#0a0d13'; c.font = '700 15px Saira'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Cél', ((pad.goal[0] + pad.goal[2] / 2 + off[0]) * sx) / d, ((pad.goal[1] + 50) * sy) / d);
  }
}
/** Ujj helye → játékegység. A kerék széle a legnagyobb körön megáll, de azon kívül is lehet rajzolni. */
const at = (x, y) => { x = Math.max(0, Math.min(dim[0], x)) - off[0]; y = Math.max(0, Math.min(dim[1], y)) - off[1]; if (pad.kind === 'wheel') { const r = Math.hypot(x - 100, y - 100); if (r > 98) { x = 100 + ((x - 100) * 98) / r; y = 100 + ((y - 100) * 98) / r; } } return [Math.round(x * 10) / 10, Math.round(y * 10) / 10]; };
let sentLive = 0; // vonal közben is küldjük, hogy lejáratkor se vesszen el
const sendMemo = (l = lines) => { sentLive = performance.now(); send({ m: 'draw', l: square(l) }); };
$('#dk').onclick = () => { if (pad.on && !lines.length) { $('#dt').textContent = 'Előbb rajzolj valamit'; return; } send({ m: 'ok' }); };
sketch(dc, { w: () => dim[0], h: () => dim[1],
  start(x, y) { if (pad.kind === 'memo') { if (!pad.on) return false; live = [0, 7, ...at(x, y)]; } else live = at(x, y); redraw(); },
  move(x, y) { if (!live) return; const q = at(x, y); if (live.length < (strip() ? 238 : 700) && far(live, ...q, strip() ? 14 : 2.5)) { live.push(...q); redraw(); if (pad.kind === 'memo' && performance.now() - sentLive > 400) sendMemo([...lines, live]); } },
  end() { if (!live) return; const l = live; live = null; if (pad.kind === 'wheel') { if (l.length >= 6) { lines = [l]; send({ m: 'wheel', l }); } } else if (pad.kind === 'memo') { lines.push(l); sendMemo(); } else if (l.length >= 4) { lines = [...lines, l]; send({ m: 'line', l }); } redraw(); } });
$('#du').onclick = () => { if (pad.kind === 'strip') return send({ m: 'undo' }); if (!pad.on) return; lines.pop(); sendMemo(); redraw(); };
$('#dx').onclick = () => { if (pad.kind === 'strip') return send({ m: 'clear' }); if (!pad.on) return; lines = []; send({ m: 'draw', l: [] }); redraw(); };
document.addEventListener('contextmenu', (e) => e.preventDefault());
if (code) connect(); else enter();
keepAwake(); noZoom();
// Elforgatott nézet: álló, lezárt forgatású telefonon is fekvő a kontroller, és a böngésző sávjai oldalra kerülnek.
const turned = window.top !== window, tall = matchMedia('(orientation: portrait) and (pointer: coarse)'), turnUi = () => { $('#turn').hidden = !turned && !tall.matches; const t = turned ? 'Vissza az álló nézetre' : 'Fektetett nézet: fordítsd oldalra a telefont'; $('#turn').title = t; $('#turn').setAttribute('aria-label', t); };
tall.addEventListener('change', turnUi); turnUi(); $('#turn').onclick = () => { stop = true; ws?.close(); const p = `play.html?szoba=${code}`; if (turned) window.top.location.href = new URL(p, location.href).href; else location.href = `./turn.html#${p}`; };
$('#full').hidden = IOS || !document.fullscreenEnabled; // iPhone-on nincs valódi teljes képernyő, ott az ikon félrevezetne
 $('#full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).catch(() => {});
