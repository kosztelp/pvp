import http from 'node:http';
import os from 'node:os';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import QR from 'qrcode';
import { Room } from './room.js';

const ROOT = fileURLToPath(new URL('../public/', import.meta.url));
const FONTS = fileURLToPath(new URL('../node_modules/@fontsource-variable/shantell-sans/files/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const PORT = Number(process.env.PORT) || 3000, MAX_ROOMS = 300;
const rooms = new Map();

const server = http.createServer(async (req, res) => {
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (path === '/health') { res.end('ok'); return; }
  if (path === '/') path = '/index.html';
  if (path === '/play' || path === '/play/') path = '/play.html';
  const base = path.startsWith('/fonts/') ? FONTS : ROOT, file = normalize(join(base, path.startsWith('/fonts/') ? path.slice(7) : path));
  if (!file.startsWith(base.endsWith(sep) ? base : base + sep)) { res.writeHead(403).end(); return; }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': base === FONTS ? 'max-age=604800' : 'no-cache' }).end(body); }
  catch { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Nincs ilyen oldal.'); }
});

/** A gép helyi hálózati címe, hogy a telefon a QR-kóddal elérje. */
export function lanAddress(ifs = os.networkInterfaces()) {
  const c = [];
  for (const [name, list] of Object.entries(ifs)) for (const a of list ?? []) {
    if (a.family !== 'IPv4' || a.internal || a.address.startsWith('169.254.')) continue;
    let s = a.address.startsWith('192.168.') ? 3 : a.address.startsWith('10.') ? 2 : 1;
    if (/docker|veth|br-|vmware|vbox|virtual|vethernet|wsl|tailscale|utun|tun|zt/i.test(name)) s -= 5; c.push([s, a.address]);
  }
  return c.sort((a, b) => b[0] - a[0])[0]?.[1] ?? null;
}
function publicBase(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/+$/, '');
  const host = req.headers.host || `localhost:${PORT}`, local = /^(localhost|127\.|\[::1\])/.test(host), ip = local && lanAddress();
  if (ip) return `http://${ip}:${PORT}`;
  return `${(req.headers['x-forwarded-proto'] || 'http').split(',')[0]}://${host}`;
}
function newRoom() {
  if (rooms.size >= MAX_ROOMS) return null; const A = 'ABCDEFGHJKLMNPRSTUVXYZ'; let c;
  do { c = Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join(''); } while (rooms.has(c));
  const r = new Room(c); rooms.set(c, r); return r;
}
const code = (v) => (typeof v === 'string' ? v.toUpperCase().trim() : '');

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });
wss.on('connection', (ws, req) => {
  ws.alive = true; ws.on('pong', () => (ws.alive = true)); ws.on('error', () => {});
  let room = null, busy = false;
  ws.on('message', async (buf) => {
    let m; try { m = JSON.parse(buf); } catch { return; } if (!m || typeof m !== 'object') return;
    try {
      if (!room) {
        if (busy) return;
        if (m.m === 'screen') {
          busy = true; const r = rooms.get(code(m.room)) || (m.strict ? null : newRoom()); if (!r) { busy = false; ws.send(JSON.stringify({ m: 'bye', why: m.strict ? 'Nincs ilyen szoba.' : 'Most minden szoba foglalt.' })); return; }
          const url = `${publicBase(req)}/play?szoba=${r.code}`, qr = await QR.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1d1b4c', light: '#0000' } });
          if (ws.readyState !== 1) return; room = r; ws.screen = true; r.addScreen(ws, { url, qr });
        } else if (m.m === 'peek') { const r = rooms.get(code(m.room)); let c = 0; while (r?.players.some((p) => p.c === c)) c++; ws.send(JSON.stringify({ m: 'peek', ok: !!r, c: c % 8 }));
        } else if (m.m === 'join') { const r = rooms.get(code(m.room)); if (!r) return ws.send(JSON.stringify({ m: 'noroom' })); if (r.join(ws, m)) room = r; }
        return;
      }
      if (ws.screen) { if (m.m === 'cmd') room.cmd(m); } else { room.onPlayer(ws, m); if (m.m === 'leave') room = null; }
    } catch (e) { console.error('Üzenethiba:', e); }
  });
  ws.on('close', () => room?.close(ws));
});
let last = performance.now();
setInterval(() => { const n = performance.now(), dt = (n - last) / 1000; last = n; for (const r of rooms.values()) try { r.tick(dt); } catch (e) { console.error(`Hiba a(z) ${r.match?.def?.id} játékban:`, e); r.toLobby(); } }, 8);
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } for (const [c, r] of rooms) if (!r.screens.size && !r.players.some((p) => p.ws) && Date.now() - r.lastUsed > 600_000) rooms.delete(c); }, 15_000);

server.listen(PORT, () => { const ip = lanAddress(); console.log(`\n  Firkaliga fut!\n\n  Nagy képernyő:  http://localhost:${PORT}${ip ? `\n  Hálózaton:      http://${ip}:${PORT}` : ''}\n`); });
