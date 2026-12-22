import { RENDER, beginFrame, setArt, avatar, text, INK } from './render.js';
import { COLORS } from './art.js';
import { icon } from './icons.js';
import { sfx, setMood, toggleSound } from './audio.js';

const $ = (s) => document.querySelector(s), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
const cv = $('#cv'), ctx = cv.getContext('2d'), stage = $('#stage');
let ws, st = null, games = [], ids = [], R = null, gameId = '', prev = null, cur = null, at = 0, parts = [], shake = 0, scale = 1, shown = 0;
const LIGHT = new Set(['#8fd3ff', '#ffd23f', '#f3f6ff', '#ffb3d1', '#ff8a3d', '#ff6fb0', '#ffffff', '#ffc21a']);
const fg = (bg) => (LIGHT.has(bg) ? INK : '#fff');
const G = { who: (i) => st?.players.find((p) => p.id === ids[i]), col: (i) => COLORS[G.who(i)?.c ?? 0] };

function resize() {
  const w = innerWidth, h = innerHeight; scale = Math.min(w / 1600, h / 980); const ox = (w - 1600 * scale) / 2, oy = (h - 980 * scale) / 2;
  stage.style.transform = `translate(${ox}px,${oy}px) scale(${scale})`; const d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(1600 * scale * d); cv.height = Math.round(900 * scale * d);
  document.body.style.setProperty('--cell', `${40 * scale}px`); document.body.style.setProperty('--ox', `${ox}px`); document.body.style.setProperty('--oy', `${oy}px`);
}
addEventListener('resize', resize); resize();

// --- kapcsolat ---
const params = new URLSearchParams(location.search); let room = params.get('szoba') || '', strict = false;
const cmd = (c, id) => ws?.readyState === 1 && ws.send(JSON.stringify({ m: 'cmd', c, id }));
function connect() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); const me = ws;
  ws.onopen = () => { $('#net').hidden = true; ws.send(JSON.stringify({ m: 'screen', room, strict })); };
  ws.onmessage = (e) => { if (me === ws) on(JSON.parse(e.data)); };
  ws.onclose = () => { if (me !== ws) return; $('#net').hidden = false; $('#net').textContent = 'Megszakadt a kapcsolat, újracsatlakozás…'; setTimeout(connect, 1500); };
}
function on(m) {
  if (m.m === 's') return snap(m);
  if (m.m === 'room') { room = m.code; strict = false; games = m.games; history.replaceState(null, '', `?szoba=${m.code}`); $('#qr').innerHTML = m.qr; $('#code').textContent = m.code; const u = new URL(m.url); $('#url').textContent = u.host + u.pathname; tiles(); }
  else if (m.m === 'art') { setArt(m.id, m.art); shown = 0; if (st) ui(); }
  else if (m.m === 'st') { const old = st?.phase; st = m; ui(old); }
  else if (m.m === 'scene') { gameId = m.game; ids = m.ids; prev = cur = null; parts = []; R = RENDER[gameId]; R.init?.(m.init, G); }
  else if (m.m === 'bye') { $('#net').hidden = false; $('#net').textContent = m.why; room = params.get('szoba') || ''; strict = false; const w = ws; ws = null; w.close(); setTimeout(connect, 2500); }
}
function snap(s) {
  if (!R) return; if (gameId === 'lobby') ids = st.ids; R.snap?.(s, G); prev = cur; cur = s; at = performance.now(); for (const e of s.ev) fx(e); hud(s);
}

