import { Peer, QR } from './vendor/net.js';
import { PEER } from './config.js';
const PREFIX = 'kontur-v3-', BEAT = 2000, DEAD = 9000, MAX = 64 * 1024;
// Az alapértelmezett PeerJS-címek, plusz a tartalék (TURN) TCP-n is: sok mobilnet és vendégwifi letiltja az UDP-t.
const TURN = { username: 'peerjs', credential: 'peerjsp' }, ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478', 'turn:eu-0.turn.peerjs.com:3478?transport=tcp'], ...TURN }], sdpSemantics: 'unified-plan' };
const options = () => ({ config: ICE, ...PEER });
const LETTERS = 'ABCDEFGHJKLMNPRSTUVXYZ';
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(4))].map((b) => LETTERS[b % LETTERS.length]).join('');
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
export const joinUrl = (code) => new URL(`play.html?szoba=${code}`, location.href.split(/[?#]/)[0]).href;
export const qrSvg = (url) => QR.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0a0d13', light: '#0000' } });

/** PeerJS-kapcsolat → egyszerű, WebSocket-szerű csatorna életjelekkel. */
function wrap(conn) {
  let seen = Date.now(), over = false, timer; const s = { readyState: 0, onopen: null, onmessage: null, onclose: null, send(d) { if (conn.open && !over) try { conn.send(d); } catch { end('hiba'); } }, close() { end('bezárva'); } };
  const late = setTimeout(() => end('lassú'), 25000); // ami nem jön létre, ne maradjon nyitva
  const end = (why) => { if (over) return; over = true; s.readyState = 3; clearInterval(timer); clearTimeout(late); setTimeout(() => conn.close(), 150); s.onclose?.(why); };
  const up = () => { if (over || s.readyState) return; s.readyState = 1; clearTimeout(late); seen = Date.now(); timer = setInterval(() => { if (Date.now() - seen > DEAD) end('elnémult'); else s.send('h'); }, BEAT); s.onopen?.(); };
  conn.on('open', up); conn.on('data', (d) => { seen = Date.now(); if (typeof d !== 'string' || d === 'h') return; s.onmessage?.(d); }); conn.on('close', () => end('bezárva')); conn.on('error', () => end('hiba')); if (conn.open) queueMicrotask(up); s.end = end; return s;
}
/** Csatlakozás egy szobához. `s.step`: 'jelzo' → 'kepernyo'; `s.paths`: milyen útvonalat talált a készülék (host: helyi, srflx: internetes, relay: tartalék). onclose('nincs'): nincs ilyen szoba; onclose('jelzo'): nem érhető el a közvetítő. */
export function dial(code) {
  const peer = new Peer(options()), s = { readyState: 0, step: 'jelzo', paths: new Set(), onopen: null, onmessage: null, onclose: null, send: (d) => c?.send(d), close: () => end('bezárva') }; let c = null, over = false;
  const end = (why) => { if (over) return; over = true; s.readyState = 3; clearTimeout(slow); c?.end(why); setTimeout(() => peer.destroy(), 300); s.onclose?.(why); }; const slow = setTimeout(() => end('lassú'), 15000);
  peer.on('open', () => { if (over || c) return; s.step = 'kepernyo'; const k = peer.connect(PREFIX + code, { reliable: true }); k.peerConnection?.addEventListener('icecandidate', (e) => { if (e.candidate?.type) s.paths.add(e.candidate.type); }); c = wrap(k); c.onopen = () => { clearTimeout(slow); s.readyState = 1; s.onopen?.(); }; c.onmessage = (d) => s.onmessage?.(d); c.onclose = end; });
  peer.on('error', (e) => { if (e.type === 'peer-unavailable') end('nincs'); else if (!s.readyState) end(e.type === 'webrtc' || e.type === 'browser-incompatible' ? 'böngésző' : 'jelzo'); }); return s;
}
/** A szobát futtató képernyő: fogadja a telefonokat. state: 'ok' | 'off' | 'taken' */
export function host(code, { onconn, onstate }) {
  let peer, stop = false, again;
  const open = () => {
    if (stop) return; const me = (peer = new Peer(PREFIX + code, options())), retry = (ms) => { clearTimeout(again); again = setTimeout(() => { if (stop || peer !== me) return; if (me.destroyed) open(); else if (me.disconnected) me.reconnect(); }, ms); };
    me.on('open', () => onstate('ok')); me.on('connection', (k) => onconn(wrap(k))); me.on('disconnected', () => { if (!stop) { onstate('off'); retry(3000); } });
    me.on('error', (e) => { if (stop || e.type === 'peer-unavailable' || e.type === 'webrtc') return; if (e.type === 'unavailable-id') { stop = true; me.destroy(); return onstate('taken'); } onstate('off'); retry(4000); });
  };
  open(); return { close() { stop = true; clearTimeout(again); peer.destroy(); } };
}
/** Memóriabeli csatorna: a gép saját képernyője és helyi játékosai ezen beszélnek a szobával. */
export function pair() {
  const mk = () => ({ readyState: 1, onopen: null, onmessage: null, onclose: null }), a = mk(), b = mk();
  const link = (x, y) => { x.send = (d) => queueMicrotask(() => { if (y.readyState === 1) y.onmessage?.(d); }); x.close = () => { if (x.readyState === 3) return; x.readyState = y.readyState = 3; queueMicrotask(() => { x.onclose?.('bezárva'); y.onclose?.('bezárva'); }); }; };
  link(a, b); link(b, a); return [a, b];
}
export const tooBig = (d) => typeof d !== 'string' || d.length > MAX;
