// Karakterrajzoló: a telefonos oldal és a nagy képernyő szerkesztője is ezt használja.
import { drawArt, randomArt, INKS, SHAPES } from './art.js';
const $ = (s) => document.querySelector(s);
/** Ujjal vagy egérrel rajzolás egy vásznon; a pontokat a megadott egységekben adja vissza. */
export function sketch(cv, { start, move, end, w, h }) {
  let id = null; const pt = (e) => { const r = cv.getBoundingClientRect(), b = cv.clientLeft, k = r.width / cv.offsetWidth; return [((e.clientX - r.left - b * k) / (cv.clientWidth * k)) * w(), ((e.clientY - r.top - b * k) / (cv.clientHeight * k)) * h()].map((v) => Math.round(v * 10) / 10); };
  cv.addEventListener('pointerdown', (e) => { if (id !== null) return; if (start(...pt(e)) === false) return; id = e.pointerId; cv.setPointerCapture(id); e.preventDefault(); });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId === id) for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) move(...pt(q)); });
  const up = (e) => { if (e.pointerId === id) { id = null; end(); } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
export const far = (l, x, y, d) => Math.hypot(l.at(-2) - x, l.at(-1) - y) >= d;
export function makeEditor(onDone) {
  let art = { s: 0, l: [] }, color = '#ccc', ink = 0, wide = 1; const W = [[5, 'Vékony'], [9, 'Közepes'], [18, 'Vastag']], c = $('#art').getContext('2d');
  const paint = () => { c.setTransform(3, 0, 0, 3, 0, 0); c.clearRect(0, 0, 200, 200); drawArt(c, art, color, undefined, false); $('#tip').hidden = art.l.length > 0; };
  INKS.forEach((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', q); b.setAttribute('aria-label', ['Tinta', 'Fehér', 'Piros', 'Sárga', 'Zöld', 'Kék', 'Rózsaszín', 'Barna'][i]); b.setAttribute('aria-pressed', i === 0); b.onclick = () => { ink = i; [...$('#inks').children].forEach((x, k) => x.setAttribute('aria-pressed', k === i)); }; $('#inks').append(b); });
  sketch($('#art'), { w: () => 200, h: () => 200, start: (x, y) => { art.l.push([ink, W[wide][0], x, y]); paint(); }, move: (x, y) => { const l = art.l.at(-1); if (l && far(l, x, y, 2.5)) { l.push(x, y); paint(); } }, end() {} });
  $('#size').textContent = W[wide][1]; $('#size').onclick = () => { wide = (wide + 1) % 3; $('#size').textContent = W[wide][1]; };
  $('#shape').onclick = () => { art.s = (art.s + 1) % SHAPES; paint(); }; $('#undo').onclick = () => { art.l.pop(); paint(); }; $('#rnd').onclick = () => { art = randomArt(); paint(); };
  $('#ready').onclick = () => { const n = $('#name').value.trim(); if (!n) { $('#name').focus(); $('#name').placeholder = 'Írd be a neved!'; return; } if (!art.l.length) art = { ...randomArt(), s: art.s }; onDone(n, art); };
  return { open(name, a, col, label) { art = structuredClone(a); color = col; $('#name').value = name; $('#ready').textContent = label; paint(); } };
}