// --- felület ---
[...'Firkaliga'].forEach((ch, i) => { const s = el('span', '', ch); s.style.cssText = `--c:${COLORS[(i * 3 + 2) % 8]};--r:${[-5, 3, -2, 5, -4, 2, -3, 4, -2][i]}deg;--y:${[0, 5, -3, 4, -2, 6, 0, -4, 3][i]}px`; $('#lobby h1').append(s); });
function tiles() {
  const mk = (id, name, bg, go) => { const b = el('button', 'tile'); b.style.cssText = `--bg:${bg};--fg:${fg(bg)}`; b.innerHTML = icon(id); b.prepend(el('span', '', name)); b.onclick = () => (st.players.length ? go() : hint('Előbb csatlakozz telefonnal, vagy adj hozzá botot!')); return b; };
  const T = (c) => games.filter((g) => g.cat === c).map((g) => mk(g.id, g.name, g.bg, () => cmd('start', g.id)));
  $('#vs').replaceChildren(...T('vs')); $('#co').replaceChildren(...T('coop'), mk('cup', 'Kupa, 5 futam', '#ffc21a', () => cmd('cup')), mk('random', 'Mindegy, mi', '#ffffff', () => cmd('random')));
}
let hintT; const hint = (s) => { clearTimeout(hintT); $('#hint').textContent = s; hintT = setTimeout(() => ($('#hint').textContent = ''), 4000); };
let lastN = -1;
function ui(old) {
  const ph = st.phase; document.body.dataset.phase = ph; $('#lobby').hidden = ph !== 'lobby'; $('#hud').hidden = ph === 'lobby'; $('#intro').hidden = ph !== 'intro'; $('#result').hidden = ph !== 'result' && ph !== 'podium'; setMood(ph === 'play' ? 'play' : 'lobby');
  const g = games.find((q) => q.id === st.game);
  if (ph === 'intro' && old !== 'intro') { const b = $('#intro'); b.style.cssText = `--bg:${g.bg};--fg:${fg(g.bg)}`; b.querySelector('.ic').innerHTML = icon(g.id, 3); b.querySelector('h2').textContent = g.name; b.querySelector('.how').textContent = g.how; const c = b.querySelector('.ctl'); c.replaceChildren(); if (g.pad.kind === 'stick') { for (const [k, v] of [['A', g.pad.a], ['B', g.pad.b]]) if (v) c.append(el('b', '', k), ` ${v}   `); } else c.append(el('b', '', 'A telefonodon rajzolsz')); introAt = performance.now() - (6 - st.left) * 1000; lastN = -1; }
  if (ph !== 'lobby') { chips(); if (cur && gameId === st.game) hud(cur); } if (ph === 'result' && old !== 'result') { sfx('goal'); result(g); } if (ph === 'podium') podium(); if (ph === 'play' && old === 'intro') sfx('go');
}
let introAt = 0;
function chips() {
  const list = ids.map((_, i) => G.who(i)); const mk = (p, i) => { const c = el('div', `chip${p?.on ? '' : ' off'}`); c.style.setProperty('--c', COLORS[p?.c ?? 0]); c.dataset.i = i; const d = el('div'); d.append(el('small', '', p?.name ?? '–'), el('b', '', '0')); c.append(avatar(p?.id, p?.c ?? 0, 100), d); return c; };
  const all = list.map(mk), team = gameId === 'soccer', half = Math.ceil(all.length / 2); $('#chipsL').replaceChildren(...(team ? all.filter((_, i) => i % 2 === 0) : all.slice(0, half))); $('#chipsR').replaceChildren(...(team ? all.filter((_, i) => i % 2) : all.slice(half)));
}
function hud(s) {
  if (gameId === 'lobby') return; if ($('#chipsL').childElementCount + $('#chipsR').childElementCount !== ids.length) chips();
  document.querySelectorAll('.chip').forEach((c) => { const b = c.querySelector('b'), v = String(s.s[c.dataset.i]); if (b.textContent !== v) b.textContent = v; });
  const t = s.hud ? `${s.hud}${s.l !== null ? `, ${s.l}` : ''}` : s.l === null ? (st.cup ? `${st.cup.n}/${st.cup.of}. futam` : '') : `${s.l}`; const c = $('#clock'); if (c.textContent !== t) c.textContent = t; c.classList.toggle('low', s.l !== null && s.l <= 10);
}
const row = (p, a, b, c) => { const li = el('li'); li.style.setProperty('--c', `${COLORS[p?.c ?? 0]}66`); li.append(el('span', 'pl', a), avatar(p?.id, p?.c ?? 0, 240), el('span', '', p?.name ?? '–'), el('span', '', b), el('span', 'pt', c)); return li; };
const fit = (n) => (n > 6 ? 58 : n > 4 ? 66 : 76);
function result(g) {
  const r = st.result, b = $('#result'), who = (id) => st.players.find((p) => p.id === id); b.className = r.coop ? 'coop' : ''; b.style.setProperty('--h', `${fit(r.rank.length)}px`);
  const win = r.rank.filter((x) => x.place === 1).map((x) => who(x.id)?.name ?? '–'), ol = el('ol'); ol.append(...r.rank.map((x) => row(who(x.id), r.coop ? '' : `${x.place}.`, x.label, x.pts ? `+${x.pts}` : '')));
  b.replaceChildren(el('h2', '', r.coop ? (r.win ? 'Sikerült, együtt!' : 'Most nem jött össze') : win.length === r.rank.length ? 'Döntetlen!' : win.length > 1 ? `${win.slice(0, -1).join(', ')} és ${win.at(-1)} nyert!` : `${win[0]} nyert!`)); if (r.note) b.append(el('p', 'note', r.note)); b.append(ol, el('p', 'foot', st.cup ? `${g.name}, ${st.cup.n}/${st.cup.of}. futam. Mindjárt folytatódik a kupa.` : `${g.name}. A játékvezető a telefonján léphet tovább.`));
}
function podium() { const b = $('#result'), l = [...st.players].sort((a, c) => c.cup - a.cup); b.className = ''; b.style.setProperty('--h', `${fit(l.length)}px`); const ol = el('ol'); ol.append(...l.map((p) => row(p, `${l.findIndex((q) => q.cup === p.cup) + 1}.`, '', `${p.cup} pont`))); b.replaceChildren(el('h2', '', `${l[0].name} viszi a kupát!`), ol); sfx('goal'); for (let i = 0; i < 90; i++) parts.push(conf()); }
const conf = () => ({ x: Math.random() * 1600, y: -40 - Math.random() * 500, vx: 0, vy: 200 + Math.random() * 200, r: 8 + Math.random() * 9, c: COLORS[Math.floor(Math.random() * 8)], l: 5, g: 0, k: 'c' });

