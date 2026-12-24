// Karakterrajzoló: a telefonos oldal és a nagy képernyő szerkesztője is ezt használja.
import { drawArt, randomArt, sticker, INKS, INK_NAMES, SHAPES, SHAPE_NAMES, TRAIL_NAMES, EMOJI, FORMS, MAX_STICKERS } from './art.js';
import { profile, level, isOpen, opensAt, GOALS } from './profile.js';
const $ = (s) => document.querySelector(s);
/** Ujjal vagy egérrel rajzolás egy vásznon; a pontokat a megadott egységekben adja vissza. */
export function sketch(cv, { start, move, end, w, h }) {
  let id = null; const pt = (e) => { const r = cv.getBoundingClientRect(), b = cv.clientLeft, k = r.width / cv.offsetWidth; return [((e.clientX - r.left - b * k) / (cv.clientWidth * k)) * w(), ((e.clientY - r.top - b * k) / (cv.clientHeight * k)) * h()].map((v) => Math.round(v * 10) / 10); };
  cv.addEventListener('pointerdown', (e) => { if (id !== null) return; if (start(...pt(e)) === false) return; id = e.pointerId; cv.setPointerCapture(id); e.preventDefault(); });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId === id) for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) move(...pt(q)); });
  const up = (e) => { if (e.pointerId === id) { id = null; end(); } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
export const far = (l, x, y, d) => Math.hypot(l.at(-2) - x, l.at(-1) - y) >= d;
const TABS = [['draw', 'Rajz'], ['emoji', 'Emojik'], ['form', 'Alakzatok'], ['style', 'Fejlődés']];
export function makeEditor(onDone) {
  let art = { s: 0, l: [] }, color = '#ccc', ink = 0, wide = 1, tab = 'draw', sel = null, act = null, prof = profile(); const W = [[5, 'Vékony'], [9, 'Közepes'], [18, 'Vastag']], c = $('#art').getContext('2d'), row = $('#edit .row');
  const mk = (t, id, cls = '') => { const e = document.createElement(t); if (id) e.id = id; e.className = cls; return e; }, btn = (text, on) => { const b = mk('button'); b.type = 'button'; b.textContent = text; b.onclick = on; return b; };
  const tabs = mk('div', 'tabs'), tray = mk('div', 'tray'), tools = mk('div', 'tools', 'row'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Mivel dolgozol'); $('#inks').before(tabs, tray); row.after(tools);
  /** A kijelölt matrica sarka: innen húzva nagyítható és forgatható. */
  const grip = (q) => { const r = q[4] * 0.62, a = q[5] + Math.PI / 4; return [q[2] + Math.cos(a) * r, q[3] + Math.sin(a) * r]; };
  const paint = () => {
    c.setTransform(3, 0, 0, 3, 0, 0); c.clearRect(0, 0, 200, 200); drawArt(c, art, color); $('#tip').hidden = art.l.length > 0 || !!art.k?.length;
    if (sel) { const [gx, gy] = grip(sel); c.save(); c.translate(sel[2], sel[3]); c.rotate(sel[5]); c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.setLineDash([4, 3]); const h = sel[4] * 0.44; c.strokeRect(-h, -h, h * 2, h * 2); c.restore(); c.beginPath(); c.arc(gx, gy, 7, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#0a0d13'; c.lineWidth = 2; c.stroke(); }
    for (const b of tools.children) b.disabled = !sel;
  };
  const show = (t) => {
    tab = t; if (t === 'draw' || t === 'style') sel = null; tray.classList.toggle('style', t === 'style'); [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', TABS[i][0] === t)); tray.hidden = t === 'draw'; $('#inks').hidden = t === 'emoji'; row.hidden = t !== 'draw'; tools.hidden = t === 'draw' || t === 'style'; tray.replaceChildren(); tray.scrollTop = 0; if (t === 'emoji' || t === 'style') $('#inks').hidden = true;
    if (t === 'style') growth(); else if (t !== 'draw') (t === 'emoji' ? EMOJI : FORMS).forEach((q, i) => { const b = btn(t === 'emoji' ? q : '', () => add(t === 'emoji' ? 0 : 1, i)); if (t === 'form') { b.setAttribute('aria-label', q[0]); const v = mk('canvas'); v.width = v.height = 88; const x = v.getContext('2d'); x.scale(0.88, 0.88); sticker(x, [1, i, 50, 50, 84, 0, 0, 0]); b.append(v); } tray.append(b); });
    $('#tip').textContent = t === 'style' ? 'Válassz alakot és fénycsóvát' : t === 'draw' ? 'Rajzold meg a jeled' : 'Válassz lentről, és húzd a helyére'; paint();
  };
  /** A fejlődés lapja: szint, alakok, fénycsóvák, kihívások. */
  const growth = () => {
    const put = (tag, cls, text) => { const e = mk(tag, '', cls); if (text !== undefined) e.textContent = text; return e; }, { lv, into, of } = level(prof.xp), bar = put('div', 'xp'), fill = put('i'); fill.style.width = `${(into / of) * 100}%`; bar.append(fill);
    const grid = (kind, names, cur, pickIt) => { const g = put('div', 'opts'); names.forEach((n, i) => { const open = isOpen(prof, kind, i), b = btn('', () => { pickIt(i); show('style'); }), s = put('small', '', open ? n : `${opensAt(kind, i)}. szint`); b.disabled = !open; b.setAttribute('aria-pressed', cur === i); if (!open) b.setAttribute('aria-label', `${n}, a ${opensAt(kind, i)}. szinten nyílik meg`); if (kind === 's') { const v = mk('canvas'); v.width = v.height = 100; const x = v.getContext('2d'); x.scale(0.5, 0.5); drawArt(x, { s: i, l: [] }, color); b.append(v); } b.append(s); g.append(b); }); return g; };
    const goals = put('ul', 'goals'); for (const [id, name, what, val, goal, xp] of [...GOALS].sort((a, b) => prof.done.includes(a[0]) - prof.done.includes(b[0]))) { const l = put('li', prof.done.includes(id) ? 'done' : ''); l.append(put('b', '', name), put('span', '', what), put('em', '', prof.done.includes(id) ? 'Kész' : `${Math.min(goal, val(prof))}/${goal}, +${xp}`)); goals.append(l); }
    tray.append(put('p', 'lvl', `${lv}. szint`), put('p', 'of', `Még ${of - into} tapasztalat a következőig`), bar, put('h3', '', 'Alak'), grid('s', SHAPE_NAMES, art.s, (i) => { art.s = i; }), put('h3', '', 'Fénycsóva mozgás közben'), grid('t', TRAIL_NAMES, art.t ?? 0, (i) => { if (i) art.t = i; else delete art.t; }), put('h3', '', `Kihívások: ${prof.done.length}/${GOALS.length}`), goals);
  };
  const add = (t, i) => { const k = (art.k ??= []); if (k.length >= MAX_STICKERS) { $('#tip').textContent = `Legfeljebb ${MAX_STICKERS} matrica fér rá`; $('#tip').hidden = false; return; } const n = k.length; sel = [t, i, 100 + (n % 3) * 12 - (n ? 12 : 0), 100 + (n % 4) * 8, 74, 0, ink, art.l.length]; k.push(sel); paint(); };
  TABS.forEach(([id, text]) => tabs.append(btn(text, () => show(id))));
  tools.append(btn('Kisebb', () => size(1 / 1.18)), btn('Nagyobb', () => size(1.18)), btn('Forgat', () => { sel[5] = turn(sel[5] + Math.PI / 12); paint(); }), btn('Törlés', () => { art.k.splice(art.k.indexOf(sel), 1); sel = null; paint(); }));
  const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), lim = (v, a, b) => Math.max(a, Math.min(b, v)), size = (f) => { sel[4] = lim(sel[4] * f, 18, 150); paint(); };
  INKS.forEach((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', q); b.setAttribute('aria-label', INK_NAMES[i]); b.setAttribute('aria-pressed', i === 0); b.onclick = () => { ink = i; [...$('#inks').children].forEach((x, k) => x.setAttribute('aria-pressed', k === i)); if (sel?.[0]) { sel[6] = i; paint(); } }; $('#inks').append(b); });
  sketch($('#art'), { w: () => 200, h: () => 200,
    start: (x, y) => {
      if (tab === 'style') return false; if (tab === 'draw') { art.l.push([ink, W[wide][0], x, y]); return paint(); }
      if (sel) { const [gx, gy] = grip(sel); if (Math.hypot(gx - x, gy - y) < 17) { act = { a: sel[5] - Math.atan2(y - sel[3], x - sel[2]), k: sel[4] / Math.max(8, Math.hypot(x - sel[2], y - sel[3])) }; return; } }
      const hit = (q) => Math.hypot(q[2] - x, q[3] - y) < Math.max(16, q[4] * 0.5); if (!sel || !hit(sel)) sel = (art.k || []).findLast(hit) || null; act = sel && { x: sel[2] - x, y: sel[3] - y }; paint();
    },
    move: (x, y) => {
      if (tab === 'draw') { const l = art.l.at(-1); if (l && far(l, x, y, 2.5)) { l.push(x, y); paint(); } return; }
      if (!act || !sel) return; if (act.k) { sel[4] = lim(Math.hypot(x - sel[2], y - sel[3]) * act.k, 18, 150); sel[5] = turn(Math.atan2(y - sel[3], x - sel[2]) + act.a); } else { sel[2] = lim(x + act.x, 0, 200); sel[3] = lim(y + act.y, 0, 200); } paint();
    }, end() { act = null; } });
  $('#size').textContent = W[wide][1]; $('#size').onclick = () => { wide = (wide + 1) % 3; $('#size').textContent = W[wide][1]; };
  $('#shape').onclick = () => { do art.s = (art.s + 1) % SHAPES; while (!isOpen(prof, 's', art.s)); paint(); }; $('#undo').onclick = () => { const k = art.k?.at(-1); if (k && k[7] >= art.l.length) art.k.pop(); else art.l.pop(); paint(); }; $('#rnd').onclick = () => { const { t } = art; art = { ...randomArt(), ...(t ? { t } : {}) }; paint(); };
  $('#ready').onclick = () => { const n = $('#name').value.trim(); if (!n) { $('#name').focus(); $('#name').placeholder = 'Írd be a neved'; return; } if (!art.l.length && !art.k?.length) art = { ...art, l: randomArt().l }; sel = null; onDone(n, art); };
  return { open(name, a, col, label, p, at = 'draw') { prof = profile(p); art = structuredClone(a); color = col; $('#name').value = name; $('#ready').textContent = label; show(at); } };
}