// --- effektek ---
function fx([k, x, y, c]) {
  sfx(k); const col = c >= 0 ? G.col(c) : '#ffe14d'; const n = { boom: 26, hit: 9, break: 12, splash: 18, splat: 12, goal: 34, pick: 8, dash: 5, jump: 4, point: 6, pass: 10 }[k] || 0; if (gameId === 'rope' && cur) y -= cur.cam; shake = Math.max(shake, { boom: 16, goal: 9, splat: 6, hit: 4 }[k] || 0); if (x === -999) return;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (k === 'boom' || k === 'goal' ? 520 : 260) * (0.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, r: (k === 'boom' ? 13 : 7) * (0.5 + Math.random()), c: i % 3 ? col : '#fff', l: 0.45 + Math.random() * 0.35, g: 700 }); }
  const w = { boom: 'BUMM!', goal: gameId === 'soccer' ? 'GÓÓÓL!' : gameId === 'race' ? 'CÉL!' : '', point: '+1', pass: 'TIÉD!', slip: 'HOPPÁ!' }[k]; if (w) parts.push({ x: Math.max(90, Math.min(1510, x)), y: Math.max(60, y - 40), vx: 0, vy: -70, r: 46, c: col, l: 0.9, g: 0, t: w }); if (parts.length > 400) parts.splice(0, parts.length - 400);
}
function drawParts(dt) { for (const p of parts) { if ((p.l -= dt) <= 0) continue; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t) { ctx.globalAlpha = Math.min(1, p.l * 3); text(ctx, p.t, p.x, p.y, p.r, { c: p.c, o: INK, w: 0.16 }); ctx.globalAlpha = 1; } else { ctx.fillStyle = p.c; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); if (p.k) ctx.rect(p.x + Math.sin(p.y / 40) * 14, p.y, p.r, p.r * 1.5); else ctx.arc(p.x, p.y, p.r * Math.min(1, p.l * 3), 0, 6.29); ctx.fill(); ctx.stroke(); } } parts = parts.filter((p) => p.l > 0 && p.y < 1000); }

// --- képkocka ---
const mix = (a, b, t) => { if (!a) return b; const o = { ...b }; if (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) < 260) { o.x = a.x + (b.x - a.x) * t; o.y = a.y + (b.y - a.y) * t; } if (a.a !== undefined && b.a !== undefined) { let d = (b.a - a.a) % 6.28319; if (d > 3.1416) d -= 6.28319; if (d < -3.1416) d += 6.28319; o.a = a.a + d * t; } return o; };
function blend() {
  if (!prev) return cur; const t = Math.min(1, (performance.now() - at) / 34), s = { ...cur }; s.p = cur.p.map((p, i) => mix(prev.p[i], p, t)); for (const k of ['o', 'e']) if (cur[k]) { const m = new Map(prev[k]?.map((q) => [q.i, q])); s[k] = cur[k].map((q) => mix(m.get(q.i), q, t)); } for (const k of ['cam', 'ink', 'R']) if (cur[k] !== undefined && prev[k] !== undefined) s[k] = prev[k] + (cur[k] - prev[k]) * t; return s;
}
let last = performance.now();
function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000); last = t; const z = cv.width / 1600; ctx.setTransform(z, 0, 0, z, 0, 0); ctx.clearRect(0, 0, 1600, 900); if (!cur || !R || !st) return; beginFrame(t);
  if (shake > 0.5) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= Math.exp(-dt * 9); } try { R.draw(ctx, G, blend()); } catch (e) { if (!shown++) console.error(e); } drawParts(dt);
  if (st.phase === 'intro') { const n = Math.max(1, Math.ceil(6 - (performance.now() - introAt) / 1000)); if (n !== lastN) { lastN = n; $('#intro .n').textContent = n; if (n <= 3) sfx('count'); } }
}
requestAnimationFrame(loop);

// --- gombok ---
document.querySelectorAll('#tools [data-c]').forEach((b) => (b.onclick = () => cmd(b.dataset.c)));
$('#snd').onclick = async () => { const on = await toggleSound(); $('#snd').textContent = on ? 'Hang ki' : 'Hang be'; $('#snd').setAttribute('aria-pressed', on); };
$('#full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}));
$('#other').onclick = () => { $('#rc').value = ''; $('#dlg').showModal(); };
$('#dlg').addEventListener('close', () => { if ($('#dlg').returnValue !== 'ok' || $('#rc').value.trim().length !== 4) return; room = $('#rc').value.toUpperCase(); strict = true; const w = ws; ws = null; w.onclose = null; w.close(); connect(); });
$('#phone button').onclick = () => { $('#phone').hidden = true; connect(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.fullscreenElement && st?.phase !== 'lobby' && !$('#dlg').open) cmd('quit'); if (e.key === 'Enter' && (st?.phase === 'result' || st?.phase === 'podium')) cmd('next'); });
if (matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 600 && !room) $('#phone').hidden = false; else connect();
